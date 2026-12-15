import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

function pkgPath(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return join(here, '..', '..', 'package.json');
}

export async function readVersion(): Promise<string> {
  const pkg = JSON.parse(await readFile(pkgPath(), 'utf8')) as { version: string };
  return pkg.version;
}

export function readVersionSync(): string {
  const pkg = JSON.parse(readFileSync(pkgPath(), 'utf8')) as { version: string };
  return pkg.version;
}
