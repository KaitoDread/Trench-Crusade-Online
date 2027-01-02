'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/room.cjs'),G=require('../public/geometry.js');

// Catalog bases, level ground, no spend. The camera never enters the simulation.
function field(n,presetId=709601,side='A'){
  const r=R.newRoom('high');
  R.applyCommand(r,{type:'loadBand',actor:side,side,presetId});
  const id=side.toLowerCase()+n,m=r.state.reserve.find(v=>v.id===id);
  const v=r.state.reserve.find(v=>v.side!==side);
  Object.assign(m,{x:8,y:8,z:0});
  Object.assign(v,{x:16,y:8,z:0,r:32/50.8,abilities:[],kit:[]});
  Object.assign(r.state,{deploy:null,high:null,active:id,models:[m,v],terrain:[]});
  const send=(type,args={},faces=[4])=>R.applyCommand(r,{type,id,actor:side,key:r.state.pending?.key,...args},()=>faces.length>1?faces.shift():faces[0]);
  return {r,m,v,send,roll:(...dice)=>send('resolveRoll',{},dice),unit:()=>r.state.models[0],p:()=>r.state.pending,
    undo:()=>send('requestUndo',{actor:'shared',confirm:true})};
}
for(const side of ['A','B'])test(side+' Engineer deploys Dug In only in open ground, with no implicit Mole',()=>{
  for(const difficult of [false,true]){
    const r=R.newRoom('high');
    R.applyCommand(r,{type:'loadBand',actor:side,side,presetId:709601});
    r.state.deploy=side;
    const x=side==='A'?3:45,y=8;
    r.state.terrain=difficult?[{kind:'difficult',x:x-1,y:7,w:2,h:2,z:0}]:[];
    const id=side.toLowerCase();
    const yeoman=r.state.reserve.find(m=>m.id===id+9);
    assert.ok(!yeoman.abilities.includes('Trench Mole'));
    assert.throws(()=>R.applyCommand(r,{type:'deploy',actor:side,id:id+9,x:24,y}));
    R.applyCommand(r,{type:'deploy',actor:side,id:id+6,x,y});
    assert.equal(!!r.state.models[0].dugIn,!difficult);
    assert.equal(G.loadout(r.state.models[0],true).find(w=>w.id==='eq_shovel').hands,2);
  }
});
test('Fortify and Dug In contribute one cover penalty, expire on departure and undo together',()=>{
  const x=field(6,709601,'B'),{send,unit,v}=x;
  x.m.dugIn=true;
  const attack=()=>G.attackInfo({...v,range:24,gun:{},ranged:0},unit(),x.r.state);
  const mod=attack().mod;
  const f={name:'Fortify'};
  assert.throws(()=>send('special',{...f,actor:'A'}));
  send('special',f);assert.throws(()=>send('resolveRoll',{key:'old'}));
  x.roll(4);assert.ok(unit().fortified&&unit().dugIn);
  assert.equal(attack().mod,mod);
  assert.throws(()=>send('special',f));
  send('move',{action:'Move',points:[{x:9,y:8},{x:8,y:8}]});
  assert.ok(!unit().dugIn&&!unit().fortified);
  assert.equal(attack().mod,mod+1);
  x.undo();assert.ok(unit().fortified&&unit().dugIn);
  x.undo();assert.ok(!unit().fortified&&unit().dugIn);
  send('special',f);x.roll(1);assert.equal(x.r.state.active,null);
  assert.ok(!unit().fortified&&unit().dugIn);
});
test('Shock Charge keeps the best D6, cancels and rolls back on either seat',()=>{
  for(const [side,dice] of [['A',[2,5]],['B',[5,2]]]){
    const x=field(7,709601,side),target=x.v.id;
    x.send('charge',{target});assert.equal(x.p().count,2);
    x.send('cancelRoll');x.send('charge',{target});x.roll(...dice);
    assert.deepEqual(x.r.state.lastRoll.dice,dice);
    assert.deepEqual(x.r.state.lastRoll.kept,[5]);
    assert.equal(x.r.state.lastRoll.modifiedTotal,5);
    x.undo();assert.equal(x.unit().x,8);
  }
});
test('Only one qualifying Heavy instance gets each exemption',()=>{
  for(const [n,id,close] of [[6,'eq_satchelcharge',false],[7,'eq_greatswordaxe',true]]){
    const {m}=field(n);
    m.equipment.push({id,instanceId:'extra'});
    assert.deepEqual(G.loadout(m,close).filter(w=>w.id===id).map(w=>w.heavy),[false,true]);
    assert.ok(G.capped(m));
  }
});
test('Advanced Design stacks with Fanfare at exactly 4 inches and pays once after movement or failure',()=>{
  const x=field(2,703595),musician=field(4,703595).m;
  musician.x=x.m.x+4+musician.r+x.m.r;
  x.r.state.models.push(musician);
  x.send('dash',{boost:true});assert.equal(x.p().mod,3);
  x.send('cancelRoll');assert.equal(x.unit().blood,0);
  x.send('dash',{boost:true});x.roll(4);assert.equal(x.unit().blood,0);
  x.send('move',{action:'Dash',points:[{x:7,y:8}]});
  assert.equal(x.unit().blood,1);x.send('end');assert.equal(x.unit().blood,1);
  x.undo();x.undo();assert.equal(x.unit().blood,0);
  x.r.state.models[2].x+=.01;
  x.send('dash');assert.equal(x.p().mod,0);x.send('cancelRoll');
  x.send('dash',{boost:true});assert.equal(x.p().mod,2);
  x.roll(1);assert.equal(x.unit().blood,1);assert.equal(x.r.state.active,null);
  x.undo();assert.equal(x.unit().blood,0);
  assert.throws(()=>field(3,703595).send('dash',{boost:true}));
});
test('Mountaineer climbs at a sheer edge, Agile stacks on climb but only Agile boosts Dash',()=>{
  for(const nun of [true,false]){
    const x=nun?field(5,703595):field(7);
    if(nun)x.m.equipment.push({id:'eq_mountaineerkit',instanceId:'kit'});
    x.r.state.terrain=[{kind:'platform',id:'step',x:9,y:4,w:6,h:8,z:3}];
    x.send('dash');assert.equal(x.p().mod,Number(nun));x.send('cancelRoll');
    x.send('move',{action:'Move',points:[{x:12,y:8}]});
    x.send('chooseClimb',{choice:'risk'});
    assert.equal(x.p().mod,1+Number(nun));
    x.roll(1);assert.equal(x.unit().z,0);assert.equal(x.r.state.active,null);
    x.undo();assert.equal(x.unit().x,8);
  }
});
test('Grind is a third weaponless attack after wheel and mace, once only',()=>{
  const x=field(3,703595),target=x.v.id;
  Object.assign(x.v,{x:10.2,status:'Down'});
  const grind=()=>x.send('special',{name:'Grind To Dust',target});
  for(const weapon of [1,0]){
    x.send('fight',{weapon,target});x.roll(4);
    x.send('manualInjury');
  }
  grind();assert.equal(x.p().kind,'grind');assert.equal(x.p().profile,undefined);
  x.roll(4);assert.equal(x.p().mod,1);assert.equal(x.p().deadly,false);
  x.send('manualInjury');assert.throws(grind);
  x.undo();grind();x.roll(1);assert.throws(grind);x.send('end');
});
test('Grind requires Piston Legs, LOS, Down, base size and edge range',()=>{
  const x=field(3,703595),{m,v}=x;
  const grind=()=>x.send('special',{name:'Grind To Dust',target:v.id});
  v.x=m.x+m.r+v.r+1;assert.throws(grind);
  v.status='Down';grind();x.send('cancelRoll');
  const t=x.r.state.models[1];t.x+=.001;assert.throws(grind);
  t.x=10.2;t.r=40/50.8;assert.throws(grind);
  t.r=25/50.8;x.r.state.terrain=[{kind:'wall',solid:true,opaque:true,x:9.3,y:7,z:6,h:2,w:.1}];
  assert.throws(grind);x.r.state.terrain=[];grind();x.send('cancelRoll');
  x.unit().equipment=[];assert.throws(grind);
});

