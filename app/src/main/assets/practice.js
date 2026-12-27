'use strict'
const SHADOW=4,SITUATION=5,PATTERN=6
const practiceHints=[
 'The answer is the definition, translation or example, in that order. Examples rotate on each review.',
 'Choose the meaning that fits the context.',
 'Listen and type the term, then check its meaning and examples.',
 'Examples change on each review. Pause to listen to a sentence.',
 'Speak along with the audio. Adjust speed and pauses between repetitions. Your voice is never recorded.',
 'Speak or type your answer. Add situations and sample replies under What would you say? in the card editor.',
 'Fill in the blank and compare sentences. Add a pattern with ___ and variations in the card editor.'
]
const patternSentences=w=>patternParts(w).map(v=>(w.pattern||'').replace('___',()=>v.fill))
function sentencePool(w){
 const sentences=[...lines(w.example),...patternSentences(w),...lines(w.responses)]
 return sentences.length?[...new Set(sentences)]:[w.term]
}
function eligible(w){
 if(mode===SITUATION)return !!w.situation?.trim()
 if(mode===PATTERN)return !!w.pattern&&!!lines(w.variants).length
 return true
}
function rotate(items,position=0){
 if(!items.length)return []
 const i=position%items.length
 return [...items.slice(i),...items.slice(0,i)]
}
function currentWord(){return quiz.a[quiz.i]}
function variantIndex(w){return (w.patternTurn||0)+(quiz.variant||0)}
function currentCue(w){return rotate(patternParts(w),variantIndex(w))[0]?.cue}
function answerLines(w){
 if(mode===PATTERN){
  const models=rotate(patternSentences(w),variantIndex(w))
  return currentCue(w)?models.slice(0,1):models
 }
 const answers=lines(w.responses),examples=lines(w.example)
 return rotate(answers.length?answers:examples.length?examples:[w.term],w.rotation)
}
function audioLine(text,i,answer=false){
 return '<div class="contextLine"><span class="grow">'+esc(text)+'</span>'+
  circle('sound',()=> playLine(i,answer),'Play '+(answer?'answer ':'example ')+(i+1))+'</div>'
}
function playLine(i,answer){
 const w=currentWord()
 const text=(answer?answerLines(w):rotate(lines(w.example),w.rotation))[i]
 if(text)speak(text,sourceLang(w))
}
function exampleBlock(w,skipFirst=false){
 const items=rotate(lines(w.example),w.rotation)
 if(items.length<=(skipFirst?1:0))return ''
 return '<div class="examples">'+(skipFirst?'':audioLine(items[0],0))+(items.length>1?
  '<details><summary>More examples · '+(items.length-1)+'</summary>'+items.slice(1).map((text,i)=>audioLine(text,i+1)).join('')+'</details>':'')+'</div>'
}
function tuckedTranslation(w){
 return w.meaning?'<details class="translationHint"><summary>Show term translation</summary><p>'+esc(w.meaning)+'</p></details>':''
}
function assessButtons(){
 return '<div class="grid">'+button(icon('close')+' Review',()=> rate(false),'soft')+button(icon('check')+' Got it',()=> rate(true),'primary')+'</div>'
}
function practicePage(w){
 return header(modes[mode],()=> leaveQuiz(),button(icon('star',23,w.star),el=> favorite(w.id,el),w.star?'active':'muted','aria-label="Favorite"'))+
  '<div class="row sub"><small class="grow">'+esc(deck(w.deck).name)+' · '+languages[sourceLang(w)]+'</small><b>'+(quiz.i+1)+' / '+quiz.a.length+'</b></div>'+track(quiz.i,quiz.a.length)
}
function anotherPattern(){
 quiz.variant=(quiz.variant||0)+1
 speakingQuestion(currentWord())
}
function situationTools(){
 return '<div class="situationTools">'+
  button(icon('clipboard',16)+' Copy question',el=> copySituation(el),'link')+
  button(icon('bulb',17)+' Copy AI prompt',el=> copySituation(el,'coach'),'link')+
  '</div><p class="coachHint">The AI prompt asks for a natural reply or feedback on what you wrote.</p>'
}
function situationPrompt(question,lang,register,draft){
 const target=languages[lang]
 const task=draft
  ?'Review each reply below. Keep the intended meaning. If it already sounds natural, say so. Otherwise, suggest a more natural version and explain the key change in English.'
  :'Suggest two natural ways to respond to the situation below. Briefly explain in English when each would work.'
 const tone=register?' Keep the tone '+registers[register].toLowerCase()+'.':''
 return ['Help me practice spoken '+target+'. Write all suggested replies in '+target+'.'+tone,
  task,'Situation or question\n'+question,...(draft?[(lines(draft).length>1?'Replies to review':'Reply to review')+'\n'+draft]:[])].join('\n\n')
}
async function copySituation(control,kind='question',index){
 const editing=!!$('situation')
 const w=editing?null:currentWord()
 const question=editing?val('situation'):w.situation.trim()
 if(!question){$('situation').focus();return toast('Enter a situation or question first.')}
 const draft=kind==='sample'?answerLines(w)[index]:val(editing?'responses':'attempt')
 const text=kind==='question'?question:situationPrompt(question,editing?val('direction'):sourceLang(w),editing?val('register'):w.register,draft)
 $('manualCopy')?.remove()
 try{
  await copyText(text)
  if(control.isConnected)toast(kind==='question'?'Question copied.':'Prompt copied. Paste it into your AI chat.')
 }catch{
  if(!control.isConnected)return
  const box=document.createElement('textarea')
  box.id='manualCopy';box.readOnly=true;box.rows=5;box.value=text
  box.setAttribute('aria-label','Text to copy')
  control.closest('.situationTools,.sampleTools').after(box)
  box.focus();box.select();toast('Text selected. Choose Copy on your device.')
 }
}
function speakingQuestion(w){
 if(mode===SHADOW)return shadowQuestion(w)
 const pattern=mode===PATTERN
 const promptText=pattern?w.pattern:w.situation,cue=pattern?currentCue(w):''
 const label=pattern?'Fill in the blank':'Situation'
 const instruction=pattern?'Say the sentence or type the missing words.':'Say your answer or type it below.'
 const tag=w.register?'<span class="kind">'+esc(registers[w.register])+'</span>':''
 show(practicePage(w)+`<section class="box practiceCard" id="card">
 <div class="row"><b class="grow">${label}</b>${tag}</div><h2>${esc(promptText)}</h2>
 ${cue?'<div class="cue">'+esc(cue)+'</div>':''}<p>${instruction}</p>
 <textarea id="attempt" aria-label="Your response" lang="${sourceLang(w)}" rows="2" placeholder="${pattern?'Complete the sentence…':'Your response (optional)'}"></textarea>
 ${pattern?'':situationTools()}
 <div id="comparison"></div></section><div id="answer">${button('Show answers',()=> revealModels(),'primary full')}</div>`,'',leaveQuiz)
}
function revealModels(){
 const w=currentWord(),pattern=mode===PATTERN,attempt=val('attempt')
 const [prefix,suffix]=pattern?w.pattern.split('___'):['','']
 const full=pattern&&(prefix.trim()?norm(attempt).startsWith(norm(prefix)):suffix.trim()&&norm(attempt).endsWith(norm(suffix)))
 const proposed=pattern&&attempt&&!full?w.pattern.replace('___',()=>attempt):attempt
 const models=answerLines(w)
 $('attempt').readOnly=true
 $('attempt').hidden=!attempt
 const exact=models.some(text=>norm(text)===norm(proposed))
 $('comparison').innerHTML=(pattern&&attempt?'<p class="tryText">'+esc(proposed)+'</p>':'')+
  '<h3>'+(exact?'Matches a sample answer!':'Sample answers')+'</h3>'+
  models.map((t,i)=>audioLine(t,i,true)+(pattern?'':'<div class="sampleTools">'+
   button(icon('bulb',16)+' Copy AI prompt for this reply',el=> copySituation(el,'sample',i),'link','aria-label="Copy AI prompt for sample answer '+(i+1)+'"')+'</div>')).join('')+
  '<p>Other answers can work too. Did you get your point across?</p>'+tuckedTranslation(w)
 $('answer').innerHTML=(pattern&&lines(w.variants).length>1?button('Another variation',()=> anotherPattern(),'outline full'):'')+assessButtons()
 $('comparison').scrollIntoView({block:'nearest'})
}

