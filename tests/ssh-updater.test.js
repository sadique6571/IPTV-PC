'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSshUpdateVerifier } = require('../src/ssh-signature');

test('SSH update verification replaces an old Authenticode publisher check', async () => {
  const events = [];
  const verify = createSshUpdateVerifier(() => 'v1.1.10', {
    fetchSignature: async (tag) => { events.push(['fetch', tag]); return 'valid-signature'; },
    verifySignature: async (file, signature) => { events.push(['verify', file, signature]); },
    onVerified: (tag, file, signature) => events.push(['ready', tag, file, signature]),
  });

  assert.equal(await verify(['IPTV Desktop Local Test (Sadique Sadiq)'], 'setup.exe'), null);
  assert.deepEqual(events, [
    ['fetch', 'v1.1.10'],
    ['verify', 'setup.exe', 'valid-signature'],
    ['ready', 'v1.1.10', 'setup.exe', 'valid-signature'],
  ]);
});

test('SSH update verification rejects invalid signatures and invalid tags', async () => {
  const invalidTag = createSshUpdateVerifier(() => 'latest', {
    fetchSignature: async () => { throw new Error('should not fetch'); },
  });
  assert.equal(await invalidTag([], 'setup.exe'), 'Could not identify the update version.');

  const invalidSignature = createSshUpdateVerifier(() => 'v1.1.10', {
    fetchSignature: async () => 'bad-signature',
    verifySignature: async () => { throw new Error('SSH update signature verification failed.'); },
  });
  assert.equal(await invalidSignature([], 'setup.exe'), 'SSH update signature verification failed.');
});
