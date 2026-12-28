const test=require('node:test'),assert=require('node:assert/strict');
const R=require('./room.cjs'),G=require('./public/geometry.js');
function game(second='hill3'){
 const r=R.newRoom('high'),s=r.state;
 s.models=['a4','b1','a1','b4'].map((id,i)=>({...s.reserve.find(m=>m.id===id),x:i%2?45:3,y:i*5+4,z:0}));
 s.deploy=null;s.reserve=[];
 const send=(c,face=4)=>R.applyCommand(r,c,()=>face);
 send({type:'priority',side:'A',objective:'hill1'});
 send({type:'priority',side:'B',objective:second});
 return {r,send};
}
const undo={type:'requestUndo',confirm:true};
test('Wide layout, side strips, deployment limits and priced objectives',()=>{
 const r=R.newRoom('high'),send=c=>R.applyCommand(r,c);
 send({type:'scenario'});assert.ok(!r.state.high);
 send({type:'scenario'});
 assert.deepEqual(r.state.terrain.filter(t=>t.objective).map(t=>[t.x+t.w/2,t.y+t.h/2,t.z]),
 [[16,10,3],[32,10,3],[24,18,3],[16,26,3],[32,26,3]]);
 send({type:'deploy',id:'a1',x:10,y:10});send({type:'deploy',id:'b1',x:38,y:10});
 const [a,b]=r.state.models;
 assert.ok(Math.abs(b.x-b.r-a.x-a.r-28)<.02);
 assert.throws(()=>send({type:'scenario'}));
 const p=G.planMove({...a,x:24,y:14},[{x:24,y:18}],6,r.state);
 assert.equal(p.z,0);assert.ok(p.used<2&&p.reason.includes('need 6'));
});
test('Priority locks are private, undoable and side specific',()=>{
 const {r,send}=game();
 send(undo);assert.deepEqual(r.secrets,{A:'hill1'});
 assert.throws(()=>send({type:'turn'}));
 for(const [side,actor,objective] of [['B','A','hill2'],['A','A','hill3'],['B','B','bags6']])
   assert.throws(()=>send({type:'priority',side,actor,objective}));
 send({type:'priority',side:'B',objective:'hill1'});
 assert.deepEqual(r.state.high,{locked:{A:true,B:true},rounds:[],finished:null});
 assert.equal(r.state.secrets,undefined);
});
test('Nearby majority, sole occupant, tie and Out exclusion',()=>{
 const {r}=game(),[a,b,c,d]=r.state.models,owner=()=>G.objectiveControl(r.state)[0].owner;
 Object.assign(b,{x:19.4,y:10});Object.assign(d,{x:19.4,y:8});
 assert.equal(owner(),'B');
 Object.assign(a,{x:15,y:10,z:3});assert.equal(owner(),'A');
 Object.assign(b,{x:17,y:10,z:3});assert.equal(owner(),'B');
 d.status='Out';assert.equal(owner(),null);
 b.status='Out';assert.equal(owner(),'A');
});
test('Control scores each turn, both priorities and eligible deeds once at the end',()=>{
 const {r,send}=game();
 Object.assign(r.state.models[0],{x:16,y:10,z:3});
 Object.assign(r.state.models[2],{x:24,y:18,z:3});
 for(const deed of [0,5])send({type:'score',side:'A',deed});
 for(let i=1;i<=4;i++){send({type:'turn'});assert.equal(G.vp(r.state,'A'),4*i);}
 send({type:'turn'});assert.equal(G.vp(r.state,'A'),27);
 assert.equal(r.state.high.finished.winner,'A');assert.equal(r.state.high.reveal.B,'hill3');
 assert.throws(()=>send({type:'turn'}));
 send(undo);assert.equal(r.state.high.reveal,undefined);assert.equal(G.vp(r.state,'A'),16);
 send({type:'turn'});assert.equal(G.vp(r.state,'A'),27);
});
test('Coincident priorities award both bonuses to the final holder',()=>{
 const {r,send}=game('hill1');
 Object.assign(r.state.models[1],{x:16,y:10,z:3});
 for(let i=0;i<5;i++)send({type:'turn'});
 assert.equal(G.vp(r.state,'B'),16);
});
test('Flee and elimination end play immediately, a scoreless game draws',()=>{
 const {r,send}=game();
 send({type:'flee',side:'A'});assert.equal(r.state.high.finished.winner,'B');send(undo);
 for(const id of ['b1','b4'])send({type:'status',id,status:'Out'});
 assert.equal(r.state.high.finished.winner,'A');send(undo);
 for(let i=0;i<5;i++)send({type:'turn'});
 assert.equal(r.state.high.finished.winner,null);
});
test('Diving melee kill scores immediately and records the deed, undo reverses both',()=>{
 const {r,send}=game(),[a,,,d]=r.state.models;
 r.state.active=a.id;a.dive=true;
 Object.assign(d,{x:a.x+a.r+d.r+.3,y:a.y,tough:false,armour:0});
 send({type:'fight',id:a.id,target:d.id,weapon:0});
 for(const type of ['resolveRoll','chooseInjurySpend','resolveRoll'])send({type,key:r.state.pending.key},6);
 assert.equal(G.vp(r.state,'A'),1);assert.ok(r.state.scores.A.deeds.includes(2));
 send(undo);assert.equal(G.vp(r.state,'A'),0);assert.deepEqual(r.state.scores.A.deeds,[]);
});

