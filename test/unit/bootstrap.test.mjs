import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ghTool } from '../../dist/tools/gh.js';
import { buildCommands, coerceValue, resolveValue } from '../../dist/tools/types.js';

const ctx = { repo: 'jra-labs/tempo', app: 'tempo' };

function param(id) {
  const p = ghTool.params.find((p) => p.id === id);
  assert.ok(p, `paramètre ${id} introuvable`);
  return p;
}

test('coerceValue : booléen depuis string', () => {
  const p = param('gh.repo.settings');
  assert.equal(coerceValue(p, 'false'), false);
  assert.equal(coerceValue(p, 'true'), true);
  assert.equal(coerceValue(p, true), true);
});

test('resolveValue : CLI > config > défaut', () => {
  const p = param('gh.repo.settings');
  assert.equal(resolveValue(p, 'false', true), false);
  assert.equal(resolveValue(p, undefined, 'false'), false);
  assert.equal(resolveValue(p, undefined, undefined), true);
});

test('buildCommands : booléen à false = aucune commande', () => {
  const p = param('gh.repo.settings');
  assert.deepEqual(buildCommands(p, false, ctx), []);
});

test('gh.repo.settings : PATCH /repos/{repo} avec les bons -f', () => {
  const specs = buildCommands(param('gh.repo.settings'), true, ctx);
  assert.equal(specs.length, 1);
  const args = specs[0].args;
  assert.ok(args.includes('/repos/jra-labs/tempo'));
  assert.ok(args.includes('allow_squash_merge=true'));
  assert.ok(args.includes('delete_branch_on_merge=true'));
});

test('gh.ruleset.main : POST rulesets avec le JSON protect-main en stdin', () => {
  const specs = buildCommands(param('gh.ruleset.main'), true, ctx);
  assert.equal(specs.length, 1);
  assert.ok(specs[0].args.includes('/repos/jra-labs/tempo/rulesets'));
  const body = JSON.parse(specs[0].input);
  assert.equal(body.name, 'protect-main');
  assert.ok(body.rules.some((r) => r.type === 'non_fast_forward'));
});
