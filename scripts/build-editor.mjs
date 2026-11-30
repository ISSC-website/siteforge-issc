import { cp, mkdir, rm, readdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const out = new URL('dist-editor/', root);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(new URL('src/editor/', root), out, { recursive: true });
await cp(new URL('media/', root), new URL('media/', out), { recursive: true });
for (const folder of ['blocks', 'render']) {
  await cp(new URL(`src/${folder}/`, root), new URL(`${folder}/`, out), { recursive: true });
}
const files = await readdir(new URL('content/pages/', root));
const demo = await Promise.all(files.filter(file => file.endsWith('.json')).map(async file =>
  JSON.parse(await readFile(new URL(`content/pages/${file}`, root), 'utf8'))
));
await writeFile(new URL('demo.json', out), JSON.stringify(demo));
await writeFile(new URL('_headers', out), `/*
  X-Robots-Tag: noindex
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'self' https://api.github.com; frame-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'
`);
