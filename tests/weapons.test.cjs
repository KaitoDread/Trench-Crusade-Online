'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/room.cjs'),G=require('../public/geometry.js');
const catalog=require('../data/index.cjs');

// Empty board, level bases, attacker A at (8,8), B at (13,8); no markers.
function battle(n,presetId=707674){
  const room=R.newRoom('high');
  R.applyCommand(room,{type:'loadBand',side:'A',presetId});
  R.applyCommand(room,{type:'loadBand',side:'B',presetId:'say'});
  const state=room.state;
  const a=state.reserve.find(x=>x.id==='a'+n);
  const b=state.reserve.find(x=>x.id==='b1');
  Object.assign(a,{x:8,y:8,z:0});
  Object.assign(b,{x:13,y:8,z:0,armour:2,abilities:[],kit:[],tough:false});
  Object.assign(state,{models:[a,b,{...b,id:'b2',y:11}],terrain:[],deploy:null,high:null,active:a.id});
  const send=(type,data={},face=4)=>R.applyCommand(room,{type,actor:'A',id:a.id,key:room.state.pending?.key,...data},()=>face);
  const shoot=(i=0,target='b1')=>send('shoot',{target,weaponId:G.loadout(room.state.models[0])[i]?.instanceId});
  const roll=face=>send('resolveRoll',{},face);
  const fight=i=>send('fight',{target:'b1',weapon:i});
  const undo=()=>send('requestUndo',{actor:'shared',confirm:true});
  return {room,a,b,send,shoot,roll,fight,undo,p:()=>room.state.pending,m:()=>room.state.models[0]};
}

test('Engineer selects an instance, cancels cleanly and interleaves exactly two SMG actions',()=>{
  const {send,shoot,roll,m,p}=battle(2);
  assert.throws(()=>send('shoot',{target:'b1',weaponId:'fake'}));
  assert.throws(()=>send('shoot',{target:'b1',actor:'B'}));
  shoot(1);
  assert.equal(p().profile.name,'Satchel Charge');
  send('cancelRoll');
  assert.equal(m().consumed,undefined);
  shoot();roll(2);
  assert.equal(m().volley,undefined);
  send('move',{action:'Move',points:[{x:8,y:7}]});
  assert.throws(()=>shoot(1));
  shoot();roll(2);
  assert.throws(()=>shoot());
});
test('Aim and Focused Fire enforce one target, grant both bonuses and undo the entire volley',()=>{
  const {send,shoot,roll,p,undo,m}=battle(5);
  send('aim');assert.equal(p().mod,2);roll(4);
  assert.throws(()=>send('aim'));
  shoot();assert.equal(p().mod,4);roll(1);
  assert.throws(()=>shoot(0,'b2'));
  shoot();send('cancelRoll');shoot();assert.equal(p().mod,4);roll(1);
  assert.throws(()=>shoot());
  undo();assert.deepEqual(m().spent,['Aim']);
  send('end');assert.ok(!m().aimed);
  const failed=battle(5);
  failed.send('aim');failed.roll(2);assert.equal(failed.room.state.active,null);
});
test('Gunslinger uses two distinct consecutive pistol actions, each with two attacks and its own group',()=>{
  const {shoot,roll,m,room}=battle(1);
  room.state.models[2].y=16;
  shoot();roll(2);
  assert.throws(()=>shoot(1));
  assert.throws(()=>shoot(0,'b2'));
  shoot();roll(2);assert.throws(()=>shoot(0));
  shoot(1,'b2');roll(2);shoot(1,'b2');roll(2);
  assert.equal(m().shootCount,2);assert.throws(()=>shoot(0));
  const other=battle(1);
  other.shoot();other.roll(2);other.send('stopShooting');
  other.send('move',{action:'Move',points:[{x:8,y:7}]});
  assert.throws(()=>other.shoot(1));
});
test('duplicate clubs are separate; pistol substitution uses one attack with no Gunslinger off-hand penalty',()=>{
  const x=battle(6);x.b.x=9.5;
  x.fight(0);x.roll(1);assert.throws(()=>x.fight(0));
  x.fight(1);assert.equal(x.p().mod,x.a.melee-1);x.roll(1);
  assert.throws(()=>x.fight(0));
  const y=battle(1);y.b.x=9.5;
  y.fight(0);y.roll(1);y.fight(1);
  assert.equal(y.p().mod,y.a.ranged);y.roll(1);assert.ok(!y.m().volley);
});
test('Dangerous grants Blood on a critical hit; the hammer ignores armour and retains its extra injury dice',()=>{
  const x=battle(1,'pacific7');x.b.x=9.7;
  const hammer=G.loadout(x.a,true).findIndex(w=>w.id==='eq_antitankhammer');
  x.fight(hammer);x.roll(6);
  assert.equal(x.m().blood,1);assert.equal(x.p().adjust,0);assert.equal(x.p().mod,3);
  x.undo();x.fight(hammer);x.roll(1);assert.equal(x.room.state.active,null);
});
test('Wheel is Deadly and Risky, mace is a distinct second attack',()=>{
  const x=battle(3,703595);x.b.x=10.2;
  const wheel=G.loadout(x.a,true).findIndex(w=>w.id==='eq_catherinewheel');
  x.fight(wheel);assert.equal(x.p().mod,x.a.melee+1);x.roll(4);
  x.send('chooseInjurySpend');assert.equal(x.p().deadly,true);
  x.roll(1);assert.equal(x.room.state.lastRoll.keptCount,3);
  x.send('closeInjury',{key:x.room.state.injuryReview.key});
  x.fight(1-wheel);x.roll(1);assert.equal(x.room.state.active,null);
});
test('shotgun changes injury dice at half range; flame bypasses Success and armour; War-Cross ignores long range',()=>{
  const x=battle(3);x.b.x=x.a.x+x.a.r+x.b.r+6;
  x.shoot();const mod=x.p().mod;x.roll(4);assert.equal(x.p().mod,2);
  x.undo();x.room.state.models[1].x+=.01;x.shoot();assert.equal(x.p().mod,mod);
  x.roll(4);assert.equal(x.p().mod,0);
  const y=battle(8);y.shoot();
  assert.equal(y.p().stage,'injurySpend');assert.equal(y.p().mod,-1);
  assert.equal(y.p().adjust,0);assert.deepEqual(y.p().elements,['Fire']);
  const z=battle(7,'pacific7');z.b.x=15;z.shoot();assert.equal(z.p().mod,z.a.ranged);
  z.send('cancelRoll');z.room.state.models[1].x=20;assert.throws(()=>z.shoot());
});
test('satchel consumes on miss, opponent controls scatter, stale and invalid choices fail, undo restores kit',()=>{
  const x=battle(2);x.shoot(1);x.roll(2);
  assert.equal(x.p().distance,3);assert.equal(x.m().consumed.length,1);
  const choice={angle:90,z:0,actor:'B'};
  for(const invalid of [{actor:'A'},{key:'stale'},{z:3},{angle:900}])
    assert.throws(()=>x.send('scatter',{...choice,...invalid}));
  x.send('scatter',choice);assert.equal(x.p().adjust,0);
  while(x.p())x.send('manualInjury');
  assert.equal(G.loadout(x.m()).length,1);
  x.undo();assert.equal(G.loadout(x.m()).length,2);
});
test('frag blast queues individual injuries, critical only on primary, fumble hits attacker',()=>{
  const x=battle(6);x.room.state.models[2].y=10;
  x.shoot();x.roll(6);assert.equal(x.p().mod,1);x.send('manualInjury');
  assert.equal(x.p().target,'b2');assert.equal(x.p().mod,0);
  x.send('manualInjury');x.undo();x.shoot();x.roll(1);
  assert.equal(x.p().target,x.a.id);
  const y=battle(4,703595);y.shoot();y.roll(6);
  assert.equal(y.p().adjust,0);assert.deepEqual(y.p().elements,['Fire']);
});

