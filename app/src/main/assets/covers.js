'use strict'

// Local 24-unit drawings. Entries without a path reuse the app's own artwork.
const coverGroups={
 Study:[
  ['book','Book'],['notebook','Notebook','M6 3H19Q21 3 21 5V19Q21 21 19 21H6Q4 21 4 19V5Q4 3 6 3ZM2 7H6M2 12H6M2 17H6M10 8H16M10 12H14'],
  ['pencil','Pencil'],['cap','Graduation','M2 9 12 4 22 9 12 14ZM6 11V17Q12 21 18 17V11M22 9V16'],
  ['cards','Flashcards'],['bookmark','Bookmark','M5 5Q5 3 7 3H17Q19 3 19 5V21L12 16 5 21Z'],
  ['letters','Letters','M2 18 7 5 12 18M4 13H10M21 11V18M21 14.5A3.5 3.5 0 1 1 14 14.5A3.5 3.5 0 1 1 21 14.5'],
  ['chat','Conversation','M7 18 3 21V8Q3 4 7 4H17Q21 4 21 8V14Q21 18 17 18ZM8 9H16M8 13H13'],
  ['bulb','Idea','M9 17C9 14 5 14 5 9A7 7 0 0 1 19 9C19 14 15 14 15 17ZM10 21H14M12 17V12L10 10M12 12 14 10'],
  ['clipboard','Tasks'],['stack','Levels'],['search','Research']
 ],
 Travel:[
  ['globe','World'],['plane','Plane'],['map','Map','M3 6 9 3 15 6 21 3V18L15 21 9 18 3 21ZM9 3V18M15 6V21'],
  ['pin','Location','M12 22S4 15 4 10A8 8 0 0 1 20 10Q20 15 12 22ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10'],
  ['compass','Compass','M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M17 7 14 14 7 17 10 10Z'],
  ['suitcase','Suitcase','M5 6H19Q21 6 21 8V18Q21 20 19 20H5Q3 20 3 18V8Q3 6 5 6ZM9 6V3H15V6M8 6V20M16 6V20'],
  ['train','Train','M5 6Q5 3 8 3H16Q19 3 19 6V15Q19 18 16 18H8Q5 18 5 15ZM5 11H19M12 3V11M8 14.5H8.5M15.5 14.5H16M8 18 5 21M16 18 19 21'],
  ['ship','Boat','M3 15H21L18 20H6ZM12 3V15M12 3 5 12H12M15 6 20 12H15Z'],
  ['car','Car','M3 11 6 5H18L21 11V18H3ZM3 11H21M6 14.5H8M16 14.5H18M5 18V20M19 18V20'],
  ['camera','Camera','M5 7H8L10 4H14L16 7H19Q22 7 22 10V17Q22 20 19 20H5Q2 20 2 17V10Q2 7 5 7ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13'],
  ['home','House'],['city','City','M2 21H22M4 21V4H14V21M14 10H20V21M8 8H10M8 12H10M8 16H10']
 ],
 Leisure:[
  ['music','Music','M9 17V6L20 3V15M9 17Q9 20 5 20Q2 20 2 17.5Q2 14 9 15ZM20 15Q20 18 16 18Q13 18 13 15.5Q13 12 20 13Z'],
  ['headphones','Headphones','M3 14V12A9 9 0 0 1 21 12V14M3 14Q3 12 5 12H8V20H5Q3 20 3 18ZM21 14Q21 12 19 12H16V20H19Q21 20 21 18Z'],
  ['film','Cinema','M3 9H21V18Q21 20 19 20H5Q3 20 3 18ZM3 9 2 5 20 2 21 6ZM8 4 11 7.5M14 3 17 6.5'],
  ['game','Games','M8 6H16Q20 6 21 12L22 17Q21 22 16 16H8Q3 22 2 17L3 12Q4 6 8 6ZM6 11H10M8 9V13M15 12H15.2M18 10H18.2'],
  ['mic','Microphone','M8 6A4 4 0 0 1 16 6V11A4 4 0 0 1 8 11ZM5 11A7 7 0 0 0 19 11M12 18V22M9 22H15'],
  ['palette','Painting','M12 2A10 10 0 0 0 12 22Q16 22 14 18Q12 14 17 14Q22 14 22 11Q21 3 12 2ZM7 10H7.2M11 7H11.2M16 8H16.2M7 15H7.2'],
  ['coffee','Coffee'],['food','Food','M3 3V8Q3 11 6 11Q9 11 9 8V3M6 3V21M20 3Q14 5 14 14H20ZM20 14V21'],
  ['cake','Cake','M4 10H20V20H4ZM2 20H22M8 10V6M12 10V4M16 10V6M4 14Q6 17 8 14Q10 17 12 14Q14 17 16 14Q18 17 20 14'],
  ['ball','Sport','M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2V22M5 5Q13 12 5 19M19 5Q11 12 19 19'],
  ['ticket','Ticket','M3 5H21V9A3 3 0 0 0 21 15V19H3V15A3 3 0 0 0 3 9ZM14 5V7M14 11V13M14 17V19'],
  ['gift','Gift','M3 8H21V12H3ZM5 12V21H19V12M12 8V21M12 8C1 8 6 -4 12 8C18 -4 23 8 12 8']
 ],
 Nature:[
  ['paw','Paw'],['leaf','Leaf','M6 18C-2 6 15 6 20 3Q22 24 6 18ZM3 21 15 10'],
  ['sun','Sun','M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5 6.5 6.5M19 5 17.5 6.5M5 19 6.5 17.5M19 19 17.5 17.5'],
  ['moon','Moon','M21 14A9 9 0 0 1 10 3A9.3 9.3 0 1 0 21 14Z'],
  ['cloud','Cloud','M7 19A5 5 0 0 1 6 9A7 7 0 0 1 19 10C24 11 23 19 18 19Z'],
  ['mountain','Mountain','M2 20 10 4 15 13 18 8 23 20ZM7 10 10 12 13 10'],
  ['flower','Flower','M9 6A3 3 0 1 1 15 6C22 3 24 11 18 12C24 13 22 21 15 18A3 3 0 1 1 9 18C2 21 0 13 6 12C0 11 2 3 9 6ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12'],
  ['sprout','Sprout','M12 21V14Q12 3 22 3Q22 14 12 14ZM12 17Q12 8 2 8Q2 17 12 17ZM6 21H18'],
  ['waves','Sea','M2 7Q5 4 9 7T16 7T22 7M2 12Q5 9 9 12T16 12T22 12M2 17Q5 14 9 17T16 17T22 17'],
  ['fish','Fish','M2 12Q10 2 18 11L22 7V17L18 13Q10 22 2 12ZM8 11H8.2'],
  ['fire','Fire'],['bolt','Lightning']
 ],
 Work:[
  ['briefcase','Work','M5 7H19Q22 7 22 10V18Q22 20 19 20H5Q2 20 2 18V10Q2 7 5 7ZM8 7V4H16V7M2 11Q12 16 22 11M12 12V15'],
  ['laptop','Computer','M4 16V6Q4 4 6 4H18Q20 4 20 6V16ZM4 16 2 19Q2 20 4 20H20Q22 20 22 19L20 16'],
  ['mail','Email','M5 5H19Q22 5 22 8V16Q22 19 19 19H5Q2 19 2 16V8Q2 5 5 5ZM3 7 12 14 21 7'],
  ['calendar','Calendar'],['stats','Statistics'],['code','Coding','M7 7 2 12 7 17M17 7 22 12 17 17M14 4 10 20'],
  ['clock','Time','M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14'],
  ['flag','Goal','M5 21V4Q9 2 13 4T21 4V14Q17 16 13 14T5 14'],
  ['target','Target','M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12M13.5 12A1.5 1.5 0 1 1 10.5 12A1.5 1.5 0 1 1 13.5 12'],
  ['star','Star'],['heart','Heart'],['trophy','Trophy','M6 4H18V9Q18 16 12 16Q6 16 6 9ZM6 6H2Q2 13 7 13M18 6H22Q22 13 17 13M12 16V21M8 21H16']
 ]
}
const coverNames=Object.fromEntries(Object.values(coverGroups).flat().map(([key,title,drawing])=>{
 if(drawing)paths[key]=drawing
 return [key,title]
}))

