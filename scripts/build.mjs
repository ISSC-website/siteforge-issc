import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { renderPage } from '../src/render/site.mjs';

const project = new URL('../', import.meta.url);
const dist = new URL('dist/', project);
const read = path => readFile(new URL(path, project), 'utf8');
const json = async path => JSON.parse(await read(path));
const preview = process.env.CF_PAGES_BRANCH
  ? process.env.CF_PAGES_BRANCH !== 'main'
  : process.argv.includes('--preview');

const [menu, theme, files, css] = await Promise.all([
  json('content/menu.json'),
  json('content/theme.json'),
  readdir(new URL('content/pages/', project)),
  read('src/render/site.css')
]);
const pages = await Promise.all(files.filter(file => file.endsWith('.json'))
  .map(file => json(`content/pages/${file}`)));
const ids = new Map();
const slugs = new Set(['site.css', '_headers']);
for (const page of pages) {
  if (!page.id || ids.has(page.id) || typeof page.title !== 'string' ||
      typeof page.slug !== 'string' ||
      (page.id === menu.home ? page.slug !== '' : !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug)) ||
      slugs.has(page.slug) || !Array.isArray(page.blocks)) {
    throw new Error(`Pagina o slug non valido: ${page.id}`);
  }
  ids.set(page.id, page);
  slugs.add(page.slug);
}
const navigation = menu.items.map(id => ids.get(id));
if (!ids.has(menu.home) || navigation.includes(undefined)) throw new Error('Menu non valido.');

const colors = ['background', 'text', 'accent', 'surface'].map(key => {
  if (!/^#[a-f0-9]{6}$/i.test(theme[key])) throw new Error(`Colore non valido: ${key}`);
  return `--${key}: ${theme[key]};`;
});
const output = pages.map(page => ({
  path: page.slug ? `${page.slug}/index.html` : 'index.html',
  html: renderPage(page, navigation, menu.footer, preview)
}));

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(new URL('media/', project), new URL('media/', dist), { recursive: true });
await writeFile(new URL('site.css', dist), `:root { ${colors.join(' ')} }\n${css}`);
for (const { path, html } of output) {
  const destination = new URL(path, dist);
  await mkdir(new URL('.', destination), { recursive: true });
  await writeFile(destination, html);
}
if (preview) await writeFile(new URL('_headers', dist), '/*\n  X-Robots-Tag: noindex\n');
console.log(`${output.length} pagine generate in dist (${preview ? 'anteprima' : 'produzione'}).`);
