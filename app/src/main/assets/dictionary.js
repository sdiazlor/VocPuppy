'use strict'

// Only the selected term is sent, and only on an explicit search.
function dictionaryControls(){
 return `<div class="dictActions">
 ${button(icon('search',17)+' Search Wiktionary',()=> searchDictionary(),'link')}
 ${button('More dictionaries',()=> toggleSources(),'link','id="moreSources" aria-expanded="false" aria-controls="sources"')}</div>
 <p class="providerNote">Search sends the term and language to FreeDictionaryAPI.com for Wiktionary results.</p>
 <div id="sources" hidden>
 <p>Look up the term and share a definition or example with VocPuppy.</p>
 <div class="dictLinks">${Object.entries({wordreference:'WordReference',cambridge:'Cambridge',reverso:'Reverso Context'}).map(([key,title])=>button(title+' ↗',()=> lookup(key),'outline')).join('')}</div>
 </div>
 <div id="definitions" aria-live="polite"></div>`
}
function toggleSources(open=$('sources').hidden){
 $('sources').hidden=!open
 $('moreSources').setAttribute('aria-expanded',String(open))
}
function openExternal(url){
 if(native)prompt('url',url)
 else window.open(url,'_blank','noopener,noreferrer')
}
function lookup(provider='google'){
 const lang=val('direction'),term=val('term').replace(/\s+/g,' ')
 if(!term)return toast('Enter a word or expression')
 const q=encodeURIComponent(term),en=lang==='en',pair=en?'english-spanish':'spanish-english'
 const links={
  wordreference:'https://www.wordreference.com/es/'+(en?'translation.asp?tranword=':'en/translation.asp?spen=')+q,
  cambridge:'https://dictionary.cambridge.org/dictionary/'+pair+'/'+encodeURIComponent(norm(term).replace(/ /g,'-')),
  reverso:'https://context.reverso.net/translation/'+pair+'/'+q.replaceAll('%20','+'),
  google:'https://translate.google.com/?sl='+lang+'&tl='+opposite(lang)+'&text='+q+'&op=translate'
 }
 openExternal(links[provider])
}
async function pasteMeaning(){
 const input=$('meaning')
 try{
  const text=native?prompt('clipboard',''):await navigator.clipboard.readText()
  if(input!==$('meaning'))return
  if(text?.trim()){input.value=text.trim().replace(/\s+/g,' ');return}
 }catch{}
 input.focus();toast('Press and hold the translation field and choose Paste')
}
// Keep definitions separate even when two senses translate to the same word.
function dictionaryChoices(json,lang){
 const results=new Map()
 const clean=items=>(items||[]).filter(s=>typeof s==='string'&&s.trim()).map(s=>s.trim().replace(/\s+/g,' '))
 function visit(sense,pos){
  const tags=sense.tags||[]
  const kind=tags.includes('idiomatic')?'idiom':tags.some(t=>t==='phrasal' || t==='phrasal-verb')?'phrasal':pos
  const definition=typeof sense.definition==='string'?sense.definition.trim():''
  if(definition){
   const key=kind+'|'+norm(definition)
   const result=results.get(key)||{definition,pos:kind,examples:[],translations:[]}
   const translations=(sense.translations||[]).filter(t=>t.language?.code===opposite(lang)).map(t=>t.word)
   result.translations=[...new Set([...result.translations,...clean(translations)])]
   result.examples=[...new Set([...result.examples,...clean(sense.examples)])]
   results.set(key,result)
  }
  for(const sub of sense.subsenses||[])visit(sub,kind)
 }
 for(const entry of json.entries||[]){
  if(entry.language?.code!==lang)continue
  for(const sense of entry.senses||[])visit(sense,typeKey(entry.partOfSpeech))
 }
 return [...results.values()]
}
function filterDictionary(){
 const box=$('definitions')
 if(!box?.choices)return
 const {choices,wiki}=box
 const pos=val('pos')
 const sorted=pos?[...choices.filter(c=>c.pos===pos),...choices.filter(c=>c.pos!==pos)]:choices
 box.innerHTML='<b>Choose a meaning</b><p>English definitions · '+choices.length+(choices.length===1?' meaning':' meanings')+'</p>'
 for(const c of sorted){
  const item=document.createElement('button')
  item.className='dictChoice'
  item.innerHTML='<span class="grow"><span class="kind">'+esc(typeLabel(c.pos))+'</span>'+esc(c.definition)+
   (c.examples.length?'<small>'+esc(c.examples[0])+'</small>':'')+'</span>'+icon('plus',17)
  item.onclick=()=>applySense(c,wiki)
  box.appendChild(item)
 }
 box.insertAdjacentHTML('beforeend','<div class="credits">'+button('Wiktionary',null,'link','id="wikiPage"')+' · '+
  button('FreeDictionaryAPI.com',()=> openExternal('https://freedictionaryapi.com/'),'link')+' · '+
  button('CC BY-SA 4.0',()=> openExternal('https://creativecommons.org/licenses/by-sa/4.0/'),'link')+'</div>')
 $('wikiPage').onclick=()=>openExternal(wiki)
 box.scrollTop=0
}
function addExample(text){
 const examples=val('example').split('\n').map(s=>s.trim()).filter(Boolean)
 if(!examples.includes(text))examples.push(text)
 $('example').value=examples.join('\n');renderExampleAudio()
}
function applySense(c,wiki){
 const remaining=$('definitions').choices.filter(choice=>choice!==c)
 $('term').remaining=remaining.length?{choices:remaining,wiki}:null
 // Do not discard text selected in a book or typed by the learner.
 const example=$('example')
 const retained=example.value.split('\n').filter(line=>!example.suggested?.has(line))
 example.value=retained.join('\n').trim()
 example.suggested=new Set()
 const add=text=>{
  if(!example.value.split('\n').includes(text))example.suggested.add(text)
  addExample(text)
 }
 $('definition').value=c.definition
 $('definitionLang').value='en';syncDefinitionLang()
 if(!val('pos')||$('pos').dataset.auto==='true'){
  setType(c.pos);$('pos').dataset.auto='true'
 }
 if(!val('example')&&c.examples.length)add(c.examples[0])
 const extras=$('extraExamples')
 extras.replaceChildren()
 for(const text of c.examples){
  if(example.value.split('\n').includes(text))continue
  const item=document.createElement('button')
  item.className='addExample'
  item.innerHTML=icon('plus',16)+esc(text)
  item.onclick=()=>{add(text);item.remove()}
  extras.appendChild(item)
 }
 if(!val('example'))extras.textContent='This meaning has no example. Write a sentence or share one from your reading.'
 const translations=$('translations')
 translations.replaceChildren()
 if($('meaning').dataset.suggested===$('meaning').value)$('meaning').value=''
 for(const text of c.translations){
  const item=document.createElement('button')
  item.textContent=text;item.className='soft'
  item.onclick=()=>{$('meaning').value=text;$('meaning').dataset.suggested=text}
  translations.appendChild(item)
 }
 const credit='Wiktionary · FreeDictionaryAPI.com · CC BY-SA 4.0 · '+wiki
 if(!val('notes').includes(credit))$('notes').value=[val('notes'),credit].filter(Boolean).join(' — ')
 renderExampleAudio();clearDictionary();toggleSources(false)
 $('definition').scrollIntoView({block:'center'})
}
let dictionaryRequest
function clearDictionary(){
 dictionaryRequest?.abort();dictionaryRequest=null
 if($('definitions')){delete $('definitions').choices;$('definitions').replaceChildren()}
}
async function searchDictionary(){
 const term=norm(val('term')).replace(/\s+/g,' ').replaceAll('’',"'"),lang=val('direction')
 if(!term)return toast('Enter a word or expression')
 if(term.length>160||!/[a-záéíóúüñ]/i.test(term))return toast('Choose a shorter word or expression')
 clearDictionary()
 const panel=$('definitions'),request=new AbortController()
 dictionaryRequest=request
 const timeout=setTimeout(()=>request.abort(),12000)
 panel.textContent='Searching Wiktionary…'
 try{
  const response=await fetch('https://freedictionaryapi.com/api/v1/entries/'+lang+'/'+encodeURIComponent(term)+'?translations=true',
   {signal:request.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
  if(!response.ok&&response.status!==404)throw Error()
  const json=response.ok?await response.json():{}
  if(request.signal.aborted||panel!==$('definitions'))return
  const choices=dictionaryChoices(json,lang)
  if(!choices.length){
   panel.textContent='No definitions found. Try another dictionary.'
   toggleSources(true);return
  }
  const source=json.source?.url
  const wiki=typeof source==='string'&&source.startsWith('https://en.wiktionary.org/wiki/')?source:
   'https://en.wiktionary.org/wiki/'+encodeURIComponent(term.replaceAll(' ','_'))
  panel.choices=choices;panel.wiki=wiki
  filterDictionary()
 }catch{
  if(request!==dictionaryRequest||panel!==$('definitions'))return
  panel.textContent='Could not reach Wiktionary. Enter a definition or try another dictionary.'
  toggleSources(true)
 }finally{
  clearTimeout(timeout)
  if(request===dictionaryRequest)dictionaryRequest=null
 }
}

// Read the headword from shared dictionary links. Never load a supplied URL.
function sharedDictionary(text){
 const match=text.match(/https?:\/\/[^\s<>"“”]+/i)
 if(!match)return null
 try{
  const url=new URL(match[0]),host=url.hostname.replace(/^www\./,'')
  const parts=url.pathname.split('/').filter(Boolean)
  const last=decodeURIComponent((parts.at(-1)||'').replace(/\+/g,' ')).replaceAll('+',' ')
  let lang,term
  if(host==='wordreference.com'){
   const en=url.searchParams.get('tranword'),es=url.searchParams.get('spen')
   if(en||es){lang=en?'en':'es';term=en||es}
   else if(['enes','esen'].includes(parts[0])&&parts.length>1){lang=parts[0].slice(0,2);term=last}
  }else if(host==='dictionary.cambridge.org'||host==='context.reverso.net'){
   const pair=parts.at(-2)
   if(['english-spanish','ingles-espanol'].includes(pair))lang='en'
   if(['spanish-english','espanol-ingles'].includes(pair))lang='es'
   term=host==='dictionary.cambridge.org'?last.replaceAll('-',' '):last
  }else if(host==='translate.google.com'){
   lang=url.searchParams.get('sl');term=url.searchParams.get('text')
  }
  if(term?.trim()&&['en','es'].includes(lang))return {lang,term:term.trim()}
 }catch{}
 return null
}
function importText(text){
 const link=text.match(/https?:\/\/[^\s<>"“”]+/i)?.[0]
 if(link){$('origin').value=link;$('sourceFields').open=true}
 const entry=sharedDictionary(text)
 if(entry){
  $('direction').value=entry.lang;syncDirection()
  closeReader();fillSelection(entry.term,'')
  return
 }
 if(link){
  text=text.replace(link,'').trim()
  if(!text){$('sourceFields').open=true;return toast('Link saved as the source. Enter the term.')}
 }
 const pair=text.trim().match(/^([^\n\t→]{1,160}?)(?:\t|→|\s+·\s+)([^\n\t→]{1,300})$/)
 if(pair&&pair[1].trim()&&pair[2].trim()){
  closeReader();fillSelection(pair[1].trim(),'');$('translation').open=true;$('meaning').value=pair[2].trim()
  return
 }
 loadText(text)
}
