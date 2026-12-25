'use strict'
// Keep the database name, object store, primary key and WebView origin stable.
const APP_RELEASE='0.11.2',PRIMARY='vocpuppy',PREVIOUS='vocpuppy.preUpgrade',RELEASE_KEY='vocpuppy.release'
let hasSnapshot=false,unreadableData,releaseMarker=APP_RELEASE
function localRecord(){
 return localStorage.getItem(PRIMARY)??localStorage.getItem('huellitas')??undefined
}
function checkedRecord(raw){
 if(raw===undefined)return
 unreadableData=raw
 const value=typeof raw==='string'?JSON.parse(raw):raw
 if(!value||![1,2].includes(value.version)||!['decks','words','events','sessions'].every(k=>Array.isArray(value[k]))||
    (value.inbox!==undefined&&!Array.isArray(value.inbox)))throw Error('Unsupported or damaged data')
 return value
}
function snapshot(data,from){
 return {data,from:from||'an earlier version',to:APP_RELEASE,at:new Date().toISOString()}
}
function readLocal(){
 const raw=localRecord(),release=localStorage.getItem(RELEASE_KEY)
 hasSnapshot=localStorage.getItem(PREVIOUS)!==null
 if(raw===undefined&&(hasSnapshot||release))throw Error('Missing data')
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
 let reviewSequence=0
 function saveReview(w,event){
  if(!db||state.words.length<1000)return save()
  try{
   const patch={}
   for(const k of ['rotation','patternTurn','s','d','last','due','miss'])if(k in w)patch[k]=w[k]
   const tx=db.transaction('app','readwrite')
   tx.objectStore('app').add({id:w.id,patch,event},['review',++reviewSequence])
   tx.oncomplete=syncWidget
   tx.onabort=()=>save()
  }catch{save()}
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
  const active=store.get(PRIMARY),release=store.get(RELEASE_KEY),reviews=store.getAll(reviewRange()),prior=store.count(PREVIOUS)
  let data,problem
  function load(raw){
   try{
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
  setup(saved)
  unreadableData=undefined
 }catch{
  nav.replaceChildren()
  root.innerHTML='<h1>Unable to open your data</h1><p class="sub">Your data has been left in place. Check your free storage and try again. Keep the app installed.</p>'+
   button('Try again','location.reload()','primary full')+
   (unreadableData!==undefined?button('Export original data','exportOriginal()','outline full'):'')+
   (hasSnapshot?button('Export pre-update backup','exportPrevious()','outline full'):'')
 }
}
function exportOriginal(){
 exportData(true,typeof unreadableData==='string'?unreadableData:JSON.stringify(unreadableData),'original-')
}
