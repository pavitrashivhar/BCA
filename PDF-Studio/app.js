import {getDocument,GlobalWorkerOptions} from './vendor/pdf.min.mjs';
GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.min.mjs';
const {PDFDocument,degrees,StandardFonts,rgb}=PDFLib;
const $=id=>document.getElementById(id);
const sources=[], undo=[];
let pages=[], busy=false;
const size=bytes=>(bytes/1048576).toFixed(2)+' MB';

// Serialize long operations so an export cannot race with a page edit.
async function run(action){
  if(busy)return;
  busy=true;
  $('notice').textContent='';
  $('status').textContent='Working…';
  document.querySelector('main').inert=true;
  try{
    const message=await action();
    $('status').textContent=message||'';
  }catch(error){
    $('notice').textContent=error.message;
    $('status').textContent='';
  }finally{
    document.querySelector('main').inert=false;
    busy=false;
  }
}
function checkpoint(){
  undo.push(pages.map(p=>({...p})));
  if(undo.length>30)undo.shift();
}
async function load(files){
  const added=[],newPages=[];
  let bytes=sources.reduce((n,s)=>n+s.bytes,0);
  let count=sources.reduce((n,s)=>n+s.pdf.numPages,0);
  try{
    for(const file of files){
      bytes+=file.size;
      if(bytes>50*1048576)throw Error('Workspace exceeds 50 MB. Clear files or choose smaller PDFs.');
      const data=await file.arrayBuffer();
      const original=await PDFDocument.load(data.slice(0));
      const pdf=await getDocument({data,isEvalSupported:false,standardFontDataUrl:'/vendor/standard_fonts/',wasmUrl:'/vendor/wasm/'}).promise;
      const source={pdf,original,name:file.name,bytes:file.size};
      added.push(source);
      count+=pdf.numPages;
      if(count>150)throw Error('Use at most 150 source pages per workspace.');
      for(let n=1;n<=pdf.numPages;n++){
        const page={source,n,angle:0,text:'',position:'Top'};
        page.thumbnail=await raster(page,218);
        newPages.push(page);
      }
    }
  }catch(e){
    for(const source of added)await source.pdf.destroy();
    throw e;
  }
  checkpoint();
  sources.push(...added);pages.push(...newPages);draw();
}
async function raster(item,limit){
  const page=await item.source.pdf.getPage(item.n);
  const rotation=(page.rotate+item.angle)%360;
  const view=page.getViewport({scale:1,rotation});
  const scale=limit/Math.max(view.width,view.height);
  const viewport=page.getViewport({scale,rotation});
  const canvas=document.createElement('canvas');
  canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
  return canvas;
}
function control(label,action,title=label){
  const button=document.createElement('button');
  button.textContent=label;button.title=title;button.setAttribute('aria-label',title);
  button.onclick=()=>run(action);
  return button;
}
function move(i,step){
  checkpoint();
  const [page]=pages.splice(i,1);pages.splice(i+step,0,page);draw();
}
function card(item,i){
  const box=document.createElement('article');
  const name=document.createElement('small');
  name.textContent=(i+1)+' · '+item.source.name+' / '+item.n;
  const thumb=control('',async()=>{
    const canvas=await raster(item,1000);
    $('preview').replaceChildren(canvas);
    $('preview').append(item.text?'Label ('+item.position+'): '+item.text:'');
    document.querySelector('dialog').showModal();
  },'Preview page '+(i+1));
  thumb.className='thumb';thumb.append(item.thumbnail);
  const actions=document.createElement('div');actions.className='row';
  if(i)actions.append(control('←',()=>move(i,-1),'Move earlier'));
  if(i<pages.length-1)actions.append(control('→',()=>move(i,1),'Move later'));
  actions.append(control('↻',async()=>{
    const next={...item,angle:(item.angle+90)%360};
    next.thumbnail=await raster(next,218);
    checkpoint();pages[i]=next;draw();
  },'Rotate clockwise'));
  actions.append(control('Text',()=>{
    const text=prompt('Top label (English, 60 characters max). Leave empty to remove.',item.text);
    if(text===null)return;
    if(!/^[ -~]{0,60}$/.test(text))throw Error('Use up to 60 basic English characters.');
    checkpoint();item.text=text;draw();
  }));
  actions.append(control('Remove',()=>{checkpoint();pages.splice(i,1);draw()}));
  box.append(name,thumb,actions);
  if(item.text)box.append('Top label: '+item.text);
  return box;
}
function draw(){
  $('range').value='';
  $('controls').hidden=!sources.length;
  $('undo').disabled=!undo.length;
  $('export').disabled=!pages.length;
  $('summary').textContent=sources.length+' documents · '+pages.length+' pages selected · '+size(sources.reduce((n,s)=>n+s.bytes,0))+' imported';
  $('pages').replaceChildren(...pages.map(card));
}
function applyRange(){
  const input=$('range').value.trim();
  if(!input)return;
  const selected=[];
  for(const token of input.split(',')){
    const match=token.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if(!match)throw Error('Use numbers and ranges such as 1, 3-5.');
    const a=Number(match[1]),b=Number(match[2]||a);
    if(Math.min(a,b)<1||Math.max(a,b)>pages.length)throw Error('Page number outside current selection.');
    for(let n=a;;n+=a<b?1:-1){
      if(selected.includes(n))throw Error('List each page once.');
      selected.push(n);if(n===b)break;
    }
  }
  checkpoint();pages=selected.map(n=>pages[n-1]);draw();
}

