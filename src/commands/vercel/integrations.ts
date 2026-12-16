import pc from 'picocolors';
import type { CommandContext } from '../../bin/jra.js';
import { deleteIntegrations } from '../../core/vercel.js';
import { parseArgs } from '../../util/args.js';
import { log } from '../../util/log.js';

export const description = 'Supprime les intégrations Vercel liées au projet';

export function help(): string {
  return [
    `${pc.bold('jra vercel integrations')} — supprime les intégrations Vercel liées au projet`,
    '',
    `${pc.bold('Usage')} : jra vercel integrations <nom> [options]`,
    '',
    `${pc.bold('Arguments')} :`,
    '  <nom>                nom du projet dont on supprime les intégrations',
    '',
    `${pc.bold('Options')} :`,
    '  --dry-run            affiche les commandes sans les exécuter',
    '  -h, --help           affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra vercel integrations mon-app',
    '  jra vercel integrations mon-app --dry-run',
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
  await deleteIntegrations(name, args['--dry-run'] ?? false, failed);
  return failed.length > 0 ? 1 : 0;
}