// Completion comes from the actual utterance, so long sentences are never cut to a fixed duration.
let soundId=0,pendingSound=null
function speechFinished(id,ok){
 if(!pendingSound||pendingSound.id!==id)return
 const fn=pendingSound.done
 pendingSound=null
 fn(ok)
}
function stopSound(){
 pendingSound=null
 if(native)prompt('stop','');else window.speechSynthesis?.cancel()
}
function speak(text,lang,speed=state.rate,done=null){
 stopSound()
 const id=++soundId
 if(done)pendingSound={id,done}
 if(native){
  prompt('lang',lang);prompt('rate',String(speed))
  if(done)prompt('shadow',JSON.stringify({id,text}))
  else prompt('say',text)
  return
 }
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){
  speechFinished(id,false);return toast('Speech playback is unavailable')
 }
 const a=new SpeechSynthesisUtterance(text)
 a.lang=lang;a.rate=speed
 a.onend=()=>speechFinished(id,true)
 a.onerror=()=>speechFinished(id,false)
 speechSynthesis.speak(a)
}
function shadowQuestion(w){
 const q=quiz
 q.speed??=state.rate;q.gap??=1;q.loops??=3
 q.lines=rotate(sentencePool(w),w.rotation)
 q.line=0;q.round=0;q.playing=false
 const settings='data-change="changeShadowSettings"'
 show(practicePage(w)+`<div class="box practiceCard" id="card">
 <div class="row"><b class="grow" id="shadowIndex"></b>${button('Next sentence',()=> nextLine(),'link','id="nextLine"'+(q.lines.length===1?' hidden':''))}</div>
 <h2 id="shadowText"></h2><p id="shadowStatus" role="status"></p>
 <div class="shadowSettings">
 ${select('Speed','shadowSpeed',{'0.6':'0,6×','0.8':'0,8×',1:'1×',1.2:'1,2×'},q.speed,settings)}
 ${select('Repeat','loops',{1:'Once',2:'Twice',3:'3 times',5:'5 times'},q.loops,settings)}
 ${select('Pause','gap',{0:'No pause',1:'1 s',2:'2 s',4:'4 s'},q.gap,settings)}
 </div>${button('Play',()=> toggleShadow(),'primary full','id="shadowPlay"')}
 ${tuckedTranslation(w)}</div><p class="sub">Speak along with the audio, then rate your attempt.</p>
 <div id="answer">${assessButtons()}</div>`,'',leaveQuiz)
 updateShadow()
 toggleShadow()
}
function updateShadow(message='Speak along with the audio.'){
 const q=quiz
 $('shadowText').textContent=q.lines[q.line]
 $('shadowIndex').textContent='Sentence '+(q.line+1)+' of '+q.lines.length
 $('shadowStatus').textContent=message
 $('shadowPlay').innerHTML=q.playing?icon('pause',18)+' Pause':icon('play',18)+(q.round?' Resume':' Play')
}
function pauseShadow(){
 if(!$('shadowPlay')||!quiz.playing)return
 clearTimeout(timer);stopSound();quiz.playing=false;updateShadow('Paused')
}
function toggleShadow(){
 if(quiz.playing)return pauseShadow()
 quiz.playing=true
 runShadow()
}
function runShadow(){
 const q=quiz
 updateShadow('Repeat '+(q.round+1)+' of '+q.loops+' · Speak along')
 speak(q.lines[q.line],sourceLang(currentWord()),q.speed,ok=>{
  if(quiz!==q||!q.playing||!$('shadowPlay'))return
  if(!ok){q.playing=false;updateShadow('Playback failed. Check your installed voice and try again.');return}
  if(++q.round>=q.loops){
   q.playing=false;q.round=0;updateShadow('Done! Repeat or move on.');return
  }
  if(q.gap)updateShadow('Your turn · '+q.gap+' s')
  timer=setTimeout(runShadow,q.gap*1000)
 })
}
function changeShadowSettings(){
 const running=quiz.playing
 pauseShadow()
 quiz.speed=+val('shadowSpeed');quiz.loops=+val('loops');quiz.gap=+val('gap')
 quiz.round=0;updateShadow()
 if(running)toggleShadow()
}
function nextLine(){
 pauseShadow()
 quiz.line=(quiz.line+1)%quiz.lines.length;quiz.round=0
 updateShadow();toggleShadow()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseShadow()})
