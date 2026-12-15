import { execa } from 'execa';

// Copie dans le presse-papiers : OSC 52 (terminaux modernes) + commande
// plateforme en renfort. Sans TTY, ne touche à rien (évite de polluer la sortie).
export async function copyToClipboard(text: string): Promise<void> {
  if (!process.stdout.isTTY) return;
  process.stdout.write(`\x1b]52;c;${Buffer.from(text, 'utf8').toString('base64')}\x07`);
  try {
    if (process.platform === 'darwin') {
      await execa('pbcopy', { input: text });
    } else if (process.platform === 'win32') {
      await execa('clip', { input: text });
    } else if (process.env.WAYLAND_DISPLAY) {
      await execa('wl-copy', { input: text });
    } else if (process.env.DISPLAY) {
      await execa('xclip', ['-selection', 'clipboard'], { input: text });
    }
  } catch {
    // OSC 52 reste la voie principale ; on ignore l'échec de la commande.
  }
}
