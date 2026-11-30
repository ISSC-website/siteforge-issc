import { escapeHtml } from '../render/html.mjs';

export const schema = { heading: 'string', text: 'string' };
export const editor = [
  { name: 'heading', label: 'Titolo' },
  { name: 'text', label: 'Sottotitolo', control: 'textarea' },
  { name: 'photos', label: 'Foto: una riga per foto, percorso | testo alternativo', control: 'textarea', initial: '' },
  { name: 'accent', label: 'Colore di accento (es. #bde8cf)', initial: '' },
  { name: 'font', label: 'Carattere del titolo', options: [['serif', 'Classico'], ['sans', 'Moderno']] },
  { name: 'size', label: 'Dimensione titolo', options: [['regular', 'Normale'], ['large', 'Grande'], ['compact', 'Compatto']] }
];

export function render({ heading, text, photos = '', accent = '', font, size }, editing, index = 0) {
  const slides = String(photos).split(/\r?\n/).map(line => line.split('|').map(value => value.trim()))
    .filter(([path, alt]) => /^\/media\/[a-z0-9][a-z0-9._/-]*$/i.test(path) && alt).slice(0, 6);
  const pictures = slides.map(([path, alt], position) => {
    return `<label class="photo-choice" style="--position:${position}"><input type="radio" name="photos-${index}" aria-label="${escapeHtml(alt)}"${position === 0 ? ' checked' : ''}><span>${position + 1}</span></label><img class="cover-photo" src="${escapeHtml(path)}" alt="${escapeHtml(alt)}" ${position ? 'loading="lazy"' : 'fetchpriority="high"'}>`;
  }).join('');
  const style = /^#[0-9a-f]{6}$/i.test(accent) ? ` style="--cover-accent:${accent}"` : '';
  return `<section class="hero${slides.length ? ' hero-photo' : ''}" data-font="${font === 'sans' ? 'sans' : 'serif'}" data-size="${['large', 'compact'].includes(size) ? size : 'regular'}"${style}>
    ${pictures ? `<div class="photo-controls" role="group" aria-label="Venice photographs">${pictures}</div>` : ''}
    <div class="hero-copy"><h1${editing ? ' data-field="heading"' : ''}>${escapeHtml(heading)}</h1><p${editing ? ' data-field="text"' : ''}>${escapeHtml(text)}</p></div>
  </section>`;
}
