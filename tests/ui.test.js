import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { ROLES, ABILITIES, COUNTS } from "../src/data.js";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");

const html = read("../index.html");
const app = read("../src/app.js");
const css = read("../styles.css");

test("feature controls are present", () => {
  assert.match(html, /id="random-seed"/);
  assert.match(html, /id="count-info"/);
  assert.match(html, /id="reset"/);
  assert.match(html, /id="artist-question"/);
  assert.match(html, /id="artist-ask"/);
  assert.match(html, /id="script-dialog"/);
  assert.match(html, /id="download-log"[^>]*download="log.txt"/);
});

test("role counts and log reversal are wired", () => {
  assert.match(app, /COUNTS/);
  assert.match(app, /reverse\(\)/);
  assert.match(app, /randomSeed/);
  assert.match(app, /resetGame/);
});

test("count colours are distinct", () => {
  assert.match(css, /\.good-count/);
  assert.match(css, /\.evil-count/);
});

test("post-game reveal renders engine-provided Key Moments", () => {
  assert.match(app, /r\.keyMoments/);
  assert.match(app, /Key moments/);
  assert.match(app, /debugLog\(\)/);
});

test("the clock tower opens a script sheet with every character's ability", () => {
  assert.match(app, /class="clocktower"/);
  assert.match(app, /showScript/);
  assert.match(app, /showModal\(\)/);
  assert.match(css, /\.clocktower/);

  for (const id of Object.keys(ROLES)) {
    assert.ok(ABILITIES[id], `missing ability text for ${id}`);
  }
});