test('Fortify alone lasts through End, stacks with no terrain penalty and respects Ignore Cover and LOS',()=>{
  const x=field(6),sight=(traits=[])=>G.attackInfo({...x.v,range:24,ranged:0,gun:{traits}},x.unit(),x.r.state);
  const open=sight().mod;
  x.send('special',{name:'Fortify'});x.roll(5);x.send('end');
  assert.equal(sight().mod,open-1);
  x.r.state.terrain=[{kind:'cover',x:8.5,y:6,w:1,h:4,z:.85,cover:true,opaque:true}];
  assert.equal(sight().mod,open-1);
  assert.equal(sight(['ignoreCover']).mod,open);
  Object.assign(x.r.state.terrain[0],{kind:'wall',solid:true,z:6});
  assert.equal(sight().visible,false);
  x.send('place',{x:6,y:8});assert.ok(!x.unit().fortified);
});
test('Demolition allows moving then throwing, and consuming the exempt instance cannot free another',()=>{
  const x=field(6);
  x.v.x=13;
  x.send('move',{action:'Move',points:[{x:9,y:8}]});
  const m=x.unit(),e=m.equipment.find(e=>e.id==='eq_satchelcharge');
  x.send('shoot',{weaponId:e.instanceId,target:x.v.id});
  assert.equal(x.p().profile.heavy,false);
  x.send('cancelRoll');
  const u=x.unit();
  u.equipment.push({...e,instanceId:'second'});u.consumed=[e.instanceId];
  assert.equal(G.loadout(u).find(w=>w.id===e.id).heavy,true);
});
test('Advanced Design cost cannot fund the triggering roll and respects the Blood cap',()=>{
  const x=field(2,703595);
  x.m.blood=6;x.send('dash',{boost:true});
  assert.equal(x.p().stage,'opponentBlood');
  assert.throws(()=>x.send('chooseBlood',{blood:1}));
  x.send('chooseBlood',{actor:'B',blood:0});x.roll(5);
  x.send('skipDash');assert.equal(x.unit().blood,6);assert.ok(!x.unit().engineCost);
  x.undo();assert.equal(x.unit().blood,6);assert.ok(!x.unit().spent.includes('Dash'));
});
test('Jump down gains Nun Agile but not Ropes and Pitons',()=>{
  for(const nun of [true,false]){
    const x=nun?field(5,703595):field(7);
    x.m.z=3;
    x.r.state.terrain=[{kind:'platform',id:'step',x:4,y:4,w:5,h:8,z:3}];
    x.send('move',{action:'Move',points:[{x:12,y:8}]});
    x.send('chooseClimb',{choice:'risk'});
    assert.equal(x.p().kind,'jump');assert.equal(x.p().mod,Number(nun));
    x.roll(4);assert.equal(x.unit().z,0);
  }
});

