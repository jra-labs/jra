import arg from 'arg';

type HelpSpec = { '--help': BooleanConstructor; '-h': string };

// Wrapper autour de arg qui ajoute --help/-h à toutes les commandes
// et expose le résultat + un flag help pratique.
export function parseArgs<T extends arg.Spec>(spec: T, argv: string[]) {
  const fullSpec = { '--help': Boolean, '-h': '--help', ...spec } as T & HelpSpec;
  const args = arg(fullSpec, { argv, permissive: false });
  return { args, help: Boolean(args['--help']) };
}
