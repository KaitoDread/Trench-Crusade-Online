'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const catalog=require('../data/index.cjs');
const b=require('../public/builder.js')(catalog);
const {reviewCompanion:review}=require('../public/companion.js');
const R=require('../src/room.cjs');
const hooks=require('../src/effects.cjs').createHooks(catalog);
const ref=(type,id,name=b.defs.get(id)?.name)=>({[type+'-id']:id,[type+'-name']:name});
const item=(id,type='ranged weapon',name)=>({...ref('equipment',id,name),'equipment-type':type});
const snapshot=models=>({'warband-name':'New draft',models});
const soldier=(id='md_sniperpriest')=>({...ref('model',id),name:'Observer','stat-move':'6"/Infantry','stat-melee':0,
  'stat-ranged':2,'stat-armour':0,cost:{ducats:98,glory:0},equipment:[item('eq_automaticrifle')]});
function deploy(source,profiles={},r=R.newRoom('high'),side='A'){
  const companion=JSON.parse(JSON.stringify({version:1,source,profiles}));
  return R.applyCommand(r,{type:'loadBand',actor:side,side,companion}).reserve.filter(x=>x.side===side);
}

test('changed Priest kit uses final stats and current equipment, with warnings before confirmation',()=>{
  const m=soldier();
  m.equipment=[item('eq_boltactionrifle'),item('eq_grenades','grenade'),item('eq_standardarmour','armour')];
  m['stat-armour']='-1';m['stat-ranged']='+3';
  const source=snapshot([m]);
  const result=review(source);
  assert.ok(result.warnings.some(s=>s.includes('ranged conflict')));
  const [u]=deploy(source);
  assert.equal(u.ranged,3);
  assert.equal(u.armour,1);
  assert.equal(u.gun.name,'Bolt-Action Rifle');
  assert.deepEqual(u.equipment.map(x=>x.id),m.equipment.map(x=>x['equipment-id']));
  assert.ok(u.kit.includes('Frag Grenades'));
  m.equipment=[item('eq_grenades','grenade')];
  assert.equal(deploy(source)[0].gun.name,'Frag Grenades');
});

test('partial coverage preserves campaign data, unknown names cannot activate known effects',()=>{
  const m={...soldier(),...ref('model','other_scout','Scout'),equipment:[
    item('eq_automaticpistol'),item('other_auto','ranged weapon','Auto Cannon')],
    abilities:[ref('ability','other_protection','Memento Mori')],
    keywords:[ref('keyword','other_tough','TOUGH')],upgrades:[ref('upgrade','other_badge','Badge')],
    injuries:[ref('injury','old_wound','Old wound')],advancements:[ref('advancement','advance','Better aim')]};
  const src={...snapshot([m]),faction:'Other faction',variant:'Other variant'};
  assert.throws(()=>deploy(src),/Base mm/);
  const profiles={'model-0':{base:25,height:36}};
  const [u]=deploy(src,profiles);
  assert.equal(u.imported.variant,src.variant);
  assert.deepEqual(u.imported.model,m);
  assert.equal(u.gun.name,'Automatic Pistol');
  assert.deepEqual(hooks.sources(u),[]);
  assert.equal(u.tough,false);
  assert.match(u.notes,/Old wound/);
  assert.match(u.notes,/Better aim/);
  assert.ok(review(src).warnings.some(x=>x.includes('other_auto')));
});

test('unknown ranged weapon stays manual or uses validated range and shots',()=>{
  const m={...soldier(),equipment:[item('other_gun','ranged weapon','Auto Cannon')]};
  const src=snapshot([m]);
  assert.equal(deploy(src)[0].gun,null);
  const [u]=deploy(src,{'item-0-0':{range:17,shots:2}});
  assert.equal(u.gun.range,17);
  assert.equal(u.gun.shots,2);
  assert.deepEqual(hooks.sources(u).map(x=>x.effect),['aim','absoluteFaith']);
  assert.throws(()=>deploy(src,{'item-0-0':{range:73,shots:2}}),/range/);
  assert.throws(()=>deploy(src,{'item-0-0':{range:17,shots:2,heavy:true}}),/completion/);
});

test('reimport changes only the target side, supports new counts and upgrades, preserves catalog and locks after placement',()=>{
  const r=R.newRoom('high'),before=JSON.stringify(catalog);
  const m={...soldier('md_lieutenant'),equipment:[{...item('eq_automaticpistol'),quantity:2}],upgrades:[ref('upgrade','up_gunsblazing')]};
  const other=structuredClone(r.state.reserve.filter(x=>x.side==='B'));
  const [first,second]=deploy(snapshot([m,m]),{},r);
  assert.notEqual(first.equipment[0].instanceId,first.equipment[1].instanceId);
  assert.notEqual(first.equipment[0].instanceId,second.equipment[0].instanceId);
  assert.deepEqual(first.upgrades,['up_gunsblazing']);
  m.name='Edited';m.upgrades=[];m.equipment=[item('eq_submachinegun')];
  const units=deploy(snapshot([m]),{},r);
  assert.equal(units.length,1);
  assert.deepEqual(units[0].upgrades,[]);
  assert.equal(units[0].name,'Edited');
  assert.deepEqual(r.state.reserve.filter(x=>x.side==='B'),other);
  assert.equal(JSON.stringify(catalog),before);
  R.applyCommand(r,{type:'deploy',actor:'A',id:'a1',x:10,y:10});
  const placed=structuredClone(r.state);
  assert.throws(()=>deploy(snapshot([soldier()]),{},r),/placement/);
  assert.deepEqual(r.state,placed);
});

