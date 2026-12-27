const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.argv[2]||'dist/VocPuppy.html')).href
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME})
 try{
  const p=await b.newPage({viewport:{width:320,height:680},offline:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(url)
  await p.waitForSelector('.hero')
  await p.evaluate(require('axe-core').source)
  const check=async name=>{
   const violations=await p.evaluate(async()=>{
    const result=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}})
    return result.violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)])
   })
   if(violations.length)errors.push([name,violations])
   const clipped=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],#pdfBar,#pdfSelection')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.tagName))
   if(clipped.length)errors.push([name,'Overflow',clipped])
  }
  for(const f of ['home()','books()','manageNotebooks()','listWords()','toggleBatch()','editWord(state.words[0].id)','cardTools.organize()','document.querySelector("dialog").close();editDeck()','editWord()','setupQuiz()','activity()','settings()','assistant.settingsDialog()',"assistant.close();home();assistant.discover()","assistant.close();grammarHome()",'openLesson(0)','editLesson(0)','editLesson()', 'pdfBooks.library()',"editWord();$('term').value='read';assistant.open()"]){
   await p.evaluate(f)
   if(f.includes('assistant.open'))assert.equal(await p.locator('#cardAssistant[open]').count(),1)
   await check(f)
  }
  await p.evaluate('assistant.close();pdfBooks.library()')
  await p.setInputFiles('#pdfFile',{name:'Book.txt',mimeType:'text/plain',buffer:Buffer.from('Read this book.')})
  await p.waitForSelector('#pdfText')
  await check('Book reader')
  await p.click('#pdfFlow')
  await p.waitForSelector('.pageStrip')
  await check('Cascade')
  await p.click('#pdfCard')
  await p.waitForSelector('#quickTerm')
  await check('Card capture')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#quickCard',{state:'hidden'})
  assert.equal(await p.evaluate('document.activeElement.id'),'pdfCard')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#pdfReader',{state:'detached'})
  await p.evaluate('state.dark=true;editWord(state.words[0].id);cardTools.remove(state.words[0].id)')
  await check('Delete confirmation')
  console.log(JSON.stringify(errors))
  assert.equal(errors.length,0)
  console.log('Automated accessibility and overflow checks passed on 24 views')
 }finally{await b.close()}
})()
