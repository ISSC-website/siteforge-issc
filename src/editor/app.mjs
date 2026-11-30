import { github } from './github.mjs';
import { registry, renderPage } from './render/site.mjs';

const $ = id => document.getElementById(id);
const login = $('login');
const frame = document.querySelector('iframe');
const sessionKey = 'siteforge.session';
const demoKey = 'siteforge.demo';
let client, actor, files = [], selected, draft, timer, busy = false;
let undo = [], redo = [];
let insertion = 0, dragged = -1;
let activeBlock = 0;
let inspector = 'block';
const labels = { hero: 'Copertina', text: 'Testo', divider: 'Divisore',
  ...Object.fromEntries(Object.entries(registry).filter(([, block]) => block.label)
    .map(([type, block]) => [type, block.label])) };
const announce = message => { $('status').textContent = message; };
const dirty = () => !!selected && JSON.stringify(selected.data) !== JSON.stringify(draft);
const css = await fetch('./render/site.css').then(response => response.text()).catch(() => '');

function preview() {
  frame.srcdoc = renderPage(draft, [], 'International Student Science Conference', false, true)
    .replace('<link rel="stylesheet" href="/site.css">', `<style>:root{--text:#202821;--background:#fff;--surface:#eef3ee;--accent:#395744}${css}
      [contenteditable]{cursor:text;min-height:1.6em}
      [contenteditable]:hover,[contenteditable]:focus{outline:2px solid #395744;outline-offset:3px}
      </style>`);
  controls();
}

function controls() {
  $('add-block').disabled = busy;
  $('save').disabled = busy || !dirty();
  $('undo').disabled = busy || !undo.length;
  $('redo').disabled = busy || !redo.length;
}

frame.addEventListener('load', () => {
  if (!draft || busy) return;
  const children = frame.contentDocument?.querySelector('main')?.children ?? [];
  [...children].forEach((node, index) => {
    const block = draft.blocks[index];
    if (!block) return;
    node.addEventListener('focusin', () => selectBlock(index));
    node.addEventListener('click', () => selectBlock(index));
    const editable = [node, ...node.querySelectorAll('[data-field]')].filter(item => item.dataset.field);
    for (const element of editable) {
      const key = element.dataset.field;
      element.contentEditable = 'plaintext-only';
      element.setAttribute('role', 'textbox');
      element.setAttribute('aria-label', key === 'heading' ? 'Titolo copertina' : 'Testo');
      if (block.type === 'text') element.setAttribute('aria-multiline', 'true');
      element.addEventListener('keydown', event => {
        if (block.type === 'hero' && event.key === 'Enter') event.preventDefault();
      });
      element.addEventListener('input', () => {
        const value = (block.type === 'hero' ? element.innerText.replace(/\n/g, ' ') : element.innerText)
          .slice(0, key === 'heading' ? 160 : 600);
        const field = $('fields').querySelectorAll('fieldset')[index]?.querySelector(`[name="${key}"]`);
        if (field) field.value = value;
        editValue(block, key, value, false);
      });
      element.addEventListener('blur', () => {
        if (element.innerText !== block.props[key]) element.textContent = block.props[key];
      });
    }
  });
});

function editValue(block, key, value, refresh) {
  if (block.props[key] === value) return;
  undo.push(structuredClone(draft));
  redo = [];
  block.props[key] = value;
  if (refresh) preview();
  else controls();
  announce('Modifiche da salvare.');
  schedule();
}

function schedule() {
  clearTimeout(timer);
  if (dirty()) timer = setTimeout(save, client ? 60000 : 1500);
}

