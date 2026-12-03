// handlers/menu.js - menu bot SONEZZ.
//
// MODE:
//   .menu            -> ringkasan + navigasi
//   .menu all        -> semua command (dikirim chat, dipecah bila perlu)
//   .menu list       -> daftar kategori (turun, satu per baris)
//   .menu <kategori> -> isi satu kategori
//
// BADGE: reply:true = perlu reply pesan, owner:true = owner only.
// Item ['@grup', 'Label'] = sub-judul (mis. "Reply gambar untuk:").
//
// CATATAN NAMA: tiap fitur hanya punya SATU nama command. Fitur yang punya padanan
// di lane bot sendiri memakai nama itu (mis. .weather, bukan .jcuaca), dan command
// Jere yang dobel (.txt2img, .upscale, .jkuis, .dltt, ...) sudah dihapus.
// Semua alias berawalan "j" dibuang.
const CATEGORIES = [
  { tag: 'bot', title: '🤖 BOT', items: [
    ['menu', 'tampilkan menu ini'],
    ['help', 'sama dengan .menu'],
    ['about', 'info tentang bot'],
    ['status', 'cek status bot'],
    ['ping', 'cek respon bot'],
    ['rules', 'peraturan bot'],
  ] },
  { tag: 'chat', title: '💬 CHAT', items: [
    ['ai', 'tanya AI (mengingat 10 pesan)'],
    ['@grup', 'Lihat/ubah gaya:'],
    ['talk', 'mode curhat gaya lembut'],
    ['stoptalk', 'keluar dari mode curhat'],
    ['new', 'mulai chat baru + sapaan'],
    ['clear', 'hapus ingatan'],
    ['memory', 'lihat ingatan'],
    ['model', 'lihat model aktif'],
  ] },
  { tag: 'ai', title: '🧠 AI TOOLS', items: [
    ['ask', 'tanya apa saja'],
    ['explain', 'jelaskan sederhana'],
    ['summarize', 'ringkas teks'],
    ['rewrite', 'tulis ulang dengan gaya berbeda'],
    ['translate', 'terjemahkan ID ⇄ EN'],
    ['ideas', 'buat 7 ide'],
    ['qr', 'buat QR dari teks'],
  ] },
  { tag: 'code', title: '💻 CODING', items: [
    ['code', 'buatkan kode'],
    ['debug', 'analisis error'],
    ['fix', 'perbaiki kode'],
  ] },
  { tag: 'web', title: '🌐 WEB & INFO', items: [
    ['search', 'cari informasi di web'],
    ['news', 'berita terbaru'],
    ['time', 'cek waktu lokal'],
    ['akademik', 'cari publikasi/metadata (OpenAlex) · alias .jurnal/.paper'],
    ['crossref', 'cari metadata publikasi (Crossref)'],
    ['wiki', 'ringkasan Wikipedia Indonesia · alias .wikipedia'],
    ['cuaca', 'cek cuaca (Open-Meteo) · alias .weather'],
    ['kurs', 'konversi kurs referensi (Frankfurter) · alias .rate'],
    ['jadwalsholat', 'jadwal sholat'],
    ['quran', 'baca surat'],
    ['gempa', 'info gempa BMKG'],
    ['lirik', 'cari lirik lagu'],
    ['shortlink', 'perpendek link'],
    ['kbbi', 'arti kata KBBI'],
    ['animesaran', 'rekomendasi anime'],
    ['cnn', 'berita CNN'],
    ['kompas', 'berita Kompas'],
    ['detik', 'berita Detik'],
    ['tempo', 'berita Tempo'],
    ['okezone', 'berita Okezone'],
    ['tribun', 'berita Tribun'],
    ['cnbc', 'berita CNBC'],
  ] },
  // Tag tetap 'downloader' (bukan 'download') supaya .menu downloader tetap jalan,
  // sekaligus .menu download ikut resolve lewat pencocokan tag.includes().
  // Gogh: DOWNLOADER + API PUBLIK + DOWNLOAD LAIN digabung, urutan & deskripsi utuh.
  { tag: 'downloader', title: '⬇️ DOWNLOAD', items: [
    ['@grup', 'Umum:'],
    ['play', 'cari + download MP3'],
    ['ytmp3', 'YouTube jadi MP3'],
    ['ytmp4', 'YouTube jadi MP4 (maks. 720p)'],
    ['tiktok', 'download TikTok'],
    ['fbdl', 'download video Facebook'],
    ['igdl', 'download video Instagram'],
    ['@grup', 'API gratis:'],
    ['aio', 'download multi-platform via API gratis'],
    ['spotify', 'audio Spotify via API gratis'],
    ['gdrive', 'download file Google Drive'],
    ['deepsearch', 'riset singkat via AI publik'],
    ['@grup', 'Lainnya:'],
    ['dlcapcut', 'download CapCut'],
    ['dlmediafire', 'download MediaFire · alias .dlmf'],
    ['dlterabox', 'download TeraBox · alias .dltb'],
    ['dlsfile', 'download SFile'],
    ['dldouyin', 'download Douyin'],
    ['dlsnack', 'download SnackVideo'],
    ['dltwitter', 'download X/Twitter · alias .dlx'],
    ['dlsound', 'download SoundCloud'],
    ['dlapple', 'download Apple Music'],
    ['dlpin', 'download Pinterest'],
    ['dlthreads', 'download Threads'],
    ['dltele', 'download stiker Telegram'],
    ['dlfast', 'multi-platform'],
  ] },
  { tag: 'sticker', title: '🎭 STICKER & MEDIA', items: [
    ['@grup', 'Reply gambar untuk:'],
    ['stickerwm', 'watermark', { reply: true }],
    ['triggered', 'efek triggered', { reply: true }],
    ['@grup', 'Reply stiker untuk:'],
    ['toimg', 'stiker jadi gambar', { reply: true }],
    ['@grup', 'Gambar atau teks:'],
    ['stiker', 'gambar/teks jadi stiker', { reply: true }],
    ['emoji', 'emoji jadi gambar'],
    ['iqc', 'quote iPhone online'],
    // iqclocal hanya muncul di menu saat saklar env IQCLOCAL_ENABLED=1
    ...(process.env.IQCLOCAL_ENABLED === '1' ? [['iqclocal', 'quote iPhone offline (cadangan)']] : []),
  ] },
  { tag: 'vision', title: '👁️ VISION & VOICE', items: [
    ['@grup', 'Gambar — tanya AI tentang gambar:'],
    ['ai', 'analisis gambar', { reply: true }],
    ['ocr', 'baca tulisan di gambar', { reply: true }],
    ['describe', 'deskripsikan gambar', { reply: true }],
    ['analyze', 'analisis gambar mendalam', { reply: true }],
    ['@grup', 'Reply voice note untuk:'],
    ['vn', 'transkrip voice note', { reply: true }],
    ['@grup', 'Langsung:'],
    ['tts', 'ubah teks menjadi suara'],
  ] },
  { tag: 'creative', title: '🎨 CREATIVE', items: [
    ['img', 'buat gambar dari prompt'],
    ['brat', 'stiker teks ala Brat'],
    ['caption', 'caption media sosial'],
    ['story', 'cerita pendek'],
    ['prompt', 'prompt gambar detail'],
    ['nulis', 'tulisan tangan di buku'],
  ] },
  { tag: 'tools', title: '🛠️ TOOLS', items: [
    ['@grup', 'Langsung:'],
    ['morse', 'teks jadi sandi Morse'],
    ['dmorse', 'sandi Morse jadi teks'],
    ['calc', 'hitung cepat'],
    ['@grup', 'Reply media untuk:'],
    ['tourl', 'upload media jadi link', { reply: true }],
    ['toimage', 'gambar jadi gambar 512px', { reply: true }],
    ['tovn', 'audio/video jadi VN', { reply: true }],
    ['removebg', 'hapus background gambar', { reply: true }],
    ['hd', 'HD-kan gambar', { reply: true }],
    ['qrdetect', 'baca isi QR di gambar', { reply: true }],
    ['blurface', 'blur wajah di gambar', { reply: true }],
    ['ampremfree', 'kirim link premium AM ke gmail'],
    ['amverif', 'verifikasi link AM'],
    ['ampremtemp', 'generate premium AM email temp (max 2)'],
  ] },
  { tag: 'minigame', title: '🎮 MINI GAME', items: [
    ['ttt', 'main TicTacToe lawan bot'],
    ['kuis', 'soal acak'],
    ['kuislist', 'daftar kategori kuis'],
    ['jawab', 'jawab soal kuis'],
    ['suit', 'main suit'],
    ['slot', 'main slot'],
    ['tebakgambar', 'tebak gambar'],
    ['tebaklogo', 'tebak logo'],
    ['tebaklagu', 'tebak lagu'],
    ['caklontong', 'kuis cak lontong'],
    ['family100', 'kuis family 100'],
    ['asahotak', 'asah otak'],
    ['susunkata', 'susun kata'],
  ] },
  // FUN = hiburan ringan saja. Primbon, menfess/anon, fake, dan religi punya kategori sendiri.
  { tag: 'fun', title: '🎉 FUN', items: [
    ['truth', 'truth or dare'],
    ['dare', 'truth or dare'],
    ['ship', 'cek kecocokan'],
    ['pantun', 'pantun random'],
    ['pilih', 'pilihkan satu'],
    ['coinflip', 'lempar koin'],
    ['dadu', 'lempar dadu'],
    ['8ball', 'Magic 8-Ball'],
    ['puji', 'pujian random'],
    ['quotes', 'quote motivasi'],
    ['animequotes', 'quote anime random'],
    ['fakta', 'fakta unik'],
    ['stickerpack', 'paket stiker · alias .spack'],
    ['ppcouple', 'pp couple random · alias .ppcp'],
    ['ephoto', 'efek foto teks'],
  ] },
  { tag: 'primbon', title: '🧿 PRIMBON & RAMALAN', items: [
    ['tarot', 'kartu tarot harianmu'],
    ['zodiak', 'karakter zodiak'],
    ['weton', 'hitung weton Jawa'],
    ['ramal', 'ramalan hari ini'],
    ['keberuntungan', 'persen hoki · alias .hoki'],
    ['mimpi', 'tafsir mimpi'],
    ['karakter', 'baca karakter'],
    ['primbon', '11 primbon Jawa'],
    ['primbonlist', 'daftar primbon'],
  ] },
  { tag: 'anon', title: '💌 ANON & MENFESS', items: [
    ['@grup', 'Anon chat:'],
    ['start', 'mulai anon chat'],
    ['next', 'ganti partner anon'],
    ['stop', 'berhenti anon chat'],
    ['kirim', 'kirim pesan anon'],
    ['@grup', 'Menfess:'],
    ['menfess', 'kirim pesan rahasia'],
    ['balasmenfess', 'balas menfess via ID'],
    ['stopmenfess', 'tutup thread menfess'],
  ] },
  { tag: 'fake', title: '🖼️ FAKE & GENERATOR', items: [
    ['@grup', 'Simulasi tampilan (untuk meme, bukan bukti asli):'],
    ['fakeig', 'fake post IG'],
    ['faketwit', 'fake tweet · alias .faketweet'],
    ['fakestory', 'fake story'],
    ['fakenotif', 'fake notifikasi'],
    ['fakegc', 'fake chat grup'],
    ['fakewa', 'buat tampilan WA palsu'],
    ['fakecall', 'fake call iOS'],
    ['fakedana', 'simulasi tampilan saldo (meme)'],
    ['@grup', 'Meme:'],
    ['qc', 'quote WhatsApp palsu'],
    ['drake', 'meme Drake'],
    ['smeme', 'meme (reply gambar/URL)', { reply: true }],
  ] },
  { tag: 'religi', title: '📖 RELIGI', items: [
    ['alkitab', 'baca Alkitab'],
  ] },
  { tag: 'rpg', title: '⚔️ RPG', items: [
    ['dash', 'main SPEEDY DASH'],
    ['fish', 'memancing'],
    ['mine', 'menambang'],
    ['quest', 'misi harian'],
    ['profile', 'profil RPG kamu'],
    ['leaderboard', 'peringkat level'],
    ['heal', 'pulihkan HP'],
  ] },
  { tag: 'group', title: '👥 GROUP', items: [
    ['tagall', 'sebut semua anggota'],
    ['hidetag', 'sebut tanpa daftar'],
    ['kick', 'keluarkan anggota'],
    ['add', 'tambah anggota'],
    ['promote', 'jadikan admin'],
    ['demote', 'turunkan admin'],
    ['linkgc', 'link invite grup'],
    ['group', 'buka/tutup grup'],
    ['setname', 'ganti nama grup'],
    ['setdesc', 'ganti deskripsi grup'],
    ['grouplist', 'daftar grup bot'],
    ['listadmin', 'daftar admin grup'],
    ['infogc', 'info grup'],
    ['welcome', 'sambutan anggota'],
    ['antilink', 'hapus link otomatis'],
    ['antiflood', 'anti-spam'],
    ['badword', 'kelola kata terlarang'],
    ['warn', 'peringatan member'],
    ['unwarn', 'hapus peringatan'],
    ['cekwarn', 'cek peringatan'],
    ['groupset', 'pengaturan grup'],
    ['afk', 'mode AFK'],
    ['sider', 'deteksi anggota pasif'],
    ['vote', 'mulai voting'],
    ['upvote', 'setuju voting'],
    ['downvote', 'tolak voting'],
    ['checkvote', 'hasil voting'],
    ['delvote', 'tutup voting'],
    ['votekick', 'voting kick anggota'],
    ['mute', 'kunci grup'],
    ['unmute', 'buka grup'],
    ['setwelcome', 'teks sambutan'],
    ['setleft', 'teks perpisahan'],
    ['resetlink', 'ganti link invite'],
    ['ephemeral', 'pesan sementara'],
  ] },
  { tag: 'economy', title: '💰 ECONOMY', items: [
    ['daily', 'klaim harian'],
    ['work', 'kerja untuk mendapatkan saldo'],
    ['bank', 'info bank'],
    ['balance', 'cek saldo (cash + bank)'],
    ['level', 'cek XP & level'],
    ['limit', 'sisa limit harian'],
    ['transfer', 'kirim saldo'],
    ['mining', 'nambang saldo (cooldown 5 menit)'],
    ['tukar', 'tukar koin jadi limit (50 koin = 1 limit)'],
  ] },
  { tag: 'aivideo', title: '🎬 AI VIDEO & SUARA', items: [
    ['@grup', 'Langsung:'],
    ['txt2vid', 'teks jadi video · alias .video'],
    ['sora', 'video ala Sora'],
    ['suno', 'lagu AI (prompt|judul|style) · alias .lagu'],
    ['@grup', 'Reply media untuk:'],
    ['img2vid', 'gambar jadi video', { reply: true }],
    ['toanime', 'gambar jadi anime', { reply: true }],
    ['clone', 'voice clone (reply audio)', { reply: true }],
    ['swap', 'faceswap (2 gambar)', { reply: true }],
  ] },
  { tag: 'cari', title: '🔎 CARI', items: [
    ['otaku', 'cari anime Otakudesu'],
    ['otakudet', 'detail anime'],
    ['komik', 'cari komik Komikindo'],
    ['movie', 'cari film Moviebox'],
    ['viu', 'cari drama Viu'],
    ['yts', 'cari video YouTube'],
    ['pin', 'cari Pinterest'],
    ['genius', 'cari lagu Genius'],
    ['wallpaper', 'wallpaper random'],
  ] },
  { tag: 'stalk', title: '🕵️ STALK', items: [
    ['igstalk', 'stalk Instagram'],
    ['ttstalk', 'stalk TikTok'],
    ['ytstalk', 'stalk YouTube'],
    ['ghstalk', 'stalk GitHub'],
    ['robstalk', 'stalk Roblox'],
  ] },
  { tag: 'islami', title: '🕌 ISLAMI', items: [
    ['asmaulhusna', 'daftar asmaul husna'],
    ['ayatkursi', 'baca ayat kursi'],
    ['niatsholat', 'niat sholat'],
    ['bacaansholat', 'bacaan sholat'],
    ['doaharian', 'doa harian'],
    ['doatahlil', 'doa tahlil'],
    ['kisahnabi', 'kisah nabi'],
    ['quotesislami', 'quote islami'],
  ] },
  { tag: 'gameinfo', title: '🎯 GAME INFO', items: [
    ['mlbb', 'build MLBB'],
    ['mlbbtier', 'tier MLBB'],
    ['ff', 'info Free Fire'],
  ] },
  { tag: 'ekstra', title: '🧰 UTILITAS', items: [
    ['libur', 'hari libur nasional'],
    ['style', 'variasi gaya teks'],
    ['os', 'info server'],
  ] },
  { tag: 'owner', title: '👑 OWNER', items: [
    ['run', 'eksekusi JS', { owner: true }],
    ['backup', 'ringkasan file database', { owner: true }],
    ['plugins', 'list/baca command', { owner: true }],
    ['join', 'bot join grup', { owner: true }],
  ] },
];

