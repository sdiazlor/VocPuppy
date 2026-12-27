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
const native=location.search==='?android',modes=['Flashcards','Multiple choice','Dictation','Auto-play','Shadowing','What would you say?','Patterns']
let db,state,timer,toastTimer,backAction,quiz,photo,activeDeck='',currentFilter='all',page='home',returnView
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
   if(!('situation' in w)&&!('pattern' in w)&&w.definition===sample[4]){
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
function daily(id='',translatedOnly=false,include=()=>true){
 const seen=done()
 const today=day(),limits=new Map(state.decks.map(d=>[d.id,d.quota||Infinity]))
 for(const w of state.words)if(seen.has(w.id))limits.set(w.deck,limits.get(w.deck)-1)
 const pool=byDeck(id).filter(w=>include(w)&&(!translatedOnly||w.meaning)&&!w.known&&!seen.has(w.id)&&w.date<=today&&(!w.due||w.due<=today)).sort((a,b)=>(a.due||'z').localeCompare(b.due||'z'))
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
  d.innerHTML='<h2 id="decisionTitle">'+esc(title)+'</h2><p class="sub">'+esc(message)+'</p>'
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
 if(!state.decks.length)return button('Create my first notebook',()=> editDeck(),'outline full')
 const counts=new Map(state.decks.map(d=>[d.id,new Set()]))
 for(const w of state.words)counts.get(w.deck)?.add(linked.of(w))
 return orderedDecks().map(d=>tile(d.symbol,coverColor(d),(d.pinned?'★ ':'')+d.name,termCount(counts.get(d.id).size)+' · '+directions[d.lang],()=>listWords(d.id))).join('')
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
function reviewToday(){
 const cards=daily()
 if(!cards.length)return home()
 mode=0;begin(shuffle(cards),'context',false)
}
function homeRow(symbol,title,fn,detail='',id=''){
 return button(icon(symbol,21)+'<span class="grow">'+esc(title)+(detail?'<small>'+esc(detail)+'</small>':'')+'</span>',fn,'homeRow',id?'id="'+id+'"':'')
}
function home(){
 activeDeck=''
 const n=done().size,count=daily().length,days=streak()
 const sample=state.words.length===samples.length&&state.words.every(w=>deck(w.deck)?.sample&&samples.some(([term])=>term===w.term))
 const target=n+count||state.goal
 const label=!state.words.length?'Add a card':count?(sample?'Try '+count+' sample '+(count===1?'card':'cards'):'Review '+cardCount(count)):sample?'Add your first word':'Practice'
 const action=!state.words.length||(!count&&sample)?()=>editWord():count?reviewToday:()=>setupQuiz()
 const recent=state.decks.find(d=>d.pinned)||personalDeck()
 const next=recent?tile(recent.symbol,coverColor(recent),recent.name,termCount(termGroups(byDeck(recent.id)).length)+' · '+directions[recent.lang],()=>listWords(recent.id)):
  sample&&count?homeRow('plus','Add your first word',()=>editWord()):''
 const goal=!count&&n?'Reviewed '+cardCount(n)+' today':sample?'':'Daily goal · '+cardCount(state.goal)
 show(`<header class="homeHeader"><span class="mark">${icon('paw',29)}</span><h1 class="brand">VocPuppy</h1>
 ${days?'<span class="chip" aria-label="Streak of '+dayCount(days)+'">'+icon('fire',17,true)+dayCount(days)+'</span>':''}
 ${circle('tune',()=>settings(),'Settings')}</header>
 <div id="updateNotice" role="status" hidden></div>
 <section class="hero"><b>${n>=state.goal?'Goal reached!':!count&&n?'All caught up!':sample?'Sample session':'Today’s review'}</b><h1>${n} <span>of ${cardCount(target)}</span></h1>${track(n,target)}
 ${button(label+icon('go',18),action,'primary')}${puppy()}</section>
 <div class="todayTools"><span>${goal}</span>${button('Study options',()=>setupQuiz(count?'today':'all'),'link')}</div>
 <div id="homeNext">${next}</div>
 <div class="homeTools">
 ${homeRow('cards','My vocabulary',()=>listWords(),knowledgeCount(state.words))}
 <div id="pdfHome">${homeRow('book','Book library',()=>pdfBooks.library())}</div>
 <div class="capture-home">${homeRow('clipboard','Add from text',()=>{editWord();openReader()})}</div>
 ${homeRow('cap','Grammar',()=>grammarHome())}
 ${homeRow('bulb',aiService.ready()?'Ask Puppy':'Set up Ask Puppy',()=>assistant.discover(),'','askHome')}
 </div>
 ${heading('Quick review',inboxButton())}
 <div class="reviewLinks">${button(icon('star',19)+' Favorites · '+state.words.filter(w=>w.star).length,()=>listWords('','star'),'link')}
 ${button(icon('bolt',19)+' Missed · '+state.words.filter(w=>w.miss).length,()=>listWords('','miss'),'link')}</div>`,'home',null)
 pdfBooks.summary();updates.render()
}
function books(){
 activeDeck=''
 show(header('Notebooks',()=> home(),circle('plus',()=> editDeck(),'Create notebook'))+tile('check',2,'My vocabulary',knowledgeCount(state.words),()=> listWords())+(state.decks.length?button(icon('stack',18)+' Manage notebooks',manageNotebooks,'soft full','id="manageDecks"'):'')+'<div class="grid notebookTools">'+button(icon('plus',18)+' Import CSV files',()=> imports.picker(),'soft')+button(icon('stack',18)+' Repeated terms',()=> linked.check(),'outline')+'</div>'+heading('My notebooks',inboxButton())+deckTiles()+button('Import CSV or restore a backup',()=> settings(),'link full'),'book')
}
function editDeck(id){
 const d=deck(id)||{name:'',lang:'en',to:'es',symbol:'book'}
 returnView=id?()=>listWords(id):books
 show(header(id?'Edit notebook':'New notebook',()=> returnView())+
 field('Name','name',d.name,'maxlength="70" placeholder="e.g. Books"')+
 select('Default direction','lang',directions,d.lang)+
 notebookResource(d)+
 coverField(d)+
 `<label class="choiceRow"><input type="checkbox" id="pinDeck" ${d.pinned?'checked':''}>Pin notebook to the top</label>`+
 field('Daily card limit','quota',d.quota||'','type="number" min="1" max="999" placeholder="No limit"')+
 '<p class="sub">This limit applies to your daily goal. You can always practice more in Study.</p>'+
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
 const inherited=id?byDeck(id).filter(w=>!w.lang):[]
 for(const w of inherited)w.lang=sourceLang(w)
 Object.assign(d,{pinned:$('pinDeck').checked,quota:+val('quota'),name:val('name'),lang:val('lang'),to:opposite(val('lang')),...chosenCover()})
 const bookId=val('deckBook')
 if(bookId){
  if(bookId!==d.bookId)d.origin=$('deckBook').selectedOptions[0].textContent
  d.bookId=bookId
 }else{
  delete d.bookId
  d.origin=val('deckOrigin')
 }
 if(!id)state.decks.push(d)
 state.lastDeck=d.id
 if(await save()===false){
  if(id)state.decks[state.decks.indexOf(d)]=before
  else state.decks=state.decks.filter(x=>x!==d)
  for(const w of inherited)delete w.lang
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
 `<section class="knowledge"><div id="progress" aria-live="polite"></div>
 <details><summary aria-label="How mastery works">${icon('info',19)}</summary><p>A term is known when all its meanings are mastered.</p></details></section>
 <div class="row"><input type="search" id="query" placeholder="Search words, tags…" aria-label="Search" value="${esc(query)}" data-input="refresh">
 <select style="width:112px" aria-label="Search field" id="scope" data-change="refresh">${options({all:'All',term:'Word',definition:'Definition',pos:'Type',meaning:'Translation',tags:'Tag',example:'Example',origin:'Source',situation:'Situation',pattern:'Pattern'},scope)}</select></div>
 <div class="listFilters"><div class="tabs">${['all','known','learning'].map(k=>button(filters[k],()=> changeFilter(k),k===f?'active':'',`data-filter="${k}" aria-pressed="${k===f}"`)).join('')}</div>
 ${filterMarkup(id,values)}</div>
 <div class="row listActions"><div id="count" role="status" class="grow muted"></div>${button('Select',()=> toggleBatch(),'link','id="batchButton"')}${button(icon('play',16,true)+' Study',()=> studyList(),'primary','id="studyList"')}</div>
 ${batchMarkup()}
 <div class="pad" id="results"></div>
 ${id?button('Import CSV',()=> pickFile(false),'soft full')+button('Export CSV',()=> chooseExport(),'outline full')+(native?button('Share vocabulary',()=> shareWords(),'outline full'):''):''}`,'book',back)
 if(id)$('root').querySelector('header h1').insertAdjacentHTML('beforebegin',coverMark(deck(id).symbol,coverColor(deck(id))))
 refresh()
}
function changeFilter(value){
 currentFilter=value
 $('groupFilter').value=value
 for(const tab of root.querySelectorAll('[data-filter]')){
  const active=tab.dataset.filter===value
  tab.classList.toggle('active',active)
  tab.setAttribute('aria-pressed',String(active))
 }
 refresh()
}
function updateProgress(){
 const all=byDeck(activeDeck)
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
 const active=Object.values(facets()).filter(Boolean).length+Number(currentFilter!=='all')
 $('filterTitle').textContent='Filters'+(active?' ('+active+')':'')+(currentFilter==='all'?'':' · '+filters[currentFilter])
 visibleRows=n;updateProgress()
 const a=matches();if(batch)batchCount(a)
 const groups=termGroups(a)
 $('count').textContent=termCount(groups.length)+(a.length>groups.length?' · '+cardCount(a.length):'')
 $('results').innerHTML=a.length?groups.slice(0,n).map(groupedRow).join('')+(groups.length>n?button('Show more',()=> refresh(n+50),'soft full'):''):empty(val('query')?'No matches found.':currentFilter==='known'?'Choose Mastered under All to see a card here.':currentFilter==='learning'&&byDeck(activeDeck).length?'You know all the cards!':'No cards here yet. Tap + to add one.')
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
function answerFields(w,lang){
 return `<label>Examples in context<textarea rows="2" id="example" aria-describedby="exampleHint" data-input="renderExampleAudio" placeholder="One sentence per line">${esc(w.example)}</textarea></label>
 <p id="exampleHint">An example can be the answer on its own.</p>
 <div id="exampleAudio"></div><div id="extraExamples"></div>
 <p class="alsoIn" id="alsoIn" hidden></p><div id="suggestion"></div>
 <div class="senseLabel"><label for="definition">Definition</label>
 <select id="definitionLang" aria-label="Definition language" data-change="syncDefinitionLang">${options(languages,w.definitionLang||lang)}</select></div>
 <textarea rows="2" id="definition" placeholder="Optional with an example or translation.">${esc(w.definition)}</textarea>
 <details id="translation" ${w.meaning?'open':''}><summary>Translation</summary>
 <div id="translations"></div>
 <div class="meaningLabel"><label for="meaning">Translation</label>${button(icon('clipboard',15)+' Paste',()=> pasteMeaning(),'link','aria-label="Paste translation"')}</div>
 <input id="meaning" value="${esc(w.meaning)}">
 <div class="row translate">${native?button('Translate',()=> processText(),'link'):''}${button('Google Translate',()=> lookup(),'link')}</div></details>`
}
function personalDeck(){
 return deck(activeDeck)||state.decks.find(d=>d.id===state.lastDeck&&!d.sample)||state.decks.find(d=>!d.sample)
}
function editWord(id='',date=day(),seed=null,kind='',onReturn=null,sequence=null){
 cardTools.start(id,sequence)
 if(!sequence)linked.rebuild()
 const preferred=personalDeck()
 const w=word(id)||{date,...seed,deck:seed?.pendingDeck?'':deck(seed?.deck)?.id||preferred?.id||''};photo=w.photo||''
 const back=onReturn||($('query')?listReturn():page==='calendar'?()=>activity(date):home)
 returnView=back
 reader=null
 const personal=!w.deck&&!w.pendingDeck&&state.decks.some(d=>d.sample)
 const newName=w.pendingDeck?.name||(personal?'My words':'')
 const newLabel=name=>name?name+' (new)':'＋ Create notebook'
 const lang=w.lang||deck(w.deck)?.lang||'en',pos=typeKey(w.pos)
 const choices=Object.hasOwn(types,pos)?types:{...types,[pos]:pos}
 show(header(id?'Edit card':kind==='copy'?'Duplicate card':kind==='draft'?'Finish draft':'Add card',()=>cardTools.leave(),
 id?button(icon('cards',17)+' Duplicate',()=>duplicateCard(),'link'):'')+
 (id?'':'<div id="reader" hidden></div>')+
 '<div class="grid senseSetup">'+
 select('Notebook','deck',{...deckNames(),'':newLabel(newName)},w.deck,'data-change="changeDeck"')+
 select('Term language','direction',languages,lang,'data-change="syncDirection"')+'</div>'+
 field('Word or expression','term',w.term,'data-paste="pasteTerm" data-input="termChanged" enterkeyhint="next"')+
 answerFields(w,lang)+(id?'':readerControls())+
 '<div id="newDeck" '+(w.deck?'hidden':'')+'>'+(personal?'<details id="personalNotebook"><summary>Rename or change cover</summary><p class="sub">Your cards stay separate from the sample.</p>':'')+
 field('New notebook name','newName',newName,'placeholder="e.g. Books" maxlength="70"')+
 (personal?'':'<details><summary>Notebook cover</summary>')+coverField(w.pendingDeck)+'</details></div>'+
 button(icon('bulb',19)+' Card assistant',()=>assistant.open(),'assistantLaunch full')+dictionaryControls()+
 select('Type','pos',choices,pos,'data-change="type"')+extraFields(w)+
 '<div class="grid mastery">'+select('Level','level',levels,levelOf(w),'data-change="syncLevel"')+
 `<label class="row knownField"><input type="checkbox" id="known" data-change="syncKnown" ${w.known?'checked':''}> I know it</label></div>`+
 button(icon('plus',17)+' Save and add another meaning',()=> storeWord(id,'sense'),'soft full','id="saveSense"')+
 (id?'':button('Save and select another',()=> storeWord('','reader'),'outline full','id="saveMore" hidden'))+

 '<details><summary>Grammar, synonyms and notes</summary>'+savedField('Gender','gender',w.gender)+field('Synonyms','syn',w.syn)+field('Related words','related',w.related)+field('Notes','notes',w.notes)+'</details>'+
 field('Date','date',w.date,'type="date"')+`<img class="preview" id="photo" alt="Card photo" ${photo?'src="'+photo+'"':'hidden'}>
 <input type="file" id="pic" accept="image/*" hidden data-change="readPhoto">
 <div class="row">${native?button('Camera',()=> prompt('camera',''),'outline grow'):''}${button('Gallery',()=> $('pic').click(),'outline grow')}${button('Remove',()=> setPhoto(),'link')}</div>`+
 (id?cardTools.controls()+button('Delete card',()=> cardTools.remove(id),'danger full'):'')+
 '<div id="editorFooter" class="actionFooter">'+
 (id?'':button('Save draft',()=>saveDraft(),'soft','id="saveDraft"'))+
 button('Save card',()=>storeWord(id),'primary','id="saveWord"')+'</div>','',()=>cardTools.leave())
 mountFooter('editorFooter')
 $('newName').oninput=()=>{$('deck').querySelector('option[value=""]').textContent=newLabel(val('newName'))}
 $('term').dataset.editId=id
 $('term').dataset.initialLevel=levelOf(w)
 if(kind==='pdf')$('term').dataset.pdf='true'
 if(kind==='pdf'||kind==='copy')$('term').dataset.unsaved='true'
 if(kind==='draft')$('term').dataset.draftId=seed.id
 if(kind==='copy')$('term').dataset.copy='true'
 refreshSavedFields()
 $('origin').oninput=()=>{$('origin').dataset.manual='1'}
 if(!id&&!w.origin)defaultSource(deck(w.deck))
 syncDirection();renderExampleAudio();previewPattern();cardTools.remember()
}
function syncKnown(){$('term').dataset.manualLevel='1';$('level').value=$('known').checked?'mastered':'new'}
function syncLevel(){$('term').dataset.manualLevel='1';$('known').checked=val('level')==='mastered'}
function changeDeck(){
 const d=deck(val('deck'))
 $('newDeck').hidden=!!d
 defaultSource(d)
 if(d&&!val('term')&&!val('meaning')&&!val('definition'))$('direction').value=d.lang
 syncDirection()
 if(!d&&!val('newName')&&!$('personalNotebook'))$('newName').focus()
}
function syncDefinitionLang(){$('definition').lang=val('definitionLang')}
function syncDirection(){
 const lang=val('direction'),en=lang==='en'
 $('term').placeholder=en?'e.g. take off':'Enter a Spanish term'
 $('meaning').placeholder=en?'Enter a Spanish term':'e.g. take off'
 $('term').lang=$('example').lang=lang
 $('meaning').lang=opposite(lang)
 if(!val('definition'))$('definitionLang').value=lang
 syncDefinitionLang();termChanged()
}
function termChanged(){
 clearDictionary()
 $('term').remaining=null
 $('extraExamples').replaceChildren();$('translations').replaceChildren()
 suggest()
}
function senseInfo(w,showGloss=true){
 const info=[deck(w.deck)?.name,w.pos&&typeLabel(w.pos),w.definition&&w.meaning].filter(Boolean)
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
 const lang=val('direction'),q=linked.key(val('term'),lang)
 const found=val('term')?state.words.filter(w=>w.id!==$('term').dataset.editId&&linked.key(inLanguage(w,lang),lang)===q):[]
 const panel=$('suggestion')
 panel.replaceChildren()
 if(!found.length)return
 const details=document.createElement('details')
 details.open=!$('term').dataset.editId
 const count=new Set(found.map(w=>senseKey(w,sourceLang(w)))).size
 details.innerHTML='<summary>'+count+(count===1?' saved meaning':' saved meanings')+'</summary>'
 for(const w of found){
  const same=sourceLang(w)===lang
  const label=same?gloss(w):w.term
  const item=document.createElement('button')
  item.className='link break'
  item.textContent='Fill in · '+label
  item.onclick=()=>{
   $('meaning').value=same?w.meaning||'':w.term
   $('translation').open=!!val('meaning')
   if(same){
    $('definition').value=w.definition||''
    $('definitionLang').value=w.definitionLang||lang
    syncDefinitionLang()
    setType(typeKey(w.pos))
    for(const k of ['syn','example'])if(w[k]&&!val(k))$(k).value=w[k]
   }
   renderExampleAudio();panel.replaceChildren()
  }
  const entry=document.createElement('div')
  entry.className='savedSense'
  entry.innerHTML=senseInfo(w,false)
  entry.prepend(item)
  details.append(entry)
 }
 panel.appendChild(details)
 if(!$('term').dataset.editId&&found.some(w=>sourceLang(w)===lang)){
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
function processText(){
 if(!val('term'))return toast('Enter a word or expression')
 prompt('translate',val('term'))
}
function translated(text){
 if(!$('meaning'))return
 if(text&&text!==val('term')){$('translation').open=true;$('meaning').value=text}
 else toast('You can use Google Translate and paste the translation')
}
function setPhoto(data=''){photo=data;$('photo').hidden=!photo;if(photo)$('photo').src=photo}
function readPhoto(file){
 if(!file)return
 const img=new Image(),url=URL.createObjectURL(file)
 img.onload=()=>{const c=document.createElement('canvas'),s=Math.min(1,768/Math.max(img.width,img.height));c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);if($('photo'))setPhoto(c.toDataURL('image/jpeg',.77))}
 img.onerror=()=>{URL.revokeObjectURL(url);toast('Could not read the image')};img.src=url
}
async function storeWord(id,more=false){
 const editor=$('term'),data=editorData(),draftId=editor.dataset.draftId
 if(!validPractice(data)){
  $('patternFields').open=true;$('pattern').focus()
  return toast('Use one ___ in the pattern and add at least one variation')
 }
 if(!data.term||!data.date){$(data.term?'date':'term').focus();return toast('Enter the term and date')}
 if(!gloss(data)){$('example').focus();return toast('Add an example, definition or translation, or save a draft.')}
 if(!data.deck&&!val('newName')){if($('personalNotebook'))$('personalNotebook').open=true;$('newName').focus();return toast('Name your notebook')}
 if($('saveWord').disabled)return
 if(!$('term').dataset.copy&&data.deck&&byDeck(data.deck).some(w=>w.id!==id&&senseKey(w,sourceLang(w))===senseKey(data,data.lang)))
  return toast('This card is already in the notebook')
 $('saveWord').disabled=true
 const previousDeck=state.lastDeck,created=!data.deck
 if(created){
  data.deck=uid()
  state.decks.push({id:data.deck,name:val('newName'),lang:data.lang,to:opposite(data.lang),...chosenCover()})
 }
 state.lastDeck=data.deck
 const w=word(id)||{id:uid()},before={...w}
 if(!id)state.words.push(w)
 const previousDrafts=state.inbox
 if(draftId)state.inbox=previousDrafts.filter(d=>d.id!==draftId)
 const explicit=$('term').dataset.manualLevel
 Object.assign(w,data,{photo})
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
   activeDeck=w.deck;editWord('',w.date)
   $('term').value=w.term;$('direction').value=w.lang
  }else{
   $('deck').innerHTML=options({...deckNames(),'':'＋ Create notebook'},w.deck)
   $('newName').value='';$('newDeck').hidden=true
   for(const key of ['definition','meaning','example','syn','gender','related','notes'])$(key).value=''
   delete $('term').dataset.manualLevel
   $('known').checked=false;$('translation').open=false;setPhoto()
   $('saveWord').disabled=false
  }
  resetPracticeFields();$('origin').value=w.origin
  setType(typeKey(w.pos));$('pos').dataset.auto='true'
  $('example').suggested=null
  delete $('meaning').dataset.suggested
  syncDirection()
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
  $('newName').value='';$('newDeck').hidden=true
  resetAfterReading()
  $('saveWord').disabled=false
 }else if($('term').dataset.pdf)returnView()
 else listWords(w.deck)
 toast('Card saved')
}
function speakWord(id,rev=false){let w=word(id),lang=sourceLang(w);speak(rev?w.meaning:w.term,rev?opposite(lang):lang)}
async function chooseExport(){
 const all=byDeck(activeDeck),results=matches()
 const choice=await chooseAction('Export CSV','Choose what to include. CSV files are unencrypted.',[
  ['results','Export '+results.length+(results.length===1?' result':' results'),'primary',!results.length],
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
 '<p class="sub" id="studyHint"></p></div><div class="pad">'+
 select('Question → answer','reverse',{context:'Term → answer',recall:'Answer → term',...directions},'context','data-change="quizCount"')+
 select('Number of cards','limit',{0:'All',5:'5 cards',10:'10 cards',20:'20 cards',50:'50 cards'},0,'data-change="quizCount"')+
 '<label class="row"><input type="checkbox" id="random" checked> Shuffle cards</label><br><label class="row"><input type="checkbox" id="auto"> Read aloud</label></div>'+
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
 $('auto').disabled=i===2||i>=SHADOW
 $('reverse').parentElement.hidden=$('auto').parentElement.hidden=i>=SHADOW
 if(i>=SHADOW)$('reverse').value='context'
 const recall=$('reverse').querySelector('[value="recall"]')
 recall.disabled=i===2
 if(i===2&&val('reverse')==='recall')$('reverse').value='context'
 quizCount()
}
function changeSource(){
 if(val('group')==='selection')$('group').value='all'
 quizCount()
}
function quizGroup(unrestricted=false){
 const id=val('source'),g=val('group')
 if(g==='selection')return selection
 if(g==='today')return unrestricted?daily(id):daily(id,translationMode(val('reverse')),eligible)
 return filtered(id,g)
}
const translationMode=kind=>kind==='en'||kind==='es'
function quizPool(){
 const words=mode<SITUATION?quizGroup():quizGroup().filter(eligible)
 return translationMode(val('reverse'))?words.filter(w=>w.meaning):words
}
function quizCount(){
 const n=val('group')==='all'&&!val('source')&&mode<SITUATION&&!translationMode(val('reverse'))?state.words.length:quizPool().length
 const total=Math.min(n,+val('limit')||n)
 const canSwitch=!n&&(mode>=SITUATION||translationMode(val('reverse')))&&quizGroup(true).length>0
 $('fallbackMode').hidden=!canSwitch
 $('startSession').hidden=canSwitch
 $('startSession').disabled=!n
 $('amount').textContent=n?(total<n?total+' of '+cardCount(n):cardCount(total)+' available'):
  !canSwitch?'No cards in this group.':mode===PATTERN?'No cards here have a pattern.':
  mode===SITUATION?'No cards here have a situation.':'No cards here have a translation.'
 $('studyHint').textContent=practiceHints[mode]+(translationMode(val('reverse'))?' Only cards with translations.':'')
}
function shuffle(a){
 a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a
}
function startQuiz(){
 let a=quizPool()
 const kind=val('reverse')
 if(!a.length)return toast(mode>=SITUATION?'Add content for this mode or choose another group':translationMode(kind)?'Try Term → answer':'No cards left in this group')
 if($('random').checked)a=shuffle(a)
 a=a.slice(0,+val('limit')||a.length)
 begin(a,kind,$('auto').checked)
}
function inLanguage(w,lang){return sourceLang(w)===lang?w.term:w.meaning||''}
function studyPair(w,kind){
 const lang=sourceLang(w),translate=translationMode(kind)
 const reverse=translate?lang!==kind:kind==='recall'&&mode!==2
 const otherLang=translate?opposite(lang):glossLang(w)
 const other=translate?w.meaning:exampleOnly(w)?rotate(lines(w.example),w.rotation)[0]:gloss(w)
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
  if(x===w||translationMode(kind)&&!x.meaning)continue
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
 const extra=translationMode(quiz.lang)?w.definition:''
 const notes=(w.notes||'').split(' — ').map(note=>note.startsWith('Wiktionary · FreeDictionaryAPI.com · CC BY-SA 4.0 · https://en.wiktionary.org/wiki/')?
  '<details class="sourceNote"><summary>Wiktionary · CC BY-SA 4.0</summary>'+esc(note)+'</details>':note?'<p>'+esc(note)+'</p>':'').join('')
 return (exampleOnly(w)?exampleBlock(w,true):showExamples?exampleBlock(w):'')+(extra?'<p>'+esc(extra)+'</p>':'')+
  ['gender','syn','related'].filter(k=>w[k]).map(k=>'<p>'+esc(w[k])+'</p>').join('')+notes+
  (w.definition&&!translationMode(quiz.lang)?tuckedTranslation(w):'')+
  (w.origin?'<small class="sourceNote">Source · '+esc(w.origin)+'</small>':'')
}
function begin(a,lang,auto){quiz={a,lang,auto,i:0,wrong:[],flipped:false,paused:false};question()}
function leaveQuiz(){
 if(quiz.saving)return
 if(quiz.checked&&!quiz.recorded)return confirm('This answer has not been saved. Leave without saving it?')&&home()
 if(!quiz.i||confirm('Leave the session? Your answers will be saved.'))home()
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
 const flash=mode===0||(mode===1&&q.choices.length<2)
 if(flash)under=q.flipped?'<div class="grid">'+button(icon('close')+' Review',()=> rate(false),'soft')+button(icon('check')+' Got it',()=> rate(true),'primary')+'</div><p class="center pad">Swipe left to review or right for Got it.</p>':button('Show answer',()=> flip(),'primary full')
 if(mode===3)under='<div class="row">'+button(icon(q.paused?'play':'pause')+(q.paused?' Resume':' Pause'),()=> pausePlay(),'soft grow')+button('Next',()=> rate(null),'primary grow')+'</div>'
 if(mode===1&&flash)under='<p class="sub">No distinct choices for this card. Review it as a flashcard.</p>'+under
 body=`${header(modes[mode],()=> leaveQuiz(),button(icon('star',23,w.star),el=> favorite(w.id,el),w.star?'active':'muted',`aria-label="Favorite" aria-pressed="${!!w.star}"`))}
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
 const diff=mode===2&&!ok?Array.from(given).map((c,j)=>norm(c)===norm(Array.from(correct)[j]||'')?esc(c):'<mark class="bad">'+esc(c)+'</mark>').join(''):''
 $('answer').innerHTML=`<div tabindex="-1" id="feedback" class="box break ${ok?'good':'bad'}"><b>${ok?'Correct!':'Review again'}</b><div>${diff||(!ok?esc(given):'')}</div><h3>${esc(correct)}</h3>${mode===2?esc(pair.back):''}</div>${info(w,mode===2||q.lang!=='context')}${button('Continue',()=> rate(ok),'primary full')}`
 $('feedback').focus()
 recordReview(ok)
}
async function recordReview(ok){
 const q=quiz,w=q.a[q.i],date=day()
 if(q.saving||q.recorded)return
 q.saving=true
 const before={...w},index=q.i,answer=$('answer')
 if(answer)answer.querySelectorAll('button').forEach(b=>b.disabled=true)
 if(mode===PATTERN)w.patternTurn=(variantIndex(w)+1)%Math.max(1,patternSentences(w).length)
 else w.rotation=((w.rotation||0)+(mode===SHADOW?q.line:0)+1)%1000000
 const event=ok===null?undefined:{id:w.id,date,ok}
 if(event){review(w,ok,date);state.events.push(event)}
 const saved=await saveReview(w,event)
 if(!saved){
  for(const key of Object.keys(w))if(!(key in before))delete w[key]
  Object.assign(w,before)
  if(event)state.events.splice(state.events.indexOf(event),1)
 }else{
  if(ok===false)q.wrong.push(w)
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
 state.sessions.push({date:day(),n,score:mode===3?0:score,mode})
 const saved=await save()
 q.saving=false
 if(!saved)state.sessions.pop()
 if(quiz!==q||screen!==root.firstElementChild)return
 if(!saved){
  show('<h1>Answers saved</h1><p class="sub">Could not save the session summary.</p>'+button('Retry',()=> finish(),'primary full')+button('Back home',()=> home(),'outline full'))
  return
 }
 show(`<div class="center">${puppy()}<h1>Session complete!</h1>
 <h2>${mode===3?cardCount(n)+' viewed':score+' of '+n+' correct'}</h2><p class="sub">${mode===3?'Auto-play does not count toward your goal.':q.wrong.length?'Milo saved your missed cards.':'Well done! Milo is proud of you.'}</p>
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
 heading(d.toLocaleDateString('en-GB',{day:'numeric',month:'long'}),button('Today',()=> activity(),'link'))+
 (b.length?'<p class="sub">'+cardCount(new Set(b.map(e=>e.id)).size)+' studied · '+b.filter(e=>e.ok).length+' of '+b.length+' correct</p>':a.length?'<p class="sub">No reviews on this day.</p>':'')+
 sessions.map(s=>'<div class="box">'+modes[s.mode]+' · '+(s.mode===3?s.n+' viewed':s.score+' of '+s.n+' correct')+'</div>').join('')+
 heading('Added that day',button(icon('plus',18)+' Add',()=> editWord('',date),'link'))+(words.slice(0,50).map(w=>wordRow(w)).join('')||empty('No cards were added.'))+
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
function settings(){
 activeDeck=''
 show(header('Settings')+`<div id="aiSettingsTile">${tile('bulb',3,'AI providers',aiService.summary(),()=>assistant.settingsDialog())}</div>
 <div class="box">${field('Daily card goal','goal',state.goal,'type="number" min="1" max="999"')}
 ${select('Speech speed','speed',{'0.6':'Very slow','0.8':'Slow',1:'Normal','1.2':'Fast'},state.rate)}
 ${select('Auto-play seconds per side','delay',{1:1,2:2,3:3,5:5,8:8},state.delay)}
 <label class="row"><input type="checkbox" id="dark" ${state.dark?'checked':''}> Dark mode</label><br>
 ${native?field('Daily reminder','alarm',state.alarm||'','type="time"')+
 '<p class="sub" id="reminderStatus" role="status"></p><p class="sub">Clear the time to turn reminders off. Android may deliver them later to save battery.</p>'+
 '<label class="choiceRow"><input type="checkbox" id="previews" '+(state.previews?'checked':'')+'>Show words and answers in reminders and the home screen widget</label>'+
 '<p class="sub">People nearby may see these previews. Leave off for a private reminder.</p>':''}
 <label class="choiceRow"><input type="checkbox" id="autoUpdates" ${state.autoUpdates===false?'':'checked'}>Automatically check for updates</label>
 <p class="sub">Checks GitHub on launch and when returning after a minute. Only request metadata is sent. Turn off for manual checks.</p>
 ${button('Save settings',()=> saveSettings(),'primary full','id="saveSettings"')}</div>
 ${heading('App updates')}
 <section id="updateSettings" class="box"></section>
 ${heading('Data and backups')}
 <p class="sub">Your library is stored locally. JSON backups are unencrypted and include notebooks, photos, drafts, settings and progress. Store them privately. Copy books separately. Restore accepts up to 64 MB.</p>
 ${button('Export full backup',()=> exportData(true),'outline full')}${button('Restore backup',()=> pickFile(true),'outline full')}
 ${hasSnapshot?'<p class="sub">A local backup was made before the last update. Export it to keep a copy outside the app.</p>'+button('Export pre-update backup',()=> exportPrevious(),'outline full'):''}
 ${heading('Import vocabulary')}
 ${button('Import CSV files',()=> imports.picker(),'primary full')}
 <p class="sub">Create one notebook per filename. Select several files at once, or import into an existing notebook below.</p>
 <p class="sub">Use UTF-8 CSV up to 10 MB with term and at least one of example, definition or meaning. Commas, semicolons and tabs are supported.</p>
 ${state.decks.length?select('Destination notebook','target',deckNames(),state.decks[0].id):button('Create notebook',()=> editDeck(),'outline full')}
 ${state.decks.length?button('Import CSV',()=> pickFile(false),'soft full'):''}
 <p class="center pad">VocPuppy · ${APP_RELEASE} · With Milo</p>`,'',home)
 reminderStatus();updates.render()
}
async function saveSettings(){
 const goal=Number(val('goal'))
 if(!Number.isInteger(goal)||goal<1||goal>999)return toast('Choose a goal between 1 and 999')
 const submit=$('saveSettings')
 if(submit.disabled)return
 submit.disabled=true
 const previous=state
 state={...state,goal,rate:+val('speed'),delay:+val('delay'),dark:$('dark').checked,autoUpdates:$('autoUpdates').checked}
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
 const counts=x=>x.decks.length+' notebooks · '+cardCount(x.words.length)+' · '+x.inbox.length+' drafts'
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
 let id=activeDeck||val('target'),a=parseCsv(text)
 if(a.some(w=>w.lang&&!Object.hasOwn(languages,w.lang)))throw Error('Use en or es in the lang column')
 if(await chooseAction('Import CSV?',cardCount(a.length)+' to check for duplicates in '+deck(id).name+'.',[
  ['cancel','Cancel'],['import','Import cards','primary']])!=='import')return
 const key=w=>senseKey(w,w.lang||deck(id).lang)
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
 refresh:()=>refresh(),termChanged,renderExampleAudio,previewPattern,showLessons,
 syncDirection,syncDefinitionLang,syncKnown,syncLevel,changeDeck,changeBookLink,
 changeSource,quizCount,changeShadowSettings,batchOptions,chooseSaved,
 type:el=>{delete el.dataset.auto;filterDictionary()},
 changeFilter:el=>changeFilter(el.value),assistant:()=>assistant.preview(),
 setKnown:el=>setKnown(el.dataset.id,el),pickCard:el=>pickCard(el.dataset.id),
 readPhoto:el=>readPhoto(el.files[0]),
 shelf:el=>{pdfBooks.importFiles([...el.files]);el.value=''},
 bookFile:el=>{
  if(el.files.length>1)pdfBooks.importFiles([...el.files])
  else readBook(el.files[0])
  el.value=''
 }
}
for(const type of ['change','input'])document.addEventListener(type,event=>{
 const el=event.target,key=el.dataset?.[type]
 if(Object.hasOwn(controls,key))controls[key](el)
})
document.addEventListener('click',event=>{
 const book=event.target.closest('[data-click="book"]')
 if(book)pdfBooks.open(book.closest('article').dataset.id)
})
document.addEventListener('paste',event=>{if(event.target.dataset?.paste)pasteTerm(event)},true)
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
