'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../src/room.cjs');
const catalog=require('../data/index.cjs');
const b=require('../public/builder.js')(catalog);
function draft(i=0){
  const p=catalog.presets[i];
  return {version:2,name:p.name,variant:p.variant,faction:b.defs.get(p.variant).faction,units:p.units.map(b.fromSample)};
}
function load(builder,side='A',room=R.newRoom('high')){
  R.applyCommand(room,{type:'loadBand',side,actor:side,builder});
  return room.state.reserve.filter(m=>m.side===side);
}
for(const [i,count,total] of [[0,11,968],[1,9,999],[2,11,999],[3,7,997]])for(const side of ['A','B']){
  test('builder matches preset '+i+' on '+side,()=>{
    const d=draft(i),r=R.newRoom('high');
    const actual=load(d,side);
    R.applyCommand(r,{type:'loadBand',side,presetId:[707674,703595,709601,'pacific7'][i]});
    const profile=({catalogUnit,equipment,name,...m})=>({...m,kitIds:equipment.map(x=>x.id)});
    assert.deepEqual(actual.map(profile),r.state.reserve.filter(m=>m.side===side).map(profile));
    assert.equal(actual.length,count);
    assert.equal(actual.reduce((n,u)=>n+u.cost,0),total);
    assert.equal(b.resolve(d).ducats,total);
    assert.ok(b.resolve(d,500).warnings.some(w=>w.includes('over cap')));
    assert.throws(()=>b.resolve(d,1),/affordable/);
  });
}
test('independent duplicates, calculated totals, dimensions and locked battle',()=>{
  const d=draft(),r=R.newRoom('high');
  d.units=[b.fromSample(catalog.presets[0].units[5]),b.fromSample(catalog.presets[0].units[5])];
  const u=d.units[0];
  u.equipment.find(e=>e.id==='eq_trenchclub').quantity=1;
  Object.assign(u,{baseMm:30,heightMm:45});
  assert.equal(b.resolve(d).ducats,113);
  const [a,c]=load(d,'A',r);
  assert.equal(a.r,30/50.8);
  assert.equal(c.blades.length,2);
  assert.equal(a.blades.length,1);
  assert.notEqual(c.equipment[1].instanceId,c.equipment[2].instanceId);
  u.name='Local';u.equipment.length=0;
  assert.notEqual(a.name,u.name);
  assert.ok(a.equipment.length);
  r.state.models.push(a);
  assert.throws(()=>load(draft(),'B',r),/placement/);
});
test('both catalog sides place under the reduced cap and keep independent effects',()=>{
  const r=R.newRoom('high');
  R.applyCommand(r,{type:'limit',cap:700});
  const red=draft(),pilgrims=draft(1);
  load(red,'A',r);load(pilgrims,'B',r);
  R.applyCommand(r,{type:'deploy',actor:'A',id:'a1',x:10,y:10});
  R.applyCommand(r,{type:'deploy',actor:'B',id:'b1',x:38,y:10});
  assert.deepEqual(r.state.models.map(m=>m.name),['The Good','Vanga']);
  pilgrims.units[0].name='Edited';
  assert.equal(r.state.models[1].name,'Vanga');
  const expensive=draft();
  const manual={id:'local_test',name:'Custom kit',category:'equipment',ducats:701,glory:1};
  expensive.units=[{...expensive.units[0],upgrades:[],equipment:[{id:manual.id,quantity:1,manual}]}];
  const empty=R.newRoom('high');
  R.applyCommand(empty,{type:'limit',cap:700});
  assert.throws(()=>load(expensive,'A',empty),/affordable/);
});
test('chosen active weapon retains other equipment',()=>{
  const d=draft();
  d.units[1].primary='eq_satchelcharge';
  const m=load(d)[1];
  assert.equal(m.gun.name,'Satchel Charge');
  assert.ok(m.kit.includes('Submachine Gun'));
});
test('client and server reject invalid drafts before replacing reserves',()=>{
  for(const [i,change] of [
    [0,d=>d.version=1],[0,d=>d.faction='pilgrims'],[0,d=>d.units[0].ducats=1],
    [0,d=>d.units[0].equipment[0].quantity=9],[0,d=>d.units[0].equipment[0].quantity=0],
    [0,d=>d.units[0].equipment.push({id:'eq_unknown',quantity:1})],
    [0,d=>d.units[0].equipment.push({id:'local_unknown',quantity:1})],
    [0,d=>d.units[0].equipment.push(d.units[0].equipment[0])],
    [0,d=>d.units[0].upgrades=['unknown']],[0,d=>d.units[0].primary='eq_autocannon'],
    [0,d=>d.units[0].baseMm=9],[0,d=>d.units[0].effects=['tough']],
    [1,d=>d.units[0].equipment.push({id:'local_a',quantity:1,manual:{id:'local_a',name:'Test',category:'equipment',ducats:1,glory:0,effects:['tough']}})]
  ]){
    const d=draft(i),r=R.newRoom('high'),before=structuredClone(r.state.reserve);
    change(d);
    let error;
    assert.throws(()=>b.resolve(d),e=>!!(error=e.message));
    assert.throws(()=>load(d,'A',r),e=>e.message===error||JSON.stringify(d).includes('"effects"')&&e.message==="Effects are server controlled");
    assert.deepEqual(r.state.reserve,before);
  }
});


