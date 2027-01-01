'use strict';

const {validateEffects}=require('../src/effects.cjs');
const VERSION=1;
const groups=['factions','variants','models','weapons','battlekit','abilities','keywords','upgrades','presets'];
const traits=new Set(('assault pistol critical consumable heavy ignoreArmour ignoreCover scatter shotgun '+
  'fumble ignoreLongRange shrapnel fire flamethrower cumbersome risky innate reload deadly unwieldy').split(' '));

function check(ok,path,reason){
  if(!ok) throw new Error(path+': '+reason);
}
function record(value,path,fields){
  check(value && Object.getPrototypeOf(value)===Object.prototype,path,'expected record');
  for(const key of Object.keys(value))
    check(fields.includes(key),path+'.'+key,'unsupported field');
}
function label(s,path){
  check(typeof s==='string' && s.trim() && !/[\r\n]/.test(s),path,'expected nonempty text');
}
function key(s,path){
  check(typeof s==='string' && /^[a-z0-9][a-z0-9_-]*$/.test(s),path,'invalid ID');
}
function integer(n,path,min,max){
  check(Number.isInteger(n) && n>=min && n<=max,path,'expected integer '+min+'..'+max);
}
function list(items,path,required=false){
  check(Array.isArray(items) && (!required || items.length),path,'expected '+(required?'nonempty ':'')+'array');
  return items;
}
function unique(set,id,path){
  key(id,path);
  check(!set.has(id),path,'duplicate ID '+id);
  set.add(id);
}
function freeze(value){
  if(value && typeof value==='object'){
    for(const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
  return value;
}

const fields={
  factions:[],variants:['faction','abilities'],
  models:['variant','baseMm','heightMm','moveIn','melee','ranged','abilities','keywords'],
  presets:['variant','units'],
  abilities:['status'],keywords:['status'],upgrades:['status'],
  weapons:['category','hands','abilities','keywords','profiles','armour'],
  battlekit:['category','hands','abilities','keywords','profiles','armour']
};
const bounds={baseMm:[1,200],heightMm:[1,500],moveIn:[1,24],melee:[-6,6],ranged:[-6,6],armour:[-3,0]};
function stats(obj,path,names){
  for(const name of names) integer(obj[name],path+'.'+name,...bounds[name]);
}

// No engine imports, external fetches, or effect dispatch. Input is plain JSON data.
function loadCatalog(input){
  const data=structuredClone(input);
  record(data,'catalog',['version','sources','external',...groups]);
  check(data.version===VERSION,'version','unsupported catalog version');
  const index=new Map(), ids=new Set(), sources=new Set();
  for(const source of list(data.sources,'sources',true)){
    record(source,'source',['id','document','revision']);
    unique(sources,source.id,'source');
    label(source.document,'source.document');
    label(source.revision,'source.revision');
  }
  for(const group of groups){
    for(const row of list(data[group],group,true)){
      const executable=!['factions','presets'].includes(group);
      record(row,group,['id','name','source',...fields[group],...(executable?['effects']:[])]);
      if(executable)validateEffects(row,group);
      unique(ids,row.id,group);
      label(row.name,row.id+'.name');
      check(sources.has(row.source),row.id,'unknown source '+row.source);
      index.set(row.id,{group,row});
    }
  }
  function ref(id,allowed,path){
    key(id,path);
    const hit=index.get(id);
    check(hit && allowed.includes(hit.group),path,'unknown '+allowed.join('/')+' reference '+id);
    return hit.row;
  }
  function refs(values,group,path){
    const seen=new Set();
    for(const id of list(values,path)){
      unique(seen,id,path);
      ref(id,[group],path);
    }
  }
  for(const {group,row:r} of index.values()){
    const path=r.id;
    if(fields[group].includes('abilities')) refs(r.abilities,'abilities',path+'.abilities');
    if(fields[group].includes('keywords')) refs(r.keywords,'keywords',path+'.keywords');
    if(fields[group].includes('variant')) ref(r.variant,['variants'],path);
    if(group==='variants') ref(r.faction,['factions'],path);
    if(group==='models') stats(r,path,['baseMm','heightMm','moveIn','melee','ranged']);
    if(fields[group].includes('status')){
      check(['manual','metadata','optional','excluded','supported','profile'].includes(r.status),path,'invalid status');
      check((r.status==='supported')===!!r.effects?.length,path,'inconsistent effect status');
    }
    if(group==='weapons'||group==='battlekit'){
      const weapon=group==='weapons';
      const categories=weapon?['melee','ranged','grenade']:['armour','shield','headgear','special','equipment'];
      check(categories.includes(r.category),path,'invalid category');
      integer(r.hands,path+'.hands',0,2);
      stats(r,path,['armour']);
      const modes=new Set();
      for(const p of list(r.profiles,path+'.profiles',weapon)){
        record(p,path+'.profiles',['id','rangeIn','shots','dice','injuryDice','blastIn','traits','hands']);
        unique(modes,p.id,path+'.profiles');
        const at=path+'.'+p.id;
        integer(p.rangeIn,at+'.rangeIn',1,120);
        integer(p.shots,at+'.shots',1,20);
        integer(p.blastIn,at+'.blastIn',0,48);
        for(const k of ['dice','injuryDice']) integer(p[k],at+'.'+k,-6,6);
        if(Object.hasOwn(p,'hands')) integer(p.hands,at+'.hands',0,2);
        const seen=new Set();
        for(const t of list(p.traits,at+'.traits')){
          check(traits.has(t) && !seen.has(t),at,'unknown or duplicate trait '+t);
          seen.add(t);
        }
      }
    }
    if(group==='presets'){
      const units=new Set();
      for(const u of list(r.units,path+'.units',true)){
        record(u,path+'.units',['id','name','template','ducats','glory','overrides','equipment','upgrades']);
        unique(units,u.id,path+'.units');
        const at=path+'.'+u.id;
        label(u.name,at+'.name');
        check(ref(u.template,['models'],at).variant===r.variant,at,'template variant mismatch');
        for(const k of ['ducats','glory']) integer(u[k],at+'.'+k,0,10000);
        record(u.overrides,at+'.overrides',Object.keys(bounds));
        stats(u.overrides,at+'.overrides',Object.keys(u.overrides));
        refs(u.upgrades,'upgrades',at+'.upgrades');
        const equipment=new Set();
        for(const item of list(u.equipment,at+'.equipment')){
          record(item,at+'.equipment',['id','quantity']);
          unique(equipment,item.id,at+'.equipment');
          ref(item.id,['weapons','battlekit'],at);
          integer(item.quantity,at+'.'+item.id+'.quantity',1,40);
        }
      }
    }
  }
  const external=new Set(), mapped=new Set();
  for(const mapping of list(data.external,'external',true)){
    record(mapping,'external',['external','id']);
    unique(external,mapping.external,'external');
    ref(mapping.id,groups,'external');
    mapped.add(mapping.id);
  }
  for(const [id,{group}] of index)
    if(!['factions','variants'].includes(group)) check(mapped.has(id),id,'missing external mapping');
  return freeze(data);
}

function createRoster(catalog,presetId){
  const preset=catalog.presets.find(p=>p.id===presetId);
  check(preset,'preset','unknown ID '+presetId);
  const roster=structuredClone(preset);
  for(const u of roster.units){
    u.equipment=u.equipment.flatMap(({id,quantity})=>
      Array.from({length:quantity},(_,i)=>({id,instanceId:[u.id,id,i+1].join(':')})));
  }
  return roster;
}

module.exports={VERSION,loadCatalog,createRoster};
