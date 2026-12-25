const products=[
 ['Aura Wireless Headphones',2499,'Electronics','🎧','40-hour battery, cushioned ear pads and a folding design.'],
 ['Voyager Daypack',1199,'Travel','🎒','Water-resistant 22 L bag with a padded laptop sleeve.'],
 ['Orbit Sport Watch',1699,'Electronics','⌚','Activity tracking, sleep insights and a soft silicone strap.'],
 ['Cloud Runner Shoes',1899,'Fashion','👟','Lightweight knit upper with a flexible foam sole.'],
 ['Instant Film Camera',5499,'Electronics','📷','Automatic exposure and a built-in selfie mirror.'],
 ['Stoneware Coffee Mug',349,'Home','☕','350 ml glazed ceramic mug for daily use.'],
 ['Classic Cotton Tee',499,'Fashion','👕','Relaxed fit in breathable cotton.'],
 ['Cabin Suitcase',3299,'Travel','🧳','Four spinner wheels and a telescopic handle.'],
 ['Desk Lamp',799,'Home','💡','Three brightness settings and a USB power cable.'],
 ['Indoor Planter',299,'Home','🪴','A compact tabletop planter with a drip tray.'],
 ['Game Controller',1499,'Electronics','🎮','Dual vibration and USB-C charging.'],
 ['Polarised Sunglasses',699,'Fashion','🕶️','Lightweight frames and a protective case.']
];
const initial={cart:{},wish:[],orders:[],reviews:{}};
let sort='';
const money=v=>'₹'+v.toLocaleString('en-IN');
const count=()=>Object.values(state.cart).reduce((a,b)=>a+b,0);
const total=()=>Object.entries(state.cart).reduce((s,[i,n])=>s+n*products[i][1],0);
const art=i=>'<div class="art" style="background:hsl('+((i*53+190)%360)+' 38% 94%)">'+products[i][3]+'</div>';
function tile(i){
 const [name,price,cat]=products[i];
 return '<div class="card">'+button(art(i)+'<small>'+cat+'</small><h3>'+name+'</h3>','detail',i,'item')+'<h2>'+money(price)+'</h2><div class="row">'+button('Add to cart','add',i,'gold')+button(state.wish.includes(i)?'♥ Saved':'♡ Save','wish',i)+'</div></div>'
}
function render(){
 const head='<header>'+button('amazon<small>.in</small>','go','','brand')+search('Search products')+button('Saved ('+state.wish.length+')','go','Saved')+button('Orders','go','Orders')+button('Cart ('+count()+')','go','Cart')+'</header><nav>'+['All','Electronics','Home','Fashion','Travel'].map(t=>button(t,'go',t==='All'?'':t)).join('')+'</nav><main>';
 if(page==='Cart')return head+'<div class="card"><h1>Shopping cart</h1>'+(count()?Object.entries(state.cart).map(([i,n])=>'<hr><div class="row"><span style="font-size:40px">'+products[i][3]+'</span><b>'+products[i][0]+'</b>'+button('−','minus',i)+n+button('+','add',i)+button('Remove','remove',i)+'<b class="push">'+money(n*products[i][1])+'</b></div>').join('')+'<hr><h2>Subtotal ('+count()+' items) '+money(total())+'</h2>'+button('Proceed to checkout','checkout','','gold'):'Your cart is empty. '+button('Shop now','go','','gold'))+'</div></main>';
 if(page==='Orders')return head+'<h1>Your orders</h1>'+(state.orders.map((o,i)=>'<section class="card"><small>DEMO ORDER #'+(state.orders.length-i)+' · '+esc(o.date)+'</small><h3>'+money(o.total)+' · '+(o.cancelled?'Cancelled':'Placed')+'</h3>'+Object.entries(o.items).map(([j,n])=>'<p>'+n+' × '+products[j][0]+'</p>').join('')+button('Buy again','again',i)+(o.cancelled?'':button('Cancel order','cancel',i))+'</section>').join('')||'No orders yet.')+'</main>';
 let ids=products.map((_,i)=>i).filter(i=>(!page||(page==='Saved'?state.wish.includes(i):products[i][2]===page))&&products[i].join(' ').toLowerCase().includes(query.toLowerCase()));
 if(sort)ids.sort((a,b)=>(products[a][1]-products[b][1])*Number(sort));
 return head+(!page&&!query?'<div class="hero"><div><b>TECH COLLECTION</b><h1>Find your sound.</h1>'+button('Explore electronics','go','Electronics','gold')+'</div><span>🎧</span></div>':'')+'<div class="row"><h2>'+esc(page||query||'Explore the store')+'</h2><select aria-label="Sort products" class="push" id="sort"><option value="">Featured</option><option value="1">Price low to high</option><option value="-1">Price high to low</option></select></div><div class="grid">'+(ids.map(tile).join('')||'<p>No products found.</p>')+'</div></main>'
}
function afterDraw(){if($('#sort')){$('#sort').value=sort;$('#sort').onchange=e=>{sort=e.target.value;draw()}}}
function act(a,id){
 const i=Number(id),p=products[i];
 if(a==='go'){page=id;query=''}
 if(a==='detail'){
 active=i;return modal(p[0],art(i)+'<p>'+p[4]+'</p><h2>'+money(p[1])+'</h2>'+button('Add to cart','add',i,'gold')+button('Buy now','buy',i,'orange')+'<hr><b>Customer reviews</b>'+(state.reviews[i]||[]).map(r=>'<p>'+r.stars+' ★ · '+esc(r.text)+'</p>').join('')+'<form id="review"><select name="stars" aria-label="Rating">'+[5,4,3,2,1].map(n=>'<option value="'+n+'">'+n+' stars</option>').join('')+'</select>'+field('text','Your review')+'<button>Post review</button></form>')
 }
 if(a==='wish')toggle(state.wish,i);
 if(a==='add'||a==='buy'){state.cart[i]=(state.cart[i]||0)+1;if(a==='buy')page='Cart'}
 if(a==='remove'||a==='minus'&&--state.cart[i]<1)delete state.cart[i];
 if(a==='checkout')return modal('Demo checkout','<form id="order"><p>Use fictional details. No payment or shipment will occur.</p>'+field('name','Recipient')+field('address','Delivery address')+'<label>PIN code<input name="pin" required pattern="[1-9][0-9]{5}" maxlength="6"></label><p>Free delivery · Cash on delivery (simulation)</p><button class="gold">Place demo order · '+money(total())+'</button></form>');
 if(a==='again'){for(const [k,n] of Object.entries(state.orders[i].items))state.cart[k]=(state.cart[k]||0)+n;page='Cart'}
 if(a==='cancel'&&confirm('Cancel this demo order?'))state.orders[i].cancelled=true;
 refresh()
}
function submit(id,d){
 if(id==='review'){(state.reviews[active]??=[]).unshift(d);save();act('detail',active);return}
 if(!count())return;
 state.orders.unshift({date:new Date().toLocaleDateString(),items:state.cart,total:total()});state.cart={};page='Orders';refresh()
}
const $=s=>document.querySelector(s), root=$('#root'), dialog=$('dialog');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const clone=structuredClone;
let state=JSON.parse(localStorage.getItem('data')||'null')||initial;
let query='',page='',active=0;
function save(){try{localStorage.setItem('data',JSON.stringify(state))}catch{alert('Browser storage is full. Changes may not persist.');throw Error('storage full')}}
function button(text,action,id='',cls=''){return `<button class="${cls}" data-action="${action}" data-id="${esc(id)}">${text}</button>`}
function toggle(list,item){if(list.includes(item))list.splice(list.indexOf(item),1);else list.push(item)}
function modal(title,body){dialog.innerHTML=button('×','close','','close')+'<h2>'+esc(title)+'</h2>'+body;dialog.showModal()}
function field(name,label,value='',type='text'){return `<label>${label}<input name="${name}" type="${type}" required maxlength="120" value="${esc(value)}" pattern="${type==='text'?'.*\\S.*':'.*'}"></label>`}
function search(hint){return `<form id="search"><input aria-label="Search" placeholder="${hint}" value="${esc(query)}" name="q"><button aria-label="Submit search">⌕</button></form>`}
function draw(){root.innerHTML=render();if(typeof afterDraw==='function')afterDraw()}
function refresh(){save();dialog.close();draw()}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b)return;
 e.preventDefault();const {action,id}=b.dataset;
 if(action==='close')dialog.close();else act(action,id);
});
document.addEventListener('submit',async e=>{
 e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
 if(f.id==='search'){query=d.q.trim();page='';draw();return}
 try{await submit(f.id,d)}catch(error){alert(error.message)}
});
draw();
