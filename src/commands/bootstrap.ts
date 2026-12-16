import { confirm, isCancel, select } from '@clack/prompts';
import { execa } from 'execa';
import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { getTool, resolveValue, tools, buildCommands } from '../tools/index.js';
import type { ParamValue, Tool, ToolParam } from '../tools/index.js';
import { parseArgs } from '../util/args.js';
import { readConfig } from '../util/config.js';
import { execaMessage } from '../util/exec.js';
import { log } from '../util/log.js';
import { resolveDefaultRepo, resolveRepo } from './delete/github.js';

export const description = 'Applique une suite de réglages par outil (gh…), interactif ou via paramètres';

export function help(): string {
  return [
    `${pc.bold('jra bootstrap')} — applique une suite de réglages déclarés par outil`,
    '',
    `${pc.bold('Usage')} : jra bootstrap [owner/repo] [options]`,
    '',
    `${pc.bold('Arguments')} :`,
    '  [owner/repo]         dépôt cible (défaut : githubOrg + project de la config)',
    '',
    `${pc.bold('Options')} :`,
    '  --tools gh,vercel    outils à appliquer (défaut : tous les outils connus)',
    '  --set <id>=<valeur>  valeur d\'un paramètre (ex: --set gh.ruleset.main=false), cumulable',
    '  --yes                pas de prompt : valeurs = --set > config > défaut',
    '  --dry-run            affiche les commandes sans les exécuter',
    '  -h, --help           affiche cette aide',
    '',
    `${pc.bold('Précédence des valeurs')} : --set > clé « bootstrap » de jra.json / ~/.jra/config.json > défaut du paramètre.`,
    'Un paramètre booléen à false est sauté.',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra bootstrap                          interactif, tous les outils',
    '  jra bootstrap jra-labs/tempo --yes     non interactif, défauts',
    '  jra bootstrap --tools gh --set gh.ruleset.main=false',
    '  jra bootstrap --dry-run',
    '',
  ].join('\n');
}

function parseSetFlags(setFlags: string[] | undefined): Record<string, string> {
  const map: Record<string, string> = {};
  for (const entry of setFlags ?? []) {
    const eq = entry.indexOf('=');
    if (eq <= 0) continue;
    map[entry.slice(0, eq)] = entry.slice(eq + 1);
  }
  return map;
}

function configBootstrapValues(config: Record<string, unknown>): Record<string, unknown> {
  const b = config.bootstrap;
  return b && typeof b === 'object' && !Array.isArray(b) ? (b as Record<string, unknown>) : {};
}

async function promptValue(param: ToolParam, initial: ParamValue): Promise<ParamValue | null> {
  if (param.kind === 'boolean') {
    const v = await confirm({ message: param.label, initialValue: Boolean(initial) });
    if (isCancel(v)) return null;
    return v;
  }
  const v = await select({
    message: param.label,
    options: (param.options ?? []).map((o) => ({ value: o, label: o })),
    initialValue: String(initial),
  });
  if (isCancel(v)) return null;
  return v;
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const { args, help: helpRequested } = parseArgs(
    { '--tools': String, '--set': [String], '--yes': Boolean, '--dry-run': Boolean },
    argv,
  );

  if (helpRequested) {
    log.plain(help());
    return 0;
  }

  const repoArg = args._[0];
  const repo = repoArg ? await resolveRepo(repoArg) : await resolveDefaultRepo();
  if (!repo) {
    log.error('format invalide : utilisez « owner/repo »');
    return 1;
  }
  const ctx = { repo: repo.fullName, app: repo.name };

  const selected: Tool[] = args['--tools']
    ? (args['--tools'].split(',').map((t) => getTool(t.trim())).filter((t): t is Tool => Boolean(t)))
    : tools;
  if (selected.length === 0) {
    log.error(`outil(s) inconnu(s) : ${args['--tools']} — connus : ${tools.map((t) => t.name).join(', ')}`);
    return 1;
  }

  const cliValues = parseSetFlags(args['--set']);
  const knownIds = new Set(selected.flatMap((t) => t.params.map((p) => p.id)));
  for (const id of Object.keys(cliValues)) {
    if (!knownIds.has(id)) {
      log.error(`paramètre inconnu : ${id} — connus : ${[...knownIds].join(', ')}`);
      return 1;
    }
  }

  const configValues = configBootstrapValues(await readConfig());
  const dryRun = args['--dry-run'] ?? false;
  const interactive = !dryRun && !args['--yes'] && Boolean(process.stdout.isTTY);

  log.step(`Bootstrap de ${repo.fullName} — outils : ${selected.map((t) => t.name).join(', ')}`);

  for (const tool of selected) {
    if (!dryRun) {
      try {
        await tool.check();
      } catch {
        log.error(`outil « ${tool.name} » indisponible (binaire présent ? authentifié ?) — ${tool.bin}`);
        return 1;
      }
    }
    for (const param of tool.params) {
      let value = resolveValue(param, cliValues[param.id], configValues[param.id]);
      if (interactive) {
        const answer = await promptValue(param, value);
        if (answer === null) {
          log.warn('annulé');
          return 0;
        }
        value = answer;
      }
      const specs = buildCommands(param, value, ctx);
      if (specs.length === 0) {
        log.plain(`   [skip] ${param.id} = ${String(value)}`);
        continue;
      }
      if (dryRun) {
        for (const spec of specs) log.plain(`   [dry-run] ${tool.bin} ${spec.args.join(' ')}`);
        continue;
      }
      let failed = false;
      for (const spec of specs) {
        try {
          await execa(tool.bin, spec.args, spec.input !== undefined ? { input: spec.input } : {});
        } catch (err) {
          const out = execaMessage(err);
          if (param.tolerateFailure) {
            log.warn(`${param.label} : ignoré (${out.split('\n')[0].trim()})`);
          } else {
            log.error(`${param.label} : ${out.trim()}`);
            failed = true;
          }
        }
      }
      if (!failed) log.success(param.label);
      else return 1;
    }
  }

  log.success(dryRun ? `Dry-run terminé sur ${repo.fullName}.` : `Bootstrap terminé sur ${repo.fullName}.`);
  return 0;
}