const RUL = '━━━━━━━━━━━━━━━━━━━━━━━━━━━━';
const FOOTER_NOTE = '> powered by *Sonezz* · ai · media · utility';

let PREFIX_ = '.';

function nowParts() {
  const d = new Date();
  let time = '', date = '';
  try {
    time = d.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
  } catch { time = d.toTimeString().slice(0, 5); }
  try {
    date = d.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' });
  } catch { date = d.toDateString(); }
  return { time, date };
}

function pluginCount() {
  try { return require('../lib/plugin-loader').loadPlugins().length; } catch { return 0; }
}

// capabilities.js adalah turunan resmi dari CATEGORIES di atas. Kita pakai untuk
// validasi (mis. memastikan registry tidak kosong / sinkron) TANPA mengubah
// tampilan menu: header "▸ plugin : N file" tetap memakai pluginCount().
function capabilityCount() {
  try { return require('../lib/capabilities').listCapabilities().length; } catch { return 0; }
}

function badges(f) {
  const b = [];
  if (f && f.reply) b.push('💬');
  if (f && f.owner) b.push('👑');
  return b.length ? ' ' + b.join('') : '';
}

function header(pushName, prefix, opts = {}) {
  const { time, date } = nowParts();
  const role = opts.isOwner ? '👑 owner' : 'user';
  return (
`${RUL}\n` +
`*SONEZZ AI ASSISTANT*\n` +
`AI · Media · Utility\n` +
`${RUL}\n\n` +
`Halo kak *${String(pushName).toLowerCase()}* 👋, ada yang bisa dibantu?\n` +
`🕐 ${date} · 🔑 Prefix \`${prefix}\`\n\n` +
`*kamu*\n` +
`▸ nama   : ${String(pushName).toLowerCase()}\n` +
`▸ role   : ${role}\n` +
`▸ plugin : ${pluginCount()} file\n` +
`▸ uptime : ${time} wib`
  );
}

