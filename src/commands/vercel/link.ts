import { execa } from 'execa';
import pc from 'picocolors';
import type { CommandContext } from '../../bin/jra.js';
import { parseArgs } from '../../util/args.js';
import { log } from '../../util/log.js';

export const description = 'Lie le projet du dossier courant à Vercel (crée l\'app si besoin)';

export function help(): string {
  return [
    `${pc.bold('jra vercel link')} — lie le dossier courant à un projet Vercel`,
    '',
    `${pc.bold('Usage')} : jra vercel link [options]`,
    '',
    `Exécute ${pc.cyan('vercel link')} dans le dossier courant : crée le projet Vercel`,
    `s'il n'existe pas encore, puis écrit .vercel/project.json.`,
    '',
    `${pc.bold('Options')} :`,
    '  -h, --help           affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra vercel link',
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const { help: helpRequested } = parseArgs({}, argv);

  if (helpRequested) {
    log.plain(help());
    return 0;
  }

  log.step('vercel link…');
  await execa('vercel', ['link', '--yes'], { stdio: 'inherit' });
  log.success('Projet lié à Vercel (.vercel/project.json écrit).');
  return 0;
}