test("character names become role popups that close when pressed", () => {
  assert.match(html, /id="role-dialog"/);
  assert.doesNotMatch(html, /id="script-close"/);
  assert.match(app, /linkRoles/);
  assert.match(app, /class="role-link role-\$\{alignment\(/);
  assert.match(app, /\$\(id\)\.close\(\)/);
  assert.match(css, /\.role-link/);
});

test("the Storyteller log has no list numbers", () => {
  assert.match(css, /#private\s*\{\s*list-style: none/);
});

test("night choices have a Select panel wired to the engine", () => {
  assert.match(html, /id="night-choice"/);
  assert.match(html, /id="night-select"[^>]*>Select</);
  assert.match(app, /e\.choose\(\s*nightPicks/);
});

test("a Request nomination button is wired to the engine", () => {
  assert.match(html, /id="request-nomination"[^>]*>Request nomination</);
  assert.match(app, /e\.requestNomination\(id, null\)/);
});

test("a vote waits for you to lower your hand before counting", () => {
  assert.match(app, /e\.nominate\(id, null\)/);
  assert.match(app, /\$\("start-nominations"\)\.onclick/);
  assert.match(app, /handChoice\(c\)/);
  assert.match(app, /e\.castVotes\(hand\)/);
  assert.match(app, /HAND_WAIT_MS/);
  assert.match(app, /BOOM_WAIT_MS/);
  assert.match(html, /id="round-robin"/);
  assert.match(app, /ROUND_ROBIN_ALIVE/);
  assert.match(html, /id="boom-left"/);
  assert.match(css, /\.hand-toggle/);
});

test("nominations open after your conversations, with a confirm if you start early", () => {
  assert.match(html, /id="confirm-dialog"/);
  assert.match(html, /id="confirm-yes"[^>]*>Start nominations</);
  assert.match(html, /id="confirm-no"[^>]*>Keep talking</);
  assert.match(html, /id="start-nominations"[^>]*>Start Nominations</);
  assert.doesNotMatch(app, /setTimeout\([^)]*openNominations/);
  assert.match(app, /e\.openNominations\(\)/);
  assert.match(app, /e\.npcNomination\(\)/);
  assert.match(html, /id="npc-nominations"[^>]*>NPC nominations 0</);
  assert.match(app, /`NPC nominations \$\{s\.npcWanting \?\? 0\}`/);
  assert.match(app, /Nominations are open/);
});

test("a conversation ends with Share My Info and Leave conversation", () => {
  assert.match(html, /id="share-info"[^>]*>Share My Info</);
  assert.match(html, /id="leave-conversation"[^>]*>Leave conversation</);
  assert.match(app, /e\.tell\(talkingTo, e\.human\(\)\.claim, true\)/);
  // Nominations get their own row, below End day.
  assert.match(
    html,
    /id="pass"[\s\S]*id="nomination-controls"[\s\S]*id="nominate"[\s\S]*id="request-nomination"[\s\S]*id="savant"/,
  );
});

test("the reveal lists who lied to you", () => {
  assert.match(html, /id="lies"/);
  assert.match(app, /Who lied to you/);
});

test("End day is always reachable, not hidden in the selected-player panel", () => {
  const actions = html.match(/<section id="actions"[\s\S]*?<\/section>/)[0];

  assert.match(html, /id="day-controls"[\s\S]*?id="pass"/);
  assert.doesNotMatch(actions, /id="pass"/);
  assert.match(app, /\$\("day-controls"\)\.hidden/);
});

test("Sects & Violets controls: Seamstress skip and Savant visit", () => {
  assert.match(html, /id="night-skip"[^>]*>Not tonight</);
  assert.match(html, /id="savant"[^>]*>Visit the Storyteller</);
  assert.match(app, /e\.choose\(\[\]\)/);
  assert.match(app, /e\.savant\(\)/);
});

test("the final reveal shows a Grimoire and a filterable timeline", () => {
  assert.match(app, /<h3>Grimoire<\/h3>/);
  assert.match(app, /<h3>Timeline<\/h3>/);
  assert.match(app, /id="key-only"/);
  assert.match(css, /\.key-only \.event:not\(\.key\)/);
});

test("nominations animate clock hands, mark with a skull, and End day executes", () => {
  assert.match(app, /class="hand hour"/);
  assert.match(app, /class="hand minute"/);
  assert.match(app, /class="skull"/);
  assert.match(app, /runVote\(/);
  assert.match(css, /\.circle\.voting \.clock-hands/);
  assert.match(css, /\.circle\.voting \.clocktower/);
  assert.match(html, /id="block-status"/);
  assert.doesNotMatch(html, /id="request-nomination" hidden/);
  // Nominate and Request nomination only once nominations have started.
  assert.match(html, /id="nomination-controls" class="nomination-controls" hidden/);
  // ...then always shown, below End day (outside the selected-player panel):
  // Nominate and Request nomination wait for a selection.
  const actions = html.match(/<section id="actions"[\s\S]*?<\/section>/)[0];

  assert.doesNotMatch(actions, /id="nomination-controls"/);
  assert.match(app, /const blocked = !t \|\|/);
  assert.match(css, /\.nomination-controls\[hidden\]/);
});

test("game over: the status says Game Over!, and the logs collapse", () => {
  assert.match(app, /"Game Over!"/);
  assert.match(html, /id="public-panel"[^>]*open/);
  assert.match(html, /id="reveal-panel"/);
  assert.match(app, /\$\("public-panel"\)\.open = false/);
  assert.match(html, /id="private-panel"[^>]*open/);
  assert.match(app, /\$\("private-panel"\)\.open = false/);
  assert.match(app, /\$\("reveal-panel"\)\.open = false/);
});

test("raised hands and the skull overlay the token, see-through", () => {
  assert.match(css, /\.vote-hand,\s*\.skull \{[^}]*transform: translate\(-50%, -50%\)[^}]*opacity: 0\.65/);
});

test("a menu by the title opens the town square size popup with − / + buttons", () => {
  assert.match(html, /<div class="menu">\s*<button\s+id="size-settings"[^>]*>\s*☰[\s\S]*?<\/div>\s*<\/div>\s*<h1>Solo Clocktower<\/h1>/);
  assert.match(html, /id="size-popup"[\s\S]*?id="size-down"[\s\S]*?id="size-value"[\s\S]*?id="size-up"/);
  assert.match(app, /setSquareSize\(squareSize \+ TOWN_SQUARE_SIZE_STEP\)/);
  assert.match(css, /var\(--scale, 1\)/);
});

test("the menu has a link, with a bug icon, to report a bug on GitHub in a new tab", () => {
  assert.match(html, /id="size-popup"[\s\S]*?<a\s+id="report-bug"[^>]*href="https:\/\/github\.com\/grrarrgh\/solobotc\/issues\/new"[^>]*target="_blank"[^>]*rel="noopener"[^>]*>\s*<span aria-hidden="true">🐛<\/span> Report a bug<\/a/);
  assert.match(css, /\.menu-link \{/);
});

test("seats are round, and the votes needed show under the clock tower", () => {
  assert.match(css, /\.seat \{[^}]*aspect-ratio: 1/);
  assert.match(app, /class="votes-needed">\$\{needed\} votes needed/);
  assert.match(app, /\$\{k\} \/ \$\{result\.needed\} needed/);
  assert.match(css, /\.circle\.voting \.votes-needed/);
});

test("players have their own colours; characters are blue (good) or red (evil)", () => {
  assert.match(app, /PLAYER_COLOURS\[/);
  assert.match(app, /class="player-name" style="color:/);
  assert.match(app, /i % 2 \? roleLink\(ROLE_BY_NAME\.get\(part\)\) : colourPlayers\(part\)/);
  assert.match(css, /\.role-good,\s*\.token\.role-good,[^{]*\{\s*color: #64b5f6/);
  assert.match(css, /\.role-evil,\s*\.token\.role-evil,[^{]*\{\s*color: #ef6b72/);
});

test("Reset sits at the bottom of the Final reveal and collapses with it", () => {
  assert.match(
    html,
    /<details id="reveal-panel"[\s\S]*?id="reset"[\s\S]*?<\/details>/,
  );
});

test("Bad Moon Rising controls: Courtier characters, Professor's dead picks, Gossip statements", () => {
  assert.match(html, /id="night-character"/);
  assert.match(html, /id="gossip-controls"[\s\S]*?id="gossip-question"[\s\S]*?id="gossip-say"/);
  assert.match(app, /e\.gossip\(selectedPlayerId/);
  assert.match(app, /s\.pending\?\.characters \? \$\("night-character"\)\.value/);
  assert.match(app, /!canPick\(s\.pending, p\)/);
});

test("dead players can be nominated from the town square", () => {
  assert.match(app, /const blocked = !t \|\| e\.nominatedToday/);
});

test("there's no Claims section; your Good / Evil mark rings the seat", () => {
  assert.doesNotMatch(html, /id="claims"/);
  assert.doesNotMatch(app, /renderClaims/);
  assert.doesNotMatch(css, /\.claims\b/);
  assert.match(app, /mark \? `guess-\$\{mark\}` : ""/);
  assert.match(css, /\.seat\.guess-good/);
  assert.match(css, /\.seat\.guess-evil/);
  assert.match(app, /e\.mark\(selectedPlayerId, guess\)/);
});

test("all you can note about a player is a Good / Evil mark", () => {
  assert.match(html, /id="mark"[\s\S]*?data-guess="good"[\s\S]*?data-guess="evil"/);
  assert.doesNotMatch(html, /id="note-role"|id="note-text"|Your notes/);
  assert.doesNotMatch(app, /note-role|note-text|noteFor/);
});

test("a dead player's seat fades, but your Good / Evil mark around it doesn't", () => {
  // The fading is on the seat's border, background and contents, so the
  // outline (your mark) keeps its colour.
  assert.match(css, /\.seat\.dead > \* \{\s*opacity: 0\.8;\s*filter: grayscale\(1\);/);
  assert.doesNotMatch(css, /(^|\n)\.dead \{[^}]*(opacity|filter)/);
});

test("a dead player's seat has the death shroud hanging over it", () => {
  assert.match(css, /\.seat\.dead::before \{[^}]*url\("images\/death-shroud\.png"\)/);
  assert.ok(fs.existsSync(new URL("../images/death-shroud.png", import.meta.url)));
});

test("dawn / dusk cards close on any press; a fading ⚠ marks unprompted claims", () => {
  assert.match(html, /<dialog id="phase-dialog"/);
  assert.match(app, /"role-dialog", "phase-dialog"\]\)/);
  assert.match(app, /\$\(id\)\.onclick = \(\) => \$\(id\)\.close\(\)/);
  assert.match(app, /s\?\.phaseCards/);
  assert.match(app, /CLAIM_ALERT_HOLD_MS/);
  assert.match(app, /CLAIM_ALERT_FADE_MS/);
  assert.match(css, /@keyframes claim-alert-fade/);
});

test("the script popup has a Night order button that stays in its top corner", () => {
  assert.match(html, /<dialog id="script-dialog"[^>]*>\s*(<!--[\s\S]*?-->\s*)?<button type="button" id="night-order"/);
  assert.match(css, /\.night-order-toggle \{[^}]*position: sticky;[^}]*top: 0;/);
  // (Pressing it switches views; it doesn't close the popup.)
  assert.match(app, /\$\("night-order"\)\.onclick = \(ev\) => \{\s*\/\/[^\n]*\n\s*ev\.stopPropagation\(\);/);
});

test("every popup closes when you press anywhere", () => {
  // The dialogs (the script, a role, dawn / dusk cards).
  assert.match(app, /for \(const id of \["script-dialog", "role-dialog", "phase-dialog"\]\) \{\s*\$\(id\)\.onclick = \(\) => \$\(id\)\.close\(\);/);
  // The confirm popup: anywhere but its buttons is Keep talking.
  assert.match(app, /d\.onclick = \(ev\) => \{\s*if \(!ev\.target\.closest\("button"\)\) \{\s*d\.close\(\);\s*done\(false\);/);
  // The menu (but its − and +) and the role counts.
  assert.match(app, /!ev\.target\.closest\("#size-popup button, #size-settings, #menu-seed, #menu-version"\)/);
  assert.match(app, /if \(!\$\("count-popup"\)\.hidden && !ev\.target\.closest\("#count-info"\)\) \{\s*closeCountInfo\(\);/);
});

test("roshambo against the Psychopath you nominated: rock, paper or scissors, in place of the day's controls", () => {
  assert.match(html, /id="roshambo-choice" class="night-choice" hidden/);

  for (const t of ["rock", "paper", "scissors"]) {
    assert.match(html, new RegExp(`data-throw="${t}"`));
  }

  assert.match(app, /\$\("roshambo-choice"\)\.hidden = !s\.roshambo/);
  assert.match(app, /e\.roshambo\(b\.dataset\.throw\)/);
  assert.match(app, /!!s\.roshambo \|\| s\.phase !== "day"/);
});

test("an Alchemist's Minion ability: a Psychopath kill, a wish, a Goblin self-nomination", () => {
  assert.match(html, /id="psychopath-kill" type="button" hidden/);
  assert.match(html, /id="wish-controls" class="artist-panel" hidden/);
  assert.match(html, /id="wish-kind"/);
  assert.match(html, /id="wish-make"/);
  assert.match(html, /id="goblin-self" type="button" hidden/);
  assert.match(app, /e\.psychopathKill\(selectedPlayerId\)/);
  // (A death wish names the player picked in the Storyteller panel.)
  assert.match(app, /e\.wish\(\$\("wish-kind"\)\.value, sunPicks\[0\] \?\? null\)/);
  assert.match(app, /e\.goblinSelfNomination\(null\)/);
  assert.match(app, /minionAbility\(h\) === "psychopath"/);
  assert.match(app, /minionAbility\(h\) === "wizard"/);
  assert.match(app, /minionAbility\(h\) === "goblin"/);
});

test("a Goblin claim gets a popup card of its own, in red", () => {
  assert.match(app, /goblin: "👺 Goblin claim"/);
  assert.match(css, /\.phase-goblin \{\s*border-color: #ef6b72;/);
});

test("the setup page is a card of its own, with an i by the script that opens its sheet", () => {
  assert.match(html, /<section id="setup" class="setup-page">/);
  assert.match(html, /id="script-info"[\s\S]*?class="info-button"/);
  assert.match(app, /showScript\(false, parseScript\(scripts\[\+\$\("script"\)\.value\]\.raw\)\)/);
  assert.match(css, /\.setup-page \{/);
});

test("the setup page starts on Trouble Brewing, with the seed under a collapsed Advanced Options", () => {
  assert.match(app, /scripts\.findIndex\(\(x\) => x\.file === "trouble-brewing\.json"\)/);
  assert.match(html, /<details id="advanced-options" class="advanced-options">\s*<summary>Advanced Options<\/summary>[\s\S]*?id="seed"[\s\S]*?id="random-seed"[\s\S]*?<\/details>/);
  assert.doesNotMatch(html, /<details id="advanced-options"[^>]*\bopen\b/);
});

test("the menu shows the game's seed and version under Report a bug, and Send log (not a log.txt to download) mid-game", () => {
  assert.match(html, /id="report-bug"[\s\S]*?<small id="menu-seed" class="menu-seed" hidden><\/small>\s*<small id="menu-version" class="menu-seed menu-version" hidden><\/small>\s*<button id="menu-send-log" type="button" class="menu-link" hidden>/);
  assert.match(app, /\$\("menu-seed"\)\.textContent = `Seed: \$\{s\.seed\}`;\s*\$\("menu-version"\)\.textContent = `Version: \$\{s\.version\}`;/);
  assert.match(app, /\$\("menu-send-log"\)\.hidden = !game \|\| !canSendLog\(\);/);
  assert.doesNotMatch(html + app, /menu-log/);
  assert.match(css, /button\.menu-link \{/);
});

test("Report a bug mid-game fills in the issue (script and seed, version, log to the end of Setup)", () => {
  assert.match(app, /\$\("report-bug"\)\.href = game \? bugReportUrl\(\) : BUG_REPORT_URL;/);
  assert.match(app, /title: `\$\{s\.script\.meta\.name\} — seed \$\{s\.seed\}`/);
  assert.match(app, /`Version: \$\{s\.version\}`/);
  assert.match(app, /e\.debugLog\(\)\.split\("\\n\\n=== "\)\.slice\(0, 2\)/);
  assert.match(app, /url\(cut\)\.length > BUG_REPORT_URL_MAX/);
  assert.doesNotMatch(app, /\$\("menu-log"\)\.click\(\)/);
});

test("you can nominate yourself, or ask to be nominated, by selecting your own seat once nominations are open", () => {
  assert.doesNotMatch(html, /id="nominate-self"|id="request-self"/);
  assert.doesNotMatch(app, /nominate-self|request-self/);
  // (At night, too, when your ability lets you pick yourself: see engine
  // canPick().)
  assert.match(app, /\$\{p\.human && !selfSelectable\(\) && !\(s\.pending && canPick\(s\.pending, p\)\) \? "disabled" : ""\}/);
  assert.match(app, /function selfSelectable\(\) \{\s*return s\.phase === "day" && s\.nominationsOpen && !s\.pending && !s\.winner;/);
  assert.match(app, /\(selectedPlayerId === h\.id && !selfSelectable\(\)\)\s*\) \{\s*selectedPlayerId = null;/);
  assert.match(app, /\$\("nominate"\)\.onclick = \(\) => yourNomination\(\(id\) => e\.nominate\(id, null\)\);/);
});

test("under the setup card: How to play (collapsed), About, hidden with it; a footer on every page", () => {
  assert.match(html, /<section id="setup" class="setup-page">[\s\S]*?<\/section>\s*(<!--[\s\S]*?-->\s*)?<div id="setup-info" class="setup-info">/);
  assert.match(html, /<details id="how-to-play" class="panel">\s*<summary><h2>How to play<\/h2><\/summary>/);
  assert.match(html, /<b>Ask<\/b>[\s\S]*?<b>Start Nominations<\/b>[\s\S]*?<b>Raise hand<\/b>/);
  assert.match(html, /<section class="about">[\s\S]*?fan-made[\s\S]*?not for commercial use/);
  // About has a link to suggest a script (a Google Form: no account needed),
  // after the scripts and above the Ko-fi button.
  assert.match(
    html,
    /<\/ul>\s*(<!--[\s\S]*?-->\s*)?<p class="suggest-script">[\s\S]*?<a\s+id="suggest-script"\s+href="https:\/\/forms\.gle\/SMB8tyhkvgmUThhY9"\s+target="_blank"\s+rel="noopener"\s*>Suggest a script<\/a\s*>\s*<\/p>\s*<p>\s*<a href="https:\/\/ko-fi\.com\//,
  );
  assert.match(html, /<\/main>\s*<footer class="site-footer">\s*This project is not affiliated with The Pandemonium Institute\. All roles,\s+content are the property of Steven Medway and The Pandemonium Institute\./);
  assert.match(app, /\$\("setup"\)\.hidden = true;\s*\$\("setup-info"\)\.hidden = true;/);
  assert.match(app, /\$\("setup"\)\.hidden = false;\s*\$\("setup-info"\)\.hidden = false;/);
});

test("the script sheet lists each team's characters alphabetically, with any note on how the game simplifies them collapsed", () => {
  assert.match(app, /\.sort\(\(x, y\) => name\(x\)\.localeCompare\(name\(y\)\)\)/);
  assert.match(
    app,
    /\? `<details class="ability-note"><summary>Solo BoTC Notes<\/summary>\$\{esc\(NOTES\[id\]\)\}<\/details>`/,
  );
  assert.match(css, /\.ability-note \{/);
});

test("the Final reveal's NPC talks are collapsed until opened, and Open all leaves them be", () => {
  assert.match(app, /<details class="npc-talks"><summary>Who talked to whom<\/summary>/);
  assert.match(app, /querySelectorAll\("details\.tl-section"\)/);
});

test("ready for GitHub Pages at www.solobotc.com: the domain, icons, manifest and link preview", () => {
  const exists = (path) => fs.existsSync(new URL(`../${path}`, import.meta.url));
  const manifest = JSON.parse(read("../site.webmanifest"));

  assert.equal(read("../CNAME").trim(), "www.solobotc.com");
  assert.ok(exists(".nojekyll"));
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.solobotc\.com\/" \/>/);
  assert.match(html, /<meta property="og:image" content="https:\/\/www\.solobotc\.com\/images\/social\.png" \/>/);

  // Every icon, image and manifest the page names is there.
  for (const [, path] of html.matchAll(/(?:href|content)="(?:https:\/\/www\.solobotc\.com\/)?((?:images\/|favicon|site\.)[^"]+)"/g)) {
    assert.ok(exists(path), path);
  }

  for (const icon of manifest.icons) {
    assert.ok(exists(icon.src), icon.src);
  }

  assert.ok(manifest.icons.some((x) => x.purpose === "maskable"));
});

test("findable by search engines: the title, structured data, robots.txt, sitemap.xml, and every script named in the page", () => {
  const text = (x) => x.replace(/&amp;/g, "&").replace(/\s+/g, " ");

  assert.match(html, /<title>Solo Clocktower – Single-Player Blood on the Clocktower<\/title>/);
  // Search results and link previews say it's a free, fan-made project.
  assert.match(html, /<meta\s+name="description"\s+content="A free, fan-made way to play Blood on the Clocktower solo/);
  assert.match(html, /<meta\s+property="og:description"\s+content="A free, fan-made way to play Blood on the Clocktower solo/);
  assert.match(html, /<p class="tagline">\s*A free, fan-made way to play Blood on the Clocktower \(BotC\)\s+single-player/);

  const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)[1]);
  const types = ld["@graph"].map((x) => x["@type"]);

  assert.deepEqual(types, ["WebSite", "VideoGame"]);
  assert.ok(ld["@graph"].every((x) => x.url === "https://www.solobotc.com/"));

  assert.match(read("../robots.txt"), /^Sitemap: https:\/\/www\.solobotc\.com\/sitemap\.xml$/m);
  assert.match(read("../sitemap.xml"), /<loc>https:\/\/www\.solobotc\.com\/<\/loc>/);

  // The script menu is filled in by app.js, so About lists them all too, one
  // <li> each, in alphabetical order.
  const seats = Object.keys(COUNTS).map(Number);
  const list = /<ul class="script-list">([\s\S]*?)<\/ul>/.exec(html)[1];
  const listed = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, x]) => text(x).trim());
  const scripts = JSON.parse(read("../scripts/index.json")).map(
    (file) => JSON.parse(read(`../scripts/${file}`)).find((x) => x.id === "_meta").name,
  );

  assert.match(html, new RegExp(`<p>Scripts, for ${Math.min(...seats)} to ${Math.max(...seats)} players:</p>\\s*<ul class="script-list">`));
  assert.deepEqual(listed, scripts.sort((x, y) => x.localeCompare(y)));
});

test("the version agrees: src/setup.js, package.json and the newest numbered release in CHANGES.md", () => {
  const setup = /version: "(\d+\.\d+\.\d+)"/.exec(read("../src/setup.js"))[1];
  const pkg = JSON.parse(read("../package.json")).version;
  const changes = /^## v(\d+\.\d+\.\d+) — /m.exec(read("../CHANGES.md"))[1];

  assert.equal(pkg, setup);
  assert.equal(changes, setup);
});

test("night starts with nobody selected", () => {
  assert.match(app, /\(s\.phase === "night" && drawnPhase !== "night"\) \|\|[\s\S]*?selectedPlayerId = null;\s*\}\s*drawnPhase = s\.phase;/);
});

test("the Sun/Moon clock: top left of the town square, as big as a seat, turning in DIAL_TURN_MS (1.5 s), the day or night under it", () => {
  assert.match(html, /class="town-square-wrap">[\s\S]*?<div class="phase-dial-wrap">\s*<button id="phase-dial"[\s\S]*?id="phase-wheel"[\s\S]*?<span id="phase-day"/);
  assert.match(app, /const DIAL_TURN_MS = 1500;/);
  assert.match(app, /wheel\.style\.transitionDuration = `\$\{DIAL_TURN_MS \* turns\}ms`/);
  // (Held on the Moon, the night that has just ended: see nightHeld().)
  assert.match(app, /const label = held \? `Night \$\{s\.day\}` : night \? `Night \$\{s\.night\}` : `Day \$\{s\.day\}`;/);
  assert.match(css, /\.phase-dial \{[^}]*width: 92px;/);
  assert.match(css, /\.seat \{[^}]*width: 92px;/);
  assert.match(css, /\.phase-wheel \{[^}]*transition-property: transform;/);
  // (How many are alive, under it: the status line above says only Game
  // Over!)
  assert.match(html, /<span id="phase-day" class="phase-day"><\/span>\s*<span id="phase-alive"/);
  assert.match(app, /\$\("phase-alive"\)\.textContent = `\$\{e\.alive\(\)\.length\} alive`;/);
  assert.match(app, /\$\("status"\)\.textContent = s\.winner \? "Game Over!" : "";/);
});

test("the Artist presses the Sun to ask: a question from the dropdown, about players picked on the town square, then Ask question", () => {
  assert.match(html, /id="artist-panel"[^>]*hidden[\s\S]*?Is there\s*<select id="artist-question"[\s\S]*?among <span id="artist-picks"><\/span>\?[\s\S]*?<button id="artist-ask"[^>]*>Ask question<\/button>/);
  assert.match(app, /\$\("phase-dial"\)\.onclick = \(\) => \{[\s\S]*?: !sunOpen;/);
  assert.match(app, /\["good", "a Good player"\],\s*\["evil", "an Evil player"\],\s*\["outsider", "an Outsider"\],\s*\["demon", "a Demon"\],\s*\["minion", "a Minion"\],/);
  assert.match(app, /e\.artist\(sunPicks, \$\("artist-question"\)\.value\)/);
  assert.match(app, /\$\("artist-ask"\)\.disabled = !sunPicks\.length;/);
  assert.doesNotMatch(html, /id="artist-controls"/);
});

test("day abilities that are a word with the Storyteller wait for the Sun: the Savant, Fisherman, Amnesiac, Puzzlemaster and Wizard's wish", () => {
  // (All in the panel the Sun opens; nowhere else.)
  const panel = /<div id="sun-panel"[\s\S]*?<button id="sun-close"/.exec(html)[0];

  for (const id of ["artist-panel", "savant", "fisherman", "amnesiac-controls", "puzzle-panel", "puzzle", "wish-controls", "wish-make"]) {
    assert.match(panel, new RegExp(`id="${id}"`), id);
  }

  const actions = /<section id="actions"[\s\S]*?<\/section>/.exec(html)[0];

  assert.doesNotMatch(actions, /id="puzzle"|id="wish-controls"/);
  assert.match(app, /\$\("sun-panel"\)\.hidden = !sunOpen \|\| !can\.some\(\(k\) => k !== "storyteller"\);/);
  assert.match(app, /ability\(h\) === "savant" && h\.savantDay !== s\.day && "savant",/);
  assert.match(app, /e\.amnesiacOpen\(\) && "amnesiac",/);
  assert.match(app, /minionAbility\(h\) === "wizard" && !h\.wished && "wish",/);
  // (Public ones keep their own buttons.)
  assert.match(html, /<button id="slay" hidden>Slay<\/button>/);
  assert.match(html, /id="gossip-say"/);
});

test("what the Storyteller tells you in the night pops up before the dawn, while the clock waits on the Moon", () => {
  assert.match(app, /const nightInfo = \(\) =>\s*\(s\?\.privateLog \?\? \[\]\)\.filter\(\(x\) => \/\^Night \\d\+: \/\.test\(x\)\)\.slice\(nightInfoShown\);/);
  // (After any dusk card, and not while you're choosing.)
  assert.match(app, /if \(told\.length && card\?\.kind !== "dusk" && !s\.pending\) \{[\s\S]*?d\.dataset\.kind = "night";[\s\S]*?<h2>🌙 Night \$\{night\}: the Storyteller<\/h2>[\s\S]*?Click anywhere to continue\./);
  assert.match(app, /const held = s\.phase === "day" && nightHeld\(\);/);
  assert.match(app, /\["dusk", "night"\]\.includes\(d\.open \? d\.dataset\.kind : null\)/);
  assert.match(app, /nightInfoShown = 0;[\s\S]*?nightInfoShown = 0;/);
});

test("a tooltip points at the Sun once a game, on the first day: shown for SUN_TIP_MS (1 s), then it fades", () => {
  assert.match(html, /<div class="phase-dial-wrap">[\s\S]*?<span id="sun-tip" class="sun-tip" role="status" hidden>Click here to interact with the Storyteller<\/span>/);
  assert.match(app, /const SUN_TIP_MS = 1000;/);
  assert.match(app, /if \(sunTipDay === null && s\.phase === "day" && !s\.winner && !\$\("phase-dialog"\)\.open\) \{\s*sunTipDay = s\.day;\s*sunTip\(Math\.max\(0, dialTurnEnds - performance\.now\(\)\)\);/);
  assert.match(css, /\.sun-tip::before \{[^}]*border-right-color: #f0cf83;/);
  assert.match(css, /\.sun-tip \{[^}]*transition: opacity 0\.5s;/);
  assert.match(css, /\.sun-tip\.fading \{\s*opacity: 0;/);
});

test("the Final reveal names the Fortune Teller's red herring: on their row, and under the Demon bluffs", () => {
  assert.match(app, /if \(r\.red === p\.id\) \{\s*notes\.push\(`the \$\{roleLink\("fortuneteller"\)\}'s red herring \(registered as the Demon to them\)`\);/);
  assert.match(app, /<strong>\$\{roleLink\("fortuneteller"\)\}'s red herring:<\/strong>/);
});

test("with the Atheist on the script, the Sun can be nominated (or asked for) like a seat, with the usual buttons: gold hands point at it, count clockwise from it, and an executed Storyteller eclipses it", () => {
  assert.doesNotMatch(html, /nominate-storyteller/);
  assert.match(app, /\$\("sun-panel"\)\.hidden = !sunOpen \|\| !can\.some\(\(k\) => k !== "storyteller"\);/);
  assert.match(app, /selectedPlayerId = sunOpen && sunAbilities\(\)\.includes\("storyteller"\) \? STORYTELLER : null;/);
  assert.match(app, /\$\("phase-dial"\)\.classList\.toggle\("selected", selectedPlayerId === STORYTELLER && !voteAnim\);/);
  // One press selects the Sun, even after a seat was chosen or a
  // nomination made: it only closes when it's selected already, and open
  // only for the nomination, it closes once something else is selected.
  assert.match(app, /sunOpen = can\.includes\("storyteller"\)\s*\? !\(sunOpen && selectedPlayerId === STORYTELLER\)\s*: !sunOpen;/);
  assert.match(app, /if \(sunOpen && selectedPlayerId !== STORYTELLER && !can\.some\(\(k\) => k !== "storyteller"\)\) \{\s*sunOpen = false;\s*\}/);
  assert.match(app, /renderSun\(\);\s*renderDial\(\);/);
  // Selected, the Storyteller gets the panel a selected player does: its
  // name, what an execution does, and only the nomination buttons.
  assert.match(app, /: storyteller\s*\? `Selected: <span class="storyteller-name">☀️ The Storyteller<\/span>`/);
  assert.match(app, /\$\("talk"\)\.textContent = storyteller\s*\? `If executed, the game ends\. Good wins if the Atheist is in play; otherwise, evil wins\./);
  assert.match(app, /\$\("actions"\)\.hidden = !!s\.winner \|\| !\(t \|\| storyteller\)/);
  assert.match(app, /if \(t\?\.human \|\| storyteller\) \{\s*for \(const id of \["mark", "slay", "psychopath-kill", "gossip-controls"\]\)/);
  assert.match(css, /\.storyteller-name \{\s*color: #ffd34d;/);
  assert.match(app, /aim\(hour, st \? sun : seatAngle\(result\.nominatorId\), true\);/);
  assert.match(app, /c\.classList\.toggle\("storyteller-vote", st\);/);
  assert.match(app, /angle: sun \+ \(\(\(\(seatAngle\(p\.id\) - sun\) % 360\) \+ 360\) % 360 \|\| 360\) \}\)\)\s*\.sort\(\(a, b\) => a\.angle - b\.angle\)/);
  assert.match(app, /aim\(minute, sun \+ 360\);/);
  // (Dead, or once you've nominated today, you ask for it instead.)
  assert.match(app, /\(!e\.storytellerBarred\(h\) \|\| !e\.storytellerRequestBarred\(\)\)/);
  assert.match(app, /\$\("request-nomination"\)\.disabled = storyteller\s*\? Boolean\(e\.storytellerRequestBarred\(\)\)/);
  assert.match(app, /function sunAngle\(\) \{/);
  assert.match(css, /\.circle\.storyteller-vote \.hand,\s*\.circle\.storyteller-vote \.clock-pin \{[^}]*background: #ffd34d;/);
  assert.match(css, /\.phase-dial\.on-trial \{\s*animation: sun-trial/);
  assert.match(css, /\.phase-dial\.eclipse \.phase-window::before \{/);
});

test("as the Golem, the Nominate button says you nominate once; after that, pressing it says why not, and self-play asks for a nomination instead", () => {
  assert.match(app, /\$\("nominate"\)\.title =\s*ability\(h\) !== "golem"/);
  assert.match(app, /e\.golemBarred\(h\) \?\? "As the Golem, you may only nominate once per game/);
  assert.match(app, /e\.human\(\)\.alive && !e\.golemBarred\(e\.human\(\)\)\s*\? e\.nominate\(a\.id, null\)\s*: e\.requestNomination\(a\.id, null\)/);
  // (The engine's message shows where any refused nomination's does.)
  assert.match(app, /result = fn\(\);\s*\} catch \(err\) \{\s*\$\("answer"\)\.textContent = err\.message;/);
});

test("as the Engineer, you choose the Demon or the Minions, then which, from selects; or Not tonight", () => {
  assert.match(html, /<span id="engineer-choice" hidden>/);
  assert.match(html, /<select id="engineer-kind" aria-label="Demon or Minions">/);
  assert.match(html, /<option value="demon">The Demon<\/option>/);
  assert.match(html, /<option value="minions">The Minions<\/option>/);
  assert.match(html, /<span id="engineer-roles"><\/span>/);
  assert.match(app, /function renderEngineerChoice\(p, key\) \{/);
  assert.match(app, /const n = kind\.value === "demon" \? 1 : kind\.value === "minions" \? p\.engineer\.count : 0;/);
  assert.match(app, /function engineerPick\(\) \{/);
  assert.match(app, /new Set\(roles\)\.size === roles\.length/);
  assert.match(app, /\$\("night-select"\)\.disabled = p\.engineer\s*\? !engineerPick\(\)/);
  assert.match(app, /e\.engineerChoose\(pick\.kind, pick\.roles\);/);
  assert.match(app, /e\.engineerChoose\(engineer\.kind, engineer\.roles\);/);
});

test("if the Al-Hadikhia chose you, you choose Live or Die with buttons in the night panel", () => {
  assert.match(html, /<span id="live-or-die" hidden>\s*<button type="button" data-live="live">Live<\/button>\s*<button type="button" data-live="die">Die<\/button>/);
  assert.match(app, /\$\("live-or-die"\)\.hidden = !p\.liveOrDie;/);
  assert.match(app, /\$\("night-select"\)\.hidden = Boolean\(p\.liveOrDie\);/);
  assert.match(app, /document\.querySelectorAll\("#live-or-die \[data-live\]"\)/);
  assert.match(app, /e\.choose\(\[\], b\.dataset\.live\);/);
});

test("a new game's Engineer choice starts afresh, not with the last game's selections", () => {
  assert.match(app, /function resetGame\(\) \{[\s\S]*?\$\("engineer-kind"\)\.value = "";\s*delete \$\("engineer-choice"\)\.dataset\.key;\s*delete \$\("engineer-roles"\)\.dataset\.key;\s*\$\("engineer-roles"\)\.innerHTML = "";/);
});

test("self-play notes your Al-Hadikhia choice as to live or to die", () => {
  const selfplay = read("../src/selfplay.js");

  assert.match(selfplay, /c\.liveOrDie \? `chose to \$\{character\} \(Al-Hadikhia\)\.`/);
});

test("GoatCounter counts games started and finished, by script and winner only", () => {
  assert.match(html, /<script data-goatcounter="https:\/\/solobotc\.goatcounter\.com\/count" async src="\/\/gc\.zgo\.at\/count\.js"><\/script>/);
  assert.match(app, /function countEvent\(title, \.\.\.parts\) \{\s*if \(SELF_PLAY \|\| !window\.goatcounter\?\.count\) \{\s*return;/);
  assert.match(app, /path: parts\.map\(slug\)\.join\("\/"\),\s*title,\s*event: true,/);
  assert.match(app, /render\(\);\s*countEvent\(\s*`Game started: \$\{s\.script\.meta\.name\}`,\s*"game-start",\s*s\.script\.meta\.name,\s*\);/);
  assert.match(app, /if \(!shownGameOver\) \{[\s\S]*?countEvent\(\s*`Game finished: \$\{r\.script\}, \$\{r\.winner\} wins`,\s*"game-end",\s*r\.script,\s*r\.winner,\s*\);/);
});

const relayCode = read("../apps-script/send-log.gs");

test("Send log: under Download log.txt once the game is over, and in the menu's popup mid-game (with somewhere to send to, and never in self-play), it posts the log so far and a note as plain text, never the same log twice", () => {
  // (The Final reveal's box, and the menu's popup: a note, a button, how it
  // went.)
  assert.match(html, /<a id="download-log"[\s\S]*?<\/div>\s*<!--[^>]*-->\s*<div id="send-log" class="send-log" hidden>/);
  assert.match(html, /<dialog id="send-log-dialog" class="script-dialog send-log-dialog">/);

  for (const [id, rows] of [["send-log-note", 2], ["menu-send-log-note", 3]]) {
    assert.match(html, new RegExp(`<textarea\\s+id="${id}"\\s+class="send-log-note"\\s+rows="${rows}"\\s+maxlength="2000"`));
  }

  assert.equal(html.match(/class="send-log-button"/g).length, 2);
  assert.equal(html.match(/class="send-log-status" role="status"/g).length, 2);
  assert.match(css, /\.send-log \{/);
  assert.match(css, /\.script-dialog\.send-log-dialog \{[^}]*cursor: default;/);

  assert.match(app, /const SEND_LOG_URL =\s*"https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec";/);
  assert.match(app, /const canSendLog = \(\) => Boolean\(SEND_LOG_URL\) && !SELF_PLAY;/);
  assert.match(app, /\$\("send-log"\)\.hidden = !canSendLog\(\);/);
  // (Not while one is on its way, nor the same log again: once the game has
  // gone on, it can be sent again.)
  assert.match(app, /if \(!canSendLog\(\) \|\| !e \|\| sending \|\| sentAt === s\.audit\.length\) \{\s*return;/);
  assert.match(app, /fetch\(SEND_LOG_URL, \{\s*method: "POST",\s*headers: \{ "Content-Type": "text\/plain;charset=utf-8" \},/);
  assert.match(app, /winner: s\.winner \?\? null,\s*\/\/[^\n]*\n\s*stage: s\.winner \? "over" : s\.phase === "day" \? `Day \$\{s\.day\}` : `Night \$\{s\.night\}`,/);
  assert.match(app, /note: sendLogPart\(box, "note"\)\.value\.trim\(\)\.slice\(0, SEND_LOG_NOTE_MAX\),\s*log: e\.debugLog\(\),/);
  assert.match(app, /sentAt = at;/);
  assert.match(app, /if \(sent && !sending\) \{\s*sendLogPart\(box, "status"\)\.textContent = "Sent\. Thank you!";/);
  assert.match(app, /alertStart\.clear\(\);\s*resetSendLog\(\);/);
  assert.match(app, /\$\("send-log-button"\)\.onclick = \(\) => sendLog\(\$\("send-log"\)\);/);
  assert.match(app, /\$\("menu-send-log"\)\.onclick = openSendLog;/);
  assert.match(app, /function openSendLog\(\) \{[\s\S]*?toggleSizeSettings\(false\);[\s\S]*?box\.showModal\(\);/);
  // (The popup closes on its backdrop, not on presses inside it.)
  assert.match(app, /if \(ev\.target === d && !inside\) \{\s*d\.close\(\);/);
  assert.match(app, /"\*\*Log\*\* \(to the end of Setup; for the rest, use the menu's Send log\):"/);

  // (The note's limit is the same on the page and in the relay.)
  const max = (text, re) => Number(re.exec(text)?.[1]);

  assert.equal(max(app, /const SEND_LOG_NOTE_MAX = (\d+);/), 2000);
  assert.equal(max(relayCode, /var MAX_NOTE = (\d+);/), 2000);
});

// The relay (apps-script/send-log.gs), run with stand-ins for Google's
// services: the Drive folder's files, the emails, the script's settings.
function relay(props = {}) {
  const files = [];
  const mail = [];
  const cache = new Map();
  const folder = {
    createFile(name, text, type) {
      files.push({ name, text, type });
      return { getUrl: () => `https://drive.example/${files.length}` };
    },
  };
  const google = {
    ContentService: {
      MimeType: { JSON: "json" },
      createTextOutput: (text) => ({ setMimeType: () => JSON.parse(text) }),
    },
    MimeType: { PLAIN_TEXT: "text/plain" },
    Utilities: { formatDate: () => "2026-12-01 1432" },
    Session: {
      getScriptTimeZone: () => "Etc/UTC",
      getEffectiveUser: () => ({ getEmail: () => "the owner" }),
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null }) },
    DriveApp: {
      getFoldersByName: () => ({ hasNext: () => true, next: () => folder }),
      getFolderById: () => folder,
      createFolder: () => folder,
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: {
      getScriptCache: () => ({ get: (k) => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }),
    },
    MailApp: { sendEmail: (to, subject, body) => mail.push({ to, subject, body }) },
    console: { warn() {} },
  };
  const run = new Function(...Object.keys(google), `${relayCode}\nreturn { doPost, doGet, MAX_PER_HOUR };`)(
    ...Object.values(google),
  );
  const post = (x) => run.doPost({ postData: { contents: JSON.stringify(x) } });

  return { ...run, post, files, mail };
}

const HEADER = "SOLO CLOCKTOWER — DEBUG LOG";
const game = (x = {}) => ({
  script: "Trouble Brewing",
  seed: "abc",
  winner: "good",
  note: "",
  log: `${HEADER}\nScript:  Trouble Brewing`,
  ...x,
});

test("the Send log relay saves a log in a Drive file named for the game, with the player's note, and emails a link to it", () => {
  // (It knows a log by log.txt's first line.)
  assert.match(read("../src/log.js"), new RegExp(`"${HEADER}"`));
  assert.match(relayCode, new RegExp(`var LOG_HEADER = "${HEADER}";`));
  // (No email address in the code: it's a script setting, or the owner's.)
  assert.doesNotMatch(relayCode, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);

  const r = relay();

  assert.deepEqual(r.doGet(), { ok: true });
  assert.deepEqual(r.post(game({ seed: 'a/b:c"d', note: "  The vote hung.  " })), { ok: true });
  assert.equal(r.files.length, 1);
  assert.equal(r.files[0].name, "2026-12-01 1432 Trouble Brewing, seed a b c d, good wins.txt");
  assert.equal(r.files[0].type, "text/plain");
  assert.equal(r.files[0].text, `Player's note: The vote hung.\n\n${HEADER}\nScript:  Trouble Brewing`);
  assert.deepEqual(r.mail, [
    {
      to: "the owner",
      subject: "Solo Clocktower log: 2026-12-01 1432 Trouble Brewing, seed a b c d, good wins",
      body: "Player's note: The vote hung.\n\nhttps://drive.example/1",
    },
  ]);

  // (Sent mid-game, from the menu: named for how far it got.)
  r.post(game({ winner: null, stage: "Day 3" }));
  assert.equal(r.files[1].name, "2026-12-01 1432 Trouble Brewing, seed abc, Day 3.txt");

  // (Without a note, just the log; emailed where NOTIFY_EMAIL says, or not
  // at all with NOTIFY off.)
  const to = relay({ NOTIFY_EMAIL: "somewhere else" });

  to.post(game());
  assert.equal(to.files[0].text, `${HEADER}\nScript:  Trouble Brewing`);
  assert.equal(to.mail[0].to, "somewhere else");

  const quiet = relay({ NOTIFY: "off" });

  assert.deepEqual(quiet.post(game()), { ok: true });
  assert.equal(quiet.files.length, 1);
  assert.equal(quiet.mail.length, 0);
});

test("the Send log relay turns away anything that isn't a log, a log too long, and more than its hourly limit", () => {
  const r = relay();

  assert.equal(r.post(game({ log: "hello" })).ok, false);
  assert.equal(r.post(game({ log: `${HEADER}\n${"x".repeat(1000000)}` })).ok, false);
  assert.equal(r.doPost({ postData: { contents: "not json" } }).ok, false);
  assert.equal(r.files.length, 0);

  for (let i = 0; i < r.MAX_PER_HOUR; i++) {
    assert.equal(r.post(game()).ok, true);
  }

  assert.deepEqual(r.post(game()), { ok: false, error: "Too many logs this hour: try again later." });
  assert.equal(r.files.length, r.MAX_PER_HOUR);
});
