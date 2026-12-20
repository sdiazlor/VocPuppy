'use strict'

// The same self-contained PDF.js build runs in WebView and the offline HTML file.
// Only bundled modules are executed. PDF actions, forms and links are never run.
const pdfBooks=(()=>{
 const metaKey='pdf.meta.',fileKey='pdf.file.',resumeKey='vocpuppy.pdf.resume.'
 let engine,current,classicWorkerUrl
 async function unpack(name){
  if(!Object.hasOwn(pdfAssets,name))throw Error('Missing PDF resource')
  const bytes=Uint8Array.from(atob(pdfAssets[name]),c=>c.charCodeAt(0))
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
 }
 class PdfResources{
  fetch({filename}){return unpack(filename)}
 }
 async function loadEngine(){
  const url=async name=>URL.createObjectURL(new Blob([await unpack(name)],{type:'text/javascript'}))
  const src=await url('pdf.min.mjs')
  try{
   const lib=await import(src)
   lib.GlobalWorkerOptions.workerSrc=await url('pdf.worker.min.mjs')
   return lib
  }finally{URL.revokeObjectURL(src)}
 }
 // The file:// origin in WebView cannot import the nested blob wrapper
 // normally created for cross-origin workers. Start the bundled worker directly.
 async function fileWorker(lib){
  if(location.protocol!=='file:'||!window.Worker)return
  let port
  try{
   if(!classicWorkerUrl){
    // Adapt the pinned PDF.js worker for classic workers on opaque file origins.
    const source=new TextDecoder().decode(await unpack('pdf.worker.min.mjs'))
    const classic=source.replaceAll('import.meta.url','self.location.href').replace('export{WorkerMessageHandler};','')
    classicWorkerUrl=URL.createObjectURL(new Blob([classic],{type:'text/javascript'}))
   }
   port=new Worker(classicWorkerUrl)
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(reject,5000)
    port.onmessage=()=>{clearTimeout(timer);resolve()}
    port.onerror=()=>{clearTimeout(timer);reject()}
   })
   port.onmessage=port.onerror=null
   return new lib.PDFWorker({port})
  }catch{port?.terminate()} // Let PDF.js use its built-in fallback.
 }
 function releaseWorker(worker){
  if(!worker)return
  worker.port?.terminate()
  worker.destroy()
 }
 // Keep large files out of the vocabulary record, backups and progress writes.
 // The file and its first bookmark are committed together.
 function transaction(write,run){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('app',write?'readwrite':'readonly')
   tx.onabort=()=>reject(tx.error)
   let request
   try{request=run(tx.objectStore('app'))}catch(error){tx.abort();reject(error);return}
   tx.oncomplete=()=>resolve(request?.result)
  })
 }
 const read=key=>transaction(false,s=>s.get(key))
 const list=()=>transaction(false,s=>s.getAll(IDBKeyRange.bound(metaKey,metaKey+'\uffff')))
 // The browser may cancel pending IndexedDB transactions on tab close.
 // Recover only the small position record, never the PDF itself, from localStorage.
 function latest(m){
  if(!m)return
  try{
   const p=JSON.parse(localStorage.getItem(resumeKey+m.id))
   if(p?.last>m.last&&Number.isInteger(p.page)&&p.page>0&&p.page<=m.pages){
    const {page,text,zoom,font,x,y,last}=p
    if(typeof text==='boolean'&&[zoom,font,x,y].every(Number.isFinite))
     Object.assign(m,{page,text,zoom,font,x,y,last})
   }
  }catch{}
  return m
 }
 const ordered=async()=>(await list()).map(latest).sort((a,b)=>b.last-a.last)
 const progress=m=>'Page '+m.page+' of '+m.pages
 const title=m=>m.name.replace(/\.(pdf|epub|txt)$/i,'')||m.name
 const count=n=>n+(n===1?' document':' documents')
 const unavailable='Local storage is unavailable. Reopen VocPuppy with storage enabled to save books.'
 async function summary(){
  const box=$('pdfHome')
  if(!db||!box)return
  try{
   const all=await ordered()
   if(box.isConnected&&all.length)box.querySelector('small').textContent=count(all.length)+' · '+progress(all[0])+' in '+title(all[0])
  }catch{}
 }
 function library(){
  show(header('Book library','home()',button(icon('plus',18)+' Add books',"$('pdfFile').click()",'primary','id="pdfAdd"'))+
   '<input id="pdfFile" hidden type="file" multiple accept=".pdf,.epub,.txt,application/pdf,application/epub+zip,text/plain" onchange="pdfBooks.importFiles([...this.files]);this.value=\'\'">'+
   '<div id="pdfShelf" aria-live="polite"></div>'+
   '<p class="pdfNote">Select one or more PDF, EPUB or TXT files. Books and reading positions stay on this device, separate from vocabulary backups.</p>','home')
  refreshShelf()
 }
 async function refreshShelf(){
  const shelf=$('pdfShelf')
  if(!shelf)return
  try{
   const all=await ordered()
   if(!shelf.isConnected)return
   if(!all.length){
    shelf.innerHTML=`<section class="pdfEmpty"><span class="stamp">${icon('document',32)}</span>
     <h2>Your reading shelf</h2><p>Add books to read offline. Pick up where you left off or turn a phrase into a card.</p>
     ${button('Choose books',"$('pdfFile').click()",'primary')}</section>`
    return
   }
   shelf.innerHTML=(all.length>3?'<input id="pdfFilter" type="search" aria-label="Find a book" placeholder="Find a book">':'')+
    '<div id="pdfResults">'+heading(all[0].last?'Continue reading':'On your shelf')+row(all[0],true)+(all.length>1?
    heading('More books','<small>'+count(all.length-1)+'</small>')+all.slice(1).map(m=>row(m,false)).join(''):'')+'</div>'
   if($('pdfFilter')){
    const results=$('pdfResults'),original=results.innerHTML
    $('pdfFilter').oninput=()=>{
     const q=norm(val('pdfFilter'))
     results.innerHTML=q?(all.filter(m=>norm(m.name).includes(q)).map(m=>row(m,false)).join('')||empty('No matching books.')):original
    }
   }
  }catch{
   if(shelf.isConnected){shelf.textContent=unavailable;$('pdfAdd').disabled=true}
  }
 }
 function row(m,first){
  const name=esc(title(m)),id=esc(m.id)
  return `<article class="pdfItem${first?' recent':''}" data-id="${id}">
   <button type="button" class="pdfOpen" onclick="pdfBooks.open(this.closest('article').dataset.id)">
    ${m.cover?`<img alt="" src="${esc(m.cover)}">`:`<span class="bookCover">${icon('book',22)}${m.format==='epub'?'EPUB':'TXT'}</span>`}
    <span class="pdfInfo"><b>${name}</b>
     <small>${progress(m)} · ${m.format?m.format.toUpperCase():m.text?'Text view':'Page view'}</small>
     <span class="track"><i style="width:${100*m.page/m.pages}%"></i></span>
     <span class="pdfResume">${first&&m.last?'Resume':'Open'} ${icon('go',16)}</span>
    </span>
   </button>
   ${button(icon('trash',19),"pdfBooks.remove(this.closest('article').dataset.id)",'pdfDelete','aria-label="Remove '+name+'"')}
  </article>`
 }
 async function remove(id){
  try{
   const m=await read(metaKey+id)
   if(!m||!confirm('Remove “'+m.name+'” and its saved position from this device? Your cards and original file will stay intact.'))return
   await transaction(true,s=>{s.delete(metaKey+id);s.delete(fileKey+id)})
   try{localStorage.removeItem(resumeKey+id)}catch{}
   refreshShelf()
  }catch{toast('Could not remove this book. Please try again.')}
 }
 async function identify(bytes){
  if(!globalThis.crypto?.subtle)return uid()
  const digest=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')
 }
 async function loadPdf(session,data){
  session.starting=true
  const lib=await (engine??=loadEngine().catch(error=>{engine=null;throw error}))
  session.starting=false
  if(session.dialog&&session!==current)return
  session.worker=await fileWorker(lib)
  if(session.dialog&&session!==current){releaseWorker(session.worker);return}
  const task=session.task=lib.getDocument({worker:session.worker,data:new Uint8Array(data),
   BinaryDataFactory:PdfResources,useWorkerFetch:false,disableWorkerRendering:true,
   enableXfa:false,canvasMaxAreaInBytes:24000000,maxImageSize:32000000})
  session.doc=await task.promise
  if(!session.doc.numPages)throw Error()
 }
 async function storeBook(file){
  if(!db)throw imports.error(unavailable)
  const type=/\.(pdf|epub|txt)$/i.exec(file.name)?.[1].toLowerCase()||
   ({'application/pdf':'pdf','application/epub+zip':'epub','text/plain':'txt'})[file.type]
  if(!type)throw imports.error('Choose PDF, EPUB or TXT.')
  const limit={pdf:64,epub:32,txt:10}[type]
  if(!file.size||file.size>limit*1024*1024)throw imports.error('Choose a non-empty file up to '+limit+' MB.')
  let data=await file.arrayBuffer()
  const id=await identify(data)
  if(await read(metaKey+id))return {id,added:false,message:'Already on your shelf. Position kept.'}
  const m={id,name:file.name,page:1,text:type!=='pdf',zoom:0,font:0,x:0,y:0,last:0}
  if(type==='pdf'){
   const session={}
   try{
    if(!new TextDecoder().decode(data.slice(0,1024)).includes('%PDF-'))throw Error()
    await loadPdf(session,data.slice(0))
    const page=await session.doc.getPage(1)
    const {width,height}=page.getViewport({scale:1})
    const viewport=page.getViewport({scale:Math.min(170/width,230/height)})
    const canvas=document.createElement('canvas')
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height)
    await page.render({canvas,viewport,background:'#fff'}).promise
    m.cover=thumbnail(canvas);m.pages=session.doc.numPages
   }catch(e){throw imports.error(e.name==='PasswordException'?'Choose an unlocked PDF.':'Could not read the PDF.')}
   finally{await session.task?.destroy().catch(()=>{});releaseWorker(session.worker)}
  }else{
   m.format=type
   try{
    data=(type==='epub'?await epubText(file):new TextDecoder('utf-8',{fatal:true}).decode(data)).trim().replace(/\r\n?/g,'\n')
    if(!data||data.includes('\0')||data.startsWith('%PDF-'))throw Error()
    m.pages=passageStarts(data).length
   }catch{throw imports.error(type==='epub'?'Choose an unprotected EPUB.':'Choose a UTF-8 text file.')}
  }
  try{await transaction(true,s=>{s.add(data,fileKey+id);s.add(m,metaKey+id)})}
  catch{throw imports.error('Could not save this book. Check free space.')}
  return {id,added:true,message:'Added · '+m.pages+(m.pages===1?' page':' pages')}
 }
 async function importFiles(files){
  if(!files.length)return
  if(files.length===1){
   const file=files[0]
   if(/\.pdf$/i.test(file.name)||file.type==='application/pdf')return importFile(file)
   try{const item=await storeBook(file);return open(item.id)}
   catch(error){return toast(error.publicMessage||'Could not open this book.')}
  }
  return imports.run(files,'Import books',storeBook,refreshShelf)
 }
 function importFile(file){
  if(!file)return
  if(!file.size||file.size>64*1024*1024)return toast('Choose a non-empty PDF up to 64 MB')
  return open(null,file)
 }
 function readerDialog(){
  const d=document.createElement('dialog')
  d.id='pdfReader'
  d.setAttribute('aria-label','PDF reader')
  d.innerHTML=`<header>${circle('back','pdfBooks.close()','Close PDF')}
    <div class="grow"><h1 id="pdfTitle">Opening PDF…</h1><small id="pdfStatus" role="status">Loading…</small></div>
    ${button('Text view','pdfBooks.toggle()','soft','id="pdfToggle" disabled')}</header>
   <div id="pdfPane" tabindex="0" aria-label="Document page"></div>
   <div id="pdfSelection" class="row" hidden><span id="pdfHint" class="grow"></span>
    ${button('Clear','pdfBooks.clear()','link','id="pdfClear" hidden')}
    ${button('Add card','pdfBooks.addCard()','primary','id="pdfCard" disabled')}</div>
   <div id="pdfBar" hidden>
    ${circle('back','pdfBooks.step(-1)','Previous PDF page')}
    <form onsubmit="pdfBooks.jump();return false"><input type="number" inputmode="numeric" min="1" id="pdfNumber" aria-label="Page number" required><span id="pdfTotal"></span></form>
    ${circle('go','pdfBooks.step(1)','Next PDF page')}
    <span class="grow"></span>
    ${circle('minus','pdfBooks.zoom(-1)','Zoom out')}${circle('plus','pdfBooks.zoom(1)','Zoom in')}
   </div>`
  d.oncancel=e=>{e.preventDefault();close()}
  d.onkeydown=e=>{
   if(e.target.tagName==='INPUT'||!current?.ready)return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
  }
  clearTimeout(toastTimer)
  $('toast').textContent=''
  d.append($('toast'))
  document.body.append(d);d.showModal()
  return d
 }
 async function open(id,file){
  if(!db)return toast(unavailable)
  if(current)return
  const session=current={dialog:readerDialog(),editor:$('term'),ready:false}
  try{
   const data=file?await file.arrayBuffer():await read(fileKey+id)
   if(!data)throw Error()
   if(file){
    const header=new TextDecoder().decode(data.slice(0,1024))
    if(!header.includes('%PDF-'))throw Error()
    id=await identify(data)
   }
   const prior=latest(await read(metaKey+id))
   if(!prior&&!file)throw Error()
   if(session!==current)return
   $('pdfTitle').textContent=prior?title(prior):file.name
   if(prior?.format){
    session.passages={text:data,starts:passageStarts(data)}
    session.dialog.setAttribute('aria-label','Book reader')
   }else await loadPdf(session,prior?data:data.slice(0))
   if(session!==current)return
   const m=session.meta=prior||{id,name:file.name,pages:session.doc.numPages,page:1,text:false,zoom:0,font:0,x:0,y:0,last:Date.now()}
   $('pdfTitle').textContent=title(m)
   $('pdfNumber').max=m.pages
   $('pdfTotal').textContent='/ '+m.pages
   $('pdfPane').onscroll=()=>schedule(session)
   await display(session,m.page,m.text)
   if(session!==current)return
   if(!prior){
    m.cover=thumbnail($('pdfCanvas'))
    session.storing=true
    await transaction(true,s=>{s.put(data,fileKey+id);s.put(m,metaKey+id)})
    session.storing=false
    if(session!==current){refreshShelf();return}
   }
   session.ready=true
   controls(session)
   restore($('pdfPane'),m)
   savePosition(session)
  }catch(error){
   if(session!==current)return
   const msg=session.storing?'Could not save this PDF. Check the free space on your device.':
    error?.name==='PasswordException'?'This PDF is password-protected. Choose an unlocked copy.':
    session.starting?'Could not start the reader. Update your browser or Android System WebView.':
    'Could not open this PDF. Try another unlocked file.'
   close();toast(msg)
  }
 }
 function thumbnail(canvas){
  const thumb=document.createElement('canvas')
  const scale=Math.min(170/canvas.width,230/canvas.height)
  thumb.width=Math.max(1,Math.round(canvas.width*scale))
  thumb.height=Math.max(1,Math.round(canvas.height*scale))
  thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height)
  return thumb.toDataURL('image/jpeg',.76)
 }
 function position(pane){
  return {x:pane.scrollLeft/Math.max(1,pane.scrollWidth-pane.clientWidth),
          y:pane.scrollTop/Math.max(1,pane.scrollHeight-pane.clientHeight)}
 }
 function restore(pane,m){
  pane.scrollLeft=m.x*(pane.scrollWidth-pane.clientWidth)
  pane.scrollTop=m.y*(pane.scrollHeight-pane.clientHeight)
 }
 function schedule(s){
  if(current!==s||!s.ready||s.busy||s.timer)return
  s.timer=setTimeout(()=>flush(false),250)
 }
 function flush(checkpoint=true){
  const s=current
  if(!s?.ready)return
  clearTimeout(s.timer);s.timer=null
  if(!s.busy)savePosition(s,checkpoint)
 }
 function savePosition(s,checkpoint=false){
  const m=s.meta
  Object.assign(m,position($('pdfPane')),{last:Date.now()})
  const key=resumeKey+m.id
  if(checkpoint){
   const {page,text,zoom,font,x,y,last}=m
   try{localStorage.setItem(key,JSON.stringify({page,text,zoom,font,x,y,last}))}catch{}
  }
  // Check existence inside the transaction so another tab cannot resurrect a removed PDF.
  const snapshot={...m}
  const version=s.saving=uid()
  $('pdfStatus').textContent='Saving…'
  transaction(true,store=>{
   const check=store.count(metaKey+m.id)
   check.onsuccess=()=>{
    if(check.result)store.put(snapshot,metaKey+m.id)
    else store.transaction.abort()
   }
  }).then(()=>{
   try{
    if(JSON.parse(localStorage.getItem(key))?.last<=snapshot.last)localStorage.removeItem(key)
   }catch{}
   if(s===current&&s.saving===version&&!s.busy)$('pdfStatus').textContent='Position saved'
  }).catch(()=>{
   if(s===current)$('pdfStatus').textContent='Position not saved'
   else toast('Could not save your reading position')
  })
 }
 function close(){
  const s=current
  if(!s)return
  flush()
  current=null
  document.body.append($('toast'))
  s.dialog.close();s.dialog.remove()
  s.render?.cancel()
  if(s.task)s.task.destroy().catch(()=>{}).finally(()=>releaseWorker(s.worker))
  else releaseWorker(s.worker)
  refreshShelf()
 }
 function controls(s){
  const m=s.meta,bar=$('pdfBar'),buttons=bar.querySelectorAll('button')
  const level=m.text?m.font:m.zoom
  bar.hidden=false
  $('pdfToggle').textContent=m.text?'Page view':'Text view'
  $('pdfToggle').hidden=!!m.format
  $('pdfToggle').disabled=s.busy
  $('pdfNumber').value=m.page
  $('pdfNumber').disabled=s.busy
  buttons[0].disabled=s.busy||m.page===1
  buttons[1].disabled=s.busy||m.page===m.pages
  buttons[2].disabled=s.busy||level===(m.text?-1:0)
  buttons[3].disabled=s.busy||level===4
  $('pdfSelection').hidden=!m.text||!s.words||s.busy
 }
 function applyZoom(m){
  if(m.text)$('pdfText').style.fontSize=(18+m.font*2)+'px'
  else $('pdfCanvas').style.width=(100+m.zoom*50)+'%'
 }
 function zoom(delta){
  const s=current
  if(!s?.ready||s.busy)return
  const m=s.meta,pane=$('pdfPane'),key=m.text?'font':'zoom',before=position(pane)
  m[key]=Math.max(m.text?-1:0,Math.min(4,m[key]+delta))
  applyZoom(m);restore(pane,before);controls(s);flush()
 }
 async function display(s,page,text){
  const m=s.meta,pane=$('pdfPane')
  const offset=page===m.page?position(pane):{x:0,y:0}
  s.busy=true
  if(s.ready)controls(s)
  $('pdfStatus').textContent='Opening page '+page+'…'
  const pdfPage=s.passages?null:await s.doc.getPage(page)
  if(current!==s)return
  let content,words=''
  if(s.passages){
   words=s.passages.text.slice(s.passages.starts[page-1],s.passages.starts[page]).trim()
   content=textPage(words)
  }else if(text){
   const {items}=await pdfPage.getTextContent()
   if(current!==s)return
   // PDF.js emits separate end-of-line items and explicit spaces between runs.
   words=items.map(it=>(it.str||'')+(it.hasEOL?'\n':'')).join('')
    .replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').trim()
   content=textPage(words)
  }else{
   content=document.createElement('canvas')
   content.id='pdfCanvas'
   content.setAttribute('aria-label','PDF page '+page)
   const {width,height}=pdfPage.getViewport({scale:1})
   // Bound raster memory on phones, including unusually tall scans.
   const scale=Math.min(Math.max(1350,pane.clientWidth*2)/width,4096/Math.max(width,height),Math.sqrt(4500000/(width*height)))
   const viewport=pdfPage.getViewport({scale})
   content.width=Math.ceil(viewport.width);content.height=Math.ceil(viewport.height)
   s.render=pdfPage.render({canvas:content,viewport,background:'#fff'})
   await s.render.promise
   if(current!==s)return
   s.render=null
  }
  pdfPage?.cleanup()
  Object.assign(m,{page,text})
  s.words=words
  pane.replaceChildren(content)
  applyZoom(m)
  clear()
  s.busy=false
  if(s.ready){controls(s);restore(pane,offset)}
 }
 async function change(page,text){
  const s=current
  if(!s?.ready||s.busy)return
  if(!Number.isInteger(page)||page<1||page>s.meta.pages){
   $('pdfNumber').value=s.meta.page
   return
  }
  flush(false)
  try{
   await display(s,page,text)
   if(current!==s)return
   savePosition(s)
  }catch{
   if(current!==s)return
   s.busy=false;s.render=null
   controls(s)
   $('pdfStatus').textContent='Could not load this page'
  }
 }
 function toggle(){change(current.meta.page,!current.meta.text)}
 function jump(){$('pdfNumber').blur();change(+$('pdfNumber').value,current.meta.text)}
 function step(n){change(current.meta.page+n,current.meta.text)}
 function textPage(text){
  const section=document.createElement('section')
  section.id='pdfText'
  if(!text){
   section.innerHTML='<p class="empty">This page has no selectable text. Use Page view to read a scan or illustration.</p>'
   return section
  }
  section.onclick=e=>{
   const token=e.target.closest('.token')
   if(token)selectWord(token)
  }
  let last=0,html=''
  for(const match of text.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’‐‑-][\p{L}\p{M}\p{N}]+)*/gu)){
   const start=match.index,end=start+match[0].length
   html+=esc(text.slice(last,start))+`<button type="button" class="token" data-start="${start}" data-end="${end}">${esc(match[0])}</button>`
   last=end
  }
  section.innerHTML=html+esc(text.slice(last))
  return section
 }
 function clear(){
  const s=current
  s.anchor=s.selection=null
  s.dialog.querySelectorAll('.token.selected').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false')})
  $('pdfHint').textContent='Tap a word, or the first and last words of a phrase.'
  $('pdfClear').hidden=true
  $('pdfCard').disabled=true
  $('pdfCard').textContent=s.editor?'Use text':'Add card'
 }
 function selectWord(el){
  const s=current,first=s.anchor
  const start=+el.dataset.start,end=+el.dataset.end
  const a=Math.min(first?.start??start,start),b=Math.max(first?.end??end,end)
  clear()
  if(b-a>900){$('pdfHint').textContent='Choose a shorter passage.';return}
  if(!first)s.anchor={start,end}
  for(const token of $('pdfText').querySelectorAll('.token')){
   if(+token.dataset.start>=b)break
   if(+token.dataset.end>a){token.classList.add('selected');token.setAttribute('aria-pressed','true')}
  }
  s.selection=selectedPhrase(s.words,a,b)
  $('pdfHint').textContent=s.selection.term
  $('pdfClear').hidden=false
  $('pdfCard').disabled=false
 }
 function addCard(){
  const s=current
  if(!s?.selection||s.busy||!s.ready)return
  const {term,example}=s.selection,{id,page,name}=s.meta
  const origin=name+' · p. '+page
  if(s.editor&&[val('term'),val('definition'),val('meaning'),val('example'),val('origin')].some(Boolean)&&
    !confirm('Replace the current term, definition, translation, example and source with this selection?'))return
  close()
  if(s.editor){
   closeReader()
   fillSelection(term,example)
   $('origin').value=origin;$('sourceFields').open=true
   $('term').scrollIntoView({block:'center'})
  }else{
   editWord('',day(),{term,example,origin},'pdf',()=>{library();open(id)})
  }
 }
 window.addEventListener('pagehide',()=>flush())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
 return {summary,library,open,importFile,importFiles,close,remove,flush,jump,step,toggle,zoom,clear,addCard}
})()