// Kotak TANPA tepi kanan (╭─「 T 」 / ╰─) -> tidak pernah miring di font WA.
// Baris "│" kosong memisahkan sub-judul.
function renderCategoryBox(cat) {
  const out = [`╭─「 ${cat.title} 」`];
  let first = true;
  for (const [n, d, f] of cat.items) {
    if (n === '@grup') {
      if (!first) out.push('│');
      out.push(`│ ${d}`);
      first = false;
      continue;
    }
    out.push(`│ ▸ ${PREFIX_}${n}${badges(f)} — ${d}`);
  }
  out.push('╰─');
  return out.join('\n');
}

function renderCategoryFull(cat) {
  const out = [];
  for (const [n, d, f] of cat.items) {
    if (n === '@grup') { out.push(''); out.push(`*${d}*`); continue; }
    out.push(`▸ ${PREFIX_}${n}${badges(f)} — ${d}`);
  }
  return `${RUL}\n*${cat.title}*\n${RUL}\n` + out.join('\n');
}

function findCategory(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;
  return (
    CATEGORIES.find((c) => c.tag === q) ||
    CATEGORIES.find((c) => c.tag.includes(q)) ||
    CATEGORIES.find((c) => c.title.toLowerCase().includes(q)) ||
    CATEGORIES.find((c) => c.items.some(([n]) => n === q))
  ) || null;
}

