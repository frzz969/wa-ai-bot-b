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
  } catch {
    return [];
  }
}

function saveNotes(arr) {
  ensureDir();
  try {
    const json = JSON.stringify(arr, null, 2);
    fs.writeFileSync(TMP_FILE, json, 'utf8');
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
