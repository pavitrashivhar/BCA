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
http.createServer(serve).listen(4195,'127.0.0.1',()=>console.log('Ready http://127.0.0.1:4195'));