// Each background has a darker companion stroke for the icon and selection mark.
const coverPalette={
 '#5aa9e6':['Blue','#0b3354'],
 '#7fc8f8':['Sky blue','#15476b'],
 '#f9f9f9':['Off-white','#414654'],
 '#ffe45e':['Yellow','#6b4c00'],
 '#ff6392':['Pink','#5b0d2f']
}
const coverColors=Object.fromEntries(Object.entries(coverPalette).map(([hex,[name]])=>[hex,name]))
const coverDefaults=Object.keys(coverPalette)
function defaultColor(i){return coverDefaults[i%coverDefaults.length]}
const validColor=c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)
function coverColor(d){
 return validColor(d.color)?d.color.toLowerCase():defaultColor(d.id?Math.max(0,state.decks.indexOf(d)):state.decks.length)
}
// A custom background is kept verbatim. Choose ink using relative luminance.
function coverStyle(color){
 let stroke=coverPalette[color]?.[1]
 if(!stroke){
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255)
  const [r,g,b]=rgb.map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4)
  stroke=.2126*r+.7152*g+.0722*b>.18?'#141018':'#ffffff'
 }
 return '--stroke:'+stroke+';--wash:'+color
}
function coverMark(symbol,color){
 return '<span class="stamp coverMark" style="'+coverStyle(color)+'">'+icon(symbol,25)+'</span>'
}
function coverSummary(symbol,color){
 return coverMark(symbol,color)+'<span class="grow">Icon and background<small>'+esc(coverNames[symbol]||'Icon')+' · '+(coverColors[color]||color.toUpperCase())+'</small></span>'+icon('right',18)
}
function coverField(d={symbol:'book'}){
 const color=coverColor(d)
 return '<input type="hidden" id="symbol" value="'+esc(d.symbol)+'"><input type="hidden" id="coverColor" value="'+color+'">'+
  button(coverSummary(d.symbol,color),()=> chooseCover(),'tile coverField','id="coverField" aria-haspopup="dialog"')
}
function chosenCover(){return {symbol:val('symbol'),color:val('coverColor')}}
function chooseCover(){
 let {symbol,color}=chosenCover()
 const name=val($('name')?'name':'newName')||'New notebook'
 const dialog=document.createElement('dialog')
 dialog.id='coverPicker'
 dialog.setAttribute('aria-labelledby','pickerTitle')
 dialog.innerHTML=`<div class="row"><h2 class="grow" id="pickerTitle">Icon and background</h2>
  ${button(icon('close'),null,'circle','aria-label="Cancel" id="dismissPicker" autofocus')}</div>
  <div id="coverPreview" class="row" aria-live="polite"></div>
  <h3>Background color</h3><div class="swatches">
  ${Object.entries(coverColors).map(([hex,title])=>button('<span style="background:'+hex+';color:'+coverPalette[hex][1]+'">'+icon('check',17)+'</span>',null,'swatch','data-hex="'+hex+'" title="'+title+'" aria-label="'+title+'"')).join('')}
  <label class="customColor" title="Custom background"><span>${icon('plus',17)}</span><input type="color" aria-label="Custom background" id="customColor" value="${color}"></label></div>
  <h3>Icons</h3><div class="coverTabs">
  ${['All',...Object.keys(coverGroups)].map(category=>button(category,null,'', 'aria-pressed="'+(category==='All')+'"')).join('')}</div>
  <div class="coverGrid"></div>
  ${button('Apply',null,'primary full','id="applyCover"')}`
 root.appendChild(dialog)
 const grid=dialog.querySelector('.coverGrid')
 function update(){
  dialog.style.cssText=coverStyle(color)
  $('coverPreview').innerHTML=coverMark(symbol,color)+'<div class="grow"><b>'+esc(name)+'</b><small>'+esc(coverNames[symbol]||'Icon')+' · '+(coverColors[color]||color.toUpperCase())+'</small></div>'
  for(const item of grid.children)item.setAttribute('aria-pressed',String(item.dataset.key===symbol))
  for(const item of dialog.querySelectorAll('.swatch'))item.setAttribute('aria-pressed',String(item.dataset.hex===color))
  $('customColor').value=color
  $('customColor').parentElement.classList.toggle('picked',!coverColors[color])
 }
 function render(category){
  const items=coverGroups[category]||Object.values(coverGroups).flat()
  grid.innerHTML=items.map(([key,title])=>button(icon(key,25),null,'','data-key="'+key+'" title="'+title+'" aria-label="'+title+'"')).join('')
  grid.scrollTop=0
  update()
 }
 for(const tab of dialog.querySelectorAll('.coverTabs button'))tab.onclick=()=>{
  for(const t of tab.parentElement.children)t.setAttribute('aria-pressed',String(t===tab))
  render(tab.textContent)
 }
 for(const b of dialog.querySelectorAll('.swatch'))b.onclick=()=>{color=b.dataset.hex;update()}
 $('customColor').oninput=e=>{color=e.target.value;update()}
 grid.onclick=e=>{
  const item=e.target.closest('button')
  if(item){symbol=item.dataset.key;update()}
 }
 $('dismissPicker').onclick=()=>dialog.close()
 $('applyCover').onclick=()=>{
  $('symbol').value=symbol;$('coverColor').value=color
  $('coverField').innerHTML=coverSummary(symbol,color)
  dialog.close()
 }
 dialog.onclose=()=>dialog.remove()
 render('All')
 dialog.showModal()
 const selected=grid.querySelector('[aria-pressed=true]')
 if(selected)grid.scrollTop=Math.max(0,selected.offsetTop-grid.offsetTop-grid.clientHeight+selected.offsetHeight+4)
}
