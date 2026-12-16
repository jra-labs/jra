#!/usr/bin/env node
// Dispatcher du CLI jra, à deux niveaux :
//   jra <commande>            → commande globale  : src/commands/<commande>.ts
//   jra <domaine>              → aide du domaine  : src/commands/<domaine>/action.ts
//   jra <domaine> <action>     → action du domaine: src/commands/<domaine>/<action>.ts
// Chaque commande est chargée en lazy (import dynamique) et garantit une
// sortie propre (message stderr, exit 1, jamais de stacktrace brute).

import pc from 'picocolors';
import { checkForUpdate } from '../util/update-check.js';
import { log } from '../util/log.js';

export interface CommandContext {
  argv: string[];
}

export type Command = (ctx: CommandContext) => Promise<number>;

// Seuls les noms simples sont acceptés (pas de traversée de répertoires).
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

async function importCommand(path: string): Promise<{ default?: unknown } | null> {
  try {
    return await import(path);
  } catch (err) {
    if (err && typeof err === 'object' && (err as NodeJS.ErrnoException).code === 'ERR_MODULE_NOT_FOUND') {
      return null;
    }
    throw err;
  }
}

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

  // 1. Commande globale : commands/<commande>.js
  let mod = await importCommand(`../commands/${command}.js`);
  if (mod) {
    if (typeof mod.default !== 'function') {
      throw new Error(`la commande "${command}" est invalide`);
    }
    return await (mod.default as Command)({ argv });
  }

  // 2. Domaine : commands/<commande>/action.js (aide) ou commands/<commande>/<action>.js
  const sub = argv.find((a) => !a.startsWith('-'));
  if (sub && COMMAND_NAME.test(sub)) {
    const action = await importCommand(`../commands/${command}/${sub}.js`);
    if (action) {
      if (typeof action.default !== 'function') {
        throw new Error(`l'action "${command} ${sub}" est invalide`);
      }
      const rest = [...argv];
      rest.splice(rest.indexOf(sub), 1);
      return await (action.default as Command)({ argv: rest });
    }
  }
  const domain = await importCommand(`../commands/${command}/action.js`);
  if (domain) {
    if (typeof domain.default !== 'function') {
      throw new Error(`le domaine "${command}" est invalide`);
    }
    return await (domain.default as Command)({ argv });
  }

  // Commande inconnue : affiche l'aide, exit 1.
  const help = await import('../commands/help.js');
  help.default({ argv: [] });
  return 1;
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
