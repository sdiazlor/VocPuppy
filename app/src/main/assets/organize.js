'use strict'

const splitTags=s=>(s||'').split(',').map(t=>t.trim()).filter(Boolean)
function savedField(label,key,value='',placeholder='',property=key){
 return `<div class="savedField"><label for="${key}">${label}</label>
 <div><input id="${key}" value="${esc(value)}" placeholder="${esc(placeholder)}">
 <select id="${key}Choices" data-property="${property}" aria-label="Choose saved ${label.toLowerCase()}" data-change="chooseSaved" hidden></select></div></div>`
}
function refreshSavedFields(){
 for(const picker of root.querySelectorAll('select[data-property]')){
  const property=picker.dataset.property,values=new Map()
  function add(text){
   if(typeof text==='string'&&text.trim()&&!values.has(norm(text)))values.set(norm(text),text.trim())
  }
  for(const rows of [state.words,state.inbox,...(property==='origin'?[state.decks]:[])]){
   for(const row of rows){
    if(property==='tags')splitTags(row.tags).forEach(add)
    else add(row[property])
   }
  }
  const sorted=[...values.values()].sort((a,b)=>a.localeCompare(b))
  picker.innerHTML='<option value="" disabled selected></option>'+sorted.map(t=>'<option>'+esc(t)+'</option>').join('')
  picker.hidden=!values.size
 }
}
function chooseSaved(picker){
 const input=picker.previousElementSibling
 if(picker.dataset.property==='tags'){
  const tags=splitTags(input.value)
  if(!tags.some(t=>norm(t)===norm(picker.value)))tags.push(picker.value)
  input.value=tags.join(', ')
 }else input.value=picker.value
 picker.selectedIndex=0
 input.dispatchEvent(new Event('input',{bubbles:true}))
}
function notebookResource(d){
 return `<div id="bookLink" ${d.bookId?'':'hidden'}>
 ${select('Link a library book','deckBook',{'':'No library book',...(d.bookId?{[d.bookId]:d.origin}:{})},d.bookId,'data-change="changeBookLink"')}
 </div><div id="customSource" ${d.bookId?'hidden':''}>
 ${savedField('Resource or book','deckOrigin',d.bookId?'':d.origin,'Title, article or URL','origin')}</div>
 <p class="sub">New cards start with this source. You can change it on each card.</p>`
}
async function loadBookLinks(d){
 const picker=$('deckBook')
 const books=await pdfBooks.list().catch(()=>[])
 if(!picker.isConnected)return
 const choices=Object.fromEntries(books.map(b=>[b.id,b.name]))
 if(d.bookId&&!choices[d.bookId])choices[d.bookId]=d.origin+' (unavailable)'
 picker.innerHTML=options({'':'No library book',...choices},picker.value)
 $('bookLink').hidden=!books.length&&!d.bookId
}
function changeBookLink(){$('customSource').hidden=!!val('deckBook')}
function resourceLink(d){
 if(!d?.origin)return ''
 if(!d.bookId)return '<p class="sub break">Source · '+esc(d.origin)+'</p>'
 return button(icon('book',18)+' Open '+esc(d.origin),()=> pdfBooks.open(deck(activeDeck).bookId),'soft full break')
}
function defaultSource(d){
 const input=$('origin')
 if(input.dataset.manual||input.value!==(input.dataset.inherited||''))return
 input.value=input.dataset.inherited=d?.origin||''
 if(input.value)$('sourceFields').open=true
}

