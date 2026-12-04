'use strict';

function english(track) {
  return [track.lan, track.lanName, track.language, track.label].some(value =>
    /^(?:en(?:[-_][a-z]+)?|eng|english(?:\b.*)?)$/i.test(String(value || '').trim()));
}

function episodeNumber(row, keys, inherited) {
  for (const key of keys) if (row?.[key] != null && row[key] !== '') return Number(row[key]);
  return inherited;
}

function matchesEpisode(row, parent, se, ep) {
  const seasons = ['se', 'season', 'seasonNumber'];
  const episodes = ['ep', 'episode', 'episodeNumber'];
  return episodeNumber(row, seasons, episodeNumber(parent, seasons)) === se &&
    episodeNumber(row, episodes, episodeNumber(parent, episodes)) === ep;
}

function detectorCaption(detectors, se, ep) {
  function inspect(row, season, episode) {
    season = episodeNumber(row, ['se', 'season', 'seasonNumber'], season);
    episode = episodeNumber(row, ['ep', 'episode', 'episodeNumber'], episode);
    for (const track of row?.extCaptions || []) {
      if (episodeNumber(track, ['se', 'season', 'seasonNumber'], season) !== se ||
          episodeNumber(track, ['ep', 'episode', 'episodeNumber'], episode) !== ep) continue;
      if (english(track) && /^https?:\/\//i.test(track.url) &&
          !track.url.includes('aa348f2541d13ffe') && !(track.size > 0 && track.size <= 50)) return track.url;
    }
    for (const child of row?.resolutionList || []) {
      const url = inspect(child, season, episode);
      if (url) return url;
    }
  }
  for (const row of detectors || []) {
    const url = inspect(row, se ? undefined : 0, ep ? undefined : 0);
    if (url) return url;
  }
}

module.exports = { english, detectorCaption, matchesEpisode };
