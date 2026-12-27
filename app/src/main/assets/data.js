const languages={en:'English',es:'Spanish'}
const opposite=lang=>lang==='en'?'es':'en'
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
function shift(date,n){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return day(d)}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10)
const norm=s=>s.trim().toLowerCase().normalize('NFC')

const types={
 '':'Unclassified',noun:'Noun',verb:'Verb',adjective:'Adjective',adverb:'Adverb',
 expression:'Expression',idiom:'Idiom',phrasal:'Phrasal verb',collocation:'Collocation',
 pronoun:'Pronoun',preposition:'Preposition',conjunction:'Conjunction',article:'Article',
 determiner:'Determiner',interjection:'Interjection',phrase:'Sentence',other:'Other'
}
function typeKey(pos=''){
 const key=norm(pos).replaceAll('_',' ')
 const alias={'nombre (sustantivo)':'noun',verbo:'verb',adjetivo:'adjective',adverbio:'adverb',colocación:'collocation',pronombre:'pronoun',preposición:'preposition',conjunción:'conjunction',artículo:'article',determinante:'determiner',interjección:'interjection',frase:'phrase',otro:'other',sustantivo:'noun',nombre:'noun',expresión:'expression','phrasal verb':'phrasal',adj:'adjective',adv:'adverb',prep:'preposition',intj:'interjection',conj:'conjunction',pron:'pronoun',det:'determiner',name:'noun',proverb:'expression'}
 if(Object.hasOwn(types,key))return key
 if(Object.hasOwn(alias,key))return alias[key]
 return Object.keys(types).find(k=>norm(types[k])===key)||pos
}
const typeLabel=pos=>Object.hasOwn(types,typeKey(pos))?types[typeKey(pos)]:pos
const exampleOnly=w=>!w.definition&&!w.meaning
const gloss=w=>w.definition||w.meaning||lines(w.example)[0]||''
function senseKey(w,lang){
 const term=norm(w.term).replace(/\s+/g,' ')
 // A different sentence can teach a different use of the same term.
 if(exampleOnly(w))return JSON.stringify(['example',lang,term,lines(w.example).map(norm)])
 // Old two-column cards are still equivalent in either direction.
 if(!w.definition)return JSON.stringify(lang==='en'?[term,norm(w.meaning)]:[norm(w.meaning),term])
 return JSON.stringify([lang,term,typeKey(w.pos),norm(w.definition)])
}
const samples=[
 ['puppy','cachorro','The puppy is asleep.','noun','A young dog.'],
 ['look forward to','tener ganas de','I look forward to seeing you.','phrasal','To feel excited about something that will happen.'],
 ['break the ice','romper el hielo','She told a joke to break the ice.','idiom','To help people feel more comfortable when they first meet.']
]
const levels={new:'New',recognize:'I recognize it',recall:'I recall it',use:'I use it',mastered:'Mastered'}
const registers={'':'Unspecified',neutral:'Neutral',formal:'Formal',informal:'Informal',colloquial:'Colloquial',technical:'Technical'}
const levelOf=w=>w.known?'mastered':w.level&&w.level!=='mastered'?w.level:'new'
function markLevel(w,level){w.level=level;w.known=level==='mastered'}
const lines=text=>(text||'').split('\n').map(s=>s.trim()).filter(Boolean)
const practiceFields=['topic','register','origin','situation','responses','level']
const demoPractice=[
 {topic:'Animals',situation:'A friend asks about your puppy. Tell her the puppy is asleep.',responses:'The puppy is asleep.\nMy puppy is sleeping.'},
 {topic:'Plans',register:'neutral',situation:'You have just arranged to meet someone. Tell them you are excited to see them.',responses:'I look forward to seeing you.\nI can’t wait to see you.'},
 {topic:'Conversation',situation:'The room feels tense. Suggest a game to help everyone relax.',responses:'Let’s play a game to break the ice.\nHow about a game to break the ice?'}
]
function fresh(){
 const id=uid()
 const words=samples.map(([term,meaning,example,pos,definition])=>({id:uid(),deck:id,date:day(),term,meaning,example,pos,definition,definitionLang:'en'}))
 words.forEach((w,i)=>Object.assign(w,demoPractice[i]))
 return {version:2,inbox:[],decks:[{id,sample:true,name:'Sample',lang:'en',to:'es',symbol:'paw'}],words,events:[],sessions:[],goal:10,rate:1,delay:3}
}

