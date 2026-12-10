'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { registerHooks } = require('node:module');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

test('a movie card, search and playback keep the exact film ID and use playable file rows', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'iptv-movie-test-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const fixture = pathToFileURL(path.join(dir, 'electron.cjs')).href;
  const hook = registerHooks({
    resolve(id, context, next) {
      return id === 'electron' ? { url: fixture, shortCircuit: true } : next(id, context);
    },
    load(url, context, next) {
      return url === fixture ? { format: 'commonjs', shortCircuit: true,
        source: 'module.exports = { app: { getPath: () => ' + JSON.stringify(dir) + ' } }' } : next(url, context);
    },
  });
  t.after(() => hook.deregister());
  const box = require('../src/moviebox');
  const id = '6830503706115863056';
  const title = 'Drishyam: The Conclusion [Hindi]';
  const subject = { subjectId: id, subjectType: 1, title, year: '2026', hasResource: true };
  const detectors = [
    { resolutionList: [{ resolution: 720, downloadUrl: 'https://example.org/720.mp4' }] },
    { resolution: 1080, downloadUrl: 'https://example.org/1080.mp4',
      resolutionList: [{ url: 'https://example.org/notice.mp4' }] },
    { downloadUrl: 'https://example.org/notice.mp4', url: 'https://example.org/movie.mp4' },
    { resourceLink: 'magnet:invalid' },
    { se: 1, ep: 2, resolutionList: [{ url: 'https://example.org/episode.mp4' }] },
  ];
  const lookups = [];
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    let data;
    if (url.pathname.endsWith('/visitor-login')) data = { token: 'offline-test' };
    else if (url.pathname.endsWith('/search/v2')) data = { results: [{ subjects: [subject] }] };
    else if (url.pathname.endsWith('/subject-api/get')) {
      lookups.push(url.searchParams.get('subjectId'));
      data = { subject, resourceDetectors: detectors };
    } else throw new Error('Unexpected fixture request: ' + url.pathname);
    const json = JSON.stringify({ code: 0, data }).replaceAll('"' + id + '"', id);
    return new Response(json, { headers: { 'Content-Type': 'application/json' } });
  });
  const result = await box.search(title);
  assert.equal(result.results[0].subjectId, id);
  const card = { subjectId: 'jw:/pk/movie/drishyam-the-conclusion', type: 'movie', title, year: '2026' };
  const details = await box.catalogDetails(card.subjectId, card);
  assert.equal(details.subjectId, id);
  const player = new URL(details.publicPlayerUrl);
  assert.equal(player.origin, 'https://mzfi.me');
  assert.equal(player.pathname, '/spa/videoPlayPage/movies/drishyam-the-conclusion-hindi-MGbxtakMz88');
  assert.equal(player.searchParams.get('id'), id);
  assert.equal(player.searchParams.get('type'), '/movie/detail');
  const playback = await box.getPlayStreams({ subjectId: details.subjectId, se: 0, ep: 0 });
  assert.deepEqual(playback.sources.map(s => s.url), [
    'https://example.org/movie.mp4', 'https://example.org/720.mp4', 'https://example.org/1080.mp4',
  ]);
  assert.deepEqual(lookups, [id]);
});
