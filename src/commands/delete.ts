import arg from 'arg';
import { TextPrompt } from '@clack/core';
import { isCancel, multiselect } from '@clack/prompts';
import { execa } from 'execa';
import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { copyToClipboard } from '../util/clipboard.js';
import { readConfig } from '../util/config.js';
import { log } from '../util/log.js';

export const description =
  'Supprime un projet de A à Z : dépôt GitHub, projet Vercel et intégrations Vercel';

const DEFAULT_ORG = 'Jean-Rouyer-Automobiles';

interface RepoRef {
  owner: string;
  name: string;
  fullName: string;
}

// Accepte « repo » (organisation par défaut) ou « owner/repo ».
async function resolveRepo(argName: string): Promise<RepoRef | null> {
  const parts = argName.split('/');
  if (parts.length > 2 || parts.some((p) => !p)) return null;
  const name = parts[parts.length - 1];
  let owner = parts.length === 2 ? parts[0] : '';
  if (!owner) {
    const config = await readConfig();
    owner = typeof config.githubOrg === 'string' && config.githubOrg ? config.githubOrg : DEFAULT_ORG;
  }
  return { owner, name, fullName: `${owner}/${name}` };
}

interface IntegrationResource {
  id: string;
  product: string;
  status: string;
  projects: string;
}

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

function stateSymbol(state: string): string {
  switch (state) {
    case 'submit':
      return pc.green('◇');
    case 'cancel':
      return pc.red('■');
    case 'error':
      return pc.yellow('▲');
    default:
      return pc.cyan('◇');
  }
}

// Confirmation par retape du nom, avec le nom pré-copié dans le presse-papiers :
// la ligne « copier » fait office de bouton, il suffit ensuite de Ctrl+V.
async function confirmByTyping(argName: string): Promise<boolean> {
  await copyToClipboard(argName);
  const prompt = new TextPrompt({
    validate: (v: string) => (v === argName ? undefined : `Tapez exactement « ${argName} »`),
    render(this: TextPrompt) {
      const header = [
        `${pc.gray('│')}`,
        `${stateSymbol(this.state)}  Commande destructive : tapez « ${argName} » pour confirmer la suppression`,
        `${pc.gray('│')}  ${pc.cyan('⎘')} copier « ${argName} » — déjà dans le presse-papiers, collez avec ${pc.bold('Ctrl+V')}`,
        '',
      ].join('\n');
      const cursor = pc.inverse(pc.hidden('_'));
      const input = this.value ? this.valueWithCursor : cursor;
      switch (this.state) {
        case 'error':
          return `${header.trim()}\n${pc.yellow('│')}  ${input}\n${pc.yellow('└')}  ${pc.yellow(this.error)}\n`;
        case 'submit':
          return `${header}${pc.gray('│')}  ${pc.dim(this.value)}\n`;
        case 'cancel':
          return `${header}${pc.gray('│')}  ${pc.strikethrough(pc.dim(this.value ?? ''))}\n${pc.gray('│')}\n`;
        default:
          return `${header}${pc.cyan('│')}  ${input}\n${pc.cyan('└')}\n`;
      }
    },
  });
  const typed = await prompt.prompt();
  return !isCancel(typed);
}

function execaMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    const e = err as { message?: string; stdout?: string; stderr?: string };
    return [e.message, e.stdout, e.stderr].filter(Boolean).join('\n');
  }
  return String(err);
}

async function deleteGithubRepo(repo: RepoRef, dryRun: boolean, failed: string[]): Promise<void> {
  log.step(`Dépôt GitHub ${repo.fullName}`);
  if (dryRun) {
    log.plain(`   [dry-run] gh repo delete ${repo.fullName} --yes`);
    return;
  }
  try {
    await execa('gh', ['repo', 'delete', repo.fullName, '--yes']);
    log.success('dépôt supprimé');
  } catch (err) {
    const out = execaMessage(err);
    if (out.includes('404')) {
      log.warn('dépôt introuvable, rien à faire');
    } else {
      log.error(`échec : ${out.trim()}`);
      failed.push('dépôt GitHub');
    }
  }
}

