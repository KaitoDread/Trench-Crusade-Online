'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {readDataset,reviewDataset,writeReview}=require('../tools/import-catalog.cjs');
const {loadCatalog}=require('../data/catalog.cjs');

// Synthetic original fixture; no external catalog content.
const catalog={
  external:[{external:'md_ext',id:'md_local'},{external:'eq_ext',id:'eq_local'},
    {external:'eq_wrong',id:'md_local'},{external:'ab_ext',id:'ab_local'}],
  factions:[{id:'antioch'}],variants:[{id:'red',faction:'antioch'}],
  models:[{id:'md_local',variant:'red',baseMm:25,moveIn:5,ranged:1,melee:0}],
  weapons:[{id:'eq_local',category:'ranged',hands:2,profiles:[
    {id:'shoot',rangeIn:20,shots:2,dice:0,injuryDice:0,blastIn:0,traits:[]}]}],
  battlekit:[],abilities:[{id:'ab_local'}],keywords:[],upgrades:[]
};
const armouries={recruitment:{md_local:70},offers:[
  {variant:'red',id:'eq_local',key:'offer_local',ducats:12,glory:0,limit:1}]};
const fixture=()=>({
  models:[{id:'md_ext',name:'Demo unit',movement:[6],base:[25],ranged:[1],melee:[0],
    armour:[0],faction_id:'fc_newantioch',variant_id:'fv_basic',
    abilities:[{tags:[{tag_name:'desc_type',val:'addon'}],content:'ab_ext'}],
    blurb:[{content:'PRIVATE_TEST_PROSE'}]}],
  equipment:[{id:'eq_ext',name:'Demo weapon',category:'ranged',equip_type:'2-Handed',range:'24"',
    tags:[{tag_name:'BLAST 2"'},{tag_name:'Heavy'}],modifiers:['3 Attacks','+1D to Injury'],
    description:[{content:'PRIVATE_TEST_PROSE'}]}],
  factions:[{id:'fc_newantioch',name:'Demo faction'}],
  variants:[{id:'fv_theredbrigade',name:'Demo variant',faction_id:'fc_newantioch',
    equipment:[{id:'eq_ext',cost:14,cost_id:'ducats',limit:0,restriction:[{type:'tag',val:'example'}]}],
    models:[{id:'md_ext',cost:75,cost_id:'ducats',limit_min:0,limit_max:2,
      equipment:['eq_ext','eq_ext'],upgrades:[{id:'up_demo'}]}]}],
  addons:[{id:'ab_ext',name:'Demo ability',description:[{content:'PRIVATE_TEST_PROSE'}]}],
  upgrades:[{id:'up_demo',name:'Demo upgrade'}]
});
test('maps typed IDs and numeric profile fields; preserves existing catalog',()=>{
  const input=fixture(), before=JSON.stringify({input,catalog,armouries});
  const result=reviewDataset(input,catalog,armouries);
  const [m]=result.rows.models, [w]=result.rows.equipment;
  assert.equal(m.matched,'md_local');
  assert.equal(m.definition.moveIn,6);
  assert.equal(m.definition.variant,undefined);
  assert(m.issues.includes('heightMm-needs-measurement'));
  assert(m.issues.includes('variant-context-conflict-or-unknown'));
  assert.deepEqual(m.links.abilityRefs,['ab_local']);
  assert.deepEqual(m.differences,[{field:'moveIn',candidate:6,current:5}]);
  assert.deepEqual(w.definition.profiles,[{id:'shoot',rangeIn:24,shots:3,dice:0,injuryDice:1,blastIn:2,traits:['heavy']}]);
  assert(w.differences.some(x=>x.field==='profiles.shots'));
  assert.equal(w.status,'review-required');
  assert.equal(JSON.stringify({input,catalog,armouries}),before);
  assert(!JSON.stringify(result).includes('PRIVATE_TEST_PROSE'));
  assert.equal(result.rows.addons[0].definition.status,'manual');
  assert.equal(result.rows.addons[0].definition.effects,undefined);
});
test('flags conditional modifiers, multiple values, unknown typed references and duplicate IDs',()=>{
  const input=fixture();
  input.models[0].base=[20,30];
  input.models[0].ranged=[];
  input.equipment[0].range='12"/Melee';
  input.equipment[0].modifiers=['3 Attacks','2 Attacks','+1D to Hit in Cover'];
  input.equipment.push({id:'eq_wrong',name:'Wrong typed ID',category:'melee',range:'Melee',
    equip_type:'1-Handed',tags:[{tag_name:'unknown'}],modifiers:[]});
  input.equipment.push({...input.equipment[1]});
  input.equipment.push({id:'bad/id'});
  const result=reviewDataset(input,catalog,armouries);
  assert(!Object.hasOwn(result.rows.models[0].definition,'baseMm'));
  assert(!Object.hasOwn(result.rows.models[0].definition,'ranged'));
  assert(result.rows.equipment[0].issues.includes('unresolved-range-or-alternate-mode'));
  assert(result.rows.equipment[0].issues.includes('multiple-shots-modifiers'));
  assert(result.rows.equipment[0].issues.includes('unresolved-conditional-or-special-modifier'));
  assert(!Object.hasOwn(result.rows.equipment[0].definition.profiles[0],'shots'));
  assert.equal(result.rows.equipment[1].matched,null);
  assert(result.rows.equipment[1].issues.includes('duplicate-source-id'));
  assert(result.rows.equipment[1].issues.includes('unmapped-equipment-tag'));
  assert.equal(result.report.invalidRecords[0].code,'invalid-id');
});
test('preserves multi-mode live weapons and flags variant-specific price conflict',()=>{
  const multi=structuredClone(catalog);
  multi.weapons[0].profiles.push({...multi.weapons[0].profiles[0],id:'alternate',shots:5});
  const r=reviewDataset(fixture(),multi,armouries);
  assert(r.rows.equipment[0].issues.includes('existing-multiple-profiles-preserved'));
  assert.equal(r.rows.equipment[0].existingProfiles.length,2);
  assert.equal(r.offers[0].sourceLimit,0);
  assert.equal(r.offers[0].restrictionCount,1);
  assert(r.offers[0].issues.includes('price-conflict'));
  assert.equal(r.recruitment[0].currentDucats,70);
  assert(r.recruitment[0].issues.includes('price-conflict'));
  assert.deepEqual(r.recruitment[0].includedEquipment,['eq_ext','eq_ext']);
});
test('review files are separate, parseable, and never overwrite a prior run',()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'catalog-review-'));
  try{
    const input=fixture();
    for(const [key,rows] of Object.entries(input))fs.writeFileSync(path.join(temp,key+'.json'),JSON.stringify(rows));
    const result=reviewDataset(readDataset(temp),catalog,armouries);
    const target=path.join(temp,'review');
    writeReview(result,target);
    const initial=fs.readFileSync(path.join(target,'models.json'),'utf8');
    assert.equal(JSON.parse(initial)[0].definition.id,'md_local');
    assert.throws(()=>writeReview(result,target),/EEXIST/);
    assert.equal(fs.readFileSync(path.join(target,'models.json'),'utf8'),initial);
    fs.writeFileSync(path.join(temp,'models.json'),'{}');
    assert.throws(()=>readDataset(temp),/expected bounded array/);
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
test('unreviewed candidate cannot be loaded as a complete live definition',()=>{
  const live=require('../data/index.cjs');
  const result=reviewDataset(fixture(),live,armouries);
  const copy=structuredClone(live);
  copy.models.push(result.rows.models[0].definition);
  assert.throws(()=>loadCatalog(copy));
});