function defaultMode(pushName, prefix, opts) {
  PREFIX_ = prefix;
  return (
header(pushName, prefix, opts) +
`\n\n${RUL}\n` +
`*NAVIGASI*\n` +
`▸ \`${prefix}menu all\` — semua fitur bot\n` +
`▸ \`${prefix}menu list\` — daftar kategori\n` +
`▸ \`${prefix}menu <kategori>\` — isi satu kategori\n` +
`▸ \`${prefix}ping\` — cek respon bot\n\n` +
`*Private* → chat langsung\n` +
`*Group* → gunakan \`${prefix}\` atau mention bot\n` +
`${RUL}\n\n` +
FOOTER_NOTE
  );
}

function listMode(prefix, opts, pushName) {
  PREFIX_ = prefix;
  const rows = CATEGORIES.map((c) => `▸ \`${prefix}menu ${c.tag}\` — ${c.title}`);
  return (
header(pushName || 'kak', prefix, opts) +
`\n\n${RUL}\n*KATEGORI* (${CATEGORIES.length})\n${RUL}\n` +
rows.join('\n') +
`\n\n> ketik \`${prefix}menu <kategori>\` untuk lihat isi satu kategori\n\n` +
FOOTER_NOTE
  );
}

function allMode(prefix, pushName) {
  PREFIX_ = prefix;
  const { date } = nowParts();
  return (
`${RUL}\n` +
`*SONEZZ AI ASSISTANT*\n` +
`AI · Media · Utility\n` +
`${RUL}\n\n` +
`Halo kak *${String(pushName || 'kak').toLowerCase()}* 👋, ada yang bisa dibantu?\n` +
`🕐 ${date} · 🔑 Prefix \`${prefix}\`\n\n` +
CATEGORIES.map(renderCategoryBox).join('\n\n') +
`\n\n${RUL}\n` +
`*Private* → chat langsung\n` +
`*Group* → gunakan \`${prefix}\` atau mention bot\n` +
`${RUL}\n\n` +
FOOTER_NOTE
  );
}

