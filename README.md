# jra — CLI jra-labs

CLI en style `vercel-cli` pour standardiser le scaffolding et le déploiement
des applications Next.js du groupe (App Router, TypeScript, Biome, Turborepo, Vercel).

- Node.js >= 22 (le TypeScript est compilé en JS dans `dist/` au build : aucun type stripping à l'exécution, compatible avec une installation dans `node_modules`)
- ESM pur, `arg` pour le parsing, `@clack/prompts` pour l'interactif, `execa` pour le shell

## Installation

Depuis le repo GitHub (aucune publication requise, npx clone le dépôt, build via `prepare` et exécute le binaire compilé) :

```bash
npx github:jra-labs/jra <commande>
```

Depuis GitHub Packages (`npm.pkg.github.com`, publié par la CI au tag `v*`) :

```bash
# ~/.npmrc : //npm.pkg.github.com/:_authToken=<token avec read:packages>
npx --registry https://npm.pkg.github.com @jra-labs/jra-cli <commande>
# ou en global
npm install -g @jra-labs/jra-cli
jra --help
```

> Le scope `@jra-labs` est imposé par GitHub Packages (il doit correspondre à l'organisation).

## Commandes

### `jra help`

Liste les commandes disponibles (triées), ou affiche l'aide détaillée d'une commande :

```bash
jra                  # équivalent à jra help
jra help deploy      # aide de la commande deploy
```

### `jra bootstrap [owner/repo] [--tools gh] [--set <id>=<valeur>]... [--yes] [--dry-run]`

Applique une suite de réglages déclarés par outil (`src/tools/`) : réglages du
dépôt, permissions workflow, sécurité, protection/ruleset de `main`, code
scanning pour `gh`. Chaque outil expose ses paramètres avec un défaut ; la
valeur finale vient de `--set` > clé `bootstrap` de `jra.json` /
`~/.jra/config.json` > défaut. Un paramètre booléen à `false` est sauté.
Sans `--yes` en TTY, chaque paramètre est demandé interactivement.

```bash
jra bootstrap                              # interactif, tous les outils
jra bootstrap --yes                        # non interactif, défauts
jra bootstrap --tools gh --set gh.ruleset.main=false
jra bootstrap --dry-run                    # affiche les commandes gh
```

### `jra new <nom>`

Scaffold un nouveau projet depuis le template GitHub privé (`gh repo clone`),
puis init interactif (nom de l'app, modules : auth / sentry), réécrit
`package.json` et `.env.example`, écrit `jra.json`, lance `npm install`
et crée le commit initial.

```bash
jra new mon-app
```

Le template se configure via `templateRepo` dans `~/.jra/config.json` ou `jra.json`.

### `jra deploy [--prod] [-t, --target <env>] [--debug]`

`vercel build` (spinner, `--debug` pour streamer les logs) puis
`vercel deploy --prebuilt --yes`, et affiche l'URL finale.
Sans `--prod` ni `--target`, une confirmation interactive demande si le
déploiement est en production.

```bash
jra deploy                  # confirmation interactive
jra deploy --prod           # production directement
jra deploy -t staging       # cible explicite
jra deploy --prod --debug   # logs de build en direct
```

### `jra env pull [name]`

Wrapper de `vercel env pull`. Le fichier cible est deviné depuis le champ
`envFile` de `jra.json` (défaut : `.env.local`).

```bash
jra env pull                        # -> .env.local (ou envFile de jra.json)
jra env pull .env.development.local
```

### `jra gh labels [owner/repo]`

Crée les labels standard (ai/*, audit, e2e, migration, pentest, performance,
refactor, security, tdd) dans le dépôt GitHub cible via `gh label create`.
Les labels déjà existants sont ignorés. Sans argument, le dépôt cible est
résolu depuis `githubOrg` + `project` (jra.json local, puis ~/.jra/config.json,
défaut `jra-labs/jra`).

```bash
jra gh labels                                  # githubOrg/project de la config (défaut jra-labs/jra)
jra gh labels damienmillet/ssh-mcp-server     # dépôt explicite
jra gh labels --dry-run                        # affiche les commandes sans exécuter
```

### `jra update`

Vérifie si une nouvelle version du CLI est disponible (interroge l'API GitHub
Releases, cache contourné) et affiche le résultat.

```bash
jra update
```

### `jra upgrade`

Met à jour le CLI vers la dernière version publiée (`npm install -g`). Demande
confirmation en interactif, `-y` pour passer la confirmation (CI/scripts).

```bash
jra upgrade          # confirmation interactive
jra upgrade -y       # installation directe
```

> Au lancement de toute commande, le CLI vérifie aussi (cache 24h) si une version
> plus récente existe et affiche un avertissement pointant vers `jra upgrade`.

## Configuration

- Globale : `~/.jra/config.json` (créée à la première écriture)
- Projet : `jra.json` à la racine du repo
- Ordre de lecture : local d'abord, fallback global

```json
{
  "templateRepo": "jra-labs/jra-template",
  "envFile": ".env.local",
  "githubOrg": "jra-labs",
  "project": "jra"
}
```

Résolution de l'organisation / du projet partout où c'est pertinent :
paramètre explicite (`owner/repo`) → `jra.json` local → `~/.jra/config.json`
global → défaut (`jra-labs`, `jra`). `githubOrg` est utilisé quand un dépôt
est donné sous la forme « nom » seul, et `githubOrg` + `project` définissent
le dépôt cible par défaut (ex : `jra gh labels` sans argument).

## Développement

```bash
npm install
npm run smoke       # smoke test du dispatcher (node --test)
npm run typecheck   # tsc --noEmit (strict)
node bin/jra.mjs deploy --help
```

## Conventions

- 1 commande = 1 fichier dans `src/commands/`, chargée en lazy par le dispatcher
- Signature : `export default async function cmd({ argv }): Promise<number>`
- Chaque commande exporte aussi `help()` (usage string) et `description`
- `-h, --help` affiche l'aide (exit 0) ; flag inconnu = erreur `arg` propre (exit 1)
- Annulation Clack (`isCancel`, ex: Ctrl+C) = exit 0 silencieux
- Toute erreur = `Error: <message>` en stderr, exit 1, sans stacktrace
