import pc from 'picocolors';
import type { CommandContext } from '../../bin/jra.js';
import { log } from '../../util/log.js';

export const description = 'Commandes Vercel (link, delete, integrations, etc.)';

export function help(): string {
  return [
    `${pc.bold('jra vercel')} — commandes Vercel`,
    '',
    `${pc.bold('Usage')} : jra vercel <action> [options]`,
    '',
    `${pc.bold('Actions')} :`,
    '  link                 lie le projet du dossier courant à Vercel (crée l\'app si besoin)',
    '  delete <nom>         supprime le projet Vercel',
    '  integrations <nom>   liste et supprime les intégrations Vercel liées au projet',
    '',
    `${pc.bold('Options')} :`,
    '  -h, --help           affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra vercel link',
    '  jra vercel delete mon-app --yes',
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  if (argv.includes('-h') || argv.includes('--help')) {
    log.plain(help());
    return 0;
  }
  log.error('action requise (ex: link, delete, integrations)');
  log.plain(help());
  return 1;
}