// Identify unchanged built-in entries from v1 without shipping the old collections.
function fingerprint(w){
 let hash=2166136261
 for(const c of JSON.stringify([w.term,w.meaning,w.example||'',w.pos||'',w.syn||'']))hash=Math.imul(hash^c.charCodeAt(0),16777619)
 return (hash>>>0).toString(36)
}
const oldSamples=new Set('1kb19xt 9h8r2g 1w80lno 11v98x6 1cwcw16 1cjgx1i 1v548wo 1pjo47j iiks0j ovqksg 19j9s1x zt7p52 1bj189y kydfp9 lghlrf 1yru9cn sg124o 15angzw 1byzy1a veqdgd 6lvtvm 1j2om4y h01juo mxznda 1yejhn4 1dhja60 uont0y 1fhvj6h 1d6bu9u t2eeq8 dd8f56 1rkkf88 1m7j3vf 17c56sp 1539b4f 9jzxp2 1i9bw2l 121324m lyy4g6 1bw3t9e 1kn0zr1 1lcsaqd arrd8w fr8vu4 dzwhf8 1sxpxx1 13jlw89 1901vvq 5xqsmf 1dadfsb u3hacx wd9jb4 1cmq7a1 1jkh73u 11ffnaj 856vrw 1o67e4t 1mune7v 92wa4r e8skb3 1ikd6mn 1pn7lmi 1t1u3mq 14hxryq'.split(' '))
function migrate(old){
 const s=fresh(),compatible=old.decks.filter(d=>Object.hasOwn(languages,d.lang)&&d.to===opposite(d.lang))
 const kept=new Set()
 for(const d of compatible){
  const words=old.words.filter(w=>w.deck===d.id&&(
   d.pack==null||w.photo||w.tags||w.notes||w.gender||w.related||!oldSamples.has(fingerprint(w))))
  if(d.pack!=null&&!words.length)continue
  const {pack,...deck}=d
  s.decks.push(deck)
  for(const w of words){kept.add(w.id);s.words.push(w)}
 }
 const events=old.events.filter(e=>kept.has(e.id))
 return {...old,...s,goal:old.goal,rate:old.rate,delay:old.delay,events,
  sessions:events.length===old.events.length?old.sessions:[]}
}
// FSRS 4.5, fixed parameters and 90% retention, binary ratings Again / Good.
function review(w,ok,today){
 let g=ok?3:1,d=w.d,s=w.s
 if(!s){s=ok?2.4:0.4;d=4.93-(g-3)*.94}
 else {
  let days=Math.max(0,(Date.parse(today)-Date.parse(w.last))/86400000),r=(1+19/81*days/s)**-.5
  if(days||!ok)s=ok?s*(1+Math.exp(1.49)*(11-d)*s**(-.14)*(Math.exp(.94*(1-r))-1)):Math.min(s,2.18*d**(-.05)*((s+1)**.34-1)*Math.exp(1.26*(1-r)))
  d=Math.max(1,Math.min(10,.01*4.93+.99*(d-.86*(g-3))))
 }
 Object.assign(w,{s:Math.max(.1,s),d,last:today,due:ok?shift(today,Math.max(1,Math.min(36500,Math.round(s)))):today,miss:!ok})
}
// Preserve old data in JSON backups while keeping retired fields out of search and CSV exports.
const cardColumns=['term','meaning','pos','syn','example','tags','gender','related','date','lang']
const detailsColumns=['definition','definitionLang',...practiceFields]
const columns=[...cardColumns,...detailsColumns]
const backupColumns=[...columns,'notes','attribution','pattern','variants']
const csvColumns=[...cardColumns,'known',...detailsColumns]
function csv(words){
 const quote=s=>'"'+String(s||'').replace(/"/g,'""')+'"'
 return '\ufeff'+[csvColumns,...words.map(w=>csvColumns.map(k=>k==='known'?(w.known?'1':'0'):k==='level'?levelOf(w):w[k]))].map(r=>r.map(quote).join(',')).join('\r\n')
}
function parseCsv(src){
 src=src.replace(/^\ufeff/,'')
 const sep=(src.split(/[\r\n]/)[0].replace(/"[^"]*"/g,'').match(/[,;\t]/)||[','])[0]
 let rows=[],r=[],f='',q=false
 for(let i=0;i<=src.length;i++){
  const c=src[i]||'\n'
  if(c==='"'){if(q&&src[i+1]==='"'){f+='"';i++}else q=!q}
  else if(!q&&(c===sep||c==='\n'||c==='\r')){
   if(r.length>=128)throw Error('Use up to 128 columns per CSV.')
   r.push(f.trim());f=''
   if(c!==sep){
    if(r.some(Boolean))rows.push(r)
    if(rows.length>100001)throw Error('Use up to 100,000 rows per CSV.')
    r=[]
   }
  }
  else f+=c
 }
 if(q||!rows.length)throw Error('Empty CSV or unclosed quotes')
 // Headerless files retain the original positional schema.
 let headers=['term','meaning','pos','syn','example','notes','tags','gender','related','date','lang','known',
  'definition','definitionLang','topic','register','origin','situation','responses','pattern','variants','level']
 if(/^(word|palabra|term|término)$/i.test(rows[0][0])){
  const keys=rows.shift().map(norm)
  if(keys.some(k=>['definition','meaning','translation','example',...practiceFields].includes(k))){
   headers=keys.map((k,i)=>!i?'term':k==='definitionlang'?'definitionLang':k==='translation'?'meaning':k)
  }
 }
 if(!rows.length)throw Error('Empty CSV')
 if(rows.length>100000)throw Error('Use up to 100,000 rows per CSV.')
 return rows.map(r=>{
  const get=k=>r[headers.indexOf(k)]||''
  const w=Object.fromEntries(columns.map(k=>[k,get(k)]))
  if(!w.term||!gloss(w))throw Error('Each row needs a term and an example, definition or translation')
  if(!/^\d{4}-\d\d-\d\d$/.test(w.date))w.date=day()
  if(w.definitionLang&&!Object.hasOwn(languages,w.definitionLang))throw Error('Invalid definition language')
  markLevel(w,/^(1|true|yes|sí|si)$/i.test(get('known'))?'mastered':w.level||'new')
  if(!validPractice(w))throw Error('Check the level and register')
  return w
 })
}
function validPractice(w){
 return (!w.level||Object.hasOwn(levels,w.level))&&(!w.register||Object.hasOwn(registers,w.register))
}
function validGrammar(lessons){
 if(lessons===undefined)return true
 if(!Array.isArray(lessons))return false
 const ids=new Set(),nonempty=s=>typeof s==='string'&&s.trim()
 for(const l of lessons){
  if(!l||typeof l.id!=='string'||ids.has(l.id)||(!/^u[a-z0-9]+$/.test(l.id)&&!grammarLessons.some(g=>g.id===l.id))||
   !nonempty(l.title)||!nonempty(l.group)||typeof l.form!=='string'||!['en','es'].includes(l.lang)||
   !Array.isArray(l.blocks)||!l.blocks.length||!l.blocks.every(b=>b&&['text','example'].includes(b.type)&&nonempty(b.text)))return false
  ids.add(l.id)
 }
 return true
}
function restore(raw,parsed=JSON.parse(raw)){
 const s=parsed.version===1?migrate(parsed):parsed,id=x=>typeof x==='string'&&/^[a-z0-9]+$/.test(x),date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))
 if((s.mainLang!==undefined&&!['en','es'].includes(s.mainLang))||s.version!==2||!Array.isArray(s.decks)||!Array.isArray(s.words)||!Array.isArray(s.events)||!Array.isArray(s.sessions)||!Number.isInteger(s.goal)||s.goal<1||s.goal>999)throw Error()
 let ids=new Set()
 for(const d of s.decks){if(('color' in d&&!validColor(d.color))||('quota' in d&&(!Number.isInteger(d.quota)||d.quota<0||d.quota>999))||!id(d.id)||ids.has(d.id)||typeof d.name!=='string'||typeof d.lang!=='string'||typeof d.to!=='string'||typeof d.symbol!=='string'||!Object.hasOwn(languages,d.lang)||d.to!==opposite(d.lang)||!Object.hasOwn(paths,d.symbol))throw Error();ids.add(d.id)}
 s.decks.forEach((d,i)=>{
  if(('origin' in d&&typeof d.origin!=='string')||('bookId' in d&&(!id(d.bookId)||!d.origin)))throw Error()
  if(!d.color)d.color=defaultColor(i)
 })
 if(s.inbox===undefined)s.inbox=[]
 if(!Array.isArray(s.inbox)||!validGrammar(s.grammar))throw Error()
 const seen=new Set()
 for(const draft of s.inbox){
  if(!id(draft.id)||seen.has(draft.id)||typeof draft.term!=='string'||!draft.term.trim()||!date(draft.date)||
   !Object.hasOwn(languages,draft.lang)||!Object.hasOwn(languages,draft.definitionLang)||typeof draft.deck!=='string'||
   (draft.pendingDeck&&(typeof draft.pendingDeck.name!=='string'||!Object.hasOwn(paths,draft.pendingDeck.symbol)||!validColor(draft.pendingDeck.color)))||
   backupColumns.some(k=>k in draft&&typeof draft[k]!=='string')||draft.photo&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(draft.photo))throw Error()
  seen.add(draft.id)
 }
 for(const w of s.words){
  if(w.definitionLang&&!Object.hasOwn(languages,w.definitionLang))throw Error()
  if('known' in w&&typeof w.known!=='boolean')throw Error()
  if((w.lang&&!Object.hasOwn(languages,w.lang))||!id(w.id)||seen.has(w.id)||!ids.has(w.deck)||!date(w.date)||!w.term||!gloss(w)||backupColumns.some(k=>k in w&&typeof w[k]!=='string')||w.photo&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(w.photo))throw Error()
  if(!validPractice(w)||['rotation'].some(k=>k in w&&(!Number.isSafeInteger(w[k])||w[k]<0)))throw Error()
  markLevel(w,levelOf(w))
  if(w.s&&(!Number.isFinite(w.s)||!Number.isFinite(w.d)||!date(w.last)||!date(w.due)))throw Error()
  seen.add(w.id)
 }
 if(s.events.some(e=>!id(e.id)||!date(e.date)||typeof e.ok!=='boolean')||s.sessions.some(e=>!date(e.date)||!Number.isInteger(e.n)||!Number.isInteger(e.score)||!Number.isInteger(e.mode)))throw Error()
 if(s.alarm!==undefined&&(typeof s.alarm!=='string'||s.alarm&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s.alarm)))throw Error()
 if(['autoUpdates','dark','previews'].some(k=>k in s&&typeof s[k]!=='boolean'))throw Error()
 if(![.6,.8,1,1.2].includes(s.rate)||![1,2,3,5,8].includes(s.delay))throw Error()
 return s
}

