const crypto=require('node:crypto');
function check(ok,message){
  if(!ok)throw Error(message);
}
function text(value,max){
  check(typeof value==='string'&&value.trim()&&value.length<=max,'Check the length of each field.');
  return value.trim();
}
class Game{
  constructor(input){
    this.title=text(input.title,100);
    this.seconds=Number(input.seconds);
    check([10,15,20,30,45,60].includes(this.seconds),'Choose a valid duration.');
    check(Array.isArray(input.questions)&&input.questions.length>0&&input.questions.length<=50,'Use 1 to 50 questions.');
    this.questions=input.questions.map(q=>{
      check(Array.isArray(q.options)&&q.options.length===4&&[0,1,2,3].includes(q.correct),'Set four answers and a correct option.');
      const options=q.options.map(s=>text(s,150));
      check(new Set(options.map(s=>s.toLowerCase())).size===4,'Each question needs four different options.');
      return {question:text(q.question,350),options,correct:q.correct};
    });
    this.code=String(crypto.randomInt(100000,1000000));
    this.host=crypto.randomUUID();
    this.players=new Map();
    this.index=-1;
    this.phase='lobby';
    this.deadline=0;
  }
  join(name){
    check(this.phase==='lobby','This quiz has already started.');
    name=text(name,30);
    check(this.players.size<60,'Room full.');
    check(![...this.players.values()].some(p=>p.name.toLowerCase()===name.toLowerCase()),'Name already taken.');
    const token=crypto.randomUUID();
    this.players.set(token,{name,score:0,right:0,answers:[]});
    return token;
  }
  tick(now=Date.now()){
    if(this.phase==='question'&&now>=this.deadline)this.phase='review';
  }
  advance(expected,index,now=Date.now()){
    this.tick(now);
    check(expected===this.phase&&this.index===index,'Round changed. Please try again.');
    check(this.players.size>0,'Wait for at least one player.');
    check(this.phase!=='finished','Quiz complete.');
    if(this.phase==='question'){this.phase='review';return}
    if(this.index===this.questions.length-1){this.phase='finished';return}
    this.index++;
    this.deadline=now+this.seconds*1000;
    this.phase='question';
  }
  answer(token,index,choice,now=Date.now()){
    this.tick(now);
    const player=this.players.get(token);
    check(player&&this.phase==='question'&&index===this.index,'This round is closed.');
    check(player.answers[index]===undefined,'Answer already recorded.');
    check([0,1,2,3].includes(choice),'Invalid choice.');
    const right=this.questions[index].correct===choice;
    const points=right?500+Math.round(500*(this.deadline-now)/(this.seconds*1000)):0;
    player.answers[index]={choice,points};
    player.score+=points;
    if(right)player.right++;
    if([...this.players.values()].every(p=>p.answers[index]))this.phase='review';
  }
  view(token,now=Date.now()){
    this.tick(now);
    const player=this.players.get(token),host=token===this.host;
    check(player||host,'Invalid player session.');
    const q=this.questions[this.index],open=this.phase==='question';
    const players=[...this.players.values()];
    const board=players.map(p=>{
      const pending=open?p.answers[this.index]:null;
      return {name:p.name,score:p.score-(pending?.points||0),right:p.right-(pending?.points?1:0)};
    }).sort((a,b)=>b.score-a.score||b.right-a.right||a.name.localeCompare(b.name));
    return {host,code:this.code,title:this.title,phase:this.phase,index:this.index,total:this.questions.length,
      remaining:Math.max(0,this.deadline-now),seconds:this.seconds,board,name:player?.name,
      question:q?.question,options:q?.options,correct:open?undefined:q?.correct,
      answered:players.filter(p=>p.answers[this.index]).length,
      choice:player?.answers[this.index]?.choice,points:open?undefined:player?.answers[this.index]?.points,
      votes:q&&!open?q.options.map((_,i)=>players.filter(p=>p.answers[this.index]?.choice===i).length):undefined};
  }
}
module.exports=Game;
