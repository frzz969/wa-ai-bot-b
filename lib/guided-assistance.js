// lib/guided-assistance.js — heuristic deteksi kebingungan user (private freechat).
// Return true jika pesan mengindikasikan user bingung butuh penjelasan sederhana.
function detectConfusion(text) {
  const s = String(text || '').toLowerCase();
  if (!s.trim()) return false;

  // Kata/phrase kunci (ID). Hati-hati: "apa itu" umum tapi sering dipakai user bingung; diizinkan.
  const patterns = [
    /\bgimana\b/, /\bgmn\b/, /\bga\s?paham\b/, /\bgak\s?paham\b/, /\bnggak\s?paham\b/, /\btidak\s+paham\b/,
    /\bnggak\s+ngerti\b/, /\bga\s+ngerti\b/, /\bgak\s+ngerti\b/, /\btidak\s+mengerti\b/, /\bgk\s+ngerti\b/,
    /\bmaksudnya\s+apa\b/, /\bapa\s+itu\b/, /\bterus\s+gimana\b/, /\bkok\s+gagal\b/, /\bcaranya\b/,
    /\bbantuin\s+dong\b/, /\bbantu\s+dong\b/, /\bbingung\b/, /\bhelp\s+me\s+understand\b/,
    /\btolong\s+jelasin\b/, /\bjelasin\s+dulu\b/, /\bgimana\s+caranya\b/,
  ];
  for (const re of patterns) {
    if (re.test(s)) return true;
  }
  return false;
}

module.exports = { detectConfusion };
