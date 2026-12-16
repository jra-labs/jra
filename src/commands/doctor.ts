import { execa } from 'execa';
import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { parseArgs } from '../util/args.js';
import { log } from '../util/log.js';

export const description = 'Vérifie l\'installation des outils requis (gh, vercel, neon)';

interface ToolSpec {
  name: string;
  bins: string[];
  args: string[];
}

const TOOLS: ToolSpec[] = [
  { name: 'gh', bins: ['gh'], args: ['--version'] },
  { name: 'vercel', bins: ['vercel'], args: ['--version'] },
  { name: 'neon', bins: ['neonctl', 'neon'], args: ['--version'] },
];

export function help(): string {
  return [
    `${pc.bold('jra doctor')} — vérifie l'installation des outils requis`,
    '',
    `${pc.bold('Usage')} : jra doctor`,
    '',
    `Vérifie que les CLI suivants sont installés et affiche leur version :`,
    '  gh (GitHub CLI), vercel (Vercel CLI), neon (Neon CLI, binaire neonctl).',
    '',
    `Code de sortie : 0 si tous les outils sont présents, 1 sinon.`,
    '',
    `${pc.bold('Options')} :`,
    '  -h, --help           affiche cette aide',
    '',
  ].join('\n');
}

async function probe(tool: ToolSpec): Promise<{ bin: string; version: string } | null> {
  for (const bin of tool.bins) {
    try {
      const { stdout } = await execa(bin, tool.args, { reject: true });
      const firstLine = stdout.split('\n')[0].trim();
      const versionMatch = firstLine.match(/(\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?)/);
      return { bin, version: versionMatch ? versionMatch[1] : firstLine };
    } catch {
      // binaire absent ou en échec : on essaie l'alias suivant
    }
  }
  return null;
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const { help: helpRequested } = parseArgs({}, argv);

  if (helpRequested) {
    log.plain(help());
    return 0;
  }

  let allOk = true;
  const lines: string[] = [];

  for (const tool of TOOLS) {
    const found = await probe(tool);
    if (found) {
      lines.push(`  ${pc.green('✓')} ${tool.name.padEnd(8)} ${found.version}`);
    } else {
      allOk = false;
      lines.push(`  ${pc.red('✗')} ${tool.name.padEnd(8)} ${pc.red('non installé')}`);
    }
  }

  log.plain(lines.join('\n'));

  if (allOk) {
    log.success('Tous les outils requis sont installés.');
    return 0;
  }
  log.warn('Certains outils sont manquants.');
  return 1;
}
