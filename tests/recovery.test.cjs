'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/room.cjs');
const G=require('../public/geometry.js');
const catalog=require('../data/index.cjs');

// Level ground, ordinary bases, A starts at (5,5), B at (10,5).
function match(a,b,red=true,bRed=true){
  const r=R.newRoom('high');
  for(const [side,presetId] of [['A',red?707674:703595],['B',bRed?707674:703595]])
    R.applyCommand(r,{type:'loadBand',side,presetId});
  const pick=id=>r.state.reserve.find(m=>m.id===id);
  const attacker=pick('a'+a),target=pick('b'+b);
  Object.assign(attacker,{x:5,y:5,z:0});
  Object.assign(target,{x:10,y:5,z:0});
  Object.assign(r.state,{models:[attacker,target],deploy:null,terrain:[],high:null});
  const send=(type,data={},face=4)=>R.applyCommand(r,{type,id:attacker.id,actor:'A',key:r.state.pending?.key,...data},()=>face);
  const start=()=>send('activate'),roll=n=>send('resolveRoll',{},n),p=()=>r.state.pending;
  const recover=(choice,data={})=>send('chooseRecovery',{choice,...data});
  const undo=()=>send('requestUndo',{actor:'shared',confirm:true});
  return {r,p,pick,attacker,target,send,start,roll,recover,undo,m:()=>r.state.models[0],v:()=>r.state.models[1]};
}
test('Box subtracts one die even through Ignore Armour, without suppressing Fire or granting cover',()=>{
  for(const ignore of [false,true]){
    const x=match(6,2);
    x.attacker.element='Fire';
    if(ignore)x.attacker.profiles.eq_grenades.profiles[0].traits.push('ignoreArmour');
    x.start();x.send('shoot',{target:'b2'});
    assert.equal(x.p().mod,x.attacker.ranged);
    x.roll(6);
    assert.equal(x.p().mod,0);
    assert.equal(x.p().adjust,ignore?0:-2);
    assert.deepEqual(x.p().elements,['Fire']);
    assert.equal(x.p().modifiers.filter(m=>m.source.effect==='ballisticBox').length,1);
    x.send('chooseInjurySpend');x.roll(1);
    assert.equal(x.v().blood,ignore?2:1);
    x.undo();assert.equal(x.v().blood,0);
  }
  const ordinary=match(11,2);ordinary.start();ordinary.send('shoot',{target:'b2'});ordinary.roll(4);
  assert.equal(ordinary.p().mod,0);assert.equal(ordinary.p().adjust,-2);
});
test('Helmet cancels only extra Shrapnel Blood; shield and armour apply once',()=>{
  for(const [id,red,armour,shrapnel] of [[5,true,0,false],[4,false,2,true]]){
    const x=match(6,id,true,red);x.start();x.send('shoot',{target:x.target.id});x.roll(4);
    assert.equal(x.p().mod,0);assert.equal(x.p().adjust,-armour||0);
    assert.equal(x.p().elements.includes('Shrapnel'),shrapnel);
  }
});
test('Absolute Faith skips opponent Blood only on ranged success and preserves both injury spends',()=>{
  const x=match(5,4);x.attacker.blood=2;x.attacker.blessing=1;
  x.target.blood=2;x.target.blessing=1;x.start();
  x.send('aim');assert.equal(x.p().stage,'opponentBlood');x.send('cancelRoll');
  x.send('shoot',{target:'b4'});
  assert.equal(x.p().stage,'roll');
  assert.throws(()=>x.send('chooseBlood',{actor:'B',blood:1}));
  x.send('resolveRoll',{blessing:1});assert.equal(x.m().blood,2);assert.equal(x.m().blessing,0);
  assert.throws(()=>x.send('chooseInjurySpend',{actor:'B',blood:1}));
  assert.throws(()=>x.send('chooseInjurySpend',{blood:3}));
  x.send('chooseInjurySpend',{blood:2});
  assert.throws(()=>x.send('chooseInjuryBlessing',{blessing:1}));
  assert.throws(()=>x.send('chooseInjuryBlessing',{actor:'B',blessing:2}));
  x.send('chooseInjuryBlessing',{actor:'B',blessing:1});x.roll(1);
  assert.equal(x.r.state.lastRoll.mod,1);
  x.undo();assert.equal(x.m().blessing,1);assert.equal(x.v().blood,2);assert.equal(x.v().blessing,1);
});
test('Regenerate is optional before actions, bounded, once per activation and grouped with Undo',()=>{
  for(const initial of [0,5,6]){
    const x=match(5,1,false);x.attacker.blood=2;x.attacker.blessing=initial;
    x.start();assert.equal(x.p().stage,'regenerate');
    assert.throws(()=>x.send('end'));
    for(const bad of [{actor:'B'},{key:'old'},{id:'b1'},{choice:'stand'}])
      assert.throws(()=>x.recover('remove',bad));
    x.recover('remove');assert.equal(x.m().blood,1);assert.equal(x.m().blessing,Math.min(initial+1,6));
    assert.throws(()=>x.recover('remove'));x.undo();
    assert.equal(x.r.state.active,null);assert.equal(x.m().blood,2);assert.equal(x.m().blessing,initial);
    x.start();x.recover('skip');assert.equal(x.m().blood,2);
    x.send('end');x.send('turn');x.start();assert.equal(x.p().stage,'regenerate');
  }
  const healthy=match(5,1,false);healthy.start();assert.equal(healthy.p(),null);
});
test('Laying On Hands is ordinary and healing a Nun does not trigger Stigmata',()=>{
  for(const [face,remaining] of [[1,3],[4,2],[6,0]]){
    const x=match(1,5,false,false);x.target.side='A';x.target.blood=3;
    x.target.x=x.attacker.x+x.attacker.r+x.target.r+6;
    x.start();x.send('special',{name:'Laying On Hands',target:'b5'});x.roll(face);
    assert.equal(x.v().blood,remaining);assert.equal(x.v().blessing,0);assert.equal(x.r.state.active,'a1');
    assert.throws(()=>x.send('special',{name:'Laying On Hands',target:'b5'}));
  }
});
test('Treat selects only one post-roll benefit, includes Down without Blood, validates ownership, distance and failure',()=>{
  for(const choice of ['stand','remove','skip']){
    const x=match(10,4);x.target.status='Down';x.target.blood=1;
    const action=()=>x.send('special',{name:'Medi-Kit',target:'b4'});
    x.target.x=x.attacker.x+x.attacker.r+x.target.r+1;
    x.start();assert.throws(action);
    x.v().side='A';x.v().x+=.001;assert.throws(action);x.v().x-=.001;
    action();x.roll(6);assert.equal(x.p().stage,'treat');
    for(const bad of [{actor:'B'},{key:'stale'},{target:'a10'}])assert.throws(()=>x.recover(choice,bad));
    x.recover(choice);assert.equal(x.v().status,choice==='stand'?'Ready':'Down');
    assert.equal(x.v().blood,choice==='remove'?0:1);
    assert.throws(action);x.undo();x.v().blood=0;
    action();x.roll(4);assert.throws(()=>x.recover('remove'));x.recover('stand');
    x.undo();action();x.roll(1);assert.equal(x.r.state.active,null);assert.equal(x.v().status,'Down');
  }
});
test('Fear is a single melee penalty; intrinsic immunity and a live Cleric aura prevent it',()=>{
  const x=match(6,2,true,false);x.target.x=7;
  x.start();const fight=()=>x.send('fight',{target:'b2',weapon:0});
  fight();assert.equal(x.p().mod,x.attacker.melee-1);x.send('cancelRoll');
  const cleric=x.pick('a11');Object.assign(cleric,{x:5,y:5+8+x.m().r+cleric.r,z:0});
  x.r.state.models.push(cleric);fight();assert.equal(x.p().mod,x.attacker.melee);x.send('cancelRoll');
  x.r.state.models[2].y+=.001;assert.ok(G.fearPenalty(x.m(),x.v(),x.r.state));
  x.r.state.models[2].status='Out';x.r.state.models[2].y=8;assert.ok(G.fearPenalty(x.m(),x.v(),x.r.state));
  assert.equal(G.fearPenalty(x.v(),x.v(),x.r.state),false);
  assert.equal(G.fearPenalty(cleric,x.v(),x.r.state),false);
});
test('Manifold Blessings and Negate Mined stay outside executable combat choices',()=>{
  assert.match(G.glossary.lookup('Manifold Blessings').description,/metadata/);
  assert.equal(catalog.keywords.find(x=>x.id==='kw_negate_kw_mined').status,'metadata');
  const x=match(2,1);x.start();
  for(const name of ['Manifold Blessings','Negate Mined'])assert.throws(()=>x.send('special',{name}));
});

