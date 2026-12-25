const $=selector=>document.querySelector(selector);
const sample={
  name:'Aarav Mehta',role:'Full-stack developer',location:'Indore, India',
  bio:'I build tools that make student life easier. Currently exploring accessible interfaces and real-time web applications.',
  skills:'JavaScript, Python, React, SQL, Git',github:'',email:'',experience:'Bachelor of Computer Applications · 2024–2027',
  theme:'Studio',accent:'#6445dc',
  projects:[
    {name:'Campus Atlas',description:'An interactive campus map for finding classrooms and step-free routes.',tech:'JavaScript, Leaflet',visible:true},
    {name:'Study Circle',description:'A shared study planner that finds free time across student schedules.',tech:'Python, SQLite',visible:true}
  ]
};
const key='portfolioPilot.v1';
let data=structuredClone(sample),tab=0,timer;
try{data=JSON.parse(localStorage.getItem(key))||data;}catch{}
const frame=$('iframe'),editor=$('#editor'),statusLine=$('#status');
function sync(){
  try{localStorage.setItem(key,JSON.stringify(data));$('#saved').textContent='Saved locally';}
  catch{$('#saved').textContent='Storage unavailable';}
  clearTimeout(timer);
  timer=setTimeout(()=>frame.srcdoc=renderPortfolio(data),120);
}
function field(parent,obj,k,label,type='text'){
  const wrapper=document.createElement('label');
  wrapper.textContent=label;
  const input=document.createElement(type==='area'?'textarea':'input');
  if(type!=='area') input.type=type;
  const attr=type==='checkbox'?'checked':'value';
  input[attr]=obj[k]??'';
  input.oninput=()=>{obj[k]=input[attr];sync();
    if(k==='name'&&parent.tagName==='DETAILS') parent.querySelector('summary').textContent=input.value||'New project';
  };
  wrapper.append(input);parent.append(wrapper);
}
function draw(open=-1){
  document.querySelectorAll('nav button').forEach((b,i)=>{
    b.setAttribute('aria-pressed',i===tab);
    b.onclick=()=>{tab=i;draw();};
  });
  editor.replaceChildren();
  if(tab===0){
    for(const args of [['name','Full name'],['role','Headline'],['bio','About me','area'],['location','Location'],['skills','Skills (comma separated)'],['email','Public email','email'],['github','GitHub URL','url'],['experience','Experience & education','area']]) field(editor,data,...args);
  }else if(tab===1){
    editor.innerHTML='<button class="primary">+ Add project</button><p>Expand a project to edit or hide it. Use full https:// links.</p>';
    editor.querySelector('button').onclick=()=>{data.projects.unshift({name:'New project',tech:'',visible:true});draw(0);sync();};
    data.projects.forEach((p,i)=>{
      const box=document.createElement('details');box.open=i===open;
      box.innerHTML='<summary>'+esc(p.name||'New project')+'</summary>';
      for(const args of [['visible','Include in portfolio ','checkbox'],['name','Title'],['description','Description','area'],['tech','Technologies (comma separated)'],['source','Source URL','url'],['demo','Live demo URL','url']])field(box,p,...args);
      const row=document.createElement('div');row.className='row';
      for(const [title,step] of [['↑ Up',-1],['↓ Down',1],['Remove',0]]){
        const b=document.createElement('button');b.textContent=title;
        b.disabled=!data.projects[i+step];
        b.onclick=()=>{
          if(!step&&!confirm('Remove this project?'))return;
          data.projects.splice(i,1);
          if(step)data.projects.splice(i+step,0,p);
          draw(step?i+step:-1);sync();
        };row.append(b);
      }
      box.append(row);editor.append(box);
    });
  }else{
    editor.innerHTML='<label>Template<select id="theme"><option>Studio</option><option>Midnight</option><option>Editorial</option></select></label><label>Accent<select id="accent"><option value="#6445dc">Violet</option><option value="#087764">Jade</option><option value="#bb4324">Terracotta</option><option value="#2759bc">Ocean</option></select></label>';
    for(const k of ['theme','accent']){
      const select=$('#'+k);select.value=data[k];select.onchange=()=>{data[k]=select.value;sync();};
    }
  }
}
$('#github').onsubmit=async e=>{
  e.preventDefault();
  const button=$('#github button');button.disabled=true;
  statusLine.textContent='Loading public profile…';
  try{
    const imported=await importUser($('#github input').value.trim());
    if(!confirm('Replace your profile and projects with '+imported.name+' and '+imported.projects.length+' projects? Your design stays.')){
      statusLine.textContent='Import cancelled.';return;
    }
    Object.assign(data,imported);tab=0;draw();sync();
    statusLine.textContent='Imported '+data.projects.length+' projects. First six shown. Review details before exporting.';
  }catch(err){statusLine.textContent=err instanceof TypeError?'Cannot reach GitHub. Check your internet connection.':err.message;}
  finally{button.disabled=false;}
};
$('#reset').onclick=()=>{
  if(confirm('Replace this draft with the original sample?')){
    data=structuredClone(sample);tab=0;draw();sync();statusLine.textContent='Sample restored.';
  }
};
for(const mode of ['mobile','desktop']){
  $('#'+mode).onclick=()=>{
    frame.classList.toggle('phone',mode==='mobile');
    for(const m of ['mobile','desktop'])$('#'+m).setAttribute('aria-pressed',m===mode);
  };
}
$('#expand').onclick=()=>$('#expand').textContent=$('article').classList.toggle('full')?'Exit preview':'⛶ Expand';
$('#download').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([renderPortfolio(data)],{type:'text/html;charset=utf-8'}));
  a.download='index.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
draw();sync();