// Stepped terrain remains supported in custom maps. Keep the historic geometry
// regressions as explicit fixtures instead of requiring terraces in the default.
function steppedTerrain(s){
 const platforms=s.terrain.filter(t=>t.objective).map(t=>({...t,z:6}));
 for(const [x,y] of [[18.5,8],[25.5,8],[17.5,16],[26.5,16],[18.5,24],[25.5,24]])
   platforms.push({id:'testTerrace'+platforms.length,kind:'platform',x,y,w:4,h:4,z:3,opaque:true,cover:true});
 s.terrain=platforms;
}
function atLedge(x,z,stepped=false){
 const {r,send}=game(),m=r.state.models[0];
 if(stepped)steppedTerrain(r.state);
 Object.assign(m,{x,y:10,z,r:.5,m:6});
 r.state.active=m.id;
 const act=(c,face)=>send({id:m.id,key:r.state.pending?.key,...c},face);
 return {r,act};
}
test('Every objective has a priced adjoining terrace, with no free step in either direction',()=>{
 const s=R.newRoom('high').state;
 steppedTerrain(s);
 for(const t of s.terrain.filter(t=>t.objective)){
   const y=t.y+2.5,top=t.x+2.5;
   const terrace=s.terrain.find(v=>v.z===3&&y>v.y&&y<v.y+v.h&&(v.x+v.w===t.x||v.x===t.x+t.w));
   assert.ok(terrace);
   const sign=terrace.x<t.x?-1:1;
   for(const up of [true,false]){
     const start={...s.reserve[0],r:.5,x:top+sign*(up?3:2),y,z:up?3:6};
     const goal={x:up?top:terrace.x+2,y};
     const plan=G.planMove(start,[goal],6,s,'safe',true);
     assert.equal(plan.ledge.up,up);
     const safe=G.planMove(start,[goal],6,s,'safe');
     assert.equal(safe.used,6);assert.equal(safe.z,up?6:3);
     assert.ok(G.supported(safe,start,s));
   }
 }
});
test('Downward Climb costs 3 on a pass, fails above, and cancels without losing the jump option',()=>{
 for(const face of [1,5]){
   const {r,act}=atLedge(18,3);
   act({type:'move',action:'Move',points:[{x:20,y:10}]});
   const choice={type:'chooseClimb',choice:'climbDown'};
   assert.throws(()=>act({...choice,actor:'B'}));
   act(choice);act({type:'cancelRoll'});
   assert.equal(r.state.pending.riskLeft,6);
   act(choice);assert.equal(r.state.pending.kind,'climb');
   act({type:'resolveRoll'},face);
   assert.equal(r.state.models[0].z,face===5?0:3);
   assert.equal(r.state.models[0].status,'Ready');
   if(face===5)assert.equal(r.state.resume.remaining,3);
   else assert.equal(r.state.active,null);
   act(undo);assert.equal(r.state.models[0].z,3);assert.equal(r.state.pending,null);
 }
});
test('Disengage can climb after reactions, stop, or fail a jump onto a terrace',()=>{
 for(const choice of ['risk','stop','safe','climbDown']){
   const up=choice==='safe';
   const {r,act}=atLedge(up?19:18,up?3:6,true);
   Object.assign(r.state.models[1],{x:up?20.25:16.75,y:10,z:up?3:6,r:.5});
   act({type:'disengage',x:up?16:20,y:10});
   assert.equal(r.state.pending.stage,'strikeChoice');
   act({type:'freeStrike',skip:true});
   assert.equal(r.state.pending.stage,'ledge');
   act({type:'chooseClimb',choice});
   if(r.state.pending)act({type:'resolveRoll'},choice==='risk'?1:5);
   assert.equal(r.state.models[0].z,up||choice==='stop'?6:3);
   assert.equal(r.state.models[0].status,choice==='risk'?'Down':'Ready');
   if(choice==='climbDown')assert.equal(r.state.resume.remaining,3);
   act(undo);assert.deepEqual(r.state.models[0].spent,[]);
 }
});
test('Near-edge placement stays tangent on ground, top and rounded corner',()=>{
 const s=R.newRoom('high').state;
 for(const [x,y,z,dx,dy] of [[11,10,0,13.48,10],[16,10,3,13.52,10],[12,6,0,13.4,7.4]]){
   const m={...s.reserve[0],x,y,z,r:.5};
   const p=G.placement(m,[{x:dx,y:dy}],6,s);
   assert.equal(p.z,z);assert.ok(!p.ledge&&G.supported(p,m,s));
   assert.ok(Math.abs((z?p.x-13.5:G.rectDist(p,s.terrain[0]))-.5)<.003);
 }
});
test('Mid-Dash terrace ascent and checked descent share one checkpoint',()=>{
 const {r,act}=atLedge(19,3,true);
 act({type:'dash'});act({type:'resolveRoll'},5);
 act({type:'move',action:'Dash',points:[{x:16,y:10}]});
 act({type:'chooseClimb',choice:'risk'});act({type:'resolveRoll'},5);
 assert.equal(r.state.models[0].z,6);assert.equal(r.state.resume.remaining,3);
 act({type:'continueMove',points:[{x:20,y:10}]});
 assert.equal(r.state.pending.safeEnd,null);
 act({type:'chooseClimb',choice:'climbDown'});act({type:'resolveRoll'},5);
 assert.equal(r.state.models[0].z,3);assert.equal(r.state.resume,undefined);
 act(undo);assert.deepEqual(r.state.models[0].spent,[]);
});

