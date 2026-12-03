// plugins/tools/12-notes.js — notes (JSON file) with confirmation
// Kontrak: async (ctx) => boolean
const S = require('../../handlers/state');
const { safeReply } = S;
const { listNotes, addNote } = require('../../lib/notes-store');

const pending = new Map(); // key: jid|sender -> { text, sender, time, expiresAt }

function pkey(jid, sender) {
  return `${jid}|${sender}`;
}

function nowIso() {
  try { return new Date().toISOString(); } catch { return String(Date.now()); }
}

function isConfirmYes(t) {
  const s = String(t || '').trim().toLowerCase();
  return s === 'iya' || s === 'ya' || s === 'ok' || s === 'yes' || s === 'y';
}

function isConfirmNo(t) {
  const s = String(t || '').trim().toLowerCase();
  return s === 'batal' || s === 'no' || s === 'n' || s === 'cancel';
}

async function handleNotes(ctx) {
  const { sock, m, jid, sender, body, cmd, args, prefix } = ctx;

  // 1) confirmation flow (if pending exists for this scope)
  const pk = pkey(jid, sender);
  const pend = pending.get(pk);
  if (pend) {
    if (Date.now() > Number(pend.expiresAt || 0)) {
      pending.delete(pk);
    } else {
      const raw = String(body || '').trim();
      if (isConfirmYes(raw)) {
        pending.delete(pk);
        try {
          addNote({ text: pend.text, sender: pend.sender, time: pend.time });
          await safeReply(sock, jid, '📝 Catatan disimpan.', m);
        } catch (e) {
          console.error('notes save', e?.message || e);
          await safeReply(sock, jid, '❌ Gagal simpan catatan.', m);
        }
        return true;
      }
      if (isConfirmNo(raw)) {
        pending.delete(pk);
        await safeReply(sock, jid, '📝 Catatan dibatalkan.', m);
        return true;
      }
      await safeReply(sock, jid, 'Balas `iya` untuk simpan, atau `batal` untuk batalkan.', m);
      return true;
    }
  }

  // 2) commands
  if (cmd === 'catatan' || cmd === 'notes') {
    const a = String(args || '').trim();
    const parts = a.split(/\s+/).filter(Boolean);
    const sub = (parts[0] || '').toLowerCase();

    if (sub === 'add') {
      const text = a.slice(parts[0].length).trim();
      if (!text) {
        await safeReply(sock, jid, `Contoh: ${prefix}${cmd} add beli susu`, m);
        return true;
      }
      pending.set(pk, { text, sender: String(sender || ''), time: nowIso(), expiresAt: Date.now() + 60000 });
      await safeReply(sock, jid, `Simpan catatan ini? Balas \`iya\` (60s) atau \`batal\`.\n- ${text.slice(0, 300)}`, m);
      return true;
    }

    // list last 10
    try {
      const items = listNotes(10);
      if (!items.length) {
        await safeReply(sock, jid, '📝 Belum ada catatan.', m);
        return true;
      }
      const lines = items.map((it, i) => {
        const t = String(it.text || '').replace(/\s+/g, ' ').slice(0, 120);
        const who = String(it.sender || '').split('@')[0] || '?';
        return `${i + 1}. [${who}] ${t}`;
      });
      await safeReply(sock, jid, `📝 Catatan terakhir:\n${lines.join('\n')}`, m);
    } catch (e) {
      console.error('notes list', e?.message || e);
      await safeReply(sock, jid, '❌ Gagal baca catatan.', m);
    }
    return true;
  }

  if (cmd === 'catat') {
    const a = String(args || '').trim();
    if (!a) {
      await safeReply(sock, jid, `Contoh: ${prefix}catat beli susu`, m);
      return true;
    }
    pending.set(pk, { text: a, sender: String(sender || ''), time: nowIso(), expiresAt: Date.now() + 60000 });
    await safeReply(sock, jid, `Simpan catatan ini? Balas \`iya\` (60s) atau \`batal\`.\n- ${a.slice(0, 300)}`, m);
    return true;
  }

  return false;
}

module.exports = { handleNotes };