function fields() {
  activeBlock = Math.min(activeBlock, Math.max(0, draft.blocks.length - 1));
  $('page-title').textContent = draft.title;
  $('menu-title').value = draft.title;
  $('seo-description').value = draft.description ?? '';
  $('menu-title').disabled = $('seo-description').disabled = busy;
  const inputs = draft.blocks.map((block, index) => {
    const panel = document.createElement('fieldset');
    panel.disabled = busy;
    const legend = document.createElement('legend');
    legend.textContent = labels[block.type];
    panel.id = `block-${index}`;
    panel.tabIndex = -1;
    panel.append(legend);
    for (const field of registry[block.type].editor) {
      const label = document.createElement('label');
      label.textContent = field.label;
      const input = document.createElement(field.options ? 'select' : field.control || 'input');
      input.name = field.name;
      if (field.options) {
        for (const [value, name] of field.options) input.add(new Option(name, value));
      }
      input.value = block.props[field.name] ?? field.options?.[0][0] ?? '';
      input.maxLength = field.initial !== undefined ? 8000 : field.control ? 600 : 160;
      input.disabled = busy;
      input.addEventListener('input', () => editValue(block, field.name, input.value, true));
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
      const duplicate = document.createElement('button');
      duplicate.textContent = 'Duplica';
      duplicate.addEventListener('click', () => changeBlocks(() => {
        draft.blocks.splice(index + 1, 0, { ...structuredClone(block), id: crypto.randomUUID() });
      }));
      panel.append(duplicate);
    }
    return panel;
  });
  const add = index => {
    const button = document.createElement('button');
    button.className = 'insert';
    button.textContent = '+';
    button.setAttribute('aria-label', `Inserisci blocco in posizione ${index + 1}`);
    button.disabled = busy;
    button.addEventListener('click', () => openCatalog(index));
    return button;
  };
  $('fields').replaceChildren(...(inputs.length ? inputs.flatMap((panel, index) => [panel, add(index + 1)]) : [add(0)]));
  $('outline').replaceChildren(...draft.blocks.map((block, index) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.textContent = labels[block.type];
    button.addEventListener('click', () => {
      selectBlock(index);
      inputs[index].focus();
    });
    item.append(button);
    item.draggable = !busy && block.type !== 'hero';
    item.addEventListener('dragstart', event => {
      dragged = index;
      event.dataTransfer.setData('text/plain', block.id);
    });
    item.addEventListener('dragend', () => { dragged = -1; });
    item.addEventListener('dragover', event => {
      if (dragged >= 0 && block.type !== 'hero') event.preventDefault();
    });
    item.addEventListener('drop', event => {
      event.preventDefault();
      if (dragged < 0 || dragged === index || block.type === 'hero') return;
      const from = dragged;
      dragged = -1;
      changeBlocks(() => draft.blocks.splice(index, 0, draft.blocks.splice(from, 1)[0]));
    });
    return item;
  }));
  updateInspector();
  preview();
}

function openCatalog(index) {
  insertion = index;
  $('block-search').value = '';
  catalog();
  $('catalog').showModal();
  $('block-search').focus();
}

function updateInspector() {
  const blocks = inspector === 'block';
  $('show-block').setAttribute('aria-pressed', String(blocks));
  $('show-page').setAttribute('aria-pressed', String(!blocks));
  $('page-settings').hidden = blocks;
  $('fields').hidden = !blocks;
  [...$('fields').children].forEach((element, index) => {
    element.hidden = !!draft.blocks.length && Math.floor(index / 2) !== activeBlock;
  });
  [...$('outline').querySelectorAll('button')].forEach((button, index) => {
    button.setAttribute('aria-current', String(index === activeBlock));
  });
}

function selectBlock(index) {
  activeBlock = index;
  inspector = 'block';
  updateInspector();
}

$('show-block').addEventListener('click', () => selectBlock(activeBlock));
$('show-page').addEventListener('click', () => {
  inspector = 'page';
  updateInspector();
});
$('add-block').addEventListener('click', () => openCatalog(
  Math.min(activeBlock + 1, draft.blocks.length)
));

function changeBlocks(update) {
  undo.push(structuredClone(draft));
  redo = [];
  update();
  fields();
  schedule();
}

for (const [id, key] of [['menu-title', 'title'], ['seo-description', 'description']]) {
  $(id).addEventListener('input', event => {
    undo.push(structuredClone(draft));
    redo = [];
    draft[key] = event.target.value;
    $('page-title').textContent = draft.title;
    preview();
    announce('Modifiche da salvare.');
    schedule();
  });
}

function catalog() {
  const query = $('block-search').value.trim().toLocaleLowerCase('it');
  const choices = Object.keys(registry).filter(type => type !== 'hero')
    .map(type => [type, ({ text: 'Paragrafo', divider: 'Linea di separazione', table: 'Programma e orari' })[type] ?? ''])
    .filter(([type, example]) => `${labels[type]} ${example}`.toLocaleLowerCase('it').includes(query))
    .map(([type, example]) => {
      const button = document.createElement('button');
      button.textContent = example ? `${labels[type]} · ${example}` : labels[type];
      button.addEventListener('click', () => {
        $('catalog').close();
        activeBlock = insertion;
        inspector = 'block';
        changeBlocks(() => draft.blocks.splice(insertion, 0, {
          id: crypto.randomUUID(), type,
          props: Object.fromEntries(registry[type].editor.map(field => [field.name, field.initial ?? '']))
        }));
        $(`block-${insertion}`).focus();
      });
      return button;
    });
  $('block-results').replaceChildren(...(choices.length ? choices : ['Nessun blocco trovato.']));
}
$('block-search').addEventListener('input', catalog);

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
  activeBlock = 0;
  inspector = 'block';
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
  if (!draft.title.trim()) {
    announce('Inserisci il titolo della pagina prima di salvare.');
    return false;
  }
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
    list();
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
