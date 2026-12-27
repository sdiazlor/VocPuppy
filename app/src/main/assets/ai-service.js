'use strict'
// Named presets never take their destination or model from editable fields.
const aiService=(()=>{
 const presets={
  router:{name:'OpenRouter Free',url:'https://openrouter.ai/api/v1/chat/completions',model:'openrouter/free',
   help:'Create a key at openrouter.ai/keys. Only free models are used. Availability and limits vary. OpenRouter routes requests to other providers.'},
  gemini:{name:'Gemini · free-tier project',url:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',model:'gemini-3.1-flash-lite',
   help:'Use an unbilled project from aistudio.google.com/apikey. Google limits this API to professional or business development, ages 18+. Apps offered to users in the EEA, UK or Switzerland require paid services. VocPuppy cannot verify billing. A billed project can incur charges.'}
 }
 const session=new Map()
 const vault=(action,provider,token)=>native?prompt('assistantKey',JSON.stringify({action,provider,token})):''
 let active='',custom={url:'',model:'',token:''}
 function controls(label){
  return `<details id="agentSetup"><summary>AI connection</summary>
   ${select('Provider','agentProvider',{router:presets.router.name,gemini:presets.gemini.name,custom:'Custom HTTPS service'},'router')}
   <p class="sub" id="agentHelp"></p>
   <div id="agentCustom" hidden>
    ${field('Chat completions URL','agentUrl',custom.url,'type="url" autocomplete="off"')}
    ${field('Model','agentModel',custom.model,'autocomplete="off"')}
   </div>
   ${field('API key','agentToken','','type="password" autocomplete="off" autocapitalize="off" spellcheck="false"')}
   <label class="choiceRow" hidden><input type="checkbox" id="agentConsent">I’m eligible under Google’s terms and this project has billing disabled.</label>
   <label class="choiceRow" hidden><input type="checkbox" id="agentRemember">Remember this key on this Android device</label>
   <p class="sub">Unsaved keys last until reload. Keys stay out of vocabulary backups.</p>
   <div class="row">${button('Use provider',null,'soft grow','id="agentConnect"')}${button('Disconnect',null,'link','id="agentDisconnect"')}</div>
  </details>
  ${label?button(label,null,'primary full','id="agentGenerate"'):''}
  ${button('Cancel request',null,'outline full','id="agentCancel" hidden')}`
 }
 function init(dialog,run,reset=()=>{}){
  const setup=$('agentSetup'),provider=$('agentProvider'),token=$('agentToken'),remember=$('agentRemember'),consent=$('agentConsent')
  if(!active)active=vault('current')||'router'
  provider.value=active
  function refresh(){
   const id=provider.value,preset=presets[id]
   const saved=!!preset&&vault('has',id)==='yes'
   const ready=preset?session.has(id)||saved:!!custom.url
   setup.querySelector('summary').textContent=ready?(preset?.name||'Custom service')+' · Change connection':'Connect an AI service'
   $('agentHelp').textContent=preset?preset.model+' · '+preset.help:'Use a trusted service. Its own fees and privacy terms apply. The token is optional.'
   $('agentCustom').hidden=!!preset
   token.value=''
   token.placeholder=ready?'Keep current key':'Paste API key'
   remember.parentElement.hidden=!native||!preset
   remember.checked=saved
   consent.parentElement.hidden=id!=='gemini'||session.has(id)
   consent.checked=false
   $('agentDisconnect').hidden=!ready
   if($('agentManual'))$('agentManual').open=!ready
   return ready
  }
  setup.open=!refresh()&&!$('agentManual')
  provider.onchange=()=>{reset();refresh();setup.open=true}
  token.oninput=()=>{if(provider.value==='gemini'){consent.parentElement.hidden=false;consent.checked=false}}
  $('agentUrl').oninput=()=>{token.value='';token.placeholder='Optional token'}
  $('agentDisconnect').onclick=()=>{
   const id=provider.value
   if(presets[id]){
    if(native&&vault('remove',id)!=='ok')return status('Could not remove the saved key.')
    session.delete(id)
   }else{custom={url:'',model:'',token:''};$('agentUrl').value=$('agentModel').value=''}
   refresh();reset();status('Disconnected')
  }
  function connect(){
   const id=provider.value,preset=presets[id]
   let key=val('agentToken')
   if(preset){
    if(!key)key=session.get(id)|| (native&&vault('has',id)==='yes'?vault('read',id):'')
    if(!key||/\s/.test(key))throw Error('Enter a valid API key for '+preset.name+'.')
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
   active=id
   refresh();setup.open=false
   return preset?{...preset,token:key}:custom
  }
  function status(message){$('agentNotice').textContent=message}
  function configure(){
   try{return connect()}catch(e){setup.open=true;status(e.message);setup.scrollIntoView({block:'nearest'})}
  }
  $('agentConnect').onclick=()=>{if(configure())status('Provider selected. No request sent.')}
  $('agentCancel').onclick=()=>dialog.controller?.abort()
  dialog.onclose=()=>{dialog.controller?.abort();dialog.remove()}
  if(!run)return
  const submit=$('agentGenerate'),cancel=$('agentCancel')
  async function generate(event){
   const action=event.currentTarget.id
   if(dialog.controller)return
   const config=configure()
   if(!config)return
   const controller=dialog.controller=new AbortController()
   const locked=[...dialog.querySelectorAll('input,select,textarea,button:not(.circle)')].filter(el=>el!==cancel&&!el.disabled)
   locked.forEach(el=>el.disabled=true)
   cancel.hidden=false
   status('Generating suggestions…')
   cancel.scrollIntoView({block:'nearest'})
   try{
    await run(async content=>{
     const result=await request(config,content,controller)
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
 async function request({url,model,token,name},content,controller){
  const timeout=setTimeout(()=>controller.abort(),90000)
  try{
   if(native)prompt('assistantEndpoint',new URL(url).href)
   const response=await fetch(url,{method:'POST',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,
    headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify({model,messages:[{role:'user',content}],...(name?{response_format:{type:'json_object'}}:{})})})
   if([401,403].includes(response.status))throw Error('Check the API key and provider access.')
   if(response.status===429)throw Error('Request limit reached. Try again later. No fallback was used.')
   if(!response.ok)throw Error('AI service returned HTTP '+response.status+'. No fallback was used.')
   const json=await response.json()
   const body=json.choices?.[0]?.message?.content??(!name?json:null)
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
 return {controls,init}
})()