// Replace one loadout through the same builder resolver used by the browser.
function withWeapons(...ids){
  const b=require('../public/builder.js')(catalog);
  const preset=catalog.presets[0],draft={version:2,name:preset.name,variant:preset.variant,
    faction:b.defs.get(preset.variant).faction,units:preset.units.map(b.fromSample)};
  draft.units[7].equipment=ids.map(id=>({id:'eq_'+id,quantity:1}));
  const r=R.newRoom('high');
  R.applyCommand(r,{type:'loadBand',side:'A',builder:draft});
  const x=battle(8);
  Object.assign(x.a,r.state.reserve.find(m=>m.id==='a8'),{x:8,y:8,z:0});
  return x;
}
test('Machine Gun uses three attacks then Reload, including early stop and manual final injury',()=>{
  const x=withWeapons('machinegun');
  x.shoot();x.roll(1);
  assert.throws(()=>x.send('move',{action:'Move',points:[{x:7,y:8}]}));
  x.send('stopShooting');assert.equal(x.room.state.active,null);x.undo();
  for(let i=0;i<3;i++){x.shoot();x.roll(i===2?4:1);}
  assert.equal(x.room.state.active,x.a.id);x.send('manualInjury');assert.equal(x.room.state.active,null);
  x.undo();assert.deepEqual(x.m().spent,[]);
});
test('Heavy caps charge without rolling and blocks firing in both directions, even on miss',()=>{
  const x=withWeapons('heavyshotgun');
  assert.ok(G.capped(x.a));x.send('charge',{target:'b1'});
  assert.equal(x.p(),null);assert.ok(x.m().spent.includes('Charge'));
  assert.throws(()=>x.send('shoot',{target:'b1',override:true}),/Heavy/);
  x.undo();x.shoot();x.roll(1);
  for(const type of ['charge','move','dash','disengage'])assert.throws(()=>x.send(type,{target:'b1'}),/Heavy/);
  const y=withWeapons('heavyshotgun');y.b.x=18;
  assert.throws(()=>y.send('charge',{target:'b1'}));
  assert.ok(!G.capped(battle(2).a));assert.ok(!G.capped(battle(7).a));assert.ok(!G.capped(battle(3).a));
});
test('Pistol without Gunslinger lacks Assault; legal free strike is a single ranged substitution',()=>{
  const x=withWeapons('pistolrevolver');
  x.a.spent=['Charge'];assert.throws(()=>x.shoot(),/Assault/);
  x.a.spent=[];x.b.x=9.5;
  x.room.state.active=x.b.id;
  x.send('disengage',{id:x.b.id,actor:'B',x:14,y:8});
  assert.equal(x.p().stage,'strikeChoice');
  x.send('freeStrike',{weapon:0});assert.equal(x.p().mod,x.a.ranged);
  x.roll(1);assert.equal(x.p(),null);assert.ok(!x.m().volley);
});
test('Unwieldy loses only its own hit bonus off hand; Despatch checks Down separately',()=>{
  const x=withWeapons('misericordia','scourgewhipflail');
  x.b.x=9.5;x.b.status='Down';
  x.fight(0);x.roll(4);assert.equal(x.p().adjust,0);
  x.send('manualInjury');x.fight(1);assert.equal(x.p().mod,x.a.melee-1);
  const y=withWeapons('misericordia','scourgewhipflail');
  y.b.x=9.5;y.fight(1);assert.equal(y.p().mod,y.a.melee+1);
  y.roll(1);y.fight(0);y.roll(4);assert.equal(y.p().adjust,-2);
});
test('Blast includes friendly splash beyond radius and checks elevation, visibility and base edge',()=>{
  const x=battle(6),s=x.room.state;
  const edge={...x.b,id:'edge',x:15.5,r:.5},ally={...edge,id:'ally',side:'A',x:17};
  s.models=[x.a,x.b,edge,ally];
  const ids=()=>G.blastTargets(s,x.a,x.b,2).map(m=>m.id);
  assert.deepEqual(ids(),['b1','edge','ally']);
  edge.z=3;assert.deepEqual(ids(),['b1']);
  edge.z=0;s.terrain=[{kind:'wall',x:14,y:6,w:.5,h:4,z:9,opaque:true,solid:true}];
  assert.deepEqual(ids(),['b1']);
});
test('Fixed Bayonets requires a lug and remains cumbersome when attached',()=>{
  const x=withWeapons('boltactionrifle','bayonet');
  assert.equal(G.loadout(x.a,true)[0].hands,2);
  const y=withWeapons('automaticrifle','bayonet');
  assert.deepEqual(G.loadout(y.a,true),[]);
});

