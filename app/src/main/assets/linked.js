'use strict'

// Group by the written term and source language. Keep different senses as cards.
const linked=(()=>{
 const key=(term,lang)=>lang+'|'+norm(term).replace(/\s+/g,' ')
 const of=w=>key(w.term,sourceLang(w))
 const lookup=(term,lang)=>groups.get(key(term,lang))?.cards||[]
 const order=Object.keys(levels)
 let groups=new Map(),index=new Map()
 function rebuild(){
  const decks=new Map(state.decks.map(d=>[d.id,d]))
  groups=new Map();index=new Map()
  for(const w of state.words){
   const d=decks.get(w.deck)
   if(!d)continue
   const k=key(w.term,w.lang||d.lang)
   let g=groups.get(k)
   if(!g){g={key:k,term:w.term,lang:w.lang||d.lang,decks:new Map(),cards:[],level:'new'};groups.set(k,g)}
   g.decks.set(d.id,d.name);g.cards.push(w)
   if(order.indexOf(levelOf(w))>order.indexOf(g.level))g.level=levelOf(w)
   index.set(w.id,g)
  }
 }
 function shared(w){return (index.get(w.id)?.decks.size||0)>1}
 function names(g,except){
  return [...g.decks].filter(([id])=>id!==except).map(([,name])=>name).join(', ')
 }
 function note(w){
  if(!shared(w))return ''
  const g=index.get(w.id)
  return '<small class="alsoIn">Level shared · '+esc(activeDeck?'Also in '+names(g,w.deck):names(g))+'</small>'
 }
 // Resolve old conflicts and newly imported copies to the highest existing level.
 // An explicit choice, including a downgrade, always takes precedence.
 function reconcile(choices=new Map()){
  rebuild()
  const changed=[]
  for(const g of groups.values()){
   if(g.decks.size<2)continue
   g.level=choices.get(g.key)??g.level
   for(const w of g.cards)if(levelOf(w)!==g.level){
    changed.push([w,w.level,w.known]);markLevel(w,g.level)
   }
  }
  return changed
 }
 async function persist(choices){
  const changed=reconcile(choices)
  if(await save()!==false)return true
  for(const [w,level,known] of changed)Object.assign(w,{level,known})
  return false
 }
 function suggestLevel(){
  if(!$('alsoIn')||!$('known'))return
  const term=val('term'),lang=val('direction'),dest=val('deck'),input=$('term')
  const k=key(term,lang),g=groups.get(k)
  const others=g?.cards.filter(w=>w.id!==input.dataset.editId&&w.deck!==dest)
  const found=!!others?.length
  $('alsoIn').hidden=!found
  if(found){
   const names=[...new Set(others.map(w=>deck(w.deck)?.name))]
   $('alsoIn').textContent='Also in '+names.join(', ')+'. Changes to the learning level apply in all these notebooks.'
  }
  if(input.dataset.levelKey!==k){
   delete input.dataset.manualLevel
   input.dataset.levelKey=k
  }
  if(input.dataset.manualLevel)return
  const original=word(input.dataset.editId)
  const level=found?g.level:original?levelOf(original):input.dataset.initialLevel||'new'
  if(found||input.dataset.inherited){
   $('level').value=level;$('known').checked=level==='mastered'
   if(found)input.dataset.inherited='1'
   else delete input.dataset.inherited
  }
 }
 function check(){
  rebuild()
  const repeats=[...groups.values()].filter(g=>g.decks.size>1)
  show(header('Repeated terms',()=> books())+
    '<p class="sub">'+repeats.length+(repeats.length===1?' term appears':' terms appear')+' in multiple notebooks. Change a level here to update all copies in that language.</p>'+
    (repeats.length?'<input type="search" id="repeatQuery" aria-label="Search repeated terms" placeholder="Search terms or notebooks"><div id="repeatList"></div>':
    empty('No repeated terms across notebooks.')),'book',books)
  if(!repeats.length)return
  const render=(limit=50)=>{
   const q=norm(val('repeatQuery'))
   const hit=repeats.filter(g=>!q||g.key.includes(q)||norm(names(g)).includes(q))
   $('repeatList').innerHTML=hit.slice(0,limit).map(g=>`<article class="box sharedTerm">
    <div class="row"><b class="grow">${esc(g.term)}</b><small>${languages[g.lang]}</small></div>
    <div class="deckLinks">${[...g.decks].map(([id,name])=>button(icon('book',16)+esc(name),()=> linked.visit(g.cards.find(w=>w.deck===id).id),'link')).join('')}</div>
    <select aria-label="Level of ${esc(g.term)}" data-change="setKnown" data-id="${g.cards[0].id}">${options(levels,levelOf(g.cards[0]))}</select>
   </article>`).join('')||empty('No matches found.')
   if(hit.length>limit){
    const more=document.createElement('button')
    more.className='soft full';more.textContent='Show more';more.onclick=()=>render(limit+50);$('repeatList').append(more)
   }
  }
  $('repeatQuery').oninput=()=>render()
  render()
 }
 function visit(id){const w=word(id);listWords(w.deck,'repeated',w.term,'term')}
 return {key,of,lookup,rebuild,shared,note,reconcile,persist,suggestLevel,check,visit}
})()