function extraFields(w){
 return `<details class="fold" id="sourceFields" ${w.origin||w.topic||w.register?'open':''}><summary>Topic, register and source</summary>
 <div class="grid">${savedField('Topic','topic',w.topic,'e.g. Work')}${select('Register','register',registers,w.register||'')}</div>
 ${savedField('Book, article or link','origin',w.origin,'Title, page or URL')}
 ${savedField('Tags','tags',w.tags,'Separated by commas')}</details>
 <details class="fold" id="situationFields" ${w.situation||w.responses?'open':''}><summary>What would you say?</summary>
 <label>Situation or question<textarea id="situation" rows="2" placeholder="Someone invites you to dinner. Suggest another day.">${esc(w.situation)}</textarea></label>
 <label>Possible replies · one per line<textarea id="responses" rows="3" placeholder="Could we take a rain check?">${esc(w.responses)}</textarea></label>
 ${situationTools()}
 <p>Leave blank to use the examples or the term as your model answer.</p></details>
 <details class="fold" id="patternFields" ${w.pattern||w.variants?'open':''}><summary>Sentence pattern</summary>
 ${field('Sentence with one blank ___','pattern',w.pattern,'data-input="previewPattern" placeholder="Would you mind ___?"')}
 <label>Variations · one per line<textarea rows="3" id="variants" data-input="previewPattern" placeholder="opening the window&#10;helping me">${esc(w.variants)}</textarea></label>
 <p>For an optional hint, try “Let in fresh air → opening the window”. You can also enter just the missing words.</p>
 <div id="patternPreview"></div></details>`
}
function renderExampleAudio(){
 if(!$('exampleAudio'))return
 $('exampleAudio').innerHTML=lines(val('example')).map((_,i)=>button(icon('sound',16)+' Example '+(i+1),()=> playEditorExample(i),'link')).join('')
}
function playEditorExample(i){speak(lines(val('example'))[i],val('direction'))}
function previewPattern(){
 const data={pattern:val('pattern'),variants:val('variants')}
 $('patternPreview').innerHTML=validPractice(data)?patternSentences(data).map((text,i)=>
  button(icon('sound',17)+esc(text),()=> playPattern(i),'examplePreview')).join(''):'<p>Use ___ for the blank and add one variation per line.</p>'
}
function playPattern(i){speak(patternSentences({pattern:val('pattern'),variants:val('variants')})[i],val('direction'))}
function editorData(){
 const data=Object.fromEntries([...columns.filter(k=>k!=='lang'),'deck'].map(k=>[k,val(k)]))
 data.lang=val('direction')
 markLevel(data,$('known').checked?'mastered':val('level'))
 return data
}
function resetPracticeFields(){
 for(const key of ['pattern','variants','situation','responses'])$(key).value=''
 $('level').value='new';$('known').checked=false
 renderExampleAudio();previewPattern()
}
function duplicateCard(){
 const data={...editorData(),photo,date:day(),level:'new',known:false}
 if(!data.deck)data.pendingDeck={name:val('newName'),...chosenCover()}
 const prev=returnView
 editWord('',day(),data,'copy')
 returnView=prev
 toast('Edit and save this separate copy.')
}
function inboxButton(){
 return button(icon('clipboard',17)+' Inbox · '+state.inbox.length,()=> inboxView(),'link')
}
function inboxView(){
 show(header('Inbox',()=> home(),circle('plus',()=> newDraft(),'New draft'))+
 '<p class="sub">Save vocabulary to finish later. Only completed cards appear in review.</p>'+
 (state.inbox.map(d=>'<div class="tile draft">'+button(esc(d.term)+'<small>'+esc(d.origin||d.example||d.date)+'</small>',()=> openDraft(d.id),'grow break')+
 button(icon('close',18),()=> discardDraft(d.id),'muted','aria-label="Delete draft"')+'</div>').join('')||empty('No drafts yet.'))+
 button('Add draft',()=> newDraft(),'soft full'),'book',home)
}
function newDraft(){editWord();returnView=inboxView}
function openDraft(id){
 const draft=state.inbox.find(d=>d.id===id)
 if(!draft)return
 editWord('',draft.date,draft,'draft')
 returnView=inboxView
}
async function discardDraft(id){
 if(!confirm('Delete this draft?'))return
 const previous=state.inbox
 state.inbox=previous.filter(d=>d.id!==id)
 if(await save()===false)state.inbox=previous
 inboxView()
}
async function saveDraft(leaving=false){
 const data=editorData(),submit=$('saveDraft')
 if(!data.term&&photo)data.term='Untitled photo'
 if(!data.term){$('term').focus();return toast('Select or enter a word or sentence')}
 if(submit.disabled||$('saveWord').disabled)return
 if(!data.deck)data.pendingDeck={name:val('newName'),...chosenCover()}
 const id=$('term').dataset.draftId||uid(),previous=state.inbox
 submit.disabled=$('saveWord').disabled=true
 state.inbox=[{...data,date:data.date||day(),photo,id},...previous.filter(x=>x.id!==id)]
 const ok=await save()
 submit.disabled=false
 if(ok===false){state.inbox=previous;if($('saveWord'))$('saveWord').disabled=false;return}
 if(submit!==$('saveDraft'))return
 if(leaving)return true
 if(reader){
  $('saveWord').disabled=false
  delete $('term').dataset.draftId
  resetAfterReading()
 }else if($('term').dataset.pdf)returnView()
 else inboxView()
 toast('Saved to inbox')
}
function resetAfterReading(){
 for(const key of ['pos','syn','related','gender','notes','tags','definition','meaning'])$(key).value=''
 setPhoto();resetRange();resetPracticeFields()
 cardTools.remember()
 $('reader').scrollIntoView({block:'start'})
}

