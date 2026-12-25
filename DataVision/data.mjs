// Parse quoted fields, doubled quotes and line breaks inside cells.
export function csv(text){
  text=text.replace(/^\uFEFF/,'');
  const line=text.split(/\r?\n/,1)[0].replace(/"[^"]*"/g,'');
  const sep=[',',';','\t'].sort((a,b)=>line.split(b).length-line.split(a).length)[0];
  const rows=[];
  let row=[],value='',quoted=false;
  for(let i=0;i<=text.length;i++){
    const c=text[i];
    if(c==='"'){
      if(quoted&&text[i+1]==='"'){value+='"';i++}
      else quoted=!quoted;
    }else if(!quoted&&(c===sep||c==='\r'||c==='\n'||c===undefined)){
      row.push(value);value='';
      if(c!==sep){
        if(row.some(v=>v.trim()))rows.push(row);
        row=[];
        if(c==='\r'&&text[i+1]==='\n')i++;
      }
    }else value+=c;
  }
  if(quoted)throw Error('Unclosed quotation mark in CSV.');
  return rows;
}

export function numeric(s){
  const value=String(s??'').trim().replace(/^[₹$€£]\s*/,'');
  if(!/^[+-]?(?:\d[\d,]*\.?\d*|\.\d+)(?:e[+-]?\d+)?%?$/i.test(value))return null;
  const n=Number(value.replace(/[,％%]/g,''));
  return Number.isFinite(n)?n:null;
}

export function aggregate(rows,group,metric,op){
  const groups=new Map();
  let count=0,total=0,min=Infinity,max=-Infinity;
  for(const row of rows){
    const n=op==='Count'?1:numeric(row[metric]);
    if(n===null)continue;
    const key=row[group]||'(blank)';
    const g=groups.get(key)||{sum:0,count:0};
    g.sum+=n;g.count++;groups.set(key,g);
    count++;total+=n;min=Math.min(min,n);max=Math.max(max,n);
  }
  return {count,total,min,max,series:[...groups].map(([key,g])=>[key,op==='Average'?g.sum/g.count:g.sum])};
}

export function encode(rows){
  return rows.map(row=>row.map(v=>{
    let s=String(v);
    if(/^[\s]*[=+@-]/.test(s)&&numeric(s)===null)s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
}

// OOXML workbooks use a relationship table and a shared string dictionary.
export async function workbook(file){
  const zip=await JSZip.loadAsync(file);
  async function read(path){
    const item=zip.file(path);
    if(!item)throw Error('Missing workbook component. Try exporting as CSV.');
    if(item._data.uncompressedSize>32000000)throw Error('Worksheet too large.');
    const doc=new DOMParser().parseFromString(await item.async('string'),'application/xml');
    if(doc.querySelector('parsererror'))throw Error('Malformed worksheet.');
    return doc;
  }
  const tags=(el,key)=>[...el.getElementsByTagNameNS('*',key)];
  const attr=(el,key)=>el.getAttribute(key)||'';
  const book=await read('xl/workbook.xml');
  const rels=tags(await read('xl/_rels/workbook.xml.rels'),'Relationship');
  const strings=zip.file('xl/sharedStrings.xml')?tags(await read('xl/sharedStrings.xml'),'si').map(x=>x.textContent):[];
  const dateStyles=new Set();
  if(zip.file('xl/styles.xml')){
    const style=await read('xl/styles.xml');
    const formats=new Set(tags(style,'numFmt').filter(e=>/[dy]/i.test(attr(e,'formatCode').replace(/"[^"]*"/g,''))).map(e=>+attr(e,'numFmtId')));
    const xf=tags(style,'cellXfs')[0];
    if(xf)tags(xf,'xf').forEach((x,i)=>{
      const id=+attr(x,'numFmtId');
      if((id>=14&&id<=17)||id===22||formats.has(id))dateStyles.add(i);
    });
  }
  const epoch=['1','true'].includes(tags(book,'workbookPr')[0]?.getAttribute('date1904'))?24107:25569;
  return tags(book,'sheet').map(sheet=>{
    const id=[...sheet.attributes].find(a=>a.localName==='id')?.value;
    const rel=rels.find(r=>attr(r,'Id')===id);
    return {name:attr(sheet,'name'),async rows(){
      const path=new URL(attr(rel,'Target'),'https://local.invalid/xl/').pathname.slice(1);
      const doc=await read(path);
      return tags(doc,'row').map(r=>{
        const row=[];
        for(const cell of tags(r,'c')){
          const letters=attr(cell,'r').replace(/\d/g,'');
          let column=0;
          for(const ch of letters)column=column*26+ch.charCodeAt(0)-64;
          if(column>200)throw Error('Maximum 200 columns.');
          const type=attr(cell,'t');
          let v=tags(cell,'v')[0]?.textContent??'';
          if(type==='inlineStr')v=tags(cell,'is')[0]?.textContent||'';
          else if(type==='s')v=strings[+v]??'';
          else if(type==='b')v=v==='1'?'TRUE':'FALSE';
          else if(v&&dateStyles.has(+attr(cell,'s'))&&Number.isFinite(+v))v=new Date((+v-epoch)*86400000).toISOString().slice(0,10);
          row[column?column-1:row.length]=v;
        }
        return row;
      }).filter(r=>r.some(v=>v.trim()));
    }};
  });
}
