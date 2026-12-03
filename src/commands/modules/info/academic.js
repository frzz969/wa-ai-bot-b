'use strict';

const { fetchJsonSafe } = require('../../../../lib/api/http-client');
const { getAllowlist } = require('../../../../lib/api/allowlist');

function safeStr(v) {
  if (v == null) return '';
  return String(v).replace(/\s+/g, ' ').trim();
}

function shortAuthors(authors) {
  if (!Array.isArray(authors) || authors.length === 0) return '';
  const names = authors
    .map((a) => {
      if (!a) return '';
      if (typeof a === 'string') return a;
      // OpenAlex: a.author?.display_name or a.display_name
      if (a.author && a.author.display_name) return a.author.display_name;
      if (a.display_name) return a.display_name;
      // Crossref: a.given + a.family
      const gf = [a.given, a.family].filter(Boolean).join(' ').trim();
      return gf;
    })
    .filter(Boolean);
  if (names.length === 0) return '';
  if (names.length <= 3) return names.join(', ');
  return `${names.slice(0, 3).join(', ')} dkk.`;
}

function pickYearFromDateParts(dp) {
  if (!Array.isArray(dp) || !Array.isArray(dp[0])) return '';
  const y = dp[0][0];
  return y ? String(y) : '';
}

function formatOpenAlexItem(it, idx) {
  const title = safeStr(it.title || it.display_name || '(tanpa judul)');
  const year = it.publication_year ? String(it.publication_year) : '';
  const doi = safeStr(it.doi || '').replace(/^https?:\/\/doi\.org\//i, '');
  const url = safeStr(it.primary_location && it.primary_location.landing_page_url) || safeStr(it.id) || '';
  const authors = shortAuthors(it.authorships);
  const type = safeStr(it.type || '');
  const lines = [`${idx}. *${title}*`];
  const meta = [];
  if (authors) meta.push(authors);
  if (year) meta.push(year);
  if (type) meta.push(type);
  if (meta.length) lines.push(`   ${meta.join(' • ')}`);
  if (doi) lines.push(`   DOI: ${doi}`);
  if (url) lines.push(`   ${url}`);
  return lines.join('\n');
}

function formatCrossrefItem(it, idx) {
  const titleArr = Array.isArray(it.title) ? it.title : [];
  const title = safeStr(titleArr[0] || '(tanpa judul)');
  const year = pickYearFromDateParts(it.published && it.published['date-parts'])
    || pickYearFromDateParts(it['published-print'] && it['published-print']['date-parts'])
    || pickYearFromDateParts(it['published-online'] && it['published-online']['date-parts'])
    || '';
  const doi = safeStr(it.DOI || '');
  const url = safeStr(it.URL || (doi ? `https://doi.org/${doi}` : ''));
  const authors = shortAuthors(it.author);
  const type = safeStr(it.type || '');
  const lines = [`${idx}. *${title}*`];
  const meta = [];
  if (authors) meta.push(authors);
  if (year) meta.push(year);
  if (type) meta.push(type);
  if (meta.length) lines.push(`   ${meta.join(' • ')}`);
  if (doi) lines.push(`   DOI: ${doi}`);
  if (url) lines.push(`   ${url}`);
  return lines.join('\n');
}

async function runOpenAlex(ctx, query) {
  const q = safeStr(query);
  if (!q) {
    await ctx.reply('Contoh: .akademik machine learning pendidikan\nAtau: .paper climate change');
    return;
  }
  const url = `https://api.openalex.org/works?search=${encodeURIComponent(q)}&per_page=5`;
  try {
    const { data } = await fetchJsonSafe({
      url,
      allowlist: getAllowlist('openalex'),
      timeoutMs: 20000,
    });
    const results = Array.isArray(data && data.results) ? data.results.slice(0, 5) : [];
    if (results.length === 0) {
      await ctx.reply('Tidak ada hasil. Coba kata kunci lain.');
      return;
    }
    const body = results.map((it, i) => formatOpenAlexItem(it, i + 1)).join('\n\n');
    const msg = `📚 *Hasil publikasi/metadata (bisa jurnal/paper/preprint/buku tergantung sumber)*\nSumber: OpenAlex\nKata kunci: ${q}\n\n${body}`;
    await ctx.reply(msg);
  } catch (e) {
    const m = e && e.message ? String(e.message) : '';
    if (m.includes('Host tidak diizinkan')) {
      await ctx.reply('Gagal mengambil data. Sumber tidak diizinkan.');
    } else if (m.includes('Waktu habis')) {
      await ctx.reply('Waktu habis. Coba lagi sebentar.');
    } else {
      await ctx.reply('Gagal mengambil data akademik. Coba lagi sebentar.');
    }
  }
}

async function runCrossref(ctx, query) {
  const q = safeStr(query);
  if (!q) {
    await ctx.reply('Contoh: .crossref deep learning');
    return;
  }
  const url = `https://api.crossref.org/works?query=${encodeURIComponent(q)}&rows=5`;
  try {
    const { data } = await fetchJsonSafe({
      url,
      allowlist: getAllowlist('crossref'),
      timeoutMs: 20000,
      headers: { 'User-Agent': 'wa-ai-bot-b/1.0 (mailto:local@localhost)' },
    });
    const items = data && data.message && Array.isArray(data.message.items) ? data.message.items.slice(0, 5) : [];
    if (items.length === 0) {
      await ctx.reply('Tidak ada hasil. Coba kata kunci lain.');
      return;
    }
    const body = items.map((it, i) => formatCrossrefItem(it, i + 1)).join('\n\n');
    const msg = `📚 *Hasil publikasi/metadata (bisa jurnal/paper/preprint/buku tergantung sumber)*\nSumber: Crossref\nKata kunci: ${q}\n\n${body}`;
    await ctx.reply(msg);
  } catch (e) {
    const m = e && e.message ? String(e.message) : '';
    if (m.includes('Host tidak diizinkan')) {
      await ctx.reply('Gagal mengambil data. Sumber tidak diizinkan.');
    } else if (m.includes('Waktu habis')) {
      await ctx.reply('Waktu habis. Coba lagi sebentar.');
    } else {
      await ctx.reply('Gagal mengambil data Crossref. Coba lagi sebentar.');
    }
  }
}

module.exports = [
  {
    name: 'akademik',
    aliases: ['jurnal', 'paper'],
    description: 'Cari publikasi/metadata via OpenAlex (judul/penulis/tautan)',
    cooldown: 8000,
    async execute(ctx) {
      await runOpenAlex(ctx, ctx.args || ctx.text || '');
    },
  },
  {
    name: 'crossref',
    aliases: [],
    description: 'Cari metadata publikasi via Crossref',
    cooldown: 8000,
    async execute(ctx) {
      await runCrossref(ctx, ctx.args || ctx.text || '');
    },
  },
];
