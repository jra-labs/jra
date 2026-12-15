import arg from 'arg';
import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { checkForUpdate } from '../util/update-check.js';
import { log } from '../util/log.js';

export const description = 'Vérifie si une nouvelle version du CLI est disponible';

export function help(): string {
  return [
    `${pc.bold('jra update')} — vérifie si une nouvelle version du CLI est disponible`,
    '',
    `${pc.bold('Usage')} : jra update`,
    '',
    `Interroge le registre npm (cache contourné) et affiche la version actuelle,`,
    `la dernière version publiée, et si une mise à jour est disponible.`,
    `Pour installer la nouvelle version : ${pc.cyan('jra upgrade')}.`,
    '',
    `${pc.bold('Options')} :`,
    '  -h, --help           affiche cette aide',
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

  const info = await checkForUpdate({ force: true });
  if (!info) {
    log.warn('Impossible de contacter le registre npm pour vérifier les mises à jour.');
    return 1;
  }

  if (info.updateAvailable) {
    log.warn(`Mise à jour disponible : ${pc.bold(info.latest)} (actuelle : ${info.current})`);
    log.info(`Lancez ${pc.cyan('jra upgrade')} pour installer la v${info.latest}.`);
    return 0;
  }

  log.success(`jra est à jour (v${info.current})`);
  return 0;
}
