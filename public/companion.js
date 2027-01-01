// Shared by import, draft editing and server loadBand. IDs never come from display text.
function companionId(value){
  if(typeof value!=='string'||!/^[a-zA-Z0-9_.:-]{1,128}$/.test(value))
    throw Error('Expected an external ID of 1–128 letters, digits, dots, colons, underscores or hyphens.');
  return value;
}
function modelIdentity({name,role,modelId}){
  function text(value,limit,field){
    if(typeof value!=='string'||!value.trim()||value.length>limit||/[\r\n]/.test(value))
      throw Error('Expected '+field+' of 1–'+limit+' characters.');
    return value.trim();
  }
  const type=text(role,128,'a model type');
  // An unnamed recruit uses its full type as its display name.
  const result={name:name===role?type:text(name,48,'a custom model name'),role:type};
  if(modelId!==undefined)result.modelId=companionId(modelId);
  return result;
}

// The legacy editor separates abilities with commas. Keep the Cleric's ability atomic.
const clericAura='Onward, Christian Soldiers!';
function companionAbilities(value){
  const parts=value.split(',').map(x=>x.trim()).filter(Boolean);
  for(let i=0;i+1<parts.length;i++){
    if(parts[i]+', '+parts[i+1]===clericAura)parts.splice(i,2,clericAura);
  }
  return parts;
}

// Convert only the roster fields needed for play. Never fetch links from an export.
function legacyCompanionRoster(source) {
  const fail = message => { throw Error(message); };
  const label = value => typeof value==='string' && value.trim() && value.length<=48 &&
    !/[\r\n]/.test(value) ? value.trim() : fail('Expected a name of 1–48 characters.');
  const number = (value,min,max,key) => {
    if(typeof value==='string' && /^[+-]?\d+$/.test(value)) value=Number(value);
    if(!Number.isInteger(value)||value<min||value>max) fail('Check '+key+' ('+min+' to '+max+').');
    return value;
  };
  const list = (values=[],limit=40) => Array.isArray(values)&&values.length<=limit ? values : fail('Invalid or oversized list.');
  const names = (items,key) => list(items).map(item=>label(item[key+'-name']));
  const models=list(source?.models,24);
  if(!models.length) fail('Choose a Trench Companion export with 1–24 models.');
  const band={name:label(source['warband-name']),units:[]};
  const sizes=new Map(), weapons=new Map();
  const group=(map,id,name,unit)=>{
    if(!map.has(id))map.set(id,{name,units:[]});
    const entry=map.get(id);
    if(entry.name!==name)fail('Conflicting names for '+id);
    entry.units.push(unit);
  };
  models.forEach((m,i)=>{
    try {
      const move=/^(\d+)["″](?:\/(.+))?$/.exec(m['stat-move']);
      const notes=[];
      function note(title,items){if(items.length)notes.push(title+' · '+items.join(', '));}
      const keywords=names(m.keywords,'keyword');
      const u={
        ...modelIdentity({name:m.name==null||m.name===''?m['model-name']:m.name,
          role:m['model-name'],modelId:companionId(m['model-id'])}),
        m:number(move?.[1],1,24,'movement'),melee:number(m['stat-melee'],-6,6,'melee'),
        ranged:number(m['stat-ranged'],-6,6,'ranged'),armour:Math.abs(number(m['stat-armour'],-3,3,'armour')),
        cost:number(m.cost?.ducats,0,10000,'ducats'),glory:number(m.cost?.glory??0,0,10000,'glory'),
        base:32,height:40,dashBonus:0,tough:keywords.includes('TOUGH'),
        abilities:[...new Set([...names(m.abilities,'ability'),...keywords.filter(k=>['STRONG','NEGATE HEAVY','NEGATE FIRE','NEGATE GAS','NEGATE SHRAPNEL'].includes(k)).map(k=>k.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()))])],gear:[],blades:[],gun:null
      };
      group(sizes,u.modelId,u.role,u);
      if(move[2])note('Movement',[label(move[2])]);
      note('Keywords',keywords);
      for(const key of ['upgrade','advancement','injury']){
        note(key==='injury'?'Injuries':key==='upgrade'?'Upgrades':'Advancements',
          names(m[key==='injury'?'injuries':key+'s'],key));
      }
      for(const item of list(m.equipment)){
        const name=label(item['equipment-name']),type=label(item['equipment-type']).toLowerCase();
        note(name,names(item['equipment-abilities'],'ability'));
        if(type==='melee weapon'&&u.blades.length<2){
          u.blades.push({name,bonus:name==='Sacrificial Blade'?2:0});
        }else{
          if(type==='ranged weapon'&&!u.primary){
            group(weapons,companionId(item['equipment-id']),name,u);
            u.primary=name;
          }else if(type==='ranged weapon'||type==='melee weapon')note('Manual weapon',[name]);
          u.gear.push(name);
        }
      }
      u.notes=notes.join('\n');
      if(u.notes.length>1200||u.gear.length>8||u.abilities.length>12||u.gear.some(x=>x.includes(','))||
         u.abilities.some(x=>x.includes(',')&&x!==clericAura))
        fail('Profile exceeds editor limits or contains a comma in an item.');
      band.units.push(u);
    }catch(error){fail('Model '+(i+1)+' · '+error.message);}
  });
  return {band,sizes,weapons};
}
// Retain the flat v1 interface for older callers. The editor and server share reviewCompanion.
function companionRoster(source,options){
  return options===undefined?legacyCompanionRoster(source):reviewCompanion(source,options.profiles,options.catalog,options.complete);
}
if(typeof module==='object')module.exports=Object.assign(companionRoster,{modelIdentity,companionAbilities});