test('Doom can spend a full Dash descending onto a terrace needing 0.25″ of alignment',()=>{
 const {r,send}=game(),doom=r.state.models[1];
 steppedTerrain(r.state);
 r.state.active=doom.id;
 Object.assign(doom,{x:21.5+doom.r,y:16.39,z:6});
 const act=c=>send({actor:'B',id:doom.id,key:r.state.pending?.key,...c},5);
 act({type:'dash'});act({type:'resolveRoll'});
 const roll=r.state.lastRoll.key;
 act({type:'move',action:'Dash',points:[{x:19,y:16.39}]});
 assert.equal(r.state.pending.remaining,6);
 assert.equal(r.state.pending.safeEnd.z,3);
 assert.ok(Math.abs(r.state.pending.safeEnd.y-16.64)<.001);
 act({type:'chooseClimb',choice:'safe'});
 const m=r.state.models[1];
 assert.equal(m.z,3);assert.ok(G.supported(m,m,r.state));
 assert.equal(r.state.lastRoll.key,roll);assert.ok(!r.state.resume&&!m.dashReady);
 send(undo);assert.equal(r.state.models[1].z,6);
 const s=r.state,u=s.models[1];
 Object.assign(s.models[0],{x:20.85,y:16.64,z:3});
 assert.equal(G.planMove(u,[{x:19,y:16.39}],6,s,'safe').crossing,null);
});
test('Sample heights preserve base sizes and apply to both maps',()=>{
 for(const map of [true,'high']){
   const s=R.newRoom(map).state;
   for(const m of s.reserve){
     const base=Math.round(m.r*50.8);
     if(['a2','a3'].includes(m.id))assert.equal(base,60);
     assert.equal(Math.round(m.bodyHeight*25.4),({25:36,32:40,50:70,60:100})[base]);
   }
 }
});
test('Vanga skirts the terrace corner when charging Doom without paying for a climb',()=>{
 const {r,send}=game(),s=r.state;
 steppedTerrain(s);
 const a=s.models.find(m=>m.id==='a1'),b=s.models.find(m=>m.id==='b1');
 Object.assign(a,{x:24.8,y:12.5,z:0});Object.assign(b,{x:30,y:13.5,z:0});s.active=a.id;
 assert.ok(G.visibility(a,b,s).visible);
 const plan=G.chargePath(a,b,s,7,'safe');
 assert.equal(plan.crossing,null);
 assert.ok(plan.used>G.dist(a,plan));
 assert.ok(plan.path.every(q=>q.z===0&&G.supported(q,a,s)));
 send({type:'charge',id:a.id,target:b.id});
 send({type:'resolveRoll',key:r.state.pending.key},1);
 assert.equal(r.state.pending,null);
 const end=r.state.models.find(m=>m.id===a.id);
 assert.equal(end.z,0);assert.equal(G.combat(end,b,r.state).fight,'');
 send(undo);assert.equal(r.state.models.find(m=>m.id===a.id).x,a.x);
});

