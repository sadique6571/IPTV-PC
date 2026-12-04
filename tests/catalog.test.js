'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { matcher, searchTitles } = require('../src/movie-search');
const { detectorCaption, english } = require('../src/movie-captions');

test('related Hindi releases precede older exact titles and other languages', async () => {
  const known = [
    { subjectId: 'a', title: 'The Body', year: '2026' },
    { subjectId: 'b', title: 'The Body [Hindi]', isHindi: true, year: '2019' },
    { subjectId: 'c', title: 'Body of Lies', isHindi: true, releaseDate: '2025-09-01' },
  ];
  assert.deepEqual((await searchTitles('body', known, async () => [])).map(m => m.subjectId), ['c','b','a']);
  assert.ok(matcher('boddy').relevance('Body of Lies'));
});

const url = 'https://example.org/english.vtt';
const en = { url, lanName: 'English (CC)' };
test('episode tracks inherit numbers from their detector and exclude other episodes', () => {
  const rows = [{ se: 1, resolutionList: [{ ep: 4, extCaptions: [en] }] }];
  assert.equal(detectorCaption(rows, 1, 4), url);
  assert.equal(detectorCaption(rows, 1, 5), undefined);
  assert.equal(detectorCaption([{ extCaptions: [en] }], 1, 4), undefined);
  assert.equal(detectorCaption([{ se: 1, ep: 4, extCaptions: [{ ...en, ep: 3 }] }], 1, 4), undefined);
});
test('movie subtitles accept English language codes and skip empty/provider placeholders', () => {
  assert.ok(english({ lan: 'en-US' }));
  assert.equal(english({ lan: 'ur' }), false);
  assert.equal(detectorCaption([{ extCaptions: [{ ...en, size: 12 }, { lan: 'ur', url }] }], 0, 0), undefined);
  assert.equal(detectorCaption([{ extCaptions: [en] }], 0, 0), url);
});

test('desktop discovery snapshot includes released Hindi films and shows on both rails', () => {
  const { parseCatalog } = require('../src/provider-catalog');
  const snapshot = require('../assets/discovery/provider-catalog.json');
  const feed = parseCatalog(snapshot, '2026-12-04');
  assert.equal(feed.rails.length, 2);
  assert.ok(feed.catalog.some(item => item.type === 'movie'));
  assert.ok(feed.catalog.some(item => item.type === 'series'));
  assert.ok(feed.catalog.every(item => item.isHindi && item.releaseDate <= '2026-12-04'));
  assert.equal(new Set(feed.rails.flatMap(rail => rail.items.map(item => item.subjectId))).size,
    feed.rails.reduce((count, rail) => count + rail.items.length, 0));
});