// Position text relative to the visible page, accounting for PDF rotation.
function label(page,font,text,top){
  const {x,y,width:w,height:h}=page.getCropBox();
  const angle=(page.getRotation().angle+360)%360;
  const width=angle%180?h:w, height=angle%180?w:h;
  const size=Math.min(14,width*.9/font.widthOfTextAtSize(text,1),height*.04);
  const u=(width-font.widthOfTextAtSize(text,size))/2,v=top?height-size*2:size;
  const [dx,dy]=({0:[u,v],90:[w-v,u],180:[w-u,h-v],270:[v,h-u]})[angle];
  page.drawText(text,{font,size,x:x+dx,y:y+dy,rotate:degrees(angle),color:rgb(.14,.19,.33)});
}
async function build(items,compact=false,offset=0){
  const out=await PDFDocument.create();
  const font=await out.embedFont(StandardFonts.Helvetica);
  for(const [i,item] of items.entries()){
    $('status').textContent='Exporting page '+(offset+i+1)+' of '+pages.length;
    let page;
    if(compact){
      const quality=Number($('quality').value);
      const canvas=await raster(item,quality<.6?900:quality>.8?2000:1300);
      const jpg=await out.embedJpg(canvas.toDataURL('image/jpeg',quality));
      const src=await item.source.pdf.getPage(item.n);
      const {width,height}=src.getViewport({scale:1,rotation:(src.rotate+item.angle)%360});
      page=out.addPage([width,height]);
      page.drawImage(jpg,{x:0,y:0,width,height});
      canvas.width=0;
    }else{
      [page]=await out.copyPages(item.source.original,[item.n-1]);
      page.setRotation(degrees((page.getRotation().angle+item.angle)%360));
      out.addPage(page);
    }
    if(item.text)label(page,font,item.text,true);
    if($('numbers').checked)label(page,font,String(offset+i+1),false);
  }
  return out.save();
}
async function download(){
  if($('range').value.trim())applyRange();
  let blob,name;
  if($('mode').value==='split'){
    const zip=new JSZip();
    for(const [i,item] of pages.entries()){
      zip.file('page-'+String(i+1).padStart(3,'0')+'.pdf',await build([item],false,i));
    }
    blob=await zip.generateAsync({type:'blob'});name='pages.zip';
  }else{
    const compact=$('mode').value==='compact';
    blob=new Blob([await build(pages,compact)],{type:'application/pdf'});
    name=compact?'compressed.pdf':'document.pdf';
  }
  const link=document.createElement('a');
  link.download=name;link.href=URL.createObjectURL(blob);link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  return name+' · '+size(blob.size)+' · Download requested';
}
$('close').onclick=()=>document.querySelector('dialog').close();
$('mode').onchange=()=>$('quality').hidden=$('warning').hidden=$('mode').value!=='compact';
$('files').onchange=e=>{
  const files=[...e.target.files];e.target.value='';
  if(files.length)run(()=>load(files));
};
$('apply').onclick=()=>run(applyRange);
$('undo').onclick=()=>run(()=>{pages=undo.pop();draw()});
$('export').onclick=()=>run(download);
$('clear').onclick=()=>run(async()=>{
  for(const source of sources)await source.pdf.destroy();
  pages=[];undo.length=0;sources.length=0;draw();
});
$('sample').onclick=()=>run(async()=>{
  const pdf=await PDFDocument.create();
  for(const [i,title] of ['Introduction','Project notes','Summary'].entries()){
    const page=pdf.addPage([500,680]);
    page.drawRectangle({x:0,y:400,width:500,height:280,color:rgb(.16+i*.15,.22,.42)});
    page.drawText('0'+(i+1),{size:62,x:36,y:550,color:rgb(1,1,1)});
    page.drawText(title,{size:32,x:36,y:445,color:rgb(1,1,1)});
    page.drawText('PDF Studio   /   Sample document',{x:36,y:325,size:17});
  }
  await load([new File([await pdf.save()],'Sample.pdf')]);
});

