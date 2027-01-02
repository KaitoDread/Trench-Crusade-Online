const test=require('node:test'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
test('HTTP/SSE two-client pending roll and revision isolation',async()=>{let child=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']});let clients=[];try{let address=await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',n=>reject(Error('Server exited '+n)));});let url='http://127.0.0.1:'+String(address).match(/localhost:(\d+)/)[1],q='?room=sandbox-test',dec=new TextDecoder();for(let i=0;i<2;i++){let r=await fetch(url+'/events'+q);clients.push(r.body.getReader());}
const read=async r=>JSON.parse(dec.decode((await r.read()).value).match(/data: (.*)/)[1]);let s=await read(clients[0]);await read(clients[1]);let command=(obj,rev=s.rev)=>fetch(url+'/command'+q,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...obj,rev})});
let r=await command({type:'activate',id:'a1'});assert.equal(r.status,200);s=await read(clients[0]);assert.equal((await read(clients[1])).active,'a1');r=await command({type:'dash',id:'a1',mod:0});assert.equal(r.status,200);s=await read(clients[0]);let other=await read(clients[1]);assert.equal(s.pending.kind,'dash');assert.equal(other.pending.key,s.pending.key);assert.equal(s.lastRoll,null);let oldRev=s.rev,key=s.pending.key;r=await command({type:'resolveRoll',key,mod:-12});assert.equal(r.status,200);s=await read(clients[0]);other=await read(clients[1]);assert.deepEqual(s.lastRoll,other.lastRoll);assert.equal(s.pending,null);assert.equal((await command({type:'resolveRoll',key},oldRev)).status,409);assert.equal((await command({type:'resolveRoll',key})).status,400);assert.equal((await (await fetch(url+'/state?room=separate')).json()).lastRoll,null);let html=await (await fetch(url+'/')).text();assert.match(html,/Roll dice/);assert.equal((await fetch(url+'/geometry.js')).status,200);
}finally{for(const c of clients)await c.cancel();child.kill();}});
test('HTTP two-player blood decision and agreed undo synchronize with revision protection',async()=>{let child=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']});let readers=[];try{let address=await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',n=>reject(Error('Server exited '+n)));});const url='http://127.0.0.1:'+String(address).match(/localhost:(\d+)/)[1],q='?room=sandbox-takeback',dec=new TextDecoder();
 for(let i=0;i<2;i++){let r=await fetch(url+'/events'+q);readers.push(r.body.getReader());}const read=async r=>JSON.parse(dec.decode((await r.read()).value).match(/data: (.*)/)[1]);let s=await read(readers[0]);await read(readers[1]);
 const command=async(c,ok=true,rev=s.rev)=>{let response=await fetch(url+'/command'+q,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...c,rev})});if(ok){assert.equal(response.status,200,await response.clone().text());s=await read(readers[0]);let other=await read(readers[1]);assert.deepEqual(s,other);}else assert.ok(response.status>=400,await response.text());return response;};
 await command({type:'blood',id:'a1',delta:1,actor:'shared'});await command({type:'activate',id:'a1',actor:'A'});await command({type:'dash',id:'a1',actor:'A'});
 let key=s.pending.key;assert.equal(s.pending.stage,'opponentBlood');assert.equal(s.lastRoll,null);await command({type:'resolveRoll',key,actor:'A'},false);await command({type:'chooseBlood',key,blood:1,actor:'A'},false);await command({type:'chooseBlood',key,blood:1,actor:'B'});assert.equal(s.models[0].blood,0);assert.equal(s.pending.stage,'roll');await command({type:'resolveRoll',key,actor:'B'},false);await command({type:'resolveRoll',key,actor:'A'});assert.equal(s.lastRoll.mod,-1);assert.equal(s.lastRoll.dice.length,3);
 let old=s.rev;await command({type:'requestUndo',actor:'A'});await command({type:'confirmUndo',actor:'A'},false);await command({type:'confirmUndo',actor:'B'});assert.equal(s.undoSerial,1);assert.equal(s.models[0].blood,1);assert.equal(s.active,'a1');assert.equal(s.lastRoll,null);assert.deepEqual(s.models[0].spent,[]);assert.ok(s.rev>old);assert.equal((await command({type:'resolveRoll',key,actor:'A'},false,old)).status,409);
}finally{for(const c of readers)await c.cancel();child.kill();}});
test('Two seats deploy Pacific Rim and legacy Say It With Me and receive the same battle',async()=>{
 const child=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'0'}});
 try{
  const address=await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject)});
  const host='http://127.0.0.1:'+String(address).match(/localhost:(\d+)/)[1];
  const read=async()=> (await fetch(host+'/state')).json();
  const send=async(actor,c,rev=state.rev)=>fetch(host+'/command',{method:'POST',body:JSON.stringify({actor,rev,...c})});
  let state=await read();
  assert.equal(state.cap,1000);
  state=await (await send('B',{type:'loadBand',side:'B',presetId:'say'})).json();
  for(let i=1;i<=9;i++)for(const actor of ['A','B']){
   const c={type:'deploy',id:actor.toLowerCase()+i,x:actor==='A'?3:45,y:i*4-2};
   assert.equal(state.deploy,actor);
   assert.equal((await send(actor,c,state.rev-1)).status,409);
   const r=await send(actor,c);assert.equal(r.status,200);
   state=await r.json();assert.deepEqual(await read(),state);
  }
  assert.equal(state.models.length,18);assert.equal(state.deploy,null);
  assert.ok(state.models.filter(m=>m.side==='B').every(m=>m.dashBonus===1));
  assert.equal((await send('B',{type:'activate',id:'b1'})).status,400);
  for(const side of ['A','B']){
    assert.equal((await send(side,{type:'priority',side,objective:'hill3'})).status,200);
    state=await read();
    assert.equal(state.high.locked[side],true);
    assert.ok(!state.high.reveal&&!state.secrets);
  }
  assert.equal((await send('B',{type:'activate',id:'b1'})).status,200);
  state=await read();await send('B',{type:'dash',id:'b1'});
  assert.equal((await read()).pending.mod,1);
 }finally{child.kill();}
});
test('HTTP page, geometry asset and 48-inch room share a fresh server version',async()=>{
 const child=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:'0'}});
 try{
   const address=await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject)});
   const host='http://127.0.0.1:'+String(address).match(/localhost:(\d+)/)[1];
   const state=await (await fetch(host+'/state')).json();
   assert.equal(state.board.width,48);assert.equal(state.board.height,36);
   const page=await fetch(host+'/');assert.equal(page.headers.get('cache-control'),'no-store');
   const html=await page.text();
   assert.ok(!html.includes('__SERVER_RUN__'));
   const src=html.match(/src="(\/geometry.js[^"]*)"/)[1];
   assert.equal(src,'/geometry.js?v='+state.board.run);
   assert.ok(html.includes("const serverRun='"+state.board.run+"'"));
   const js=await fetch(host+src);
   assert.equal(js.headers.get('cache-control'),'no-store');
   const context={};require('node:vm').runInNewContext(await js.text(),context);
   assert.equal(JSON.stringify(context.Geometry.glossary.entries),JSON.stringify(require('../public/glossary').entries));
   assert.equal(context.Geometry.W,state.board.width);
   assert.equal(context.Geometry.boardHeight(state),state.board.height);
   assert.ok(state.terrain.every(t=>t.x+t.w<=state.board.width&&t.y+t.h<=state.board.height));
 }finally{child.kill();}
});

