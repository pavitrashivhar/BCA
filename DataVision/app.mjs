import {csv,numeric,aggregate,encode,workbook} from './data.mjs';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>Number.isFinite(n)?n.toLocaleString('en-IN',{maximumFractionDigits:3}):'—';
let columns=[],rows=[],visible=[],sheets=[],page=0,sort=-1,dir=1,reportData='';
function options(id,list){
  $(id).replaceChildren(...list.map(([label,value])=>new Option(label,value)));
}
function populate(data,name){
  if(data.length<2||data.length>50001)throw Error('Use a header row and 1–50,000 data rows.');
  const width=data.reduce((n,r)=>Math.max(n,r.length),0);
  if(width>200||width*data.length>1000000)throw Error('Maximum 200 columns and one million cells.');
  columns=Array.from({length:width},(_,i)=>data[0][i]?.trim()||'Column '+(i+1));
  rows=data.slice(1).map(r=>columns.map((_,i)=>(r[i]??'').trim()));
  $('source').textContent=name;
  reset();
}
function reset(){
  sort=-1;page=0;$('search').value='';$('chart').value='Bars';
  const items=columns.map((c,i)=>[c,i]);
  const numbers=items.filter(([,i])=>rows.some(r=>numeric(r[i])!==null));
  options('filter',[['All columns',-1],...items]);values();
  options('metric',numbers.length?numbers:[['Rows',0]]);
  options('group',items);
  $('group').value=items.find(([,i])=>!numbers.some(n=>n[1]===i))?.[1]??0;
  $('op').value=numbers.length?'Sum':'Count';$('op').disabled=!numbers.length;
  render();
}
function values(){
  const i=+$('filter').value;
  const list=i<0?[]:[...new Set(rows.map(r=>r[i]))].sort();
  options('value',[['All values',''],...list.map(s=>[s||'(blank)','v'+s])]);
  $('value').hidden=i<0;
}
const colors=['#3055d7','#08a58d','#f09b3c','#9159cc','#2287ba','#dc5d73','#558051','#ac7636','#6341a7','#23746f','#be4670','#666e87'];
function graph(data,type){
  if(!data.length)return '<p>No matching values.</p>';
  const title=([k,v])=>'<title>'+esc(k)+' · '+fmt(v)+'</title>';
  const label=k=>esc(k.length>15?k.slice(0,13)+'…':k);
  const sum=data.reduce((s,a)=>s+a[1],0);
  let shapes='';
  if(type==='Donut'){
    if(sum<=0||data.some(a=>a[1]<0))return '<p>Choose bars or line for negative or all-zero values.</p>';
    let offset=0;
    data.forEach((a,i)=>{
      const length=a[1]*100/sum;
      shapes+='<circle cx="230" cy="181" r="125" pathLength="100" transform="rotate(-90 230 181)" fill="none" stroke="'+colors[i]+'" stroke-width="50" stroke-dasharray="'+length+' '+(100-length)+'" stroke-dashoffset="'+(-offset)+'">'+title(a)+'</circle>';
      offset+=length;
      shapes+='<text x="470" y="'+(30+i*27)+'" style="fill:'+colors[i]+'">● '+label(a[0])+' · '+fmt(a[1])+' ('+length.toFixed(1)+'%)</text>';
    });
  }else{
    const vals=data.map(a=>a[1]),lo=Math.min(0,...vals),hi=Math.max(0,...vals);
    const y=v=>280-250*(v-lo)/(hi-lo||1),step=870/data.length;
    const x=i=>94+step*(i+.5);
    for(let j=0;j<5;j++){
      const v=lo+(hi-lo||1)*j/4;
      shapes+='<path stroke="#e2e8f1" d="M94 '+y(v)+'h870"/><text x="88" text-anchor="end" y="'+(y(v)+4)+'">'+fmt(v)+'</text>';
    }
    if(type==='Line')shapes+='<polyline points="'+vals.map((v,i)=>x(i)+','+y(v)).join(' ')+'" fill="none" stroke="#3055d7" stroke-width="4"/>';
    data.forEach((a,i)=>{
      const v=a[1],w=Math.min(92,step*.6);
      shapes+=type==='Bars'?'<rect x="'+(x(i)-w/2)+'" y="'+Math.min(y(0),y(v))+'" width="'+w+'" height="'+Math.abs(y(0)-y(v))+'" rx="5" fill="'+(v<0?'#dc5d73':'#3055d7')+'">'+title(a)+'</rect>':'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="6" fill="#3055d7">'+title(a)+'</circle>';
      shapes+='<text text-anchor="end" transform="translate('+ (x(i)+12)+' 305) rotate(-30)">'+label(a[0])+'</text>';
    });
  }
  return '<svg viewBox="0 0 980 370" role="img" aria-label="Grouped data chart">'+shapes+'</svg>';
}
function render(){
  page=0;
  const q=$('search').value.trim().toLowerCase(),filter=$('filter').value,value=$('value').value;
  visible=rows.filter(r=>(!value||'v'+r[filter]===value)&&(!q||r.some(v=>v.toLowerCase().includes(q))));
  const metric=$('metric').value,group=$('group').value,op=$('op').value;
  const a=aggregate(visible,group,metric,op);
  const stats=op==='Count'?[['Rows',visible.length],['Groups',a.series.length],['Columns',columns.length],['Source rows',rows.length]]:
    [['Rows',visible.length],['Total',a.count?a.total:NaN],['Average',a.total/a.count],['Maximum',a.max]];
  $('summary').innerHTML=stats.map(([k,n])=>'<article><small>'+k+'</small><strong>'+fmt(n)+'</strong></article>').join('');
  $('title').textContent=(op==='Count'?'Row count':op+' of '+columns[metric])+' by '+columns[group];
  $('plot').innerHTML=graph(a.series.slice(0,12),$('chart').value);
  $('caption').textContent='Showing '+Math.min(12,a.series.length)+' of '+a.series.length+' groups in source order. '+(visible.length-a.count)+' rows excluded from calculation.';
  reportData='<table><tr><th>'+esc(columns[group])+'</th><th>'+op+'</th></tr>'+a.series.map(([k,n])=>'<tr><td>'+esc(k)+'</td><td>'+fmt(n)+'</td></tr>').join('')+'</table>';
  order();
}
function order(){
  if(sort>=0)visible.sort((a,b)=>{
    const x=numeric(a[sort]),y=numeric(b[sort]);
    return dir*(x!==null&&y!==null?x-y:a[sort].localeCompare(b[sort],undefined,{numeric:true}));
  });
  table();
}
function table(){
  $('total').textContent=visible.length+' of '+rows.length+' rows';
  $('table').innerHTML='<table><thead><tr>'+columns.map((s,i)=>'<th>'+esc(s)+(i===sort?(dir===1?' ↑':' ↓'):' ↕')+'</th>').join('')+'</tr></thead><tbody>'+visible.slice(page*15,page*15+15).map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  document.querySelectorAll('th').forEach((th,i)=>th.onclick=()=>{dir=sort===i?-dir:1;sort=i;page=0;order()});
  $('page').textContent=(page+1)+' / '+Math.max(1,Math.ceil(visible.length/15));
  $('back').disabled=!page;$('next').disabled=(page+1)*15>=visible.length;
}
function save(name,text,type){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
$('download').onclick=()=>save('filtered.csv','\uFEFF'+encode([columns,...visible]),'text/csv');
$('report').onclick=()=>{
  const css=[...document.styleSheets].flatMap(s=>[...s.cssRules].map(r=>r.cssText)).join('\n');
  const html='<!doctype html><meta charset="utf-8"><title>DataVision report</title><style>'+css+'</style><main><h1>DataVision report</h1><p>'+esc($('source').textContent)+' · '+esc($('total').textContent)+'</p>'+$('summary').outerHTML+'<section>'+$('title').outerHTML+$('plot').outerHTML+$('caption').outerHTML+reportData+'</section></main>';
  save('DataVision-report.html',html,'text/html');
};
$('print').onclick=()=>window.print();
$('back').onclick=()=>{page--;table()};$('next').onclick=()=>{page++;table()};
$('filter').onchange=()=>{values();render()};
for(const id of ['value','op','group','metric','chart'])$(id).onchange=render;
$('search').oninput=render;$('reset').onclick=reset;
function sample(){
  $('notice').textContent='';$('sheet').hidden=true;sheets=[];
  populate([['Month','City','Category','Revenue','Units'],...Array.from({length:72},(_,i)=>[
    'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Math.floor(i/6)],['Indore','Pune','Delhi'][i%3],
    i%2?'Books':'Technology',String(1800+(i*7919)%12000),String(8+i%26)])],'Sample sales');
}
$('sample').onclick=sample;
let source='';
async function readSheet(){
  const sheet=sheets[$('sheet').selectedIndex];
  try{populate(await sheet.rows(),source+' / '+sheet.name);$('notice').textContent=''}
  catch(e){$('notice').textContent='Sheet unavailable. Previous data retained. '+e.message}
}
$('sheet').onchange=readSheet;
async function load(file){
  if(!file)return;
  $('notice').textContent='Loading…';
  try{
    if(file.size>15*1024**2)throw Error('File limit is 15 MB.');
    if(/\.xlsx$/i.test(file.name)){
      const book=await workbook(file);
      if(!book.length)throw Error('No worksheets found.');
      source=file.name;sheets=book;options('sheet',sheets.map((s,i)=>[s.name,i]));
      $('sheet').hidden=false;await readSheet();
    }else if(/\.(csv|tsv)$/i.test(file.name)){
      populate(csv(await file.text()),file.name);
      $('sheet').hidden=true;sheets=[];$('notice').textContent='';
    }else throw Error('Use CSV, TSV or XLSX.');
  }catch(e){$('notice').textContent=e.message}
}
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''};
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])};
sample();
