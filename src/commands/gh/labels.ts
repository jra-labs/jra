import { execa } from 'execa';
import pc from 'picocolors';
import { execaMessage } from '../../util/exec.js';
import { log } from '../../util/log.js';
import type { RepoRef } from '../delete/github.js';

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
        log.info(`${pc.dim(label.name)} existe déjà, ignoré`);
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
