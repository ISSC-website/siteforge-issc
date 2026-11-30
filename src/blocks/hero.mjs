import { escapeHtml } from '../render/html.mjs';

export const schema = { heading: 'string', text: 'string' };
export const editor = [
  { name: 'heading', label: 'Titolo' },
  { name: 'text', label: 'Sottotitolo', control: 'textarea' }
];

export function render({ heading, text }) {
  return `<section class="hero"><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(text)}</p></section>`;
}