test('cancelled intervening check preserves Gunslinger and automatic follow-up rights',()=>{
  const x=battle(1);
  x.shoot();x.roll(1);
  x.send('manualCheck',{label:'Optional'});x.send('cancelRoll');
  assert.equal(x.m().volley.length,1);
  x.shoot();x.roll(1);
  x.send('manualCheck',{label:'Optional'});x.send('cancelRoll');
  x.shoot(1);assert.equal(x.p().profile.instanceId,x.a.equipment[1].instanceId);
});
test('gun and grenade share the action limit, and a spent satchel stays consumed across turns',()=>{
  const x=battle(11);
  x.shoot(1);x.roll(2);
  assert.throws(()=>x.shoot(0));
  const y=battle(2);y.shoot(1);y.roll(4);
  while(y.p())y.send('manualInjury');
  y.send('end');y.send('turn');
  assert.deepEqual(G.loadout(y.m()).map(w=>w.id),['eq_submachinegun']);
});

function brigade(n,target=9){
  const room=R.newRoom('high');
  for(const side of ['A','B'])R.applyCommand(room,{type:'loadBand',side,presetId:709601});
  const s=room.state,a=s.reserve.find(x=>x.id==='a'+n),b=s.reserve.find(x=>x.id==='b'+target);
  Object.assign(a,{x:8,y:8,z:0});Object.assign(b,{x:13,y:8,z:0});
  Object.assign(s,{models:[a,b],reserve:[],terrain:[],deploy:null,high:null});
  const send=(type,data={},face=4)=>R.applyCommand(room,{type,actor:'A',id:a.id,key:room.state.pending?.key,...data},()=>face);
  const roll=face=>send('resolveRoll',{},face);
  const undo=()=>send('requestUndo',{actor:'shared',confirm:true});
  return {room,a,b,send,roll,undo,p:()=>room.state.pending};
}