// Imported snapshots retain source order and effective values. Only IDs from the
// matching catalog group can reach the battle adapter. Extras stay descriptive.
function reviewCompanion(source,profiles={},catalog=require('../data/index.cjs'),complete=false){
  const make=typeof createWarbandBuilder==='function'?createWarbandBuilder:require('./builder.js');
  const b=make(catalog);
  const check=(ok,message)=>{if(!ok)throw Error(message);};
  const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
  function text(value,limit=128){
    check(typeof value==='string'&&value.trim()&&value.length<=limit&&!/[\x00-\x1f]/.test(value),'Invalid text (1–'+limit+' characters).');
    return value.trim();
  }
  function number(value,min,max,key){
    if(typeof value==='string'&&/^[+-]?\d+$/.test(value))value=Number(value);
    check(Number.isInteger(value)&&value>=min&&value<=max,'Check '+key+' ('+min+' to '+max+').');
    return value;
  }
  function list(items=[]){
    check(Array.isArray(items)&&items.length<=64&&items.every(plain),'Invalid or oversized list.');
    return items;
  }
  check(plain(source)&&plain(profiles)&&Array.isArray(source.models)&&source.models.length&&source.models.length<=24,'Choose a Companion export with 1–24 models.');
  const warnings=[],records=[],sizes=new Map(),weapons=new Map(),used=new Set();
  const band={name:text(source['warband-name'],48),units:[]};
  const mappings=new Map(catalog.external.map(e=>[String(e.external),e.id]));
  const groups={model:catalog.models,equipment:b.items,keyword:catalog.keywords,ability:catalog.abilities,upgrade:[...catalog.upgrades,b.defs.get('ab_trenchmole')]};
  function identify(kind,row){
    const id=row[kind+'-id'],name=row[kind+'-name'];
    if(id!=null)companionId(id);
    if(name!=null)text(name);
    const pool=groups[kind]||[];
    const matches=pool.filter(x=>x.name===name);
    const known=id!=null?pool.find(x=>x.id===(mappings.get(id)||id)):matches.length===1?matches[0]:undefined;
    check(id||name,'Missing '+kind+' identity.');
    return {id:id||known?.id,name:name||known?.name||id,known};
  }
  function header(key){
    const value=source[key+'-id']??source['warband-'+key+'-id']??source[key]??source['warband-'+key]??source[key+'-name'];
    if(value==null)return;
    if(plain(value))return text(value.id??value.name??value[key+'-id']??value[key+'-name']);
    return text(typeof value==='number'?String(value):value);
  }
  const faction=header('faction'),variant=header('variant')??header('subfaction')??header('faction-variant')??header('sub-faction');
  const rosterId=source['warband-id'];
  if(rosterId!=null)companionId(String(rosterId));
  const preset=catalog.presets.find(p=>p.id===mappings.get(String(rosterId)));
  const aliases=new Map([
    ['fc_newantioch','antioch'],['fc_trenchpilgrim','pilgrims'],
    ['fc_newantioch_fv_redbrigade','red'],['The Red Brigade','red'],
    ['fc_trenchpilgrim_fv_warpilgimageofsaintmethodius','methodius'],
    ['War Pilgrimage of Saint Methodius','methodius']
  ]);
  const factionDef=catalog.factions.find(x=>[x.id,x.name].includes(aliases.get(faction)||faction));
  let variantDef=variant?catalog.variants.find(x=>[x.id,x.name].includes(aliases.get(variant)||variant)):
    catalog.variants.find(x=>x.id===preset?.variant);
  if(faction&&variantDef&&factionDef?.id!==variantDef.faction){
    warnings.push('Faction and variant conflict · no variant effects applied.');
    variantDef=undefined;
  }
  if(variant&&!variantDef)warnings.push('Manual variant · '+variant);
  if(faction&&!factionDef)warnings.push('Manual faction · '+faction);
  const identity={faction,variant,rosterId};
  if(variant&&preset&&variantDef?.id!==preset.variant)warnings.push('Variant differs from stored preset · keeping export.');

  if(!variant&&!variantDef)warnings.push('Variant not supplied · no variant effects applied.');
  const portable=companionPayload({source}).source;
  const localOnly=Object.keys(source).filter(k=>!Object.hasOwn(portable,k));
  if(localOnly.length)warnings.push('Local export metadata · '+localOnly.join(', '));
  function profile(key,fields){
    if(!Object.hasOwn(profiles,key))return {};
    used.add(key);
    const p=profiles[key];
    check(plain(p)&&Object.keys(p).every(k=>fields.includes(k)),'Invalid completion fields.');
    return p;
  }
  source.models.forEach((m,index)=>{
    try{
      check(plain(m),'Invalid model.');
      const report=msg=>warnings.push('Model '+(index+1)+' · '+msg);
      const {known:model,id:modelId,name:role}=identify('model',m);
      const who=modelIdentity({name:m.name==null||m.name===''?role:m.name,role,modelId});
      if(m.cost!=null)check(plain(m.cost),'Invalid cost.');
      const extras=Object.keys(m).filter(k=>!Object.hasOwn(portable.models[index],k));
      if(extras.length)report('Local model metadata · '+extras.join(', '));
      const notes=[],refs=[];
      if(faction||variant)notes.push([faction,variant].filter(Boolean).join(' · '));
      function reference(kind,row){
        const x=identify(kind,row);
        const desc=x.name+(x.id?' ['+x.id+']':'');
        if(x.known&&row[kind+'-id']==null)report('Exact catalog name match · '+desc);
        if(!x.known)report('Manual '+kind+' · '+desc);
        else if(x.known.name!==x.name)report('ID matches '+x.known.name+' · exported as '+x.name);
        else if(x.known.status&&x.known.status!=='supported')report(x.known.status+' · '+desc);
        refs.push(kind+' · '+desc);
        return x;
      }
      if(!model)report('Manual model · '+role+' ['+(modelId||'no ID')+']');
      else if(model.name!==role)report('Model ID matches '+model.name+' · exported as '+role);
      const variantId=variantDef?.id;
      if(!modelId)report('No model ID · manual profile.');
      if(model&&m['model-id']==null)report('Exact catalog name match · '+model.id);
      if(model&&variantId&&model.variant!==variantId)report('Model belongs to another catalog variant.');
      const key='model-'+index,fill=profile(key,['base','height','m','melee','ranged','armour','cost','glory']);
      const fields=[];
      function stat(k,title,value,min,max,optional=false){
        if(value==null||value===''){
          if(optional)return 0;
          fields.push([title,min,max,fill[k]??'',k]);
          if(!complete&&fill[k]==null)return undefined;
          return number(fill[k],min,max,title);
        }
        return number(value,min,max,title);
      }
      const move=m['stat-move'];
      const parsed=typeof move==='string'?/^(\d+)(?:["″])?(?:\/(.+))?$/.exec(move):null;
      const stats={
        m:stat('m','Movement',parsed?.[1]??move,1,24),
        melee:stat('melee','Melee',m['stat-melee'],-6,6),
        ranged:stat('ranged','Ranged',m['stat-ranged'],-6,6),
        armour:stat('armour','Armour',m['stat-armour'],-3,3),
        cost:stat('cost','Ducats',m.cost?.ducats,0,10000),
        glory:stat('glory','Glory',m.cost?.glory,0,10000,true)
      };
      if(parsed?.[2])notes.push('Movement · '+text(parsed[2]));
      for(const [k,title,min,max,initial] of [
        ['base','Base mm',10,100,m['base-mm']??m.baseMm??model?.baseMm],
        ['height','Height mm',10,150,m['height-mm']??m.heightMm??model?.heightMm]]){
        const value=fill[k]??initial;
        fields.push([title,min,max,value??'',k]);
        if(complete||value!=null)stats[k]=number(value,min,max,title);
      }
      sizes.set(key,{name:who.name+' · '+role,fields});
      if(fields.some(f=>f[3]===''))report('Required · '+fields.filter(f=>f[3]==='').map(f=>f[0]).join(', '));
      const attributes={};
      for(const [kind,prop] of Object.entries({ability:'abilities',keyword:'keywords',upgrade:'upgrades',injury:'injuries',advancement:'advancements'}))
        attributes[kind]=list(m[prop]).map(x=>reference(kind,x).known?.id).filter(Boolean);
      const id='import-'+(index+1),equipment=[],manual=[],counts=new Map();
      for(const [j,e] of list(m.equipment).entries()){
        const x=reference('equipment',e),item=x.known;
        const type=text(e['equipment-type']??item?.category??'equipment').toLowerCase();
        const quantity=number(e.quantity??e['equipment-quantity']??1,1,64,'quantity');
        check(equipment.length+manual.length+quantity<=64,'Too many equipment copies.');
        if(quantity>1)refs.push('Quantity ×'+quantity);
        for(const ability of list(e['equipment-abilities']))reference('ability',ability);
        if(item){
          const category=type.replace(/ weapons?$/,'').replace(/^grenades$/,'grenade');
          if(['ranged','melee','grenade'].includes(category)&&category!==item.category)
            report('Equipment type conflict · '+x.name+' uses catalog '+item.category);
          counts.set(item.id,(counts.get(item.id)||0)+quantity);
        }
        if(item&&!item.manual){
          for(let n=0;n<quantity;n++)equipment.push({id:item.id,instanceId:id+':'+equipment.length});
          continue;
        }
        if(item)report('Manual equipment · '+item.name);
        const entry={id:x.id,name:x.name,category:type,...(item?.rangeIn?{rangeIn:item.rangeIn,areaOnly:!!item.areaOnly}:{})};
        const ranged=['ranged weapon','ranged','grenade','grenades'].includes(type);
        const melee=['melee weapon','melee'].includes(type);
        if(ranged||melee){
          const k='item-'+index+'-'+j;
          const values=profile(k,ranged?['range','shots']:['bonus']);
          const fields=ranged?[['Range ″',1,72,values.range??'','range'],['Shots',1,6,values.shots??1,'shots']]:
            [['Injury dice',-3,6,values.bonus??'','bonus']];
          weapons.set(k,{name:who.name+' · '+x.name,fields});
          if(ranged&&values.range!=null)entry.profile={range:number(values.range,1,72,'range'),shots:number(values.shots,1,6,'shots'),bonus:0};
          if(melee&&values.bonus!=null)entry.profile={bonus:number(values.bonus,-3,6,'injury dice')};
        }
        for(let n=0;n<quantity;n++)manual.push(structuredClone(entry));
      }
      b.checkInnateGear(model?.id,equipment);
      if(counts.has('eq_machinearmour')){
        check(!counts.has('eq_trenchshield'),'Bulky prohibits a Trench Shield.');
        if(stats.base!=null)stats.base=Math.max(40,stats.base);
      }
      if(attributes.upgrade.includes('up_machinearmour'))check(model?.id==='md_mechanisedheavyinfantry'&&counts.has('eq_machinearmour')&&!counts.has('eq_reinforcedarmour'),'Invalid Machine Armour replacement.');
      const upgrades=attributes.upgrade;
      if(equipment.filter(x=>['ranged','grenade'].includes(b.defs.get(x.id).category)).length>1)
        report('Multiple ranged profiles · choose a catalog weapon when shooting.');
      if(model&&m.abilities!==undefined){
        for(const required of model.abilities)if(!attributes.ability.includes(required))
          report('Missing template ability · '+b.defs.get(required).name);
      }
      if(model){
        const expected={m:model.moveIn,melee:model.melee,ranged:model.ranged,base:model.baseMm,height:model.heightMm};
        try{
          const built=b.unit({template:model.id,name:'Import',equipment:Array.from(counts,([id,quantity])=>({id,quantity})),upgrades},model.variant,index);
          expected.ranged=built.overrides.ranged;
          expected.armour=Math.abs(built.overrides.armour);
          if(!manual.length){expected.cost=built.ducats;expected.glory=built.glory;}
          built.warnings.forEach(report);
        }catch(e){report('Manual validation · '+e.message);}
        for(const [k,v] of Object.entries(expected))
          if(stats[k]!=null&&(k==='armour'?Math.abs(stats[k]):stats[k])!==v)report(k+' conflict · catalog '+v+', keeping export '+stats[k]);
      }
      const unit={id,template:model?.id,name:who.name,equipment,manual,upgrades,ducats:stats.cost,glory:stats.glory,
        overrides:{baseMm:stats.base,heightMm:stats.height,moveIn:stats.m,melee:stats.melee,ranged:stats.ranged,armour:stats.armour}};
      const draft=b.draftUnit(unit,variantId,true);
      Object.assign(draft,who,stats,{armour:Math.abs(stats.armour??0)});
      if(m.abilities!==undefined&&model){
        const supplied=attributes.ability.map(id=>b.defs.get(id).name);
        draft.abilities=draft.abilities.filter(a=>!model.abilities.some(id=>b.defs.get(id).name===a)||supplied.includes(a));
      }
      if(m.keywords!==undefined){
        draft.tough=attributes.keyword.includes('kw_tough');
        draft.abilities=draft.abilities.filter(x=>!['Strong','Negate Heavy','Negate Shrapnel'].includes(x));
        for(const kw of ['kw_strong','kw_negate_kw_heavy','kw_negate_kw_shrapnel'])
          if(attributes.keyword.includes(kw))draft.abilities.push(b.defs.get(kw).name.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()));
      }
      if(model?.abilities.includes('ab_mementomori')&&draft.tough)throw Error('Memento Mori conflicts with Tough.');
      for(const x of manual){
        if(!x.profile)continue;
        const weapon={name:'Manual · '+x.name,...x.profile};
        if(weapon.range&&!draft.gun)draft.gun=weapon;
        else if(!weapon.range&&draft.blades.length<2)draft.blades.push(weapon);
        else continue;
        x.active=true;
      }
      draft.notes=[...notes,...refs].join('\n');
      unit.imported={...identity,model:structuredClone(portable.models[index])};
      if(m.keywords!==undefined)unit.combatKeywords=attributes.keyword;
      unit.activeTemplate=model&&(!model.abilities.includes('ab_mementomori')||m.abilities===undefined||attributes.ability.includes('ab_mementomori'))?model.id:null;
      records.push({draft,unit,variant:variantId});
      band.units.push(draft);
    }catch(e){throw Error('Model '+(index+1)+' · '+e.message);}
  });
  check(Object.keys(profiles).every(k=>used.has(k)),'Stale completion fields.');
  return {band,records,warnings:[...new Set(warnings)],sizes,weapons,identity};
}
// Keep export URLs, account data and unrelated top-level fields in local storage.
function companionPayload({version,source,profiles}){
  const pick=(obj,keys)=>Object.fromEntries(Object.entries(obj).filter(([k])=>keys.includes(k)));
  const values=pick(source,['warband-id','warband-name',...['faction','variant','subfaction','faction-variant','sub-faction']
    .flatMap(k=>[k,k+'-id',k+'-name','warband-'+k,'warband-'+k+'-id'])]);
  values.models=source.models.map(m=>{
    if(!m||typeof m!=='object')throw Error('Invalid model.');
    return pick(m,['name','model-id','model-name','stat-move','stat-melee','stat-ranged','stat-armour',
      'base-mm','height-mm','baseMm','heightMm','cost','equipment','abilities','keywords','upgrades','injuries','advancements']);
  });
  return {version,source:values,profiles};
}
if(typeof module==='object')Object.assign(module.exports,{reviewCompanion,companionPayload});
