'use strict'
// Keep the database name, object store, primary key and WebView origin stable.
const APP_RELEASE='0.20.0',PRIMARY='vocpuppy',PREVIOUS='vocpuppy.preUpgrade',RELEASE_KEY='vocpuppy.release'
let hasSnapshot=false,unreadableData,releaseMarker=APP_RELEASE
function localRecord(){
 return localStorage.getItem(PRIMARY)??localStorage.getItem('huellitas')??undefined
}
function checkedRecord(raw){
 if(raw===undefined)return
 unreadableData=raw
 const value=typeof raw==='string'?JSON.parse(raw):raw
 if(!value||![1,2].includes(value.version)||!['decks','words','events','sessions'].every(k=>Array.isArray(value[k]))||
    (value.inbox!==undefined&&!Array.isArray(value.inbox))||
    (value.mainLang!==undefined&&!['en','es'].includes(value.mainLang))||!validGrammar(value.grammar))throw Error('Unsupported or damaged data')
 return value
}
function snapshot(data,from){
 return {data,from:from||'an earlier version',to:APP_RELEASE,at:new Date().toISOString()}
}
function readLocal(){
 const raw=localRecord(),release=localStorage.getItem(RELEASE_KEY)
 hasSnapshot=localStorage.getItem(PREVIOUS)!==null
 if(raw===undefined&&(hasSnapshot||release))throw Error('Missing data')
 localBase=raw
 const data=checkedRecord(raw)
 if(data&&release!==releaseMarker){
  localStorage.setItem(PREVIOUS,JSON.stringify(snapshot(data,release)))
  localStorage.setItem(RELEASE_KEY,releaseMarker)
  hasSnapshot=true
 }
 return data
}
function openDatabase(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('huellitas',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('app')
  req.onerror=()=>reject(req.error)
  req.onblocked=()=>{root.textContent='Close any other VocPuppy windows to continue.'}
  req.onsuccess=()=>resolve(req.result)
 })
}
// For large libraries append only review changes during a session. The next
// full save or launch folds them into the main record in one transaction.
const reviewRange=()=>IDBKeyRange.bound(['review',0],['review',Number.MAX_SAFE_INTEGER])
const REVISION='vocpuppy.revision'
let revision=0,localBase,reviewSequence=0
function writeFailure(stale=false){
 const message=stale?'Another window saved changes. Your edits are still here. Copy them before reloading.':'Could not save. Free some space and try again.'
 toast(message)
 if(stale&&!$('conflict')){
  const bar=document.createElement('aside')
  bar.id='conflict';bar.setAttribute('role','alert')
  bar.innerHTML='<span>'+message+'</span>'+button('Reload',null,'outline')
  bar.querySelector('button').onclick=()=>{if(confirm('Reload the latest saved data and discard unsaved changes here?'))location.reload()}
  document.body.prepend(bar)
 }
 return false
}
// IndexedDB serializes read/write transactions on this store. Rejecting the
// transaction rolls back every queued write, including the review-log deletion.
function commit(write){
 return new Promise(resolve=>{
  let tx,stale=false
  try{
   tx=db.transaction('app','readwrite')
   const store=tx.objectStore('app'),check=store.get(REVISION)
   tx.onabort=()=>resolve(writeFailure(stale))
   tx.oncomplete=()=>{revision++;resolve(true);syncWidget()}
   check.onsuccess=()=>{
    if((check.result??0)!==revision){stale=true;tx.abort();return}
    store.put(revision+1,REVISION)
   }
   write(store)
  }catch{
   if(tx){try{tx.abort()}catch{}}
   resolve(writeFailure())
  }
 })
}
async function save(){
 if(db)return commit(store=>{
  store.put(state,PRIMARY)
  store.put(releaseMarker,RELEASE_KEY)
  store.delete(reviewRange())
 })
 try{
  const raw=JSON.stringify(state)
  const write=()=>{
   if(localRecord()!==localBase)return writeFailure(true)
   localStorage.setItem(PRIMARY,raw)
   localBase=raw
   localStorage.setItem(RELEASE_KEY,releaseMarker)
   syncWidget()
   return true
  }
  return navigator.locks?await navigator.locks.request(PRIMARY,write):write()
 }catch{return writeFailure()}
}
const reviewFields=['rotation','s','d','last','due','miss']
function reviewState(w){
 const patch={}
 for(const k of reviewFields)if(k in w)patch[k]=w[k]
 return patch
}
function restoreReview(w,patch){
 for(const k of reviewFields){
  if(k in patch)w[k]=patch[k]
  else delete w[k]
 }
}
function saveReview(w,event){
 if(!db||state.words.length<1000)return save()
 return commit(store=>store.add({id:w.id,patch:reviewState(w),event},['review',++reviewSequence]))
}
function replayReviews(data,rows){
  const words=new Map(data.words.map(w=>[w.id,w]))
  for(const {id,patch,event} of rows){
   const w=words.get(id)
   if(!w)continue
   Object.assign(w,patch)
   if(event)data.events.push(event)
  }
 }

