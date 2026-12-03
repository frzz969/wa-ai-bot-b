// lib/log-redact.js — minimal log redaction for sensitive tokens/keys in error strings.
function redactText(s) {
  let out = String(s == null ? '' : s);
  // Bearer tokens
  out = out.replace(/\bBearer\s+[A-Za-z0-9._~+\/=-]{8,}/gi, 'Bearer [REDACTED]');
  // apiKey/apikey/key = ... (common forms)
  out = out.replace(/(api[_-]?key|apikey|token|secret|authorization)\s*[:=]\s*['"]?[A-Za-z0-9._~+\/=-]{8,}['"]?/gi, '$1=[REDACTED]');
  // x-goog-api-key / headers style in text
  out = out.replace(/(x-goog-api-key|GEMINI_API_KEY|GROQ_API_KEY|JERE_API_KEY|AMPRIVATE_KEY)\s*[:=]?\s*[A-Za-z0-9._~+\/=-]{8,}/gi, '[REDACTED]');
  // Long base64/hex-ish blobs (40+ chars) that look like keys/tokens
  out = out.replace(/(?<![A-Za-z0-9])[A-Za-z0-9+\/=_-]{40,}(?![A-Za-z0-9])/g, (m) => (m.length >= 40 ? '[REDACTED]' : m));
  return out;
}

module.exports = { redactText };
