import { github } from './github.mjs';
import { registry, renderPage } from './render/site.mjs';

const $ = id => document.getElementById(id);
const login = $('login');
const frame = document.querySelector('iframe');
const sessionKey = 'siteforge.session';
const demoKey = 'siteforge.demo';
let client, actor, files = [], selected, draft, timer, busy = false;
let undo = [], redo = [];
const announce = message => { $('status').textContent = message; };
const dirty = () => !!selected && JSON.stringify(selected.data) !== JSON.stringify(draft);
const css = await fetch('./render/site.css').then(response => response.text()).catch(() => '');

function preview() {
  frame.srcdoc = renderPage(draft, [], 'International Student Science Conference', false)
    .replace('<link rel="stylesheet" href="/site.css">', `<style>:root{--text:#202821;--background:#fff;--surface:#eef3ee;--accent:#395744}${css}</style>`);
  $('save').disabled = busy || !dirty();
  $('undo').disabled = busy || !undo.length;
  $('redo').disabled = busy || !redo.length;
}

function schedule() {
  clearTimeout(timer);
  if (dirty()) timer = setTimeout(save, client ? 60000 : 1500);
}

function fields() {
  $('page-title').textContent = draft.title;
  const inputs = draft.blocks.map((block, index) => {
    const panel = document.createElement('fieldset');
    panel.disabled = busy;
    const legend = document.createElement('legend');
    legend.textContent = ({ hero: 'Copertina', text: 'Testo', divider: 'Divisore' })[block.type];
    panel.append(legend);
    for (const field of registry[block.type].editor) {
      const label = document.createElement('label');
      label.textContent = field.label;
      const input = document.createElement(field.control || 'input');
      input.value = block.props[field.name];
      input.maxLength = field.control ? 600 : 160;
      input.disabled = busy;
      input.addEventListener('input', () => {
        undo.push(structuredClone(draft));
        redo = [];
        block.props[field.name] = input.value;
        preview();
        announce('Modifiche da salvare.');
        schedule();
      });
      label.append(input);
      panel.append(label);
    }
    if (block.type !== 'hero') {
      for (const [label, offset] of [['Su', -1], ['Giù', 1], ['Rimuovi', 0]]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.disabled = !!offset && (index + offset >= draft.blocks.length || index + offset < 0 ||
          draft.blocks[index + offset].type === 'hero');
        button.addEventListener('click', () => changeBlocks(() => {
          draft.blocks.splice(index, 1);
          if (offset) draft.blocks.splice(index + offset, 0, block);
        }));
        panel.append(button);
      }
    }
    return panel;
  });
  $('add-text').disabled = $('add-divider').disabled = busy;
  $('fields').replaceChildren(...inputs);
  preview();
}

function changeBlocks(update) {
  undo.push(structuredClone(draft));
  redo = [];
  update();
  fields();
  schedule();
}

for (const type of ['text', 'divider']) {
  $(`add-${type}`).addEventListener('click', () => changeBlocks(() => {
    draft.blocks.push({ id: crypto.randomUUID(), type, props: type === 'text' ? { text: '' } : {} });
  }));
}

function list() {
  $('pages').replaceChildren(...files.map(file => {
    const button = document.createElement('button');
    button.textContent = file.data.title;
    button.setAttribute('aria-current', String(file === selected));
    button.addEventListener('click', async () => {
      if (file === selected || busy || (dirty() && !(await save()))) return;
      open(file);
    });
    return button;
  }));
}

function open(file) {
  selected = file;
  draft = structuredClone(file.data);
  undo = [];
  redo = [];
  list();
  fields();
}

async function save() {
  if (busy) return false;
  if (!dirty()) return true;
  clearTimeout(timer);
  if (draft.blocks.some(block => block.type === 'hero' && !block.props.heading.trim())) {
    announce('Inserisci il titolo della copertina prima di salvare.');
    return false;
  }
  busy = true;
  fields();
  announce('Salvataggio in corso…');
  try {
    if (client) selected.sha = await client.save(selected, draft, actor);
    else localStorage.setItem(demoKey, JSON.stringify(files.map(file => file === selected ? draft : file.data)));
    selected.data = structuredClone(draft);
    announce(client ? 'Bozza salvata su GitHub.' : 'Bozza salvata su questo dispositivo.');
    return true;
  } catch (error) {
    announce(client ? error.message : 'Salvataggio locale non riuscito.');
    return false;
  } finally {
    busy = false;
    fields();
  }
}

function start(pages, username, connection) {
  if (!pages.length) throw new Error('Il branch bozza non contiene pagine.');
  client = connection;
  actor = username;
  files = pages;
  $('session').textContent = username;
  $('logout').hidden = false;
  $('workspace').hidden = false;
  login.hidden = true;
  open(files.find(file => file.data.id === 'home') || files[0]);
}

async function connect(repo, token, remember) {
  announce('Caricamento delle pagine…');
  const connection = github(repo, token);
  const user = await connection.user();
  const pages = await connection.pages();
  if (remember) localStorage.setItem(sessionKey, JSON.stringify({ repo, token }));
  else localStorage.removeItem(sessionKey);
  start(pages, user.login, connection);
  login.reset();
  announce('Stai lavorando sul branch bozza.');
}

login.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(login);
  const buttons = [...login.querySelectorAll('button')];
  buttons.forEach(button => { button.disabled = true; });
  try {
    await connect(data.get('repo').trim(), data.get('token').trim(), data.has('remember'));
  } catch (error) {
    announce(error instanceof SyntaxError ? 'I file del sito non sono nel formato previsto.' : error.message);
  } finally {
    buttons.forEach(button => { button.disabled = false; });
  }
});

$('demo').addEventListener('click', async () => {
  try {
    const cached = localStorage.getItem(demoKey);
    const pages = cached ? JSON.parse(cached) : await fetch('./demo.json').then(response => response.json());
    start(pages.map(data => ({ data })), 'Demo locale');
    announce('Le modifiche della demo restano su questo dispositivo.');
  } catch {
    announce('Impossibile aprire la demo.');
  }
});

for (const [id, source, destination] of [['undo', () => undo, () => redo], ['redo', () => redo, () => undo]]) {
  $(id).addEventListener('click', () => {
    if (!source().length) return;
    destination().push(draft);
    draft = source().pop();
    fields();
    schedule();
  });
}
$('save').addEventListener('click', save);
$('viewport').addEventListener('change', event => {
  frame.style.width = event.target.value;
});
$('logout').addEventListener('click', async () => {
  if (busy || (dirty() && !(await save()))) return;
  localStorage.removeItem(sessionKey);
  location.reload();
});
window.addEventListener('beforeunload', event => {
  if (dirty()) {
    event.preventDefault();
    event.returnValue = true;
  }
});

try {
  const remembered = JSON.parse(localStorage.getItem(sessionKey));
  if (remembered) await connect(remembered.repo, remembered.token, true);
} catch {
  localStorage.removeItem(sessionKey);
  announce('Accesso ricordato non disponibile. Accedi di nuovo.');
}
