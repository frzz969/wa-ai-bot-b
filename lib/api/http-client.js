'use strict';

const { assertSafeUrl } = require('../url-guard');
let allowlistMod;
try { allowlistMod = require('./allowlist'); } catch (_) { allowlistMod = null; }
const isHostAllowed = allowlistMod && allowlistMod.isHostAllowed ? allowlistMod.isHostAllowed : null;

async function fetchJsonSafe(opts) {
  const o = opts || {};
  const url = o.url;
  const method = o.method || 'GET';
  const headers = o.headers || undefined;
  const body = o.body;
  const timeoutMs = Number.isFinite(o.timeoutMs) ? o.timeoutMs : 15000;
  const maxBytes = Number.isFinite(o.maxBytes) ? o.maxBytes : 512000;
  const allowlist = Array.isArray(o.allowlist) ? o.allowlist : null;

  assertSafeUrl(url);
  if (allowlist && allowlist.length > 0) {
    if (!isHostAllowed) throw new Error('Host tidak diizinkan.');
    const host = new URL(url).hostname;
    if (!isHostAllowed(host, allowlist)) throw new Error('Host tidak diizinkan.');
  }

  let res;
  try {
    res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) throw new Error('Waktu habis.');
    throw new Error('Gagal mengambil data.');
  }

  if (!res.ok) throw new Error('Gagal mengambil data.');

  const cl = res.headers && res.headers.get ? res.headers.get('content-length') : null;
  if (cl && Number(cl) > maxBytes) throw new Error('Respons terlalu besar.');

  let text;
  try {
    text = await res.text();
  } catch (_) {
    throw new Error('Gagal mengambil data.');
  }
  if (typeof text === 'string' && text.length > maxBytes) throw new Error('Respons terlalu besar.');

  try {
    const data = JSON.parse(text);
    return { ok: true, status: res.status, data };
  } catch (_) {
    throw new Error('Respons bukan JSON valid.');
  }
}

async function fetchTextSafe(opts) {
  const o = opts || {};
  const url = o.url;
  const method = o.method || 'GET';
  const headers = o.headers || undefined;
  const body = o.body;
  const timeoutMs = Number.isFinite(o.timeoutMs) ? o.timeoutMs : 15000;
  const maxBytes = Number.isFinite(o.maxBytes) ? o.maxBytes : 512000;
  const allowlist = Array.isArray(o.allowlist) ? o.allowlist : null;

  assertSafeUrl(url);
  if (allowlist && allowlist.length > 0) {
    if (!isHostAllowed) throw new Error('Host tidak diizinkan.');
    const host = new URL(url).hostname;
    if (!isHostAllowed(host, allowlist)) throw new Error('Host tidak diizinkan.');
  }

  let res;
  try {
    res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) throw new Error('Waktu habis.');
    throw new Error('Gagal mengambil data.');
  }

  if (!res.ok) throw new Error('Gagal mengambil data.');

  const cl = res.headers && res.headers.get ? res.headers.get('content-length') : null;
  if (cl && Number(cl) > maxBytes) throw new Error('Respons terlalu besar.');

  let text;
  try {
    text = await res.text();
  } catch (_) {
    throw new Error('Gagal mengambil data.');
  }
  if (typeof text === 'string' && text.length > maxBytes) throw new Error('Respons terlalu besar.');

  return { ok: true, status: res.status, text };
}

module.exports = { fetchJsonSafe, fetchTextSafe };
