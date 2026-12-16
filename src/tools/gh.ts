import { execa } from 'execa';
import type { CommandSpec, Tool, ToolParam } from './types.js';

const accept = '-H';
const acceptJson = 'Accept: application/vnd.github+json';

function apiCall(method: string, path: string, fields: string[] = []): CommandSpec {
  const args = ['api', '-X', method, accept, acceptJson, path];
  for (const field of fields) args.push('-f', field);
  return { args };
}

const RULESET_MAIN = JSON.stringify({
  name: 'protect-main',
  target: 'branch',
  enforcement: 'active',
  conditions: { ref_name: { include: ['refs/heads/main'], exclude: [] } },
  rules: [
    {
      type: 'pull_request',
      parameters: {
        required_approving_review_count: 0,
        dismiss_stale_reviews_on_push: false,
        require_code_owner_review: false,
        require_last_push_approval: false,
        required_review_thread_resolution: false,
      },
    },
    { type: 'non_fast_forward' },
  ],
});

const params: ToolParam[] = [
  {
    id: 'gh.repo.settings',
    label: 'Réglages du dépôt (squash merge, auto-merge, suppression de branche…)',
    kind: 'boolean',
    def: true,
    commands: (_v, { repo }) => [
      apiCall('PATCH', `/repos/${repo}`, [
        'delete_branch_on_merge=true',
        'allow_auto_merge=true',
        'allow_merge_commit=false',
        'allow_rebase_merge=false',
        'allow_squash_merge=true',
        'allow_update_branch=true',
        'has_discussions=true',
        'has_wiki=false',
        'has_projects=false',
      ]),
    ],
  },
  {
    id: 'gh.actions.permissions',
    label: 'Permissions de workflow par défaut (lecture seule)',
    kind: 'boolean',
    def: true,
    commands: (_v, { repo }) => [
      apiCall('PUT', `/repos/${repo}/actions/permissions`, [
        'default_workflow_permissions=read',
        'can_approve_pull_request_reviews=false',
      ]),
    ],
  },
  {
    id: 'gh.security',
    label: 'Security & Analysis, alertes vulnérabilités, correctifs auto',
    kind: 'boolean',
    def: true,
    tolerateFailure: true,
    commands: (_v, { repo }) => [
      apiCall('PATCH', `/repos/${repo}`, [
        'security_and_analysis.advanced_security.status=enabled',
        'security_and_analysis.dependency_graph.status=enabled',
        'security_and_analysis.secret_scanning.status=enabled',
        'security_and_analysis.secret_scanning_push_protection.status=enabled',
        'security_and_analysis.dependabot_security_updates.status=enabled',
        'security_and_analysis.dependabot_malware_alerts.status=enabled',
      ]),
      apiCall('PUT', `/repos/${repo}/vulnerability-alerts`),
      apiCall('PUT', `/repos/${repo}/automated-security-fixes`),
    ],
  },
  {
    id: 'gh.branch.protection',
    label: 'Protection de la branche main',
    kind: 'boolean',
    def: true,
    tolerateFailure: true,
    commands: (_v, { repo }) => [
      apiCall('PUT', `/repos/${repo}/branches/main/protection`, [
        'required_status_checks=null',
        'enforce_admins=null',
        'required_pull_request_reviews=null',
        'restrictions=null',
        'required_linear_history=false',
        'allow_force_pushes=false',
        'allow_deletions=false',
        'block_creations=false',
        'required_conversation_resolution=false',
        'lock_branch=false',
        'allow_fork_syncing=false',
      ]),
    ],
  },
  {
    id: 'gh.code.scanning',
    label: 'Code Scanning (default setup, extended)',
    kind: 'boolean',
    def: true,
    tolerateFailure: true,
    commands: (_v, { repo }) => [
      apiCall('POST', `/repos/${repo}/code-scanning/default-setup`, ['state=enabled', 'query_suite=extended']),
    ],
  },
  {
    id: 'gh.ruleset.main',
    label: 'Ruleset protect-main (PR requise, pas de force-push)',
    kind: 'boolean',
    def: true,
    tolerateFailure: true,
    commands: (_v, { repo }) => [
      { args: ['api', '-X', 'POST', accept, acceptJson, `/repos/${repo}/rulesets`, '--input', '-'], input: RULESET_MAIN },
    ],
  },
];

export const ghTool: Tool = {
  name: 'gh',
  bin: 'gh',
  check: async () => {
    await execa('gh', ['auth', 'status']);
    return true;
  },
  params,
};
