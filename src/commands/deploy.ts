import arg from 'arg';
import { confirm, isCancel, spinner } from '@clack/prompts';
import { execa } from 'execa';
import pc from 'picocolors';
import type { CommandContext } from '../bin/jra.ts';
import { log } from '../util/log.ts';

export const description = 'Déploie l\'application sur Vercel (vercel build puis vercel deploy --prebuilt)';

export function help(): string {
  return [
    `${pc.bold('jra deploy')} — construit puis déploie l'application sur Vercel`,
    '',
    `${pc.bold('Usage')} : jra deploy [options]`,
    '',
    `${pc.bold('Options')} :`,
    '  --prod               déploie en production (sinon preview, après confirmation)',
    '  -t, --target <env>   cible de déploiement explicite (ex: staging)',
    '  --debug              streame les logs de build en direct',
    '  -h, --help           affiche cette aide',
    '',
    `${pc.bold('Exemples')} :`,
    '  jra deploy',
    '  jra deploy --prod',
    '  jra deploy --target staging --debug',
    '',
  ].join('\n');
}

export default async function cmd({ argv }: CommandContext): Promise<number> {
  const args = arg(
    {
      '--prod': Boolean,
      '--target': String,
      '-t': '--target',
      '--debug': Boolean,
      '--help': Boolean,
      '-h': '--help',
    },
    { argv, permissive: false },
  );

  if (args['--help']) {
    log.plain(help());
    return 0;
  }

  let prod = args['--prod'] ?? false;
  const target = args['--target'];

  // Ni --prod ni --target : confirmation interactive avant de décider.
  if (!prod && !target) {
    const answer = await confirm({
      message: 'Déployer en production ? (non = déploiement preview)',
      initialValue: false,
    });
    if (isCancel(answer)) return 0; // Ctrl+C = annulation propre, silencieuse
    prod = answer;
  }

  const buildArgs = ['build'];
  if (target) buildArgs.push('--target', target);

  const s = spinner();
  s.start('vercel build en cours…');
  try {
    if (args['--debug']) {
      // Logs streamés en direct.
      await execa('vercel', buildArgs, { stdio: 'inherit' });
    } else {
      // Sortie capturée, le spinner reste propre.
      await execa('vercel', buildArgs);
    }
  } catch (err) {
    s.stop('Échec du build', 1);
    throw err;
  }
  s.stop('Build terminé');

  const deployArgs = ['deploy', '--prebuilt', '--yes'];
  if (prod) deployArgs.push('--prod');
  if (target) deployArgs.push('--target', target);

  log.step(`vercel ${deployArgs.join(' ')}`);
  const { stdout } = await execa('vercel', deployArgs);

  // L'URL finale est la dernière URL https:// du stdout de vercel deploy.
  const urls = stdout.match(/https:\/\/[^\s"']+/g) ?? [];
  const url = urls.at(-1);
  if (url) {
    log.success(`Déployé : ${url}`);
  } else {
    log.plain(stdout.trim());
  }
  return 0;
}
