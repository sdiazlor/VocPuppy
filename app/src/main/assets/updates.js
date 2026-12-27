'use strict'

const updates=(()=>{
 const repo='sdiazlor/VocPuppy'
 let status='idle',version='',download='',lastCheck=0
 const valid=v=>/^\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(v)
 function newer(candidate,installed){
  if(!valid(candidate)||!valid(installed))return false
  const a=candidate.split('.'),b=installed.split('.')
  for(let i=0;i<3;i++)if(+a[i]!==+b[i])return +a[i]>+b[i]
  return false
 }
 function receive(next,v=''){
  if(v&&!newer(v,APP_RELEASE))return
  status=next;version=v;render()
 }
 async function check(manual=false){
  if(!manual&&(!state||state.autoUpdates===false))return
  if(status==='checking'||status==='downloading')return
  if(native){prompt('checkUpdates','');return}
  if(!manual&&Date.now()-lastCheck<60000)return
  lastCheck=Date.now()
  if(!navigator.onLine)return receive('offline',version)
  receive('checking',version)
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000)
  try{
   const response=await fetch('https://api.github.com/repos/'+repo+'/releases/latest',
    {cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal})
   if(!response.ok)throw Error()
   const release=await response.json(),v=release.tag_name?.slice(1)
   if(!valid(v)||release.tag_name!=='v'+v)throw Error()
   if(release.draft||release.prerelease||!newer(v,APP_RELEASE))return receive('current')
   const file='VocPuppy-'+v+'.html'
   const url='https://github.com/'+repo+'/releases/download/v'+v+'/'+file
   if(!release.assets.some(a=>a.name===file&&a.state==='uploaded'&&a.browser_download_url===url))throw Error()
   download=url
   receive('available',v)
  }catch{receive('offline',version)}
  finally{clearTimeout(timer)}
 }
 function install(){
  if(!version||status==='checking'||status==='downloading')return
  if(native)prompt('update','')
  else if(download){
   const a=document.createElement('a')
   a.href=download;a.target='_blank';a.rel='noopener noreferrer';a.click()
  }
 }
 function render(){
  const busy=status==='downloading'||status==='checking'
  const note=({idle:state.autoUpdates===false?'Manual checks only.':'Checks GitHub when you open VocPuppy.',current:'You have the latest version.',
   checking:'Checking GitHub…',offline:'Could not check GitHub. Try again later.',
   available:native?'Android will ask you to confirm.':'Download the new HTML file. Back up your cards before switching files.',
   downloading:'Downloading and verifying the APK…',failed:'Could not download, verify or open the update. Try again.',
   permission:'Allow VocPuppy to install apps in Android settings, then return here.'})[status]
  const action=button(status==='failed'?'Retry':native?'Update':'Download',()=> updates.install(),'primary',busy?'disabled':'')
  const panel=`<div class="release"><div class="grow"><b>Update available · ${esc(version)}</b><p>${esc(note)}</p></div>${action}</div>`
  const home=$('updateNotice')
  if(home){home.hidden=!version;home.innerHTML=version?panel:''}
  const settings=$('updateSettings')
  if(settings)settings.innerHTML='<small>Installed version '+APP_RELEASE+'</small>'+
   (version?panel:'<p class="sub" role="status">'+esc(note)+'</p>')+
   button('Check for updates',()=> updates.check(true),'outline full',busy?'disabled':'')
  if($('releasePanel'))$('releasePanel').innerHTML=version?panel:'<p>'+esc(note)+'</p>'
 }
 function focus(){
  if($('updateNotice')&&version){$('updateNotice').scrollIntoView({block:'center'});return}
  if($('releaseDialog'))return
  const d=document.createElement('dialog')
  d.className='importReport';d.id='releaseDialog'
  d.innerHTML='<h2>App updates</h2><section id="releasePanel"></section>'+button('Close',()=> $('releaseDialog').close(),'link full')
  d.onclose=()=>d.remove()
  document.body.append(d);render();d.showModal()
 }
 document.addEventListener('visibilitychange',()=>{if(!native&&!document.hidden)check()})
 return {repo,check,receive,install,render,focus,newer}
})()
