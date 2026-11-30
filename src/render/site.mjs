import * as hero from '../blocks/hero.mjs';
import * as text from '../blocks/text.mjs';
import * as divider from '../blocks/divider.mjs';
import * as structured from '../blocks/structured.mjs';
import { escapeHtml, pageUrl } from './html.mjs';

export const registry = Object.freeze({ hero, text, divider, ...structured });

export function renderPage(page, navigation, footer, preview, editing = false) {
  const blocks = page.blocks.map(({ type, props }, index) => {
    const block = Object.hasOwn(registry, type) ? registry[type] : undefined;
    if (!block || Object.entries(block.schema).some(([key, kind]) => typeof props?.[key] !== kind)) {
      throw new Error(`Blocco non valido nella pagina ${page.id}: ${type}`);
    }
    return block.render(props, editing, index);
  });
  const links = navigation.map(item =>
    `<a href="${pageUrl(item)}"${item.id === page.id ? ' aria-current="page"' : ''}>${escapeHtml(item.title)}</a>`
  ).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${preview ? '<meta name="robots" content="noindex">' : ''}
<title>${escapeHtml(page.title)}</title>
${page.description ? `<meta name="description" content="${escapeHtml(page.description)}">` : ''}
<link rel="stylesheet" href="/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${preview ? '<p class="preview">ANTEPRIMA</p>' : ''}
<header><nav aria-label="Main navigation">${links}</nav></header>
<main id="main">${blocks.join('')}</main>
<footer>${escapeHtml(footer)}</footer>
</body>
</html>
`;
}
