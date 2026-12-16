import { execa } from 'execa';
import { execaMessage } from '../../util/exec.js';
import { log } from '../../util/log.js';
import type { RepoRef } from '../delete/github.js';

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
