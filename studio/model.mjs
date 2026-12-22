export const layouts={
 hero:'Copertina',split:'Foto a sinistra',reverse:'Foto a destra',arch:'Arco veneziano',wide:'Panorama',image:'Solo foto',gallery:'Galleria',intro:'Titolo',story:'Due colonne',center:'Manifesto',plain:'Testo',quote:'Citazione',banner:'Invito',facts:'Numeri',cards:'Schede',list:'Elenco',timeline:'Cronologia',agenda:'Programma',faq:'Domande',files:'Documenti',team:'Persone',logos:'Partner',chart:'Grafico',video:'Video',rail:'Fascia verticale'
}
export const palettes={
 Laguna:['#143f34','#e4ede6','#ccebb7'],Adriatico:['#153d53','#dfedf3','#b7e5ef'],Argilla:['#733e32','#f3e7dd','#ffdbb1'],Inchiostro:['#262335','#eae8f0','#dcd2ff'],Oliva:['#384525','#e9eddd','#e0f29f']
}
export const fonts={'Newsreader':'newsreader',Inter:'inter','DM Sans':'dm-sans','Space Grotesk':'space-grotesk','Instrument Serif':'instrument-serif',Manrope:'manrope','IBM Plex Mono':'ibm-plex-mono'}
export const photos=['rialto','san-marco']
export const alts=['Rialto Bridge over the Grand Canal','St Mark’s Square in Venice']
const email='mailto:ict.issc@liceofoscarini.it'
const section=(kind,label,title,text='',action='',url='',options={})=>({kind,label,title,text,action,url,photo:'rialto',alt:alts[0],second:'san-marco',alt2:alts[1],styles:{},...options})
const rows=(kind,title,items,label='')=>section(kind,label,title,'','','',{items})
const city={photo:'san-marco',alt:alts[1]}
const heading=(label,title,body)=>section('intro',label,title,body)
const contact=()=>section('banner','ISSC Italia','Get in touch.','Questions about the Venice edition? Write to the organising team.','Email the team',email,{tone:'ink'})
const venue=()=>section('arch','Host city','Meet in Venice.','Convitto Nazionale Marco Foscarini hosts the twentieth edition of the International Student Science Conference.','Explore Venice','venice-2027',city)
const intro=()=>section('story','The conference','Student research, shared in person.','Students from different schools meet to present their research, compare methods and discuss questions that cross disciplines and borders.','About ISSC','about')
const facts=()=>rows('facts','',[['20th','Edition'],['September 2027','When'],['Venice, Italy','Where']])
const agenda=()=>rows('agenda','Programme',[['Day 1','Welcome and introductions','Opening'],['Day 1','Student research talks','Presentations'],['Day 2','Methods in practice','Workshop'],['Day 2','Poster conversations','Discussion'],['Day 3','Research roundtable','Discussion'],['Day 3','Closing remarks','Closing']],'Illustrative schedule · Not confirmed')
const explore=()=>rows('cards','Explore ISSC',[['Programme','Browse the proposed sessions.','programme'],['Past editions','Request material from previous years.','past-editions'],['Partners','Meet our host school.','sponsors']])
const faq=()=>rows('faq','Frequently asked questions',[['When is the conference?','The Venice edition is planned for September 2027. Exact dates are not yet confirmed.'],['How can our school take part?','Contact the organising team with the name of your school and the country you are writing from.'],['Where can I find presentation guidelines?','Final guidelines are not yet available. Please contact the team before submitting any work.']])
const page=(id,title,...blocks)=>({id,title,blocks})
export function archiveMenus(){
 return [{id:'years',label:'Past years',position:3,style:'Descrizioni',rows:[
  {label:'Past editions',url:'past-editions',note:'Explore the conference archive'},
  {label:'Documents',url:'documents',note:'Papers and resources'},
  {label:'Gallery',url:'gallery',note:'Photographs from Venice'}
 ]}]
}
export function initial(){
 return {version:1,dropdowns:archiveMenus(),palette:'Laguna',heading:'Newsreader',body:'Inter',motion:'Dinamico',menu:'Classico',brand:'ISSC Italia',footer:'International Student Science Conference · Venice 2027',saved:[],pages:[
 page('home','Home',section('hero','20th edition   ·   September 2027','ISSC Italia 2027','International Student Science Conference','Explore the programme','programme'),facts(),intro(),venue(),explore(),contact()),
 page('venice-2027','Venice 2027',section('wide','Italy · September 2027','Venice 2027','The twentieth International Student Science Conference.','','',city),section('reverse','The host school','Convitto Nazionale Marco Foscarini','The conference brings international student research into the life of a Venetian school.','Find the school','https://www.openstreetmap.org/search?query=Liceo%20Foscarini%20Venezia'),facts(),contact()),
 page('programme','Programme',{...agenda(),tone:'ink',text:'The sessions below are examples. Dates, times and rooms will be confirmed by the organising team.'},explore(),contact()),
 page('past-editions','Past editions',section('split','ISSC archive','Past editions','Looking for a paper, programme or photograph? Tell us the year and what you are looking for.','Request archive material',email),section('center','Research','Student papers','The digital archive is not yet available.','Documents','documents')),
 page('about','About us',heading('International Student Science Conference','About ISSC','A meeting place for students who investigate the world around them.'),{...intro(),action:'Participation',url:'participate'},venue(),contact()),
 page('participate','Participation',section('rail','Schools and delegations','Take part','Registration details will be published here once confirmed.','Ask the team','contact'),rows('timeline','Preparing for Venice',[['01','Contact the team','Ask about participation for your school.'],['02','Plan your contribution','Discuss your question and methods with your teacher.'],['03','Prepare to present','Check the official guidelines before submitting.']]),contact()),
 page('speakers','Speakers',section('arch','On stage','Speakers','The speaker list will be published once participation is confirmed.'),section('rail','ISSC Italia','Present your work','Discuss your research with students from other countries.','Participation','participate')),
 page('documents','Documents',{...rows('files','Documents',[['Presentation guidelines','Request information',email],['Previous research papers','Archive','past-editions']]),label:'Resources',text:'Submission forms and official guidelines are pending confirmation.'},contact()),
 page('gallery','Gallery',section('gallery','Venice, Italy','Gallery','A first look at the host city.'),contact()),
 page('sponsors','Partners',section('center','Acknowledgements','Partners & thanks','Thank you to the students, teachers and partners who make this conference possible.','','',{tone:'sage'}),venue(),section('banner','Partnerships','Support ISSC','Contact the team to discuss a partnership.','Contact us','contact')),
 page('faq','FAQ',{...faq(),label:'Visitor information',title:'FAQ',text:'Answers for students and schools.'},contact()),
 page('contact','Contact',section('reverse','ISSC Italia · Venice','Contact us','Reach the website team at Convitto Nazionale Marco Foscarini. For questions about the archive, please include the relevant edition.','ict.issc@liceofoscarini.it',email,city),faq())
 ]}
}
export function sample(kind){
 const examples={facts,faq,agenda,cards:explore,banner:contact}
 if(Object.hasOwn(examples,kind))return examples[kind]()
 if(['team','files','list','timeline','logos','chart'].includes(kind))return rows(kind,kind==='chart'?'Example data':'New collection',[1,2,3].map(i=>kind==='timeline'?['0'+i,'Step '+i,'Description']:['Item '+i,kind==='chart'?String(i*25):'Description',kind==='files'?'documents':'']))
 return section(kind,'ISSC Italia','A new perspective','Share your story here.',kind==='hero'?'Explore':'',kind==='hero'?'programme':'')
}
