// src/guards/pipeline.js — urutan guard: ban → rate-limit → cooldown → owner → group → admin (CJS).
// Referensi: Haruna-Bot src/guards/pipeline.js (diadaptasi ke ctx boolean repo ini).
const { checkBanned } = require('./throttles/ban-check');
const { checkRateLimit } = require('./throttles/rate-limiter');
const { checkCooldown } = require('./throttles/cooldown');
const { checkOwner } = require('./restrictions/owner-only');
const { checkGroup } = require('./restrictions/group-only');
const { checkAdmin } = require('./restrictions/admin-only');

const PIPELINE = [
  checkBanned,
  checkRateLimit,
  checkCooldown,
  checkOwner,
  checkGroup,
  checkAdmin,
];

async function runPipeline(ctx, command) {
  for (const guard of PIPELINE) {
    try {
      const ok = await guard(ctx, command);
      if (ok === false) return false;
    } catch (e) {
      console.error('[guard]', e?.message || e);
      return false; // gagal guard = blokir aman
    }
  }
  // Semua guard lolos: baru catat cooldown. Command yang digagalkan guard
  // lain (owner/group/admin) tidak lagi ikut menghanguskan cooldown.
  try {
    const ms = Number(command && command.cooldown || 0);
    if (ms > 0 && command && command.name && ctx && ctx.sender) {
      const { set } = require('./throttles/cooldown');
      set(ctx.sender, command.name, ms);
    }
  } catch {}
  return true;
}

module.exports = { PIPELINE, runPipeline };
