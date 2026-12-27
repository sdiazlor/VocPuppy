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
    const {page,text,zoom,font,x,y,last,cascade}=p
    if(typeof text==='boolean'&&[zoom,font,x,y].every(Number.isFinite))
     Object.assign(m,{page,text,zoom,font,x,y,last,cascade})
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
   if(!box.isConnected||!all.length)return
   const book=all[0]
   box.querySelector('.grow').innerHTML='Book library<small>'+count(all.length)+'</small>'
   if(book.last){
    $('homeNext').innerHTML=button(icon('book',22)+'<span class="grow">'+esc(title(book))+
     '<small>'+progress(book)+'</small></span><span class="link">Resume</span>',()=>open(book.id),'homeRow','id="resumeBook"')
   }
  }catch{}
 }
 function library(){
  show(header('Book library',()=> home(),button(icon('plus',18)+' Add books',()=> $('pdfFile').click(),'primary','id="pdfAdd" hidden'))+
   '<input id="pdfFile" hidden type="file" multiple accept=".pdf,.epub,.txt,application/pdf,application/epub+zip,text/plain" data-change="shelf">'+
   '<div id="pdfShelf" aria-live="polite"></div>'+
   '<p class="pdfNote">Add PDF, EPUB or TXT files. Books and reading positions stay on this device, separate from vocabulary backups.</p>','home')
  refreshShelf()
 }
 async function refreshShelf(){
  const shelf=$('pdfShelf')
  if(!shelf)return
  try{
   const all=await ordered()
   if(!shelf.isConnected)return
   $('pdfAdd').hidden=!all.length
   $('pdfAdd').disabled=false
   if(!all.length){
    shelf.innerHTML=`<section class="pdfEmpty">
     <h2>Read and collect words</h2><p>Save a word and its sentence as you read, then pick up where you left off.</p>
     ${button('Add books',()=> $('pdfFile').click(),'primary')}</section>`
    return
   }
   shelf.innerHTML=(all.length>3?'<input id="pdfFilter" type="search" aria-label="Find a book" placeholder="Find a book">':'')+
    '<div id="pdfResults">'+heading(all[0].last?'Continue reading':'On your shelf')+row(all[0],true)+(all.length>1?
    heading('More books','<small>'+count(all.length-1)+'</small>')+all.slice(1).map(m=>row(m,false)).join(''):'')+'</div>'
   if($('pdfFilter')){
    const results=$('pdfResults'),original=[...results.childNodes]
    $('pdfFilter').oninput=()=>{
     const q=norm(val('pdfFilter'))
     if(q)results.innerHTML=all.filter(m=>norm(m.name).includes(q)).map(m=>row(m,false)).join('')||empty('No matching books.')
     else results.replaceChildren(...original)
    }
   }
  }catch{
   if(shelf.isConnected){shelf.textContent=unavailable;$('pdfAdd').disabled=true}
  }
 }
 function row(m,first){
  const name=esc(title(m)),id=esc(m.id)
  return `<article class="pdfItem${first?' recent':''}" data-id="${id}">
   <button type="button" class="pdfOpen" data-click="book">
    ${m.cover?`<img alt="" src="${esc(m.cover)}">`:`<span class="bookCover">${icon('book',22)}${m.format==='epub'?'EPUB':'TXT'}</span>`}
    <span class="pdfInfo"><b>${name}</b>
     <small>${progress(m)} · ${m.format?m.format.toUpperCase():m.text?'Text view':'Page view'}</small>
     <span class="track"><i style="width:${100*m.page/m.pages}%"></i></span>
     <span class="pdfResume">${first&&m.last?'Resume':'Open'} ${icon('go',16)}</span>
    </span>
   </button>
   ${button(icon('trash',19),el=> pdfBooks.remove(el.closest('article').dataset.id),'pdfDelete','aria-label="Remove '+name+'"')}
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
  d.innerHTML=`<header>${circle('back',()=> pdfBooks.close(),'Close PDF')}
    <div class="grow"><h1 id="pdfTitle">Opening PDF…</h1><small id="pdfStatus" role="status">Loading…</small></div>
    ${button('Text view',()=> pdfBooks.toggle(),'soft','id="pdfToggle" disabled')}</header>
   <div id="pdfPane" tabindex="0" aria-label="Document page"></div>
   <section id="quickCard" aria-label="New card" hidden></section>
   <div id="pdfSelection"  class="row" hidden><span id="pdfHint" class="grow"></span>
    ${button('Cascade',()=> pdfBooks.cascade(),'outline','id="pdfFlow" aria-label="Cascade" aria-pressed="false"')}
    ${button('Clear',()=> pdfBooks.clear(),'link','id="pdfClear" hidden')}
    ${button('Add card',()=> pdfBooks.addCard(),'primary','id="pdfCard" disabled')}</div>
   <div id="pdfBar" hidden>
    ${circle('back',()=> pdfBooks.step(-1),'Previous PDF page')}
    <form data-submit="page"><input type="number" inputmode="numeric" min="1" id="pdfNumber" aria-label="Page number" required><span id="pdfTotal"></span></form>
    ${circle('go',()=> pdfBooks.step(1),'Next PDF page')}
    <span class="grow"></span>
    ${circle('minus',()=> pdfBooks.zoom(-1),'Zoom out')}${circle('plus',()=> pdfBooks.zoom(1),'Zoom in')}
   </div>`
  d.oncancel=e=>{e.preventDefault();goBack()}
  d.onkeydown=e=>{
   if(!$('quickCard').hidden||e.target.closest('input,textarea,select')||!current?.ready)return
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
  }
  clearTimeout(toastTimer)
  $('toast').textContent=''
  d.append($('toast'))
  document.body.append(d);d.showModal()
  bindBookZoom(d)
  return d
 }
 async function open(id,file){
  if(!db)return toast(unavailable)
  if(current)return
  const session=current={dialog:readerDialog(),editor:$('term'),ready:false,jobs:new Set()}
  try{
   const data=file?await file.arrayBuffer():await read(fileKey+id)
   if(!data&&!file){
    close()
    return toast('Book unavailable. Add it again in Book library or edit the notebook link.')
   }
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
    session.dialog.querySelector('header button').setAttribute('aria-label','Close book')
    const buttons=$('pdfBar').querySelectorAll('button')
    buttons[0].setAttribute('aria-label','Previous page')
    buttons[1].setAttribute('aria-label','Next page')
   }else await loadPdf(session,prior?data:data.slice(0))
   if(session!==current)return
   const m=session.meta=prior||{id,name:file.name,pages:session.doc.numPages,page:1,text:false,zoom:0,font:0,x:0,y:0,last:Date.now()}
   $('pdfTitle').textContent=title(m)
   $('pdfNumber').max=m.pages
   $('pdfTotal').textContent='/ '+m.pages
   $('pdfPane').onscroll=()=>{follow(session);schedule(session)}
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
   restore($('pdfPane'),m);follow(session)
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
  if(current.strip){
   const slot=visiblePage(current)
   return {page:+slot.dataset.page,x:pane.scrollLeft/Math.max(1,pane.scrollWidth-pane.clientWidth),
    y:(pane.scrollTop-slot.offsetTop)/Math.max(1,slot.offsetHeight)}
  }
  return {x:pane.scrollLeft/Math.max(1,pane.scrollWidth-pane.clientWidth),
          y:pane.scrollTop/Math.max(1,pane.scrollHeight-pane.clientHeight)}
 }
 function restore(pane,m){
  pane.scrollLeft=m.x*(pane.scrollWidth-pane.clientWidth)
  const slot=current.strip?.children[(m.page||current.meta.page)-1]
  pane.scrollTop=slot?slot.offsetTop+m.y*slot.offsetHeight:m.y*(pane.scrollHeight-pane.clientHeight)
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
   const {page,text,zoom,font,x,y,last,cascade}=m
   try{localStorage.setItem(key,JSON.stringify({page,text,zoom,font,x,y,last,cascade}))}catch{}
  }
  // Check existence inside the transaction so another tab cannot resurrect a removed PDF.
  const snapshot={...m}
  const version=s.saving=uid()
  if(checkpoint)$('pdfStatus').textContent='Saving…'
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
   if(s===current&&s.saving===version&&!s.busy&&$('pdfStatus').textContent!=='Position saved')$('pdfStatus').textContent='Position saved'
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
  if($('editorFooter'))$('editorFooter').before($('toast'))
  else document.body.append($('toast'))
  s.dialog.close();s.dialog.remove()
  for(const task of s.jobs)task.cancel()
  if(s.task)s.task.destroy().catch(()=>{}).finally(()=>releaseWorker(s.worker))
  else releaseWorker(s.worker)
  refreshShelf()
  if($('pdfHome')){
   if(s.savedCard)home()
   else summary()
  }
  if($('query'))refresh(visibleRows)
 }
 function controls(s){
  const m=s.meta,bar=$('pdfBar'),buttons=bar.querySelectorAll('button')
  const level=m.text?m.font:m.zoom
  bar.hidden=false
  $('pdfToggle').textContent=m.text?'Page view':'Text view'
  $('pdfToggle').hidden=!!m.format
  $('pdfToggle').disabled=s.busy
  $('pdfNumber').disabled=s.busy
  buttons[0].disabled=s.busy||m.page===1
  buttons[1].disabled=s.busy||m.page===m.pages
  buttons[2].disabled=s.busy||level===(m.text?-1:0)
  buttons[3].disabled=s.busy||level===4
  $('pdfSelection').hidden=s.busy
  $('pdfFlow').setAttribute('aria-pressed',String(!!m.cascade))
  $('pdfFlow').hidden=!!s.selection
  if(!$('pdfNumber').matches(':focus'))$('pdfNumber').value=m.page
 }
 function applyZoom(m){
  if(current.strip){
   current.strip.style.width=m.text?'100%':(100+m.zoom*50)+'%'
   current.strip.style.fontSize=(18+m.font*2)+'px'
  }else if(m.text)$('pdfText').style.fontSize=(18+m.font*2)+'px'
  else $('pdfCanvas').style.width=(100+m.zoom*50)+'%'
 }
 function setZoom(s,level,anchor){
  const m=s.meta,pane=$('pdfPane'),key=m.text?'font':'zoom'
  const next=Math.max(m.text?-1:0,Math.min(4,Math.round(level*100)/100))
  if(m[key]===next)return
  const before=position(pane)
  m[key]=next
  applyZoom(m)
  if(anchor?.element.isConnected){
   const rect=anchor.element.getBoundingClientRect()
   pane.scrollLeft+=rect.left+rect.width*anchor.fx-anchor.x
   pane.scrollTop+=rect.top+rect.height*anchor.fy-anchor.y
  }else restore(pane,before)
  controls(s);follow(s)
  if(!$('quickCard').hidden)zoomButtons(s)
  schedule(s)
 }
 function zoom(delta){
  const s=current
  if(!s?.ready||s.busy)return
  const level=s.meta.text?s.meta.font:s.meta.zoom
  setZoom(s,delta>0?Math.floor(level)+1:Math.ceil(level)-1)
  flush()
 }
 // Keep the page point (or text token) under the fingers as content reflows.
 function bindBookZoom(dialog){
  const pane=$('pdfPane')
  let pinch
  function anchorAt(x,y){
   const hit=document.elementFromPoint(x,y)
   if(!pane.contains(hit))return null
   const element=hit?.closest('.token,canvas,.pageText,.flowItem')||pane.firstElementChild
   const rect=element.getBoundingClientRect()
   return {element,x,y,fx:(x-rect.left)/Math.max(1,rect.width),fy:(y-rect.top)/Math.max(1,rect.height)}
  }
  function size(m){return m.text?18+m.font*2:100+m.zoom*50}
  function scale(s,value,anchor){
   setZoom(s,s.meta.text?(value-18)/2:(value-100)/50,anchor)
  }
  const span=(a,b)=>Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
  dialog.addEventListener('touchstart',e=>{
   if(e.touches.length<2)return
   e.preventDefault()
   const s=current
   if(!s?.ready||s.busy||e.touches.length!==2)return
   const [a,b]=e.touches
   pinch={distance:span(a,b),size:size(s.meta),anchor:anchorAt((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)}
  },{passive:false})
  dialog.addEventListener('touchmove',e=>{
   if(!pinch||e.touches.length!==2)return
   e.preventDefault()
   if(!current?.ready||current.busy)return
   const [a,b]=e.touches
   if(pinch.anchor){
    pinch.anchor.x=(a.clientX+b.clientX)/2
    pinch.anchor.y=(a.clientY+b.clientY)/2
   }
   scale(current,pinch.size*span(a,b)/pinch.distance,pinch.anchor)
  },{passive:false})
  function end(){
   if(pinch){pinch=null;flush()}
  }
  dialog.addEventListener('touchend',end)
  dialog.addEventListener('touchcancel',end)
  dialog.addEventListener('wheel',e=>{
   if(!e.ctrlKey&&!e.metaKey)return
   e.preventDefault()
   const s=current
   if(!s?.ready||s.busy)return
   scale(s,size(s.meta)*Math.exp(-e.deltaY*(e.deltaMode?0.12:0.01)),anchorAt(e.clientX,e.clientY))
  },{passive:false})
 }
 // Page offsets are local to the visible page. Replacing a placeholder above
 // it must not change the reader's location, even with mixed page sizes.
 function visiblePage(s){
  const pane=$('pdfPane'),items=s.strip.children
  let lo=0,hi=items.length-1
  while(lo<hi){
   const mid=(lo+hi+1)>>1
   if(items[mid].offsetTop<=pane.scrollTop+1)lo=mid
   else hi=mid-1
  }
  return items[lo]
 }
 function follow(s){
  if(!s.strip||!s.ready||s.busy||current!==s)return
  const page=+visiblePage(s).dataset.page
  if(page!==s.meta.page){
   s.meta.page=page
   if(document.activeElement!==$('pdfNumber'))controls(s)
  }
  fillPages(s)
 }
 function mount(slot,result){
  const {content,words}=result
  content.removeAttribute('id')
  slot.style.height=''
  slot.classList.add('loaded')
  slot.words=words
  if(!$('quickCard').hidden&&content.classList.contains('pageText'))setSelectable(content,false)
  slot.replaceChildren(content)
 }
 async function fillPages(s){
  if(s.loading||!s.strip||s.busy||current!==s)return
  const strip=s.strip,pane=$('pdfPane')
  s.loading=true
  try{
   while(current===s&&strip===s.strip&&!s.busy){
    const first=visiblePage(s),index=+first.dataset.page-1
    let end=index
    while(end+1<strip.children.length&&strip.children[end+1].offsetTop<pane.scrollTop+pane.clientHeight)end++
    const low=Math.max(0,index-1),high=Math.min(strip.children.length-1,end+1)
    for(const slot of strip.querySelectorAll('.loaded')){
     const n=+slot.dataset.page-1
     if(n>=low&&n<=high||slot.contains(document.activeElement))continue
     if(s.selection?.page===n+1)clear()
     slot.style.height=slot.offsetHeight+'px'
     slot.classList.remove('loaded')
     slot.words=''
     slot.replaceChildren()
    }
    let slot
    for(let i=index;i<=high;i++)if(!strip.children[i].firstChild){slot=strip.children[i];break}
    if(!slot&&!strip.children[low].firstChild)slot=strip.children[low]
    if(!slot)return
    let result
    try{result=await renderPage(s,+slot.dataset.page,s.meta.text)}
    catch{
     const content=document.createElement('p')
     content.className='empty'
     content.textContent='Could not load this page. Try opening it in single-page mode.'
     result={content,words:''}
    }
    if(!result||current!==s||strip!==s.strip||s.busy)return
    const anchor=visiblePage(s),top=anchor.offsetTop
    mount(slot,result)
    pane.scrollTop+=anchor.offsetTop-top
   }
  }finally{
   s.loading=false
   if(current===s&&strip!==s.strip&&s.strip&&!s.busy)fillPages(s)
  }
 }
 function waterfall(s,result){
  const strip=document.createElement('div')
  strip.className='pageStrip'
  strip.style.setProperty('--estimated-height',Math.max(180,$('pdfPane').clientHeight)+'px')
  const m=s.meta
  for(let i=1;i<=m.pages;i++){
   const slot=document.createElement('div')
   slot.className='flowItem'
   slot.dataset.page=i
   slot.setAttribute('role','group')
   slot.setAttribute('aria-label','Page '+i)
   strip.append(slot)
  }
  mount(strip.children[m.page-1],result)
  return strip
 }
 function cascade(){
  const s=current
  if(!s?.ready||s.busy)return
  change(s.meta.page,s.meta.text,!s.meta.cascade)
 }

 const heightKey='vocpuppy.reader.cardHeight'
 function preferredHeight(){
  try{
   const n=Number(localStorage.getItem(heightKey))
   if(n>=25&&n<=75)return Math.round(n)
  }catch{}
  return 53
 }
 // Preserve the actual offset into the visible page. A percentage of the
 // whole scroll range would shift the book whenever the panel moves.
 function keepPage(s,update){
  const pane=$('pdfPane'),slot=s.strip&&visiblePage(s)
  const left=pane.scrollLeft,top=pane.scrollTop-(slot?.offsetTop||0)
  update()
  pane.scrollLeft=left
  pane.scrollTop=(slot?.offsetTop||0)+top
  follow(s)
 }
 function setHeight(value){
  const panel=$('quickCard'),slider=$('cardHeight')
  slider.value=value
  const size=slider.value+'%'
  slider.setAttribute('aria-valuetext',size+' of screen')
  $('heightValue').textContent=size
  keepPage(current,()=>panel.style.setProperty('--capture-height',size))
 }
 function bindHeight(){
  const slider=$('cardHeight'),handle=$('cardGrip')
  const remember=()=>{try{localStorage.setItem(heightKey,slider.value)}catch{}}
  slider.oninput=()=>setHeight(slider.value)
  slider.onchange=remember
  handle.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   handle.setPointerCapture(e.pointerId)
   const start=e.clientY,initial=+slider.value,height=current.dialog.clientHeight
   handle.onpointermove=event=>{
    if(event.pointerId===e.pointerId)setHeight(initial+100*(start-event.clientY)/height)
   }
  }
  handle.onlostpointercapture=()=>{handle.onpointermove=null;remember()}
  setHeight(preferredHeight())
 }
 function zoomButtons(s){
  const level=s.meta.text?s.meta.font:s.meta.zoom
  $('quickZoom').textContent=s.meta.text?Math.round(18+level*2)+' px':Math.round(100+level*50)+'%'
  $('quickOut').disabled=level===(s.meta.text?-1:0)
  $('quickIn').disabled=level===4
 }
 // Keep book text available to screen readers while typing, without
 // placing every single word in the tab order ahead of the card.
 function setSelectable(section,enabled){
  for(const token of section.querySelectorAll('.token'))token.disabled=!enabled
 }
 function quick(){
  const s=current,m=s.meta,selected=s.selection
  const panel=$('quickCard')
  if(!panel.hidden)return
  const linkedBooks=orderedDecks().filter(d=>d.bookId===m.id)
  const dest=linkedBooks.find(d=>d.id===activeDeck)||linkedBooks.find(d=>d.id===state.lastDeck)||
   linkedBooks[0]||personalDeck()
  const page=selected?.page||m.page
  s.quickOrigin=m.name+' · p. '+page
  panel.innerHTML=`<div class="splitTools">
    <div id="cardGrip" aria-hidden="true"></div>
    <div class="row">
     ${button(icon('minus',19),()=> pdfBooks.zoom(-1),'circle','id="quickOut" aria-label="Zoom out"')}
     <span id="quickZoom" aria-live="polite"></span>
     ${button(icon('plus',19),()=> pdfBooks.zoom(1),'circle','id="quickIn" aria-label="Zoom in"')}
     <label for="cardHeight">Card height <span id="heightValue" aria-hidden="true"></span></label>
     <input type="range" min="25" max="75" step="1" id="cardHeight" aria-label="Card height">
    </div>
   </div>
   <div id="quickBody"><div id="quickFields">
    <div class="row"><b class="grow">Card · p. ${page}</b>
     ${s.editor?'':button('Full editor',()=> pdfBooks.expandQuick(),'link')}
     ${button('Cancel',()=> pdfBooks.hideQuick(),'link')}</div>
    ${field('Word or expression','quickTerm',selected?.term||'','required')}
    <div id="quickMeanings" aria-live="polite"></div>
    <label>Example in context<textarea id="quickExample" rows="2" placeholder="Use this as the answer">${esc(selected?.example||'')}</textarea></label>
    ${field('Definition','quickDefinition','','placeholder="Optional with an example"')}
    <div class="grid">${select('Language','quickLang',languages,dest?.lang||'en')}
     ${select('Notebook','quickDeck',dest?deckNames():{'':'My words (new)',...deckNames()},dest?.id||'')}</div>
    ${dest?'':'<p>Saving a card creates your personal notebook.</p>'}
   </div>
   <div class="grid quickActions">${button('Save draft',()=> pdfBooks.saveQuick(true),'soft')}
     ${button('Save card',()=> pdfBooks.saveQuick(false),'primary')}</div>
   </div>`
  linked.rebuild()
  const showMeanings=()=>{$('quickMeanings').innerHTML=existingMeanings(val('quickTerm'),val('quickLang'))}
  $('quickTerm').oninput=showMeanings
  const setLang=()=>{$('quickTerm').lang=$('quickExample').lang=val('quickLang');showMeanings()}
  $('quickLang').onchange=setLang
  setLang()
  const token=selected&&s.dialog.querySelector('.token.selected')
  keepPage(s,()=>{
   panel.hidden=false
   s.dialog.classList.add('capturing')
  })
  bindHeight()
  zoomButtons(s)
  for(const section of $('pdfPane').querySelectorAll('.pageText'))setSelectable(section,false)
  if(token)token.scrollIntoView({block:'nearest',inline:'nearest'})
  s.initialQuick=JSON.stringify(quickData())
  if(selected)$('cardHeight').focus({preventScroll:true})
  else $('quickTerm').focus({preventScroll:true})
 }
 function quickData(){
  const lang=val('quickLang')
  return {term:val('quickTerm'),definition:val('quickDefinition'),example:val('quickExample'),
   origin:current.quickOrigin,lang,definitionLang:lang,deck:val('quickDeck')}
 }
 function expandQuick(){
  const data=quickData(),id=current.meta.id
  const back=$('query')?listReturn():$('pdfHome')?home:library
  close()
  editWord('',day(),data,'pdf',()=>{back();open(id)})
 }
 async function leaveQuick(){
  if($('quickCard').inert)return false
  if(JSON.stringify(quickData())===current.initialQuick)return true
  const result=await chooseAction('Unsaved card','Keep your changes before leaving the reader?',[
   ['stay','Keep editing'],['save','Save draft','primary'],['discard','Discard','danger']])
  if(result==='save')return saveQuick(true)
  return result==='discard'
 }
 async function hideQuick(saved=false){
  const s=current,panel=$('quickCard')
  if(panel.inert)return
  if(!saved&&(!await leaveQuick()||panel.hidden))return
  keepPage(s,()=>{
   panel.hidden=true
   s.dialog.classList.remove('capturing')
   panel.replaceChildren()
   for(const section of $('pdfPane').querySelectorAll('.pageText'))setSelectable(section,true)
   if(saved)clear()
  })
  $('pdfCard').focus({preventScroll:true})
  flush()
 }
 async function saveQuick(draft){
  const s=current,w={...quickData(),id:uid(),date:day(),level:'new',known:false}
  if(!w.term){$('quickTerm').focus();return toast('Enter a word or expression')}
  if(!draft&&!gloss(w)){$('quickExample').focus();return toast('Add an example or definition, or save a draft.')}

  if(!draft&&w.deck&&byDeck(w.deck).some(x=>senseKey(x,sourceLang(x))===senseKey(w,w.lang)))return toast('This card is already in the notebook')
  const target=draft?'inbox':'words',previous=state[target],last=state.lastDeck
  const created=!draft&&!w.deck
  if(created){
   w.deck=uid()
   state.decks.push({id:w.deck,name:'My words',lang:w.lang,to:opposite(w.lang),symbol:'book',color:defaultColor(state.decks.length)})
  }
  state[target]=draft?[w,...previous]:[...previous,w]
  if(w.deck)state.lastDeck=w.deck
  $('quickCard').inert=true
  const ok=draft?await save():await linked.persist()
  if(!ok){if(created)state.decks.pop();state[target]=previous;state.lastDeck=last;linked.rebuild()}
  if(s!==current)return
  $('quickCard').inert=false
  if(ok){s.savedCard=true;hideQuick(true);toast(draft?'Saved to inbox':'Card saved');return true}
 }

 async function renderPage(s,page,text){
  const pane=$('pdfPane')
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
   const task=pdfPage.render({canvas:content,viewport,background:'#fff'})
   s.jobs.add(task)
   try{await task.promise}finally{s.jobs.delete(task)}
   if(current!==s)return

  }
  pdfPage?.cleanup()

  return {content,words}
 }
 async function display(s,page,text,cascade=!!s.meta.cascade){
  const m=s.meta,pane=$('pdfPane')
  const offset=page===m.page&&s.ready?position(pane):{x:0,y:0}
  s.busy=true
  if(s.ready)controls(s)
  $('pdfStatus').textContent='Opening page '+page+'…'
  const result=await renderPage(s,page,text)
  if(current!==s)return
  Object.assign(m,{page,text,cascade})
  s.words=result.words
  s.strip=cascade?waterfall(s,result):null
  pane.replaceChildren(s.strip||result.content)
  applyZoom(m)
  clear()
  s.busy=false
  if(s.ready){
   controls(s);restore(pane,{...offset,page})
   if(cascade)fillPages(s)
  }
 }
 async function change(page,text,cascade){
  const s=current
  if(!s?.ready||s.busy)return
  if(!Number.isInteger(page)||page<1||page>s.meta.pages){
   $('pdfNumber').value=s.meta.page
   return
  }
  flush(false)
  try{
   await display(s,page,text,cascade)
   if(current!==s)return
   savePosition(s)
  }catch{
   if(current!==s)return
   s.busy=false
   controls(s);follow(s)
   $('pdfStatus').textContent='Could not load this page'
  }
 }
 function toggle(){change(current.meta.page,!current.meta.text)}
 function jump(){$('pdfNumber').blur();change(+$('pdfNumber').value,current.meta.text)}
 function step(n){change(current.meta.page+n,current.meta.text)}
 function textPage(text){
  const section=document.createElement('section')
  section.id='pdfText';section.className='pageText'
  if(!text){
   section.innerHTML='<p class="empty">This page has no selectable text. Use Page view to read a scan or illustration.</p>'
   return section
  }
  section.onclick=e=>{
   const token=e.target.closest('.token')
   if(token&&$('quickCard').hidden)selectWord(token)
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
  $('pdfHint').textContent=s.meta.text?'Tap the first and last words.':'Type as you read.'
  $('pdfFlow').hidden=false
  $('pdfClear').hidden=true
  $('pdfCard').disabled=false
  $('pdfCard').textContent='Add card'
 }
 function selectWord(el){
  const s=current,slot=el.closest('.flowItem'),page=slot?+slot.dataset.page:s.meta.page
  const first=s.anchor?.page===page?s.anchor:null
  const start=+el.dataset.start,end=+el.dataset.end
  const a=Math.min(first?.start??start,start),b=Math.max(first?.end??end,end)
  clear()
  if(b-a>900){$('pdfHint').textContent='Choose a shorter passage.';return}
  if(!first)s.anchor={start,end,page}
  for(const token of el.closest('.pageText').querySelectorAll('.token')){
   if(+token.dataset.start>=b)break
   if(+token.dataset.end>a){token.classList.add('selected');token.setAttribute('aria-pressed','true')}
  }
  s.selection={...selectedPhrase(slot?slot.words:s.words,a,b),page}
  $('pdfFlow').hidden=true
  $('pdfCard').textContent=s.editor?'Use text':'Add card'
  $('pdfHint').textContent=s.selection.term
  $('pdfClear').hidden=false
  $('pdfCard').disabled=false
 }
 function addCard(){
  const s=current
  if(!s?.ready||s.busy)return
  if(!s.selection||!s.editor)return quick()
  const {term,example,page}=s.selection,{name}=s.meta
  const origin=name+' · p. '+page
  if([val('term'),val('definition'),val('meaning'),val('example'),val('origin')].some(Boolean)&&
    !confirm('Replace the current term, definition, translation, example and source with this selection?'))return
  close()
  closeReader()
  fillSelection(term,example)
  $('origin').value=origin;$('sourceFields').open=true
  $('term').scrollIntoView({block:'center'})
 }
 window.addEventListener('pagehide',()=>flush())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()})
 return {summary,library,list,open,importFile,importFiles,close,remove,flush,jump,step,toggle,zoom,clear,addCard,cascade,leaveQuick,hideQuick,saveQuick,expandQuick}
})()
