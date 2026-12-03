/* ---------- optional passphrase lock ----------
   In Chrome and Edge every page opened from a file on this computer shares one storage area, so another
   HTML file could read what Headroom keeps in the browser. With the lock on, what Headroom keeps in its
   database is encrypted (AES-GCM, 256-bit key from the passphrase with PBKDF2-SHA-256) and nothing readable
   stays in localStorage. The key lives only in this tab's memory and can't be exported.
   Not covered: the shared team file, downloaded backups and reports, the name you picked as "me",
   and file handles (they name files, not data). */
const LOCKKEYS = new Set(["data", "base", "before", "data-old"]);
const LOCKITER = 600000;
const LOCK = { key: null, plain: false, err: "", busy: false };
const TENC = new TextEncoder(), TDEC = new TextDecoder();
const b64 = u => { const a = new Uint8Array(u); let s = ""; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
/* the lock settings: salt, iterations and a sealed check word, never the passphrase or the key */
function cleanLockMeta(m) { return m && m.v === 1 && [m.salt, m.iv, m.ct].every(x => typeof x === "string" && x.length < 200) && Number.isInteger(m.iter) && m.iter >= 100000 && m.iter <= 10000000 ? { v: 1, salt: m.salt, iter: m.iter, iv: m.iv, ct: m.ct } : null; }
function lockMeta() { try { return cleanLockMeta(JSON.parse(localStorage.getItem(KEY + ".lock") || "null")); } catch (e) { return null; } }
function lockOn() { return !!lockMeta(); }
function locked() { return lockOn() && !LOCK.key; }
function lockAvailable() { return !!(window.indexedDB && window.crypto && crypto.subtle && STORE.idbOk); }
async function lockDerive(pass, salt, iter) {
  const base = await crypto.subtle.importKey("raw", TENC.encode(String(pass).normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
/* each value is bound to its name, so a sealed copy can't be swapped into another slot */
const lockAad = k => TENC.encode("headroom:" + (k === "data-old" ? "data" : k));
/* Sealed values live under their own names ("data.s" and so on). Older versions of Headroom look for "data",
   find nothing, and so never read or overwrite sealed data. */
async function lockSeal(k, v) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: lockAad(k) }, LOCK.key, TENC.encode(JSON.stringify(v)));
  return { lk: 1, iv, ct };
}
async function lockOpenBox(k, v) {
  if (!LOCK.key) throw new Error("Headroom is locked in this tab");
  let pt;
  try { pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: v.iv, additionalData: lockAad(k) }, LOCK.key, v.ct); }
  catch (e) { throw new Error("this saved data can't be opened with the current passphrase"); }
  return JSON.parse(TDEC.decode(pt));
}
/* both copies of one value, as stored */
const lockRaw = k => kvTx("readonly", st => { const a = st.get(k + ".s"), b = st.get(k); return { get result() { return [a.result, b.result]; } }; });
/* used by kvSet for values that hold team data */
async function lockPut(k, v) {
  if (v != null && lockOn() && !LOCK.plain) {
    if (!LOCK.key) throw new Error("Headroom is locked in this tab");
    const box = await lockSeal(k, v);
    return kvTx("readwrite", st => { st.delete(k); return st.put(box, k + ".s"); });
  }
  return kvTx("readwrite", st => { st.delete(k + ".s"); return st.put(v, k); });
}
/* used by kvGet: the sealed copy when the lock is on, else the readable one */
async function lockGet(k) {
  const [box, plain] = await lockRaw(k);
  if (lockOn() && box && box.lk === 1) return lockOpenBox(k, box);
  return plain;
}
/* after unlocking: anything left readable (by an older version, or a write that was under way when the lock went on)
   is sealed, or dropped when the sealed copy is newer */
