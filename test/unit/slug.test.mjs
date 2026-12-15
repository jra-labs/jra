import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slugify } from '../../dist/util/slug.js';

test('slugify : nom simple', () => {
  assert.equal(slugify('Mon App'), 'mon-app');
});

test('slugify : caractères spéciaux et espaces', () => {
  assert.equal(slugify('  Héllo Wörld! 42 '), 'h-llo-w-rld-42');
});

test('slugify : vide ou que des caractères invalides → fallback', () => {
  assert.equal(slugify(''), 'jra-app');
  assert.equal(slugify('!!!'), 'jra-app');
});

test('slugify : conserve tirets et underscores', () => {
  assert.equal(slugify('mon_app-v2'), 'mon_app-v2');
});