function categoryMode(query, prefix, opts, pushName) {
  PREFIX_ = prefix;
  const cat = findCategory(query);
  if (!cat) {
    return defaultMode(pushName || 'kak', prefix, opts) +
      `\n\n❌ Kategori *"${query}"* tidak ada. Coba \`${prefix}menu list\` untuk daftar kategori.`;
  }
  return (
renderCategoryFull(cat) +
`\n\n> \`${prefix}menu all\` — semua kategori · \`${prefix}menu list\` — daftar kategori\n\n` +
FOOTER_NOTE
  );
}

function buildMenu(pushName, prefix, mode, opts) {
  if (prefix === undefined) { prefix = pushName; pushName = 'kak'; }
  pushName = String(pushName || '').trim() || 'kak';
  prefix = String(prefix == null ? '.' : prefix);
  const o = opts || {};
  const q = String(mode || '').trim().toLowerCase();
  PREFIX_ = prefix;
  if (q === 'all') return allMode(prefix, pushName);
  if (q === 'list' || q === 'kategori' || q === 'category') return listMode(prefix, o, pushName);
  if (q) return categoryMode(q, prefix, o, pushName);
  return defaultMode(pushName, prefix, o);
}

function menuText(pushName, prefix, mode, opts) {
  return buildMenu(pushName, prefix, mode, opts);
}

function splitMessage(text, max = 3600) {
  const out = [];
  let cur = '';
  for (const lineText of String(text).split('\n')) {
    if (cur.length + lineText.length + 1 > max) {
      if (cur) out.push(cur);
      cur = '';
    }
    cur += (cur ? '\n' : '') + lineText;
  }
  if (cur) out.push(cur);
  return out.length ? out : [''];
}

module.exports = { menuText, buildMenu, splitMessage, CATEGORIES, findCategory, capabilityCount };
