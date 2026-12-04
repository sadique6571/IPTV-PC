// IPTV Desktop — Tamasha live channels (TEST build).
// Resolves a Tamasha channel slug to a fresh signed HLS URL via the
// Tamasha guest API (verified end-to-end in a Pakistani browser):
//   POST /v6/auth/login (shared guest identity from Tamasha's own
//   public web bundle) -> Keycloak JWT (7 days)
//   POST /v6/web/get-channel-url (Bearer + multipart) -> { eData }
//   eData = hex(AES-256-CBC(JSON)) — key/IV from the same public bundle
// The signed URL is valid 60 minutes and is IP-bound, so resolve fresh
// on every play. From a non-Pakistan IP the server answers
// {"status":"FAILURE","message":"No Records Found"} — surfaced as
// error code NO_RECORDS, never a crash.
'use strict';

const crypto = require('crypto');

const API_BASE = 'https://web.jazztv.pk/alpha/api_gateway';
const AES_KEY = Buffer.from('pplfe775xvye8j81elpo9b14d9c09098', 'utf8');
const AES_IV = Buffer.from('fpmjlrbhpljoennm', 'utf8');
// Guest identity from Tamasha's public web bundle (firebase-*.js):
// the web player logs in as this shared guest — no user credentials.
const LOGIN_BODY = {
  state: 'S29Pb3Q3eTl4dnUxRk5HME9sa0dXdVh0QjZmNXpoRDBAd2ViLmNvbQ==',
  city: 'S29Pb3Q3eTl4dnUxRk5HME9sa0dXdVh0QjZmNXpoRDA',
};
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

let cachedToken = null;

function noRecordsError() {
  const err = new Error('Tamasha streams are only available from a Pakistan IP address');
  err.code = 'NO_RECORDS';
  return err;
}

async function login(signal) {
  const res = await fetch(`${API_BASE}/v6/auth/login`, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(LOGIN_BODY),
  });
  if (!res.ok) throw new Error(`Tamasha login failed (HTTP ${res.status})`);
  const json = await res.json();
  if (!json || !json.token) throw new Error('Tamasha login returned no token');
  cachedToken = json.token;
  return cachedToken;
}

function decryptEdata(hex) {
  const decipher = crypto.createDecipheriv('aes-256-cbc', AES_KEY, AES_IV);
  return Buffer.concat([decipher.update(Buffer.from(hex, 'hex')), decipher.final()]).toString('utf8');
}

function findM3u8(node) {
  const found = [];
  (function walk(n) {
    if (typeof n === 'string') { if (n.includes('.m3u8')) found.push(n); return; }
    if (Array.isArray(n)) { for (const v of n) walk(v); return; }
    if (n && typeof n === 'object') { for (const k of Object.keys(n)) walk(n[k]); }
  })(node);
  // The unsigned streamUrl gets a 403 from the CDN — prefer a signed
  // URL carrying wmsAuthSign; fall back to the first .m3u8 found.
  return found.find((u) => u.includes('wmsAuthSign')) || found[0] || null;
}

async function fetchChannelUrl(slug, token, signal) {
  const form = new FormData();
  form.append('slug', slug);
  form.append('type', 'channel');
  form.append('phone_details', BROWSER_UA);
  form.append('user_id', '');
  return fetch(`${API_BASE}/v6/web/get-channel-url`, {
    method: 'POST', signal,
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
}

async function resolveChannel(slug) {
  if (typeof slug !== 'string' || !slug.trim()) throw new Error('Tamasha: missing channel slug');
  const signal = AbortSignal.timeout(12000);
  if (!cachedToken) await login(signal);
  let res = await fetchChannelUrl(slug, cachedToken, signal);
  if (res.status === 401) {
    // Guest token expired (7 days) — re-login once and retry.
    cachedToken = null;
    await login(signal);
    res = await fetchChannelUrl(slug, cachedToken, signal);
  }
  if (!res.ok) throw new Error(`Tamasha channel URL request failed (HTTP ${res.status})`);
  const json = await res.json();
  if (!json || !json.eData) throw new Error('Tamasha response has no stream data');
  let data;
  try {
    data = JSON.parse(decryptEdata(json.eData));
  } catch (_) {
    throw new Error('Tamasha stream data could not be decrypted');
  }
  if (data && (data.status === 'FAILURE' || /no records/i.test(String(data.message || '')))) {
    throw noRecordsError();
  }
  const url = findM3u8(data);
  if (!url) throw new Error('Tamasha response has no stream URL');
  return { url };
}

module.exports = { resolveChannel };
