import arg from 'arg';
import { confirm, isCancel, spinner } from '@clack/prompts';
import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { checkForUpdate, upgradeToLatest } from '../util/update-check.js';
import { log } from '../util/log.js';

export const description = 'Met à jour le CLI vers la dernière version disponible';

export function help(): string {
  return [
    `${pc.bold('jra upgrade')} — installe la dernière version du CLI (npm install -g)`,
    '',
    `${pc.bold('Usage')} : jra upgrade [options]`,
    '',
    `${pc.bold('Options')} :`,
    '  -y, --yes            installe sans confirmation (utile en CI/script)',
    '  -h, --help           affiche cette aide',
    '',
    `Vérifie d'abord la dernière version publiée, puis lance :`,
    `  ${pc.cyan('npm install -g @Jean-Rouyer-Automobiles/jra-cli@latest')}`,
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const args = arg(
    {
      '--yes': Boolean,
      '-y': '--yes',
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

  if (!info.updateAvailable) {
    log.success(`jra est déjà à jour (v${info.current})`);
    return 0;
  }

  const proceed = args['--yes'] ?? (process.stdout.isTTY
    ? await confirm({
        message: `Mettre à jour jra de la v${info.current} vers la v${info.latest} ?`,
        initialValue: true,
      })
    : false);

  if (isCancel(proceed) || !proceed) {
    log.info(`Mise à jour annulée. Version actuelle : v${info.current}, disponible : v${info.latest}.`);
    return 0;
  }

  const s = spinner();
  s.start(`Installation de jra v${info.latest}…`);
  try {
    await upgradeToLatest();
    s.stop(`jra v${info.latest} installé`);
    log.success('Relancez votre commande pour utiliser la nouvelle version.');
    return 0;
  } catch (err) {
    s.stop("Échec de l'installation", 1);
    throw err;
  }
}
