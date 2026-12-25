const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
test('isolated local transfer and permission checks',async t=>{
  const listen=http.Server.prototype.listen;
  const servers=[];
  // Keep the test session on loopback, even when Wi-Fi is active.
  t.mock.method(http.Server.prototype,'listen',function(port,host,ready){
    servers.push(this);
    return listen.call(this,port,'127.0.0.1',ready);
  });
  t.mock.method(require('node:os'),'networkInterfaces',()=>({test:[{family:'IPv4',internal:false,address:'127.0.0.1'}]}));
  require('./server');
  const host=path=>fetch('http://127.0.0.1:4191/api/'+path,{headers:{'X-Local':'1'}});
  try{
    const info=await (await host('start')).json();
    const url=new URL(info.links[0].url);
    const base=url.origin+'/api/';
    const headers={Authorization:'Bearer '+url.hash.slice(1)};
    assert.equal((await fetch(base+'list')).status,403);
    const body=Buffer.from([0,1,2,255,5]);
    assert.equal((await fetch(base+'send',{method:'POST',headers:{...headers,'X-Name':'demo.bin'},body})).status,200);
    const [file]=await (await host('list')).json();
    assert.equal(file.size,body.length);
    const bytes=await (await fetch(base+'get/'+file.id,{headers})).arrayBuffer();
    assert.deepEqual(Buffer.from(bytes),body);
    assert.equal((await fetch(base+'remove/'+file.id,{headers})).status,404);
    assert.equal((await host('remove/'+file.id)).status,200);
    assert.deepEqual(await (await host('list')).json(),[]);
  }finally{
    await host('stop');
    for(const server of servers)server.close();
  }
});