test('Bull’s Eye ignores armour on critical success only and Steadfast replaces table Down',()=>{
  for(const critical of [false,true]){
    const x=brigade(3,4);
    x.send('activate');x.send('shoot',{target:x.b.id});x.roll(critical?6:4);
    assert.equal(x.p().adjust,critical?0:-3);
    x.send('chooseInjurySpend');x.roll(critical?4:5);
    assert.equal(x.room.state.lastRoll.appliedResult,'Minor hit');
    assert.equal(x.room.state.models[1].status,'Ready');
    assert.equal(x.room.state.models[1].blood,1);
    x.undo();assert.equal(x.room.state.models[1].blood,0);
  }
});

test('Bulky uses D3 for preview and resolution, including minimum and maximum',()=>{
  for(const face of [1,6]){
    const x=brigade(4);
    x.b.x=20.5;x.send('activate');
    assert.equal(G.needed(x.a,x.b,x.room.state,'safe'),null);
    assert.throws(()=>x.send('charge',{target:x.b.id}));
    x.send('place',{actor:'B',id:x.b.id,x:18,y:8});
    x.send('charge',{target:x.b.id});x.roll(face);
    assert.equal(x.room.state.lastRoll.total,face===1?1:3);
  }
});

test('Companion Agile modifies Dash once and Strength Through Pain protects Fight only',()=>{
  const x=brigade(8);x.send('activate');x.send('dash');assert.equal(x.p().mod,1);
  const y=brigade(2);y.a.blood=3;y.b.x=10;y.send('activate');
  y.send('fight',{weapon:1,target:y.b.id});
  assert.equal(y.p().mod,4);assert.equal(y.p().stage,'roll');
  assert.throws(()=>y.send('chooseBlood',{actor:'B',blood:1}));
  y.send('cancelRoll');y.send('dash');assert.equal(y.p().stage,'opponentBlood');
});

test('Harness remembers passing a friendly dog, uses the carrier instance and resets on end',()=>{
  const x=brigade(9),s=x.room.state;
  const dog=brigade(8).a,grenadier=brigade(7).a;
  const frag=grenadier.equipment.find(e=>e.id==='eq_grenades');
  dog.equipment.push(frag);dog.profiles[frag.id]=grenadier.profiles[frag.id];
  Object.assign(dog,{x:11,y:10});s.models.push(dog);x.b.x=19;
  x.send('activate');
  const guns=()=>G.loadout(x.room.state.models[0],false,x.room.state);
  assert.equal(guns().length,1);assert.equal(G.loadout(dog).length,0);
  assert.throws(()=>x.send('shoot',{target:x.b.id,weaponId:frag.instanceId}));
  x.send('move',{action:'Move',points:[{x:14,y:8}]});
  assert.equal(guns()[1].carrier,dog.id);
  x.send('shoot',{target:x.b.id,weaponId:frag.instanceId});
  assert.equal(x.p().profile.carrier,dog.id);
  x.send('cancelRoll');x.send('end');assert.equal(guns().length,1);
});

test('Bell is only available off-hand and hits never open injury spending',()=>{
  const x=brigade(2);x.b.x=10;x.send('activate');
  const fight=weapon=>x.send('fight',{target:x.b.id,weapon});
  assert.throws(()=>fight(0),/unused/);
  fight(1);x.roll(1);fight(0);assert.equal(x.p().mod,0);x.roll(6);
  assert.equal(x.p().kind,'sorrow');
  assert.throws(()=>x.send('resolveRoll',{actor:'B'}));
  assert.throws(()=>x.send('cancelRoll'));
  x.roll(6);assert.equal(x.room.state.lastRoll.total,3);
  assert.equal(x.room.state.models[1].blood,0);
  assert.throws(()=>x.send('directSorrow',{actor:'B',points:[{x:13,y:8}]}));
  assert.throws(()=>x.send('directSorrow',{key:'stale',points:[{x:13,y:8}]}));
  x.send('directSorrow',{points:[{x:13,y:8}]});
  assert.equal(x.p().stage,'strikeChoice');
  assert.throws(()=>x.send('freeStrike',{weapon:0}),/off-hand/);
  x.send('freeStrike',{weapon:1});x.roll(1);
  assert.equal(x.room.state.models[1].x,13);
  x.undo();assert.equal(x.room.state.models[0].offhand,true);
});

test('Glory Hounds credits dog deeds separately from VP and rolls back with Undo',()=>{
  const x=brigade(8);
  const score=deed=>x.send('score',{side:'A',deed,performer:x.a.id});
  assert.throws(()=>x.send('score',{side:'B',deed:0,performer:x.a.id}));
  assert.throws(()=>x.send('score',{side:'A',deed:0,performer:x.b.id}));
  score(0);score(1);score(2);
  assert.equal(G.dogGlory(x.room.state,'A'),5);
  assert.equal(x.room.state.scores.A.points,0);
  x.undo();assert.equal(G.dogGlory(x.room.state,'A'),4);
  score(1);assert.equal(G.dogGlory(x.room.state,'A'),2);
});