test('Laying On Hands targets self, clamps a critical heal and rejects enemies and distant allies',()=>{
  const x=match(1,2,false);
  x.attacker.blood=2;x.start();
  const use=target=>x.send('special',{name:'Laying On Hands',target});
  assert.throws(()=>use('b2'));
  x.v().side='A';x.v().x=x.m().x+x.m().r+x.v().r+6.001;
  assert.throws(()=>use('b2'));
  use('a1');x.send('chooseBlood',{actor:'B',blood:0});x.roll(6);
  assert.equal(x.m().blood,0);x.undo();assert.equal(x.m().blood,2);
});
test('Tough replaces only the first Out on an already Down model, independently of other models and Undo',()=>{
  const x=match(11,1);
  x.target.status='Down';x.target.blood=1;
  const other=x.pick('b2');
  Object.assign(other,{x:12,y:12,z:0,tough:true});
  x.r.state.models.push(other);
  x.start();
  const injure=()=>{
    x.send('shoot',{target:'b1'});x.roll(6);
    x.send('chooseInjurySpend');x.roll(6);
    x.send('closeInjury',{key:x.r.state.injuryReview.key});
  };
  injure();
  assert.deepEqual([x.v().status,x.v().blood,x.v().toughUsed],['Down',3,true]);
  assert.equal(x.r.state.models[2].toughUsed,false);
  x.send('end');x.send('turn');x.start();injure();
  assert.equal(x.v().status,'Out');
  x.undo();assert.equal(x.v().status,'Down');assert.ok(x.v().toughUsed);
});
test('a second armour source cannot double the Box reduction, and the six-marker cap survives elemental damage',()=>{
  const x=match(6,2);
  const box=x.target.equipment.find(e=>e.id==='eq_engineerbodyarmour');
  x.target.equipment.push({...box,instanceId:box.instanceId+'-duplicate'});
  x.attacker.element='Fire';x.target.blood=6;
  x.start();x.send('shoot',{target:'b2'});x.roll(4);
  assert.equal(x.p().mod,-1);assert.equal(x.p().adjust,-2);
  x.send('chooseInjurySpend');x.roll(2);assert.equal(x.v().blood,6);
});
