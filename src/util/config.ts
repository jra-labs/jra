import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export type ConfigData = Record<string, unknown>;

// Scope global : ~/.jra/config.json (créé à la première écriture).
export function globalConfigPath(): string {
  return join(homedir(), '.jra', 'config.json');
}

// Scope projet : jra.json à la racine du repo courant.
export function projectConfigPath(cwd: string = process.cwd()): string {
  return join(cwd, 'jra.json');
}

async function readJson(path: string): Promise<ConfigData> {
  try {
    return JSON.parse(await readFile(path, 'utf8')) as ConfigData;
  } catch {
    return {};
  }
}

async function writeJson(path: string, data: ConfigData): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export async function readGlobalConfig(): Promise<ConfigData> {
  return readJson(globalConfigPath());
}

export async function writeGlobalConfig(patch: ConfigData): Promise<ConfigData> {
  const path = globalConfigPath();
  const next = { ...(await readJson(path)), ...patch };
  await writeJson(path, next);
  return next;
}

export async function readProjectConfig(cwd: string = process.cwd()): Promise<ConfigData> {
  return readJson(projectConfigPath(cwd));
}

export async function writeProjectConfig(patch: ConfigData, cwd: string = process.cwd()): Promise<ConfigData> {
  const path = projectConfigPath(cwd);
  const next = { ...(await readJson(path)), ...patch };
  await writeJson(path, next);
  return next;
}

// Ordre de lecture : local (jra.json) d'abord, fallback global (~/.jra/config.json).
export async function readConfig(cwd: string = process.cwd()): Promise<ConfigData> {
  return { ...(await readGlobalConfig()), ...(await readProjectConfig(cwd)) };
}
