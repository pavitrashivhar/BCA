const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
function serve(req,res){
  const file=req.url.split('?')[0].slice(1)||'index.html';
  if(!['index.html','app.mjs','base.css','style.css','data.mjs','vendor/jszip.min.js'].includes(file) ||
     !fs.existsSync(path.join(__dirname,file)))return res.writeHead(404).end();
  const type=file.endsWith('html')?'text/html':file.endsWith('css')?'text/css':'text/javascript';
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  fs.createReadStream(path.join(__dirname,file)).pipe(res);
}
const Game=require('./game');
const os=require('node:os');
const QR=require('./vendor/QRCode');
const level=require('./vendor/QRCode/QRErrorCorrectLevel');
const rooms=new Map();
let network;
function addresses(code){
  return Object.values(os.networkInterfaces()).flat().filter(n=>n.family==='IPv4'&&!n.internal).map(n=>{
    const url='http://'+n.address+':4197/?join='+code;
    const qr=new QR(0,level.M);qr.addData(url);qr.make();
    return {url,matrix:qr.modules};
  });
}
function enableNetwork(){
  if(network?.listening)return Promise.resolve();
  if(network)throw Error('Network is starting. Try again.');
  return new Promise((resolve,reject)=>{
    network=http.createServer((req,res)=>route(req,res,false));
    network.once('error',()=>{network=null;reject(Error('Sharing port 4197 is unavailable.'))});
    network.listen(4197,'0.0.0.0',resolve);
  });
}
function closeRoom(code){
  rooms.delete(code);
  if(network&&![...rooms.values()].some(r=>r.lan)){
    network.close();network.closeIdleConnections();network=null;
  }
}
setInterval(()=>{
  for(const [code,room] of rooms)if(Date.now()-room.created>3*3600000)closeRoom(code);
},60000).unref();

async function route(req,res,local){
  const send=(data,status=200)=>{
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify(data));
  };
  if(local&&req.headers.host!=='127.0.0.1:4196')return send({error:'Use http://127.0.0.1:4196'},403);
  if(req.url!=='/api')return serve(req,res);
  if(req.method!=='POST'||req.headers['content-type']!=='application/json')return send({error:'Invalid request'},400);
  try{
    const chunks=[];let size=0;
    for await(const chunk of req){
      size+=chunk.length;
      if(size>250000)throw Error('Request too large.');
      chunks.push(chunk);
    }
    const d=JSON.parse(Buffer.concat(chunks).toString());
    if(d.action==='create'&&local){
      const room=new Game(d);
      if(rooms.has(room.code))throw Error('Please create the room again.');
      room.lan=!!d.lan;
      if(room.lan){
        room.invites=addresses(room.code);
        if(!room.invites.length)throw Error('Connect to Wi-Fi or turn off network play.');
        await enableNetwork();
      }
      room.created=Date.now();
      rooms.set(room.code,room);
      return send({code:room.code,token:room.host});
    }
    const room=rooms.get(d.code);
    if(!room||(!local&&!room.lan))return send({error:'Room unavailable. Check the code or ask the host.',closed:true},404);
    if(d.action==='join')return send({code:room.code,token:room.join(d.name)});
    const host=local&&room.host===d.token;
    if(!host&&!room.players.has(d.token))throw Error('Unknown player.');
    if(d.action==='close'&&host){closeRoom(d.code);return send({closed:true})}
    if(d.action==='advance'&&host)room.advance(d.phase,d.index);
    if(d.action==='answer')room.answer(d.token,d.index,d.choice);
    const view=room.view(d.token);
    if(host&&d.action==='invite')return send(room.invites||[]);
    send(view);
  }catch(e){send({error:e.message},400)}
}
http.createServer((req,res)=>route(req,res,true)).listen(4196,'127.0.0.1',()=>console.log('Ready http://127.0.0.1:4196'));