test('Windows hosting finds an installed Tailscale when PATH is stale',()=>{
  const {tailscaleIP,privateHost}=require('../src/online.cjs');
  const missing=Object.assign(new Error('not installed'),{code:'ENOENT'});
  const run=(exe,args)=>{
    assert.deepEqual(args,['ip','-4']);
    if(exe==='tailscale')throw missing;
    assert.equal(exe,'C:\\Program Files\\Tailscale\\tailscale.exe');
    return '100.90.10.2\r\n';
  };
  assert.equal(privateHost(()=>tailscaleIP(run,'win32','C:\\Program Files')),'100.90.10.2');
  assert.throws(()=>tailscaleIP(run,'linux','/tmp'),/not installed/);
  assert.throws(()=>tailscaleIP(()=>{throw Error('offline')},'win32','C:\\Program Files'),/offline/);
});
test('Private playtest requires a Tailscale address and gates every room route', async t => {
  const {privateHost,playtest}=require('../src/online.cjs');
  for(const ip of ['0.0.0.0','127.0.0.1','100.63.0.1','100.128.1.1','100.80.300.1','']) {
    assert.throws(()=>privateHost(()=>ip),/Tailscale/);
  }
  assert.throws(()=>privateHost(()=>{throw Error('missing')}),/Tailscale/);
  assert.equal(privateHost(()=>'100.90.10.1\r\n'),'100.90.10.1');
  const child=spawn(process.execPath,['-e',`
    require('./src/online.cjs').privateHost=()=> '127.0.0.1';
    process.argv.push('--online');
    require('./server.cjs');
  `],{env:{...process.env,PORT:'0'}});
  t.after(()=>child.kill());
  const invite=String(await new Promise((resolve,reject)=>{
    child.stdout.once('data',resolve);
    child.once('exit',()=>reject(Error('Private server exited')));
  }));
  const {origin,search}=new URL(invite.match(/http:\/\/\S+/)[0]);
  const password=invite.match(/Password: (\w+)/)[1];
  const authorization='Basic '+Buffer.from('play:'+password).toString('base64');
  for(const path of ['/','/geometry.js','/miniatures.js','/state','/events','/command']){
    const method=path==='/command'?'POST':'GET';
    const response=await fetch(origin+path+search,{method,headers:{origin,authorization:'Basic invalid'}});
    assert.equal(response.status,401);
  }
  const command=origin+'/command'+search;
  for(const headers of [{authorization},{authorization,origin:'http://elsewhere.invalid'}]){
    assert.equal((await fetch(command,{method:'POST',headers})).status,403);
  }
  const state=await (await fetch(origin+'/state'+search,{headers:{authorization}})).json();
  const stream=await fetch(origin+'/events'+search,{headers:{authorization}});
  assert.equal(stream.status,200);
  await stream.body.cancel();
  const response=await fetch(command,{method:'POST',headers:{authorization,origin},
    body:JSON.stringify({rev:state.rev,actor:'A',type:'deploy',id:'a1',x:3,y:2})});
  assert.equal(response.status,200);
  assert.equal((await response.json()).deploy,'B');
});

