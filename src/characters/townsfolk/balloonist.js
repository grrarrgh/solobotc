import { team } from "../../data.js";
import { byId, pick, claimHeard } from "../../util.js";
import { nameable, registeredRole } from "../../storyteller.js";
import { bluffState } from "../../bluff.js";

const balloonText = (t) => `Balloonist: shown ${t.label}.`;

// A player's character type as the Balloonist learns it: in an Atheist game,
// the pretend Demon and Minions are what the Storyteller pretends they are
// (see storyteller.js registeredRole()), as for every other information
// ability. (Otherwise every player is a Townsfolk or an Outsider, so a
// working Balloonist would soon learn nothing at all.)
const typeOf = (x) => team(registeredRole(x));

// The Balloonist: a player of a different character type from the one
// shown last night (any type on Night 1).
export const info = {
  nights: "each",

  // On their first night any player is right, so in an Atheist game the
  // Storyteller doesn't spend a rule break on it: there's nothing to break
  // (see storyteller.js nightInfo()). (Only there: elsewhere a drunk or
  // poisoned Balloonist's first night is any player too, as it always was.)
  known: (s, p) => Boolean(s.atheist) && !p.balloonType,

  // The type of player they were shown (tomorrow's must differ), and for a
  // working one, the types seen so far this cycle (a type seen again
  // starts a new one).
  keep(s, p, m) {
    const t = byId(s, m.targets[0]);

    if (t) {
      const k = typeOf(t);
      const cycle = p.balloonCycle ?? [];

      p.balloonType = k;

      if (m.functioning) {
        p.balloonCycle = cycle.includes(k) ? [k] : [...cycle, k];
      }
    }

    return m;
  },

  // A working Balloonist sees each type in play once, in random order
  // (p.balloonCycle), then starts again with another random order.
  truth(s, p) {
    const named = nameable(s, p);
    const inPlay = [...new Set(named.map(typeOf))].filter(
      (k) => k !== p.balloonType,
    );
    const left = inPlay.filter((k) => !(p.balloonCycle ?? []).includes(k));
    const type = pick(left.length ? left : inPlay, s.r);
    const t = pick(
      named.filter((x) => typeOf(x) === type),
      s.r,
    );

    return t
      ? { targets: [t.id], text: balloonText(t) }
      : { targets: [], text: "No information." };
  },

  // A player of the same type as last night's (any player on Night 1); in an
  // Atheist game, when the Storyteller breaks the rules, the same type as
  // it pretends. An evil bluffer goes by what players claim instead, so
  // their story holds up: a player whose claimed type differs from last
  // night's.
  lie(s, p) {
    const named = nameable(s, p);

    if (p.alignment === "evil") {
      const claimed = (x) => team(claimHeard(x, p)) ?? null;
      const differs = named.filter(
        (x) => claimed(x) && claimed(x) !== bluffState(p).balloonType,
      );
      const unknown = named.filter((x) => !claimed(x));
      const t = pick(differs.length ? differs : unknown.length ? unknown : named, s.r);

      bluffState(p).balloonType = t ? claimed(t) : null;

      return t
        ? { targets: [t.id], text: balloonText(t) }
        : { targets: [], text: "No information." };
    }

    const same = named.filter(
      (x) => p.balloonType && typeOf(x) === p.balloonType,
    );
    const t = pick(same.length ? same : named, s.r);

    return t
      ? { targets: [t.id], text: balloonText(t) }
      : { targets: [], text: "No information." };
  },

  random(s, p) {
    const t = pick(nameable(s, p), s.r);

    return t
      ? { targets: [t.id], text: balloonText(t) }
      : { targets: [], text: "No information." };
  },
};
