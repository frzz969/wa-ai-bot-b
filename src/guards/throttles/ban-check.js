// src/guards/throttles/ban-check.js — tolak user yang di-ban (CJS).
// Sumber ban: database/banned.json (array JID) bila ada; tidak ada file = tidak ada yang di-ban.
// Owner tidak pernah diblokir.
const fs = require('fs');
const path = require('path');

const BANNED_FILE = path.join(__dirname, '..', '..', '..', 'database', 'banned.json');

function loadBanned() {
  try {
    if (!fs.existsSync(BANNED_FILE)) return [];
    const raw = fs.readFileSync(BANNED_FILE, 'utf8').trim();
    if (!raw) return [];
    const d = JSON.parse(raw);
    return Array.isArray(d) ? d.map(String) : [];
  } catch (e) {
    // File ban korup: fail-closed. null = tidak bisa memverifikasi siapa pun.
    console.error('[ban-check] banned.json korup, fail-closed:', e?.message || e);
    return null;
  }
}

// Normalisasi identitas: buang domain + suffix device (:n@), bandingkan digit murni.
// Menyamakan bentuk "62812:3@s.whatsapp.net", "62812@s.whatsapp.net", "62812".
// Catatan: LID vs PN tetap beda digit — resolusi LID<->PN butuh sock (P1, identity module).
function canonId(s) {
  return String(s || '').trim().split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
}

function isBanned(sender) {
  const list = loadBanned();
  if (list === null) return true; // fail-closed saat daftar ban tidak terbaca
  const c = canonId(sender);
  if (!c) return false;
  return list.some((b) => canonId(b) === c);
}

async function checkBanned(ctx /* , command */) {
  if (ctx && ctx.isOwner) return true;
  if (isBanned(ctx && ctx.sender)) return false; // diam-diam tolak (tanpa reply)
  return true;
}

module.exports = { isBanned, checkBanned, BANNED_FILE };
