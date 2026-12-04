'use strict';

const fs = require('node:fs');
const path = require('node:path');
const snapshot = require('../assets/discovery/provider-catalog.json');
const languages = require('../assets/discovery/original-languages.json');
const query = fs.readFileSync(path.join(__dirname, '../assets/discovery/provider-catalog.graphql'), 'utf8');

function parseCatalog(data, today = new Date().toISOString().slice(0, 10)) {
  const all = new Map(), picks = new Set();
  for (const [section, connection] of Object.entries(data)) {
    for (const { node } of connection?.edges || []) {
      const c = node?.content;
      if (!c?.title || !/^\/pk\/(?:movie|tv-show)\/[\w%.\-]+$/.test(c.fullPath) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(c.originalReleaseDate) || c.originalReleaseDate > today ||
          (c.genres || []).some(g => ['adult','xxx','erotic'].includes(g.shortName)) ||
          /\b(xxx|porn|erotica|hentai|hdcam|camrip)\b|18\+/i.test(c.title)) continue;
      const series = node.objectType === 'SHOW';
      const provider = section.startsWith('netflix') ? 'nfx' : section.startsWith('prime') ? 'prv' : null;
      const offers = (node.offers || []).filter(o => o.monetizationType === 'FLATRATE' &&
        (provider ? o.package?.shortName === provider : ['nfx','prv'].includes(o.package?.shortName)));
      const hindiOriginal = languages[(series ? 'tv/' : 'movie/') + c.externalIds?.tmdbId] === 'Hindi';
      if (!offers.length || !(provider && hindiOriginal || offers.some(o => o.audioLanguages?.includes('hi')))) continue;
      const subjectId = 'jw:' + c.fullPath;
      all.set(subjectId, { subjectId, title: c.title, type: series ? 'series' : 'movie', isHindi: true,
        year: String(c.originalReleaseYear), releaseDate: c.originalReleaseDate,
        poster: c.posterUrl?.startsWith('/poster/') ? 'https://images.justwatch.com' +
          c.posterUrl.replace('{profile}', 's332').replace('{format}', 'webp') : '' });
      if (!section.includes('New')) picks.add(subjectId);
    }
  }
  const catalog = [...all.values()].sort((a,b) => b.releaseDate.localeCompare(a.releaseDate) || a.title.localeCompare(b.title));
  const latest = catalog.slice(0, 24);
  const fresh = new Set(latest.map(item => item.subjectId));
  return { catalog, rails: [
    { title: 'Top Picks for You', items: catalog.filter(item => picks.has(item.subjectId) && !fresh.has(item.subjectId)).slice(0, 22) },
    { title: 'New Releases', items: latest },
  ].filter(rail => rail.items.length) };
}

let saved = parseCatalog(snapshot);
let refreshed = 0, loading;
async function getFeed({ cachedOnly } = {}) {
  if (cachedOnly || Date.now() - refreshed < 86400000) return saved;
  if (!loading) loading = (async () => {
    const result = await fetch('https://apis.justwatch.com/graphql', { method: 'POST',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(10000) });
    if (!result.ok) throw Error('Catalog unavailable');
    const data = (await result.json()).data;
    if (!data || Object.keys(snapshot).some(key => !data[key]?.edges?.length)) throw Error('Incomplete catalog');
    const next = parseCatalog(data);
    if (next.rails.length !== 2 || !['movie','series'].every(type => next.catalog.some(item => item.type === type))) throw Error('Incomplete catalog');
    saved = next;
    refreshed = Date.now();
    return saved;
  })().finally(() => { loading = null; });
  return loading;
}
module.exports = { getFeed, parseCatalog };
