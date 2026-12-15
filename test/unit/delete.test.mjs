import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { resolveRepo } from '../../dist/commands/delete/github.js';

test('resolveRepo : owner/repo explicite', async () => {
  const r = await resolveRepo('raw/toto');
  assert.deepEqual(r, { owner: 'raw', name: 'toto', fullName: 'raw/toto' });
});

test('resolveRepo : nom seul → org par défaut jra-labs (sans config)', async () => {
  const home = mkdtempSync(join(tmpdir(), 'jra-test-'));
  const prev = process.env.HOME;
  process.env.HOME = home;
  try {
    const r = await resolveRepo('mon-app');
    assert.equal(r.fullName, 'jra-labs/mon-app');
  } finally {
    process.env.HOME = prev;
  }
});

test('resolveRepo : nom seul → org depuis la config globale', async () => {
  const home = mkdtempSync(join(tmpdir(), 'jra-test-'));
  mkdirSync(join(home, '.jra'), { recursive: true });
  writeFileSync(join(home, '.jra', 'config.json'), JSON.stringify({ githubOrg: 'acme' }));
  const prev = process.env.HOME;
  process.env.HOME = home;
  try {
    const r = await resolveRepo('mon-app');
    assert.equal(r.fullName, 'acme/mon-app');
  } finally {
    process.env.HOME = prev;
  }
});

test('resolveRepo : formats invalides → null', async () => {
  assert.equal(await resolveRepo('a/b/c'), null);
  assert.equal(await resolveRepo('/repo'), null);
  assert.equal(await resolveRepo('owner/'), null);
  assert.equal(await resolveRepo(''), null);
});
