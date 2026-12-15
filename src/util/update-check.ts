import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execa } from 'execa';
import { readGlobalConfig, writeGlobalConfig } from './config.js';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const CHECK_TIMEOUT_MS = 3000;

export const PKG_NAME = '@Jean-Rouyer-Automobiles/jra-cli';

const RELEASES_API = 'https://api.github.com/repos/Jean-Rouyer-Automobiles/jra/releases/latest';

export interface UpdateInfo {
  current: string;
  latest: string;
  updateAvailable: boolean;
}

async function readCurrentVersion(): Promise<string> {
  const here = dirname(fileURLToPath(import.meta.url));
  const pkgPath = join(here, '..', '..', 'package.json');
  const pkg = JSON.parse(await readFile(pkgPath, 'utf8')) as { version: string };
  return pkg.version;
}

function semverCompare(a: string, b: string): number {
  const pa = a.replace(/^v/, '').split('.').map(Number);
  const pb = b.replace(/^v/, '').split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

async function fetchLatestViaApi(): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), CHECK_TIMEOUT_MS);
    const res = await fetch(RELEASES_API, {
      signal: ctrl.signal,
      headers: { accept: 'application/vnd.github+json' },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json() as { tag_name?: string };
    return data.tag_name?.replace(/^v/, '') ?? null;
  } catch {
    return null;
  }
}

async function fetchLatestViaGh(): Promise<string | null> {
  try {
    const { stdout } = await execa('gh', [
      'api', 'repos/Jean-Rouyer-Automobiles/jra/releases/latest', '--jq', '.tag_name',
    ], { timeout: CHECK_TIMEOUT_MS });
    return stdout.trim().replace(/^v/, '') || null;
  } catch {
    return null;
  }
}

async function fetchLatestVersion(): Promise<string | null> {
  return (await fetchLatestViaApi()) ?? (await fetchLatestViaGh());
}

async function resolveLatest(force: boolean): Promise<string | null> {
  if (!force) {
    const cfg = await readGlobalConfig();
    const lastCheck = typeof cfg.lastUpdateCheck === 'number' ? cfg.lastUpdateCheck : 0;
    const cachedLatest = typeof cfg.latestVersion === 'string' ? cfg.latestVersion : null;
    if (Date.now() - lastCheck < CACHE_TTL_MS && cachedLatest) {
      return cachedLatest;
    }
  }
  const latest = await fetchLatestVersion();
  if (latest) {
    await writeGlobalConfig({ lastUpdateCheck: Date.now(), latestVersion: latest });
  }
  return latest;
}

export async function checkForUpdate(options: { force?: boolean } = {}): Promise<UpdateInfo | null> {
  const current = await readCurrentVersion();
  const latest = await resolveLatest(options.force ?? false);
  if (!latest) return null;
  return {
    current,
    latest,
    updateAvailable: semverCompare(latest, current) > 0,
  };
}

export async function upgradeToLatest(): Promise<void> {
  await execa('npm', ['install', '-g', `${PKG_NAME}@latest`], { stdio: 'pipe' });
}
