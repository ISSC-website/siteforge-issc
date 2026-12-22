export const repo='ISSC-website/siteforge-issc'
export const web='https://github.com/'+repo
const api='https://api.github.com/repos/'+repo
const path='/contents/content/studio.json'
async function request(url,token='',method='GET',data){
 const headers={Accept:'application/vnd.github+json'}
 if(token)headers.Authorization='Bearer '+token
 const res=await fetch(url,{headers,method,cache:'no-store',redirect:'error',body:JSON.stringify(data)})
 if(!res.ok){
  if([409,422].includes(res.status))throw Error('Conflitto. Scarica una copia locale e ricarica la bozza condivisa.')
  if(res.status===401||res.status===403)throw Error('Accesso non disponibile. Controlla i permessi o il limite richieste GitHub.')
  throw Error('GitHub non disponibile ('+res.status+'). Riprova.')
 }
 return res.json()
}
export async function inspect(){
 const head=(await request(api+'/git/ref/heads/bozza')).object.sha
 const [file,checks,pulls]=await Promise.all([
  request(api+path+'?ref='+head),
  request(api+'/commits/'+head+'/check-runs'),
  request(api+'/pulls?state=open&base=main&head=ISSC-website:bozza')
 ])
 const check=checks.check_runs.find(c=>c.app?.slug==='cloudflare-workers-and-pages'&&c.name==='Cloudflare Pages: issc'&&c.head_sha===head)
 const status=check?.conclusion==='success'?'Pronta':check?.conclusion?'Non riuscita':'In preparazione'
 const preview=status==='Pronta'?check.output.summary?.match(/https:\/\/[a-f0-9]+\.issc\.pages\.dev(?=['"/])/)?.[0]:null
 const pr=pulls.find(p=>p.head.sha===head&&p.head.repo?.full_name===repo)
 return {head,sha:file.sha,preview,status,number:pr?.number}
}
export async function loadDraft(head){
 const res=await fetch(api+path+'?ref='+head,{headers:{Accept:'application/vnd.github.raw+json'},cache:'no-store'})
 if(!res.ok)throw Error('Impossibile leggere la bozza.')
 return res.json()
}
export async function send(site,sha,token){
 if(!sha||!token)throw Error('Apri prima la bozza condivisa e inserisci il token.')
 const user=await request('https://api.github.com/user',token)
 if(user.login.toLowerCase()!=='ict-issc')throw Error('Usa Ict-ISSC per inviare modifiche. Il Responsabile approva su GitHub.')
 const bytes=new TextEncoder().encode(JSON.stringify(site,null,2)+'\n')
 if(bytes.length>20000000)throw Error('Progetto oltre 20 MB: riduci le foto.')
 let binary=''
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 const result=await request(api+path,token,'PUT',{branch:'bozza',sha,content:btoa(binary),message:'Redazione: aggiorna contenuti ISSC'})
 let number
 try{
  const [pr]=await request(api+'/pulls?state=open&base=main&head=ISSC-website:bozza',token)
  number=pr?.number||(await request(api+'/pulls',token,'POST',{head:'bozza',base:'main',title:'Revisione contenuti ISSC',body:'Verificare il deployment Cloudflare del commit prima di approvare.'})).number
 }catch{ /* The commit succeeded even if the request needs manual opening. */ }
 return {sha:result.content.sha,number}
}
