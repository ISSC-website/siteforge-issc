import {zipSync,strToU8} from 'fflate'
import {web,inspect,loadDraft,send} from './github.mjs'
import {initial,archiveMenus,layouts,fonts,palettes,sample,photos,alts} from './model.mjs'
import {render,validate,esc,sizes,colors,slug} from './render.mjs'
const {icons,assets}=window.pack
const $=id=>document.getElementById(id)
const icon=n=>icons[n]||icons.square
const btn=(action,name,i='',cls='',visible=false)=>`<button data-do="${esc(action)}" title="${esc(name)}" aria-label="${esc(name)}" class="${cls}">${i?icon(i):''}${!i||visible?'<span>'+esc(name)+'</span>':''}</button>`
const cmd=(a,n,i,c='')=>btn(a,n,i,c,true)
const opt=(k,v)=>k===v?'on':''
const field=(key,label,value,kind='text')=>`<label>${label}${kind==='area'?'<textarea data-key="'+key+'">'+esc(value)+'</textarea>':Array.isArray(kind)?'<select data-key="'+key+'">'+kind.map(x=>'<option '+((x===value||(['b.tone','b.space','b.animation'].includes(key)&&tokens[x]===value))?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select>':'<input data-key="'+key+'" value="'+esc(value)+'" type="'+kind+'">'}</label>`
const ui=['Pagine','Sezioni','Menu','Stile']
let menuIndex=0
const groups=()=>site.dropdowns||[]
function menuEditor(){
 const all=groups()
 menuIndex=Math.min(menuIndex,Math.max(0,all.length-1))
 const g=all[menuIndex]
 const top='<div class="end"><h2>Menu a tendina</h2>'+btn('newMenu','Nuovo menu','plus','outline')+'</div>'+
  field('s.menu','Barra del sito',site.menu,['Classico','Fisso','Compatto'])
 if(!g)return top+cmd('newMenu','Nuovo menu','plus','primary full')
 const positions=['Solo nelle sezioni','Primo','Secondo','Terzo','Quarto','Altri link']
 return top+all.map((group,i)=>cmd('editMenu:'+i,group.label,'list','item '+opt(menuIndex,i))).join('')+
  '<hr>'+field('g.label','Nome del pulsante',g.label)+
  '<label>Posizione nella barra<select data-key="g.position">'+positions.map((name,i)=>'<option value="'+i+'" '+(i===g.position?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'+
  field('g.style','Aspetto',g.style,['Elenco','Descrizioni','Griglia'])+
  '<div class="end"><h3>Collegamenti</h3>'+btn('addLink','Aggiungi voce','plus','outline')+'</div>'+
  g.rows.map((r,i)=>{
   const external=!site.pages.some(p=>p.id===r.url)
   return '<details data-row="'+i+'"><summary>'+esc(r.label||'Nuova voce')+'</summary>'+
    '<label>Destinazione<select data-key="m.'+i+'.target">'+site.pages.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===r.url?'selected':'')+'>'+esc(p.title)+'</option>').join('')+
    '<option value="" '+(external?'selected':'')+'>Link esterno</option></select></label>'+
    (external?field('m.'+i+'.url','Indirizzo HTTPS o mailto:',r.url):'')+
    field('m.'+i+'.label','Etichetta',r.label)+(g.style==='Descrizioni'?field('m.'+i+'.note','Descrizione',r.note):'')+
    '<div class="row">'+(i?btn('linkUp:'+i,'Sposta su','arrow-up'):'')+(i<g.rows.length-1?btn('linkDown:'+i,'Sposta giù','arrow-down'):'')+(g.rows.length>1?btn('removeLink:'+i,'Rimuovi voce','trash-2','danger'):'')+'</div></details>'
  }).join('')+cmd('addLink','Aggiungi voce','plus','outline full')+cmd('deleteMenu','Elimina menu','trash-2','danger full')
}
let site=window.pack.site,id='home',index=0,mode='Pagine',focus='',preview=false,device=0,db,timer,changed=false,group=null,serial=0
let base=null
let past=[],future=[]
const page=()=>site.pages.find(p=>p.id===id)
const block=()=>page().blocks[index]
const frame=$('canvas')
const mobile=()=>matchMedia('(max-width:800px)').matches
function note(text){$('notice').textContent=text;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',4200)}
function record(key){
 if(!key||group!==key){past.push({site:structuredClone(site),id,index});if(past.length>40)past.shift()}
 group=key;future=[]
}
function history(from,to){
 if(!from.length)return
 to.push({site,id,index});({site,id,index}=from.pop());mode='Pagine';focus='';draw();save()
}
function save(){
 changed=true
 const rev=++serial
 $('status').textContent='Salvataggio…'
 topControls()
 try{
  const tx=db.transaction('projects','readwrite')
  tx.objectStore('projects').put({project:site,base},'draft')
  tx.oncomplete=()=>{if(serial===rev){changed=false;$('status').innerHTML=icon('check')+' Salvato in locale'}}
  tx.onabort=failed
 }catch{failed()}
 function failed(){$('status').textContent='Non salvato';note('Salva una copia dal menu Progetto.')}
}
window.onbeforeunload=e=>{if(changed){e.preventDefault();e.returnValue=''}}
function resize(){
 const box=$('frame')
 if(!box)return
 box.style.maxWidth=device?device+'px':'none'
 const width=device||box.clientWidth
 const scale=Math.min(1,box.clientWidth/width)
 Object.assign(frame.style,{width:width+'px',height:box.clientHeight/scale+'px',transform:'scale('+scale+')'})
}
new ResizeObserver(resize).observe($('frame'))
function topControls(){
 $('undo').disabled=!past.length;$('redo').disabled=!future.length
 $('devices').innerHTML=[['monitor','Desktop',0],['tablet','Tablet',768],['smartphone','Telefono',390]].map(([i,n,v])=>btn('device:'+v,n,i,opt(device,v))).join('')
 $('preview').innerHTML=icon(preview?'pencil':'eye')+'<span>'+(preview?'Modifica':'Anteprima')+'</span>'
 $('crumb').innerHTML='<div class="row">'+icon('globe')+' ISSC Italia / <b>'+esc(page().title)+'</b></div>'+cmd('add','Sezione','plus','outline')
}
function canvas(scroll=false){
 const y=frame.contentWindow.scrollY
 frame.onload=()=>{
  const doc=frame.contentDocument
  if(!doc.querySelector('main'))return
  if(!preview){
   const style=doc.createElement('style')
   style.textContent='section:hover,section.current{outline:2px solid #42a982;outline-offset:-2px;cursor:pointer}[contenteditable]{cursor:text}[contenteditable]:hover,[contenteditable]:focus{outline:1px dashed #52b892;outline-offset:3px}'
   doc.head.append(style)
   doc.addEventListener('input',e=>{
    const target=e.target.closest('[data-text]')
    if(!target)return
    const key=target.dataset.text
    index=+target.closest('section').dataset.index
    record(id+index+key)
    const value=target.innerText
    if(key.includes('-')){const [r,c]=key.split('-');block().items[r][c]=value}else block()[key]=value
    save()
   })
  }
  doc.addEventListener('click',e=>{
   const a=e.target.closest('a')
   const section=e.target.closest('section')
   if(a){
    const target=a.getAttribute('href')
    const p=site.pages.find(p=>(p.id==='home'?'index':p.id)+'.html'===target)
    if(p&&(preview||!section||a.closest('.fly'))){e.preventDefault();go(p.id);return}
    if(!preview)e.preventDefault()
    else a.target='_blank'
   }
   if(preview||!section||e.target.closest('button,summary,video'))return
   index=+section.dataset.index
   focus=e.target.closest('[data-text]')?.dataset.text||''
   mode=focus?'Testo':'Blocco'
   if(!mobile()||!focus)document.body.classList.add('show')
   panel()
  })
  mark()
  if(scroll)doc.querySelectorAll('section')[index]?.scrollIntoView({block:'center'})
  else frame.contentWindow.scrollTo(0,y)
 }
 frame.srcdoc=render(site,page(),assets,!preview)
}
function mark(){
 frame.contentDocument?.querySelectorAll('section').forEach((el,i)=>el.classList.toggle('current',!preview&&['Blocco','Testo'].includes(mode)&&i===index))
}
function go(next){id=next;index=0;mode='Pagine';document.body.classList.remove('show');draw(true)}
function draw(scroll=false){panel();canvas(scroll)}
function title(name,back){return '<div class="end"><h2>'+esc(name)+'</h2>'+btn(back,'Indietro','x')+'</div>'}
function panel(){
 group=null
 topControls();mark()
 $('tabs').innerHTML=ui.map((n,i)=>cmd(n,n,['files','blocks','list','palette'][i],opt(mode,n))).join('')
 const p=page(),b=block()
 let html=''
 if(mode==='Pagine'){
  html='<div class="end"><h2>Pagine <small>'+site.pages.length+'</small></h2>'+btn('new','Nuova pagina','plus','outline')+'</div><div class="pageList">'+site.pages.map((item,i)=>`<div class="end" draggable="${!!i}" data-pos="${i}">${cmd('go:'+item.id,item.title,item.hidden?'eye-off':i?'file':'house','item '+opt(id,item.id))}${btn('settings:'+item.id,'Impostazioni '+item.title,'ellipsis')}</div>`).join('')+'</div>'
 }else if(mode==='Sezioni'){
  html='<div class="end"><h2>Sezioni</h2>'+btn('add','Aggiungi','plus','outline')+'</div>'+p.blocks.map((s,i)=>'<div draggable="true" data-pos="'+i+'">'+cmd('block:'+i,layouts[s.kind],'grip-vertical','item '+opt(i,index))+'</div>').join('')
 }else if(mode==='Menu'){
  html=menuEditor()
 }else if(mode==='Stile'){
  html='<h2>Stile del sito</h2><h3>Palette</h3>'+Object.entries(palettes).map(([name,cols])=>'<button class="swatch '+opt(name,site.palette)+'" data-do="palette:'+name+'"><span>'+name+'</span>'+cols.map(c=>'<i style="background:'+c+'"></i>').join('')+'</button>').join('')+field('s.heading','Titoli',site.heading,Object.keys(fonts))+field('s.body','Testi',site.body,Object.keys(fonts))+field('s.motion','Movimento',site.motion,['Nessuno','Calmo','Dinamico'])+field('s.menu','Navigazione',site.menu,['Classico','Fisso','Compatto'])+field('s.brand','Nome del sito',site.brand)+field('s.footer','Piè di pagina',site.footer,'area')
 }else if(mode==='Pagina'){
  html=title('Pagina','Pagine')+field('p.title','Nome',p.title)+field('p.description','Descrizione per la ricerca',p.description,'area')+'<p class="muted">/'+esc(id==='home'?'':id)+'</p><hr>'+cmd('duplicatePage','Duplica pagina','copy','full')+(id==='home'?'':cmd('hide',p.hidden?'Mostra nel menu':'Nascondi dal menu','eye','full')+cmd('deletePage','Elimina pagina','trash-2','danger full'))
 }else if(mode==='add'){
  const ic='panel-top columns-2 columns-2 rainbow image image images heading panel-left align-center type quote mouse-pointer-click binary layout-grid list route calendar-days circle-help files users handshake chart-column video panel-right'.split(' ')
  html=title('Aggiungi sezione','Sezioni')+'<small>Dopo: '+layouts[b.kind]+'</small>'+site.saved.map((s,i)=>cmd('reuse:'+i,s.title||layouts[s.kind],'bookmark','item')).join('')+'<div class="tile">'+Object.entries(layouts).map(([k,n],i)=>cmd('insert:'+k,n,ic[i],'outline')).join('')+'</div>'
 }else if(mode==='Testo'){
  const s=b.styles[focus]||{}
  html=title('Testo','Blocco')+'<h3>Formattazione</h3><div class="row">'+['bold','italic','line'].map((k,i)=>btn('format:'+k,['Grassetto','Corsivo','Sottolineato'][i],['bold','italic','underline'][i],s[k]?'on':'outline')).join('')+'</div>'+field('t.font','Carattere',s.font,['Predefinito',...Object.keys(fonts)])+field('t.size','Dimensione',s.size||'Normale',Object.keys(sizes))+field('t.color','Colore',s.color,Object.keys(colors))+'<div class="row">'+['left','center','right'].map((k,i)=>btn('align:'+k,['Sinistra','Centro','Destra'][i],'align-'+k,opt(s.align,k))).join('')+'</div><hr>'+cmd('resetText','Ripristina stile','rotate-ccw','full')+cmd('Blocco','Modifica sezione','settings-2','full')
 }else if(mode==='Blocco'){
  const image=['split','reverse','arch','wide','hero','image','gallery'].includes(b.kind)
  html=title(layouts[b.kind],'Sezioni')+'<div class="row">'+btn('up','Sposta su','arrow-up')+btn('down','Sposta giù','arrow-down')+btn('duplicate','Duplica','copy')+btn('bookmark','Salva nei preferiti','bookmark')+btn('delete','Elimina','trash-2','danger')+'</div>'
  if(!b.items)html+=field('b.kind','Composizione',layouts[b.kind],Object.entries(layouts).filter(([k])=>!sample(k).items&&k!=='video'||k===b.kind).map(([,v])=>v))
  if(image){
   for(const [key,alt] of b.kind==='gallery'?[['photo','alt'],['second','alt2']]:[['photo','alt']]){
    html+='<div class="row">'+photos.map((name,i)=>'<button class="thumb '+(b[key]===name?'activeImage':'')+'" style="background:center/cover url('+assets[name]+')" data-do="'+key+':'+i+'" aria-label="'+alts[i]+'"></button>').join('')+'</div>'+cmd('upload:'+key,'Carica foto','upload','outline full')+field('b.'+alt,'Descrizione foto',b[alt])
   }
   html+=field('b.fit','Adattamento',b.fit==='contain'?'Intera':'Riempi',['Riempi','Intera'])+[['x','Orizzontale'],['y','Verticale'],['zoom','Zoom']].map(([key,n])=>'<label>'+n+'<input type="range" min="'+(key==='zoom'?100:0)+'" max="'+(key==='zoom'?200:100)+'" data-key="b.'+key+'" value="'+(key==='zoom'?(b.zoom||1)*100:b[key]??50)+'"></label>').join('')
  }
  if(b.kind==='video')html+=field('b.video','Video MP4 o WebM (https)',b.video)
  if(b.items)html+=b.items.map((row,i)=>'<details><summary>'+esc(row[0])+'</summary>'+row.map((v,j)=>field('r.'+i+'.'+j,( {agenda:['Giorno','Sessione','Tipo'],timeline:['Data','Titolo','Testo'],chart:['Nome','Percentuale']}[b.kind]||['Titolo','Testo','Link'])[j],v)).join('')+btn('removeRow:'+i,'Elimina voce','trash-2')+'</details>').join('')+cmd('row','Aggiungi voce','plus','full')
  html+=field('b.tone','Sfondo',b.tone||'Auto',['Auto','Carta','Salvia','Scuro'])+field('b.space','Spaziatura',b.space||'Normale',['Normale','Compatta','Ampia'])+field('b.animation','Ingresso',b.animation||'Salita',['Salita','Dissolvenza','Sequenza','Nessuno'])
  if(b.kind!=='image'){
   html+='<label>Pulsante<select data-key="b.dropdown"><option value="">Collegamento singolo</option>'+groups().map(g=>'<option value="'+esc(g.id)+'" '+(b.dropdown===g.id?'selected':'')+'>Menu: '+esc(g.label)+'</option>').join('')+'</select></label>'+cmd('Menu','Gestisci menu','list','outline full')
   html+='<details><summary>Testi e pulsante</summary>'+['label','title','text','action','url'].slice(0,b.dropdown?3:5).map((k,i)=>field('b.'+k,['Etichetta','Titolo','Testo','Pulsante','Pagina o link HTTPS'][i],b[k],k==='text'?'area':'text')).join('')+'</details>'
  }
 }else{
  html=title('Progetto locale','Pagine')+'<p class="muted">Le modifiche restano in questo browser. Scarica una copia per passare il progetto a un’altra persona.</p><hr>'+cmd('backup','Scarica progetto','download','full')+cmd('import','Apri progetto','folder-open','full')+cmd('export','Esporta sito ZIP','package','primary full')+'<hr>'+cmd('reset','Riparti dall’originale','rotate-ccw','danger full')
 }
 $('panel').innerHTML=html
}
const tokens={Carta:'paper',Salvia:'sage',Scuro:'ink',Compatta:'tight',Ampia:'airy',Dissolvenza:'fade',Sequenza:'sequence',Nessuno:'off',Salita:'rise',Normale:'',Auto:''}
$('panel').oninput=e=>{
 const el=e.target
 if(!el.dataset.key)return
 const [type,key,j]=el.dataset.key.split('.')
 record(el.dataset.key)
 const b=block()
 let value=el.value
 if(type==='g'||type==='m'){
  const g=groups()[menuIndex]
  if(type==='g')g[key]=key==='position'?Number(value):value
  else if(j==='target'){
   const row=g.rows[key]
   row.url=value
   row.label=site.pages.find(p=>p.id===value)?.title||'Link'
  }else{
   g.rows[key][j]=value
   if(j==='label')el.closest('details').querySelector('summary').textContent=value
  }
  if(key==='label')$('panel').querySelector('.item.on span').textContent=value
  if(key==='style'||j==='target'){
   panel()
   if(type==='m')$('panel').querySelector('[data-row="'+key+'"]').open=true
  }
  canvas();save();return
 }
 if(key==='kind')value=Object.keys(layouts).find(k=>layouts[k]===value)
 if(key==='fit')value=value==='Intera'?'contain':'cover'
 if(key==='zoom')value=+value/100
 if(type==='b'&&['space','tone','animation'].includes(key))value=tokens[value]
 if(type==='t')(b.styles[focus]??={})[key]=value
 else if(type==='r')b.items[key][j]=value
 else ({s:site,b,p:page()})[type][key]=value
 canvas();save()
 if(key==='kind'||key==='dropdown')panel()
}
function download(name,data){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function exportSite(){
 validate(site)
 const files={}
 const refs={css:assets.css}
 for(const [key,url] of Object.entries(assets)){
  if(key==='css')continue
  const path='assets/'+key+(key==='credits'?'.txt':photos.includes(key)?'.jpg':'.woff2')
  refs[key]=path
  files[path]=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0))
 }
 for(const p of site.pages)files[(p.id==='home'?'index':p.id)+'.html']=strToU8(render(site,p,refs))
 download('ISSC-Venezia.zip',zipSync(files,{level:1}))
 note(site.pages.length+' pagine esportate. Nessuna pubblicazione online.')
}
function modal(label,body,ok,run){
 const dialog=$('dialog')
 dialog.innerHTML='<form><h2>'+esc(label)+'</h2>'+body+'<p class="end"><button type="button" id="cancel">Annulla</button><button class="primary">'+ok+'</button></p></form>'
 $('cancel').onclick=()=>dialog.close()
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(run()!==false)dialog.close()}
 dialog.showModal()
}
function newPage(copy){
 modal('Nuova pagina','<label>Nome<input id="name" required></label><label>Indirizzo<input id="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*"></label><label>Parti da<select id="template"><option value="">Pagina vuota</option>'+site.pages.map(p=>'<option value="'+p.id+'" '+(copy&&p.id===id?'selected':'')+'>'+esc(p.title)+'</option>').join('')+'</select></label><small id="error"></small>','Crea pagina',()=>{
  const next=$('slug').value
  if(!slug.test(next)||!$('name').value.trim()||['index','assets',...site.pages.map(p=>p.id)].includes(next)){$('error').textContent='Inserisci un nome e un indirizzo univoco.';return false}
  record()
  site.pages.push({id:next,title:$('name').value.trim(),blocks:structuredClone(site.pages.find(p=>p.id===$('template').value)?.blocks||[sample('intro')])})
  go(next);save()
 })
 $('name').oninput=()=>$('slug').value=$('name').value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
}
function file(accept,run){
 const input=document.createElement('input');input.type='file';input.accept=accept
 input.onchange=async()=>{try{if(input.files[0])await run(input.files[0])}catch(e){note('Controlla il file. '+e.message)}}
 input.click()
}
async function upload(file,key){
 const img=await createImageBitmap(file)
 const c=document.createElement('canvas'),scale=Math.min(1,2100/Math.max(img.width,img.height))
 c.width=img.width*scale;c.height=img.height*scale
 c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
 record();block()[key]=c.toDataURL('image/webp',.86);block()[key==='photo'?'alt':'alt2']=''
 draw();save();note('Inserisci la descrizione della foto.')
}
function reorder(from,to){
 const pages=mode==='Pagine'
 const list=pages?site.pages:page().blocks
 if(from===to||to<(pages?1:0)||to>=list.length||from<(pages?1:0))return
 record();list.splice(to,0,list.splice(from,1)[0])
 if(!pages)index=to
 draw(!pages);save()
}
let dragging
$('panel').ondragstart=e=>{dragging=e.target.closest('[data-pos]')?.dataset.pos}
$('panel').ondragover=e=>e.preventDefault()
$('panel').ondrop=e=>{e.preventDefault();const pos=e.target.closest('[data-pos]');if(pos&&dragging!=null)reorder(+dragging,+pos.dataset.pos);dragging=null}
function handle(action){
 if(action==='shared')return shared()
 const [a,v]=action.split(':')
 const p=page(),b=block()
 if(a==='editMenu'){menuIndex=+v;panel();return}
 if(a==='newMenu'){
  record()
  const all=site.dropdowns??=[]
  menuIndex=all.length
  all.push({id:'group-'+Date.now(),label:'Menu '+(menuIndex+1),style:'Elenco',position:1,rows:[{label:'Home',url:'home'}]})
  draw();save();$('panel').querySelector('[data-key="g.label"]').select();return
 }
 if(a==='deleteMenu'){
  const g=groups()[menuIndex]
  return modal('Elimina menu','<p>I pulsanti che lo usano torneranno al collegamento precedente. Le pagine non saranno eliminate.</p>','Elimina',()=>{
   record()
   for(const s of [...site.pages.flatMap(p=>p.blocks),...site.saved])if(s.dropdown===g.id)delete s.dropdown
   groups().splice(menuIndex,1);draw();save()
  })
 }
 if(['addLink','linkUp','linkDown','removeLink'].includes(a)){
  const rows=groups()[menuIndex].rows
  record()
  let pos=+v
  if(a==='addLink'){
   const next=site.pages.find(p=>p.id!=='home'&&!rows.some(r=>r.url===p.id))||site.pages[0]
   pos=rows.push({url:next.id,label:next.title})-1
  }else if(a==='removeLink')rows.splice(pos,1)
  else{const [r]=rows.splice(pos,1);pos+=a==='linkUp'?-1:1;rows.splice(pos,0,r)}
  draw();save()
  if(a!=='removeLink'){
   const detail=$('panel').querySelector('[data-row="'+pos+'"]')
   detail.open=true;detail.scrollIntoView({block:'nearest'})
  }
  return
 }
 if(a==='side')return document.body.classList.toggle('show')
 if(a==='undo')return history(past,future)
 if(a==='redo')return history(future,past)
 if(a==='go')return go(v)
 if(a==='preview'){preview=!preview;document.body.classList.toggle('preview',preview);draw();return}
 if(a==='device'){device=+v;resize();topControls();return}
 if([...ui,'add','Blocco','Project'].includes(a)){mode=a;document.body.classList.add('show');panel();$('panel').scrollTop=0;return}
 if(a==='settings'){if(v!==id)go(v);mode='Pagina';document.body.classList.add('show');panel();return}
 if(a==='block'){index=+v;mode='Blocco';panel();frame.contentDocument.querySelectorAll('section')[index].scrollIntoView({block:'center'});return}
 if(a==='new'||a==='duplicatePage')return newPage(a==='duplicatePage')
 if(a==='upload')return file('image/jpeg,image/png,image/webp',f=>upload(f,v))
 if(a==='backup')return download('ISSC-progetto.json',JSON.stringify(site))
 if(a==='import')return file('.json',async f=>{
  const data=JSON.parse(await f.text());validate(data)
  data.pages.forEach(p=>render(data,p,assets))
  modal('Apri progetto','<p>Sostituire la bozza locale?</p>','Apri',()=>{record();site=data;go('home');save()})
 })
 if(a==='export'){try{exportSite()}catch(e){note(e.message)}return}
 if(a==='up'||a==='down')return reorder(index,index+(a==='up'?-1:1))
 if(a==='delete'&&p.blocks.length===1)return note('Mantieni almeno una sezione.')
 if(a==='removeRow'&&b.items.length===1)return note('Mantieni almeno una voce.')
 if(['delete','deletePage','reset'].includes(a)){
  if(a==='deletePage'&&groups().some(g=>g.rows.some(r=>r.url===id)))return note('Rimuovi prima il collegamento dal menu a tendina.')
  if(a==='deletePage'&&site.pages.some(q=>q!==p&&q.blocks.some(s=>s.url===id||s.items?.some(row=>row[2]===id))))return note('Prima rimuovi i link a questa pagina.')
  return modal(a==='reset'?'Ripristina progetto':'Elimina '+(a==='delete'?layouts[b.kind]:p.title),'<p>Puoi annullare questa operazione con la freccia in alto.</p>','Conferma',()=>{
   record()
   if(a==='delete'){p.blocks.splice(index,1);index=Math.max(0,index-1);mode='Sezioni';draw(true)}
   else{if(a==='reset')site=initial();else site.pages.splice(site.pages.indexOf(p),1);go('home')}
   save()
  })
 }
 record()
 if(a==='palette')site.palette=v
 if(a==='hide')p.hidden=!p.hidden
 if(a==='format'||a==='align'){
  const style=b.styles[focus]??={}
  if(a==='align')style.align=v
  else style[v]=!style[v]
 }
 if(a==='resetText')delete b.styles[focus]
 if(a==='bookmark'){site.saved.push(structuredClone(b));note('Sezione salvata in + Sezione')}
 if(a==='row')b.items.push(b.items[0].map((x,i)=>i===0?'New item':i===1?(b.kind==='chart'?'50':'Text'):''))
 if(a==='removeRow')b.items.splice(+v,1)
 if(['photo','second'].includes(a)){b[a]=photos[v];b[a==='photo'?'alt':'alt2']=alts[v]}
 const inserted=['insert','duplicate','reuse'].includes(a)
 if(inserted){
  p.blocks.splice(++index,0,a==='insert'?sample(v):structuredClone(a==='reuse'?site.saved[v]:b))
  mode='Blocco';$('panel').scrollTop=0
 }
 draw(inserted);save()
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-do]')?.dataset.do
 if(action)handle(action)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&preview)handle('preview')
 if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!e.target.matches('input,textarea')){e.preventDefault();handle(e.shiftKey?'redo':'undo')}
})
$('logo').innerHTML=icon('layers')+'SiteForge'
$('side').innerHTML=icon('panel-left')
$('undo').innerHTML=icon('undo-2');$('redo').innerHTML=icon('redo-2')
function upgradeMenus(project){
 if(project.dropdowns!==undefined)return
 const preset=archiveMenus()
 project.dropdowns=preset[0].rows.every(r=>project.pages.some(p=>p.id===r.url&&!p.hidden))?preset:[]
}
$('export').innerHTML=icon('download')+'<span>Esporta</span>'
$('project').innerHTML=icon('folder')+' Progetto locale '+icon('chevron-up')
async function start(){
 try{
  db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open('ISSC-Studio-1',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('projects')
   req.onsuccess=()=>resolve(req.result);req.onerror=reject
  })
  const req=db.transaction('projects').objectStore('projects').get('draft')
  const cached=await new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=reject})
  if(cached?.project){site=cached.project;base=cached.base}
  else if(cached)site=cached
 }catch{note('Memoria locale non disponibile. Scarica il progetto.')}
 upgradeMenus(site)
 draw()
}
function shared(){
 const dialog=$('dialog')
 const link=(url,label)=>'<a class="button outline full" target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+label+' ↗</a>'
 dialog.innerHTML='<div class="end"><h2>Redazione ISSC</h2><button id="closeTeam" aria-label="Chiudi">'+icon('x')+'</button></div><div id="team">Lettura da GitHub…</div>'
 const team=$('team')
 $('closeTeam').onclick=()=>dialog.close()
 dialog.onclose=()=>team.replaceChildren()
 dialog.showModal()
 const error=e=>{team.textContent=e.message+' La copia locale è intatta.'}
 inspect().then(state=>{
  if(!team.isConnected||!dialog.open)return
  const current=base===state.sha
  const review=n=>n?link(web+'/pull/'+n,'Richiesta #'+n):link(web+'/compare/main...bozza?expand=1','Apri richiesta di approvazione')
  team.innerHTML='<p>Anteprima: '+state.status+' · '+esc(state.head.slice(0,7))+'</p>'+
   (state.preview?link(state.preview,'Verifica questa versione'):'')+review(state.number)+
   '<hr><p>'+(current?'Stai lavorando sulla bozza corrente.':base?'C’è una versione più recente. Salva una copia prima di caricarla.':'Carica la bozza condivisa prima di modificarla.')+'</p>'+
   '<button class="outline full" id="loadTeam">Carica bozza condivisa</button>'+
   '<button class="full" id="copyTeam">Scarica copia locale</button>'+
   (current?'<hr><p>Solo Ict-ISSC. Il contenuto di bozza è pubblico. Invia solo materiali autorizzati.</p><details><summary>Invia direttamente da Studio</summary><label>Token GitHub della redazione<input type="password" id="pat" autocomplete="off"></label><button class="primary full" id="sendTeam">Invia in revisione</button></details><details><summary>Usa GitHub senza token</summary><p>Scarica studio.json. Su GitHub caricalo con lo stesso nome e conferma su bozza, poi apri la richiesta.</p><button id="jsonTeam" class="full">Scarica studio.json</button>'+link(web+'/upload/bozza/content','Carica su bozza')+'</details>':'')+
   '<button class="full" id="refreshTeam">Aggiorna stato</button>'
  $('refreshTeam').onclick=shared
  $('copyTeam').onclick=()=>handle('backup')
  $('loadTeam').onclick=()=>{
   modal('Carica bozza','<p>La bozza GitHub sostituirà le modifiche locali. Hai già scaricato una copia?</p>','Carica',()=>{
    team.innerHTML='Caricamento…'
    dialog.replaceChildren(team)
    loadDraft(state.head).then(project=>{
     validate(project)
     if(!dialog.open||!team.isConnected)return
     past=[];future=[];base=state.sha;site=project;go('home');save();dialog.close();note('Bozza GitHub caricata')
    }).catch(e=>{dialog.close();note(e.message)})
    return false
   })
  }
  if(!current)return
  $('jsonTeam').onclick=()=>{
   try{validate(site);download('studio.json',JSON.stringify(site,null,2)+'\n')}catch(e){note(e.message)}
  }
  $('sendTeam').onclick=async()=>{
   try{
    validate(site)
    const token=$('pat').value.trim()
    $('pat').value=''
    team.textContent='Invio su bozza…'
    $('closeTeam').disabled=true
    dialog.oncancel=e=>e.preventDefault()
    const result=await send(site,base,token)
    base=result.sha;save()
    team.innerHTML='<p>Bozza salvata su GitHub. '+(result.number?'Richiesta aggiornata.':'Apri ora la richiesta su GitHub.')+'</p>'+review(result.number)
   }catch(e){error(e)}
   finally{dialog.oncancel=null;$('closeTeam').disabled=false}
  }
 }).catch(error)
}
$('project').parentElement.insertAdjacentHTML('afterbegin',cmd('shared','Redazione GitHub','globe','primary full'))
start()
