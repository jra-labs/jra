import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.js';
import { log } from '../util/log.js';
import { readVersionSync } from '../util/version.js';

export const description = "Affiche l'aide du CLI";

// Table statique pour garder le chargement lazy : help n'importe aucune commande.
const COMMANDS: Array<{ name: string; description: string }> = [
  { name: 'bootstrap', description: 'Applique une suite de réglages par outil (gh…), interactif ou via --set/--tools' },
  { name: 'delete', description: 'Supprime un projet de A à Z (dépôt GitHub, projet Vercel, intégrations Vercel)' },
  { name: 'deploy', description: 'Déploie l\'application sur Vercel (build puis deploy --prebuilt)' },
  { name: 'doctor', description: 'Vérifie l\'installation des outils requis (gh, vercel, neon)' },
  { name: 'env', description: 'Récupère les variables d\'environnement Vercel (vercel env pull)' },
  { name: 'gh', description: 'Commandes GitHub helpers (labels standard, etc.)' },
  { name: 'help', description: 'Affiche cette aide ou l\'aide d\'une commande' },
  { name: 'new', description: 'Scaffold un nouveau projet depuis le template GitHub privé' },
  { name: 'update', description: 'Vérifie si une nouvelle version du CLI est disponible' },
  { name: 'upgrade', description: 'Met à jour le CLI vers la dernière version disponible' },
].sort((a, b) => a.name.localeCompare(b.name));

export function help(): string {
  const lines = COMMANDS.map((c) => `  ${pc.bold(pc.cyan(c.name.padEnd(10)))} ${c.description}`);
  return [
    `${pc.bold('jra')} v${readVersionSync()} — CLI Jean Rouyer Automobiles`,
    '',
    `${pc.bold('Usage')} : jra <commande> [options]`,
    '',
    `${pc.bold('Commandes')} :`,
    ...lines,
    '',
    `Options globales : ${pc.cyan('-h, --help')} affiche l'aide`,
    '',
    `Exemples :`,
    `  ${pc.cyan('jra new mon-app')}        scaffold un projet`,
    `  ${pc.cyan('jra deploy --prod')}     déploie en production`,
    `  ${pc.cyan('jra env pull')}          tire les variables d'environnement`,
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  // jra help <commande> : charge la commande en lazy et affiche son aide détaillée.
  const topic = argv.find((a) => !a.startsWith('-'));
  if (topic && topic !== 'help') {
    try {
      const mod = await import(`./${topic}.js`);
      if (typeof mod.help === 'function') {
        log.plain(mod.help());
        return 0;
      }
    } catch {
      // topic inconnu : retombe sur l'aide générale ci-dessous
    }
  }
  log.plain(help());
  return 0;
}
