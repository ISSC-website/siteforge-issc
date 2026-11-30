import { escapeHtml } from '../render/html.mjs';

export const schema = { heading: 'string', text: 'string' };
export const editor = [
  { name: 'heading', label: 'Titolo' },
  { name: 'text', label: 'Sottotitolo', control: 'textarea' }
];

export function render({ heading, text }, editing) {
  return `<section class="hero"><h1${editing ? ' data-field="heading"' : ''}>${escapeHtml(heading)}</h1><p${editing ? ' data-field="text"' : ''}>${escapeHtml(text)}</p></section>`;
}
