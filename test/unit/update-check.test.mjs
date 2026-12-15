import assert from 'node:assert/strict';
import { test } from 'node:test';
import { semverCompare } from '../../dist/util/update-check.js';

test('semverCompare : égalité', () => {
  assert.equal(semverCompare('1.2.3', '1.2.3'), 0);
  assert.equal(semverCompare('v1.2.3', '1.2.3'), 0);
});

test('semverCompare : majeur/mineur/patch', () => {
  assert.ok(semverCompare('2.0.0', '1.9.9') > 0);
  assert.ok(semverCompare('1.3.0', '1.2.9') > 0);
  assert.ok(semverCompare('1.2.4', '1.2.3') > 0);
  assert.ok(semverCompare('1.2.3', '1.2.4') < 0);
});

test('semverCompare : préfixe v optionnel des deux côtés', () => {
  assert.ok(semverCompare('v2.0.0', '1.0.0') > 0);
  assert.equal(semverCompare('v1.0.0', 'v1.0.0'), 0);
});
