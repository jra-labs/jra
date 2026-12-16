import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { parseArgs } from '../util/args.js';
import { log } from '../util/log.js';
import { resolveDefaultRepo, resolveRepo } from './delete/github.js';
import { bootstrapRepo } from './gh/bootstrap.js';
import { createLabels } from './gh/labels.js';

export const description = 'Commandes GitHub (gh) : labels, etc.';

export function help(): string {
  return [
    `${pc.bold('jra gh')} — commandes GitHub helpers`,
    '',
    `${pc.bold('Usage')} : jra gh <sous-commande> [options]`,
    '',
    `${pc.bold('Sous-commandes')} :`,
    '  labels [owner/repo]     crée les labels standard dans le dépôt',
    '                          (défaut : githubOrg + project de jra.json / ~/.jra/config.json)',
    '  bootstrap [owner/repo]  applique les réglages de base du dépôt (merge squash,',
    '                          permissions workflow, sécurité, protection de main, code scanning)',
    '',
    `${pc.bold('Options')} :`,
    '  --dry-run               affiche les commandes gh sans les exécuter',
    '  -h, --help              affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra gh labels',
    '  jra gh labels damienmillet/ssh-mcp-server',
    '  jra gh labels --dry-run',
    '  jra gh bootstrap',
    '  jra gh bootstrap --dry-run',
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const { args, help: helpRequested } = parseArgs({ '--dry-run': Boolean }, argv);

  if (helpRequested) {
    log.plain(help());
    return 0;
  }

  const sub = args._[0];
  const repoArg = args._[1];

  if (!sub) {
    log.error('sous-commande requise (ex: labels)');
    log.plain(help());
    return 1;
  }

  if (sub === 'labels') {
    const repo = repoArg ? await resolveRepo(repoArg) : await resolveDefaultRepo();
    if (!repo) {
      log.error('format invalide : utilisez « owner/repo »');
      return 1;
    }
    return createLabels(repo, args['--dry-run'] ?? false);
  }

  if (sub === 'bootstrap') {
    const repo = repoArg ? await resolveRepo(repoArg) : await resolveDefaultRepo();
    if (!repo) {
      log.error('format invalide : utilisez « owner/repo »');
      return 1;
    }
    return bootstrapRepo(repo, args['--dry-run'] ?? false);
  }

  log.error(`sous-commande inconnue : ${sub}`);
  log.plain(help());
  return 1;
}