async function deleteVercelProject(name: string, dryRun: boolean, failed: string[]): Promise<void> {
  log.step(`Projet Vercel ${name}`);
  if (dryRun) {
    log.plain(`   [dry-run] vercel project remove ${name}`);
    return;
  }
  try {
    // vercel project remove n'accepte pas --yes : on pipe la confirmation.
    await execa('vercel', ['project', 'remove', name], { input: 'y\n' });
    log.success('projet supprimé');
  } catch (err) {
    const out = execaMessage(err);
    if (out.includes('No such project') || out.includes('not found')) {
      log.warn('projet introuvable, rien à faire');
    } else {
      log.error(`échec : ${out.trim()}`);
      failed.push('projet Vercel');
    }
  }
}

async function listIntegrations(name: string): Promise<IntegrationResource[]> {
  let stdout = '';
  try {
    stdout = (await execa('vercel', ['integration', 'list', '--all', '--json'])).stdout;
  } catch {
    stdout = (await execa('vercel', ['integration', 'list', '--json'])).stdout;
  }
  let data: unknown;
  try {
    data = JSON.parse(stdout);
  } catch {
    return [];
  }
  const arr = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { resources?: unknown[] }).resources)
      ? (data as { resources: unknown[] }).resources
      : [];
  const wanted = name.toLowerCase();
  const out: IntegrationResource[] = [];
  for (const r of arr) {
    if (!r || typeof r !== 'object') continue;
    const rec = r as Record<string, unknown>;
    const rname = typeof rec.name === 'string' ? rec.name : '';
    if (rname.toLowerCase() !== wanted) continue;
    const productRaw = rec.product;
    const product =
      productRaw && typeof productRaw === 'object' && typeof (productRaw as { name?: unknown }).name === 'string'
        ? (productRaw as { name: string }).name
        : String(productRaw ?? '-');
    const projectsRaw = Array.isArray(rec.projects) ? rec.projects : [];
    const projects = projectsRaw
      .map((p) => {
        if (p && typeof p === 'object') {
          const pr = p as { name?: unknown; id?: unknown };
          return String(pr.name ?? pr.id ?? '');
        }
        return String(p);
      })
      .filter(Boolean)
      .join(', ');
    out.push({
      id: String(rec.id ?? '?'),
      product,
      status: String(rec.status ?? '-'),
      projects: projects || 'aucun',
    });
  }
  return out;
}

async function deleteIntegrations(name: string, dryRun: boolean, failed: string[]): Promise<void> {
  log.step('Intégrations Vercel');
  const resources = await listIntegrations(name);
  if (resources.length === 0) {
    log.warn('aucune intégration Vercel trouvée, rien à faire');
    return;
  }

  let chosen: IntegrationResource[];
  if (resources.length === 1) {
    log.plain(`   1 intégration trouvée : ${resources[0].id} [produit : ${resources[0].product}]`);
    chosen = [resources[0]];
  } else {
    const picked = await multiselect({
      message: 'Intégrations Vercel à supprimer ?',
      options: resources.map((r) => ({
        value: r.id,
        label: `${r.id}  [produit : ${r.product}, statut : ${r.status}, projets : ${r.projects}]`,
      })),
      required: false,
    });
    if (isCancel(picked)) return;
    chosen = resources.filter((r) => picked.includes(r.id));
    if (chosen.length === 0) {
      log.warn('aucune intégration sélectionnée');
      return;
    }
  }

  for (const r of chosen) {
    if (dryRun) {
      log.plain(`   [dry-run] vercel integration resource remove ${r.id} --yes`);
      continue;
    }
    try {
      await execa('vercel', ['integration', 'resource', 'remove', r.id, '--yes']);
      log.success(`intégration supprimée (${r.id})`);
    } catch (err) {
      const out = execaMessage(err);
      if (out.includes('connect')) {
        // Ressource encore connectée à d'autres projets : déconnexion puis nouvelle tentative.
        try {
          await execa('vercel', ['integration', 'resource', 'remove', r.id, '--disconnect-all', '--yes']);
          log.success(`intégration supprimée (${r.id}, après déconnexion des projets)`);
        } catch (err2) {
          log.error(`échec : ${execaMessage(err2).trim()}`);
          failed.push(`intégration ${r.id}`);
        }
      } else {
        log.error(`échec : ${out.trim()}`);
        failed.push(`intégration ${r.id}`);
      }
    }
  }
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const args = arg(
    {
      '--dry-run': Boolean,
      '--yes': Boolean,
      '--only-github': Boolean,
      '--only-vercel': Boolean,
      '--only-integrations': Boolean,
      '--help': Boolean,
      '-h': '--help',
    },
    { argv, permissive: false },
  );

  if (args['--help']) {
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
