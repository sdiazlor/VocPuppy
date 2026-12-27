'use strict'
const $=id=>document.getElementById(id),root=$('root'),nav=$('nav')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
// Bind real functions after a template is inserted. Never interpret markup as code.
let pendingActions=[]
function bindAction(fn){
 if(!fn)return ''
 if(!pendingActions.length)queueMicrotask(()=>{
  for(const el of document.querySelectorAll('[data-action]')){
   const run=pendingActions[el.dataset.action]
   delete el.dataset.action
   if(run)el.addEventListener('click',()=>run(el))
  }
  pendingActions=[]
 })
 return 'data-action="'+(pendingActions.push(fn)-1)+'"'
}
const button=(txt,fn,cls='',attrs='')=>`<button type="button" class="${cls}" ${bindAction(fn)} ${attrs}>${txt}</button>`
const circle=(symbol,fn,label)=>button(icon(symbol),fn,'circle',`aria-label="${label}"`)
const header=(name,fn=()=>home(),extra='')=>`<header>${circle('back',fn,'Back')}<h1>${esc(name)}</h1>${extra}</header>`
const track=(n,max)=>`<div class="track"><i style="width:${Math.min(100,n*100/Math.max(1,max))}%"></i></div>`
const heading=(name,extra='')=>`<div class="heading"><h2>${name}</h2>${extra}</div>`
const options=(obj,v)=>Object.entries(obj).map(([k,name])=>`<option value="${esc(k)}" ${k==v?'selected':''}>${esc(name)}</option>`).join('')
const field=(label,key,value='',attrs='')=>`<label>${label}<input id="${key}" value="${esc(value)}" ${attrs}></label>`
const select=(label,key,opts,v,attrs='')=>`<label>${label}<select id="${key}" ${attrs}>${options(opts,v)}</select></label>`
const val=k=>$(k).value.trim(),empty=t=>`<p class="empty">${t}</p>`
const tile=(symbol,color,title,desc,fn)=>button(`${validColor(color)?coverMark(symbol,color):'<span class="stamp c'+color+'">'+icon(symbol,25)+'</span>'}<div class="grow">${esc(title)}<small>${esc(desc)}</small></div>${icon('right',18)}`,fn,'tile')
const native=location.search==='?android',modes=['Flashcards','Multiple choice','Dictation','Auto-play','Shadowing','What would you say?']
let db,state,timer,toastTimer,backAction,quiz,activeDeck='',currentFilter='all',page='home',returnView
function toast(s){$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3500)}
let widgetList
function syncWidget(){
 if(!native)return
 if(state.previews!==true||(!state.alarm&&prompt('hasWidget','')!=='true')){
  if(widgetList!=='')prompt('widget','')
  widgetList=''
  return
 }
 const learning=[],pool=[],today=day()
 for(const w of state.words){
  if(w.known)continue
  if(learning.length<250)learning.push(w)
  if(!w.last||w.miss||w.due<=today)pool.push(w)
  if(pool.length===250)break
 }
 const list=(pool.length?pool:learning).slice(0,250).map(w=>(w.term+' · '+gloss(w)).replace(/[\r\n]+/g,' ').slice(0,160)).join('\n')||'VocPuppy · Practice with Milo'
 if(widgetList!==list){widgetList=list;prompt('widget',list)}
}
async function setup(s){
  state=s?.version===1?migrate(s):s||fresh()
  state.inbox??=[]
  // Freeze legacy position-based colors so deleting another deck does not change them.
  let updated=updateSampleText(state)
  state.decks.forEach((d,i)=>{
   if(!validColor(d.color)){d.color=defaultColor(i);updated=true}
  })
  // Upgrade only untouched examples in the original test notebook.
  for(const w of state.words){
   if(!deck(w.deck)?.sample)continue
   const sample=samples.find(([t,m,e])=>t===w.term&&m===w.meaning&&e===w.example)
   if(!sample)continue
   if(!('definition' in w)){w.definition=sample[4];w.definitionLang='en';updated=true}
   if(!('situation' in w)&&w.definition===sample[4]){
    Object.assign(w,{...demoPractice[samples.indexOf(sample)],...w});updated=true
   }
  }
  if(linked.reconcile().length)updated=true
  if(state!==s||updated)await save()
  home();syncWidget()
  if(native){applyDeviceSettings();prompt('ready','')}
  else updates.check()
 }

