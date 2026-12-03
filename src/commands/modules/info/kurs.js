'use strict';

const { fetchJsonSafe } = require('../../../../lib/api/http-client');
const { getAllowlist } = require('../../../../lib/api/allowlist');

function safeStr(v) {
  if (v == null) return '';
  return String(v).replace(/\s+/g, ' ').trim();
}

function parseKursArgs(input) {
  const raw = safeStr(input);
  if (!raw) return null;
  const s = raw.replace(/\s+to\s+/i, ' ').trim();
  const codes = s.match(/[A-Za-z]{3}/g);
  if (!codes || codes.length < 2) return null;
  const from = codes[0].toUpperCase();
  const to = codes[1].toUpperCase();
  const numMatch = s.match(/(\d+(?:[.,]\d+)?)/);
  let amount = 1;
  if (numMatch) {
    amount = parseFloat(numMatch[1].replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) amount = 1;
  }
  return { amount, from, to };
}

module.exports = {
  name: 'kurs',
  aliases: ['rate'],
  description: 'Konversi kurs (Frankfurter, referensi)',
  cooldown: 6000,
  async execute(ctx) {
    const parsed = parseKursArgs(ctx.args || ctx.text || '');
    if (!parsed) {
      await ctx.reply('Contoh: .kurs 100 USD IDR\natau: .kurs USD to IDR\natau: .kurs usd idr 100');
      return;
    }
    const { amount, from, to } = parsed;
    if (from === to) {
      await ctx.reply(`${amount} ${from} = ${amount} ${to}`);
      return;
    }
    try {
      const url = `https://api.frankfurter.app/latest?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
      const res = await fetchJsonSafe({
        url,
        allowlist: getAllowlist('frankfurter'),
        timeoutMs: 15000,
      });
      const data = res.data || {};
      const rates = data.rates && typeof data.rates === 'object' ? data.rates : null;
      const rate = rates ? rates[to] : null;
      if (rate == null || !Number.isFinite(Number(rate))) {
        await ctx.reply('Kode mata uang tidak didukung atau tidak ada data. Coba kode lain (mis. USD, IDR, EUR).');
        return;
      }
      const r = Number(rate);
      const converted = amount * r;
      const date = safeStr(data.date || '');
      const msg =
        `💱 *Kurs (referensi)*\n` +
        `${amount} ${from} = ${converted.toLocaleString('id-ID', { maximumFractionDigits: 6 })} ${to}\n` +
        `Nilai: 1 ${from} = ${r.toLocaleString('id-ID', { maximumFractionDigits: 6 })} ${to}` +
        (date ? `\nTanggal: ${date}` : '') +
        `\n\nℹ️ Kurs referensi, bukan kurs transaksi bank.`;
      await ctx.reply(msg);
    } catch (e) {
      const m = e && e.message ? String(e.message) : '';
      if (m.includes('Waktu habis')) {
        await ctx.reply('Waktu habis. Coba lagi sebentar.');
      } else if (m.includes('Host tidak diizinkan')) {
        await ctx.reply('Gagal mengambil data. Sumber tidak diizinkan.');
      } else if (m.includes('Gagal mengambil data')) {
        await ctx.reply('Gagal mengambil data kurs. Periksa kode mata uang atau coba lagi.');
      } else {
        await ctx.reply('Gagal mengambil data kurs. Coba lagi sebentar.');
      }
    }
  },
};
