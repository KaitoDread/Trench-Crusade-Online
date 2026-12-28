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
test('Reference layout, side strips, deployment limits and open steps',()=>{
 const r=R.newRoom('high'),send=c=>R.applyCommand(r,c);
 send({type:'scenario'});assert.ok(!r.state.high);
 send({type:'scenario'});
 assert.deepEqual(r.state.terrain.filter(t=>t.objective).map(t=>[t.x+t.w/2,t.y+t.h/2,t.z]),
 [[16,16,5],[32,16,5],[24,24,5.5],[16,32,5],[32,32,5]]);
 send({type:'deploy',id:'a1',x:12,y:10});send({type:'deploy',id:'b1',x:36,y:10});
 const [a,b]=r.state.models;
 assert.ok(Math.abs(b.x-b.r-a.x-a.r-24)<.02);
 assert.throws(()=>send({type:'scenario'}));
 const p=G.planMove({...a,x:19,y:24},[{x:24,y:24}],6,r.state);
 assert.deepEqual([p.used,p.z,p.ledge],[5,5.5,null]);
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
 Object.assign(b,{x:19.4,y:16});Object.assign(d,{x:19.4,y:14});
 assert.equal(owner(),'B');
 Object.assign(a,{x:15,y:16,z:5});assert.equal(owner(),'A');
 Object.assign(b,{x:17,y:16,z:5});assert.equal(owner(),'B');
 d.status='Out';assert.equal(owner(),null);
 b.status='Out';assert.equal(owner(),'A');
});
test('Control scores each turn, both priorities and eligible deeds once at the end',()=>{
 const {r,send}=game();
 Object.assign(r.state.models[0],{x:16,y:16,z:5});
 Object.assign(r.state.models[2],{x:24,y:24,z:5.5});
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
 Object.assign(r.state.models[1],{x:16,y:16,z:5});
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