// Extra filters refine the active checklist tab and are carried into study sessions.
let batch=null
function filterMarkup(id,values={}){
 const group=byDeck(id)
 const pos=Object.fromEntries([...new Set(group.map(w=>typeKey(w.pos)).filter(Boolean))].map(k=>[k,typeLabel(k)]))
 const topics=Object.fromEntries([...new Set(group.map(w=>w.topic).filter(Boolean))].sort().map(k=>[k,k]))
 const picker=(label,key,opts)=>select(label,key,{'':'All',...opts},values[key]||'','data-change="refresh"')
 const {['']:unassigned,...styles}=registers
 return '<details class="fold filterBox" id="facets" '+(Object.values(values).some(Boolean)?'open':'')+'><summary id="filterTitle">Filters</summary>'+
 select('Card group','groupFilter',filters,currentFilter,'data-change="changeFilter"')+'<div class="grid">'+
 picker('Type','filterPos',pos)+picker('Topic','filterTopic',topics)+picker('Register','filterReg',styles)+picker('Level','filterLevel',levels)+
 '</div>'+button('Clear filters',()=> clearFacets(),'link')+'</details>'
}
const facetIds=['filterPos','filterTopic','filterReg','filterLevel']
function facets(){return $('facets')?Object.fromEntries(facetIds.map(k=>[k,val(k)])):{}}
function clearFacets(){for(const key of facetIds)$(key).value='';$('query').value='';$('scope').value='all';changeFilter('all')}
function listReturn(){
 const args=[activeDeck,currentFilter,val('query'),val('scope'),facets()]
 const n=visibleRows,y=root.scrollTop
 return ()=>{listWords(...args);if(n>50)refresh(n);root.scrollTo(0,y)}
}
function batchMarkup(){
 return `<section class="box batch" id="batch" hidden>
 ${select('Select from','batchSource',{'':'All notebooks',...deckNames()},activeDeck,'data-change="refresh"')}
 <div class="row"><b id="batchCount" role="status" class="grow"></b>${button('Select all',()=> selectMatches(),'link','id="allMatches"')}</div>
 ${select('Action','bulkAction',{known:'Mark as known',level:'Change level',move:'Move to notebook',tag:'Add tags'},'known','data-change="batchOptions"')}
 <div id="batchExtra"></div>
 ${button('Move or copy to notebooks',()=> cardTools.organize(new Set(batch)),'soft full','id="batchOrganize"')}
 <div class="grid batchTools">${button('AI assistant',()=> assistant.openBatch(batch),'soft','id="batchAI"')}${button('Delete selected',()=> cardTools.remove(batch),'danger','id="batchDelete"')}</div>
 <div class="grid">${button('Cancel',()=> toggleBatch(),'outline')}${button('Apply',()=> applyBatch(),'soft','id="bulkApply"')}</div></section>`
}
function toggleBatch(){
 batch=batch?null:new Set()
 $('batch').hidden=!batch
 $('batchSource').value=activeDeck
 $('batchButton').textContent=batch?'Done selecting':'Select'
 $('studyList').hidden=!!batch
 refresh(visibleRows)
}
function batchOptions(){
 const action=val('bulkAction')
 $('batchExtra').innerHTML=action==='tag'?savedField('New tags','bulkTags','','Travel, summer','tags'):
  action==='move'?select('Destination notebook','bulkDeck',deckNames(),orderedDecks().find(d=>d.id!==activeDeck)?.id):
  action==='level'?select('Level','bulkLevel',levels,'recognize'):''
 if(action==='tag')refreshSavedFields()
}
function batchCount(visible=matches()){
 $('batchOrganize').disabled=$('batchAI').disabled=$('batchDelete').disabled=!batch.size
 const hidden=batch.size-visible.filter(w=>batch.has(w.id)).length
 $('batchCount').textContent=batch.size+' selected'+(hidden?' · '+hidden+' outside this view':'')
 $('bulkApply').disabled=!batch.size
 $('allMatches').textContent=visible.length&&visible.every(w=>batch.has(w.id))?'Deselect matches':'Select all'
}
function pickCard(id){
 if(batch.has(id))batch.delete(id);else batch.add(id)
 $('pick'+id).checked=batch.has(id)
 batchCount()
}
function selectMatches(){
 const all=matches()
 const remove=all.every(w=>batch.has(w.id))
 for(const w of all)if(remove)batch.delete(w.id);else batch.add(w.id)
 refresh(visibleRows)
}
async function applyBatch(){
 const ids=batch,action=val('bulkAction'),submit=$('bulkApply')
 if(!ids?.size||submit.disabled)return
 const tags=action==='tag'?splitTags(val('bulkTags')):[]
 if(action==='tag'&&!tags.length)return toast('Enter at least one tag')
 const target=action==='move'?val('bulkDeck'):''
 const seen=new Set(target?byDeck(target).map(w=>senseKey(w,sourceLang(w))):[])
 let changed=0,skipped=0
 const previous=state.words
 state.words=previous.map(w=>{
  if(!ids.has(w.id))return w
  const next={...w}
  if(action==='move'){
   const lang=sourceLang(w),key=senseKey(w,lang)
   if(!deck(target)||seen.has(key)){skipped++;return w}
   seen.add(key);next.lang=lang;next.deck=target
  }else if(action==='tag'){
   const merged=splitTags(w.tags)
   for(const t of tags)if(!merged.some(x=>norm(x)===norm(t)))merged.push(t)
   next.tags=merged.join(', ')
  }else markLevel(next,action==='known'?'mastered':val('bulkLevel'))
  changed++;return next
 })
 submit.disabled=true
 const choices=new Map()
 if(action==='level'||action==='known'){
  for(const w of state.words)if(ids.has(w.id))choices.set(linked.of(w),levelOf(w))
 }
 if(!await linked.persist(choices)){state.words=previous;linked.rebuild();submit.disabled=false;return}
 if(submit===$('bulkApply'))listReturn()()
 toast(changed+' updated'+(skipped?' · '+skipped+' already in the destination':''))
}