test('malformed IDs, quantities, stats and stale completions fail before deployment',()=>{
  for(const m of [{...soldier(),'model-id':'bad id'},{...soldier(),equipment:[{...item('eq_grenades'),quantity:0}]},
    {...soldier(),'stat-armour':'-1x'},{...soldier(),injuries:'text'}]){
    assert.throws(()=>review(snapshot([m])));
    assert.throws(()=>deploy(snapshot([m])));
  }
  assert.throws(()=>deploy(snapshot([soldier()]),{'model-4':{base:50}}),/Stale/);
});

test('explicit variants take precedence, private header fields stay local and stale effects cannot run',()=>{
  const src={...snapshot([{...soldier('md_warprophet'),abilities:[ref('ability','other','Memento Mori')]}]),
    'warband-id':703595,'variant-id':'outside',account:'private','warband-url':'untrusted'};
  const {companionPayload}=require('../public/companion.js');
  const sent=companionPayload({version:1,source:src,profiles:{}});
  assert.equal(sent.source.account,undefined);
  assert.equal(sent.source['warband-url'],undefined);
  const [u]=deploy(sent.source);
  assert.equal(u.imported.variant,'outside');
  assert.equal(u.variant,undefined);
  assert.deepEqual(hooks.sources(u),[]);
  assert.ok(review(src).warnings.some(x=>x.includes('Variant differs')));
  src['variant-id']='fc_trenchpilgrim_fv_warpilgimageofsaintmethodius';
  assert.equal(deploy(src)[0].variant,'methodius');
});

test('a secondary Auto Cannon cannot intercept the primary shot',()=>{
  const src=snapshot([{...soldier(),equipment:[item('eq_automaticrifle'),item('eq_autocannon')]}]);
  const [u]=deploy(src),ctx={action:'shoot'};
  hooks.run('mode',[u],ctx);
  assert.equal(ctx.cannon,undefined);
  assert.equal(u.gun.name,'Automatic Rifle');
});

test('missing fields can be completed and imported numbers remain authoritative',()=>{
  const m=soldier();
  delete m['stat-ranged'];
  const src=snapshot([m]);
  assert.throws(()=>deploy(src),/Ranged/);
  assert.equal(deploy(src,{'model-0':{ranged:4}})[0].ranged,4);
  m['stat-ranged']=2;
  assert.equal(deploy(src,{'model-0':{ranged:4}})[0].ranged,2);
});

for(const [file,id] of [['pacificrim',703595],['blood-then-executed',709601]]){
  const path=require('node:path').join(__dirname,'..','local-fixtures',file+'.json');
  test('private export '+id+' matches preset and builder on both sides',{skip:!require('node:fs').existsSync(path)},()=>{
    const src=require(path);
    const p=catalog.presets.find(p=>p.id===catalog.external.find(x=>x.external===String(id)).id);
    const preview=review(src);
    assert.equal(preview.band.units.length,p.units.length);
    assert.equal(src['warband-id'],id);
    for(const [i,m] of src.models.entries()){
      const unit=p.units[i], model=b.defs.get(unit.template);
      assert.equal(model.id,m['model-id']);
      assert.deepEqual(unit.upgrades,m.upgrades.map(x=>x['upgrade-id']));
      const rules=[...model.abilities,...b.defs.get(p.variant).abilities];
      for(const a of m.abilities)assert.ok(rules.includes(a['ability-id']),a['ability-id']);
      for(const item of m.equipment){
        const def=b.defs.get(item['equipment-id']);
        assert.ok(def&&!def.manual,item['equipment-id']);
        for(const a of item['equipment-abilities'])
          assert.ok(def.abilities.includes(a['ability-id']),a['ability-id']);
      }
    }
    for(const side of ['A','B']){
      const actual=deploy(src,{},R.newRoom('high'),side);
      for(const input of [{presetId:id},{builder:{version:2,variant:p.variant,faction:b.defs.get(p.variant).faction,name:p.name,
        units:p.units.map((x,i)=>({...b.fromSample(x),name:src.models[i].name}))}}]){
        const expected=R.applyCommand(R.newRoom('high'),{type:'loadBand',actor:side,side,...input}).reserve.filter(m=>m.side===side);
        const fields=({catalogUnit,importTemplate,imported,notes,equipment,name,...rest})=>({...rest,ids:equipment.map(e=>e.id)});
        assert.deepEqual(actual.map(m=>m.name),src.models.map(m=>m.name));
        assert.deepEqual(actual.map(fields),expected.map(fields));
        assert.deepEqual(actual.map(m=>hooks.sources(m).map(s=>s.effect)),expected.map(m=>hooks.sources(m).map(s=>s.effect)));
      }
      assert.deepEqual(actual.map(m=>m.imported.model),src.models);
    }
  });
}

test('Sacred Geometry never adds a second die to an adjusted Companion stat',()=>{
  const m=soldier('md_anchoriteshrine_saintmethodius');
  m['stat-ranged']=1;
  m.equipment=[item('eq_sacredgeometry','special')];
  const [u]=deploy(snapshot([m]));
  assert.ok(u.equipment.some(e=>e.id==='eq_sacredgeometry'));
  assert.equal(u.ranged,1);
});

test('Companion validation preserves the one mandatory Bell on a Crimson Communicant',()=>{
  const model=soldier('md_crimsoncommunicant'),source=snapshot([model]);
  const bell=item('eq_atonementbell','melee weapon');
  model.equipment=[bell];
  assert.equal(deploy(source)[0].blades[0].bonus,0);
  model.equipment=[];
  assert.throws(()=>deploy(source),/Atonement Bell/);
  model.equipment=[bell,bell];
  assert.throws(()=>deploy(source),/Atonement Bell/);
});
