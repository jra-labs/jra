import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import arg from 'arg';
import { isCancel, multiselect, text } from '@clack/prompts';
import { execa } from 'execa';
import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { readConfig, writeProjectConfig } from '../util/config.js';
import { log } from '../util/log.js';

export const description = 'Scaffold un nouveau projet depuis le template GitHub privé';

const DEFAULT_TEMPLATE_REPO = 'Jean-Rouyer-Automobiles/jra-template';

// Slug npm valide à partir d'un nom saisi.
function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'jra-app';
}

export function help(): string {
  return [
    `${pc.bold('jra new')} — scaffold un nouveau projet JRA depuis le template GitHub privé`,
    '',
    `${pc.bold('Usage')} : jra new <nom>`,
    '',
    `${pc.bold('Arguments')} :`,
    '  <nom>                nom du dossier/projet à créer',
    '',
    `${pc.bold('Options')} :`,
    '  -h, --help           affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra new mon-app',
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

  const dirName = args._[0];
  if (!dirName) {
    log.error('argument <nom> requis');
    log.plain(help());
    return 1;
  }

  const config = await readConfig();
  const templateRepo =
    typeof config.templateRepo === 'string' ? config.templateRepo : DEFAULT_TEMPLATE_REPO;

  log.step(`Clonage du template ${templateRepo} dans ./${dirName}…`);
  await execa('gh', ['repo', 'clone', templateRepo, dirName], { stdio: 'inherit' });
  const cwd = join(process.cwd(), dirName);

  // Init interactif.
  const appName = await text({
    message: 'Nom de l\'application ?',
    initialValue: dirName,
    validate: (v) => (v.trim() ? undefined : 'Le nom est requis'),
  });
  if (isCancel(appName)) return 0;

  const modules = await multiselect({
    message: 'Modules à activer ?',
    options: [
      { value: 'auth', label: 'Auth (Neon Auth)' },
      { value: 'sentry', label: 'Sentry' },
    ],
    required: false,
  });
  if (isCancel(modules)) return 0;

  // Réécriture de package.json.
  const pkgPath = join(cwd, 'package.json');
  const pkg = JSON.parse(await readFile(pkgPath, 'utf8')) as Record<string, unknown>;
  pkg.name = slugify(appName);
  await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

  // Réécriture de .env.example selon les modules choisis.
  const envPath = join(cwd, '.env.example');
  let envExample = await readFile(envPath, 'utf8').catch(() => '');
  if (!envExample.endsWith('\n') && envExample.length > 0) envExample += '\n';
  if (modules.includes('auth')) envExample += '\n# Auth (Neon Auth)\nAUTH_SECRET=""\n';
  if (modules.includes('sentry')) envExample += '\n# Sentry\nNEXT_PUBLIC_SENTRY_DSN=""\n';
  await writeFile(envPath, envExample, 'utf8');

  // jra.json à la racine du nouveau projet.
  await writeProjectConfig({ project: slugify(appName), modules }, cwd);

  log.step('npm install…');
  await execa('npm', ['install'], { cwd, stdio: 'inherit' });

  log.step('Commit initial…');
  await execa('git', ['init'], { cwd });
  await execa('git', ['add', '-A'], { cwd });
  await execa('git', ['commit', '-m', 'feat: initialisation du projet'], { cwd });

  log.success(`Projet « ${appName.trim()} » créé dans ./${dirName}`);
  return 0;
}