// Only translate unchanged factory copy. User notes, translations and edits stay intact.
function updateSampleText(s){
 const oldDemo=[
 {topic:'Animales',situation:'Una amiga te pregunta cómo está tu cachorro. Dile que está durmiendo.',responses:'The puppy is asleep.\nMy puppy is sleeping.'},
 {topic:'Planes',register:'neutral',situation:'Acabas de concertar una cita. Expresa que tienes ganas de ver a la otra persona.',responses:'I look forward to seeing you.\nI can’t wait to see you.'},
 {topic:'Conversación',situation:'Hay tensión en la sala. Propón un juego para que todos se sientan cómodos.',responses:'Let’s play a game to break the ice.\nHow about a game to break the ice?'}
]

 let changed=false
 for(const d of s.decks.filter(d=>d.sample)){
  if(d.name==='Prueba'){d.name='Sample';changed=true}
  for(const w of s.words.filter(w=>w.deck===d.id)){
   const i=samples.findIndex(([term,meaning,example])=>w.term===term&&w.meaning===meaning&&w.example===example)
   if(i<0)continue
   for(const k of ['topic','situation']){
    if(w[k]&&w[k]===oldDemo[i][k]&&w[k]!==demoPractice[i][k]){w[k]=demoPractice[i][k];changed=true}
   }
  }
 }
 return changed
}
