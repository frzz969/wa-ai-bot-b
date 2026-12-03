'use strict';
// lib/api/allowlist.js — allowlist host untuk fetch API eksternal (SSRF defense-in-depth).
// Kosong = tolak semua (kecuali dikosongkan sengaja). Isi per provider.

const ALLOWLISTS = {
  // Academic
  openalex: ['api.openalex.org'],
  crossref: ['api.crossref.org'],
  arxiv: ['export.arxiv.org'],
  europepmc: ['www.ebi.ac.uk'],
  openlibrary: ['openlibrary.org'],
  internetarchive: ['archive.org'],
  // Info/news
  wikipedia: ['id.wikipedia.org', 'en.wikipedia.org', 'commons.wikimedia.org'],
  wikidata: ['www.wikidata.org'],
  gdelt: ['api.gdeltproject.org'],
  hackernews: ['hacker-news.firebaseio.com'],
  // ID public
  bmkg: ['api.bmkg.go.id', 'data.bmkg.go.id'],
  worldbank: ['api.worldbank.org', 'datahelpdesk.worldbank.org'],
  // Maps/weather
  nominatim: ['nominatim.openstreetmap.org'],
  overpass: ['overpass-api.de'],
  openmeteo: ['geocoding-api.open-meteo.com', 'api.open-meteo.com'],
  // Finance/calendar
  frankfurter: ['api.frankfurter.dev', 'api.frankfurter.app'],
  nagerdate: ['date.nager.at'],
  // Dev/security
  github: ['api.github.com'],
  pypi: ['pypi.org'],
  npm: ['registry.npmjs.org'],
  nvd: ['services.nvd.nist.gov'],
  osv: ['api.osv.dev'],
  // Language
  freedictionary: ['api.dictionaryapi.dev'],
  languagetool: ['api.languagetool.org'],
};

function getAllowlist(name) {
  const key = String(name || '').trim().toLowerCase();
  if (!key) return [];
  return Array.isArray(ALLOWLISTS[key]) ? ALLOWLISTS[key].slice() : [];
}

function isHostAllowed(hostname, allowlist) {
  if (!Array.isArray(allowlist) || allowlist.length === 0) return false;
  const h = String(hostname || '').toLowerCase().replace(/\.$/, '');
  return allowlist.map((x) => String(x).toLowerCase()).includes(h);
}

module.exports = { ALLOWLISTS, getAllowlist, isHostAllowed };
