import pc from 'picocolors';

// Helpers de log colorés, style vercel-cli.
export const log = {
  info(message: string): void {
    console.log(`${pc.blue('ℹ')} ${message}`);
  },
  success(message: string): void {
    console.log(`${pc.green('▲')} ${pc.green(message)}`);
  },
  warn(message: string): void {
    console.log(`${pc.yellow('⚠')} ${pc.yellow(message)}`);
  },
  error(message: string): void {
    console.error(`${pc.red('✖')} ${pc.red(message)}`);
  },
  step(message: string): void {
    console.log(`${pc.cyan('◆')} ${message}`);
  },
  plain(message: string): void {
    console.log(message);
  },
};