test('Teeth and Claws works without a weapon and dog recruitment cannot exceed the rest',()=>{
  const b=require('../public/builder.js')(catalog),p=catalog.presets.find(x=>x.id==='execute');
  const dog=b.fromSample(p.units[7]);dog.equipment=[];
  const draft={version:2,variant:p.variant,faction:'antioch',name:'Pair',units:[dog]};
  assert.throws(()=>b.resolve(draft),/outnumber/);
  draft.units.push(b.fromSample(p.units[8]));
  const s=R.applyCommand(R.newRoom('high'),{type:'loadBand',side:'A',builder:draft});
  const attacks=G.loadout(s.reserve.find(m=>m.id==='a1'),true);
  assert.deepEqual(attacks.map(w=>w.name),['Teeth and Claws']);
});

test('Bell forces the defender to climb, and failure leaves the attacker active',()=>{
  for(const face of [1,6]){
    const x=brigade(2);
    x.b.x=10;
    x.room.state.terrain=[{id:'high',kind:'platform',x:10+x.b.r,y:5,w:5,h:6,z:3}];
    x.send('activate');
    for(const weapon of [1,0]){
      x.send('fight',{target:x.b.id,weapon});x.roll(weapon?1:4);
    }
    x.roll(6);x.send('directSorrow',{points:[{x:13,y:8}],cross:true});
    x.send('freeStrike',{skip:true});
    assert.equal(x.p().kind,'climb');
    assert.equal(x.p().rollerSide,'B');
    assert.throws(()=>x.roll(6));
    x.send('resolveRoll',{actor:'B'},face);
    assert.equal(x.room.state.active,x.a.id);
    assert.equal(x.room.state.models[1].z,face===6?3:0);
    assert.equal(x.room.state.models[1].activated,false);
    assert.equal(x.room.state.pending,null);
  }
});

test('Molotov uses shooter range, Fire, no splash, no consumption and the normal Shoot limit',()=>{
  const x=brigade(9),s=x.room.state,dog=brigade(8).a;
  const mol=catalog.weapons.find(w=>w.id==='eq_molotovcocktail');
  const weaponId='dog:mol';
  dog.equipment.push({id:mol.id,instanceId:weaponId});dog.profiles[mol.id]=mol;
  Object.assign(dog,{x:6,y:8});s.models.push(dog);x.b.x=14.9;
  x.send('activate');
  x.send('shoot',{target:x.b.id,weaponId});
  assert.equal(x.p().profile.range,6);
  x.roll(4);assert.equal(x.p().mod,-1);
  assert.deepEqual(x.p().elements,['Fire']);assert.equal(x.p().splash,undefined);
  x.send('chooseInjurySpend');x.roll(1);
  x.send('closeInjury',{key:x.room.state.injuryReview.key});
  assert.throws(()=>x.send('shoot',{target:x.b.id,weaponId}));
  assert.equal(x.room.state.models[2].consumed,undefined);
  x.send('end');x.send('activate',{id:dog.id});
  assert.throws(()=>x.send('shoot',{id:dog.id,target:x.b.id,weaponId,override:true}));
});

test('Fierce Loyalty and extra pairing use separate owner decisions and a shared activation end',()=>{
  const x=brigade(8),s=x.room.state,owner=brigade(9).a,mate=brigade(2).a;
  s.models.push(owner,mate);
  require('../src/effects.cjs').createHooks(catalog).deployment(s);
  const key=x.p().key;
  assert.throws(()=>x.send('chooseEffect',{choice:owner.id,actor:'B'}));
  assert.throws(()=>x.send('chooseEffect',{choice:x.b.id}));
  x.send('chooseEffect',{choice:owner.id});
  assert.throws(()=>x.send('chooseEffect',{choice:mate.id,key}));
  x.send('chooseEffect',{choice:mate.id});
  assert.equal(x.room.state.models[0].ownerId,owner.id);
  assert.equal(x.room.state.models[0].houndPartner,mate.id);
  x.send('activate',{joint:true});
  assert.throws(()=>x.send('switchPartner',{actor:'B'}));
  x.send('switchPartner');assert.equal(x.room.state.active,mate.id);
  x.send('end',{id:mate.id});
  assert.equal(x.room.state.models.filter(m=>m.activated).length,2);
  assert.equal(x.room.state.jointActivation,undefined);
  x.undo();assert.equal(x.room.state.active,mate.id);
  x.send('switchPartner',{id:mate.id});x.send('end');
  x.send('turn');x.send('activate');x.send('end');
  assert.equal(x.room.state.models.at(-1).activated,false);
});

test('Prisoner applies Mad Dash and Feeble Flailing once on separate actions',()=>{
  const x=battle(8,703595);
  x.send('dash');
  assert.equal(x.p().mod,1);
  x.send('cancelRoll');
  x.room.state.models[1].x=9.5;
  x.fight(0);
  assert.equal(x.p().mod,-2);
});

