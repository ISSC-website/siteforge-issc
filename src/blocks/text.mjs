import { escapeHtml } from '../render/html.mjs';

export const schema = { text: 'string' };
export const editor = [{ name: 'text', label: 'Testo', control: 'textarea' }];
export function render({ text }) {
  return `<section class="text-block">${text.split(/\n+/).map(line => `<p>${escapeHtml(line)}</p>`).join('')}</section>`;
}
