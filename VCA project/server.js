const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {'index.html':'text/html','style.css':'text/css','portfolio.js':'text/javascript','app.js':'text/javascript'};
const server = http.createServer((req,res)=>{
  const name = req.url==='/'?'index.html':req.url.slice(1).split('?')[0];
  if(!Object.hasOwn(types,name)) return res.writeHead(404).end();
  res.setHeader('Content-Type',types[name]+'; charset=utf-8');
  fs.createReadStream(path.join(__dirname,name)).pipe(res);
});
server.listen(4173,'127.0.0.1',()=>console.log('Ready http://127.0.0.1:4173'));
