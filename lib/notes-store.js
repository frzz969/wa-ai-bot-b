const fs = require('fs');
const path = require('path');

const DB_DIR = path.join(__dirname, '..', 'database');
const FILE = path.join(DB_DIR, 'notes.json');
const TMP_FILE = path.join(DB_DIR, 'notes.json.tmp');

function ensureDir() {
  try { fs.mkdirSync(DB_DIR, { recursive: true }); } catch { /* ignore */ }
}

function loadNotes() {
  ensureDir();
  try {
    if (!fs.existsSync(FILE)) {
      fs.writeFileSync(FILE, JSON.stringify([], null, 2));
      return [];
    }
    const raw = fs.readFileSync(FILE, 'utf8').trim();
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    try {
      const bakRaw = fs.readFileSync(FILE + '.bak', 'utf8').trim();
      if (bakRaw) {
        console.error('[notes-store] file korup, pulih dari .bak:', e?.message || e);
        const arr = JSON.parse(bakRaw);
        return Array.isArray(arr) ? arr : [];
      }
    } catch {}
    console.error('[notes-store] file korup dan .bak tidak ada:', e?.message || e);
    return [];
  }
}

function saveNotes(arr) {
  ensureDir();
  try {
    const json = JSON.stringify(arr, null, 2);
    fs.writeFileSync(TMP_FILE, json, 'utf8');
    try { if (fs.existsSync(FILE)) fs.copyFileSync(FILE, FILE + '.bak'); } catch {}
    fs.renameSync(TMP_FILE, FILE);
  } catch {
    try { if (fs.existsSync(TMP_FILE)) fs.unlinkSync(TMP_FILE); } catch { /* ignore */ }
  }
}

function listNotes(limit = 20) {
  const arr = loadNotes();
  const n = Math.max(1, Math.min(50, Number(limit || 20)));
  if (!Array.isArray(arr) || arr.length === 0) return [];
  return arr.slice(-n);
}

function addNote({ text, sender, time }) {
  const arr = loadNotes();
  arr.push({
    text: String(text || '').trim(),
    sender: String(sender || '').trim(),
    time: time || new Date().toISOString(),
  });
  saveNotes(arr);
  return arr[arr.length - 1];
}

module.exports = { loadNotes, saveNotes, listNotes, addNote };
