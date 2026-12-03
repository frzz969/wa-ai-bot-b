'use strict';

const { fetchJsonSafe } = require('../../../../lib/api/http-client');
const { getAllowlist } = require('../../../../lib/api/allowlist');

function safeStr(v) {
  if (v == null) return '';
  return String(v).replace(/\s+/g, ' ').trim();
}

module.exports = {
  name: 'wiki',
  aliases: ['wikipedia'],
  description: 'Cari ringkasan artikel Wikipedia (Indonesia)',
  cooldown: 6000,
  async execute(ctx) {
    const q = safeStr(ctx.args || ctx.text || '');
    if (!q) {
      await ctx.reply('Contoh: .wiki Soekarno');
      return;
    }
    try {
      const searchUrl = `https://id.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&utf8=1&srlimit=1`;
      const sr = await fetchJsonSafe({
        url: searchUrl,
        allowlist: getAllowlist('wikipedia'),
        timeoutMs: 15000,
        headers: { 'User-Agent': 'wa-ai-bot-b/1.0' },
      });
      const hits = sr.data && sr.data.query && Array.isArray(sr.data.query.search) ? sr.data.query.search : [];
      if (hits.length === 0 || !hits[0].title) {
        await ctx.reply('Tidak menemukan artikel. Coba kata kunci lain.');
        return;
      }
      const title = hits[0].title;
      const sumUrl = `https://id.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
      const sum = await fetchJsonSafe({
        url: sumUrl,
        allowlist: getAllowlist('wikipedia'),
        timeoutMs: 15000,
        headers: { 'User-Agent': 'wa-ai-bot-b/1.0' },
      });
      const d = sum.data || {};
      const t = safeStr(d.title || title);
      const extract = safeStr(d.extract || '');
      const pageUrl = safeStr((d.content_urls && d.content_urls.desktop && d.content_urls.desktop.page) || `https://id.wikipedia.org/wiki/${encodeURIComponent(title)}`);
      const snippet = extract.length > 800 ? `${extract.slice(0, 800).trim()}…` : extract;
      const msg = `📖 *${t}*\n\n${snippet || '(Ringkasan tidak tersedia)'}\n\n🔗 ${pageUrl}`;
      await ctx.reply(msg);
    } catch (e) {
      const m = e && e.message ? String(e.message) : '';
      if (m.includes('Waktu habis')) {
        await ctx.reply('Waktu habis. Coba lagi sebentar.');
      } else if (m.includes('Host tidak diizinkan')) {
        await ctx.reply('Gagal mengambil data. Sumber tidak diizinkan.');
      } else {
        await ctx.reply('Gagal mengambil ringkasan Wikipedia. Coba lagi sebentar.');
      }
    }
  },
};