test('warnings allow manual deployment, including over-limit Trench Mole',()=>{
  const d=draft();
  for(const u of d.units.slice(7,10))u.upgrades=['ab_trenchmole'];
  d.units[0].equipment[0].quantity=3;
  const value=b.resolve(d);
  assert.equal(value.ducats,1018);
  assert.ok(value.warnings.some(w=>w.includes('Trench Mole limit: 2')));
  assert.ok(value.warnings.some(w=>w.includes('ranged hands')));
  const units=load(d);
  assert.equal(units[7].cost,70);
  assert.match(units[7].notes,/Trench Mole/);
  assert.equal(units[0].equipment.filter(e=>e.id==='eq_automaticpistol').length,3);
});
test('manual library items and variant listings survive deployment without gaining effects',()=>{
  const d=draft(1),manual={id:'local_alpha',name:'Custom telescope',category:'equipment',ducats:4,glory:2};
  d.units[3].equipment.push({id:manual.id,quantity:2,manual},{id:'eq_trenchmortar',quantity:1},{id:'eq_incendiaryammunition',quantity:1});
  const m=load(d)[3];
  assert.equal(m.cost,158);
  assert.equal(m.glory,4);
  assert.equal(m.manualEquipment.length,4);
  assert.ok(m.kit.includes('Manual · Trench Mortar'));
  assert.ok(!m.equipment.some(e=>e.id===manual.id));
  manual.name='Other';
  assert.equal(m.manualEquipment[0].name,'Custom telescope');
});
test('variant offers use named exceptions, caps and independent price currencies',()=>{
  const book=require('../data/armouries.json');
  assert.equal(book.offers.length,119);
  assert.equal(new Set(book.offers.map(x=>x.variant+'/'+x.key)).size,119);
  for(const row of book.offers){
    assert.ok(b.defs.has(row.id));
    assert.ok(Number.isInteger(row.ducats)&&Number.isInteger(row.glory));
  }
  const d=draft(1);
  for(const i of [1,3])d.units[i].equipment.push({id:'eq_puntgun',quantity:1});
  assert.equal(b.resolve(d).ducats,1029);
  const red=draft();
  red.units[7].equipment=[{id:'eq_boltactionrifle',quantity:1}];
  assert.equal(b.resolve(red).units[7].ducats,35);
  red.units[7].equipment=[{id:'eq_machinegun',quantity:3}];
  assert.ok(b.resolve(red).warnings.some(x=>x.includes('warband limit: 2')));
  assert.equal(load(red)[7].cost,150);
});

test('Machine Armour replaces the included armour once on each heavy infantry model',()=>{
  const d=draft(2),heavy=d.units[3];
  const built=b.resolve(d);
  assert.deepEqual(built.units.slice(3,5).map(u=>[u.ducats,u.overrides.armour]),[[115,-3],[115,-3]]);
  heavy.upgrades=[];
  heavy.equipment.find(e=>e.id==='eq_machinearmour').id='eq_reinforcedarmour';
  const next=b.resolve(d);
  assert.deepEqual(next.units.slice(3,5).map(u=>[u.ducats,u.overrides.armour]),[[105,-2],[115,-3]]);
  heavy.upgrades=['up_trenchdog_fireteam'];
  assert.throws(()=>b.resolve(d),/Invalid upgrade/);
});

