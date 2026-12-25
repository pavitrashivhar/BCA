const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const files={'/':'text/html','/index.html':'text/html','/app.js':'text/javascript','/style.css':'text/css'};
http.createServer((req,res)=>{
 if(!Object.hasOwn(files,req.url))return res.writeHead(404).end();
 res.setHeader('Content-Type',files[req.url]+'; charset=utf-8');
 res.end(fs.readFileSync(path.join(__dirname,req.url==='/'?'index.html':req.url.slice(1))));
}).listen(4182,'127.0.0.1',()=>console.log('Ready http://127.0.0.1:4182'));
