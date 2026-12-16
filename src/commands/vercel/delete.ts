import pc from 'picocolors';
import type { CommandContext } from '../../bin/jra.js';
import { deleteVercelProject } from '../../core/vercel.js';
import { parseArgs } from '../../util/args.js';
import { log } from '../../util/log.js';

export const description = 'Supprime le projet Vercel';

export function help(): string {
  return [
    `${pc.bold('jra vercel delete')} — supprime le projet Vercel`,
    '',
    `${pc.bold('Usage')} : jra vercel delete <nom> [options]`,
    '',
    `${pc.bold('Arguments')} :`,
    '  <nom>                nom du projet Vercel à supprimer',
    '',
    `${pc.bold('Options')} :`,
    '  --dry-run            affiche la commande sans l\'exécuter',
    '  -h, --help           affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra vercel delete mon-app',
    '  jra vercel delete mon-app --dry-run',
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const { args, help: helpRequested } = parseArgs({ '--dry-run': Boolean }, argv);

  if (helpRequested) {
    log.plain(help());
    return 0;
  }

  const name = args._[0];
  if (!name) {
    log.error('argument <nom> requis');
    log.plain(help());
    return 1;
  }

  const failed: string[] = [];
  await deleteVercelProject(name, args['--dry-run'] ?? false, failed);
  return failed.length > 0 ? 1 : 0;
}