test('Communicant includes one locked Bell and Loyal Hound adds 5D to the 40D companion',()=>{
  const d=draft(2),crimson=d.units[1],hound=d.units[7];
  const bill=b.unit(crimson,'red');
  assert.deepEqual(bill.charges.slice(0,2).map(c=>c.ducats),[75,0]);
  assert.equal(b.unit(hound,'red').ducats,45);
  hound.upgrades=[];
  assert.equal(b.unit(hound,'red').ducats,40);
  crimson.equipment[0].quantity=2;
  assert.throws(()=>load(d),/Atonement Bell/);
  crimson.equipment.shift();
  assert.throws(()=>load(d),/Atonement Bell/);
  const preset=require('../data/resolve.cjs').resolveRoster({presetId:709601});
  preset.units[1].blades.shift();
  assert.throws(()=>R.applyCommand(R.newRoom('high'),{type:'loadBand',side:'A',...preset}),/Atonement Bell/);
});

test('Bulky enforces a 40 mm minimum and only Heavy Infantry gets the discounted swap',()=>{
  const officer=draft(2).units[0];
  officer.equipment.find(e=>e.id==='eq_standardarmour').id='eq_machinearmour';
  officer.upgrades.push('up_machinearmour');
  assert.throws(()=>b.unit(officer,'red'),/Invalid upgrade/);
  officer.upgrades.pop();
  const built=b.unit(officer,'red');
  assert.deepEqual([built.ducats,built.overrides.armour,built.overrides.baseMm],[170,-3,40]);
  officer.baseMm=55;
  assert.equal(b.unit(officer,'red').overrides.baseMm,55);
  officer.equipment.push({id:'eq_trenchshield',quantity:1});
  assert.throws(()=>b.unit(officer,'red'),/Bulky/);
  const heavy=draft(2).units[3];
  heavy.equipment.push({id:'eq_reinforcedarmour',quantity:1});
  assert.throws(()=>b.unit(heavy,'red'),/replace/);
  const prophet=draft(1).units[0];
  prophet.upgrades=['up_machinearmour'];
  assert.throws(()=>b.unit(prophet,'methodius'),/Invalid upgrade/);
});

test('Prisoner keeps one innate Capirote and rejects unrelated weapons',()=>{
  const d=draft(1),u=d.units[7];
  u.equipment.push({id:'eq_trenchpolearm',quantity:1});
  assert.throws(()=>load(d),/Prisoners/);
  u.equipment.pop();
  u.equipment.shift();
  assert.throws(()=>load(d),/Capirote/);
});

test('Sacred Geometry changes only its bearer and removing it restores base Ranged',()=>{
  const d=draft(1),before=load(d);
  d.units[1].equipment=d.units[1].equipment.filter(e=>e.id!=='eq_sacredgeometry');
  const after=load(d);
  assert.deepEqual([before[1].ranged,before[2].ranged,after[1].ranged,after[2].ranged],[1,0,0,0]);
  assert.equal(before[1].cost-after[1].cost,10);
});

test('Held and Shield Combo distinguish allowed kit from extra hand use',()=>{
  const d=draft(1),warnings=()=>b.resolve(d).warnings.join(' ');
  assert.doesNotMatch(warnings(),/Held instrument|melee hands/);
  d.units[3].equipment.push({id:'eq_automaticpistol',quantity:1});
  assert.match(warnings(),/Held instrument/);
  const red=draft(2),unit=red.units[6];
  unit.equipment.push({id:'eq_trenchshield',quantity:1});
  assert.match(b.resolve(red).warnings.join(' '),/melee hands/);
  unit.equipment.find(e=>e.id==='eq_greatswordaxe').id='eq_trenchpolearm';
  assert.doesNotMatch(b.resolve(red).warnings.join(' '),/melee hands/);
});

test('Innate mace and engineer armour are present in both current drafts and missing gear warns',()=>{
  for(const [i,n,id,message] of [[1,1,'eq_bonebreakermace',/built-in helmet and mace/i],
    [2,5,'eq_engineerbodyarmour',/Engineer Body Armour/i]]){
    const d=draft(i),u=d.units[n];
    assert.doesNotMatch(b.resolve(d).warnings.join(' '),message);
    u.equipment=u.equipment.filter(e=>e.id!==id);
    assert.match(b.resolve(d).warnings.join(' '),message);
  }
});
