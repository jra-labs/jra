#!/usr/bin/env node
// Dispatcher minimal du CLI jra, pattern vercel-cli :
// découpe process.argv, charge la commande invoquée en lazy (import dynamique),
// et garantit une sortie propre (message stderr, exit 1, jamais de stacktrace brute).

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
    if (info?.updateAvailable) {
      log.warn(
        `Nouvelle version disponible : ${pc.bold(info.latest)} (actuelle : ${info.current}). ` +
        `Lancez ${pc.cyan('jra upgrade')} pour mettre à jour.`,
      );
    }
  } catch {
    // Le check de version ne doit jamais faire échouer le CLI.
  }
}

let updatePromise: Promise<void> | null = null;

async function run(): Promise<number> {
  const [, , command, ...argv] = process.argv;

  if (command !== 'upgrade' && command !== 'update') {
    updatePromise = notifyUpdate();
  }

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
  .then(async (code) => {
    if (updatePromise) await updatePromise;
    process.exit(code);
  })
  .catch((err: unknown) => {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
