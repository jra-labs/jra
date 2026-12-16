import pc from 'picocolors';
import type { CommandContext } from '../../bin/jra.js';
import { log } from '../../util/log.js';

export const description = 'Commandes GitHub (labels, bootstrap, etc.)';

export function help(): string {
  return [
    `${pc.bold('jra github')} — commandes GitHub`,
    '',
    `${pc.bold('Usage')} : jra github <action> [options]`,
    '',
    `${pc.bold('Actions')} :`,
    '  labels [owner/repo]     crée les labels standard dans le dépôt',
    '  bootstrap [owner/repo]  applique les réglages de base du dépôt (merge squash,',
    '                          permissions workflow, sécurité, protection de main, code scanning)',
    '',
    `${pc.bold('Options')} :`,
    '  -h, --help              affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra github labels',
    '  jra github labels damienmillet/ssh-mcp-server --dry-run',
    '  jra github bootstrap',
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  if (argv.includes('-h') || argv.includes('--help')) {
    log.plain(help());
    return 0;
  }
  log.error('action requise (ex: labels, bootstrap)');
  log.plain(help());
  return 1;
}
