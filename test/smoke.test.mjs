// Smoke test basique du dispatcher : démarrage, aide, commande inconnue, flags.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const bin = join(root, 'dist', 'bin', 'jra.js');

function run(args) {
  return spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8' });
}

test('sans argument affiche l\'aide et exit 0', () => {
  const r = run([]);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /deploy/);
  assert.match(r.stdout, /env/);
});

test('--help affiche l\'aide et exit 0', () => {
  const r = run(['--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /new/);
});

test('commande inconnue affiche l\'aide et exit 1', () => {
  const r = run(['commande-inconnue']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Commandes/);
});

test('deploy --help affiche l\'usage et exit 0', () => {
  const r = run(['deploy', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /--prod/);
  assert.match(r.stdout, /--target/);
});

test('new --help affiche l\'usage et exit 0', () => {
  const r = run(['new', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /jra new/);
});

test('remove --help affiche l\'usage et exit 0', () => {
  const r = run(['remove', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /jra remove/);
  assert.match(r.stdout, /--dry-run/);
  assert.match(r.stdout, /--only-integrations/);
});

test('remove sans argument exit 1 et affiche l\'usage', () => {
  const r = run(['remove']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /<nom> requis/);
});

test('env --help affiche l\'usage et exit 0', () => {
  const r = run(['env', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /env pull/);
});

test('update --help affiche l\'usage et exit 0', () => {
  const r = run(['update', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /jra update/);
});

test('upgrade --help affiche l\'usage et exit 0', () => {
  const r = run(['upgrade', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /jra upgrade/);
  assert.match(r.stdout, /--yes/);
});

test('github --help affiche l\'usage du domaine et exit 0', () => {
  const r = run(['github', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /jra github/);
  assert.match(r.stdout, /labels/);
  assert.match(r.stdout, /bootstrap/);
});

test('github sans action exit 1 et affiche l\'usage', () => {
  const r = run(['github']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /action requise/);
});

test('github labels --help affiche l\'usage et exit 0', () => {
  const r = run(['github', 'labels', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /jra github labels/);
  assert.match(r.stdout, /--dry-run/);
});

test('vercel --help affiche l\'usage du domaine et exit 0', () => {
  const r = run(['vercel', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /jra vercel/);
  assert.match(r.stdout, /link/);
  assert.match(r.stdout, /delete/);
});

test('vercel link --help affiche l\'usage et exit 0', () => {
  const r = run(['vercel', 'link', '--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /jra vercel link/);
});

test('vercel delete sans argument exit 1 et affiche l\'usage', () => {
  const r = run(['vercel', 'delete']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /<nom> requis/);
});

test('domaine inconnu affiche l\'aide et exit 1', () => {
  const r = run(['inconnu', 'link']);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /Commandes/);
});

test('flag inconnu produit une erreur propre, exit 1, sans stacktrace', () => {
  const r = run(['deploy', '--flag-inconnu']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^Error: /);
  assert.doesNotMatch(r.stderr, /\n\s+at /);
});