test('High Ground sandbags leave broad, unambiguous routes around raised terrain',()=>{
 const s=R.newRoom('high').state;
 const platforms=s.terrain.filter(t=>t.kind==='platform');
 const bags=s.terrain.filter(t=>t.kind==='cover');
 const gap=(a,b)=>Math.hypot(
   Math.max(0,a.x-(b.x+b.w),b.x-(a.x+a.w)),
   Math.max(0,a.y-(b.y+b.h),b.y-(a.y+a.h)));
 assert.equal(bags.length,12);
 assert.equal(platforms.length,5,'only the five original objectives remain raised');
 assert.ok(platforms.every(t=>t.w===5&&t.h===5));
 assert.deepEqual(platforms.filter(t=>t.objective).map(t=>[t.x+t.w/2,t.y+t.h/2,t.z]),
   [[16,10,3],[32,10,3],[24,18,3],[16,26,3],[32,26,3]]);
 for(const bag of bags){
   assert.ok(bag.x>=10&&bag.x+bag.w<=38,'sandbag stays outside deployment strips');
   assert.ok(bag.y>=2.75&&bag.y+bag.h<=33.25,'room to traverse near board edges');
   assert.ok(bag.h>=3&&bag.w===1,'short barricade perpendicular to the east-west battle');
   assert.ok(bags.some(v=>v.x===48-bag.x-bag.w&&v.y===36-bag.y-bag.h&&v.w===bag.w&&v.h===bag.h),'rotational counterpart');
   assert.ok(platforms.every(t=>gap(bag,t)>=3),'sandbag leaves 3-inch platform clearance');
 }
 for(let i=0;i<bags.length;i++)
   for(let j=i+1;j<bags.length;j++)
     assert.ok(gap(bags[i],bags[j])>=3,'separate barricades leave wide lanes');
});

test('All five lower objectives retain the priced direct climb and descent',()=>{
 const s=R.newRoom('high').state;
 for(const t of s.terrain.filter(t=>t.objective)){
   const y=t.y+2.5, r=.5;
   for(const up of [true,false]){
     const u={...s.reserve[0],r,x:up?t.x-r:t.x+r,y,z:up?0:3};
     const p=G.planMove(u,[{x:up?t.x+2:t.x-2,y}],6,s,'safe');
     assert.equal(p.used,6);
     assert.equal(p.z,up?3:0);
     assert.ok(p.crossing&&G.supported(p,u,s));
   }
 }
});
test('Every barricade gives infantry cover against fire from either side',()=>{
 const s=R.newRoom('high').state, r=32/50.8;
 const infantry={r,bodyHeight:40/25.4,status:'Ready',z:0};
 for(const t of s.terrain.filter(t=>t.kind==='cover')){
   for(const sign of [-1,1]){
     const y=t.y+t.h/2;
     const target={...infantry,id:'target',x:sign<0?t.x-r-.025:t.x+t.w+r+.025,y};
     const shooter={...infantry,id:'shooter',x:sign<0?t.x+t.w+r+1:t.x-r-1,y};
     for(const m of [target,shooter])assert.ok(G.valid(m,m,s)&&G.supported(m,m,s));
     const los=G.visibility(shooter,target,s);
     assert.ok(los.visible&&los.cover,'sandbags should provide partial cover on either side');
   }
 }
});
test('60 mm bases traverse two open lanes across the battlefield without climbing',()=>{
 const s=R.newRoom('high').state,r=60/50.8;
 for(const y of [14,22]){
   const u={...s.reserve[0],r,x:9,y,z:0};
   const p=G.planMove(u,[{x:39,y}],30,s,'safe');
   assert.equal(p.z,0);
   assert.ok(!p.crossing&&G.dist(p,{x:39,y})<.003);
 }
});