async function lockSweep() {
  for (const k of LOCKKEYS) {
    const [box, plain] = await lockRaw(k); if (plain == null) continue;
    let keep = !box;
    if (box && k === "data") { try { const o = await lockOpenBox(k, box); keep = (Number(plain.at) || 0) > (Number(o && o.at) || 0); } catch (e) { keep = false; } }
    /* a newer readable copy wins, but the sealed one it replaces is set aside, never dropped */
    if (keep && box && k === "data") { await kvTx("readwrite", st => st.put(box, "data-old.s")); STORE.hasOld = true; }
    if (keep) await lockPut(k, plain); else await kvTx("readwrite", st => st.delete(k));
  }
}
async function lockCheck(key, m) {
  try { return TDEC.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(m.iv), additionalData: lockAad("check") }, key, unb64(m.ct))) === "headroom"; }
  catch (e) { return false; }
}
/* the lock settings are also kept in the database, so clearing only localStorage can't strand sealed data */
const metaPut = m => kvTx("readwrite", s => s.put(m, "lock")), metaGet = () => kvTx("readonly", s => s.get("lock")), metaDel = () => kvTx("readwrite", s => s.delete("lock"));
async function lockRestoreMeta() {
  if (lockMeta() || !window.indexedDB) return;
  try { const m = cleanLockMeta(await metaGet()); if (m) localStorage.setItem(KEY + ".lock", JSON.stringify(m)); } catch (e) { console.warn(e); }
}
async function lockUnlock(pass) {
  const m = lockMeta(); if (!m) return true;
  const key = await lockDerive(pass, unb64(m.salt), m.iter);
  if (!(await lockCheck(key, m))) return false;
  LOCK.key = key; return true;
}
/* turns the lock on: settings first, then every stored copy is sealed again; a stop half way leaves data readable with the passphrase */
async function lockEnable(pass) {
  if (lockOn() || LOCK.busy) return;
  LOCK.busy = true; try {
  const salt = crypto.getRandomValues(new Uint8Array(16)), key = await lockDerive(pass, salt, LOCKITER);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: lockAad("check") }, key, TENC.encode("headroom"));
  const meta = { v: 1, salt: b64(salt), iter: LOCKITER, iv: b64(iv), ct: b64(ct) };
  const vals = {}; for (const k of LOCKKEYS) vals[k] = await kvGet(k);
  await metaPut(meta); localStorage.setItem(KEY + ".lock", JSON.stringify(meta)); LOCK.key = key;
  for (const k of LOCKKEYS) if (vals[k] != null && k !== "data") await kvSet(k, vals[k]);
  const at = Date.now(); STORE.at = at;
  await kvSet("data", { json: JSON.stringify(S), at });
  try { localStorage.removeItem(KEY); localStorage.setItem(KEY + ".at", String(at)); } catch (e) {}
  STORE.lsFull = true;
  } finally { LOCK.busy = false; }
}
/* turns the lock off: every copy is written back readable before the settings go */
async function lockDisable(pass) {
  if (!LOCK.key || LOCK.busy) return false;
  const m = lockMeta(); if (!m || !(await lockCheck(await lockDerive(pass, unb64(m.salt), m.iter), m))) return false;
  LOCK.busy = true; try {
  const vals = {}; for (const k of LOCKKEYS) vals[k] = await kvGet(k);
  LOCK.plain = true;
  try { for (const k of LOCKKEYS) if (vals[k] != null) await kvSet(k, vals[k]); await metaDel(); localStorage.removeItem(KEY + ".lock"); }
  finally { LOCK.plain = false; }
  LOCK.key = null; STORE.lsFull = false; save(); return true;
  } finally { LOCK.busy = false; }
}
/* the screen shown instead of the app while the data is locked */
function viewUnlock() {
  return `<div class="card" style="max-width:560px"><h2>Headroom is locked</h2><p>Your data in this browser is protected with a passphrase. Enter it to open Headroom.</p>
  <div class="row"><label for="lockPass">Passphrase</label><input id="lockPass" type="password" autocomplete="current-password" style="width:260px"${LOCK.err ? ' aria-invalid="true" aria-describedby="lockErr"' : ""}><button data-act="unlock" class="primary">Unlock</button></div>
  <p id="lockStatus" class="muted small-t" role="status"></p>
  ${LOCK.err ? `<p class="err" id="lockErr" role="alert">${esc(LOCK.err)}</p>` : ""}
  <details style="margin-top:12px"><summary>Forgot the passphrase?</summary><p class="small-t">Nobody can recover it, and Headroom can't open the data without it. You can erase what Headroom keeps in this browser and start again, then restore a backup or open your team's shared file. Backups and shared files are not touched.</p><button class="danger small" data-act="lockForget">Erase Headroom's data in this browser</button></details></div>`;
}
/* the part of Settings → Your data that turns the lock on or off */
function viewLockSettings() {
  if (lockOn()) return `<h3>Passphrase lock: on</h3><p class="small-t">What Headroom keeps in this browser is encrypted. Each time you open Headroom, you enter the passphrase. Your shared team file, downloaded backups and reports are not encrypted, so keep them in a safe place.</p>
  <div class="row"><button data-act="lockNow">Lock now</button></div>
  <div class="row"><label for="lockOffPass">Passphrase</label><input id="lockOffPass" type="password" autocomplete="current-password" style="width:200px"><button data-act="lockOff"${LOCK.busy ? " disabled" : ""}>Turn off the lock</button></div>`;
  if (!lockAvailable()) return "";
  return `<h3>Passphrase lock</h3><p class="small-t">Optional. In Chrome and Edge, other pages opened from files on this computer can read what Headroom keeps in the browser. A passphrase encrypts it, and you enter it each time you open Headroom. If you forget it, the data in this browser can't be recovered, so download a backup first. The shared team file, backups and reports stay readable files.</p>
  <div class="row"><label for="lockNew">Passphrase</label><input id="lockNew" type="password" autocomplete="new-password" minlength="12" aria-describedby="lockHint" style="width:200px"><label for="lockNew2">Again</label><input id="lockNew2" type="password" autocomplete="new-password" minlength="12" style="width:200px"><button data-act="lockOn"${LOCK.busy ? " disabled" : ""}>${LOCK.busy ? "Turning on…" : "Turn on the lock"}</button></div>
  <p class="muted small-t" id="lockHint">At least 12 characters. A few unrelated words are easy to remember and hard to guess.</p>`;
}
