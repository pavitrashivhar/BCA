const fs = require('node:fs');
const path = require('node:path');
const assets = ['index.html','style.css','app.js','skills.mjs','vendor/pdf.min.mjs',
  'vendor/pdf.worker.min.mjs','vendor/jszip.min.js','vendor/pdf-lib.min.js'];
for (const dir of ['vendor/standard_fonts','vendor/wasm']) {
  for (const name of fs.readdirSync(path.join(__dirname,dir))) assets.push(dir+'/'+name);
}
module.exports = function serve(req,res) {
  const file = req.url === '/' ? 'index.html' : req.url.slice(1);
  const location = path.join(__dirname,file);
  if (!assets.includes(file) || !fs.existsSync(location)) return res.writeHead(404).end();
  const type = file.endsWith('.wasm')?'application/wasm':file.startsWith('vendor/standard_fonts/')?'application/octet-stream':file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'text/javascript';
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
  fs.createReadStream(location).pipe(res);
};

