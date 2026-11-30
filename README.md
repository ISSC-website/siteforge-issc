# SiteForge ISSC

Editor web per la Redazione dell'International Student Science Conference. I file HTML e CSS alla radice sono la demo grafica precedente.

## Primo generatore locale

### Prima della consegna

- Collaudare e integrare il branch di sviluppo dell'editor in `main` tramite PR approvata dal Responsabile. Verificare il deploy su `issc-redazione.pages.dev`.
- Disattivare la preview di sviluppo nel progetto Cloudflare dell'editor. Nel progetto pubblico mantenere `main` in produzione e solo `bozza` in anteprima.
- Verificare accesso Redazione, salvataggio, revisione, pubblicazione, cronologia e ripristino con i due account reali. Ripulire i contenuti di prova prima della pubblicazione.

- `npm run build` genera le pagine in inglese da `content/pages/` e applica menu e tema da `content/`.
- `npm run build -- --preview` genera la stessa struttura con banner, meta robots e header Cloudflare di anteprima. In Cloudflare la modalita' deriva dal branch.
- Il primo modulo e' `src/blocks/hero.mjs`. Per aggiungere un blocco, definire schema, campi editor e renderer in un modulo e registrarlo in `src/render/site.mjs`.
- `npm run build:editor` genera l'app in `dist-editor`. Da quella cartella, servirla via HTTP (ad esempio `python -m http.server 4180 --bind 127.0.0.1`) e aprire `http://127.0.0.1:4180`. **Prova la demo** funziona senza account. Provare a modificare una copertina, cambiare larghezza, annullare/ripetere e salvare; ricaricando, la demo conserva i dati locali.
- Per il primo collaudo remoto usare i due account GitHub configurati qui sotto. Accedere con repository e token, modificare la copertina e verificare il commit su `bozza`. Per collaudare il conflitto, aprire la stessa pagina in due sessioni e salvare una volta in ciascuna. La seconda scrittura deve essere rifiutata. Il controllo dei permessi di pubblicazione resta in carico a GitHub.

## 1. GitHub

1. Il Responsabile crea un'organizzazione GitHub Free intestata al team e un repository **pubblico**, ad esempio `siteforge-issc`. Nella schermata **New repository**, scegliere l'organizzazione come **Owner**. Collegare il repository locale e inviare il primo commit su `main`, quindi creare `bozza` dallo stesso commit. Creare entrambi i branch prima di attivare le protezioni.
2. Configurare due accessi operativi. **Redazione** (`ict.issc@liceofoscarini.it`) modifica i contenuti su `bozza` e apre le richieste di pubblicazione. **Responsabile** (`ictcoordinator.issc@liceofoscarini.it`) approva e pubblica, e gestisce la configurazione. In **Settings → Collaborators and teams**, assegnare **Write** all'accesso Redazione. Accettare l'invito prima di creare il token. Le email identificano i due recapiti istituzionali; eventuali credenziali personali GitHub restano personali.
3. In **Settings → Branches**, aggiungere una regola esatta per `main`. Attivare **Require a pull request before merging**, **Require approvals: 1**, **Dismiss stale pull request approvals when new commits are pushed** e **Do not allow bypassing the above settings**. In **Restrict who can push to matching branches**, indicare il Responsabile o un team con lui come unico membro. Lasciare disabilitati force push ed eliminazione. Una sola approvazione, da sola, non riserva il merge.
4. Lasciare `bozza` scrivibile alla Redazione. Nelle impostazioni generali della repository, lasciare disattivata l'eliminazione automatica dei branch dopo il merge. Usare il merge commit per conservare l'ascendenza tra `main` e `bozza`. Aprire le PR di pubblicazione e ripristino con un account Redazione distinto da quello che approva.

Schermata da verificare: la regola mostra il pattern `main`, una revisione richiesta e la lista di aggiornamento con il solo Responsabile. Verificare con due account reali che un redattore possa aprire la PR, che non possa aggiornare `main` direttamente né unire la PR anche dopo l'approvazione, e che il Responsabile possa approvare e unire.

