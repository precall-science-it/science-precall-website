/* Writes each login on scienceprecall.in to a Google Sheet.

   Set up once:
   1. Make a new Google Sheet. Extensions > Apps Script. Paste this whole file there and save.
   2. Put the OAuth client ID between the quotes of GOOGLE below (the same one as in js/main.js).
   3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Deploy and allow it.
   4. Copy the web app address (it ends in /exec) into LOGIN.sheet in js/main.js.
   After a change here: Deploy > Manage deployments > Edit > Version: New version. The address stays the same.
   Keep the sheet private: it holds students' numbers. */
const GOOGLE = '';

function doPost(e) {
  let who;
  try {
    const d = JSON.parse(e.postData.contents);
    who = d.token ? googleUser(String(d.token)) : mobileUser(String(d.mobile));
    who.page = String(d.page || '').replace(/[^\w\/.-]/g, '').replace(/^[^\/]+/, '').slice(0, 100);
  } catch (err) {
    return answer({ final: !(err instanceof TryAgain) }); // final: sending the same thing again would not help
  }
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return answer({});
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0], now = new Date();
    if (!sheet.getLastRow()) sheet.appendRow(['First login', 'Last login', 'Mobile', 'Gmail', 'Name', 'First page']);
    const col = who.mobile ? 3 : 4, key = who.mobile || who.email;
    const row = sheet.getRange(1, col, sheet.getLastRow()).getValues().findIndex(r => String(r[0]) === key) + 1;
    if (row) sheet.getRange(row, 2).setValue(now);
    else sheet.appendRow([now, now, who.mobile || '', who.email || '', who.name || '', who.page]);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return answer({ ok: true });
}

class TryAgain extends Error {}

function mobileUser(mobile) {
  if (!/^[6-9]\d{9}$/.test(mobile)) throw new Error('mobile');
  return { mobile };
}

/* Google itself says whether the login is real, unexpired and made for this website */
function googleUser(token) {
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() >= 500) throw new TryAgain();
  const t = JSON.parse(r.getContentText());
  if (r.getResponseCode() !== 200 || !GOOGLE || t.aud !== GOOGLE || String(t.email_verified) !== 'true') throw new Error('google');
  return { email: t.email.toLowerCase(), name: String(t.name || '').replace(/^[=+\-@\s]+/, '').slice(0, 80) };
}

function answer(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