function readDatabase(){
 return new Promise((resolve,reject)=>{
  // Read the release marker and write the snapshot atomically, before any migration.
  const tx=db.transaction('app','readwrite'),store=tx.objectStore('app')
  const rev=store.get(REVISION),active=store.get(PRIMARY),release=store.get(RELEASE_KEY),reviews=store.getAll(reviewRange()),prior=store.count(PREVIOUS)
  let data,problem
  function load(raw){
   try{
    revision=rev.result??0
    hasSnapshot=prior.result>0
    if(raw===undefined&&(hasSnapshot||release.result))throw Error('Missing data')
    data=checkedRecord(raw??localRecord())
    if(data&&reviews.result.length){
     replayReviews(data,reviews.result)
     store.put(data,PRIMARY)
     store.delete(reviewRange())
    }
    if(data&&release.result!==releaseMarker){
     store.put(snapshot(data,release.result),PREVIOUS)
     store.put(releaseMarker,RELEASE_KEY)
     hasSnapshot=true
    }
    if(data&&active.result===undefined)store.put(data,PRIMARY)
   }catch(error){problem=error;tx.abort()}
  }
  prior.onsuccess=()=>{
   if(active.result!==undefined)return load(active.result)
   const legacy=store.get('data')
   legacy.onsuccess=()=>load(legacy.result)
  }
  tx.onabort=()=>reject(problem||tx.error)
  tx.oncomplete=()=>resolve(data)
 })
}
async function exportPrevious(){
 try{
  const backup=db?await new Promise((resolve,reject)=>{
   const req=db.transaction('app').objectStore('app').get(PREVIOUS)
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)
  }):JSON.parse(localStorage.getItem(PREVIOUS))
  if(!backup?.data)throw Error()
  exportData(true,JSON.stringify(backup.data),'before-'+backup.to+'-')
 }catch{toast('Could not read the previous backup.')}
}
async function boot(){
 try{
  if(native)releaseMarker=prompt('buildVersion','')||APP_RELEASE
  try{db=typeof indexedDB==='undefined'?null:await openDatabase()}catch(error){
   // A temporarily inaccessible database must never appear to be a fresh install.
   if(localRecord()===undefined)throw error
   db=null
  }
  const saved=db?await readDatabase():readLocal()
  await setup(saved)
  unreadableData=undefined
 }catch{
  nav.replaceChildren()
  root.innerHTML='<h1>Unable to open your data</h1><p class="sub">Your data has been left in place. Check your free storage and try again. Keep the app installed.</p>'+
   button('Try again',()=> location.reload(),'primary full')+
   (unreadableData!==undefined?button('Export original data',()=> exportOriginal(),'outline full'):'')+
   (hasSnapshot?button('Export pre-update backup',()=> exportPrevious(),'outline full'):'')
 }
}
function exportOriginal(){
 exportData(true,typeof unreadableData==='string'?unreadableData:JSON.stringify(unreadableData),'original-')
}
