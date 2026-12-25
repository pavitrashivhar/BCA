function esc(value){
  return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function link(url,title){
  try {
    const u=new URL(url);
    if(['https:','http:'].includes(u.protocol)) return `<a href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`;
  } catch {}
  return '';
}
async function importUser(username,request=fetch){
  const base='https://api.github.com/users/'+encodeURIComponent(username);
  async function get(url){
    const response=await request(url,{signal:AbortSignal.timeout(15000)});
    if(!response.ok) throw Error(response.status===404?'Profile not found.': [403,429].includes(response.status)?'GitHub limit reached. Try again later.':'GitHub unavailable.');
    return response.json();
  }
  const [user,repos]=await Promise.all([get(base),get(base+'/repos?sort=updated&per_page=100')]);
  const projects=repos.filter(r=>!r.fork&&!r.archived).map((r,i)=>({
    name:r.name,description:r.description||'',tech:r.language||'',source:r.html_url,demo:r.homepage||'',visible:i<6
  }));
  return {name:user.name||user.login,github:user.html_url,bio:user.bio||'',location:user.location||'',
    role:'Software Developer',skills:[...new Set(projects.map(p=>p.tech).filter(Boolean))].join(', '),email:'',experience:'',projects};
}
function renderPortfolio(data){
  const dark=data.theme==='Midnight',paper=data.theme==='Editorial';
  const accent=['#6445dc','#087764','#bb4324','#2759bc'].includes(data.accent)?data.accent:'#6445dc';
  const d=Object.fromEntries(Object.entries(data).filter(([k])=>k!=='projects').map(([k,v])=>[k,esc(v)]));
  const tags=s=>s.split(',').map(t=>t.trim()).filter(Boolean).map(t=>`<span>${esc(t)}</span>`).join('');
  const projects=data.projects.filter(p=>p.visible);
  const mail=/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(data.email)?`<a href="mailto:${d.email}">Email me ↗</a>`:'';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${d.name} | ${d.role}</title>
<style>
*{box-sizing:border-box}body{--accent:${accent};--ink:${dark?'#f6f4ff':'#1c1d2d'};--line:color-mix(in srgb,var(--ink) 16%,transparent);--link:${dark?'#c7c6ff':accent};background:${dark?'#161622':paper?'#fffaf0':'#fff'};color:var(--ink);font:16px/1.6 system-ui;margin:0 auto;max-width:1180px;padding:0 6%;overflow-wrap:anywhere}
header,footer,nav,section{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
header,footer{padding:22px 0;border-bottom:1px solid var(--line);justify-content:space-between}
header b:before{content:'✳';font-size:22px;color:var(--link);margin-right:9px}
a{color:var(--link);text-decoration:none;font-size:14px;font-weight:650}a:hover{text-decoration:underline}
section{padding:55px 0 38px}section div{flex:1;min-width:0}
h1,h2,h3{font-family:${paper?'Georgia,serif':'inherit'};line-height:1.06;letter-spacing:-.05em}
h1{font-size:clamp(40px,7vw,86px);margin:15px 0}
h2{font-size:30px;margin:38px 0 20px}h3{font-size:23px;margin:10px 0}
small{color:var(--link);font:bold 12px monospace;letter-spacing:1.6px;text-transform:uppercase}
p{opacity:.8;white-space:pre-line;max-width:65ch}
svg{width:31%;color:var(--accent)}
span{display:inline-block;border:1px solid var(--line);padding:4px 12px;margin:3px 5px 3px 0;border-radius:30px;font-size:13px}
main{display:grid;grid-template-columns:${paper?'1fr':'repeat(2,minmax(0,1fr))'};gap:16px}
article{border:1px solid var(--line);padding:23px;border-radius:${paper?'0':'18px'};background:color-mix(in srgb,var(--accent) 5%,transparent)}
article nav{margin-top:15px}footer{border-top:1px solid var(--line);margin-top:50px}
@media(max-width:580px){svg{display:none}main{grid-template-columns:1fr}section{padding:32px 0 20px}}
</style></head><body>
<header><b>${d.name}</b><nav>${link(data.github,'GitHub')}${mail}</nav></header>
<section><div><small>${d.role}</small><h1>${d.name}</h1><p>${d.bio}</p>${d.location?'⌖ '+d.location:''}</div>
<svg viewBox="0 0 260 260" aria-hidden="true"><circle cx="130" cy="130" r="125" fill="currentColor" opacity=".12"/>
<g transform="rotate(-32 130 130)" stroke="currentColor" fill="none" stroke-width="2">
${Array.from({length:13},(_,i)=>`<ellipse cx="130" cy="${70+i*10}" rx="${Math.sqrt(9000-(i-6)**2*180)}" ry="33"/>`).join('')}</g>
<path fill="currentColor" d="M203 6 Q205 44 241 46 Q205 48 203 86 Q201 48 165 46 Q201 44 203 6"/></svg></section>
${tags(data.skills)}
${projects.length?'<h2>Selected projects</h2>':''}<main>
${projects.map((p,i)=>`<article><small>/ ${String(i+1).padStart(2,'0')}</small><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p>${tags(p.tech)}<nav>${link(p.source,'Source')}${link(p.demo,'Live demo')}</nav></article>`).join('')}
</main>${d.experience?'<h2>Experience & education</h2><p>'+d.experience+'</p>':''}
<footer>© ${new Date().getFullYear()} ${d.name}<nav>${mail}${link(data.github,'GitHub')}</nav></footer></body></html>`;
}
if(typeof module!=='undefined') module.exports={renderPortfolio,importUser};
