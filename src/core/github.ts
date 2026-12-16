import { execa } from 'execa';
import { readConfig } from '../util/config.js';
import { execaMessage } from '../util/exec.js';
import { log } from '../util/log.js';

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

interface LabelDef {
  name: string;
  color: string;
  description: string;
}

const DEFAULT_LABELS: LabelDef[] = [
  { name: 'ai/blocked', color: '000000', description: 'AI task cannot safely proceed because of a blocker.' },
  { name: 'ai/in-progress', color: '008000', description: 'AI task is currently being implemented.' },
  { name: 'ai/planned', color: '800080', description: 'AI task has been planned but is not yet approved for implementation.' },
  { name: 'ai/ready', color: '008080', description: 'AI task is approved and ready for GitHub Copilot implementation.' },
  { name: 'ai/review', color: '808000', description: 'Implementation is complete and the Pull Request is ready for human review.' },
  { name: 'audit', color: 'FF0000', description: 'Task requiring a technical, security, architecture, or code audit.' },
  { name: 'e2e', color: '00FF00', description: 'Task requiring end-to-end testing.' },
  { name: 'migration', color: '8000FF', description: 'Task involving migration between technologies, versions, systems, or architectures.' },
  { name: 'pentest', color: 'FF00FF', description: 'Task requiring penetration testing or offensive security validation.' },
  { name: 'performance', color: 'FF80FF', description: 'Task focused on performance, scalability, or resource usage.' },
  { name: 'refactor', color: 'FFD700', description: 'Task focused on restructuring code without changing intended behavior.' },
  { name: 'security', color: 'FF0000', description: 'Task involving application or infrastructure security.' },
  { name: 'tdd', color: '00FFFF', description: 'Task requiring test-driven development.' },
];

export async function createLabels(repo: RepoRef, dryRun: boolean): Promise<number> {
  log.step(`Labels par défaut pour ${repo.fullName}`);

  let created = 0;
  let skipped = 0;

  for (const label of DEFAULT_LABELS) {
    const args = ['label', 'create', label.name, '--color', label.color, '--description', label.description, '--repo', repo.fullName];
    if (dryRun) {
      log.plain(`   [dry-run] gh ${args.join(' ')}`);
      created++;
      continue;
    }
    try {
      await execa('gh', args);
      log.success(`${label.name} créé`);
      created++;
    } catch (err) {
      const out = execaMessage(err);
      if (out.includes('already exists')) {
        log.info(`${label.name} existe déjà, ignoré`);
        skipped++;
      } else {
        log.error(`${label.name} : ${out.trim()}`);
      }
    }
  }

  if (dryRun) {
    log.success(`Dry-run terminé : ${created} label(s) seraient créés dans ${repo.fullName}.`);
  } else {
    log.success(`${created} label(s) créé(s), ${skipped} ignoré(s) (déjà existants) dans ${repo.fullName}.`);
  }
  return 0;
}

interface GhApiCall {
  label: string;
  args: string[];
  tolerateFailure?: boolean;
}

function apiCalls(repo: RepoRef): GhApiCall[] {
  const full = repo.fullName;
  return [
    {
      label: 'Réglages de base du dépôt',
      args: [
        'api', '-X', 'PATCH', '-H', 'Accept: application/vnd.github+json',
        `/repos/${full}`,
        '-f', 'delete_branch_on_merge=true',
        '-f', 'allow_auto_merge=true',
        '-f', 'allow_merge_commit=false',
        '-f', 'allow_rebase_merge=false',
        '-f', 'allow_squash_merge=true',
        '-f', 'allow_update_branch=true',
        '-f', 'has_discussions=true',
        '-f', 'has_wiki=false',
        '-f', 'has_projects=false',
      ],
    },
    {
      label: 'Permissions de workflow par défaut (lecture seule)',
      args: [
        'api', '-X', 'PUT', '-H', 'Accept: application/vnd.github+json',
        `/repos/${full}/actions/permissions`,
        '-f', 'default_workflow_permissions=read',
        '-f', 'can_approve_pull_request_reviews=false',
      ],
    },
    {
      label: 'Security & Analysis',
      args: [
        'api', '-X', 'PATCH', '-H', 'Accept: application/vnd.github+json',
        `/repos/${full}`,
        '-f', 'security_and_analysis.advanced_security.status=enabled',
        '-f', 'security_and_analysis.dependency_graph.status=enabled',
        '-f', 'security_and_analysis.secret_scanning.status=enabled',
        '-f', 'security_and_analysis.secret_scanning_push_protection.status=enabled',
        '-f', 'security_and_analysis.dependabot_security_updates.status=enabled',
        '-f', 'security_and_analysis.dependabot_malware_alerts.status=enabled',
      ],
      tolerateFailure: true,
    },
    {
      label: 'Alertes de vulnérabilités',
      args: ['api', '-X', 'PUT', '-H', 'Accept: application/vnd.github+json', `/repos/${full}/vulnerability-alerts`],
      tolerateFailure: true,
    },
    {
      label: 'Correctifs de sécurité automatisés',
      args: ['api', '-X', 'PUT', '-H', 'Accept: application/vnd.github+json', `/repos/${full}/automated-security-fixes`],
      tolerateFailure: true,
    },
    {
      label: 'Protection de la branche main',
      args: [
        'api', '-X', 'PUT', '-H', 'Accept: application/vnd.github+json',
        `/repos/${full}/branches/main/protection`,
        '-f', 'required_status_checks=null',
        '-f', 'enforce_admins=null',
        '-f', 'required_pull_request_reviews=null',
        '-f', 'restrictions=null',
        '-f', 'required_linear_history=false',
        '-f', 'allow_force_pushes=false',
        '-f', 'allow_deletions=false',
        '-f', 'block_creations=false',
        '-f', 'required_conversation_resolution=false',
        '-f', 'lock_branch=false',
        '-f', 'allow_fork_syncing=false',
      ],
      tolerateFailure: true,
    },
    {
      label: 'Code Scanning (default setup, extended)',
      args: [
        'api', '-X', 'POST', '-H', 'Accept: application/vnd.github+json',
        `/repos/${full}/code-scanning/default-setup`,
        '-f', 'state=enabled',
        '-f', 'query_suite=extended',
      ],
      tolerateFailure: true,
    },
  ];
}

export async function bootstrapRepo(repo: RepoRef, dryRun: boolean): Promise<number> {
  log.step(`Bootstrap des réglages pour ${repo.fullName}`);

  let applied = 0;
  let tolerated = 0;
  let failed = 0;

  for (const call of apiCalls(repo)) {
    if (dryRun) {
      log.plain(`   [dry-run] gh ${call.args.join(' ')}`);
      applied++;
      continue;
    }
    try {
      await execa('gh', call.args);
      log.success(call.label);
      applied++;
    } catch (err) {
      const out = execaMessage(err);
      if (call.tolerateFailure) {
        log.warn(`${call.label} : ignoré (${out.split('\n')[0].trim()})`);
        tolerated++;
      } else {
        log.error(`${call.label} : ${out.trim()}`);
        failed++;
      }
    }
  }

  if (dryRun) {
    log.success(`Dry-run terminé : ${applied} appel(s) gh api seraient exécutés sur ${repo.fullName}.`);
  } else if (failed > 0) {
    log.error(`${failed} étape(s) en échec, ${applied} appliquée(s), ${tolerated} ignorée(s) sur ${repo.fullName}.`);
    return 1;
  } else {
    log.success(`${applied} étape(s) appliquée(s), ${tolerated} ignorée(s) sur ${repo.fullName}.`);
  }
  return 0;
}