test('Polearm Block follows the specific charge through off-hand, end, reset and undo',()=>{
  for(const side of ['A','B']){
    const r=R.newRoom('high'),other=side==='A'?'B':'A';
    const a=r.state.reserve.find(m=>m.id==='b2'),v=r.state.reserve.find(m=>m.id==='a1');
    Object.assign(a,{side,x:8,y:8,z:0});Object.assign(v,{side:other,x:13,y:8,z:0});
    Object.assign(r.state,{deploy:null,high:null,terrain:[],models:[a,v],reserve:[],active:a.id});
    const send=(type,data={},face=4)=>R.applyCommand(r,{type,id:a.id,target:v.id,actor:side,key:r.state.pending?.key,...data},()=>face);
    const undo=()=>send('requestUndo',{actor:'shared',confirm:true});
    send('charge');send('resolveRoll');
    assert.deepEqual(r.state.models[0].chargedTargets,[v.id]);
    undo();assert.equal(r.state.models[0].chargedTargets,undefined);
    send('charge');send('resolveRoll');
    const fight=weapon=>send('fight',{weapon}).pending;
    assert.equal(fight(1).details.filter(d=>d.includes('Polearm Block')).length,1);
    send('resolveRoll',{},1);
    assert.equal(fight(0).mod,-1);
    send('resolveRoll',{},1);send('end');
    assert.deepEqual(r.state.models[0].chargedTargets,[v.id]);
    send('turn');assert.equal(r.state.models[0].chargedTargets,undefined);
    undo();assert.deepEqual(r.state.models[0].chargedTargets,[v.id]);
    send('turn');send('activate');
    assert.ok(!fight(1).details.some(d=>d.includes('Polearm Block')));
  }
});

test('Bell routes bend, respect difficult ground, cap at D3 and do not spend the victim’s Move',()=>{
  for(const face of [1,3,6]){
    const x=brigade(2);x.b.x=10;
    x.room.state.terrain=[{kind:'difficult',x:7,y:6,w:10,h:10,z:0}];
    x.send('activate');
    for(const weapon of [1,0]){
      x.send('fight',{target:x.b.id,weapon});x.roll(weapon?1:4);
    }
    x.roll(face);
    const distance=Math.ceil(face/2);
    assert.equal(x.p().distance,distance);
    for(const points of [[],[{x:NaN,y:9}],Array(21).fill({x:10,y:10})])
      assert.throws(()=>x.send('directSorrow',{points}));
    x.send('directSorrow',{points:[{x:10,y:8.25},{x:16,y:8.25}],distance:99});
    if(x.p()?.stage==='strikeChoice')x.send('freeStrike',{skip:true});
    const v=x.room.state.models[1];
    assert.ok(Math.abs(v.x-(10+distance/2-.25))<.001);
    assert.equal(v.y,8.25);assert.deepEqual(v.spent,[]);
    assert.equal(x.room.state.active,x.a.id);
    x.undo();assert.equal(x.room.state.models[1].x,10);
  }
});

test('Block requires both the charged target and its Polearm, and ignores pistol substitutions',()=>{
  for(const [same,polearm,pistol] of [[false,true,false],[true,false,false],[true,true,true],[true,true,false]]){
    const room=R.newRoom('high'),s=room.state;
    const m=s.reserve.find(u=>u.id===(pistol?'b1':'b2')),v=s.reserve.find(u=>u.id==='a1');
    Object.assign(m,{x:8,y:8,z:0,chargedTargets:[same?v.id:'a2'],spent:['Charge']});
    Object.assign(v,{x:10,y:8,z:0});
    if(!polearm)v.equipment=v.equipment.filter(e=>e.id!=='eq_trenchpolearm');
    Object.assign(s,{active:m.id,models:[v,m],deploy:null,terrain:[],high:null});
    const p=R.applyCommand(room,{type:'fight',actor:'B',id:m.id,target:v.id,weapon:pistol?0:1}).pending;
    assert.equal(p.details.some(d=>d.includes('Polearm Block')),same&&polearm&&!pistol);
  }
});

