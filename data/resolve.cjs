'use strict';
const catalog=require('./index.cjs');
const {createRoster}=require('./catalog.cjs');
const {isDeepStrictEqual}=require('node:util');
const defs=new Map(['variants','models','weapons','battlekit','abilities','keywords','upgrades']
  .flatMap(group=>catalog[group].map(row=>[row.id,row])));
const external=new Map(catalog.external.filter(m=>catalog.presets.some(p=>p.id===m.id))
  .map(m=>[m.external,m.id]));
// Reuse only the pre-existing public display label. Never match rules by a player name.
const legacyName=require('./bands.json').find(m=>m.role==='Castigator').name;

const builder=require('../public/builder.js')(catalog);
const {reviewCompanion}=require('../public/companion.js');
const builtKits=new WeakMap();
const draftUnit=(unit,variant,custom)=>builder.draftUnit(unit,variant,custom,legacyName);

const entries=new Map();
function catalogDraft(id){
  const roster=createRoster(catalog,id);
  const units=roster.units.map(unit=>{
    const draft=draftUnit(unit,roster.variant);
    if(entries.has(unit.id))throw Error('Duplicate catalog unit '+unit.id);
    entries.set(unit.id,{draft,unit,variant:roster.variant});
    return draft;
  });
  return {name:roster.name,units};
}
const drafts=new Map([...Object.entries(require('./legacy.cjs')),...catalog.presets.map(p=>[p.id,catalogDraft(p.id)])]);

// Resolve trusted preset IDs or retain editable v1 values. Only the server supplies
// catalog metadata. A changed loadout must not silently regain its original items.
function resolveRoster(input,cap=1000){
  if(Object.hasOwn(input,'companion')){
    if(input.units!==undefined||input.builder!==undefined||input.presetId!==undefined)throw Error('Choose one roster source.');
    const snapshot=input.companion;
    if(snapshot?.version!==1||Object.keys(snapshot).some(k=>!['version','source','profiles'].includes(k)))throw Error('Invalid Companion draft.');
    const {band,records}=reviewCompanion(snapshot.source,snapshot.profiles,catalog,true);
    for(const record of records)builtKits.set(record.draft,record);
    return {name:input.name??band.name,units:band.units};
  }
  if(Object.hasOwn(input,'builder')){
    if(input.units!==undefined||input.presetId!==undefined||input.name!==undefined)throw Error('Choose one roster source.');
    const roster=builder.resolve(input.builder,cap);
    return {name:roster.name,units:roster.units.map(unit=>{
      const draft=draftUnit(unit,roster.variant,true);
      builtKits.set(draft,{draft,unit,variant:roster.variant});
      return draft;
    })};
  }
  if(input.presetId!==undefined){
    if(typeof input.presetId!=='string'&&!Number.isSafeInteger(input.presetId))throw Error('Invalid roster preset ID.');
    if(input.units!==undefined)throw Error('Choose a preset or provide a draft.');
    const id=external.get(String(input.presetId))??input.presetId;
    if(!drafts.has(id))throw Error('Unknown roster preset.');
    return structuredClone(drafts.get(id));
  }
  return {name:input.name,units:structuredClone(input.units)};
}
// The v1 weapon library omits false and zero fields on older weapon records.
function comparable(w){
  if(!w)return null;
  return [w.name,w.range,w.shots,w.hit??0,w.bonus,w.element??'',
    ...['heavy','twoHanded','assault','ignoreArmour','risky'].map(k=>!!w[k])];
}
function loadout(m){
  return [comparable(m.gun),m.blades.map(comparable),m.gear];
}
function catalogKit(m,instance){
  if(m.catalogUnit===undefined)return {};
  const entry=builtKits.get(m)||entries.get(m.catalogUnit);
  if(!entry)throw Error('Unknown catalog unit.');
  const {draft,unit,variant}=entry;
  if(unit.template==='md_crimsoncommunicant'){
    const bell=draft.blades.find(w=>w.name===defs.get('eq_atonementbell').name);
    if(!bell||m.blades.filter(w=>w.name===bell.name).length!==1||
       !m.blades.some(w=>isDeepStrictEqual(comparable(w),comparable(bell))))
      throw Error('Keep the mandatory Atonement Bell.');
  }
  if(m.modelId!==draft.modelId||!isDeepStrictEqual(loadout(m),loadout(draft)))return {};
  if(m.tough&&defs.get(unit.template)?.abilities.includes('ab_mementomori'))
    throw Error('A War Prophet with Memento Mori cannot have Tough.');
  // Only trusted, resolved kit supplies combat profiles. Keep instance IDs on equipment.
  const profiles={};
  for(const e of unit.equipment){
    const item=defs.get(e.id);
    if(!item?.profiles?.length)continue;
    profiles[e.id]={name:item.name,hands:item.hands,profiles:item.profiles,abilities:item.abilities};
  }
  const combatKeywords=[...new Set([...(unit.combatKeywords??defs.get(unit.template)?.keywords??[]),
    ...unit.equipment.flatMap(e=>defs.get(e.id)?.keywords??[])])].sort();
  return {profiles,combatKeywords,catalogUnit:unit.id,variant,upgrades:[...unit.upgrades],
    ...(unit.imported?{imported:unit.imported,importTemplate:unit.activeTemplate}:{}),
    ...(unit.manual?.length?{manualEquipment:structuredClone(unit.manual)}:{}),
    equipment:unit.equipment.map(e=>({id:e.id,instanceId:instance+':'+e.instanceId}))};
}
module.exports={resolveRoster,catalogKit};
