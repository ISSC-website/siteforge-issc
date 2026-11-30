import { escapeHtml as e } from '../render/html.mjs';

const field = (name, label, initial = '', control = 'input') => ({ name, label, initial, control });
const rows = text => text.split(/\r?\n/).filter(line => line.trim()).map(line => line.split('|').map(cell => cell.trim()));
const safe = value => typeof value === 'string' && /^(?:https:\/\/[^\s]+|\/(?![\/\\])[^\\\s]*|#[\w-]+)$/.test(value) ? e(value) : '';
const link = (title, href) => safe(href) ? `<a href="${safe(href)}">${e(title)}</a>` : '';
const section = html => `<section class="text-block">${html}</section>`;
const make = (label, editor, render) => ({
  label, editor, render,
  schema: Object.fromEntries(editor.map(({ name }) => [name, 'string']))
});
const items = (label, initial = '') => field('items', label, initial, 'textarea');

export const image = make('Immagine', [field('src', 'URL immagine'), field('alt', 'Testo alternativo'), field('caption', 'Didascalia')],
  ({ src, alt, caption }) => section(safe(src) && alt.trim() ? `<figure><img loading="lazy" src="${safe(src)}" alt="${e(alt)}"><figcaption>${e(caption)}</figcaption></figure>` : ''));
export const buttons = make('Pulsanti', [items('Una riga per pulsante: etichetta | URL', 'Learn more | /')],
  ({ items }) => section(`<div class="button-group">${rows(items).map(([title, href]) => link(title, href)).join('')}</div>`));
export const faq = make('Domande frequenti', [items('Una riga per domanda: domanda | risposta')],
  ({ items }) => section(rows(items).filter(row => row.length === 2).map(([q, a]) =>
    `<details><summary>${e(q)}</summary><p>${e(a)}</p></details>`).join('')));
export const cards = make('Griglia di schede', [field('columns', 'Colonne (da 1 a 4)', '3'), items('Una riga per scheda: titolo | testo | URL facoltativo')],
  ({ columns, items }) => section(`<div class="site-grid" data-columns="${/^[1-4]$/.test(columns) ? columns : '3'}">${rows(items).map(([title, body = '', href]) =>
    `<article><h2>${link(title, href) || e(title)}</h2><p>${e(body)}</p></article>`).join('')}</div>`));
export const documents = make('Documenti PDF', [items('Una riga per documento: titolo | URL | dimensione')],
  ({ items }) => section(`<ul>${rows(items).filter(([, href]) => safe(href)).map(([title, href, size]) =>
    `<li>${link(title, href)}${size ? ` <small>(${e(size)})</small>` : ''}</li>`).join('')}</ul>`));
export const table = make('Tabella', [items('Intestazioni sulla prima riga. Separa le colonne con |', 'Time | Session')],
  ({ items }) => {
    const [head = [], ...body] = rows(items);
    return section(`<div class="table-scroll"><table><thead><tr>${head.map(cell => `<th scope="col">${e(cell)}</th>`).join('')}</tr></thead><tbody>${body.filter(row => row.length === head.length).map(row =>
      `<tr>${row.map(cell => `<td>${e(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
  });
export const spacer = make('Spaziatore', [], () => '<div class="site-spacer" aria-hidden="true"></div>');