test('Bell jump pauses at landing, then owner can stop, move or force another check with only remaining inches',()=>{
  for(const choice of ['fail','stop','continue','climb','fail climb']){
    const x=brigade(2),r=x.b.r,chain=choice.endsWith('climb');
    Object.assign(x.b,{x:10,z:3});x.a.z=3;
    const edge=10+r+(chain?0:1);
    x.room.state.terrain=[{kind:'platform',x:5,y:5,w:edge-5,h:6,z:3}];
    if(chain)x.room.state.terrain.push({kind:'platform',x:edge+2*r,y:5,w:6,h:6,z:3});
    x.send('activate');
    for(const weapon of [1,0]){
      x.send('fight',{target:x.b.id,weapon});x.roll(weapon?1:4);
    }
    x.roll(6);
    const key=x.p().key;
    const drag={cross:true,points:[{x:17,y:8}]};
    x.send('directSorrow',drag);
    if(x.p()?.stage==='strikeChoice')x.send('freeStrike',{skip:true});
    assert.equal(x.p()?.kind,'jump');
    x.send('resolveRoll',{actor:'B'},choice==='fail'?1:6);
    const victim=()=>x.room.state.models[1];
    assert.ok(Math.abs(victim().x-edge-r)<.001);
    if(choice==='fail')assert.equal(victim().status,'Down');
    else{
      assert.equal(x.p().rollerSide,'A');
      assert.ok(Math.abs(x.p().distance-(chain?3:2))<.03);
      assert.throws(()=>x.send('directSorrow',{...drag,key}));
      assert.throws(()=>x.send('directSorrow',{...drag,actor:'B'}));
      x.send('directSorrow',choice==='stop'?{stop:true}:drag);
      if(chain){
        assert.equal(x.p().kind,'climb');
        x.send('resolveRoll',{actor:'B'},choice==='climb'?6:1);
        assert.equal(victim().z,choice==='climb'?3:0);
      }else assert.ok(Math.abs(victim().x-edge-r-(choice==='stop'?0:2))<.03);
    }
    assert.equal(x.p(),null);assert.equal(x.room.state.active,x.a.id);
    x.undo();assert.equal(victim().x,10);assert.equal(victim().z,3);
  }
});

test('Liquid Fire preserves armour on ordinary hits and bypasses it on critical hits only',()=>{
  for(const face of [4,6]){
    const x=battle(4,703595);
    x.shoot();x.roll(face);
    assert.equal(x.p().adjust,face===6?0:-2);
    assert.deepEqual(x.p().elements,['Fire']);
    x.send('chooseInjurySpend');x.roll(1);
    assert.equal(x.room.state.models[1].blood,face===6?2:1);
    x.undo();assert.equal(x.room.state.models[1].blood,0);
  }
});

test('Critical greatsword adds two injury dice only on a critical hit, never Deadly',()=>{
  for(const face of [4,6]){
    const x=battle(7,709601);x.b.x=9.6;
    x.fight(0);x.roll(face);
    assert.equal(x.p().mod,face===6?3:1);
    assert.equal(x.p().deadly,false);
    assert.equal(x.p().adjust,-2);
  }
});

test('Red Brigade Aim benefits the sniper once, clears next turn and fails Risky',()=>{
  for(const face of [1,4]){
    const x=brigade(3);
    x.send('activate');x.send('aim');x.roll(face);
    if(face===1){assert.equal(x.room.state.active,null);assert.ok(!x.room.state.models[0].aimed);continue;}
    assert.throws(()=>x.send('aim'));
    x.send('shoot',{target:x.b.id});assert.equal(x.p().mod,4);
    x.roll(1);assert.throws(()=>x.send('shoot',{target:x.b.id}));
    x.send('end');x.send('turn');x.send('activate');
    x.send('shoot',{target:x.b.id});assert.equal(x.p().mod,2);
  }
});

test('Strong and Negate Heavy independently lift Heavy, only Strong reduces non-Cumbersome hands',()=>{
  for(const traits of [[],['Strong'],['Negate Heavy'],['Strong','Negate Heavy']]){
    const m=battle(2,709601).a;
    m.kit=[];m.abilities=traits;
    const sword=G.loadout(m,true).find(w=>w.id==='eq_greatswordaxe');
    assert.equal(sword.hands,traits.includes('Strong')?1:2);
    assert.equal(sword.heavy,!traits.length);assert.equal(G.capped(m),!traits.length);
    const v=battle(1,703595).a;v.abilities=traits;
    assert.equal(G.loadout(v,true).find(w=>w.id==='eq_trenchpolearm').hands,2);
  }
});

test('Fierce Loyalty copies only owner faction, not Elite, Leader or Tough',()=>{
  const x=brigade(8),owner=brigade(1).a;
  owner.combatKeywords=['kw_pilgrim','kw_elite','kw_tough','kw_leader'];
  x.room.state.models.push(owner);
  require('../src/effects.cjs').createHooks(catalog).deployment(x.room.state);
  assert.throws(()=>x.send('chooseEffect',{choice:x.a.id}));
  x.send('chooseEffect',{choice:owner.id});
  assert.deepEqual(x.room.state.models[0].combatKeywords,['kw_pilgrim','kw_unpromotable']);
  x.undo();assert.ok(x.room.state.models[0].combatKeywords.includes('kw_antioch'));
});

test('Dog Agile is restricted to Risky movement, and unarmed attacks never get the Prisoner penalty',()=>{
  const x=brigade(8);x.b.x=9.5;x.send('activate');
  x.send('fight',{target:x.b.id,weapon:0});assert.equal(x.p().mod,1);
  x.send('cancelRoll');x.send('manualRisky',{name:'Other',mod:0});assert.equal(x.p().mod,0);
});

test('Current Brigade equipment separates Steadfast Down replacement from minor and Out results',()=>{
  for(const [face,status,blood] of [[2,'Ready',1],[3,'Ready',1],[4,'Ready',1],[6,'Out',0]]){
    const x=brigade(3,4);x.send('activate');x.send('shoot',{target:x.b.id});x.roll(6);
    x.send('chooseInjurySpend');x.roll(face);
    const v=x.room.state.models[1];
    assert.equal(v.status,status);assert.equal(v.blood,blood);
  }
});

