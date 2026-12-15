import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { parseArgs } from '../util/args.js';
import { log } from '../util/log.js';
import { confirmByTyping } from './delete/confirm.js';
import { deleteGithubRepo, resolveRepo } from './delete/github.js';
import { deleteIntegrations, deleteVercelProject } from './delete/vercel.js';

export const description =
  'Supprime un projet de A à Z : dépôt GitHub, projet Vercel et intégrations Vercel';

export function help(): string {
  return [
    `${pc.bold('jra delete')} — supprime un projet de A à Z (dépôt GitHub, projet Vercel, intégrations Vercel)`,
    '',
    `${pc.bold('Usage')} : jra delete <nom> [options]`,
    '',
    `${pc.bold('Arguments')} :`,
    '  <nom>                      nom du projet à supprimer, ou « owner/repo » pour une autre organisation',
    '',
    `${pc.bold('Options')} :`,
    '  --dry-run                  liste ce qui serait supprimé, ne touche à rien',
    '  --yes                      saute la confirmation par retape du nom',
    '',
    `${pc.bold('Astuce')} : à la confirmation, le nom est copié dans le presse-papiers, collez-le avec Ctrl+V.`,
    '  --only-github              ne supprime que le dépôt GitHub',
    '  --only-vercel              ne supprime que le projet Vercel',
    '  --only-integrations        ne supprime que les intégrations Vercel',
    '  -h, --help                 affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra delete mon-app',
    '  jra delete raw/toto',
    '  jra delete mon-app --dry-run',
    '  jra delete mon-app --only-integrations --yes',
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const { args, help: helpRequested } = parseArgs(
    {
      '--dry-run': Boolean,
      '--yes': Boolean,
      '--only-github': Boolean,
      '--only-vercel': Boolean,
      '--only-integrations': Boolean,
    },
    argv,
  );

  if (helpRequested) {
    log.plain(help());
    return 0;
  }

  const argName = args._[0];
  if (!argName) {
    log.error('argument <nom> requis');
    log.plain(help());
    return 1;
  }

  const repo = await resolveRepo(argName);
  if (!repo) {
    log.error('format invalide : utilisez « nom » ou « owner/repo »');
    return 1;
  }
  const name = repo.name;

  const onlyFlags = ['--only-github', '--only-vercel', '--only-integrations'].filter(
    (f) => args[f as '--only-github'],
  );
  if (onlyFlags.length > 1) {
    log.error('les options --only-* sont exclusives entre elles');
    return 1;
  }
  const doGithub = onlyFlags.length === 0 || args['--only-github'];
  const doVercel = onlyFlags.length === 0 || args['--only-vercel'];
  const doIntegrations = onlyFlags.length === 0 || args['--only-integrations'];
  const dryRun = args['--dry-run'] ?? false;

  if (dryRun) {
    log.warn(`mode dry-run : rien ne sera supprimé pour « ${argName} »`);
  } else if (!args['--yes']) {
    if (!(await confirmByTyping(argName))) return 0;
  }

  const failed: string[] = [];

  if (doGithub) await deleteGithubRepo(repo, dryRun, failed);
  if (doVercel) await deleteVercelProject(name, dryRun, failed);
  if (doIntegrations) await deleteIntegrations(name, dryRun, failed);

  if (failed.length > 0) {
    log.error(`terminé avec des échecs : ${failed.join(', ')}`);
    return 1;
  }
  log.success(dryRun ? `Dry-run terminé pour « ${argName} », rien n'a été supprimé.` : `« ${argName} » supprimé.`);
  return 0;
}
