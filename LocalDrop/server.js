const http = require('node:http');
const os = require('node:os');
const crypto = require('node:crypto');
const serve = require('./static');
const QR = require('./vendor/QRCode');
const level = require('./vendor/QRCode/QRErrorCorrectLevel');
const MB = 1024 * 1024;
let room;

function invite(url) {
  const code = new QR(0,level.M);
  code.addData(url);
  code.make();
  return {url, modules:code.modules};
}

function stop() {
  if (!room) return;
  const old = room;
  room = null;
  old.files.clear();
  clearTimeout(old.timer);
  old.server.close();
  old.server.closeAllConnections();
}

function handle(req,res,host) {
  res.setHeader('Cache-Control','no-store');
  const reply = (value,status=200) => {
    res.writeHead(status,{'Content-Type':'application/json'});
    res.end(JSON.stringify(value));
  };
  if (host && req.headers.host !== '127.0.0.1:4191') return reply('Use the launch URL',403);
  if (!req.url.startsWith('/api/')) return serve(req,res);
  const action=req.url.slice(5);
  const current=room;
  if (host && req.headers['x-local']!=='1') return reply('Invalid request',403);
  if (!host && (!current || req.headers.authorization!=='Bearer '+current.token))
    return reply('Session closed or invalid link',403);
  if (host && action==='info') return reply(current?.info || null);
  if (host && action==='stop') { stop(); return reply(true); }
  if (host && action==='start') {
    if (current) return reply(current.info);
    const addresses=Object.values(os.networkInterfaces()).flat()
      .filter(x=>x.family==='IPv4'&&!x.internal).map(x=>x.address);
    if (!addresses.length) return reply('Connect to a Wi-Fi network first.',400);
    const token=crypto.randomBytes(20).toString('hex');
    const server=http.createServer((r,s)=>handle(r,s,false));
    const info={until:Date.now()+1800000, links:addresses.map(ip=>invite('http://'+ip+':4194/#'+token))};
    room={token,server,info,files:new Map(),pending:0,timer:setTimeout(stop,1800000)};
    server.once('error',()=>{stop();reply('Cannot open sharing port 4194',503)});
    server.listen(4194,'0.0.0.0',()=>reply(info));
    return;
  }
  if (!current) return reply('Sharing is off',403);
  const files=current.files;
  if (action==='list') return reply([...files.values()].map(({id,name,size})=>({id,name,size})));
  if (action==='send' && req.method==='POST') {
    const size=Number(req.headers['content-length']);
    let name;
    try { name=decodeURIComponent(req.headers['x-name']||''); } catch {}
    if (!name || name.length>255 || !Number.isSafeInteger(size) || size<0 || size>200*MB)
      return reply('Invalid name or file exceeds 200 MB',400);
    const used=[...files.values()].reduce((n,f)=>n+f.size,current.pending);
    if (used+size>500*MB || files.size>=500) return reply('Room full. Remove some files.',413);
    current.pending+=size;
    const chunks=[];
    req.on('data',chunk=>chunks.push(chunk));
    req.on('close',()=>{current.pending-=size});
    req.on('error',()=>res.destroy());
    req.on('end',()=>{
      if (current!==room) return reply('Room closed',403);
      const id=crypto.randomUUID();
      files.set(id,{name,id,size,chunks});
      reply(true);
    });
    return;
  }
  const [op,id]=action.split('/');
  const file=files.get(id);
  if (file && op==='get') {
    res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':'attachment','Content-Length':file.size});
    require('node:stream').Readable.from(file.chunks).pipe(res);
    return;
  }
  if (file && host && op==='remove') return reply(files.delete(id));
  reply('File unavailable',404);
}
http.createServer((req,res)=>handle(req,res,true)).listen(4191,'127.0.0.1',()=>{
  console.log('Ready http://127.0.0.1:4191');
});
