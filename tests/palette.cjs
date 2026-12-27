const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const palette={blue:'#5AA9E6',sky:'#7FC8F8',smoke:'#F9F9F9',yellow:'#FFE45E',pink:'#FF6392'}

// Check text against the nearest opaque surface.
function checkScreen(){
 const issues=new Set()
 const luminance=rgb=>rgb.match(/[\d.]+/g).slice(0,3).reduce((sum,c,i)=>{
  const s=c/255
  return sum+[0.2126,0.7152,0.0722][i]*(s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4)
 },0)
 if(document.documentElement.scrollWidth>innerWidth)issues.add('Horizontal overflow')
 for(const el of document.querySelectorAll('main *,nav *')){
  if(!el.getClientRects().length||!Array.from(el.childNodes).some(n=>n.nodeType===3&&n.textContent.trim()))continue
  let bg=el
  while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement
  if(!bg)continue
  const style=getComputedStyle(el)
  const light=luminance(style.color),surface=luminance(getComputedStyle(bg).backgroundColor)
  const ratio=(Math.max(light,surface)+.05)/(Math.min(light,surface)+.05)
  const large=parseFloat(style.fontSize)>=(Number(style.fontWeight)>=700?18.67:24)
  if(ratio<(large?3:4.5))issues.add(el.tagName+'.'+el.className+' on '+bg.className+' '+ratio.toFixed(2))
 }
 return [...issues]
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--single-process','--no-zygote','--in-process-gpu','--disable-crash-reporter']})
 try{
  const p=await b.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(require('node:url').pathToFileURL(require('node:path').resolve(process.argv[2]||'app/src/main/assets/index.html')).href)
  await p.waitForSelector('.hero')
  for(const width of [320,390,768]){
   await p.setViewportSize({width,height:800})
   for(const dark of [false,true]){
    await p.evaluate(d=>{state.dark=d;home()},dark)
    await p.evaluate(colors=>{
     const root=getComputedStyle(document.body)
     for(const [key,value] of Object.entries(colors)){
      if(root.getPropertyValue('--'+key).trim()!==value)throw Error(key)
     }
     if(document.querySelector('meta[name="theme-color"]').content!==root.backgroundColor)throw Error('Browser theme mismatch')
     if(!document.querySelector('.cue mark')?.textContent)throw Error('Missing vocabulary highlight')
     for(const [selector,token] of [['.hero .primary','yellow'],['nav .add','pink'],['body','smoke']]){
      if(selector==='body'&&document.body.classList.contains('dark'))continue
      const hex=colors[token]
      const rgb='rgb('+hex.slice(1).match(/../g).map(c=>parseInt(c,16)).join(', ')+')'
      if(getComputedStyle(document.querySelector(selector)).backgroundColor!==rgb)throw Error(selector)
     }
    },palette)
    for(const action of ['home()','books()','editDeck()','editWord()','listWords()','activity()','settings()','grammarHome()','openLesson(0)','editLesson(0)','editLesson()','setupQuiz()',`mode=5;begin([state.words[0]],'context',false);revealModels()`]){
     await p.evaluate(action)
     const issues=await p.evaluate(checkScreen)
     if(issues.length)errors.push({width,dark,action,issues})
    }
   }
  }
  // Check that the WebView receives the current theme only when it changes.
  await p.addInitScript(()=>{
   window.themeChanges=[]
   window.prompt=(cmd,arg)=>{
    if(cmd==='theme')window.themeChanges.push(arg)
    return cmd==='buildVersion'?'0.8.2-10':''
   }
  })
  await p.goto(p.url()+'?android')
  await p.waitForSelector('.hero')
  await p.evaluate(()=>{state.dark=true;home();books();state.dark=false;settings()})
  assert.deepEqual(await p.evaluate(()=>window.themeChanges),['light','dark','light'])
  assert.deepEqual(errors,[])
  console.log('Palette, text contrast and widths passed in both themes')
 }finally{await b.close()}
})()