[Protezione dei branch GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

## 2. Token personale

1. Dal profilo GitHub aprire **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Nella schermata di creazione dare un nome riconoscibile, scegliere una scadenza breve, impostare l'organizzazione come **Resource owner** e usare **Only select repositories** per selezionare il solo repo ISSC.
3. In **Repository permissions**, selezionare **Contents: Read and write**, **Pull requests: Read and write**, **Deployments: Read-only** e **Checks: Read-only**. **Metadata: Read-only** e' automatico. Se l'organizzazione richiede approvazione, il Responsabile la concede dalla configurazione dell'organizzazione.
4. Copiare il token e inserirlo esclusivamente nella schermata di accesso dell'editor, quando disponibile. Non inviarlo in chat e non salvarlo nel repo o nelle variabili delle build. All'uscita premere **Esci**. In caso di perdita o fine incarico, revocarlo in GitHub.

[Creazione di un token fine-grained](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)

## 3. Cloudflare Pages Free

Creare un account Cloudflare intestato al team e confermare l'indirizzo email. Nel pannello **Workers & Pages**, creare due progetti **Pages** con **Connect to Git** e autorizzare l'integrazione GitHub per il solo repository ISSC. Scegliere nomi neutri e disponibili, ad esempio `issc-venezia` e `issc-redazione`. Mantenere il piano Free e gli indirizzi `pages.dev`.

| Impostazione | Sito pubblico | Editor |
|---|---|---|
| Production branch | `main` | `main` |
| Preview branches | Personalizzato, solo `bozza` | Nessuno |
| Framework preset | None | None |
| Root directory | Radice repo | Radice repo |
| Build command | `npm run build` | `npm run build:editor` |
| Build output directory | `dist` | `dist-editor` |

Attivare le build automatiche quando il relativo comando e' presente nel repo. Per l'editor, configurare **Build watch paths** affinche' i commit di soli contenuti non avviino una build. Mantenere inclusi codice editor, moduli condivisi e configurazione delle dipendenze. Nel sito pubblico, lasciare inclusi contenuti e media. Il sito serve i percorsi dalla radice e non incorpora l'indirizzo dell'editor.

Limiti Free verificati il 30 novembre 2026: 500 build al mese, una build simultanea per account, 20.000 file per sito, 25 MiB per singolo asset. Raccogliere piu' modifiche in un commit per contenere le build. In futuro usare **Custom domains → Set up a custom domain** sul solo progetto pubblico e aggiornare l'origine pubblica di build per sitemap e canonical, senza cambiare il codice.

[Integrazione Git](https://developers.cloudflare.com/pages/configuration/git-integration/) · [Limiti Pages](https://developers.cloudflare.com/pages/platform/limits/) · [Domini personalizzati](https://developers.cloudflare.com/pages/configuration/custom-domains/)

## 4. Collaudo prima di affidare l'editor alla Redazione

1. Dopo la fase a, inviare un commit su `bozza`, aprire una PR verso `main` e verificare il deployment sul suo SHA. Aprire il link immutabile fornito dal deployment e verificare banner **ANTEPRIMA**, meta robots `noindex` e header HTTP `X-Robots-Tag: noindex`. L'alias `bozza.<progetto>.pages.dev` segue l'ultima build riuscita e puo' quindi essere indietro.
2. Per ogni SHA di prova, confrontare la schermata Cloudflare con GitHub. Ispezionare `GET /repos/{owner}/{repo}/deployments?sha={sha}`, gli stati del deployment e `GET /repos/{owner}/{repo}/commits/{sha}/check-runs`. Identificare il progetto pubblico, registrare quali campi espongono link e stato e verificare anche `commits/{sha}/status` se l'integrazione usa commit status. Usare solo stati verificabili per il progetto e il commit corretti; se il segnale manca o e' ambiguo, segnalarlo e bloccare il merge dall'editor. Richiedere su `main` il check del progetto pubblico se l'integrazione espone un nome stabile e verificato.
3. Approvare e unire con il Responsabile. Verificare lo stato sullo SHA risultante su `main`, il dominio di produzione e l'assenza dei marcatori preview. Usare una build fallita di prova su `bozza` per verificare che il sistema distingua errore, build in corso e preview riuscita.
4. Dopo la fase b, verificare che l'editor risponda sul proprio dominio e che il suo bundle e il suo URL siano assenti dall'output pubblico. Provare accesso, uscita e revoca token con un account Redazione.

I file e la cronologia della repository sono pubblici anche per `bozza`. `noindex` riduce l'indicizzazione della preview ma non limita gli accessi. Usare materiali gia' autorizzati per la pubblicazione.
