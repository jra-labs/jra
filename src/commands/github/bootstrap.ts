import pc from 'picocolors';
import type { CommandContext } from '../../bin/jra.js';
import { bootstrapRepo, resolveDefaultRepo, resolveRepo } from '../../core/github.js';
import { parseArgs } from '../../util/args.js';
import { log } from '../../util/log.js';

export const description = 'Applique les réglages de base du dépôt (merge squash, permissions workflow, sécurité, protection de main, code scanning)';

export function help(): string {
  return [
    `${pc.bold('jra github bootstrap')} — applique les réglages de base du dépôt`,
    '',
    `${pc.bold('Usage')} : jra github bootstrap [owner/repo] [options]`,
    '',
    `${pc.bold('Arguments')} :`,
    '  [owner/repo]         dépôt cible (défaut : githubOrg + project de jra.json / ~/.jra/config.json)',
    '',
    `${pc.bold('Options')} :`,
    '  --dry-run            affiche les commandes gh sans les exécuter',
    '  -h, --help           affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra github bootstrap',
    '  jra github bootstrap damienmillet/ssh-mcp-server --dry-run',
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const { args, help: helpRequested } = parseArgs({ '--dry-run': Boolean }, argv);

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
  return bootstrapRepo(repo, args['--dry-run'] ?? false);
}
