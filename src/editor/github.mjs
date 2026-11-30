const api = 'https://api.github.com';
const encode = text => {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
};
const decode = data => new TextDecoder().decode(Uint8Array.from(atob(data), char => char.charCodeAt(0)));

export function github(repo, token) {
  if (!/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/i.test(repo)) throw new Error('Inserisci il repository nel formato organizzazione/nome.');
  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(api + path, {
        ...options,
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }
      });
    } catch {
      throw new Error('GitHub non raggiungibile. Controlla la connessione e riprova.');
    }
    if (response.ok) return response.json();
    if (response.status === 401) throw new Error('Token scaduto o non valido. Accedi di nuovo.');
    if (response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after')) {
      throw new Error('Troppe richieste a GitHub. Aspetta prima di riprovare.');
    }
    if (response.status === 409 || response.status === 422) {
      throw new Error('GitHub non ha accettato il salvataggio. Verifica se la pagina è stata modificata da un altro redattore.');
    }
    if (response.status === 403 || response.status === 404) {
      throw new Error('Verifica repository, branch bozza e permessi del token.');
    }
    throw new Error('GitHub non ha completato la richiesta. Riprova più tardi.');
  }
  const contents = `/repos/${repo}/contents`;
  async function read(path) {
    const file = await request(`${contents}/${path}?ref=bozza`);
    return { path, sha: file.sha, data: JSON.parse(decode(file.content)) };
  }
  return {
    user: () => request('/user'),
    async pages() {
      const files = await request(`${contents}/content/pages?ref=bozza`);
      return Promise.all(files.filter(file => file.type === 'file' && /^[a-z0-9_-]+\.json$/i.test(file.name))
        .map(file => read(`content/pages/${file.name}`)));
    },
    async save(file, data, actor) {
      const result = await request(`${contents}/${file.path}`, {
        method: 'PUT',
        body: JSON.stringify({
          branch: 'bozza', sha: file.sha,
          message: `${actor}: aggiornata pagina ${data.id}`,
          content: encode(JSON.stringify(data, null, 2) + '\n')
        })
      });
      return result.content.sha;
    }
  };
}
