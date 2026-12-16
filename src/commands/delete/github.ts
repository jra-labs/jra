import { execa } from 'execa';
import { readConfig } from '../../util/config.js';
import { execaMessage } from '../../util/exec.js';
import { log } from '../../util/log.js';

const DEFAULT_ORG = 'jra-labs';
const DEFAULT_PROJECT = 'jra';

export interface RepoRef {
  owner: string;
  name: string;
  fullName: string;
}

// Organisation : paramètre implicite (owner/repo), puis jra.json local,
// puis ~/.jra/config.json global, puis défaut.
async function ownerFromConfig(): Promise<string> {
  const config = await readConfig();
  return typeof config.githubOrg === 'string' && config.githubOrg ? config.githubOrg : DEFAULT_ORG;
}

// Dépôt par défaut : githubOrg + project des fichiers de config (local puis
// global), avec « jra-labs/jra » en dernier recours.
export async function resolveDefaultRepo(): Promise<RepoRef> {
  const config = await readConfig();
  const owner = typeof config.githubOrg === 'string' && config.githubOrg ? config.githubOrg : DEFAULT_ORG;
  const name = typeof config.project === 'string' && config.project ? config.project : DEFAULT_PROJECT;
  return { owner, name, fullName: `${owner}/${name}` };
}

// Accepte « repo » (organisation depuis la config) ou « owner/repo ».
export async function resolveRepo(argName: string): Promise<RepoRef | null> {
  const parts = argName.split('/');
  if (parts.length > 2 || parts.some((p) => !p)) return null;
  const name = parts[parts.length - 1];
  const owner = parts.length === 2 ? parts[0] : await ownerFromConfig();
  return { owner, name, fullName: `${owner}/${name}` };
}

export async function deleteGithubRepo(repo: RepoRef, dryRun: boolean, failed: string[]): Promise<void> {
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