test('both SSE seats see the same Tough source, consumed battle state, review and grouped takeback',{timeout:15000},async()=>{
 // Inject dice only in this disposable server through the room's existing RNG argument.
 const boot="const r=require('./src/room.cjs'),apply=r.applyCommand;r.applyCommand=(room,c)=>apply(room,c,()=>6);require('./server.cjs')";
 const child=spawn(process.execPath,['-e',boot],{env:{...process.env,PORT:'0'}});
 const readers=[];
 try{
   const line=await new Promise((resolve,reject)=>{
     child.stdout.once('data',resolve);child.once('error',reject);
     child.once('exit',code=>reject(Error('Server exited '+code)));
   });
   const base='http://127.0.0.1:'+String(line).match(/localhost:(\d+)/)[1];
   const room='?room=sandbox-effect';
   for(let i=0;i<2;i++)readers.push((await fetch(base+'/events'+room)).body.getReader());
   async function sync(){
     const states=await Promise.all(readers.map(async reader=>{
       let body='';
       while(!body.includes('\n\n')){
         const {value,done}=await reader.read();
         assert.ok(!done);
         body+=Buffer.from(value).toString();
       }
       return JSON.parse(body.match(/data: (.*)/)[1]);
     }));
     assert.deepEqual(states[0],states[1]);
     return states[0];
   }
   let state=await sync();
   async function send(command,status=200,rev=state.rev){
     const res=await fetch(base+'/command'+room,{method:'POST',body:JSON.stringify({...command,rev})});
     assert.equal(res.status,status,await res.text());
     if(status===200)state=await sync();
   }
   const target=state.models.find(m=>m.id==='b1');
   await send({type:'edit',id:target.id,name:target.name,m:target.m,range:target.range,r:target.r,tough:true});
   await send({type:'activate',actor:'A',id:'a1'});
   await send({type:'shoot',actor:'A',id:'a1',target:'b1',override:true});
   await send({type:'resolveRoll',actor:'A',key:state.pending.key});
   const key=state.pending.key;
   await send({type:'chooseInjurySpend',actor:'A',key});
   const rev=state.rev,roll={type:'resolveRoll',actor:'A',key};
   await send({...roll,effectId:'tough'},400);
   await send(roll);
   const source=state.lastRoll.replacement;
   assert.equal(source.effect,'tough');
   assert.equal(state.injuryReview.key,key);
   assert.ok(state.models.find(m=>m.id==='b1').effectState.battle[source.key].used);
   await send(roll,409,rev);
   await send({type:'closeInjury',actor:'A',key});
   await send({type:'requestUndo',actor:'A'});
   await send({type:'confirmUndo',actor:'B'});
   assert.equal(state.models.find(m=>m.id==='b1').effectState,undefined);
   assert.equal(state.active,'a1');
   assert.equal(state.lastRoll,null);
   await send(roll,400);
 }finally{
   for(const reader of readers)await reader.cancel();
   child.kill();
 }
});
