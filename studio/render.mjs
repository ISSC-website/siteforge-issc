import {palettes,fonts,layouts,photos} from './model.mjs'
export const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const sizes={Piccolo:0.8,Normale:1,Grande:1.2,Maxi:1.45}
export const colors={Naturale:'inherit',Verde:'var(--ink)',Bianco:'#fff',Lime:'var(--leaf)',Blu:'#123d60',Ruggine:'#913c24'}
const val=(map,key,fallback)=>Object.hasOwn(map,key)?map[key]:fallback
export const slug=/^[a-z0-9]+(-[a-z0-9]+)*$/
export const validLink=(site,url)=>site.pages.some(p=>p.id===url)||/^(https:\/\/[^\s]+|mailto:[^\s@]+@[^\s@]+)$/.test(url)
export function validate(site){
 const groups=site.dropdowns||[]
 if(new Set(groups.map(g=>g.id)).size!==groups.length)throw Error('Menu duplicato')
 for(const g of groups){
  if(!slug.test(g.id)||!g.label.trim()||!g.rows.length||g.rows.some(r=>!r.label.trim()||!validLink(site,r.url)))throw Error('Controlla nome e collegamenti del menu '+g.label)
 }
 if(site.version!==1||site.pages[0].id!=='home'||new Set(site.pages.map(p=>p.id)).size!==site.pages.length)throw Error('Progetto non valido')
 for(const p of site.pages){
  if(['assets','index'].includes(p.id)||!slug.test(p.id)||!p.title.trim()||!p.blocks.length)throw Error('Controlla la pagina '+p.id)
  for(const b of p.blocks){
   if(b.kind==='chart'&&b.items.some(r=>!(Number(r[1])>=0&&Number(r[1])<=100)))throw Error(p.title+': inserisci percentuali da 0 a 100')
   if(!Object.hasOwn(layouts,b.kind))throw Error('Sezione sconosciuta')
   if(b.dropdown&&!groups.some(g=>g.id===b.dropdown))throw Error(p.title+': scegli un menu esistente')
   const urls=[!b.dropdown&&b.action?b.url:'',...(['files','cards','list','team','logos'].includes(b.kind)?b.items.map(r=>r[2]):[])]
   if(urls.some(u=>u&&!validLink(site,u))||!b.dropdown&&b.action&&!b.url)throw Error(p.title+': controlla i collegamenti in '+layouts[b.kind])
   if(b.kind==='video'&&!String(b.video).startsWith('https://'))throw Error(p.title+': serve un video HTTPS')
   if(['split','reverse','image','hero','arch','wide','gallery'].includes(b.kind)&&(!b.alt.trim()||b.kind==='gallery'&&!b.alt2.trim()))throw Error(p.title+': descrivi le foto')
  }
 }
}
export function render(site,page,assets,editing=false){
 const [ink,sage,leaf]=val(palettes,site.palette,palettes.Laguna)
 const font=f=>Object.hasOwn(fonts,f)?f:'Inter'
 const picture=key=>photos.includes(key)?assets[key]:/^data:image\/webp;base64,[a-z0-9+/=]+$/i.test(key)?key:assets.rialto
 const href=id=>site.pages.some(p=>p.id===id)&&slug.test(id)?(id==='home'?'index':id)+'.html':validLink(site,id)?esc(id):'#'
 const links=pages=>pages.map(p=>'<a href="'+href(p.id)+'" data-page="'+esc(p.id)+'" '+(p===page?'aria-current="page"':'')+'>'+esc(p.title)+'</a>').join('')
 const pages=site.pages.slice(1).filter(p=>!p.hidden)
 const groups=site.dropdowns||[]
 function dropdown(g,button=false){
  const rows=g.rows.map(r=>`<a href="${href(r.url)}" ${page.id===r.url?'aria-current="page"':''}><strong>${esc(r.label)}</strong>${r.note?'<span>'+esc(r.note)+'</span>':''}</a>`).join('')
  return `<details class="drop ${g.style==='Griglia'?'tiles':g.style==='Descrizioni'?'described':''}"><summary class="${button?'action':''}">${esc(g.label)}<i aria-hidden="true"></i></summary><div class="fly">${rows}</div></details>`
 }
 const visible=groups.filter(g=>g.position>0)
 const children=new Set(visible.flatMap(g=>g.rows.map(r=>r.url)))
 const entries=pages.filter(p=>!children.has(p.id)).map(p=>links([p]))
 for(const g of [...visible].reverse())entries.splice(g.position-1,0,dropdown(g))
 const count=site.menu==='Compatto'?0:4
 const primary=page.blocks.findIndex(s=>s.title&&s.kind!=='image')
 const block=(b,index)=>{
  const k=b.kind
  const txt=(key,tag,content=b[key])=>{
   if(!content)return ''
   const s=b.styles?.[key]||{}
   const style='font-family:'+(Object.hasOwn(fonts,s.font)?s.font:'inherit')+';font-size:'+val(sizes,s.size,1)+'em;color:'+val(colors,s.color,'inherit')+';font-weight:'+(s.bold?'700':'inherit')+';font-style:'+(s.italic?'italic':'inherit')+';text-decoration:'+(s.line?'underline':'none')
   return '<'+tag+' class="'+esc(key)+'" style="text-align:'+(['left','center','right'].includes(s.align)?s.align:'inherit')+'"><span style="'+style+'" '+(editing?'data-text="'+esc(key)+'" contenteditable="plaintext-only"':'')+'>'+esc(content)+'</span></'+tag+'>'
  }
  const group=groups.find(g=>g.id===b.dropdown)
  const copy='<div class="copy">'+txt('label','small')+txt('title',index===primary?'h1':'h2')+txt('text','p')+(group?dropdown(group,true):b.action?'<a class="action" href="'+href(b.url)+'">'+esc(b.action)+' <span>↗</span></a>':'')+'</div>'
  const image=(second=false)=>'<figure><img '+(index?'loading="lazy"':'fetchpriority="high"')+' src="'+picture(second?b.second:b.photo)+'" style="object-fit:'+(b.fit==='contain'?'contain':'cover')+';object-position:'+Math.min(100,Math.max(0,+(b.x??50)))+'% '+Math.min(100,Math.max(0,+(b.y??50)))+'%;scale:'+Math.min(2,Math.max(1,+b.zoom||1))+'" alt="'+esc(second?b.alt2:b.alt)+'"></figure>'
  let body=copy
  if(['hero','wide','split','reverse','arch'].includes(k))body=image()+copy
  if(k==='image')body=image()
  if(k==='gallery')body=copy+'<div class="pair">'+image()+image(true)+'</div>'
  if(k==='video'&&/^https:\/\//.test(b.video))body+='<video controls preload="none" src="'+esc(b.video)+'"></video>'
  if(b.items){
   const days=[...new Set(b.items.map(r=>r[0]))]
   const tabs=k==='agenda'?'<div class="days">'+days.map((d,i)=>'<button aria-pressed="'+(i===0)+'">'+esc(d)+'</button>').join('')+'</div>':''
   body+= '<div class="rows">'+tabs+b.items.map(([a,c,d],i)=>{
    const text=(n,t,tag='p')=>txt(i+'-'+n,tag,t)
    if(k==='faq')return '<details><summary>'+esc(a)+'</summary>'+text(1,c)+'</details>'
    if(k==='agenda')return '<article data-day="'+days.indexOf(a)+'" '+(days.indexOf(a)?'hidden':'')+'>'+text(1,c,'h3')+text(2,d)+'</article>'
    if(k==='timeline')return '<article>'+text(0,a,'small')+text(1,c,'h3')+text(2,d)+'</article>'
    if(k==='chart')return '<article>'+text(0,a,'h3')+'<meter min="0" max="100" value="'+Math.max(0,Math.min(100,Number(c)||0))+'"></meter>'+esc(c)+'%</article>'
    const row=text(0,a,'h3')+text(1,c)
    return d?'<a href="'+href(d)+'">'+row+'<span>↗</span></a>':'<article>'+row+'</article>'
   }).join('')+'</div>'
  }
  return '<section data-index="'+index+'" class="'+esc(k)+' '+esc(b.tone||'')+' '+esc(b.space||'')+'" data-animation="'+esc(b.animation||'rise')+'"><div class="inside">'+body+'</div></section>'
 }
 const more=entries.slice(count)
 const style=Object.entries(fonts).map(([name,id])=>'@font-face{font-family:"'+name+'";src:url('+assets[id]+');font-display:swap}').join('')
 return `<!doctype html><html lang="en" data-motion="${esc(site.motion)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(page.title)} · ${esc(site.brand)}</title><meta name="description" content="${esc(page.description||page.blocks[0]?.text||site.footer)}"><style>${style}:root{--ink:${ink};--sage:${sage};--leaf:${leaf};--head:${font(site.heading)};--body:${font(site.body)}}${assets.css}</style></head>
 <body><header class="${site.menu==='Fisso'?'fixed':''}"><a class="brand" href="index.html"><i>✳</i>${esc(site.brand)}</a><nav>${entries.slice(0,count).join('')}</nav><details class="menu"><summary>${count&&more.length?'<span>More</span><em>Menu</em>':'Menu'} <b>☰</b></summary><div>${entries.join('')}</div></details></header>
 <main>${primary<0?'<h1 class="fallback">'+esc(page.title)+'</h1>':''}${page.blocks.map(block).join('')}</main><footer><strong>${esc(site.brand)}</strong><div>${links(pages)}</div><p>${esc(site.footer)}</p><a href="${assets.credits}" download="Credits.txt">Credits</a></footer>
 <script>(${interactions.toString()})()</script></body></html>`
}
function interactions(){
 for(const row of document.querySelectorAll('.agenda .rows')){
  row.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
   row.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
   row.querySelectorAll('article').forEach(a=>a.hidden=+a.dataset.day!==i)
  })
 }
 const menus=[...document.querySelectorAll('.drop,.menu')]
 function position(d){
  const fly=d.querySelector('.fly')
  if(!fly||d.closest('.menu'))return
  fly.style.left='0px'
  fly.classList.remove('above')
  const r=fly.getBoundingClientRect()
  fly.style.left=Math.max(12-r.left,Math.min(0,innerWidth-12-r.right))+'px'
  const bounds=d.getBoundingClientRect()
  if(r.bottom>innerHeight-12&&bounds.top>innerHeight-bounds.bottom)fly.classList.add('above')
 }
 for(const d of menus)d.addEventListener('toggle',()=>{
  if(d.open)position(d)
  else d.querySelectorAll('.drop').forEach(child=>child.open=false)
 })
 addEventListener('resize',()=>menus.filter(d=>d.open).forEach(position))
 function closeOutside(e){
  for(const d of menus)if(d.open&&!d.contains(e.target))d.open=false
 }
 document.addEventListener('click',closeOutside)
 document.addEventListener('focusin',closeOutside)
 document.addEventListener('keydown',e=>{
  const d=e.target.closest('.drop[open],.menu[open]')
  if(d&&e.key==='Escape'){d.open=false;d.querySelector('summary').focus()}
 })
 const motion=document.documentElement.dataset.motion
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 if(motion==='Nessuno'||reduce.matches)return
 const observer=new IntersectionObserver(entries=>entries.forEach(({target:t,isIntersecting})=>{
  if(!isIntersecting)return
  observer.unobserve(t)
  const a=t.dataset.animation
  if(a==='off'||reduce.matches)return
  const items=a==='sequence'?t.querySelectorAll('.copy>*,article,.rows>a'):[t.querySelector('.inside')]
  items.forEach((el,i)=>el.animate([{opacity:.3,transform:a==='fade'?'none':'translateY(22px)'},{opacity:1,transform:'none'}],{duration:540,delay:Math.min(i,6)*70,easing:'ease-out',fill:'backwards'}))
 }))
 document.querySelectorAll('main section:not(:first-child)').forEach(s=>observer.observe(s))
 const photo=document.querySelector('.hero:first-child:not([data-animation=off]) img')
 if(photo)window.onscroll=()=>photo.style.transform='scale('+(1+(reduce.matches?0:motion==='Dinamico'?.28:.1)*Math.min(1,Math.max(0,scrollY/photo.offsetHeight)))+')'
}
