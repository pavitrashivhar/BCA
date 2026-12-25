const http = require('node:http');
const serve = require('./static');
http.createServer(serve).listen(4193,'127.0.0.1',()=>{
  console.log('Ready http://127.0.0.1:4193');
});