// Selection survives filtering. Apply to notebook IDs, never to the current search alone.
function manageNotebooks(){
 const selected=new Set(),decks=orderedDecks(),counts=new Map()
 for(const w of state.words)counts.set(w.deck,(counts.get(w.deck)||0)+1)
 show(header('Manage notebooks',books)+
  field('Find notebooks','deckSearch','','type="search"')+
  '<div class="row"><b id="deckCount" class="grow" role="status"></b>'+button('Select all',null,'link','id="deckAll"')+'</div>'+
  select('Action','deckAction',{pin:'Pin to the top',unpin:'Unpin',quota:'Set daily card limit',merge:'Merge notebooks',remove:'Delete notebooks'},'pin')+
  '<div id="deckOptions"></div>'+button('Apply',null,'primary full','id="deckApply"')+
  '<div id="deckChoices"></div>','book',books)
 const list=$('deckChoices'),submit=$('deckApply'),all=$('deckAll')
 const matches=()=>decks.filter(d=>norm(d.name).includes(norm(val('deckSearch'))))
 function update(){
  const rows=matches(),hidden=selected.size-rows.filter(d=>selected.has(d.id)).length
  $('deckCount').textContent=selected.size+' selected'+(hidden?' · '+hidden+' hidden':'')
  all.disabled=!rows.length
  all.textContent=rows.length&&rows.every(d=>selected.has(d.id))?'Deselect matches':val('deckSearch')?'Select matches':'Select all'
  const action=val('deckAction')
  submit.disabled=selected.size<(action==='merge'?2:1)
  submit.textContent=action==='remove'?'Delete selected':action==='merge'?'Merge selected':'Apply'
  submit.className=(action==='remove'?'danger':'primary')+' full'
  if(action==='merge'){
   const dest=$('mergeInto')?.value
   $('deckOptions').innerHTML=select('Keep this notebook','mergeInto',Object.fromEntries(decks.filter(d=>selected.has(d.id)).map(d=>[d.id,d.name])),dest)+
    '<p class="sub">Select at least two notebooks. All cards and drafts move to the one you keep. Its cover, linked book and settings remain.</p>'
  }
 }
 function render(){
  list.innerHTML=matches().map(d=>`<label class="tile deckChoice"><input type="checkbox" value="${esc(d.id)}" ${selected.has(d.id)?'checked':''}>
   ${coverMark(d.symbol,coverColor(d))}<span class="grow">${d.pinned?'★ ':''}${esc(d.name)}<small>${cardCount(counts.get(d.id)||0)} · ${languages[d.lang]}${d.quota?' · '+d.quota+'/day':''}</small></span></label>`).join('')||empty('No notebooks found.')
  update()
 }
 $('deckSearch').oninput=render
 list.onchange=({target})=>{if(target.checked)selected.add(target.value);else selected.delete(target.value);update()}
 all.onclick=()=>{
  const rows=matches(),clear=rows.every(d=>selected.has(d.id))
  for(const d of rows)if(clear)selected.delete(d.id);else selected.add(d.id)
  render()
 }
 $('deckAction').onchange=()=>{
  $('deckOptions').innerHTML=val('deckAction')==='quota'?field('Daily limit per notebook','deckQuota','','type="number" min="1" max="999" placeholder="Leave blank to remove the limit"'):''
  update()
 }
 submit.onclick=async()=>{
  if(submit.disabled)return
  const action=val('deckAction'),keep=$('mergeInto')?.value||'',quota=$('deckQuota')
  if(quota&&!quota.reportValidity())return
  const remove=action==='remove'||action==='merge'
  const affected=decks.filter(d=>selected.has(d.id)&&d.id!==keep)
  const ids=new Set(affected.map(d=>d.id))
  if(remove){
   const count=affected.reduce((n,d)=>n+(counts.get(d.id)||0),0)
   const message=keep?'Move '+cardCount(count)+' into “'+deck(keep).name+'” and remove the other notebooks':'Delete '+cardCount(count)+' and these notebooks'
   const answer=await chooseAction(keep?'Merge notebooks?':'Delete notebooks?',message+' ('+affected.map(d=>d.name).join(', ')+'). Drafts and book files are kept. This cannot be undone.',[
    ['cancel','Cancel'],['apply',keep?'Merge notebooks':'Delete notebooks',keep?'primary':'danger']])
   if(answer!=='apply'||!submit.isConnected)return
  }
  const before={decks:state.decks,words:state.words,inbox:state.inbox,lastDeck:state.lastDeck}
  if(remove){
   // Resolve inherited languages while the source notebooks still exist.
   state.words=keep?state.words.map(w=>ids.has(w.deck)?{...w,lang:sourceLang(w),deck:keep}:w):state.words.filter(w=>!ids.has(w.deck))
   state.inbox=state.inbox.map(d=>ids.has(d.deck)?{...d,deck:keep}:d)
   if(ids.has(state.lastDeck))state.lastDeck=keep
   state.decks=state.decks.filter(d=>!ids.has(d.id))
  }else{
   const patch=quota?{quota:Number(quota.value)}:{pinned:action==='pin'}
   state.decks=state.decks.map(d=>ids.has(d.id)?{...d,...patch}:d)
  }
  root.inert=nav.inert=true
  try{
   if(!await linked.persist()){Object.assign(state,before);linked.rebuild();return}
   if(submit.isConnected){books();toast(selected.size+' notebook'+(selected.size===1?'':'s')+' updated')}
  }finally{root.inert=nav.inert=false}
 }
 render()
}
