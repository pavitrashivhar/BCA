const test=require('node:test');
const assert=require('node:assert/strict');
const Game=require('./game');
const {spawn}=require('node:child_process');
const question={question:'Capital of India?',options:['Mumbai','New Delhi','Indore','Pune'],correct:1};
const quiz={title:'Test quiz',seconds:10,questions:[question,question]};
test('deadline enforced by server',()=>{
  const game=new Game(quiz),p=game.join('Test');
  game.advance('lobby',-1,100);
  assert.throws(()=>game.answer(p,0,1,10100));
  assert.equal(game.view(p,10100).phase,'review');
});
test('two players, two rounds, reveal, scoring and room closure',async t=>{
  const server=spawn(process.execPath,[require.resolve('./server')]);
  t.after(()=>server.kill());
  await new Promise((resolve,reject)=>{
    server.stdout.once('data',resolve);
    server.once('exit',()=>reject(Error('Close the app before running this test.')));
  });
  async function post(action,data){
    const response=await fetch('http://127.0.0.1:4196/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data})});
    return response.json();
  }
  const host=await post('create',quiz);
  const a=await post('join',{code:host.code,name:'A'});
  const b=await post('join',{code:host.code,name:'B'});
  assert.ok((await post('join',{code:host.code,name:'A'})).error);
  const start=await post('advance',{...host,phase:'lobby',index:-1});
  assert.equal(start.phase,'question');
  const pending=await post('answer',{...a,index:0,choice:1});
  assert.equal(pending.correct,undefined);
  assert.equal(pending.board[0].score,0);
  assert.ok((await post('answer',{...a,index:0,choice:2})).error);
  const review=await post('answer',{...b,index:0,choice:0});
  assert.equal(review.phase,'review');
  assert.equal(review.correct,1);
  assert.equal(review.board[0].name,'A');
  await post('advance',{...host,phase:'review',index:0});
  await post('answer',{...a,index:1,choice:1});
  await post('answer',{...b,index:1,choice:1});
  const finish=await post('advance',{...host,phase:'review',index:1});
  assert.equal(finish.phase,'finished');
  assert.deepEqual(finish.board.map(p=>p.right),[2,1]);
  await post('close',host);
  assert.equal((await post('state',a)).closed,true);
});
