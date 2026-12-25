import {compare} from './skills.mjs';
const $=id=>document.getElementById(id);
let report='', generation=0;
function invalidate(){
  $('results').hidden=true;
  $('notice').textContent='';
}
for(const id of ['resume','job','extra'])$(id).oninput=()=>{
  if(id==='resume')generation++;
  invalidate();
};

async function extract(file){
  if(file.size>10*1024**2)throw Error('Choose a file below 10 MB.');
  const ext=file.name.split('.').pop().toLowerCase();
  if(ext==='txt')return file.text();
  if(ext==='docx'){
    const zip=await JSZip.loadAsync(file);
    const xml=await zip.file('word/document.xml').async('string');
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    return [...doc.getElementsByTagNameNS('*','p')].map(p=>p.textContent).join('\n');
  }
  if(ext!=='pdf')throw Error('Choose a PDF, DOCX or TXT file.');
  const pdf=await import('./vendor/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc='./vendor/pdf.worker.min.mjs';
  const doc=await pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,standardFontDataUrl:'/vendor/standard_fonts/',wasmUrl:'/vendor/wasm/'}).promise;
  try{
    const pages=[];
    for(let i=1;i<=doc.numPages;i++){
      const page=await doc.getPage(i);
      const content=await page.getTextContent();
      pages.push(content.items.map(t=>t.str).join(' '));
    }
    return pages.join('\n');
  }finally{await doc.destroy()}
}
$('file').onchange=async e=>{
  const file=e.target.files[0];
  if(!file)return;
  const version=++generation;
  invalidate();$('notice').textContent='Reading document…';
  try{
    const text=await extract(file);
    if(!text.trim())throw Error('No readable text. For scanned pages, paste the text manually.');
    if(version===generation){$('resume').value=text;invalidate()}
  }catch(err){
    if(version===generation)$('notice').textContent='Import failed. '+err.message+' You can paste your text instead.';
  }finally{$('file').value=''}
};
function analyse(){
  invalidate();
  const resume=$('resume').value.trim(),job=$('job').value.trim();
  if(!resume||(!job&&!$('extra').value.trim())){
    $('notice').textContent='Enter your résumé and job requirements.';return;
  }
  const result=compare(resume,job,$('extra').value);
  if(!result.total){$('notice').textContent='No recognised requirements. Add skills manually.';return}
  $('score').textContent=result.score+'% coverage · '+result.found.length+' of '+result.total+' skills';
  $('meter').value=result.score;
  for(const key of ['found','missing','other']){
    $(key).replaceChildren(...result[key].map(skill=>{
      const tag=document.createElement('span');tag.textContent=skill;return tag;
    }));
    if(!result[key].length)$(key).textContent='None';
  }
  const tips=[];
  if(result.missing.length)tips.push('Check the role’s priorities for '+result.missing.slice(0,3).join(', ')+'. Add concrete examples only if you have used those skills.');
  if(result.found.length)tips.push('Describe a project using '+result.found[0]+' and the problem it solved.');
  if(!/\d+\s*(%|users|requests|seconds|files)/i.test(resume))tips.push('Include a measured result where possible, such as processing time or number of users.');
  $('tips').textContent=tips.join(' ');
  report=['ResumeMatch — keyword comparison',$('score').textContent,...['found','missing','other'].map(k=>k+': '+(result[k].join(', ')||'None')),...tips].join('\n\n');
  $('results').hidden=false;
  $('results').scrollIntoView({behavior:'smooth'});
}
$('match').onclick=analyse;
$('sample').onclick=()=>{
  generation++;
  $('resume').value='BCA student. Built a campus dashboard with HTML, CSS, JavaScript, Node.js and SQLite. Used Git for version control.';
  $('job').value='Web intern with HTML, CSS, JS, React, Git, NodeJS and SQL.';
  $('extra').value='';analyse();
};
$('reset').onclick=()=>{generation++;for(const id of ['resume','job','extra','file'])$(id).value='';report='';invalidate()};
$('print').onclick=()=>window.print();
$('export').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}));
  link.download='ResumeMatch.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
};

