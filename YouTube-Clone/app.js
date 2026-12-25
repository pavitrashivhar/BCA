const demos=['Neon drift','Solar bloom','Midnight tide','Amber eclipse','Aurora trails','Coral orbit'].map((title,i)=>({title:title+' • Motion study 0'+(i+1),channel:['Frame Lab','Studio Loop','Pixel House'][i%3],hue:[252,32,189,350,145,318][i],views:1210+i*751}));
const initial={videos:demos,liked:[],later:[],subs:[],history:[],comments:{}};
let playback,source;
function db(){
 return new Promise((resolve,reject)=>{
 const r=indexedDB.open('media',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
 });
}
async function media(key,file){
 const database=await db();
 return new Promise((resolve,reject)=>{
 const tx=database.transaction('files',file?'readwrite':'readonly'),s=tx.objectStore('files'),r=file?s.put(file,key):s.get(key);
 tx.oncomplete=()=>{database.close();resolve(r.result)};tx.onabort=()=>reject(tx.error);
 });
}
function tile(v,i){
 return button((v.key?'<div class="upload">▶</div>':'<canvas width="640" height="360" data-video="'+i+'"></canvas>')+'<h3>'+esc(v.title)+'</h3><small>'+esc(v.channel)+'<br>'+v.views+' views</small>','watch',i,'tile')
}
function render(){
 let head='<header>'+button('<b>▶</b> YouTube','home','','brand')+search('Search videos and channels')+button('＋ Create','upload','','pill')+'</header>';
 const v=state.videos[active];
 if(page==='watch')return head+'<main class="watch"><section><div id="player">'+(v.key?'<video controls autoplay playsinline></video>':'<canvas width="960" height="540" data-video="'+active+'"></canvas><div class="row">'+button('Pause','pause')+'<input aria-label="Seek" type="range" min="0" max="30" step=".01" value="0"><output></output></div>')+'</div><h2>'+esc(v.title)+'</h2><div class="row"><strong>'+esc(v.channel)+'</strong>'+button(state.subs.includes(v.channel)?'Subscribed':'Subscribe','sub','','on')+button(state.liked.includes(active)?'♥ Liked':'♡ Like','like','','pill')+button(state.later.includes(active)?'✓ Saved':'＋ Watch later','later','','pill')+button('Fullscreen','full','','pill')+'</div><p>'+v.views+' views</p><hr><h3>Comments</h3><form id="comment" class="row"><input required maxlength="500" name="text" placeholder="Add a comment"><button class="on">Post</button></form><div id="thread">'+comments()+'</div></section><aside><h3>Up next</h3>'+state.videos.map((x,i)=>i===active?'':tile(x,i)).join('')+'</aside></main>';
 let ids=page==='History'?state.history:state.videos.map((_,i)=>i).reverse();
 return head+'<nav>'+['Home','Subscriptions','History','Liked videos','Watch later','Your videos'].map(t=>button(t,'tab',t,(page||'Home')===t?'on':'pill')).join('')+'</nav><main class="grid">'+(ids.map(i=>{
 const x=state.videos[i];
 if(!(x.title+' '+x.channel).toLowerCase().includes(query.toLowerCase()))return '';
 if(page==='Subscriptions'&&!state.subs.includes(x.channel)||page==='Liked videos'&&!state.liked.includes(i)||page==='Watch later'&&!state.later.includes(i)||page==='Your videos'&&!x.key)return '';
 return tile(x,i)
 }).join('')||'<p class="empty">No videos here yet.</p>')+'</main>'
}
function comments(){return (state.comments[active]||[]).map(c=>'<p><b>You</b> · '+esc(c)+'</p>').join('')}
function paint(canvas,t){
 const i=Number(canvas.dataset.video),h=state.videos[i].hue,c=canvas.getContext('2d');
 c.setTransform(canvas.width/640,0,0,canvas.width/640,0,0);
 const g=c.createLinearGradient(0,0,640,360);
 g.addColorStop(0,'hsl('+h+' 85% 12%)');g.addColorStop(1,'hsl('+(h+45)+' 73% 35%)');c.fillStyle=g;c.fillRect(0,0,640,360);
 c.translate(320,180);
 for(let j=0;j<80;j++){
 const a=j/80*Math.PI*2+t*.7;
 c.beginPath();c.ellipse(110*Math.cos(a),65*Math.sin(a*(1+i%3)),86+40*Math.sin(t+a),46,a*(i+1)+t,0,7);
 c.strokeStyle='hsla('+(h+j*1.2)+' 100% 76% / .68)';c.lineWidth=2;c.stroke();
 }
}
async function afterDraw(){
 cancelAnimationFrame(playback);if(source)URL.revokeObjectURL(source);
 document.querySelectorAll('canvas').forEach(c=>paint(c,Number(c.dataset.video)));
 if(page!=='watch')return;
 const video=$('video');
 if(video){
 const file=await media(state.videos[active].key);
 if(!video.isConnected)return;
 if(!file){$('#player').textContent='Local file unavailable';return}
 video.src=source=URL.createObjectURL(file);return;
 }
 const slider=$('#player input'),canvas=$('canvas'),btn=$('#player button');
 let prev=performance.now(),playing=true;
 btn.onclick=e=>{e.stopPropagation();playing=!playing;btn.textContent=playing?'Pause':'Play'};
 function tick(now){
 if(playing)slider.value=(+slider.value+(now-prev)/1000)%30;
 prev=now;paint(canvas,+slider.value);$('output').value=Math.floor(slider.value)+'s / 30s';
 playback=requestAnimationFrame(tick);
 }
 tick(prev);
}
function act(a,id){
 if(a==='upload')return modal('Add a local video','<form id="upload">'+field('title','Title')+'<input type="file" name="file" accept="video/*" required><p>Stored only in this browser.</p><button class="on">Add video</button></form>');
 if(a==='full')return $('#player').requestFullscreen();
 if(['like','later','sub'].includes(a)){
 const list=state[{like:'liked',later:'later',sub:'subs'}[a]],item=a==='sub'?state.videos[active].channel:active;
 toggle(list,item);save();$('[data-action="'+a+'"]').textContent=({like:['♡ Like','♥ Liked'],later:['＋ Watch later','✓ Saved'],sub:['Subscribe','Subscribed']})[a][+list.includes(item)];return;
 }
 query='';page=a==='tab'?id:'';
 if(a==='watch'){page='watch';active=+id;state.videos[active].views++;state.history=[active,...state.history.filter(i=>i!==active)]}
 refresh();window.scrollTo(0,0)
}
async function submit(id,d){
 if(id==='comment'){if(!d.text.trim())return;(state.comments[active]??=[]).unshift(d.text);save();$('#thread').innerHTML=comments();$('#comment').reset();return}
 if(!d.file.type.startsWith('video/'))throw Error('Select a video file');
 const key=crypto.randomUUID();await media(key,d.file);
 state.videos.push({title:d.title,key,channel:'You',views:0});act('watch',state.videos.length-1)
}
const $=s=>document.querySelector(s), root=$('#root'), dialog=$('dialog');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clone=structuredClone;
let state=JSON.parse(localStorage.getItem('data')||'null')||initial;
let query='',page='',active=0;
function save(){try{localStorage.setItem('data',JSON.stringify(state))}catch{alert('Browser storage is full. Changes may not persist.');throw Error('storage full')}}
function button(text,action,id='',cls=''){return `<button class="${cls}" data-action="${action}" data-id="${esc(id)}">${text}</button>`}
function toggle(list,item){if(list.includes(item))list.splice(list.indexOf(item),1);else list.push(item)}
function modal(title,body){dialog.innerHTML=button('×','close','','close')+'<h2>'+esc(title)+'</h2>'+body;dialog.showModal()}
function field(name,label,value='',type='text'){return `<label>${label}<input name="${name}" type="${type}" required maxlength="120" value="${esc(value)}" pattern="${type==='text'?'.*\\S.*':'.*'}"></label>`}
function search(hint){return `<form id="search"><input aria-label="Search" placeholder="${hint}" value="${esc(query)}" name="q"><button aria-label="Submit search">⌕</button></form>`}
function draw(){root.innerHTML=render();if(typeof afterDraw==='function')afterDraw()}
function refresh(){save();dialog.close();draw()}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return;
 e.preventDefault();const {action,id}=b.dataset;
 if(action==='close')dialog.close();else act(action,id);
});
document.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
 if(f.id==='search'){query=d.q.trim();page='';draw();return}
 try{await submit(f.id,d)}catch(error){alert(error.message)}
});
draw();