test('Fanfare counts the bearer exactly once, never enemies or Out instruments',()=>{
  const x=field(4,703595),state=x.r.state;
  const copy={...x.m,id:'extra',x:10};
  state.models.push(copy);
  x.send('dash');assert.equal(x.p().mod,1);
  x.send('cancelRoll');
  const s=x.r.state;
  s.models[2].side='B';
  assert.equal(G.music(x.unit(),s),true);
  x.unit().status='Out';
  assert.equal(G.music({...x.unit(),id:'ally',status:'Ready',kit:[],equipment:[]},s),false);
});

test('Dog Agile covers Risky climbs and jumps, failure still ends a normal activation',()=>{
  for(const up of [true,false]){
    const x=field(8);
    x.r.state.terrain=[{id:'lip',kind:'platform',x:9,y:5,w:6,h:6,z:3}];
    if(!up)Object.assign(x.m,{x:10,z:3});
    x.send('move',{action:'Move',points:[{x:up?12:7,y:8}]});
    x.send('chooseClimb',{choice:'risk'});
    assert.equal(x.p().kind,up?'climb':'jump');
    assert.equal(x.p().mod,1);
    x.roll(1);assert.equal(x.r.state.active,null);
  }
});

test('Excluded mines, dormant upgrades and campaign keywords cannot be invoked as actions',()=>{
  for(const [n,presetId,names] of [
    [6,709601,['Set Mine','Defuse Mine','Negate Mined']],
    [9,709601,['Trench Mole','Infiltrator']],
    [2,709601,['Limited Potential']],
    [8,703595,['Unpromotable','Awaited']],
    [2,703595,['Manifold Blessings']]
  ]){
    const x=field(n,presetId);
    for(const name of names){
      assert.ok(!Object.hasOwn(G.specials,name));
      assert.throws(()=>x.send('special',{name}),/unavailable/i);
      assert.ok(!x.p());
      assert.deepEqual(x.unit().spent,[]);
    }
  }
});

test('Shock Charge and Bulky do not change an ordinary charge or leak between actors',()=>{
  const x=field(9);x.send('charge',{target:x.v.id});
  assert.equal(x.p().count,1);x.roll(6);
  assert.equal(x.r.state.lastRoll.total,6);
});

test('Nun Agile affects diving charge but not a generic Risky action',()=>{
  for(const n of [5,1]){
    const x=field(n,703595);
    x.send('manualRisky',{name:'Other',mod:0});assert.equal(x.p().mod,0);
    x.send('cancelRoll');
    const [m,v]=x.r.state.models;
    m.z=3;v.x=13;
    x.r.state.terrain=[{id:'lip',kind:'platform',x:4,y:4,w:5,h:8,z:3,opaque:true}];
    x.send('charge',{target:v.id,method:'risk'});x.roll(5);
    assert.equal(x.p().kind,'dive');assert.equal(x.p().mod,n===5?1:0);
  }
});
