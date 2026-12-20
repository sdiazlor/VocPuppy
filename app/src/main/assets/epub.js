// Read only the metadata and spine of a standard unencrypted EPUB. Never unpack
// files onto disk or display the original markup in the WebView.
async function epubText(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer)
 const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true)
 const files=new Map(),decode=b=>new TextDecoder().decode(b)
 let end=bytes.length-22
 while(end>=Math.max(0,bytes.length-65557)&&u32(end)!==0x06054b50)end--
 if(end<0||u32(end)!==0x06054b50||u16(end+10)>12000)throw Error()
 let offset=u32(end+16)
 for(let i=0;i<u16(end+10);i++){
  if(u32(offset)!==0x02014b50)throw Error()
  const n=u16(offset+28),name=decode(bytes.subarray(offset+46,offset+46+n))
  files.set(name,offset)
  offset+=46+n+u16(offset+30)+u16(offset+32)
 }
 let budget=16*1024*1024
 async function xml(name){
  const pos=files.get(name)
  if(pos==null||u16(pos+8)&1)throw Error()
  const method=u16(pos+10),size=u32(pos+24),header=u32(pos+42)
  if(u32(header)!==0x04034b50||size>budget||size>5*1024*1024)throw Error()
  budget-=size
  const start=header+30+u16(header+26)+u16(header+28)
  let data=bytes.subarray(start,start+u32(pos+20))
  if(method===8){
   const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
   data=new Uint8Array(size)
   let written=0
   try{
    while(true){
     const {value,done}=await stream.read()
     if(done)break
     data.set(value,written);written+=value.length
    }
   }finally{await stream.cancel()}
   if(written!==size)throw Error()
  }else if(method!==0||size!==data.length)throw Error()
  const src=decode(data)
  if(/<!ENTITY/i.test(src))throw Error()
  const doc=new DOMParser().parseFromString(src.replaceAll('&nbsp;',' '),'application/xml')
  if(doc.querySelector('parsererror'))throw Error()
  return doc
 }
 const container=await xml('META-INF/container.xml')
 const path=container.querySelector('rootfile').getAttribute('full-path')
 const pkg=await xml(path),manifest=new Map()
 for(const item of pkg.querySelectorAll('manifest > item')){
  const url=new URL(item.getAttribute('href'),'https://book.invalid/'+path)
  if(url.origin==='https://book.invalid')manifest.set(item.id,decodeURIComponent(url.pathname.slice(1)))
 }
 const chapters=[]
 for(const ref of pkg.querySelectorAll('spine > itemref')){
  const name=manifest.get(ref.getAttribute('idref'))
  if(!name||ref.getAttribute('linear')==='no')continue
  const body=(await xml(name)).querySelector('body')
  if(!body)continue
  body.querySelectorAll('script,style,svg,noscript').forEach(el=>el.remove())
  body.querySelectorAll('p,br,li,h1,h2,h3,h4,h5,h6,div').forEach(el=>el.after('\n'))
  chapters.push(body.textContent.replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim())
 }
 const text=chapters.join('\n\n').trim()
 if(!text)throw Error()
 return text
}
