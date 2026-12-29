// Convert only the roster fields needed for play. Never fetch links from an export.
function companionRoster(source) {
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
        name:label(m.name||m['model-name']),role:label(m['model-name']),
        m:number(move?.[1],1,24,'movement'),melee:number(m['stat-melee'],-6,6,'melee'),
        ranged:number(m['stat-ranged'],-6,6,'ranged'),armour:Math.abs(number(m['stat-armour'],-3,3,'armour')),
        cost:number(m.cost?.ducats,0,10000,'ducats'),glory:number(m.cost?.glory??0,0,10000,'glory'),
        base:32,height:40,dashBonus:0,tough:keywords.includes('TOUGH'),
        abilities:[...new Set([...names(m.abilities,'ability'),...keywords.filter(k=>['STRONG','NEGATE HEAVY','NEGATE FIRE','NEGATE GAS','NEGATE SHRAPNEL'].includes(k)).map(k=>k.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()))])],gear:[],blades:[],gun:null
      };
      group(sizes,label(m['model-id']),u.role,u);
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
            group(weapons,label(item['equipment-id']),name,u);
            u.primary=name;
          }else if(type==='ranged weapon'||type==='melee weapon')note('Manual weapon',[name]);
          u.gear.push(name);
        }
      }
      u.notes=notes.join('\n');
      if(u.notes.length>1200||u.gear.length>8||u.abilities.length>12||[...u.gear,...u.abilities].some(x=>x.includes(',')))
        fail('Profile exceeds editor limits or contains a comma in an item.');
      band.units.push(u);
    }catch(error){fail('Model '+(i+1)+' · '+error.message);}
  });
  return {band,sizes,weapons};
}
if(typeof module==='object')module.exports=companionRoster;
