import arg from 'arg';
import { execa } from 'execa';
import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { readProjectConfig } from '../util/config.js';
import { log } from '../util/log.js';

export const description = 'Tire les variables d\'environnement Vercel (vercel env pull)';

export function help(): string {
  return [
    `${pc.bold('jra env pull')} — récupère les variables d'environnement du projet Vercel`,
    '',
    `${pc.bold('Usage')} : jra env pull [name]`,
    '',
    `${pc.bold('Arguments')} :`,
    '  name                 nom du fichier cible (défaut : champ "envFile" de jra.json, sinon .env.local)',
    '',
    `${pc.bold('Options')} :`,
    '  -h, --help           affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra env pull',
    '  jra env pull .env.development.local',
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const args = arg(
    {
      '--help': Boolean,
      '-h': '--help',
    },
    { argv, permissive: false },
  );

  if (args['--help']) {
    log.plain(help());
    return 0;
  }

  const positional = args._[0];
  const project = await readProjectConfig();
  const envFile = typeof project.envFile === 'string' ? project.envFile : '.env.local';
  const target = positional ?? envFile;

  log.step(`vercel env pull ${target}`);
  await execa('vercel', ['env', 'pull', target], { stdio: 'inherit' });
  log.success(`Variables d'environnement enregistrées dans ${target}`);
  return 0;
}
