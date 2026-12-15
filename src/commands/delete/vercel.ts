import { isCancel, multiselect } from '@clack/prompts';
import { execa } from 'execa';
import { execaMessage } from '../../util/exec.js';
import { log } from '../../util/log.js';

interface IntegrationResource {
  id: string;
  product: string;
  status: string;
  projects: string;
}

export async function deleteVercelProject(name: string, dryRun: boolean, failed: string[]): Promise<void> {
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

export async function deleteIntegrations(name: string, dryRun: boolean, failed: string[]): Promise<void> {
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
