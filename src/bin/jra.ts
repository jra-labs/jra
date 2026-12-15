#!/usr/bin/env node
// Dispatcher minimal du CLI jra, pattern vercel-cli :
// découpe process.argv, charge la commande invoquée en lazy (import dynamique),
// et garantit une sortie propre (message stderr, exit 1, jamais de stacktrace brute).

import { confirm, isCancel, spinner } from '@clack/prompts';
import { execa } from 'execa';
import pc from 'picocolors';
import { checkForUpdate } from '../util/update-check.js';
import { log } from '../util/log.js';

export interface CommandContext {
  argv: string[];
}

export type Command = (ctx: CommandContext) => Promise<number>;

// Seuls les noms de commande simples sont acceptés (pas de traversée de répertoires).
const COMMAND_NAME = /^[a-z0-9][a-z0-9-]*$/;

async function notifyUpdate(): Promise<void> {
  try {
    const info = await checkForUpdate();
    if (!info?.updateAvailable) return;

    log.warn(`Nouvelle version disponible : ${pc.bold(info.latest)} (actuelle : ${info.current})`);

    // En non-interactif (CI, scripts) : simple avertissement, pas de prompt.
    if (!process.stdout.isTTY) {
      log.warn(`Mettez à jour avec : ${pc.cyan('npm install -g @Jean-Rouyer-Automobiles/jra-cli@latest')}`);
      return;
    }

    const answer = await confirm({
      message: `Mettre à jour vers la v${info.latest} maintenant ?`,
      initialValue: true,
    });
    if (isCancel(answer) || !answer) return;

    const s = spinner();
    s.start(`Installation de jra v${info.latest}…`);
    try {
      await execa('npm', ['install', '-g', '@Jean-Rouyer-Automobiles/jra-cli@latest'], { stdio: 'pipe' });
      s.stop(`jra v${info.latest} installé`);
      log.success('Relancez votre commande pour utiliser la nouvelle version.');
    } catch {
      s.stop('Échec de l\'installation', 1);
      log.warn(`Mettez à jour manuellement : ${pc.cyan('npm install -g @Jean-Rouyer-Automobiles/jra-cli@latest')}`);
    }
  } catch {
    // Le check de version ne doit jamais faire échouer le CLI.
  }
}

async function run(): Promise<number> {
  const [, , command, ...argv] = process.argv;

  await notifyUpdate();

  // Sans argument (ou --help/-h) : affiche l'aide.
  if (!command || command === '-h' || command === '--help' || command === 'help') {
    const mod = await import('../commands/help.js');
    return mod.default({ argv: command === 'help' ? argv : [] });
  }

  if (!COMMAND_NAME.test(command)) {
    const mod = await import('../commands/help.js');
    mod.default({ argv: [] });
    return 1;
  }

  try {
    // Lazy : seule la commande invoquée est chargée. L'extension .ts est requise
    // par le type stripping natif de Node >= 22.
    const mod = await import(`../commands/${command}.js`);
    if (typeof mod.default !== 'function') {
      throw new Error(`la commande "${command}" est invalide`);
    }
    return await (mod.default as Command)({ argv });
  } catch (err) {
    if (err && typeof err === 'object' && (err as NodeJS.ErrnoException).code === 'ERR_MODULE_NOT_FOUND') {
      // Commande inconnue : affiche l'aide, exit 1.
      const mod = await import('../commands/help.js');
      mod.default({ argv: [] });
      return 1;
    }
    throw err;
  }
}

run()
  .then((code) => process.exit(code))
  .catch((err: unknown) => {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
