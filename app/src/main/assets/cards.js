'use strict'

const cardTools=(()=>{
 let route,original
 const snapshot=()=>JSON.stringify([editorData(),val('newName'),chosenCover(),photo,$('passage')?.value||''])
 function start(id,sequence){
  if(!id){route=null;return}
  route=sequence||{ids:($('query')?matches():page==='calendar'?state.words.filter(w=>w.date===word(id).date):byDeck(word(id).deck)).map(w=>w.id)}
  route.index=route.ids.indexOf(id)
 }
 function controls(){
  const {index,ids}=route
  return `<div class="cardSteps">
    ${button(icon('back',17)+' Previous',()=> cardTools.step(-1),'outline',index<=0?'disabled':'')}
    <span>${index+1} / ${ids.length}</span>
    ${button('Next '+icon('go',17),()=> cardTools.step(1),'outline',index<0||index>=ids.length-1?'disabled':'')}
    </div>`+button(icon('stack',18)+' Move or copy',()=> cardTools.organize(),'soft full')
 }
 function remember(){original=snapshot()}
 function changed(){return !!$('term')&&(snapshot()!==original||$('term').dataset.unsaved==='true')}
 async function leave(next=returnView){
  if(!$('term'))return next()
  if($('saveWord').disabled)return
  if(changed()){
   const id=$('term').dataset.editId
   const action=await chooseAction('Unsaved card','Keep your changes before leaving?',[
    ['keep','Keep editing'],['save',id?'Save changes':'Save draft','primary'],['discard','Discard','danger']])
   if(!action||action==='keep')return
   if(action==='save'&&!(id?await storeWord(id,'navigate'):await saveDraft(true)))return
  }
  next()
 }
 async function step(delta){
  if(!route||$('saveWord').disabled)return
  const next=route.ids[route.index+delta]
  if(!next||!word(next))return
  return leave(()=>editWord(next,day(),null,'',returnView,route))
 }
 function dialog(title,content,action,run,danger=false){
  const d=document.createElement('dialog')
  d.id='cardDialog';d.className='importReport'
  d.setAttribute('aria-labelledby','cardDialogTitle')
  d.innerHTML=`<h2 id="cardDialogTitle">${title}</h2>${content}
   <p role="status" id="cardNotice"></p>
   <div class="grid">${button('Cancel',()=> $('cardDialog').close(),'outline','autofocus')}${button(action,null,danger?'danger':'primary','id="cardApply"')}</div>`
  document.body.append(d)
  d.onclose=()=>d.remove()
  const submit=$('cardApply')
  submit.onclick=async()=>{
   if(submit.disabled)return
   submit.disabled=true
   if(await run())d.close()
   else {submit.disabled=false;if($('cardNotice')&&!$('cardNotice').textContent)$('cardNotice').textContent='Could not save your changes. Try again.'}
  }
  d.showModal()
  return d
 }
 function remove(selection){
  const single=typeof selection==='string'
  if(single&&$('saveWord').disabled)return
  const ids=new Set(single?[selection]:selection)
  const picked=state.words.filter(w=>ids.has(w.id))
  if(!picked.length)return
  const back=single?returnView:listReturn(),w=picked[0]
  const terms=new Set(picked.map(linked.of))
  const copies=state.words.filter(x=>terms.has(linked.of(x)))
  const names=new Map(copies.map(x=>[x.deck,deck(x.deck).name]))
  const title=single?'Delete “'+esc(w.term)+'”?':'Delete '+cardCount(picked.length)+'?'
  const describe=list=>list.map(x=>x.term+' · '+languages[sourceLang(x)]+' · '+deck(x.deck).name).join('\n')
  const summary=single?languages[sourceLang(w)]+' · '+gloss(w):describe(picked)
  const scopes=copies.length>picked.length?`
   <label class="choiceRow"><input type="radio" name="scope" checked><span>${single?'Only this card in '+esc(deck(w.deck).name):'Only the selected cards ('+picked.length+')'}</span></label>
   <label class="choiceRow"><input type="radio" name="scope" id="allCopies"><span>All ${copies.length} matching cards in ${names.size} ${names.size===1?'notebook':'notebooks'}, including other meanings in the same language</span></label>
   <p class="deleteSummary">${esc([...names.values()].join(' · '))}</p>`:''
  const d=dialog(title,`<p class="deleteSummary" id="deleteList">${esc(summary)}</p>${scopes}
   <p class="sub">This cannot be undone. Your study history will stay in Activity.</p>`,'Delete '+cardCount(picked.length),async()=>{
   const before=state.words
   const everywhere=$('allCopies')?.checked
   state.words=before.filter(x=>everywhere?!terms.has(linked.of(x)):!ids.has(x.id))
   if(!await linked.persist()){state.words=before;linked.rebuild();return false}
   back()
   toast(cardCount(before.length-state.words.length)+' deleted')
   return true
  },true)
  if(scopes)d.onchange=()=>{
   const list=$('allCopies').checked?copies:picked
   $('cardDialogTitle').textContent='Delete '+cardCount(list.length)+'?'
   $('deleteList').textContent=single&&list===picked?summary:describe(list)
   $('cardApply').textContent='Delete '+cardCount(list.length)
  }
 }
 async function organize(ids){
  if(!ids){
   const id=$('term').dataset.editId
   if($('saveWord').disabled)return
   if(snapshot()!==original){
    if(!confirm('Save changes before choosing notebooks?')||!await storeWord(id,'navigate'))return
    remember()
   }
   ids=new Set([id])
  }
  const picked=state.words.filter(w=>ids.has(w.id))
  if(!picked.length)return
  const back=$('query')?listReturn():returnView
  const pinned=new Set(state.decks.filter(d=>d.pinned).map(d=>d.id))
  const selected=new Set()
  const d=dialog('Move or copy',`<p class="break">${esc(picked.length===1?picked[0].term:cardCount(picked))} · ${esc([...new Set(picked.map(w=>deck(w.deck).name))].join(', '))}</p>
   <label class="choiceRow"><input id="keepOriginal" type="checkbox">Keep originals in their notebooks</label>
   ${field('Find notebooks','findDeck','','type="search" placeholder="Search by name"')}
   <p id="moveCount" role="status"></p><div id="destinations"></div>
   <p class="sub">Pinned notebooks appear first. Existing matches stay untouched. Extra copies share the learning level and start a separate review schedule.</p>`,
   'Apply',async()=>{
    const originals=state.words,oldDecks=state.decks
    state.decks=oldDecks.map(x=>({...x,pinned:pinned.has(x.id)}))
    const keep=$('keepOriginal').checked
    const destinations=[...selected],extra=[],seen=new Map(destinations.map(id=>[id,new Set()]))
    const key=w=>senseKey(w,sourceLang(w))
    for(const w of originals)if(seen.has(w.deck))seen.get(w.deck).add(key(w))
    let moved=0,skipped=0
    state.words=originals.map(w=>{
     if(!ids.has(w.id)||!destinations.length)return w
     let next=w
     const lang=sourceLang(w),k=key(w)
     for(const target of destinations){
      const inDeck=seen.get(target)
      if(inDeck.has(k)){skipped++;continue}
      inDeck.add(k)
      if(next===w&&!keep&&!selected.has(w.deck)){
       next={...w,lang,deck:target};moved++
      }else{
       const copy={...w,lang,id:uid(),deck:target}
       for(const field of ['s','d','last','due','miss','rotation','patternTurn'])delete copy[field]
       extra.push(copy)
      }
     }
     return next
    }).concat(extra)
    if(!await linked.persist()){
     state.decks=oldDecks;state.words=originals;linked.rebuild();return false
    }
    if(!destinations.length){
     if($('deck'))$('deck').innerHTML=options({...deckNames(),'':'＋ Create notebook'},val('deck'))
     if($('bulkDeck'))batchOptions()
     toast('Pinned notebooks saved')
    }else{
     back()
     toast(`${moved} moved · ${extra.length} copied`+(skipped?` · ${skipped} already present`:''))
    }
    return true
   })
  const render=()=>{
   const q=norm(val('findDeck'))
   const list=state.decks.filter(x=>norm(x.name).includes(q)).sort((a,b)=>+pinned.has(b.id)-+pinned.has(a.id))
   $('destinations').innerHTML=list.map(x=>`<div class="row dest">
    <label class="choiceRow grow"><input type="checkbox" data-deck="${x.id}" ${selected.has(x.id)?'checked':''}>${esc(x.name)}</label>
    <button class="link" data-pin="${x.id}" aria-pressed="${pinned.has(x.id)}" aria-label="Pin ${esc(x.name)}">${pinned.has(x.id)?'Pinned':'Pin'}</button>
    </div>`).join('')||empty('No notebooks found.')
   update()
  }
  const update=()=>{
   $('moveCount').textContent=selected.size+' selected · Choose one or more notebooks'
   $('cardApply').textContent=!selected.size?'Save pins':$('keepOriginal').checked?'Copy':'Move'
   $('cardApply').disabled=!selected.size&&!state.decks.some(x=>!!x.pinned!==pinned.has(x.id))
  }
  $('findDeck').oninput=render
  $('keepOriginal').onchange=update
  $('destinations').onchange=e=>{
   const box=e.target
   if(box.checked)selected.add(box.dataset.deck)
   else selected.delete(box.dataset.deck)
   update()
  }
  $('destinations').onclick=e=>{
   const id=e.target.dataset.pin
   if(!id)return
   if(pinned.has(id))pinned.delete(id);else pinned.add(id)
   render()
   d.querySelector(`[data-pin="${id}"]`).focus()
  }
  render()
 }
 return {start,controls,remember,changed,leave,step,organize,remove}
})()
