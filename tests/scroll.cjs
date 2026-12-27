
const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const html=fs.readFileSync(process.argv[2]||'dist/VocPuppy.html','utf8')

;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
  const p=await b.newPage({viewport:{width:518,height:960},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const cdp=await p.context().newCDPSession(p)
  await p.route('https://api.github.com/**',r=>r.abort())
  // Some file previews prohibit scrolling the document inside the frame.
  await p.route('https://preview.test/**',r=>r.fulfill({contentType:'text/html',
   body:r.request().url().endsWith('/app')?html:`<meta name="viewport" content="width=device-width, initial-scale=1">
    <body style="margin:0;overflow:hidden"><iframe src="/app" style="border:0;width:100%;height:100%" scrolling="no"></iframe></body>`}))
  async function swipe(){
   const {height,width}=p.viewportSize()
   for(let j=0;j<=12;j++){
    await cdp.send('Input.dispatchTouchEvent',{type:j===0?'touchStart':j===12?'touchEnd':'touchMove',
     touchPoints:j===12?[]:[{x:width/2,y:(height-120)*(1-j/12)}]})
   }
  }
  for(const embed of [false,true]){
   await p.goto('https://preview.test/'+(embed?'':'app'))
   const f=p.frames().at(-1)
   await f.waitForSelector('.hero')
   const ev=s=>f.evaluate(s)
   await ev("state.decks.push(...Array.from({length:12},(_,i)=>({...state.decks[0],name:'Test '+i,id:'t'+i})))")
   for(const [width,height] of [[518,960],[320,568],[740,360]]){
    await p.setViewportSize({width,height})
    await ev('books()')
    const top=await ev('nav.getBoundingClientRect().top')
    assert.ok(await ev('root.lastElementChild.getBoundingClientRect().bottom>nav.getBoundingClientRect().top'))
    for(let i=0;i<5;i++){
     await swipe()
     await p.waitForTimeout(160)
     if(await ev('root.scrollTop+root.clientHeight>=root.scrollHeight-1'))break
    }
    await f.waitForFunction(()=>root.lastElementChild.getBoundingClientRect().bottom<=nav.getBoundingClientRect().top,{},{timeout:2000})
    assert.equal(await ev('nav.getBoundingClientRect().top'),top)
    assert.equal(await ev('scrollY'),0)
    assert.ok(await ev('root.scrollTop>0 && root.scrollWidth===root.clientWidth'))
    await f.locator('main > .tile').last().tap()
    await f.waitForSelector('#results')
    assert.equal(await ev('activeDeck'),'t11')
   }
   await p.setViewportSize({width:360,height:640})
   await ev(`state.decks=state.decks.slice(0,1);state.decks.push(...Array.from({length:40},(_,i)=>({...state.decks[0],name:'Shelf '+i,id:'s'+i})));books()`)
   await f.locator('main').focus()
   await p.keyboard.press('End')
   await f.waitForFunction(()=>root.lastElementChild.getBoundingClientRect().bottom<=nav.getBoundingClientRect().top)
   await f.locator('main > .tile').last().tap()
   assert.equal(await ev('activeDeck'),'s39')
   await ev(`grammarHome();root.scrollTop=650;openLesson(4);goBack()`)
   assert.equal(await ev('root.scrollTop'),650)
   await ev(`state.words.push(...Array.from({length:80},(_,i)=>({...state.words[0],id:'w'+i,term:'word '+i})));listWords();root.scrollTop=1830;editWord("w8");goBack()`)
   assert.equal(await ev('root.scrollTop'),1830)
   console.log(embed?'Embedded':'Standalone','touch, resize, keyboard, 41 notebooks and list positions passed')
   await ev('state=fresh();save()')
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
