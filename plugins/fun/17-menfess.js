// plugins/fun/17-menfess.js — Menfess (pesan rahasia satu arah + balasan via ID)
// Dipanggil router handlers/messages.js otomatis via lib/plugin-loader.js. Return true = tertangani.
// Kontrak: async (ctx) => boolean, ctx = { sock, m, jid, sender, cmd, args, prefix }
// State PERSISTEN di database/menfess.json (thread tidak hilang saat restart).
// Pencocokan pihak toleran LID<->PN: sender, room chat, jidAlt pesan (remoteJidAlt/
// participantAlt Baileys v7), dan resolusi dua arah getPNForLID/getLIDForPN. Setiap
// bentuk identitas yang terbukti cocok disimpan (dipelajari) agar balasan berikutnya
// tetap jalan walau mapping LID sedang gagal.
const S = require('../../handlers/state');
const { safeReply } = S;
const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '..', '..', 'database', 'menfess.json');
const MAX_THREADS = 500;
const THREAD_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const menfessMap = new Map();

function persist() {
  try {
    fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(Object.fromEntries(menfessMap)));
    fs.renameSync(tmp, DB_FILE);
  } catch (e) {
    console.error('menfess persist', e?.message || e);
  }
}

function loadThreads() {
  try {
    const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    const now = Date.now();
    for (const [id, th] of Object.entries(raw || {})) {
      if (!th || !th.a || !th.b || !th.active) continue;
      if (th.createdAt && now - th.createdAt > THREAD_TTL_MS) continue;
      menfessMap.set(id, th);
    }
  } catch {} // file belum ada / rusak -> mulai kosong
}
loadThreads();

// --- identitas: bentuk kanonik "user@lid" / "user@pn" (device suffix dibuang) ---
function canon(jid) {
  const s = String(jid || '').trim();
  if (!s || !s.includes('@')) return '';
  const user = s.split('@')[0].split(':')[0];
  if (!/^\d+$/.test(user) || s.endsWith('@g.us')) return '';
  return user + (s.includes('@lid') ? '@lid' : '@pn');
}

// Semua bentuk identitas sebuah JID: diri sendiri + hasil resolusi LID->PN dan PN->LID.
async function formsOf(sock, jid) {
  const out = new Set();
  const add = (x) => { const c = canon(x); if (c) out.add(c); };
  add(jid);
  const s = String(jid || '');
  const map = sock?.signalRepository?.lidMapping;
  if (!map) return out;
  const withTimeout = (p) => Promise.race([
    Promise.resolve(p),
    new Promise((r) => setTimeout(() => r(null), 2500)),
  ]);
  try {
    if (s.includes('@lid') && typeof map.getPNForLID === 'function') add(await withTimeout(map.getPNForLID(s)));
    if (!s.includes('@lid') && typeof map.getLIDForPN === 'function') add(await withTimeout(map.getLIDForPN(s)));
  } catch {}
  return out;
}

// Kandidat identitas pengirim pesan ini: sender, room, dan jidAlt dari key Baileys.
function senderCandidates(ctx) {
  const { m, jid, sender } = ctx;
  return [sender, jid, m?.key?.participantAlt, m?.key?.remoteJidAlt, m?.key?.participant, m?.key?.remoteJid]
    .map((x) => String(x || '')).filter(Boolean);
}

// Return 'a' | 'b' | null: pengirim adalah pihak mana dalam thread?
async function matchParty(sock, ctx, th) {
  // bentuk per kandidat mentah (untuk belajar identitas baru)
  const perCand = [];
  const candForms = new Set();
  for (const c of senderCandidates(ctx)) {
    const forms = await formsOf(sock, c);
    perCand.push({ raw: c, forms });
    for (const f of forms) candForms.add(f);
  }
  const learn = (side) => {
    const key = side === 'a' ? 'aAlts' : 'bAlts';
    const forms = side === 'a'
      ? [th.a, th.aRoom, ...(th.aAlts || [])].map(canon).filter(Boolean)
      : [th.b, th.bRoom, ...(th.bAlts || [])].map(canon).filter(Boolean);
    const raw = perCand.filter((c) => canon(c.raw) && c.forms.size && forms.some((f) => c.forms.has(f))).map((c) => c.raw);
    th[key] = [...new Set([...(th[key] || []), ...raw])].slice(0, 8);
  };
  const hit = async (side, ids) => {
    const stored = new Set(ids.map(canon).filter(Boolean));
    for (const f of candForms) if (stored.has(f)) { learn(side); return true; }
    // resolusi dua arah dari sisi tersimpan (mis. stored PN -> LID, cocok dgn sender LID)
    for (const id of ids) {
      const forms = await formsOf(sock, id);
      for (const f of candForms) if (forms.has(f)) { learn(side); return true; }
    }
    return false;
  };
  if (await hit('a', [th.a, th.aRoom, ...(th.aAlts || [])])) return 'a';
  if (await hit('b', [th.b, th.bRoom, ...(th.bAlts || [])])) return 'b';
  return null;
}

