const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const local=location.port==='4196';
const joinCode=new URLSearchParams(location.search).get('join')||'';
const sample={title:'BCA • Computer basics',seconds:20,questions:[
  {question:'Which data structure uses first in, first out?',options:['Stack','Tree','Queue','Heap'],correct:2},
  {question:'Which SQL command retrieves records?',options:['SELECT','UPDATE','DELETE','DROP'],correct:0},
  {question:'Which protocol secures HTTP traffic?',options:['FTP','TLS','SMTP','DNS'],correct:1},
  {question:'What is the decimal value of binary 1010?',options:['8','12','9','10'],correct:3},
  {question:'Which language styles web pages?',options:['SQL','CSS','JSON','HTML'],correct:1}
]};
let session=joinCode?null:JSON.parse(sessionStorage.getItem('room')||'null');
let draft,view,invites=[],busy=false,refreshing=false,address=0;
const notify=msg=>$('notice').textContent=msg;
async function api(action,fields={}){
  const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...session,action,...fields}),signal:AbortSignal.timeout(8000)});
  const data=await res.json();
  if(data.error){
    if(data.closed&&session)home();
    throw Error(data.error);
  }
  return data;
}
function home(){
  session=null;view=null;invites=[];address=0;sessionStorage.removeItem('room');
  $('badge').textContent='Live classroom';
  $('root').innerHTML='<section class="hero"><small>QUIZLIVE &nbsp; / &nbsp; CLASSROOM</small><h1>Think fast.<br>Play together.</h1><p>Answer live questions and race up the leaderboard.</p></section><div class="columns">'+
  '<section><h2>Join a game</h2><form id="join"><label>Room code<input required name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="6 digits" value="'+esc(joinCode)+'"></label><label>Display name<input required name="name" maxlength="30" placeholder="Your nickname"></label><button class="primary">Join room →</button></form></section>'+
  (local?'<section><h2>Host a quiz</h2><p>Create your own questions or try five sample questions about computers.</p><div class="row"><button class="primary" id="new">Create quiz</button><button id="demo">Try sample</button>'+(localStorage.getItem('quizDraft')?'<button id="saved">Open saved quiz</button>':'')+'</div></section>':'')+'</div>';
  if(local){
    $('new').onclick=()=>edit({title:'',seconds:20,questions:[blank()]});
    $('demo').onclick=()=>edit(structuredClone(sample));
    if($('saved'))$('saved').onclick=()=>edit(JSON.parse(localStorage.getItem('quizDraft')));
  }
}
const blank=()=>({question:'',options:['','','',''],correct:0});
function edit(data){
  draft=data;notify('');
  $('root').innerHTML='<form id="create" class="editor"><section><div class="row"><h2>Quiz editor</h2><button type="button" class="push" id="cancel">Back</button></div>'+
    '<label>Quiz title<input required maxlength="100" id="title" value="'+esc(data.title)+'"></label><label>Seconds per question <select id="seconds">'+[10,15,20,30,45,60].map(n=>'<option>'+n+'</option>').join('')+'</select></label></section>'+
    '<div id="questions"></div><section><div class="row"><button type="button" id="add">＋ Question</button><button type="button" id="save">Save quiz locally</button><button class="primary push">Create room →</button></div>'+
    '<p><label><input type="checkbox" id="lan"> Allow phones on trusted Wi-Fi</label></p><small>Off by default. Wi-Fi play uses HTTP on port 4197. Use nicknames. Rooms expire after three hours.</small></section></form>';
  $('seconds').value=data.seconds;
  $('cancel').onclick=home;
  $('add').onclick=()=>{
    if(draft.questions.length>=50)return notify('Maximum 50 questions.');
    capture();draft.questions.push(blank());questions();$('questions').lastChild.scrollIntoView();
  };
  $('save').onclick=()=>{capture();localStorage.setItem('quizDraft',JSON.stringify(draft));$('save').textContent='Saved in this browser'};
  questions();
}
function questions(){
  $('questions').innerHTML=draft.questions.map((q,i)=>'<article><div class="row"><b>Question '+(i+1)+'</b>'+(draft.questions.length>1?'<button type="button" class="push" data-remove="'+i+'">Remove</button>':'')+'</div>'+
    '<input required maxlength="350" aria-label="Question '+(i+1)+'" placeholder="Enter a question" value="'+esc(q.question)+'"><div class="columns">'+
    q.options.map((v,k)=>'<label>Option '+'ABCD'[k]+'<input required maxlength="150" value="'+esc(v)+'"></label>').join('')+
    '</div><label>Correct answer <select>'+[0,1,2,3].map(n=>'<option value="'+n+'" '+(n===q.correct?'selected':'')+'>'+'ABCD'[n]+'</option>').join('')+'</select></label></article>').join('');
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{capture();draft.questions.splice(+b.dataset.remove,1);questions()});
}
function capture(){
  draft.title=$('title').value;draft.seconds=+$('seconds').value;
  draft.questions=[...document.querySelectorAll('article')].map(el=>{
    const [question,...options]=[...el.querySelectorAll('input')].map(input=>input.value);
    return {question,options,correct:+el.querySelector('select').value};
  });
}
document.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  busy=true;notify('');
  try{
    if(e.target.id==='create'){
      capture();session=await api('create',{...draft,lan:$('lan').checked});
    }else session=await api('join',Object.fromEntries(new FormData(e.target)));
    sessionStorage.setItem('room',JSON.stringify(session));
    history.replaceState(null,'','/');
    view=null;await sync();
  }catch(err){notify(err.message)}
  finally{busy=false;window.scrollTo(0,0)}
});
function qr(){
  const link=invites[address];
  if(!link)return;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=canvas.height=(link.matrix.length+8)*6;
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='black';
  link.matrix.forEach((row,y)=>row.forEach((bit,x)=>{if(bit)ctx.fillRect((x+4)*6,(y+4)*6,6,6)}));
  $('qr').replaceChildren(canvas,link.url);
}
function board(s){
  return '<section><h2>'+(s.phase==='lobby'?'Players':'Leaderboard')+' · '+s.board.length+'</h2><ol>'+s.board.map(p=>'<li><b>'+p.score+' pts</b>'+esc(p.name)+(p.name===s.name?' (you)':'')+'<br><small>'+p.right+' correct</small></li>').join('')+'</ol>'+
    (s.host&&s.phase==='finished'?'<button id="export">Download results CSV</button>':'')+'</section>';
}
function render(s){
  $('badge').textContent='Room '+s.code+' · '+(s.host?'Host':s.name);
  const lobby=s.phase==='lobby',finished=s.phase==='finished',review=s.phase==='review';
  let body='<h2>'+esc(s.title)+'</h2>';
  if(lobby){
    body+='<small>ROOM CODE</small><div class="code">'+s.code+'</div>';
    if(!s.host)body+='<p>You’re in. Waiting for the host to start.</p>';
    else{
      body+='<p>'+s.total+' questions · '+s.seconds+' seconds each</p><a href="/?join='+s.code+'" target="_blank" rel="noopener">Open a player tab ↗</a>';
      if(invites.length)body+='<p>Scan on the same Wi-Fi</p><select aria-label="Wi-Fi address" id="address">'+invites.map((a,i)=>'<option value="'+i+'">'+new URL(a.url).hostname+'</option>').join('')+'</select><div id="qr"></div>';
    }
  }else if(finished){
    body+='<h1>Quiz complete</h1><p>Top score · '+s.board[0].score+' points</p><h2>'+s.board.filter(p=>p.score===s.board[0].score).map(p=>esc(p.name)).join(', ')+'</h2>';
  }else{
    body+='<div class="row"><small>QUESTION '+(s.index+1)+' / '+s.total+'</small><span id="clock" class="push"></span></div><h2>'+esc(s.question)+'</h2><div class="answers">'+s.options.map((option,i)=>
      '<button data-choice="'+i+'" class="'+(s.choice===i?'selected ':'')+(review&&s.correct!==i?'dim':'')+'" '+(review||s.host||s.choice!==undefined?'disabled':'')+'>'+'ABCD'[i]+' · '+esc(option)+(review?(s.correct===i?' ✓':'')+' ('+s.votes[i]+' votes)':'')+'</button>').join('')+'</div>'+
      '<p>'+s.answered+' / '+s.board.length+' answered'+(review?' · Correct answer '+ 'ABCD'[s.correct]+(s.host?'':' · +'+(s.points||0)+' points'):s.choice!==undefined?' · Answer locked':'')+'</p>';
  }
  if(s.host&&!finished)body+='<button class="primary" id="advance">'+(lobby?'Start game':review?(s.index+1===s.total?'Finish quiz':'Next question'):'Reveal answer')+'</button>';
  $('root').innerHTML='<div class="columns"><section>'+body+'</section>'+board(s)+'</div><button id="leave">'+(s.host?'Close room':'Leave game')+'</button>';
  if($('address')){$('address').value=address;$('address').onchange=e=>{address=+e.target.value;qr()};qr()}
  if($('advance'))$('advance').onclick=()=>action('advance',{phase:s.phase,index:s.index});
  document.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>action('answer',{index:s.index,choice:+b.dataset.choice}));
  $('leave').onclick=()=>{
    if(s.host){if(confirm('Close this room for everyone?'))action('close')}
    else if(finished||confirm('Leave this game? Your score stays in the room.'))home();
  };
  if($('export'))$('export').onclick=()=>{
    const rows=s.board.map(p=>'"'+p.name.replace(/^[=+@-]/,c=>"'"+c).replaceAll('"','""')+'",'+p.score+','+p.right);
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['Name,Score,Correct\r\n'+rows.join('\r\n')],{type:'text/csv'}));
    a.download='quiz-'+s.code+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
}
function update(s){
  const key=JSON.stringify({...s,remaining:0});
  if(key!==view){view=key;render(s)}
  if($('clock'))$('clock').textContent=s.phase==='question'?Math.ceil(s.remaining/1000)+' s':'Results';
}
let revision=0;
async function sync(){
  if(!session||refreshing)return;
  refreshing=true;const current=session,version=revision;
  try{
    const s=await api('state');
    if(current!==session||version!==revision)return;
    if(s.host&&s.phase==='lobby'&&!view)invites=await api('invite');
    if(current===session&&version===revision)update(s);
  }catch(err){notify(err.message)}finally{refreshing=false}
}
async function action(type,fields){
  if(busy)return;
  revision++;busy=true;notify('');
  try{
    const s=await api(type,fields);
    if(s.closed)home();else update(s);
  }catch(err){notify(err.message)}
  finally{busy=false}
}
if(session)sync();else home();
setInterval(()=>{if(!busy)sync()},750);
