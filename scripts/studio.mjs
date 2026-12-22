import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync,copyFileSync,rmSync} from 'node:fs'
import {fonts,photos,initial} from '../studio/model.mjs'
import {render,validate} from '../studio/render.mjs'
const txt=file=>read(file,'utf8')
const icons={}
for(const name of 'panel-top columns-2 rainbow image images heading panel-left align-center type quote mouse-pointer-click binary layout-grid list route calendar-days circle-help files users handshake chart-column video panel-right square monitor tablet smartphone globe plus x blocks palette eye-off file house ellipsis grip-vertical copy eye trash-2 bookmark bold italic underline align-left align-right rotate-ccw settings-2 arrow-up arrow-down upload download folder-open package layers undo-2 redo-2 folder chevron-up pencil check'.split(' ')){
 const path='node_modules/lucide-static/icons/'+name+'.svg'
 if(existsSync(path))icons[name]=txt(path)
 else console.log('Icona alternativa:',name)
}
const assets={css:txt('studio/site.css')}
const refs={css:assets.css}
const publish=process.argv.includes('--public')
const editor=process.argv.includes('--editor')
if(publish)rmSync('dist',{recursive:true,force:true})
if(editor)rmSync('dist-editor',{recursive:true,force:true})
const out=publish?'dist/':'ISSC-Anteprima/'
mkdirSync(out+'assets',{recursive:true})
function asset(name,file,mime){
 assets[name]='data:'+mime+';base64,'+read(file).toString('base64')
 refs[name]='assets/'+file.split('/').pop()
 copyFileSync(file,out+refs[name])
}
photos.forEach(name=>asset(name,'media/'+name+'.jpg','image/jpeg'))
Object.values(fonts).forEach(name=>asset(name,'design/fonts/'+name+'.woff2','font/woff2'))
const credits=txt('media/placeholder/CREDITS.txt')+Object.values(fonts).map(f=>'\n\n'+f+'\n'+txt('design/fonts/'+f+'-OFL.txt')).join('')
refs.credits='assets/Credits.txt'
write(out+refs.credits,credits)
assets.credits='data:text/plain;base64,'+Buffer.from(credits).toString('base64')
const site=JSON.parse(txt('content/studio.json'))
validate(site)
const preview=process.argv.includes('--preview') || (process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH!=='main')
for(const page of site.pages){
 let html=render(site,page,refs)
 if(preview)html=html.replace('<head>','<head><meta name="robots" content="noindex">').replace('<body>','<body><div style="background:#143f34;color:white;text-align:center">ANTEPRIMA</div>')
 write(out+(page.id==='home'?'index':page.id)+'.html',html)
}
if(preview)write(out+'_headers','/*\n  X-Robots-Tag: noindex\n')
if(publish)process.exit(0)
const app=await build({entryPoints:['studio/editor.mjs'],bundle:true,write:false,minify:true})
const code='window.pack='+JSON.stringify({icons,assets,site}).replaceAll('<','\\u003c')+';'+app.outputFiles[0].text
if(editor){
 mkdirSync('dist-editor',{recursive:true})
 write('dist-editor/_headers','/*\n  X-Robots-Tag: noindex\n  Referrer-Policy: no-referrer\n  X-Frame-Options: DENY\n  Cache-Control: no-cache\n')
}
write(editor?'dist-editor/index.html':'ISSC-Studio.html',txt('studio/shell.html').replace('CSS_HERE',()=>txt('studio/editor.css').replace('FONT',assets.inter)).replace('APP_HERE',()=>code.replaceAll('</script','<\\/script')))
