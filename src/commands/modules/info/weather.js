'use strict';

const { fetchJsonSafe } = require('../../../../lib/api/http-client');
const { getAllowlist } = require('../../../../lib/api/allowlist');

function safeStr(v) {
  if (v == null) return '';
  return String(v).replace(/\s+/g, ' ').trim();
}

module.exports = {
  name: 'cuaca',
  aliases: ['weather'],
  description: 'Cek cuaca kota (Open-Meteo, tanpa API key)',
  cooldown: 8000,
  async execute(ctx) {
    const q = safeStr(ctx.args || ctx.text || '');
    if (!q) {
      await ctx.reply('Tulis nama kota dulu. Contoh: .cuaca Bandung');
      return;
    }
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=id&format=json`;
      const geoRes = await fetchJsonSafe({
        url: geoUrl,
        allowlist: getAllowlist('openmeteo'),
        timeoutMs: 15000,
      });
      const results = geoRes.data && Array.isArray(geoRes.data.results) ? geoRes.data.results : [];
      if (results.length === 0) {
        await ctx.reply(`Kota "${q}" tidak ditemukan. Coba nama kota lain.`);
        return;
      }
      const g = results[0];
      const lat = g.latitude;
      const lon = g.longitude;
      if (lat == null || lon == null) {
        await ctx.reply('Gagal membaca lokasi kota. Coba lagi.');
        return;
      }
      const fcUrl = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&timezone=auto`;
      const fcRes = await fetchJsonSafe({
        url: fcUrl,
        allowlist: getAllowlist('openmeteo'),
        timeoutMs: 15000,
      });
      const cur = fcRes.data && fcRes.data.current ? fcRes.data.current : null;
      if (!cur) {
        await ctx.reply('Data cuaca tidak tersedia. Coba lagi sebentar.');
        return;
      }
      const placeParts = [safeStr(g.name), safeStr(g.admin1), safeStr(g.country)].filter(Boolean);
      const place = placeParts.join(', ');
      const tz = safeStr(fcRes.data.timezone || g.timezone || 'auto');
      const temp = cur.temperature_2m;
      const hum = cur.relative_humidity_2m;
      const rain = cur.precipitation;
      const wind = cur.wind_speed_10m;
      const msg =
        `🌤️ *Cuaca ${place}*\n` +
        `Suhu: ${temp != null ? `${temp}°C` : '-'}\n` +
        `Kelembapan: ${hum != null ? `${hum}%` : '-'}\n` +
        `Curah hujan (saat ini): ${rain != null ? `${rain} mm` : '-'}\n` +
        `Kecepatan angin: ${wind != null ? `${wind} km/jam` : '-'}\n` +
        `Zona waktu: ${tz}\n` +
        `ℹ️ Data dari Open-Meteo`;
      await ctx.reply(msg);
    } catch (e) {
      const m = e && e.message ? String(e.message) : '';
      if (m.includes('Waktu habis')) {
        await ctx.reply('Waktu habis. Coba lagi sebentar.');
      } else if (m.includes('Host tidak diizinkan')) {
        await ctx.reply('Gagal mengambil data. Sumber tidak diizinkan.');
      } else {
        await ctx.reply('Gagal mengambil data cuaca. Coba lagi sebentar.');
      }
    }
  },
};