test('Current Brigade Gunslinger, Engineer and shotgun use actual equipped instances',()=>{
  const lieutenant=battle(1,709601);
  for(const i of [0,1]){
    for(let shot=0;shot<2;shot++){
      lieutenant.shoot(i);lieutenant.roll(1);
    }
    assert.throws(()=>lieutenant.shoot(i));
  }
  const engineer=battle(6,709601);
  const smg=G.loadout(engineer.a).findIndex(w=>w.id==='eq_submachinegun');
  engineer.shoot(smg);engineer.roll(1);
  engineer.send('move',{action:'Move',points:[{x:8,y:7}]});
  assert.throws(()=>engineer.shoot(1-smg));
  engineer.shoot(smg);engineer.roll(1);assert.throws(()=>engineer.shoot(smg));
  for(const [n,gap,bonus] of [[4,6,2],[5,6.01,0]]){
    const x=battle(n,709601);x.b.x=x.a.x+x.a.r+x.b.r+gap;
    x.shoot();assert.equal(x.p().mod,2);x.roll(4);assert.equal(x.p().mod,bonus);
  }
});

test('Iron Capirote grants both negations without cancelling Fire or granting armour',()=>{
  for(const n of [8,9]){
    const m=battle(n,703595).a;
    assert.equal(G.negates(m,'Shrapnel'),true);
    assert.equal(G.negates(m,'Fire'),false);
    assert.ok(m.combatKeywords.includes('kw_negate_kw_fear'));
    assert.equal(m.armour,0);
  }
});

test('Current frag grenades preserve Shrapnel on ordinary hits, fumble on two and miss on four',()=>{
  for(const face of [1,2,4]){
    const x=battle(7,709601);
    x.shoot();x.roll(face);
    if(face===2){assert.ok(!x.p());continue;}
    assert.equal(x.p().target,face===1?x.a.id:x.b.id);
    assert.deepEqual(x.p().elements,['Shrapnel']);
    assert.equal(x.p().critical,false);
    assert.equal(G.loadout(x.m()).length,1);
  }
});

test('Assault allows shooting after Charge but does not grant another action',()=>{
  const x=battle(10,709601);
  x.a.spent=['Charge'];
  const guns=G.loadout(x.a);
  assert.throws(()=>x.shoot(guns.findIndex(w=>w.id==='eq_boltactionrifle')),/Assault/);
  const grenade=guns.findIndex(w=>w.id==='eq_grenades');
  x.shoot(grenade);x.roll(2);assert.throws(()=>x.shoot(grenade));
});

test('Teeth and Claws does not duplicate Unarmed and disappears without its grant',()=>{
  const m=brigade(8).a;
  assert.deepEqual(G.loadout(m,true).map(w=>w.id),['eq_unarmed_nopenalty']);
  m.equipment=[];assert.equal(G.loadout(m,true).length,1);
  m.abilities=[];assert.equal(G.loadout(m,true).length,0);
});

test('Prisoner bonuses never leak to the opponent or a generic Risky roll',()=>{
  for(const n of [8,9]){
    const x=battle(n,703595);
    x.send('manualRisky',{name:'Neutral',mod:0});assert.equal(x.p().mod,0);
    x.send('cancelRoll');x.send('dash');assert.equal(x.p().mod,1);
    x.send('cancelRoll');
    const v=x.room.state.models[1];
    v.x=9.5;x.room.state.active=v.id;
    x.send('fight',{actor:'B',id:v.id,target:x.a.id,weapon:0});
    assert.equal(x.p().mod,v.melee);
  }
});

test('War-Cross ignores long range only within eight inches, rifle retains long penalty',()=>{
  for(const [n,presetId,range,penalty] of [[7,703595,8,0],[9,709601,24,1]]){
    const x=battle(n,presetId);
    x.b.x=x.a.x+x.a.r+x.b.r+range;
    x.shoot();assert.equal(x.p().mod,x.a.ranged-penalty);
    x.send('cancelRoll');x.room.state.models[1].x+=.01;
    assert.throws(()=>x.shoot());
  }
});

test('Glory Hounds shares two doubled deeds between dogs and never changes the opposing score',()=>{
  const x=brigade(8),second={...structuredClone(x.a),id:'a12',y:12};
  x.room.state.models.push(second);
  for(const [deed,performer,total] of [[0,x.a.id,2],[1,second.id,4],[2,second.id,5]]){
    x.send('score',{side:'A',deed,performer});
    assert.equal(G.dogGlory(x.room.state,'A'),total);
    assert.equal(G.dogGlory(x.room.state,'B'),0);
  }
  x.undo();assert.equal(G.dogGlory(x.room.state,'A'),4);
});
