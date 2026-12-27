'use strict'
// Named presets never take their destination or model from editable fields.
const aiService=(()=>{
 const presets={
  router:{name:'OpenRouter Free',url:'https://openrouter.ai/api/v1/chat/completions',model:'openrouter/free',
   help:'Create a key at openrouter.ai/keys. Only free models are used. Availability and limits vary. OpenRouter routes requests to other providers.'},
  gpt:{name:'GPT · OpenAI (paid)',url:'https://api.openai.com/v1/chat/completions',model:'gpt-5.4-mini',paid:true,
   help:'Create an API key at platform.openai.com/api-keys. API usage is billed separately from ChatGPT.'},
  gemini:{name:'Gemini Free · eligible projects',url:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',model:'gemini-3.1-flash-lite',
   help:'Use an unbilled project from aistudio.google.com/apikey. Google limits this API to professional or business development, ages 18+. Apps offered to users in the EEA, UK or Switzerland require paid services. VocPuppy cannot verify billing. A billed project can incur charges.'},
  claude:{name:'Claude · Anthropic (paid)',url:'https://api.anthropic.com/v1/messages',model:'claude-haiku-5-5',paid:true,
   help:'Use an Anthropic API key from platform.claude.com/settings/keys. API usage is billed separately from Claude subscriptions.'}
 }
 const session=new Map()
 const vault=(action,provider,token)=>native?prompt('assistantKey',JSON.stringify({action,provider,token})):''
 const names={...Object.fromEntries(Object.entries(presets).map(([id,p])=>[id,p.name])),custom:'Custom HTTPS service'}
 let active,custom={url:'',model:'',token:''}
 function current(){
  if(active===undefined)active=vault('current')||''
  return active
 }
 function ready(){
  const id=current()
  return !!id&&(id!=='gemini'||session.has(id))
 }
 function summary(){
  const id=current()
  if(!id)return 'Set up OpenRouter, GPT, Gemini or Claude'
  return names[id]+(id==='gemini'&&!session.has(id)?' · Confirm eligibility':' · Selected')
 }
 function credentials(id){
  return session.get(id)||(native&&vault('has',id)==='yes'?vault('read',id):'')
 }
 function settingsMarkup(){
  return `<div id="agentSetup">
   <p class="agentTerm" id="agentActive"></p>
   ${select('Provider','agentProvider',names,current()||'router')}
   <p class="sub" id="agentHelp"></p>
   <div id="agentCustom" hidden>
    ${field('Chat completions URL','agentUrl',custom.url,'type="url" autocomplete="off"')}
    ${field('Model','agentModel',custom.model,'autocomplete="off"')}
   </div>
   ${field('API key','agentToken','','type="password" autocomplete="off" autocapitalize="off" spellcheck="false"')}
   <label class="choiceRow" hidden><input type="checkbox" id="agentConsent">I’m eligible under Google’s terms and this project has billing disabled.</label>
   <label class="choiceRow" hidden><input type="checkbox" id="agentPaid">I understand that using this API can incur charges.</label>
   <label class="choiceRow" hidden><input type="checkbox" id="agentRemember">Remember this key on this Android device</label>
   <p class="sub">Use your own key on a trusted device. Unsaved keys last until reload. Keys stay out of vocabulary backups.</p>
   ${button('Save and use provider',null,'primary full','id="agentConnect"')}
   ${button('Disconnect and forget key',null,'link full','id="agentDisconnect"')}
  </div>`
 }
 function setup(dialog,onConnected){
  const provider=$('agentProvider'),token=$('agentToken'),remember=$('agentRemember'),consent=$('agentConsent'),paid=$('agentPaid')
  dialog.onclose=()=>dialog.remove()
  function status(message){$('agentNotice').textContent=message}
  function refresh(){
   const id=provider.value,preset=presets[id]
   const saved=!!preset&&vault('has',id)==='yes'
   const configured=preset?session.has(id)||saved:!!custom.url
   $('agentActive').textContent=current()?summary():'No provider selected'
   if($('aiSettingsTile'))$('aiSettingsTile').querySelector('small').textContent=summary()
   if($('askHome'))$('askHome').querySelector('.grow').textContent=ready()?'Ask Puppy':'Set up Ask Puppy'
   paid.parentElement.hidden=!preset?.paid
   paid.checked=false
   $('agentHelp').textContent=preset?preset.model+' · '+preset.help:'Use a trusted service. Its own fees and privacy terms apply. The token is optional.'
   $('agentCustom').hidden=!!preset
   token.value=''
   token.placeholder=configured?'Keep current key':'Paste API key'
   remember.parentElement.hidden=!native||!preset
   remember.checked=saved
   consent.parentElement.hidden=id!=='gemini'||session.has(id)
   consent.checked=false
   $('agentDisconnect').hidden=!configured
  }
  refresh()
  provider.onchange=()=>{refresh();status('')}
  token.oninput=()=>{if(provider.value==='gemini'){consent.parentElement.hidden=false;consent.checked=false}}
  $('agentUrl').oninput=()=>{token.value='';token.placeholder='Optional token'}
  $('agentDisconnect').onclick=()=>{
   const id=provider.value
   if(presets[id]){
    if(native&&vault('remove',id)!=='ok')return status('Could not remove the saved key.')
    session.delete(id)
   }else{custom={url:'',model:'',token:''};$('agentUrl').value=$('agentModel').value=''}
   if(active===id)active=''
   refresh();status('Disconnected from '+names[id]+'.')
  }
  function connect(){
   const id=provider.value,preset=presets[id]
   let key=val('agentToken')
   if(preset){
    if(!key)key=credentials(id)
    if(!key||/\s/.test(key))throw Error('Enter a valid API key for '+preset.name+'.')
    if(preset.paid&&!paid.checked)throw Error('Confirm API charges before selecting this provider.')
    if(id==='gemini'&&session.get(id)!==key&&!consent.checked)throw Error('Confirm eligibility and disabled billing before using Gemini.')
    if(native){
     const saved=vault('has',id)==='yes'
     if(remember.checked&&(!saved||val('agentToken')||vault('current')!==id)){
      if(vault('save',id,key)!=='ok')throw Error('Could not save this key. Uncheck Remember to use it for this session.')
     }else if(!remember.checked&&saved&&vault('remove',id)!=='ok')throw Error('Could not forget the saved key.')
    }
    session.set(id,key)
   }else{
    const url=val('agentUrl'),model=val('agentModel')
    try{
     const target=new URL(url)
     if(target.protocol!=='https:'||target.username||target.password||target.hash||target.search||!model)throw Error()
    }catch{throw Error('Enter an HTTPS endpoint without query parameters and a model name.')}
    custom={url,model,token:key||(url===custom.url?custom.token:'')}
   }
   // Session-only choices must not reactivate an older paid provider at restart.
   if(native&&(!preset||!remember.checked)&&vault('clearCurrent')!=='ok')throw Error('Could not update the saved selection.')
   active=id
   refresh()
  }
  $('agentConnect').onclick=()=>{
   try{connect();if(onConnected)return onConnected();status('Saved. No request sent.')}
   catch(e){status(e.message)}
   $('agentNotice').scrollIntoView({block:'nearest'})
  }
 }
 function controls(label){
  return button(label,null,'primary full','id="agentGenerate"')+
   button('Cancel request',null,'outline full','id="agentCancel" hidden')
 }
 function init(dialog,run){
  const id=current()
  dialog.onclose=()=>{dialog.controller?.abort();dialog.remove()}
  function status(message){$('agentNotice').textContent=message}
  if($('agentManual'))$('agentManual').open=!ready()
  if(!ready()){
   $('agentGenerate').disabled=true
   const hint=document.createElement('p')
   hint.className='sub'
   hint.textContent=id?'Confirm eligibility in Settings → AI providers.':'Set up AI in Settings → AI providers.'
   $('agentGenerate').after(hint)
   return
  }
  const submit=$('agentGenerate'),cancel=$('agentCancel')
  async function generate(event){
   const action=event.currentTarget.id
   if(dialog.controller)return
   const config=id==='custom'?custom:{...presets[id],token:credentials(id)}
   if(id!=='custom'&&!config.token)return status('Check your key in Settings → AI providers.')
   const controller=dialog.controller=new AbortController()
   const locked=[...dialog.querySelectorAll('input,select,textarea,button:not(.circle)')].filter(el=>el!==cancel&&!el.disabled)
   locked.forEach(el=>el.disabled=true)
   cancel.hidden=false
   status('Generating suggestions…')
   cancel.scrollIntoView({block:'nearest'})
   try{
    await run(async content=>{
     const result=await request(id,config,content,controller)
     if(!dialog.open||controller.signal.aborted)throw Error('Request stopped.')
     return result
    },action)
   }catch(e){
    if(dialog.open){
     status(controller.signal.aborted?'Request stopped or timed out. No changes were saved.':e.message)
     $('agentNotice').scrollIntoView({block:'nearest'})
    }
   }finally{
    locked.forEach(el=>el.disabled=false)
    cancel.hidden=true
    dialog.controller=null
   }
  }
  submit.onclick=generate
  if($('prepareCards'))$('prepareCards').onclick=generate
 }
 async function request(id,{url,model,token},content,controller){
  const timeout=setTimeout(()=>controller.abort(),90000)
  try{
   if(native)prompt('assistantEndpoint',new URL(url).href)
   const headers={'Content-Type':'application/json'}
   const payload={model,messages:[{role:'user',content}]}
   if(id==='claude'){
    headers['x-api-key']=token
    headers['anthropic-version']='2023-06-01'
    headers['anthropic-dangerous-direct-browser-access']='true'
    payload.max_tokens=8192
   }else{
    if(token)headers.Authorization='Bearer '+token
    if(id!=='custom')payload.response_format={type:'json_object'}
   }
   const response=await fetch(url,{method:'POST',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,
    headers,body:JSON.stringify(payload)})
   if([401,403].includes(response.status))throw Error('Check the API key and provider access.')
   if(response.status===429)throw Error('Request limit reached. Try again later. No fallback was used.')
   if(!response.ok)throw Error('AI service returned HTTP '+response.status+'. No fallback was used.')
   const json=await response.json()
   const body=id==='claude'?json.content?.filter(block=>block.type==='text').map(block=>block.text).join(''):
    json.choices?.[0]?.message?.content??(id==='custom'?json:null)
   if(!body||json.error)throw Error('No usable response. Try again or choose another provider.')
   return typeof body==='string'?body:JSON.stringify(body)
  }catch(e){
   if(e instanceof TypeError)throw Error('Cannot reach the AI service. Check your connection and browser access.')
   if(e instanceof SyntaxError)throw Error('Invalid service response. Please retry.')
   throw e
  }finally{
   clearTimeout(timeout)
   if(native)prompt('assistantEndpoint','')
  }
 }
 return {controls,init,settingsMarkup,setup,summary,ready}
})()
