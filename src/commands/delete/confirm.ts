import { TextPrompt } from '@clack/core';
import { isCancel } from '@clack/prompts';
import pc from 'picocolors';
import { copyToClipboard } from '../../util/clipboard.js';

function stateSymbol(state: string): string {
  switch (state) {
    case 'submit':
      return pc.green('◇');
    case 'cancel':
      return pc.red('■');
    case 'error':
      return pc.yellow('▲');
    default:
      return pc.cyan('◇');
  }
}

// Confirmation par retape du nom, avec le nom pré-copié dans le presse-papiers.
export async function confirmByTyping(argName: string): Promise<boolean> {
  await copyToClipboard(argName);
  const prompt = new TextPrompt({
    validate: (v: string) => (v === argName ? undefined : `Tapez exactement « ${argName} »`),
    render(this: TextPrompt) {
      const header = [
        `${pc.gray('│')}`,
        `${stateSymbol(this.state)}  Commande destructive : tapez « ${argName} » pour confirmer la suppression`,
        '',
      ].join('\n');
      const cursor = pc.inverse(pc.hidden('_'));
      const input = this.value ? this.valueWithCursor : cursor;
      switch (this.state) {
        case 'error':
          return `${header.trim()}\n${pc.yellow('│')}  ${input}\n${pc.yellow('└')}  ${pc.yellow(this.error)}\n`;
        case 'submit':
          return `${header}${pc.gray('│')}  ${pc.dim(this.value)}\n`;
        case 'cancel':
          return `${header}${pc.gray('│')}  ${pc.strikethrough(pc.dim(this.value ?? ''))}\n${pc.gray('│')}\n`;
        default:
          return `${header}${pc.cyan('│')}  ${input}\n${pc.cyan('└')}\n`;
      }
    },
  });
  const typed = await prompt.prompt();
  return !isCancel(typed);
}
