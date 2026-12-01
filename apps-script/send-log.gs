// Solo Clocktower's "Send log" relay: a Google Apps Script web app that takes
// a game's log from Send log (the Final reveal's box, or the menu's, mid-game:
// see sendLog() in src/app.js) and saves it as a .txt file in a Google Drive
// folder, then emails you that it came.
//
// Nothing in this file is secret, and it never runs in the game. The web app
// runs as you, and anyone sending to it can only make it do what's below:
// save a game's log (up to MAX_LOG characters, with an optional note), at
// most MAX_PER_HOUR an hour.
//
// To set it up (once), in the Google account the logs should go to:
//   1. Open script.google.com, press New project, and name it "Solo
//      Clocktower send log".
//   2. Replace everything in Code.gs with this file, and save.
//   3. Press Deploy, then New deployment. Choose the type "Web app", with
//      Execute as: Me, and Who has access: Anyone. Press Deploy, and allow
//      it to use your Drive and send email as you.
//   4. Copy the Web app URL (it ends in /exec) into SEND_LOG_URL in
//      src/app.js. Opening that URL in a browser should show {"ok":true}.
//
// Optional settings (Project Settings, then Script Properties):
//   NOTIFY_EMAIL  where to email each log (else the account it runs as);
//   NOTIFY        "off" for no emails, just the files;
//   FOLDER_ID     a Drive folder to save the logs in (else one named FOLDER,
//                 made on the first log).
//
// After changing this file, update the same deployment (Deploy, Manage
// deployments, edit, Version: New version) so the URL stays the same.

// The Drive folder the logs go in, by name (unless FOLDER_ID is set).
var FOLDER = "Solo Clocktower logs";
// A log's first line (see formatLog() in src/log.js): anything else isn't a
// log, and is turned away.
var LOG_HEADER = "SOLO CLOCKTOWER — DEBUG LOG";
// The longest log taken (a 15-player game's is about 110,000 characters).
var MAX_LOG = 1000000;
// The longest note taken (the page cuts it to this too).
var MAX_NOTE = 2000;
// The most logs taken an hour, against a flood of them.
var MAX_PER_HOUR = 60;

// The page sends a game's log: { script, seed, seats, version, winner,
// stage, note, log } as JSON (as plain text, so the browser sends it without
// asking first: see sendLog() in src/app.js). A log sent mid-game, from the
// menu, has no winner, and its stage says how far it got ("Day 3").
function doPost(e) {
  try {
    var x = JSON.parse(e.postData.contents);
    var log = String(x.log || "");
    var note = String(x.note || "").trim().slice(0, MAX_NOTE);

    if (log.indexOf(LOG_HEADER) !== 0 || log.length > MAX_LOG) {
      return reply({ ok: false, error: "That isn't a Solo Clocktower log." });
    }

    if (!takeOne()) {
      return reply({ ok: false, error: "Too many logs this hour: try again later." });
    }

    var name = fileName(x);
    var text = note ? "Player's note: " + note + "\n\n" + log : log;
    var file = folder().createFile(name, text, MimeType.PLAIN_TEXT);

    notify(name, note, file);
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String((err && err.message) || err) });
  }
}

// Opening the web app's URL in a browser: a check that it's running.
function doGet() {
  return reply({ ok: true });
}

function reply(x) {
  return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

// "2026-12-01 1432 Trouble Brewing, seed abc, good wins.txt", or, mid-game,
// "..., seed abc, Day 3.txt" (when it came, in the script's time zone;
// nothing a file name can't hold).
function fileName(x) {
  var clean = function (v) {
    return String(v || "?")
      .replace(/[\\/:*?"<>|\r\n\t]+/g, " ")
      .trim()
      .slice(0, 60);
  };
  var when = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HHmm");
  var outcome = x.winner ? clean(x.winner) + " wins" : clean(x.stage || "unfinished");

  return when + " " + clean(x.script) + ", seed " + clean(x.seed) + ", " + outcome + ".txt";
}

// The folder the logs go in: FOLDER_ID's, or the one named FOLDER (made the
// first time).
function folder() {
  var id = PropertiesService.getScriptProperties().getProperty("FOLDER_ID");

  if (id) {
    return DriveApp.getFolderById(id);
  }

  var found = DriveApp.getFoldersByName(FOLDER);

  return found.hasNext() ? found.next() : DriveApp.createFolder(FOLDER);
}

// Counts a log against this hour's MAX_PER_HOUR: false once they're used up.
function takeOne() {
  var lock = LockService.getScriptLock();

  lock.waitLock(10000);

  try {
    var cache = CacheService.getScriptCache();
    var key = "logs-" + Math.floor(Date.now() / 3600000);
    var n = Number(cache.get(key) || 0);

    if (n >= MAX_PER_HOUR) {
      return false;
    }

    cache.put(key, String(n + 1), 3600);
    return true;
  } finally {
    lock.releaseLock();
  }
}

// Emails a link to the saved log, with the player's note. (The log is
// saved even if the email can't be sent: Gmail allows 100 a day.)
function notify(name, note, file) {
  var props = PropertiesService.getScriptProperties();

  if (props.getProperty("NOTIFY") === "off") {
    return;
  }

  try {
    var to = props.getProperty("NOTIFY_EMAIL") || Session.getEffectiveUser().getEmail();

    MailApp.sendEmail(
      to,
      "Solo Clocktower log: " + name.replace(/\.txt$/, ""),
      (note ? "Player's note: " + note + "\n\n" : "") + file.getUrl(),
    );
  } catch (err) {
    console.warn("No email for " + name + ": " + err);
  }
}
