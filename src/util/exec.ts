// Extrait un message lisible depuis une erreur execa (message + stdout + stderr).
export function execaMessage(err: unknown): string {
  if (err && typeof err === 'object') {
    const e = err as { message?: string; stdout?: string; stderr?: string };
    return [e.message, e.stdout, e.stderr].filter(Boolean).join('\n');
  }
  return String(err);
}