// A modal keeps the notebook list stable while local files are read in sequence.
const imports=(()=>{
 let active
 const MB=1024*1024
 function readFile(file,full=false){
  const max=full?64:10
  if(file.size>max*MB)throw error('Choose a '+(full?'JSON backup':'CSV file')+' up to '+max+' MB.')
  return new Promise((resolve,reject)=>{
   const reader=new FileReader(),d=document.createElement('dialog')
   d.id='fileRead';d.className='importReport'
   d.innerHTML='<h2>Reading '+esc(file.name)+'</h2><progress aria-label="File read progress"></progress>'+button('Cancel',null,'outline full')
   const progress=d.querySelector('progress')
   const cancel=()=>{if(active)active.cancelled=true;reader.abort()}
   d.querySelector('button').onclick=cancel
   d.oncancel=e=>{e.preventDefault();cancel()}
   reader.onprogress=e=>{if(e.lengthComputable){progress.max=e.total;progress.value=e.loaded}}
   reader.onloadend=()=>{
    d.close();d.remove()
    if(reader.error&&reader.error.name!=='AbortError')reject(error('Could not read this file.'))
    else resolve(reader.result)
   }
   document.body.append(d);d.showModal()
   reader.readAsText(file)
  })
 }
 function start(title,n){
  if(active)return
  const d=active=document.createElement('dialog')
  d.className='importReport'
  d.id='fileReport'
  d.innerHTML=`<h2>${esc(title)}</h2><p role="status" id="importStatus"></p><progress id="importProgress" max="${n}" value="0"></progress><ul id="importRows"></ul><div id="importDone"></div>`
  d.oncancel=e=>{if(!d.finished)e.preventDefault()}
  d.onclose=()=>{active=null;d.remove()}
  document.body.append(d);d.showModal()
  return d
 }
 async function run(files,title,handle,finish){
  const d=start(title,files.length)
  if(!d)return
  let ok=0
  if(title==='Import CSV files'){
   const cancel=document.createElement('button')
   cancel.textContent='Stop import';cancel.className='outline full'
   cancel.onclick=()=>{d.cancelled=true;cancel.disabled=true}
   $('importDone').before(cancel);cancel.id='stopImport'
  }
  for(const file of files){
   if(d.cancelled)break
   $('importStatus').textContent='Reading '+($('importProgress').value+1)+' of '+files.length
   const li=document.createElement('li')
   const b=document.createElement('b');b.textContent=file.name;li.append(b)
   try{
    const result=await handle(file)
    li.append(document.createTextNode(result.message))
    if(result.added)ok++
   }catch(error){
    li.className='fileError'
    li.append(document.createTextNode(error.publicMessage||'Could not read this file.'))
   }
   $('importRows').append(li);$('importProgress').value++
   $('importRows').scrollTop=$('importRows').scrollHeight
  }
  $('importStatus').textContent=(d.cancelled?'Stopped · ':'')+ok+' added · '+(files.length-ok)+' skipped'
  $('importRows').scrollTop=0
  $('stopImport')?.remove()
  $('importDone').innerHTML=button('Done',null,'primary full')
  $('importDone').firstChild.onclick=()=>d.close()
  d.finished=true
  finish?.(ok)
 }
 function error(message){return Object.assign(new Error(message),{publicMessage:message})}
 function picker(){
  const input=document.createElement('input')
  input.type='file';input.multiple=true;input.accept='.csv,text/csv,text/plain'
  input.onchange=()=>csvFiles([...input.files])
  input.click()
 }
 function uniqueName(file){
  const base=file.name.replace(/\.csv$/i,'').trim()||'Imported'
  const used=new Set(state.decks.map(d=>norm(d.name)))
  let name=base
  for(let n=2;used.has(norm(name));n++)name=base+' ('+n+')'
  return name
 }
 async function csvFiles(files){
  if(!files.length)return
  await run(files,'Import CSV files',async file=>{
   if(!/\.csv$/i.test(file.name)&&file.type!=='text/csv')throw error('Choose a CSV file.')
   const raw=await readFile(file)
   if(raw===null)throw error('Cancelled.')
   let rows
   try{rows=parseCsv(raw)}catch(e){throw error(e.message)}
   if(rows.some(w=>w.lang&&!Object.hasOwn(languages,w.lang)))throw error('Use en or es in the lang column.')
   const lang=rows.find(w=>w.lang)?.lang||'en',name=uniqueName(file)
   const d={id:uid(),name,lang,to:opposite(lang),symbol:'book',color:defaultColor(state.decks.length)}
   const seen=new Set(),words=[]
   for(const w of rows){
    w.lang||=lang
    const key=senseKey(w,w.lang)
    if(seen.has(key))continue
    seen.add(key);words.push({...w,id:uid(),deck:d.id})
   }
   await new Promise(resolve=>setTimeout(resolve,0))
   if(active.cancelled)throw error('Cancelled.')
   const previous=state.words
   state.decks.push(d);state.words=previous.concat(words)
   if(!await linked.persist()){
    state.words=previous;state.decks.pop();linked.rebuild()
    throw error('Storage full or unavailable. No notebook was added.')
   }
   const repeated=new Set(words.filter(linked.shared).map(linked.of)).size
   const skipped=rows.length-words.length
   return {added:true,message:name+' · '+cardCount(words.length)+(repeated?' · '+repeated+' shared':'')+(skipped?' · '+skipped+' duplicates skipped':'')}
  },n=>{if(n)books()})
 }
 function back(){if(active?.finished)active.close()}
 return {picker,run,error,back,csvFiles,readFile}
})()
