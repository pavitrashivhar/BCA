function repo(name,description,files){
 return {name,description,star:false,issues:[],branches:[{name:'main',history:[{msg:'Initial commit',files,date:new Date().toLocaleString()}]}],branch:0}
}
const initial={repos:[repo('hello-world','My first repository',{'README.md':'# Hello world\n\nOpen a file to edit it. Create a branch to try a change.','hello.js':'console.log("Hello world!");'})]};
const current=()=>state.repos[active],branch=()=>current().branches[current().branch],latest=()=>branch().history[0];
let editing='';
function render(){
 const head='<header>'+button('◉ GitHub','home','','brand')+search('Find a repository')+button('＋ New repository','new','','green')+'</header><main>';
 if(!page)return head+'<h1>Your repositories</h1><p class="muted">Local workspace · '+state.repos.length+' repositories</p><div class="grid">'+(state.repos.map((r,i)=>(r.name+' '+r.description).toLowerCase().includes(query.toLowerCase())?'<section class="card"><div class="row">'+button(esc(r.name),'open',i,'link')+button(r.star?'★ Starred':'☆ Star','star',i,'push')+'</div><p>'+esc(r.description)+'</p><small>'+r.branches.length+' branches · '+r.issues.filter(x=>!x.closed).length+' open issues</small></section>':'').join('')||'No matches')+'</div></main>';
 const r=current(),b=branch(),h=latest();
 const top=head+'<div class="row"><h2>local / <span>'+esc(r.name)+'</span></h2>'+button(r.star?'★ Starred':'☆ Star','star',active,'push')+'</div><nav>'+['Code','Issues','Commits'].map(t=>button(t,'tab',t,page===t?'selected':'')).join('')+'</nav>';
 if(page==='Issues')return top+'<div class="row"><h3>Issues</h3>'+button('New issue','issue','','green push')+'</div>'+(r.issues.map((issue,i)=>'<section class="card"><small>#'+(i+1)+' · '+(issue.closed?'Closed':'Open')+'</small><h3>'+esc(issue.title)+'</h3><pre>'+esc(issue.body)+'</pre>'+button(issue.closed?'Reopen':'Close issue','toggle',i)+'</section>').join('')||'No issues yet.')+'</main>';
 const bar='<div class="row"><select id="branch" aria-label="Current branch">'+r.branches.map((x,i)=>'<option value="'+i+'" '+(i===r.branch?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>'+button('＋ Branch','branch')+(r.branch?button('Merge into main','merge'):'')+button('Add file','add','','green push')+'</div>';
 if(page==='Commits')return top+bar+b.history.map((c,i)=>'<section class="card"><small>'+esc(c.date)+'</small><h3>'+esc(c.msg)+'</h3>'+button('View snapshot','snapshot',i)+(i?button('Restore','restore',i):'')+'</section>').join('')+'</main>';
 return top+bar+'<div class="panel"><div class="row shade"><b>'+esc(h.msg)+'</b>'+button(b.history.length+' commits','tab','Commits','push')+'</div>'+Object.keys(h.files).sort().map(f=>'<div class="row file">'+button('▤　'+esc(f),'edit',f,'link')+button('Download','download',f,'push')+button('Delete','delete',f)+'</div>').join('')+'</div>'+(Object.hasOwn(h.files,'README.md')?'<section class="card"><b>README.md</b><hr><pre>'+esc(h.files['README.md'])+'</pre></section>':'')+'</main>'
}
function afterDraw(){if($('#branch'))$('#branch').onchange=e=>{current().branch=+e.target.value;refresh()}}
function commit(msg,files){branch().history.unshift({msg,files,date:new Date().toLocaleString()})}
function act(a,id){
 const r=current(),files=latest().files;
 if(a==='home'){page='';query=''}
 if(a==='open'){active=+id;page='Code';query=''}
 if(a==='tab')page=id;
 if(a==='star')state.repos[id].star=!state.repos[id].star;
 if(a==='new')return modal('Create repository','<form id="repo">'+field('name','Repository name')+'<label>Description<input name="description" maxlength="240"></label><button class="green">Create repository</button></form>');
 if(a==='branch')return modal('Branch from '+branch().name,'<form id="createBranch">'+field('name','Branch name')+'<button class="green">Create branch</button></form>');
 if(a==='add'||a==='edit'){
 editing=id;
 return modal(id?'Edit file':'Add file','<form id="file">'+field('name','File path',id)+'<label>Contents<textarea spellcheck="false" name="body" maxlength="60000">'+esc(id?files[id]:'')+'</textarea></label>'+field('msg','Commit message',id?'Update '+id:'')+'<button class="green">Commit changes</button></form>')
 }
 if(a==='snapshot')return modal(branch().history[id].msg,Object.entries(branch().history[id].files).map(([name,text])=>'<details><summary>'+esc(name)+'</summary><pre>'+esc(text)+'</pre></details>').join('')||'Empty snapshot');
 if(a==='restore'&&confirm('Restore this snapshot as a new commit?'))commit('Restore '+branch().history[id].msg,clone(branch().history[id].files));
 if(a==='delete'&&confirm('Commit deletion of '+id+'?')){const copy=clone(files);delete copy[id];commit('Delete '+id,copy)}
 if(a==='download'){
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([files[id]],{type:'text/plain'}));link.download=id.split('/').pop();link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);return;
 }
 if(a==='issue')return modal('New issue','<form id="issue">'+field('title','Title')+'<label>Description<textarea name="body" maxlength="4000"></textarea></label><button class="green">Create issue</button></form>');
 if(a==='toggle')r.issues[id].closed=!r.issues[id].closed;
 if(a==='merge'){
 const main=r.branches[0];
 if(!branch().history.some(c=>JSON.stringify(c)===JSON.stringify(main.history[0])))return alert('Main has diverged. Only fast-forward merges are supported.');
 main.history=clone(branch().history);r.branch=0;
 }
 refresh()
}
function submit(id,d){
 const name=d.name?.trim(),r=current();
 if(id==='repo'||id==='createBranch'){
 if(!/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(name))throw Error('Use letters, digits, dots, hyphens or underscores.');
 if((id==='repo'?state.repos:r.branches).some(x=>x.name===name))throw Error('Name already used.');
 if(id==='repo'){active=state.repos.push(repo(name,d.description,{'README.md':'# '+name+'\n\n'+d.description}))-1;page='Code';query=''}
 else r.branch=r.branches.push({name,history:clone(branch().history)})-1;
 }
 if(id==='issue')r.issues.push({...d,closed:false});
 if(id==='file'){
 const files=clone(latest().files);
 if(name.split('/').some(x=>['','.','..','__proto__'].includes(x))||/[\\:*?"<>|]/.test(name))throw Error('Invalid file path');
 if(name!==editing&&Object.hasOwn(files,name))throw Error('This file exists already.');
 if(editing)delete files[editing];files[name]=d.body;commit(d.msg,files);page='Code';
 }
 refresh()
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