const deck=id=>state.decks.find(d=>d.id===id),word=id=>state.words.find(w=>w.id===id)
const mainLang=()=>state.mainLang||'en'
const sourceLang=w=>w.lang||deck(w.deck).lang
const glossLang=w=>w.definition?w.definitionLang||sourceLang(w):w.meaning?opposite(sourceLang(w)):sourceLang(w)
const byDeck=id=>state.words.filter(w=>!id||w.deck===id)
const orderedDecks=()=>state.decks.slice().sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned))
const deckNames=()=>Object.fromEntries(orderedDecks().map(d=>[d.id,(d.pinned?'★ ':'')+d.name]))
const done=(today=day())=>new Set(state.events.filter(e=>e.date===today).map(e=>e.id))
const dayCount=n=>n+(n===1?' day':' days')
const cardCount=n=>n+(n===1?' card':' cards')
function streak(){
 const days=new Set(state.events.map(e=>e.date));let k=days.has(day())?day():shift(day(),-1),n=0
 while(days.has(k)){n++;k=shift(k,-1)}return n
}
function daily(id='',include=()=>true){
 const seen=done()
 const today=day(),limits=new Map(state.decks.map(d=>[d.id,d.quota||Infinity]))
 for(const w of state.words)if(seen.has(w.id))limits.set(w.deck,limits.get(w.deck)-1)
 const pool=byDeck(id).filter(w=>include(w)&&!w.known&&!seen.has(w.id)&&w.date<=today&&(!w.due||w.due<=today)).sort((a,b)=>(a.due||'z').localeCompare(b.due||'z'))
 return pool.filter(w=>{
  const left=limits.get(w.deck)
  if(left<=0)return false
  limits.set(w.deck,left-1)
  return true
 }).slice(0,Math.max(0,state.goal-seen.size))
}
let lastTheme
function syncTheme(){
 const theme=state.dark?'dark':'light'
 if(theme===lastTheme)return
 lastTheme=theme
 document.body.classList.toggle('dark',theme==='dark')
 document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.body).backgroundColor
 if(native)prompt('theme',theme)
}
function mountFooter(id){
 nav.before($('toast'),$(id))
}
function show(html,tab='',back=home){
 const footer=document.querySelector('body > .actionFooter')
 if(footer){
  document.body.append($('toast'))
  footer.remove()
 }
 if($('pdfReader')?.open)pdfBooks.close()
 reader=null;clearDictionary()
 clearTimeout(timer);stopSound();backAction=back;page=tab
 syncTheme()
 root.innerHTML=html;root.scrollTo(0,0)
 const title=root.querySelector('h1')
 if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
 nav.innerHTML=tab?[['home','Home',()=>home()],['book','Notebooks',()=>books()],['plus','Add',()=>editWord()],['cards','Study',()=>setupQuiz()],['calendar','Activity',()=>activity()]].map(([i,n,fn])=>button(icon(i,i==='plus'?29:23)+(i==='plus'?'':n),fn,i==='plus'?'add':tab===i?'on':'',`aria-label="${n}" ${tab===i?'aria-current="page"':''}`)).join(''):''
}
function chooseAction(title,message,actions){
 return new Promise(resolve=>{
  const d=document.createElement('dialog')
  d.className='importReport decision'
  d.setAttribute('aria-labelledby','decisionTitle')
  d.innerHTML='<h2 id="decisionTitle">'+esc(title)+'</h2>'+(message?'<p class="sub">'+esc(message)+'</p>':'')
  const finish=key=>{d.onclose=null;d.close();d.remove();resolve(key)}
  for(const [key,text,style='outline',disabled=false] of actions){
   const b=document.createElement('button')
   b.className=style+' full';b.textContent=text;b.disabled=disabled
   b.onclick=()=>finish(key)
   d.append(b)
  }
  d.onclose=()=>finish(d.returnValue)
  document.body.append(d);d.showModal()
 })
}
function goBack(){
 if(root.inert)return
 const decision=document.querySelector('dialog.decision[open]')
 if(decision)return decision.close()
 if($('fileRead')?.open)return $('fileRead').querySelector('button').click()
 if($('releaseDialog')?.open)return $('releaseDialog').close()
 if($('cardDialog')?.open)return $('cardDialog').close()
 if($('quickCard')&&!$('quickCard').hidden)return pdfBooks.hideQuick()
 if($('fileReport')?.open)return imports.back()
 if($('pdfReader')?.open)return pdfBooks.close()
 if($('cardAssistant')?.open)return assistant.close()
 if($('coverPicker')?.open)return $('coverPicker').close()
 if($('shareDialog')?.open)return $('shareDialog').close()
 if(backAction)backAction()
 else if(native)prompt('exit','')
}
function deckTiles(){
 if(!state.decks.length)return ''
 const counts=new Map(state.decks.map(d=>[d.id,new Set()]))
 for(const w of state.words)counts.get(w.deck)?.add(linked.of(w))
 return orderedDecks().map(d=>tile(d.symbol,coverColor(d),(d.pinned?'★ ':'')+d.name,termCount(counts.get(d.id).size),()=>listWords(d.id))).join('')
}
const termCount=n=>n+(n===1?' term':' terms')
function termGroups(words){
 const groups=new Map()
 for(const w of words){
  const key=linked.of(w)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(w)
 }
 return [...groups.values()]
}
function knowledgeCount(words,bar=false){
 const groups=termGroups(words),known=groups.filter(group=>group.every(w=>w.known)).length
 return known+' of '+termCount(groups.length)+' known'+(bar?track(known,groups.length):'')
}
function reviewToday(first){
 const cards=daily()
 if(!cards.length)return home()
 const queue=shuffle(cards.filter(w=>w!==first))
 if(cards.includes(first))queue.unshift(first)
 mode=0;begin(queue,'context',false)
}
function reviewPreview(w){
 const example=!exampleOnly(w)&&rotate(lines(w.example),w.rotation)[0]
 const text=example&&example.length<=90?example:w.term
 const lang=sourceLang(w)
 return '<div class="cue"><span lang="'+lang+'">'+markedTerm(text,w.term)+'</span>'+
  circle('sound',()=>speak(text,lang),'Listen to preview')+'</div>'
}
function homeRow(symbol,title,fn,detail='',id=''){
 return button(icon(symbol,21)+'<span class="grow">'+esc(title)+(detail?'<small>'+esc(detail)+'</small>':'')+'</span>',fn,'homeRow',id?'id="'+id+'"':'')
}
function home(){
 activeDeck=''
 const queue=daily(),n=done().size,count=queue.length,days=streak()
 const sample=state.words.length===samples.length&&state.words.every(w=>deck(w.deck)?.sample&&samples.some(([term])=>term===w.term))
 const title=!state.words.length?'Your first card':!count?(n>=state.goal?'Goal reached':n?'All caught up':'No cards due'):sample?'Sample session':'Today’s review'
 const progress=n?cardCount(n)+' reviewed':''
 const label=!state.words.length?'Add a card':count?(sample?'Try '+count+' sample '+(count===1?'card':'cards'):'Review '+cardCount(count)):sample?'Add your first word':'Practice'
 const action=!state.words.length||(!count&&sample)?()=>editWord():count?()=>reviewToday(queue[0]):()=>setupQuiz()
 const recent=state.decks.find(d=>d.pinned)||personalDeck()
 const next=recent?tile(recent.symbol,coverColor(recent),recent.name,termCount(termGroups(byDeck(recent.id)).length),()=>listWords(recent.id)):
  sample&&count?homeRow('plus','Add your first word',()=>editWord()):''
 const favorites=state.words.filter(w=>w.star).length,missed=state.words.filter(w=>w.miss).length
 const shortcuts=[
  state.inbox.length?inboxButton():'',
  favorites?button(icon('star',19)+' Favorites · '+favorites,()=>listWords('','star'),'link'):'',
  missed?button(icon('bolt',19)+' Missed · '+missed,()=>listWords('','miss'),'link'):''
 ].join('')
 show(`<header class="homeHeader"><span class="mark">${icon('paw',29)}</span><h1 class="brand">VocPuppy</h1>
 ${days?'<span class="chip" aria-label="Streak of '+dayCount(days)+'">'+icon('fire',17,true)+dayCount(days)+'</span>':''}
 ${circle('tune',()=>settings(),'Settings')}</header>
 <div id="updateNotice" role="status" hidden></div>
 <section class="hero">
 <div class="reviewHeading"><h2>${title}</h2>${progress?'<small>'+progress+'</small>':''}</div>
 ${n&&count?track(n,n+count):''}
 <div class="reviewBody"><div class="grow">
 ${count?reviewPreview(queue[0]):!state.words.length?'<p>Save a word with the sentence you found it in.</p>':''}
 ${button(label+icon('go',18),action,'primary')}</div>${puppy()}</div></section>
 <div id="homeNext">${next}</div><div id="readingNext"></div>
 <div class="homeTools">
 ${homeRow('cards','My vocabulary',()=>listWords(),knowledgeCount(state.words))}
 <div id="pdfHome">${homeRow('book','Book library',()=>pdfBooks.library())}</div>
 <div class="capture-home">${homeRow('clipboard','Add from text',()=>{editWord();openReader()})}</div>
 ${homeRow('cap','Grammar',()=>grammarHome())}
 ${homeRow('bulb',aiService.ready()?'Ask Puppy':'Set up Ask Puppy',()=>assistant.discover(),'','askHome')}
 </div>
 ${shortcuts?'<div class="reviewLinks">'+shortcuts+'</div>':''}`,'home',null)
 pdfBooks.summary();updates.render()
}
function books(){
 activeDeck=''
 const hasDecks=state.decks.length>0
 const manage=state.decks.length>1?button('Manage',manageNotebooks,'link','id="manageDecks" aria-label="Manage notebooks"'):''
 show(header('Notebooks',home,manage+(hasDecks?circle('plus',()=>editDeck(),'Create notebook'):''))+
  (hasDecks?tile('check',2,'My vocabulary',knowledgeCount(state.words),()=>listWords()):button('Create notebook',()=>editDeck(),'primary full'))+
  '<div class="notebookTools">'+inboxButton()+
  button('Import CSV files',()=>imports.picker(),'link')+
  (state.decks.length>1&&state.words.some(linked.shared)?button('Repeated terms',()=>linked.check(),'link'):'')+
  '</div>'+deckTiles(),'book')
}
function editDeck(id){
 const d=deck(id)||{name:'',symbol:'book'}
 returnView=id?()=>listWords(id):books
 show(header(id?'Edit notebook':'New notebook',()=> returnView())+
 field('Name','name',d.name,'maxlength="70" placeholder="e.g. Books"')+
 notebookResource(d)+
 coverField(d)+
 `<label class="choiceRow"><input type="checkbox" id="pinDeck" ${d.pinned?'checked':''}>Pin to top</label>`+
 field('Daily review limit','quota',d.quota||'','type="number" min="1" max="999" placeholder="No limit"')+
 button('Save',()=> storeDeck(id||''),'primary full','id="saveDeck"')+(id?button('Delete notebook',()=> removeDeck(id),'danger full'):''),'',returnView)
 refreshSavedFields()
 loadBookLinks(d)
}
async function storeDeck(id){
 const submit=$('saveDeck')
 if(submit.disabled)return
 if(!val('name'))return toast('Enter a name')
 if(val('quota')&&!$('quota').checkValidity())return toast('Enter a limit between 1 and 999')
 submit.disabled=true
 const d=deck(id)||{id:uid()},before={...d},last=state.lastDeck
 if(!id){d.lang=mainLang();d.to=opposite(d.lang)}
 Object.assign(d,{pinned:$('pinDeck').checked,quota:+val('quota'),name:val('name'),...chosenCover()})
 d.origin=val('deckOrigin')
 const bookId=$('deckOrigin').dataset.bookId
 if(bookId)d.bookId=bookId
 else delete d.bookId
 if(!id)state.decks.push(d)
 state.lastDeck=d.id
 if(await save()===false){
  if(id)state.decks[state.decks.indexOf(d)]=before
  else state.decks=state.decks.filter(x=>x!==d)
  state.lastDeck=last
  submit.disabled=false
  return
 }
 if(submit===$('saveDeck'))listWords(d.id)
}
async function removeDeck(id){
 if($('saveDeck').disabled)return
 if(!confirm('Delete “'+deck(id).name+'” and '+cardCount(byDeck(id).length)+'? This cannot be undone.'))return
 const before={decks:state.decks,words:state.words}
 $('saveDeck').disabled=true
 state.decks=state.decks.filter(d=>d.id!==id);state.words=state.words.filter(w=>w.deck!==id);linked.rebuild()
 if(!await save()){
  Object.assign(state,before);linked.rebuild()
  if($('saveDeck'))$('saveDeck').disabled=false
  return
 }
 books()
}
const filters={all:'All',known:'Known',learning:'Learning',repeated:'Repeated',star:'Favorites',miss:'Missed',due:'Due',new:'New',passed:'Last answer correct'}
function filtered(id,f){
 const today=day()
 const test={all:()=>true,repeated:linked.shared,known:w=>w.known,learning:w=>!w.known,star:w=>w.star,miss:w=>w.miss,
  due:w=>!w.known&&w.due<=today,new:w=>!w.known&&!w.last,passed:w=>w.last&&!w.miss}
 return byDeck(id).filter(test[f])
}
function listWords(id='',f='all',query='',scope='all',values={}){
 batch=null;linked.rebuild()
 activeDeck=id;currentFilter=f
 const back=id?books:home
 show(header(deck(id)?.name||'My vocabulary',id?()=> books():()=> home(),id?circle('edit',()=> editDeck(id),'Edit notebook'):'')+
 resourceLink(deck(id))+
 `<div id="listTools"><section class="knowledge"><div id="progress" aria-live="polite"></div>
 <details><summary aria-label="How mastery works">${icon('info',19)}</summary><p>A term is known when all its meanings are mastered.</p></details></section>
 <input type="search" id="query" placeholder="Search vocabulary" aria-label="Search" value="${esc(query)}" data-input="refresh">
 <div class="listFilters"><div class="tabs">${['all','known','learning'].map(k=>button(filters[k],()=> changeFilter(k),k===f?'active':'',`data-filter="${k}" aria-pressed="${k===f}"`)).join('')}</div>
 ${filterMarkup(id,values,scope)}</div>
 <div class="row listActions"><div id="count" role="status" class="grow muted"></div>${button('Select',()=> toggleBatch(),'link','id="batchButton"')}${button(icon('play',16,true)+' Study',()=> studyList(),'primary','id="studyList"')}</div>
 ${batchMarkup()}</div>
 <div class="pad" id="results"></div>
 ${id?button('Import CSV',()=> pickFile(false),'soft full')+
 '<div id="exportTools">'+button('Export CSV',()=>chooseExport(),'outline full')+(native?button('Share vocabulary',()=>shareWords(),'outline full'):'')+'</div>':''}`,'book',back)
 if(id)$('root').querySelector('header h1').insertAdjacentHTML('beforebegin',coverMark(deck(id).symbol,coverColor(deck(id))))
 refresh()
}
function changeFilter(value){
 currentFilter=value
 $('groupFilter').value=['known','learning'].includes(value)?'all':value
 for(const tab of root.querySelectorAll('[data-filter]')){
  const active=tab.dataset.filter===value
  tab.classList.toggle('active',active)
  tab.setAttribute('aria-pressed',String(active))
 }
 refresh()
}
function updateProgress(){
 const all=byDeck(activeDeck)
 $('listTools').hidden=!all.length&&!batch
 if($('exportTools'))$('exportTools').hidden=!all.length
 $('progress').innerHTML=knowledgeCount(all,true)
}
async function setKnown(id,el){
 const w=word(id),before=levelOf(w)
 markLevel(w,el.type==='checkbox'?(el.checked?'mastered':'new'):el.value)
 el.disabled=true
 if(!await linked.persist(new Map([[linked.of(w),levelOf(w)]]))){
  markLevel(w,before);el.value=before;el.checked=w.known;linked.rebuild()
 }
 el.disabled=false
 if(el.isConnected&&$('results')){
  refresh(visibleRows)
  const selector=el.type==='checkbox'?'input':'select'
  const replacement=$('results').querySelector(`[data-word="${id}"] ${selector}`)
  if(replacement)replacement.focus({preventScroll:true})
 }
 else if(el.isConnected&&el.closest('.word')){
  for(const row of document.querySelectorAll('.word[data-word]'))row.outerHTML=wordRow(word(row.dataset.word))
 }
}
function matches(){
 const q=norm(val('query')).replace(/\s+/g,' '),k=val('scope'),v=facets()
 const source=batch&&$('batchSource')?val('batchSource'):activeDeck
 const incomplete=currentFilter==='known'?new Set(byDeck(source).filter(w=>!w.known).map(linked.of)):null
 return filtered(source,currentFilter).filter(w=>
  (!incomplete||!incomplete.has(linked.of(w)))&&
  (!v.filterPos||typeKey(w.pos)===v.filterPos)&&(!v.filterTopic||w.topic===v.filterTopic)&&
  (!v.filterReg||w.register===v.filterReg)&&(!v.filterLevel||levelOf(w)===v.filterLevel)&&
  (!q||(k==='all'?columns:[k]).some(c=>norm(c==='pos'?typeLabel(w.pos):w[c]||'').replace(/\s+/g,' ').includes(q))))
}
function levelPicker(w,number=0){
 const scope=linked.shared(w)?' across notebooks':number?', meaning '+number:''
 return `<select class="rowLevel" aria-label="Level of ${esc(w.term+scope)}" data-change="setKnown" data-id="${w.id}">${options(levels,levelOf(w))}</select>`
}
function termDetails(w,showExamples=false){
 const add=()=>editWord('',day(),{term:w.term,lang:sourceLang(w),deck:activeDeck||w.deck})
 const examples=showExamples?lines(w.example).filter(line=>line!==gloss(w)):[]
 const more=[showExamples&&w.definition&&w.meaning,...examples].filter(Boolean)
 return `<details class="termDetails"><summary aria-label="Details for ${esc(w.term)}">Details</summary>
 ${more.map(line=>'<p>'+esc(line)+'</p>').join('')}
 ${button('+ Add another meaning',add,'link addSense','aria-label="Add another meaning for '+esc(w.term)+'"')}</details>`
}
function groupedRow(cards){
 const first=cards[0],lang=sourceLang(first),shared=linked.shared(first)
 if(cards.length===1&&!shared)return wordRow(first,0,true)
 const meanings=new Map()
 const numbers=cards.map(w=>{
  const key=senseKey(w,lang)
  if(!meanings.has(key))meanings.set(key,meanings.size+1)
  return meanings.get(key)
 })
 const total=meanings.size
 return `<article class="word termGroup">
  <div class="row"><strong class="grow" lang="${lang}">${esc(first.term)}</strong>
  ${button(icon('sound',20),()=>speakWord(first.id),'muted','aria-label="Pronounce"')}</div>
  <small>${languages[lang]} · ${total} ${total===1?'meaning':'meanings'}</small>
  ${shared&&!batch?'<div class="sharedLevel" data-word="'+first.id+'">'+levelPicker(first)+linked.note(first)+'</div>':''}
  ${cards.map((w,i)=>wordRow(w,numbers[i])).join('')}
  ${batch?'':termDetails(first)}
 </article>`
}
function wordRow(w,number=0,withDetails=false){
 const multi=batch&&$('batch'),id=w.id
 const check=multi?`<label class="knownCheck"><input id="pick${id}" type="checkbox" aria-label="Select ${esc(w.term)}" ${batch.has(id)?'checked':''} data-change="pickCard" data-id="${id}"></label>`:''
 const tags=[multi||!activeDeck?deck(w.deck)?.name:'',w.pos?typeLabel(w.pos):'',w.topic,registers[w.register]&&w.register?registers[w.register]:''].filter(Boolean)
 const label=number?'<span class="senseTitle">'+number+'. '+esc(gloss(w))+'</span>':
  '<span lang="'+sourceLang(w)+'">'+esc(w.term)+'</span><small lang="'+glossLang(w)+'">'+esc(gloss(w))+'</small>'
 const examples=number?[w.definition&&w.meaning,w.example!==gloss(w)&&w.example].filter(Boolean).map(t=>'<small class="senseExample">'+esc(t)+'</small>').join(''):''
 const meta=tags.length?'<span class="rowMeta">'+esc(tags.join(' · '))+'</span>':''
 const level=multi||(number&&linked.shared(w))?'':levelPicker(w,number)
 const buttons=multi?'':(number?'':button(icon('sound',20),()=>speakWord(id),'muted','aria-label="Pronounce"'))+button(icon('star',21,!!w.star),el=>favorite(id,el),w.star?'active':'muted',`aria-label="Favorite" aria-pressed="${!!w.star}"`)
 return `<div class="${number?'senseRow':'word'}" data-word="${id}">
  <div class="entryLine">${check}${w.photo?`<img alt="" src="${w.photo}">`:''}
  ${button(label+examples+meta,multi?()=>pickCard(id):()=>editWord(id),'grow')}${buttons}</div>
  ${!number?linked.note(w):''}
  ${level?'<div class="entryActions">'+level+(withDetails?termDetails(w,true):'')+'</div>':''}
 </div>`
}
let visibleRows=50
function refresh(n=50){
 const focus=document.activeElement,owner=focus?.closest('[data-word]')
 const selector=focus?.matches('select')?'select':focus?.matches('input')?'input':focus?.matches('[aria-label="Favorite"]')?'[aria-label="Favorite"]':null
 const special=!['all','known','learning'].includes(currentFilter)
 const active=Object.values(facets()).filter(Boolean).length+Number(special)+Number(val('scope')!=='all')
 $('filterTitle').textContent='Filters'+(active?' ('+active+')':'')+(special?' · '+filters[currentFilter]:'')
 $('query').placeholder=val('scope')==='all'?'Search vocabulary':'Search in '+$('scope').selectedOptions[0].textContent.toLowerCase()
 visibleRows=n;updateProgress()
 const a=matches();if(batch)batchCount(a)
 const groups=termGroups(a)
 $('studyList').disabled=!a.length
 $('batchButton').disabled=!batch&&!a.length
 const narrowed=val('query')||currentFilter!=='all'||active
 $('count').textContent=narrowed?termCount(groups.length):a.length>groups.length?cardCount(a.length):''
 $('results').innerHTML=a.length?groups.slice(0,n).map(groupedRow).join('')+(groups.length>n?button('Show more',()=> refresh(n+50),'soft full'):''):empty($('listTools').hidden?'Tap + to add your first card.':val('query')||active?'No matches found.':currentFilter==='known'?'Choose Mastered under All to see a card here.':currentFilter==='learning'?'You know all the cards!':'No cards here yet.')
 if(owner&&selector)($('results').querySelector(`[data-word="${owner.dataset.word}"] ${selector}`)||$('query')).focus({preventScroll:true})
}
async function favorite(id,el){
 const w=word(id),before=w.star
 el.disabled=true
 w.star=!before
 if(!await save())w.star=before
 el.disabled=false
 el.setAttribute('aria-pressed',String(!!w.star))
 el.innerHTML=icon('star',21,w.star);el.className=w.star?'active':'muted'
 if(el.isConnected&&$('results'))refresh(visibleRows)
}
function answerFields(w){
 return `<label>Examples in context<textarea rows="2" id="example" data-input="renderExampleAudio" placeholder="One sentence per line">${esc(w.example)}</textarea></label>
 <div id="exampleAudio"></div><div id="extraExamples"></div>
 <p class="alsoIn" id="alsoIn" hidden></p><div id="suggestion"></div>
 <label>Definition<textarea rows="2" id="definition" placeholder="Optional with an example">${esc(w.definition||w.meaning)}</textarea></label>`
}
function personalDeck(){
 return deck(activeDeck)||state.decks.find(d=>d.id===state.lastDeck&&!d.sample)||state.decks.find(d=>!d.sample)
}
function editWord(id='',date=day(),seed=null,kind='',onReturn=null,sequence=null){
 cardTools.start(id,sequence)
 if(!sequence)linked.rebuild()
 const preferred=personalDeck()
 const w=word(id)||{date,...seed,deck:seed?.pendingDeck?'':deck(seed?.deck)?.id||preferred?.id||''}
 const back=onReturn||($('query')?listReturn():page==='calendar'?()=>activity(date):home)
 returnView=back
 reader=null
 const personal=!w.deck&&!w.pendingDeck&&state.decks.some(d=>d.sample)
 const newName=w.pendingDeck?.name||(personal?'My words':'')
 const lang=id?sourceLang(w):w.lang||mainLang(),pos=typeKey(w.pos)
 const choices=Object.hasOwn(types,pos)?types:{...types,[pos]:pos}
 show(header(id?'Edit card':kind==='copy'?'Duplicate card':kind==='draft'?'Finish draft':'Add card',()=>cardTools.leave(),
 id?button(icon('cards',17)+' Duplicate',()=>duplicateCard(),'link'):'')+
 (id?'':'<div id="reader" hidden></div>')+
 field('Word or expression','term',w.term,'data-input="termChanged" enterkeyhint="next"')+
 answerFields(w)+
 '<div id="deckPicker" '+(state.decks.length?'':'hidden')+'>'+
 select('Notebook','deck',{...deckNames(),'':'＋ Create notebook'},w.deck,'data-change="changeDeck"')+'</div>'+
 '<div id="newDeck" '+(w.deck?'hidden':'')+'>'+
 field('New notebook name','newName',newName,'placeholder="e.g. Books" maxlength="70"')+
 '</div>'+
 '<div id="wordTools">'+button(icon('bulb',19)+' Card assistant',()=>assistant.open(),'assistantLaunch full')+dictionaryControls()+'</div>'+
 '<div class="grid mastery">'+select('Type','pos',choices,pos,'data-change="type"')+
 select('Level','level',levels,levelOf(w),'data-change="syncLevel"')+'</div>'+
 extraFields(w)+
 '<details class="fold"><summary>Grammar and synonyms</summary>'+savedField('Gender','gender',w.gender)+field('Synonyms','syn',w.syn)+field('Related words','related',w.related)+'</details>'+
 button(icon('plus',17)+' Save and add another meaning',()=> storeWord(id,'sense'),'soft full','id="saveSense"')+
 (id?'':button('Save and select another',()=> storeWord('','reader'),'outline full','id="saveMore" hidden'))+
 (id?cardTools.controls()+button('Delete card',()=> cardTools.remove(id),'danger full'):'')+
 '<div id="editorFooter" class="actionFooter">'+
 (id?'':button('Save draft',()=>saveDraft(),'soft','id="saveDraft"'))+
 button('Save card',()=>storeWord(id),'primary','id="saveWord"')+'</div>','',()=>cardTools.leave())
 mountFooter('editorFooter')
 // Preserve earlier card and draft data without exposing retired fields.
 $('term').legacy=Object.fromEntries(['meaning','notes','attribution','photo','pattern','variants'].filter(k=>k in w).map(k=>[k,w[k]]))
 $('term').originalDefinition=w.definition
 $('term').pendingCover=w.pendingDeck
 $('term').lang=$('example').lang=lang
 $('definition').lang=w.definitionLang||(!w.definition&&w.meaning?opposite(lang):lang)
 $('term').placeholder=lang==='en'?'e.g. take off':'e.g. despegar'
 $('term').dataset.editId=id
 $('term').dataset.initialLevel=levelOf(w)
 if(kind==='pdf')$('term').dataset.pdf='true'
 if(kind==='pdf'||kind==='copy')$('term').dataset.unsaved='true'
 if(kind==='draft')$('term').dataset.draftId=seed.id
 if(kind==='copy')$('term').dataset.copy='true'
 refreshSavedFields()
 $('origin').oninput=()=>{$('origin').dataset.manual='1'}
 if(!id&&!w.origin)defaultSource(deck(w.deck))
 termChanged();renderExampleAudio();cardTools.remember()
}
function syncLevel(){$('term').dataset.manualLevel='1'}
function changeDeck(){
 const d=deck(val('deck'))
 $('newDeck').hidden=!!d
 defaultSource(d)
 suggest()
 if(!d&&!val('newName'))$('newName').focus()
}
function termChanged(){
 $('wordTools').hidden=$('saveSense').hidden=!val('term')
 clearDictionary()
 $('term').remaining=null
 $('extraExamples').replaceChildren()
 suggest()
}
function senseInfo(w,showGloss=true){
 const info=[deck(w.deck)?.name,w.pos&&typeLabel(w.pos)].filter(Boolean)
 return (showGloss?'<b>'+esc(gloss(w))+'</b>':'')+'<small>'+esc(info.join(' · '))+'</small>'+
  (w.example&&w.example!==gloss(w)?'<em>'+esc(w.example)+'</em>':'')
}
function existingMeanings(term,lang){
 if(!term)return ''
 const cards=linked.lookup(term,lang)
 if(!cards.length)return ''
 return '<details open class="existingSenses"><summary>Already saved · '+esc(term)+'</summary>'+
  cards.map(w=>'<div class="savedSense">'+senseInfo(w)+'</div>').join('')+'</details>'
}
function suggest(){
 linked.suggestLevel()
 const found=linked.lookup(val('term'),$('term').lang).filter(w=>w.id!==$('term').dataset.editId)
 const panel=$('suggestion')
 panel.replaceChildren()
 if(!found.length)return
 const details=document.createElement('details')
 details.open=!$('term').dataset.editId
 const count=new Set(found.map(w=>senseKey(w,sourceLang(w)))).size
 details.innerHTML='<summary>'+count+(count===1?' saved meaning':' saved meanings')+'</summary>'
 for(const w of found){
  const label=gloss(w)
  const item=document.createElement('button')
  item.className='link break'
  item.textContent='Fill in · '+label
  item.onclick=()=>{
   $('definition').value=w.definition||w.meaning||''
   $('definition').lang=glossLang(w)
   setType(typeKey(w.pos))
   for(const k of ['syn','example'])if(w[k]&&!val(k))$(k).value=w[k]
   renderExampleAudio();panel.replaceChildren()
  }
  const entry=document.createElement('div')
  entry.className='savedSense'
  entry.innerHTML=senseInfo(w,false)
  entry.prepend(item)
  details.append(entry)
 }
 panel.appendChild(details)
 if(!$('term').dataset.editId){
  panel.insertAdjacentHTML('beforeend',button('+ Add a new meaning',()=>{
   details.open=false
   $('definition').focus()
  },'link'))
 }
}
function setType(value){
 const select=$('pos')
 if(!Array.from(select.options).some(o=>o.value===value))select.add(new Option(value,value))
 select.value=value
}
function shareWords(){
 const text=matches().map(w=>w.term+' · '+gloss(w)).join('\n')
 if(!text)return toast('There are no cards to share')
 if(text.length>100000)return toast('Use Export CSV for large lists')
 prompt('share',text)
}
async function storeWord(id,more=false){
 const editor=$('term'),data=editorData(),draftId=editor.dataset.draftId
 if(!data.term){editor.focus();return toast('Enter a word or expression')}
 if(!data.date){$('sourceFields').open=true;$('date').focus();return toast('Enter a date')}
 if(!gloss(data)){$('example').focus();return toast('Add an example or definition, or save a draft.')}
 if(!data.deck&&!val('newName')){$('newName').focus();return toast('Name your notebook')}
 if($('saveWord').disabled)return
 if(!$('term').dataset.copy&&data.deck&&byDeck(data.deck).some(w=>w.id!==id&&senseKey(w,sourceLang(w))===senseKey(data,data.lang)))
  return toast('This card is already in the notebook')
 $('saveWord').disabled=true
 const previousDeck=state.lastDeck,created=!data.deck
 if(created){
  data.deck=uid()
  state.decks.push({id:data.deck,name:val('newName'),lang:mainLang(),to:opposite(mainLang()),...cardCover()})
 }
 state.lastDeck=data.deck
 const w=word(id)||{id:uid()},before={...w}
 if(!id)state.words.push(w)
 const previousDrafts=state.inbox
 if(draftId)state.inbox=previousDrafts.filter(d=>d.id!==draftId)
 const explicit=$('term').dataset.manualLevel
 Object.assign(w,data)
 const adjustments=explicit?new Map([[linked.of(w),levelOf(w)]]):undefined
 if(!await linked.persist(adjustments)){
  state.inbox=previousDrafts
  state.words=id?state.words.map(x=>x===w?before:x):state.words.filter(x=>x!==w)
  if(created)state.decks=state.decks.filter(d=>d.id!==data.deck)
  state.lastDeck=previousDeck;linked.rebuild()
  if($('saveWord'))$('saveWord').disabled=false
  return
 }
 if(editor!==$('term'))return
 delete $('term').dataset.copy;delete $('term').dataset.draftId;delete $('term').dataset.unsaved
 if(more==='navigate'){$('saveWord').disabled=false;return true}
 if(more)refreshSavedFields()
 if(more==='sense'){
  const remaining=$('term').remaining
  if(id){
   activeDeck=w.deck;editWord('',w.date,{term:w.term,lang:w.lang})
  }else{
   $('deck').innerHTML=options({...deckNames(),'':'＋ Create notebook'},w.deck)
   $('newName').value='';$('newDeck').hidden=true;$('deckPicker').hidden=false
   for(const key of ['definition','example','syn','gender','related'])$(key).value=''
   delete $('term').dataset.manualLevel
   $('term').legacy={};$('definition').lang=w.lang
   $('saveWord').disabled=false
  }
  resetPracticeFields();$('origin').value=w.origin
  setType(typeKey(w.pos));$('pos').dataset.auto='true'
  $('example').suggested=null
  termChanged()
  if(remaining){
   Object.assign($('definitions'),remaining)
   filterDictionary()
  }
  $('term').scrollIntoView({block:'center'})
  cardTools.remember()
  toast('Saved. Add another meaning.')
  return
 }
 if(more==='reader'&&reader){
  $('deck').innerHTML=options({...deckNames(),'':'＋ Create notebook'},w.deck)
  $('newName').value='';$('newDeck').hidden=true;$('deckPicker').hidden=false
  resetAfterReading()
  $('saveWord').disabled=false
 }else if($('term').dataset.pdf)returnView()
 else listWords(w.deck)
 toast('Card saved')
}
function speakWord(id,rev=false){let w=word(id),lang=sourceLang(w);speak(rev?w.meaning:w.term,rev?opposite(lang):lang)}
async function chooseExport(){
 const all=byDeck(activeDeck),results=matches()
 const choice=await chooseAction('Export CSV','CSV files are unencrypted.',[
  ...(results.length===all.length?[]:[['results','Export '+results.length+(results.length===1?' result':' results'),'primary',!results.length]]),
  ['all','Export entire notebook ('+all.length+')','outline',!all.length],['cancel','Cancel','link']])
 if(choice==='results'||choice==='all'){
  const rows=choice==='results'?results:all
  exportData(false,csv(rows.map(w=>({...w,lang:sourceLang(w)}))))
 }
}
let selection=[],mode=0
function studyList(){selection=matches();if(!selection.length)return toast('Select at least one card');setupQuiz('selection')}
function setupQuiz(group='all'){
 const from=group==='selection'&&$('query')?listReturn():home
 returnView=from
 show(header('Study',()=> returnView())+
 '<div class="studySource">'+select('Notebook','source',{'': 'All notebooks',...deckNames()},group==='selection'?activeDeck:'','data-change="changeSource"')+
 select('What to practice','group',{...(group==='selection'?{selection:'Filtered list'}:{}),today:'Daily goal',...filters},group,'data-change="quizCount"')+'</div>'+
 heading('Study mode')+'<div class="modes">'+
 modes.map((m,i)=>button(m,()=>chooseMode(i),'modeChoice',`id="mode${i}"`)).join('')+
 '<p class="sub" id="studyHint"></p></div><div class="grid studySettings">'+
 select('Show first','reverse',{context:'Term',recall:'Answer'},'context','data-change="quizCount"')+
 select('Number of cards','limit',{0:'All',5:'5 cards',10:'10 cards',20:'20 cards',50:'50 cards'},0,'data-change="quizCount"')+
 '<label class="choiceRow"><input type="checkbox" id="random" checked>Shuffle</label><label class="choiceRow"><input type="checkbox" id="auto">Read aloud</label></div>'+
 '<div class="actionFooter" id="studyFooter"><div id="amount" class="grow" role="status"></div>'+
 button('Use flashcards',()=>{ $('reverse').value='context';chooseMode(0);$('startSession').focus() },'link','id="fallbackMode" hidden')+
 button('Start '+icon('go',18),()=>startQuiz(),'primary','id="startSession" aria-describedby="amount"')+'</div>','cards',from)
 mountFooter('studyFooter')
 chooseMode(mode)
}
function chooseMode(i){
 mode=i
 for(let k=0;k<modes.length;k++){
  const item=$('mode'+k)
  if(k===i){
   item.after($('studyHint'))
   item.setAttribute('aria-describedby','studyHint')
  }else item.removeAttribute('aria-describedby')
  item.setAttribute('aria-pressed',String(k===i))
 }
 const fixed=i===2||i>=SHADOW
 $('reverse').parentElement.hidden=$('auto').parentElement.hidden=fixed
 $('auto').disabled=fixed
 if(fixed)$('reverse').value='context'
 quizCount()
}
function changeSource(){
 if(val('group')==='selection')$('group').value='all'
 quizCount()
}
function quizGroup(unrestricted=false){
 const id=val('source'),g=val('group')
 if(g==='selection')return selection
 if(g==='today')return unrestricted?daily(id):daily(id,eligible)
 return filtered(id,g)
}
function quizPool(){
 return mode<SITUATION?quizGroup():quizGroup().filter(eligible)
}
function quizCount(){
 const n=val('group')==='all'&&!val('source')&&mode<SITUATION?state.words.length:quizPool().length
 const total=Math.min(n,+val('limit')||n)
 const canSwitch=!n&&mode>=SITUATION&&quizGroup(true).length>0
 $('fallbackMode').hidden=!canSwitch
 $('startSession').hidden=canSwitch
 $('startSession').disabled=!n
 $('amount').textContent=n?(total<n?total+' of '+cardCount(n):cardCount(total)+' available'):
  canSwitch?'No cards here have a situation.':'No cards in this group.'
 $('studyHint').textContent=practiceHints[mode]
}
function shuffle(a){
 a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a
}
function startQuiz(){
 let a=quizPool()
 const kind=val('reverse')
 if(!a.length)return toast(mode>=SITUATION?'Add content for this mode or choose another group':'No cards left in this group')
 if($('random').checked)a=shuffle(a)
 a=a.slice(0,+val('limit')||a.length)
 begin(a,kind,!$('auto').disabled&&$('auto').checked)
}
function studyPair(w,kind){
 const lang=sourceLang(w),otherLang=glossLang(w)
 const reverse=kind==='recall'&&mode!==2
 const other=exampleOnly(w)?rotate(lines(w.example),w.rotation)[0]:gloss(w)
 return reverse?{front:other,back:w.term,frontLang:otherLang,backLang:lang,reverse}:
  {front:w.term,back:other,frontLang:lang,backLang:otherLang,reverse}
}
function distractors(w,kind){
 // Only the visible question needs alternatives. Start at a random point and
 // stop at three valid answers, even for an unbounded study session.
 const pair=studyPair(w,kind),answers=new Map(),n=state.words.length
 const start=Math.floor(Math.random()*n),front=norm(pair.front),back=norm(pair.back)
 for(let i=0;i<n&&answers.size<3;i++){
  const x=state.words[(start+i)%n]
  if(x===w)continue
  const alt=studyPair(x,kind)
  if(alt.backLang!==pair.backLang||norm(alt.back)===back)continue
  if(norm(alt.front)===front&&
   (kind!=='context'||exampleOnly(w)||exampleOnly(x)||!w.example||!x.example||norm(w.example)===norm(x.example)))continue
  answers.set(norm(alt.back),alt.back)
 }
 return [...answers.values()]
}
function speakSide(answer=false){
 const pair=studyPair(quiz.a[quiz.i],quiz.lang)
 speak(answer?pair.back:pair.front,answer?pair.backLang:pair.frontLang)
}
function info(w,showExamples=true){
 const credits=[w.notes,w.attribution].filter(Boolean).join(' — ').split(' — ').map(note=>note.startsWith('Wiktionary · FreeDictionaryAPI.com · CC BY-SA 4.0 · https://en.wiktionary.org/wiki/')?
  '<details class="sourceNote"><summary>Wiktionary · CC BY-SA 4.0</summary>'+esc(note)+'</details>':'').join('')
 return (exampleOnly(w)?exampleBlock(w,true):showExamples?exampleBlock(w):'')+
  ['gender','syn','related'].filter(k=>w[k]).map(k=>'<p>'+esc(w[k])+'</p>').join('')+credits+
  (w.definition?tuckedTranslation(w):'')+
  (w.origin?'<small class="sourceNote">Source · '+esc(w.origin)+'</small>':'')
}
function begin(a,lang,auto){quiz={a,lang,auto,i:0,wrong:[],flipped:false,paused:false};question()}
function leaveQuiz(){
 if(quiz.saving)return
 if(quiz.checked&&!quiz.recorded)return confirm('This answer has not been saved. Leave without saving it?')&&home()
 if(!quiz.i||confirm('Leave the session? Your answers will be saved.'))home()
}
// Multiple choice can fall back to a self-graded card when there are no distractors.
const isFlashcard=q=>mode===0||(mode===1&&(q.flipped||q.choices.length<2))
function undoButton(q){
 return q.undo?button(icon('undo',18)+' Undo',undoGrade,'link','id="undoGrade" title="Undo last grade"'):''
}
async function undoGrade(el){
 const q=quiz,last=q.undo
 if(!last||q.saving||q.checked||!el.isConnected)return
 const {w,before,index,event,session}=last
 if(state.events.at(-1)!==event||(session&&state.sessions.at(-1)!==session))return
 q.saving=true
 root.inert=true
 const graded=reviewState(w)
 restoreReview(w,before)
 state.events.pop()
 if(session)state.sessions.pop()
 // Commit the restored card and history together, clearing any pending review journal.
 const saved=await save()
 root.inert=false
 q.saving=false
 if(!saved){
  restoreReview(w,graded)
  state.events.push(event)
  if(session)state.sessions.push(session)
  el.focus()
  return
 }
 if(!event.ok)q.wrong.pop()
 q.undo=null
 q.i=index
 q.flipped=true
 if(quiz===q&&el.isConnected)question()
}
function question(){
 const q=quiz,w=q.a[q.i]
 if(!w)return finish()
 if(mode>=SHADOW)return speakingQuestion(w)
 const {front,back:answer,frontLang,backLang}=studyPair(w,q.lang)
 const contextual=q.lang==='context'&&mode!==2&&!exampleOnly(w)
 let body='',under=''
 if(mode===1&&!q.flipped){
 q.choices=shuffle([answer,...distractors(w,q.lang)])
 under=q.choices.map((s,i)=>button(esc(s),()=> checkAnswer(i),'outline full break',`id="ans${i}" lang="${backLang}"`)).join('')
 }
 if(mode===2)under=field('Type what you hear','typed','','autocomplete="off" autocapitalize="off" spellcheck="false" data-keydown="answer"')+button('Check',()=> checkAnswer(),'primary full')
 const flash=isFlashcard(q)
 if(flash)under=q.flipped?'<div class="grid">'+button(icon('close')+' Review',()=> rate(false),'soft')+button(icon('check')+' Got it',()=> rate(true),'primary')+'</div>':button('Show answer',()=> flip(),'primary full')
 if(mode===3)under='<div class="row">'+button(icon(q.paused?'play':'pause')+(q.paused?' Resume':' Pause'),()=> pausePlay(),'soft grow')+button('Next',()=> rate(null),'primary grow')+'</div>'
 if(mode===1&&flash)under='<p class="sub">No distinct choices for this card. Review it as a flashcard.</p>'+under
 body=`${header(modes[mode],()=> leaveQuiz(),undoButton(q)+button(icon('star',23,w.star),el=> favorite(w.id,el),w.star?'active':'muted',`aria-label="Favorite" aria-pressed="${!!w.star}"`))}
 <div class="row sub"><small class="grow">${esc(deck(w.deck).name)}</small><b>${q.i+1} / ${q.a.length}</b></div>${track(q.i,q.a.length)}
 <div class="box center card" id="card">
 ${w.photo&&mode!==2?`<img class="preview" alt="Visual hint" src="${w.photo}">`:''}
 ${w.pos?'<span class="kind">'+esc(typeLabel(w.pos))+'</span>':''}
 <div class="spokenLine">${mode===2?'<p>Listen to the term</p>':'<h1 lang="'+frontLang+'" class="'+(front.length>45?'longText':'')+'">'+esc(front)+'</h1>'}
 ${circle('sound',()=>speakSide(),'Listen')}</div>
 ${contextual?exampleBlock(w):''}
 ${q.flipped?'<div class="spokenLine"><h2 lang="'+backLang+'">'+esc(answer)+'</h2>'+circle('sound',()=>speakSide(true),'Play answer')+'</div>'+info(w,!contextual):''}</div><div id="answer">${under}</div>`
 show(body,'',leaveQuiz)
 if(flash){
 if(!q.flipped)$('card').onclick=ev=>{if(!ev.target.closest('button,details,summary'))flip()}
 else{let x;$('card').ontouchstart=e=>x=e.touches[0].clientX;$('card').ontouchend=e=>{let dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>55)rate(dx>0)}}
 }
 if(!q.paused&&(q.auto||mode===2))speakSide(q.flipped)
 if(mode===3&&!q.paused)timer=setTimeout(()=>q.flipped?rate(null):flip(),state.delay*1000)
}
function pausePlay(){quiz.paused=!quiz.paused;question()}
function flip(){quiz.flipped=true;question()}
function checkAnswer(i){
 const q=quiz,w=q.a[q.i],pair=studyPair(w,q.lang),correct=mode===2?pair.front:pair.back
 if(q.checked)return
 let given=mode===2?val('typed'):q.choices[i]
 if(!given)return toast('Enter your answer')
 const ok=norm(given)===norm(correct);q.checked=true
 $('undoGrade')?.remove()
 const diff=mode===2&&!ok?Array.from(given).map((c,j)=>norm(c)===norm(Array.from(correct)[j]||'')?esc(c):'<mark class="bad">'+esc(c)+'</mark>').join(''):''
 $('answer').innerHTML=`<div tabindex="-1" id="feedback" class="box break ${ok?'good':'bad'}"><b>${ok?'Correct!':'Review again'}</b><div>${diff||(!ok?esc(given):'')}</div><h3>${esc(correct)}</h3>${mode===2?esc(pair.back):''}</div>${info(w,mode===2||q.lang!=='context')}${button('Continue',()=> rate(ok),'primary full')}`
 $('feedback').focus()
 recordReview(ok)
}
async function recordReview(ok){
 const q=quiz,w=q.a[q.i],date=day()
 if(q.saving||q.recorded)return
 q.saving=true
 const before=reviewState(w),index=q.i,answer=$('answer')
 if(answer)answer.querySelectorAll('button').forEach(b=>b.disabled=true)
 w.rotation=((w.rotation||0)+(mode===SHADOW?q.line:0)+1)%1000000
 const event=ok===null?undefined:{id:w.id,date,ok}
 if(event){review(w,ok,date);state.events.push(event)}
 const saved=await saveReview(w,event)
 if(!saved){
  restoreReview(w,before)
  if(event)state.events.splice(state.events.indexOf(event),1)
 }else{
  if(ok===false)q.wrong.push(w)
  q.undo=isFlashcard(q)&&event?{w,before,index,event}:null
  q.recorded=true
 }
 q.saving=false
 if(answer)answer.querySelectorAll('button').forEach(b=>b.disabled=false)
 return saved&&quiz===q&&index===q.i
}
async function rate(ok){
 const q=quiz
 if(q.saving)return
 pauseShadow();stopSound()
 if(!q.recorded&&!await recordReview(ok))return
 q.i++;q.variant=0;q.flipped=false;q.checked=false;q.recorded=false;question()
}
async function finish(){
 const q=quiz,n=q.a.length,score=n-q.wrong.length,screen=root.firstElementChild
 if(q.saving)return
 q.saving=true
 const session={date:day(),n,score:mode===3?0:score,mode}
 state.sessions.push(session)
 const saved=await save()
 q.saving=false
 if(!saved)state.sessions.pop()
 else if(q.undo)q.undo.session=session
 if(quiz!==q||screen!==root.firstElementChild)return
 if(!saved){
  show('<h1>Answers saved</h1><p class="sub">Could not save the session summary.</p>'+undoButton(q)+button('Retry',()=> finish(),'primary full')+button('Back home',()=> home(),'outline full'))
  return
 }
 show(`<div class="center">${puppy()}<h1>Session complete!</h1>
 <h2>${mode===3?cardCount(n)+' viewed':score+' of '+n+' correct'}</h2>${mode===3?'<p class="sub">Auto-play does not count toward your goal.</p>':''}
 ${undoButton(q)}
 ${q.wrong.length?button('Retry missed cards',()=> begin(quiz.wrong,quiz.lang,quiz.auto),'primary full'):''}
 ${button('Another session',()=> setupQuiz(),'soft full')}${button('Back home',()=> home(),'outline full')}</div>`+q.wrong.map(w=>'<div class="box break">'+esc(w.term)+' · '+esc(gloss(w))+'</div>').join(''))
}
function moreActivity(date,start){
 const words=state.words.filter(w=>w.date===date)
 const more=$('moreActivity')
 more.insertAdjacentHTML('beforebegin',words.slice(start,start+50).map(w=>wordRow(w)).join(''))
 more.hidden=start+50>=words.length
 more.dataset.start=start+50
}
function activity(date=day()){
 activeDeck=''
 const d=new Date(date+'T12:00:00'),month=d.getMonth(),year=d.getFullYear(),first=new Date(year,month,1),offset=(first.getDay()+6)%7,total=new Date(year,month+1,0).getDate()
 const a=state.events,b=a.filter(e=>e.date===date),words=state.words.filter(w=>w.date===date),sessions=state.sessions.filter(s=>s.date===date)
 const marks=new Set([...state.words,...a,...state.sessions].map(w=>w.date))
 const days=streak()
 const summary=a.length?[days?dayCount(days)+' in a row':'',Math.round(a.filter(e=>e.ok).length*100/a.length)+'% overall accuracy'].filter(Boolean).join(' · '):'No reviews yet'
 show(header('Activity')+
 '<div class="box"><div class="row sub">'+circle('back',()=> activity(day(new Date(year,month-1,1))),'Previous month')+'<b class="grow center">'+d.toLocaleDateString('en-GB',{month:'long',year:'numeric'})+'</b>'+circle('go',()=> activity(day(new Date(year,month+1,1))),'Next month')+'</div>'+
 '<div class="cal">'+[...'MTWTFSS'].map(t=>'<small>'+t+'</small>').join('')+'<span></span>'.repeat(offset)+
 Array.from({length:total},(_,i)=>{let key=shift(day(first),i);return button(i+1,()=> activity(key),(key===date?'chosen ':'')+(marks.has(key)?'dot':''))}).join('')+'</div></div>'+
 '<p class="activitySummary">'+summary+'</p>'+
 heading(d.toLocaleDateString('en-GB',{day:'numeric',month:'long'}),date===day()?'':button('Today',()=>activity(),'link'))+
 (b.length?'<p class="sub">'+cardCount(new Set(b.map(e=>e.id)).size)+' studied · '+b.filter(e=>e.ok).length+' of '+b.length+' correct</p>':a.length?'<p class="sub">No reviews on this day.</p>':'')+
 sessions.map(s=>'<div class="box">'+(modes[s.mode]||'Practice')+' · '+(s.mode===3?s.n+' viewed':s.score+' of '+s.n+' correct')+'</div>').join('')+
 heading('Cards added',date===day()?'':button(icon('plus',18)+' Add',()=>editWord('',date),'link'))+(words.slice(0,50).map(w=>wordRow(w)).join('')||empty('No cards were added.'))+
 (words.length>50?button('Show more',el=> moreActivity(date,+el.dataset.start),'soft full','id="moreActivity" data-start="50"'):''),'calendar')
}
function applyDeviceSettings(request=false){
 if(!native)return
 prompt('automatic',String(state.autoUpdates!==false))
 prompt('alarm',JSON.stringify({time:state.alarm||'',request}))
 syncWidget()
}
function reminderStatus(){
 if(!$('reminderStatus'))return
 $('reminderStatus').textContent=prompt('reminderStatus','')||'Reminders are off.'
}
function feedback(){
 const url='https://github.com/'+updates.repo+'/issues/new'
 try{
  if(native){
   if(prompt('feedback','')==='opened')return
  }else{
   const tab=window.open('','_blank')
   if(tab){tab.opener=null;tab.location.replace(url);return}
  }
 }catch{}
 const help=$('feedbackHelp')
 help.hidden=false
 $('feedbackUrl').value=url
 $('feedbackUrl').select()
}
function settings(){
 activeDeck=''
 show(header('Settings')+`<section class="settingsForm">
 ${select('Main language','mainLang',languages,mainLang())}
 <p class="sub">Applies to new content only.</p>
 <div class="grid preferences">${field('Daily card goal','goal',state.goal,'type="number" min="1" max="999" aria-describedby="goalError"')}
 ${select('Speech speed','speed',{'0.6':'Very slow','0.8':'Slow',1:'Normal','1.2':'Fast'},state.rate)}
 </div><p role="alert" id="goalError"></p>
 ${select('Auto-play per side','delay',{1:'1 second',2:'2 seconds',3:'3 seconds',5:'5 seconds',8:'8 seconds'},state.delay)}
 <label class="choiceRow"><input type="checkbox" id="dark" ${state.dark?'checked':''}>Dark mode</label>
 ${native?field('Daily reminder','alarm',state.alarm||'','type="time"')+
 '<p class="sub" id="reminderStatus" role="status"></p><p class="sub">Clear the time to turn reminders off.</p>'+
 '<label class="choiceRow"><input type="checkbox" id="previews" '+(state.previews?'checked':'')+'>Show words and answers in reminders and the widget</label>'+
 '<p class="sub">People nearby may see previews.</p>':''}
 <label class="choiceRow"><input type="checkbox" id="autoUpdates" ${state.autoUpdates===false?'':'checked'}>Automatically check for updates</label>
 <p class="sub">Only request metadata goes to GitHub.</p>
 ${button('Save settings',()=> saveSettings(),'primary full','id="saveSettings"')}</section>
 <div class="settingLinks">
 ${homeRow('bulb','AI providers',()=>assistant.settingsDialog(),aiService.summary(),'aiSettingsTile')}
 ${button(icon('feedback',21)+'<span class="grow">Give feedback<small>Opens GitHub. Submitted issues are public.</small></span>'+icon('external',18),feedback,'homeRow','id="feedbackButton"')}
 <div id="feedbackHelp" hidden><label>Couldn’t open GitHub. Copy this link into a browser.
 <input id="feedbackUrl" readonly></label></div></div>
 ${heading('App updates')}
 <section id="updateSettings"></section>
 ${heading('Data and backups')}
 <p class="sub">Keep unencrypted JSON backups private. Copy books separately. Restore limit is 64 MB.</p>
 ${button('Export full backup',()=> exportData(true),'outline full')}${button('Restore backup',()=> pickFile(true),'outline full')}
 ${hasSnapshot?button('Export pre-update backup',()=> exportPrevious(),'outline full'):''}
`,'',home)
 $('goal').oninput=()=>{$('goal').removeAttribute('aria-invalid');$('goalError').textContent=''}
 reminderStatus();updates.render()
}
async function saveSettings(){
 const goal=Number(val('goal'))
 if(!Number.isInteger(goal)||goal<1||goal>999){
  $('goalError').textContent='Choose a daily goal from 1 to 999 cards.'
  $('goal').setAttribute('aria-invalid','true')
  $('goal').focus()
  return
 }
 const submit=$('saveSettings')
 if(submit.disabled)return
 submit.disabled=true
 const previous=state
 state={...state,mainLang:val('mainLang'),goal,rate:+val('speed'),delay:+val('delay'),dark:$('dark').checked,autoUpdates:$('autoUpdates').checked}
 if(native)Object.assign(state,{alarm:val('alarm'),previews:$('previews').checked})
 if(!await save()){state=previous;submit.disabled=false;return}
 applyDeviceSettings(true)
 if(submit.isConnected){home();toast('Settings saved')}
}
function exportData(full,original,prefix=''){
 if(!full&&original===undefined)return chooseExport()
 const text=original??JSON.stringify(state),name='VocPuppy-'+prefix+day()+(full?'.json':'.csv')
 if(full&&new Blob([text]).size>64*1024*1024&&!confirm('This backup exceeds the 64 MB restore limit. Keep the file for recovery and reduce photo sizes before moving your library. Export anyway?'))return
 if(native){
 prompt('file',name)
 for(let i=0;i<text.length;i+=120000)prompt('chunk',text.slice(i,i+120000))
 prompt('save','');return
 }
 let a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([text],{type:full?'application/json':'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function pickFile(full){
 const input=document.createElement('input');input.type='file';input.accept=full?'.json,application/json':'.csv,text/csv,text/plain'
 input.onchange=async()=>{
 if(!input.files.length)return
 try{
 const text=await imports.readFile(input.files[0],full)
 if(text===null)return
 if(full){
 const parsed=JSON.parse(text),obj=restore(text,parsed)
 if(parsed.version===1&&!confirm('Import English and Spanish cards? Original collections and other languages will be skipped.'))return
 const counts=x=>x.decks.length+' notebooks · '+cardCount(x.words.length)+' · '+x.inbox.length+' drafts · '+(x.grammar?.length||0)+' personalized lessons'
 const action=await chooseAction('Replace your library?',
  'Current — '+counts(state)+'\nBackup — '+counts(obj)+'\n\nBooks stay on this device. Word previews will be off. '+(obj.alarm?'Reminder time will change to '+obj.alarm+'.':'Reminders will be off.'),
  [['cancel','Cancel'],['backup','Back up first','soft'],['restore','Replace library','danger']])
 if(action==='backup'){exportData(true);return}
 if(action!=='restore')return
 obj.previews=false
 obj.autoUpdates=state.autoUpdates!==false
 const previous=state;state=obj;updateSampleText(state);linked.reconcile()
 if(await save()===false){state=previous;linked.rebuild();return}
 applyDeviceSettings();home();toast('Backup restored')
 }else{
 const id=activeDeck,a=parseCsv(text)
 if(a.some(w=>w.lang&&!Object.hasOwn(languages,w.lang)))throw Error('Use en or es in the lang column')
 if(await chooseAction('Import CSV?',cardCount(a.length)+' to check for duplicates in '+deck(id).name+'.',[
  ['cancel','Cancel'],['import','Import cards','primary']])!=='import')return
 for(const w of a)w.lang||=mainLang()
 const key=w=>senseKey(w,sourceLang(w))
 const known=new Set(byDeck(id).map(key))
 let n=0
 for(let w of a){let k=key(w);if(!known.has(k)){known.add(k);state.words.push({...w,id:uid(),deck:id});n++}}
 if(!await linked.persist()){state.words.splice(state.words.length-n,n);linked.rebuild();return}
 listWords(id);toast(cardCount(n)+' imported')
 }
 }catch(e){toast(e.publicMessage||(full?'Invalid backup':e.message))}
 }
 input.click()
}
// The same controls can be re-rendered without losing their input behavior.
const controls={
 refresh:()=>refresh(),termChanged,renderExampleAudio,showLessons,
 syncLevel,changeDeck,
 changeSource,quizCount,changeShadowSettings,batchOptions,chooseSaved,
 type:el=>{delete el.dataset.auto;filterDictionary()},
 changeFilter:el=>changeFilter(el.value),assistant:()=>assistant.preview(),
 setKnown:el=>setKnown(el.dataset.id,el),pickCard:el=>pickCard(el.dataset.id),
 shelf:el=>{pdfBooks.importFiles([...el.files]);el.value=''}
}
for(const type of ['change','input'])document.addEventListener(type,event=>{
 const el=event.target,key=el.dataset?.[type]
 if(Object.hasOwn(controls,key))controls[key](el)
})
document.addEventListener('click',event=>{
 const book=event.target.closest('[data-click="book"]')
 if(book)pdfBooks.open(book.closest('article').dataset.id)
})
document.addEventListener('keydown',event=>{
 if(event.target.id==='term'&&event.key==='Enter'&&!event.isComposing){event.preventDefault();$('example').focus()}
 if(event.target.dataset?.keydown==='answer'&&event.key==='Enter'&&!event.isComposing){event.preventDefault();checkAnswer()}
})
document.addEventListener('submit',event=>{
 event.preventDefault()
 if(event.target.dataset.submit==='page')pdfBooks.jump()
 else if(event.target.dataset.submit==='findPassage')findPassage()
})
// Android WebView scales glyphs without changing the layout viewport.
const textProbe=document.createElement('span')
textProbe.className='textProbe';textProbe.textContent='M';textProbe.setAttribute('aria-hidden','true')
document.body.append(textProbe)
function adaptText(){
 const factor=textProbe.getBoundingClientRect().height/16
 document.body.classList.toggle('largeText',factor>1.18)
 document.body.classList.toggle('veryLarge',factor>1.65||factor>1.18&&innerWidth<370)
}
new ResizeObserver(adaptText).observe(textProbe)
window.addEventListener('resize',adaptText)
adaptText()
boot()
