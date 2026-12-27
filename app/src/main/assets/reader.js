// TXT and EPUB passages are temporary. PDFs use the persistent library in pdf.js.
let reader
function readerControls(){
 reader=null
 return `<div class="grid sources">
 ${button(icon('clipboard',19)+' Paste text',()=> pasteText(),'soft')}
 ${button(icon('book',19)+' Open book',()=> $('bookFile').click(),'outline')}</div>
 <input id="bookFile" type="file" multiple accept=".txt,.epub,.pdf,text/plain,application/epub+zip,application/pdf" hidden data-change="bookFile">`
}
function openReader(){
 const panel=$('reader')
 $('saveMore').hidden=true
 panel.hidden=false
 panel.scrollIntoView({block:'start'})
 panel.innerHTML=`<label>Book text or excerpt<textarea id="passage" rows="4" placeholder="Paste an excerpt here…">${esc(reader?.text||'')}</textarea></label>
 ${button('Select words',()=> loadText(val('passage')),'soft full')}
 <p class="sub">You can also select a passage in your reader and share it with VocPuppy.</p>`
}
async function pasteText(){
 const panel=$('reader')
 try{
  const text=native?prompt('clipboard',''):await navigator.clipboard.readText()
  if(panel!==$('reader'))return
  if(text?.trim())return importText(text)
 }catch{}
 openReader();$('passage').focus();toast('Press and hold the field and choose Paste')
}
async function readBook(file){
 if(!file)return
 if(/\.pdf$/i.test(file.name)||file.type==='application/pdf')return pdfBooks.importFile(file)
 const panel=$('reader')
 const epub=/\.epub$/i.test(file.name)||file.type==='application/epub+zip'
 if(file.size>(epub?32:10)*1024*1024)return toast('Choose an EPUB up to 32 MB or a TXT up to 10 MB')
 try{
  const text=epub?await epubText(file):await file.text()
  if(panel!==$('reader'))return
  if(text.includes('\0')||text.startsWith('%PDF')||text.startsWith('PK\x03\x04'))throw Error()
  $('origin').value=file.name;$('sourceFields').open=true
  loadText(text,false)
 }catch{toast(epub?'Could not read the EPUB. Try sharing text from your reader.':'Choose a UTF-8 TXT or an unprotected EPUB')}
}
async function receiveText(text){
 if(!text?.trim())return
 if(document.querySelector('dialog[open]:not(#pdfReader)'))return toast('Finish the open dialog, then share again.')
 if($('quickTerm')&&!await pdfBooks.leaveQuick())return
 if($('term')&&val('term')&&!sharedDictionary(text)&&text.length<=1200){
  // Let a dictionary share a result back into the open draft.
  $('shareDialog')?.remove()
  const dialog=document.createElement('dialog')
  dialog.id='shareDialog'
  dialog.innerHTML='<h2>Shared text</h2><p class="break sub">'+esc(text)+'</p>'+
    button('Use as definition',null,'primary full')+button('Add as example',null,'soft full')+button('Use as translation',null,'outline full')+button('Save as source',null,'outline full')+button('Create another card',null,'outline full')+button('Cancel',null,'link full')
  const [define,example,use,source,create,cancel]=dialog.querySelectorAll('button')
  const value=text.trim().replace(/\s+/g,' ')
  define.onclick=()=>{$('definition').value=value;dialog.close()}
  example.onclick=()=>{addExample(value);dialog.close()}
  use.onclick=()=>{$('translation').open=true;$('meaning').value=value;dialog.close()}
  source.onclick=()=>{$('origin').value=value;$('sourceFields').open=true;dialog.close()}
  create.onclick=()=>{dialog.close();cardTools.leave(()=>{editWord();importText(text)})}
  cancel.onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  root.appendChild(dialog);dialog.showModal()
  return
 }
 if($('term'))return cardTools.leave(()=>{editWord();importText(text)})
 if(($('card')||$('name')||$('goal'))&&!confirm('Leave this screen and open the shared text?'))return
 editWord()
 importText(text)
}
function pasteTerm(event){
 const text=event.clipboardData?.getData('text/plain')
 if(!text||!text.trim()||val('term')||!$('reader'))return
 event.preventDefault()
 importText(text)
}
function loadText(raw,auto=true){
 const text=raw.trim().replace(/\r\n?/g,'\n')
 if(!text)return toast('Paste a passage first')
 const starts=passageStarts(text)
 reader={text,starts,page:0,anchor:null}
 const panel=$('reader')
 panel.hidden=false
 panel.scrollIntoView({block:'start'})
 renderPassage(text,starts,auto)
}
function passageStarts(text){
 const starts=[0]
 // Keep the DOM small even for a complete novel. Never split a normal word.
 while(starts.at(-1)+900<text.length){
  const next=starts.at(-1)+900
  let end=next
  while(end<text.length&&!/\s/.test(text[end])&&end<next+200)end++
  starts.push(end)
 }
 return starts
}
function renderPassage(text,starts,auto){
 const panel=$('reader')
 $('saveMore').hidden=false
 panel.innerHTML=`<div class="row"><b class="grow">Select from the text</b>
 ${button('Edit',()=> openReader(),'link')}${circle('close',()=> closeReader(),'Close text')}</div>
 <p>Tap a word. For an expression, tap the first and last words.</p>
 ${starts.length>1?`<div class="row pager">${circle('back',()=> showPassage(reader.page-1),'Previous page')}<span class="grow center" id="position"></span>${circle('go',()=> showPassage(reader.page+1),'Next page')}</div>
 <form class="row" data-submit="findPassage"><input id="findText" aria-label="Search book" placeholder="Search book"><button class="link">Search</button></form>`:''}
 <div id="passageWords" lang="${val('direction')}"></div>
 <div class="row">${button('New selection',()=> resetRange(),'link grow')}${button('Use all',()=> selectAllText(),'link grow',text.length>900?'hidden':'')}</div>`
 showPassage(0)
 if(auto&&text.length<=100&&text.split(/\s+/).length<=8&&!text.includes('\n'))selectAllText()
 else resetRange()
}
function closeReader(){
 reader=null;$('saveMore').hidden=true;$('reader').hidden=true;$('reader').innerHTML=''
}
function showPassage(page){
 const {starts,text}=reader
 if(page<0||page>=starts.length)return
 reader.page=page
 if($('position'))$('position').textContent=(page+1)+' / '+starts.length
 const part=text.slice(starts[page],starts[page+1])
 let html='',last=0
 for(const m of part.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’‐‑-][\p{L}\p{M}\p{N}]+)*/gu)){
  const start=starts[page]+m.index,end=start+m[0].length
  html+=esc(part.slice(last,m.index))+button(esc(m[0]),()=> pickRange(start,end),'token',`data-start="${start}" data-end="${end}"`)
  last=m.index+m[0].length
 }
 const box=$('passageWords')
 box.innerHTML=html+esc(part.slice(last));box.scrollTop=0
 highlight()
}
function findPassage(){
 const q=val('findText')
 if(!q)return
 const text=reader.text.toLowerCase(),needle=q.toLowerCase()
 let index=text.indexOf(needle,reader.query===q?reader.next:0)
 if(index<0)index=text.indexOf(needle)
 if(index<0)return toast('Text not found')
 reader.query=q;reader.next=index+needle.length
 let page=reader.starts.findIndex(n=>n>index)
 showPassage((page<0?reader.starts.length:page)-1)
 reader.anchor=null
 setRange(index,reader.next)
 document.querySelector('.token.selected')?.scrollIntoView({block:'nearest'})
}
function highlight(){
 for(const el of document.querySelectorAll('.token')){
  const selected=+el.dataset.start<reader.end&&+el.dataset.end>reader.start
  el.classList.toggle('selected',selected)
  el.setAttribute('aria-pressed',selected)
 }
}
function selectAllText(){
 reader.anchor=null;setRange(0,reader.text.length)
}
function resetRange(){
 reader.anchor=null;reader.start=reader.end=0
 highlight()
 fillSelection('','')
}
function pickRange(start,end){
 const first=reader.anchor
 reader.anchor=first?null:{start,end}
 setRange(Math.min(first?.start??start,start),Math.max(first?.end??end,end))
}
function setRange(start,end){
 if(end-start>900){reader.anchor=null;return toast('Choose a shorter passage')}
 Object.assign(reader,{start,end})
 highlight()
 const {term,example}=selectedPhrase(reader.text,start,end)
 fillSelection(term,example)
}
function selectedPhrase(text,start,end){
 const term=text.slice(start,end).replace(/\s+/g,' ')
 const before=text.slice(Math.max(0,start-160),start).split(/[.!?\n]/).pop()
 const after=text.slice(end,end+160).match(/^[^.!?\n]*[.!?]?/)[0]
 const example=(before+term+after).trim()
 return {term,example:example===term?'':example}
}
function fillSelection(term,example){
 if(val('term')!==term){
  $('definition').value='';$('definitionLang').value=val('direction');syncDefinitionLang()
  $('meaning').value='';$('translation').open=false
  if($('pos').dataset.auto==='true')setType('')
  $('example').suggested=null
 }
 $('term').value=term
 $('example').value=example
 renderExampleAudio();termChanged()
}