// Alfabet tanpa yang ambigu (tanpa 0/O, 1/I)
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function genId() {
  let id;
  do {
    let s = '';
    for (let i = 0; i < 6; i++) {
      s += ID_ALPHABET[Math.floor(Math.random() * ID_ALPHABET.length)];
    }
    id = '#' + s;
  } while (menfessMap.has(id));
  return id;
}

function normId(raw) {
  // Toleran: user sering copy "(#XXXXXX)" atau "#xxxxxx " dari bubble chat.
  const s = String(raw || '').trim().toUpperCase();
  if (!s) return null;
  const tok = s.split(/[\s|]+/).filter(Boolean)[0] || '';
  let m = tok.match(/^\(?#?([A-Z0-9]{6})\)?$/);
  if (!m) m = s.match(/#\s*\(?\s*([A-Z0-9]{6})/);
  if (!m) return null;
  return '#' + m[1];
}

// ID dari pesan yang di-quote (balas-swipe ke bubble menfess), bila ada.
function quotedId(ctx) {
  try {
    const q = typeof S.getQuotedText === 'function' ? S.getQuotedText(ctx.m) : '';
    const m = String(q || '').match(/\(\s*#([A-Z0-9]{6})\s*\)/i) || String(q || '').match(/#([A-Z0-9]{6})/i);
    return m ? '#' + m[1].toUpperCase() : null;
  } catch { return null; }
}

function pruneThreads() {
  const now = Date.now();
  for (const [id, th] of menfessMap) {
    if (!th.active || (th.createdAt && now - th.createdAt > THREAD_TTL_MS)) menfessMap.delete(id);
  }
  while (menfessMap.size > MAX_THREADS) {
    menfessMap.delete(menfessMap.keys().next().value);
  }
}

async function handleMenfess(ctx) {
  const { sock, m, jid, sender, cmd, args, prefix } = ctx;

  if (cmd === 'menfess') {
    const raw = String(args || '').trim();
    const sep = raw.indexOf('|');
    const numRaw = sep === -1 ? '' : raw.slice(0, sep).trim();
    const pesan = sep === -1 ? '' : raw.slice(sep + 1).trim();
    if (sep === -1 || !numRaw || !pesan) {
      await safeReply(
        sock, jid,
        `❌ Format salah.\nContoh: ${prefix}menfess 62812xxxxxxx|pesan rahasia kamu\n\n` +
        `▸ pisahkan nomor dan pesan dengan \`|\`\n` +
        `▸ pesan tidak boleh kosong`,
        m
      );
      return true;
    }
    let targetNum = String(numRaw || '').replace(/\D/g, '');
    if (targetNum.startsWith('0')) targetNum = '62' + targetNum.slice(1);
    if (!targetNum || targetNum.length < 9) {
      await safeReply(sock, jid, `❌ Nomor tujuan tidak valid.\nContoh: ${prefix}menfess 62812xxxxxxx|halo`, m);
      return true;
    }
    const targetJid = `${targetNum}@s.whatsapp.net`;
    // Kirim ke diri sendiri? Semua bentuk identitas pengirim (LID/PN/alt/resolusi)
    // vs semua bentuk target harus tidak beririsan.
    const selfForms = new Set();
    for (const c of senderCandidates(ctx)) for (const f of await formsOf(sock, c)) selfForms.add(f);
    const targetForms = await formsOf(sock, targetJid);
    let isSelf = false;
    for (const f of selfForms) if (targetForms.has(f)) { isSelf = true; break; }
    if (isSelf) {
      await safeReply(sock, jid, `❌ Tidak bisa kirim menfess ke diri sendiri.`, m);
      return true;
    }
    pruneThreads();
    const id = genId();
    menfessMap.set(id, {
      a: String(sender), b: targetJid,
      aRoom: String(jid), bRoom: targetJid,
      active: true, createdAt: Date.now(),
    });
    try {
      await sock.sendMessage(
        targetJid,
        { text:
          `💌 *Kamu dapat menfess!* (${id})\n\n` +
          `"${pesan}"\n\n` +
          `—\n` +
          `Balas: \`${prefix}balasmenfess ${id}|balasan kamu\`\n` +
          `Atau reply pesan ini lalu ketik: \`${prefix}balasmenfess balasan kamu\`\n` +
          `_Thread bisa ditutup pengirim sewaktu-waktu._`
        }
      );
    } catch (e) {
      menfessMap.delete(id);
      console.error('menfess kirim', e?.message || e);
      await safeReply(sock, jid, `❌ Gagal mengirim menfess. Nomor mungkin tidak terdaftar di WhatsApp.`, m);
      return true;
    }
    persist();
    await safeReply(
      sock, jid,
      `✅ Menfess (${id}) terkirim! Balasan akan diteruskan ke sini. Tutup: \`${prefix}stopmenfess ${id}\``,
      m
    );
    return true;
  }

  if (cmd === 'balasmenfess') {
    const raw = String(args || '').trim();
    let sep = raw.indexOf('|');
    let idRaw, balasan;
    if (sep !== -1) {
      idRaw = raw.slice(0, sep).trim();
      balasan = raw.slice(sep + 1).trim();
    } else {
      // Fallback tanpa pipa: ".balasmenfess #XXXXXX halo", atau ID diambil dari
      // pesan yang di-quote dan seluruh args adalah balasannya.
      const sp = raw.search(/\s/);
      const first = sp === -1 ? raw : raw.slice(0, sp);
      if (normId(first)) {
        idRaw = first;
        balasan = sp === -1 ? '' : raw.slice(sp + 1).trim();
      } else {
        idRaw = quotedId(ctx) || first;
        balasan = raw;
      }
    }
    const id = normId(idRaw);
    if (!id || !balasan) {
      await safeReply(
        sock, jid,
        `❌ Format salah.\nContoh: ${prefix}balasmenfess ${idRaw || '#XXXXXX'}|balasan kamu\n` +
        `Atau reply pesan menfess-nya, lalu: ${prefix}balasmenfess balasan kamu`,
        m
      );
      return true;
    }
    const th = menfessMap.get(id);
    if (!th || !th.active) {
      await safeReply(sock, jid, `❌ ID tidak dikenal / sudah ditutup.`, m);
      return true;
    }
    const side = await matchParty(sock, ctx, th);
    if (!side) {
      await safeReply(sock, jid, `❌ ID tidak dikenal / sudah ditutup.`, m);
      return true;
    }
    const lawan = side === 'a' ? th.b : th.a;
    try {
      await sock.sendMessage(
        lawan,
        { text:
          `💬 *Balasan menfess* (${id})\n\n` +
          `"${balasan}"\n\n` +
          `Balas lagi: \`${prefix}balasmenfess ${id}|...\``
        }
      );
    } catch (e) {
      console.error('balasmenfess kirim', e?.message || e);
      await safeReply(sock, jid, `❌ Gagal meneruskan balasan. Coba lagi sebentar ya.`, m);
      return true;
    }
    persist(); // simpan alt identitas yang dipelajari
    await safeReply(sock, jid, `✅ Balasan (${id}) diteruskan!`, m);
    return true;
  }

  if (cmd === 'stopmenfess') {
    const id = normId(String(args || '').trim().split(/\s+/)[0] || '') || quotedId(ctx);
    if (!id) {
      await safeReply(sock, jid, `❌ Format salah.\nContoh: ${prefix}stopmenfess #XXXXXX`, m);
      return true;
    }
    const th = menfessMap.get(id);
    if (!th || !th.active) {
      await safeReply(sock, jid, `❌ ID tidak dikenal / sudah ditutup.`, m);
      return true;
    }
    if ((await matchParty(sock, ctx, th)) !== 'a') {
      await safeReply(sock, jid, `❌ Hanya pengirim awal yang bisa menutup thread ini.`, m);
      return true;
    }
    th.active = false;
    menfessMap.delete(id);
    persist();
    await safeReply(sock, jid, `🛑 Menfess (${id}) ditutup.`, m);
    try {
      await sock.sendMessage(
        th.b,
        { text: `🛑 Thread menfess (${id}) ditutup pengirim. Balasan berikutnya tidak akan diteruskan.` }
      );
    } catch {}
    return true;
  }

  return false;
}

module.exports = { handleMenfess, _menfessMap: menfessMap };
