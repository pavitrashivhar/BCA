const $=id=>document.getElementById(id);
const host=location.port==='4191';
const headers=host?{'X-Local':'1'}:{Authorization:'Bearer '+location.hash.slice(1)};
let info, last='';
const message=e=>$('notice').textContent=e.message;
async function api(path,download=false) {
  const res=await fetch('/api/'+path,{headers});
  if (!res.ok) throw Error(await res.json());
  return download?res.blob():res.json();
}
function showQR(){
  const {url,modules}=info.links[$('address').selectedIndex];
  $('url').textContent=$('url').href=url;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=(modules.length+8)*5;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='black';
  modules.forEach((row,y)=>row.forEach((bit,x)=>{if(bit)ctx.fillRect((x+4)*5,(y+4)*5,5,5)}));
  canvas.style.maxWidth='100%';
  $('qr').replaceChildren(canvas);
}
async function session(action){
  $('notice').textContent='';
  info=await api(action);
  $('invite').hidden=$('room').hidden=!info;
  $('start').hidden=!!info;
  last='';$('list').replaceChildren();$('status').textContent='';
  if(info){
    $('address').replaceChildren(...info.links.map(x=>new Option(new URL(x.url).hostname)));
    showQR();poll();
  }
}
function item(file){
  const row=document.createElement('p');
  row.textContent=file.name+' · '+(file.size/1048576).toFixed(2)+' MB ';
  const download=document.createElement('button');
  download.textContent='Download';
  download.onclick=async()=>{
    try {
      const a=document.createElement('a');
      a.href=URL.createObjectURL(await api('get/'+file.id,true));
      a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }catch(e){message(e)}
  };
  row.append(download);
  if(host){
    const remove=document.createElement('button');
    remove.textContent='Remove';
    remove.onclick=()=>api('remove/'+file.id).then(poll).catch(message);
    row.append(remove);
  }
  return row;
}
async function poll(){
  if(host&&!info)return;
  if(host){
    const left=info.until-Date.now();
    if(left<=0)return session('info');
    $('timer').textContent=Math.ceil(left/60000)+' minutes remaining';
  }
  try{
    const files=await api('list');
    if(JSON.stringify(files)===last)return;
    last=JSON.stringify(files);
    $('list').replaceChildren(...files.map(item));
    if(!files.length)$('list').textContent='No files yet.';
  }catch(e){message(e)}
}
function send(file){
  return new Promise((resolve,reject)=>{
    const req=new XMLHttpRequest();
    req.open('POST','/api/send');
    for(const [k,v] of Object.entries(headers))req.setRequestHeader(k,v);
    req.setRequestHeader('X-Name',encodeURIComponent(file.name));
    req.upload.onprogress=e=>$('bar').value=100*e.loaded/e.total;
    req.onload=()=>req.status===200?resolve():reject(Error(req.responseText));
    req.onerror=()=>reject(Error('Transfer interrupted.'));
    req.send(file);
  });
}
$('send').onclick=async()=>{
  const files=[...$('files').files];
  if(!files.length)return message(Error('Choose files first.'));
  $('notice').textContent='';$('bar').hidden=false;$('send').disabled=true;
  try{
    for(const file of files){
      $('status').textContent='Sending '+file.name;
      if(file.size>200*1048576)throw Error('File exceeds 200 MB');
      await send(file);
    }
    $('status').textContent=files.length+' sent';$('files').value='';await poll();
  }catch(e){message(e);$('status').textContent='Transfer stopped'}
  finally{$('send').disabled=false;$('bar').hidden=true}
};
$('pair').hidden=!host;
$('room').hidden=host;
$('start').onclick=()=>session('start').catch(message);
$('stop').onclick=()=>api('stop').then(()=>session('info')).catch(message);
$('address').onchange=showQR;
if(host)session('info').catch(message);else poll();
setInterval(poll,2000);
