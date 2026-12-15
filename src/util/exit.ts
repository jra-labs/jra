// Sortie process centralisée : jamais de stacktrace brute côté utilisateur.
export function exit(code: number): never {
  process.exit(code);
}

export function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(1);
}
