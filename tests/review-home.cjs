const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.argv[2]||'dist/VocPuppy.html')).href
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
  const p=await b.newPage({offline:true,viewport:{width:320,height:680}})
  p.setDefaultTimeout(5000)
  const ev=s=>p.evaluate(s),click=name=>p.getByRole('button',{name,exact:true}).click()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const issues='https://github.com/sdiazlor/VocPuppy/issues/new'
  await p.goto(url);await p.waitForSelector('.hero')
  assert.equal(await p.textContent('.cue mark'),'puppy')
  await ev(`window.voice=[];speak=(...args)=>voice.push(args)
   Object.assign(state.words[0],{lang:'es',term:'día',example:'Hoy es lunes.\\nEl día empieza aquí.',rotation:1})
   home()`)
  await click('Listen to preview')
  assert.deepEqual(await ev('voice'),[['El día empieza aquí.','es']])
  await p.click('.hero .primary')
  assert.equal(await p.innerText('#card h1'),'día')
  assert.equal(await p.innerText('.contextLine mark'),'día')
  await ev("state.words[0].example='<img> DÍA, mediodía.';home()")
  assert.equal(await p.textContent('.cue mark'),'DÍA')
  assert.equal(await p.locator('.cue img').count(),0)
  assert.equal(await ev("markedTerm('educate the cat','cat')"),'educate the <mark>cat</mark>')
  assert.equal(await ev("markedTerm('I use C++.','C++')"),'I use <mark>C++</mark>.')
  await ev("Object.assign(state.words[0],{meaning:'',definition:'',example:'Hidden answer.'});home()")
  assert.doesNotMatch(await p.innerText('.hero'),/Hidden answer/)
  await ev("state.words.forEach(w=>w.known=true);home()")
  assert.match(await p.innerText('.hero'),/No cards due/)
  assert.equal(await p.locator('.cue').count(),0)
  await ev("state.words=[];home()")
  assert.equal(await p.locator('.hero .primary').innerText(),'Add a card')
  await click('Settings')
  await p.fill('#goal','0');await click('Save settings')
  assert.equal(await ev('document.activeElement.id'),'goal')
  assert.ok(await p.isVisible('#goalError'))
  await p.fill('#goal','23')
  assert.equal(await p.innerText('#goalError'),'')
  await ev(`window.popup={opener:window,location:{replace:url=>window.issueUrl=url}}
   window.open=()=>window.popup`)
  await p.click('#feedbackButton')
  assert.equal(await ev('window.issueUrl'),issues)
  assert.equal(await ev('window.popup.opener'),null)
  assert.equal(await p.inputValue('#goal'),'23')
  await ev("window.open=()=>null")
  await p.click('#feedbackButton')
  assert.equal(await p.inputValue('#feedbackUrl'),issues)
  assert.ok(await p.isVisible('#feedbackHelp'))
  await p.addInitScript(()=>{
   window.calls=[]
   window.prompt=(cmd,arg)=>{
    if(cmd==='feedback'){calls.push([cmd,arg]);return calls.length===1?'opened':null}
    return cmd==='buildVersion'?'0.20.0-26':''
   }
  })
  await p.goto(url+'?android');await p.waitForSelector('.hero')
  await click('Settings');await p.click('#feedbackButton')
  assert.deepEqual(await ev('calls'),[['feedback','']])
  assert.ok(await p.isHidden('#feedbackHelp'))
  await p.click('#feedbackButton')
  assert.ok(await p.isVisible('#feedbackHelp'))
  assert.deepEqual(errors,[])
  console.log('Review preview, language, grading hints, validation and GitHub feedback passed')
 }finally{await b.close()}
})()
