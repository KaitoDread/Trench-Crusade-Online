'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/room.cjs'),G=require('../public/geometry.js');

// Catalog bases on flat terrain. Both seats use Red Brigade to test faction rules in isolation.
function match(){
  const r=R.newRoom('high'),s=()=>r.state,p=()=>s().pending;
  const send=(type,args={},die=4)=>R.applyCommand(r,{type,actor:'A',key:p()?.key,...args},()=>die);
  for(const side of ['A','B'])send('loadBand',{side,actor:side,presetId:709601});
  const unit=id=>s().models.find(m=>m.id===id);
  const undo=()=>send('requestUndo',{actor:'shared',confirm:true});
  return {s,p,send,unit,undo};
}
test('Both owners lock disjoint pairs before Wear, spend exactly four markers each and undo one choice',()=>{
  const {s,p,send,unit}=match();
  const terrain=s().terrain;
  s().terrain=[];
  for(let i=1;i<=11;i++)for(const actor of ['A','B'])
    send('deploy',{actor,id:actor.toLowerCase()+i,x:actor==='A'?3:45,y:i*3});
  s().terrain=terrain;
  while(p()?.kind==='effectChoice'){
    const actor=p().rollerSide;
    send('chooseEffect',{actor,choice:actor.toLowerCase()+(p().source.effect==='loyalHound'?2:1)});
  }
  assert.equal(p().kind,'fireteams');
  assert.throws(()=>send('priority',{side:'A',objective:'hill1'}));
  const pair=(first,second,actor='A')=>send('pairTeam',{first,second,actor});
  for(const ids of [['a1','b3'],['a1','a1'],['a1','a2'],['a8','a3'],['a1','a3','B']])assert.throws(()=>pair(...ids));
  pair('a1','a3');assert.throws(()=>pair('a3','a5'));
  pair('a4','a5');assert.equal(p().rollerSide,'B');
  assert.throws(()=>pair('a6','a7'));
  send('finishTeams',{actor:'B'});
  assert.equal(unit('a2').houndPartner,'a8');
  assert.equal(unit('a1').fireteamPartner,'a3');
  assert.equal(unit('a5').fireteamPartner,'a4');
  for(const actor of ['A','B']){
    const id=actor.toLowerCase();
    assert.equal(p().ducats,999);assert.equal(p().remaining,4);
    assert.throws(()=>send('activate',{actor,id:id+1}));
    const assign=choice=>send('assignWear',{actor,choice});
    assert.throws(()=>assign(actor==='A'?'b1':'a1'));
    assert.throws(()=>send('assignWear',{actor:actor==='A'?'B':'A',choice:id+1}));
    assign(id+1);assert.throws(()=>assign(id+1));
    const key=p().key;assign(id+2);
    send('requestUndo',{actor});send('confirmUndo',{actor:actor==='A'?'B':'A'});
    assert.equal(unit(id+2).blood,0);assert.equal(p().remaining,3);
    assert.throws(()=>send('assignWear',{actor,key,choice:id+2}));
    for(const i of [2,3,4])assign(id+i);
    assert.equal(s().models.filter(m=>m.side===actor).reduce((n,m)=>n+m.blood,0),4);
  }
  assert.equal(p(),null);assert.equal(s().setupQueue,undefined);
  assert.throws(()=>pair('a6','a7'));assert.throws(()=>send('assignWear',{choice:'a6'}));
  send('priority',{side:'A',objective:'hill1'});
});
test('Wear uses deployed cost and allows seconds only once all eligible models have received one',()=>{
  const {s,p,send,unit}=match();
  s().terrain=[];
  send('deploy',{id:'a1',x:3,y:3});
  send('deploy',{actor:'B',id:'b9',x:45,y:3});
  send('deploy',{id:'a3',x:3,y:7});
  // A high-cost custom roster with only two recipients.
  unit('a1').cost=497;
  send('finishDeployment',{actor:'B'});send('finishDeployment');
  send('finishTeams');assert.equal(p().remaining,3);
  send('assignWear',{choice:'a1'});assert.throws(()=>send('assignWear',{choice:'a1'}));
  send('assignWear',{choice:'a3'});send('assignWear',{choice:'a1'});
  assert.equal(unit('a1').blood,2);assert.equal(p(),null);
});
function duel(){
  const x=match(),{s,send,unit}=x;
  s().models=s().reserve.filter(m=>['a9','a6','b9','b11','a2'].includes(m.id));
  Object.assign(s(),{terrain:[],reserve:[],deploy:null,high:null});
  for(const [id,X,y] of [['a9',8,8],['a6',8,11],['b9',13,8],['b11',13,10],['a2',5,14]])
    Object.assign(unit(id),{x:X,y,z:0});
  unit('a9').fireteamPartner='a6';unit('a6').fireteamPartner='a9';
  const act=(type,args={},die=4)=>send(type,{id:s().active,...args},die);
  const shoot=(target='b9',die=4)=>{
    const m=unit(s().active),w=G.loadout(m).find(w=>!w.blastIn);
    act('shoot',{weaponId:w.instanceId,target});act('resolveRoll',{},die);
  };
  return {...x,act,shoot};
}
test('Other teammate hit enables repeated standing Bloodbaths and undo restores markers and history',()=>{
  const {s,p,act,shoot,unit,undo}=duel();
  Object.assign(unit('b9'),{blood:6,armour:2});
  act('activate',{id:'a9',joint:true});shoot();
  assert.equal(G.bathPrice(unit('b9'),p()),6);
  act('manualInjury');act('switchPartner');
  for(const balance of [3,0]){
    shoot();assert.equal(p().concentrated,true);assert.equal(unit('b9').status,'Ready');
    assert.throws(()=>act('chooseInjurySpend',{actor:'B',bloodbath:true}));
    act('chooseInjurySpend',{bloodbath:true});
    assert.equal(p().bathCost,3);assert.equal(unit('b9').blood,balance);
    act('resolveRoll',{},1);act('closeInjury',{key:s().injuryReview.key});
  }
  undo();assert.equal(unit('b9').blood,3);assert.deepEqual(s().jointActivation.hits.a9,['b9']);
  act('end');assert.equal(s().jointActivation,undefined);
  assert.ok(unit('a9').activated&&unit('a6').activated);
  act('turn');act('activate',{id:'a6',joint:true});shoot();
  assert.equal(p().concentrated,false);assert.throws(()=>act('chooseInjurySpend',{bloodbath:true}));
});
test('A miss, different target, same shooter or separate activation gives no discount',()=>{
  for(const mode of ['miss','different','same','separate']){
    const {act,shoot,p}=duel();
    act('activate',{id:mode==='same'?'a6':'a9',joint:mode!=='separate'});
    shoot(mode==='different'?'b11':'b9',mode==='miss'?1:4);
    if(p())act('manualInjury');
    if(mode==='separate'){
      assert.throws(()=>act('switchPartner'));act('end');
      assert.throws(()=>act('activate',{id:'a6',joint:true}));
      act('activate',{id:'a6'});
    }else if(mode!=='same')act('switchPartner');
    shoot();assert.equal(p().concentrated,false,mode);
  }
});
test('Risky failure by either member ends both, reset and grouped undo restore the pair',()=>{
  for(const start of ['a9','a6']){
    const {act,s,unit,undo}=duel();
    assert.throws(()=>act('activate',{id:'a2',joint:true}));
    act('activate',{id:start,joint:true});
    assert.throws(()=>act('switchPartner',{actor:'B'}));
    act('switchPartner');act('dash');act('resolveRoll',{},1);
    assert.equal(s().active,null);assert.ok(unit('a9').activated&&unit('a6').activated);
    undo();assert.ok(s().jointActivation);assert.ok(!unit('a9').activated&&!unit('a6').activated);
    act('status',{id:start,status:'Down'});assert.equal(s().active,null);
  }
});
test('No Retreat rejects voluntary and spoofed forced exits but permits a Bell displacement',()=>{
  const {act,unit,s,p}=duel();
  Object.assign(unit('a2'),{x:11,y:8});
  act('activate',{actor:'B',id:'b9'});
  assert.throws(()=>act('disengage',{actor:'B',x:16,y:8,forced:true}),/No Retreat/);
  act('end',{actor:'B'});act('activate',{id:'a2'});
  act('fight',{weapon:1,target:'b9'});act('resolveRoll',{},1);
  act('fight',{weapon:0,target:'b9'});act('resolveRoll');act('resolveRoll',{},6);
  act('directSorrow',{points:[{x:16,y:8}]});assert.equal(p().stage,'strikeChoice');
  act('freeStrike',{weapon:1});act('resolveRoll',{},1);
  assert.equal(unit('b9').x,16);assert.equal(s().active,'a2');
});

test('A ranged hit qualifies a teammate’s melee strike and cancels cleanly with Undo',()=>{
  const {act,unit,s,p,shoot,undo}=duel();
  const bell=unit('a2'),shooter=unit('a9');
  delete unit('a6').fireteamPartner;
  shooter.fireteamPartner=bell.id;bell.fireteamPartner=shooter.id;
  unit('b9').blood=3;
  act('activate',{id:'a9',joint:true});shoot();act('manualInjury');
  act('switchPartner');act('charge',{target:'b9'});act('resolveRoll',{},6);
  act('fight',{target:'b9',weapon:1});act('resolveRoll');
  assert.equal(p().concentrated,true);
  act('chooseInjurySpend',{bloodbath:true});
  assert.equal(unit('b9').blood,0);
  undo();assert.equal(unit('b9').blood,3);
  assert.deepEqual(s().jointActivation.hits,{a9:['b9']});
  act('end');assert.ok(!s().jointActivation);
});
