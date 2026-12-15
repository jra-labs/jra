import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { readProjectConfig, writeProjectConfig } from '../../dist/util/config.js';

test('config projet : lecture fichier absent → {}', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'jra-test-'));
  assert.deepEqual(await readProjectConfig(dir), {});
});

test('config projet : write puis read, fusion avec l’existant', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'jra-test-'));
  await writeProjectConfig({ project: 'a' }, dir);
  await writeProjectConfig({ modules: ['auth'] }, dir);
  const cfg = await readProjectConfig(dir);
  assert.deepEqual(cfg, { project: 'a', modules: ['auth'] });
  const raw = JSON.parse(readFileSync(join(dir, 'jra.json'), 'utf8'));
  assert.deepEqual(raw, cfg);
});
