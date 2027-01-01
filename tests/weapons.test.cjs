'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/room.cjs'),G=require('../public/geometry.js');
const catalog=require('../data/index.cjs');

// Empty board, level bases, attacker A at (8,8), B at (13,8); no markers.
function battle(n,presetId=707674){
  const room=R.newRoom('high');
  R.applyCommand(room,{type:'loadBand',side:'A',presetId});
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
  assert.throws(()=>x.send('directSorrow',{actor:'B',degrees:0}));
  assert.throws(()=>x.send('directSorrow',{key:'stale',degrees:0}));
  x.send('directSorrow',{degrees:0});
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
    x.room.state.terrain=[{id:'high',kind:'platform',x:11.5,y:5,w:5,h:6,z:3}];
    x.send('activate');
    for(const weapon of [1,0]){
      x.send('fight',{target:x.b.id,weapon});x.roll(weapon?1:4);
    }
    x.roll(6);x.send('directSorrow',{degrees:0,cross:true});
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
