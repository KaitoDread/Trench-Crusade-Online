'use strict';

// Only server code defines executable handlers. Catalog rows may reference their IDs.
const phases=new Set(['availability','mode','preSuccess','preInjury','preResult','postResolution',
  'postDeployment','jointActivation','reset']);
const scopes=['activation','turn','battle'];
const registry=Object.freeze({
  mementoMori:Object.freeze({
    priority:50,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_mementomori',
    preResult(ctx,owner,source){
      if(owner!==ctx.target||ctx.result!=='Out of action')return;
      const battle=memory(owner,source,'battle');
      if(battle.used)return;
      battle.used=true;
      battle.effect=source.effect;
      ctx.result='No effect';
      ctx.detail=' (Memento Mori used)';
      ctx.replacement=source;
    }
  }),
  autoCannon:Object.freeze({
    priority:50,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_fullauto',
    mode(ctx,owner,source){
      if(ctx.action!=='shoot'||source.kind!=='equipment')return;
      if(owner.imported&&(owner.gun?.name!=='Auto Cannon'||ctx.cannon))return;
      if(owner.gun?.name!=='Auto Cannon'||ctx.cannon)throw Error('Invalid Auto Cannon loadout');
      ctx.cannon=source.instance;
    }
  }),
  tough:Object.freeze({
    priority:100,
    accepts:(group,row)=>group==='keywords'&&row.id==='kw_tough',
    preResult(ctx,owner,source){
      if(owner!==ctx.target||ctx.result!=='Out of action'||!owner.tough||owner.toughUsed)return;
      const state=memory(owner,source,'battle');
      if(state.used)return;
      state.used=true;
      owner.toughUsed=true;
      owner.tough=false;
      ctx.result='Down';
      ctx.detail=' (Tough used)';
      ctx.replacement=source;
    }
  })
});

function validateEffects(row,group){
  if(!Object.hasOwn(row,'effects'))return;
  if(!Array.isArray(row.effects))throw Error(row.id+': expected effects array');
  const seen=new Set();
  for(const id of row.effects){
    if(typeof id!=='string'||!Object.hasOwn(registry,id))throw Error(row.id+': unsupported effect ID '+String(id));
    if(seen.has(id))throw Error(row.id+': duplicate effect ID '+id);
    if(!registry[id].accepts(group,row))throw Error(row.id+': invalid source for '+id);
    seen.add(id);
  }
}

function rejectClientEffects(value){
  const stack=[value];
  while(stack.length){
    const object=stack.pop();
    if(!object||typeof object!=='object')continue;
    for(const key of Object.keys(object)){
      if(['effect','effects','effectId','effectState','effectSources','modifiers','jointActivation'].includes(key))
        throw Error('Effects are server controlled');
      if(typeof object[key]==='object')stack.push(object[key]);
    }
  }
}

function memory(owner,source,scope){
  if(!scopes.includes(scope)||owner.id!==source.owner)throw Error('Invalid effect state scope or owner');
  const windows=owner.effectState??={};
  const bucket=windows[scope]??={};
  return bucket[source.key]??={};
}

function createHooks(catalog,handlers=registry){
  const definitions=new Map();
  for(const group of ['variants','models','weapons','battlekit','abilities','keywords','upgrades'])
    for(const row of catalog[group])definitions.set(row.id,{row,group});

  function sources(owner){
    const result=[],unique=new Set();
    function visit(id,kind,instance=id){
      const def=definitions.get(id);
      if(!def)throw Error('Unknown effect source '+id);
      const row=def.row;
      if(['optional','excluded'].includes(row.status))return;
      for(const effect of row.effects||[]){
        if(!Object.hasOwn(handlers,effect))throw Error('Unknown executable effect '+effect);
        const key=JSON.stringify([owner.id,kind,instance,id,effect]);
        if(unique.has(key))throw Error('Duplicate effect source '+key);
        unique.add(key);
        const priority=handlers[effect].priority;
        if(!Number.isSafeInteger(priority))throw Error('Invalid effect priority');
        result.push({key,owner:owner.id,kind,instance,id,effect,priority});
      }
      for(const ability of row.abilities||[])visit(ability,kind,instance);
      for(const keyword of row.keywords||[]){
        if(keyword!=='kw_tough')visit(keyword,'keyword',instance);
      }
    }
    // Only catalogKit can establish this trusted association. External IDs on a
    // legacy draft alone never grant a template's executable effects.
    if(owner.catalogUnit){
      if(!owner.imported||owner.variant)visit(owner.variant,'variant');
      if(!owner.imported||owner.importTemplate)visit(owner.modelId,'model');
      for(const item of owner.equipment)visit(item.id,'equipment',item.instanceId);
      for(const id of owner.upgrades)visit(id,'upgrade');
    }
    // The editable legacy flag is authoritative for both catalog and v1 units.
    if(owner.tough||owner.toughUsed)visit('kw_tough','keyword');
    return result;
  }

  function ordered(owners){
    const jobs=[];
    for(const owner of new Set(owners.filter(Boolean)))
      for(const source of sources(owner))jobs.push({owner,source});
    // Stable ties retain actor before target, then declaration and equipment order.
    return jobs.sort((a,b)=>a.source.priority-b.source.priority);
  }

  function run(phase,owners,ctx){
    if(!phases.has(phase))throw Error('Unknown effect phase '+phase);
    for(const {owner,source} of ordered(owners)){
      const handler=handlers[source.effect][phase];
      if(!handler)continue;
      handler(ctx,owner,source,(field,amount)=>{
        const allowed=phase==='preSuccess'?['mod']:phase==='preInjury'?['mod','adjust']:[];
        if(!allowed.includes(field)||!Number.isInteger(amount)||!Number.isInteger(ctx.pending[field]))
          throw Error('Invalid effect modifier');
        ctx.pending[field]+=amount;
        (ctx.pending.modifiers??=[]).push({phase,field,amount,source});
      });
    }
    return ctx;
  }

  function reset(state,scope){
    const depth=scopes.indexOf(scope);
    if(depth<0)throw Error('Invalid reset scope');
    run('reset',state.models,{state,scope});
    for(const m of state.models){
      if(!m.effectState)continue;
      if(scope==='battle'&&m.toughUsed){
        m.tough=true;
        m.toughUsed=false;
      }
      for(const name of scopes.slice(0,depth+1))delete m.effectState[name];
      if(!Object.keys(m.effectState).length)delete m.effectState;
    }
    delete state.jointActivation;
  }

  function joint(state,members){
    const models=members.map(id=>state.models.find(m=>m.id===id));
    if(models.length!==2||new Set(members).size!==2||models.some(m=>!m||m.side!==models[0].side||m.status==='Out'))
      throw Error('Invalid joint activation members');
    if(state.jointActivation||!members.includes(state.active))throw Error('Stale joint activation');
    state.jointActivation={members:[...members],hits:{}};
    run('jointActivation',models,{state,joint:state.jointActivation});
  }

  // Decisions are data only. Re-bind to the same trusted source on each answer.
  function deployment(state){
    const queue=[];
    run('postDeployment',state.models,{state,offer(source,options){
      if(!handlers[source.effect]?.choose||!Array.isArray(options)||!options.length||
        options.some(v=>typeof v!=='string'||!v)||new Set(options).size!==options.length)
        throw Error('Invalid deployment choice');
      queue.push({source,options:[...options]});
    }});
    if(queue.length)prompt(state,queue);
  }
  function prompt(state,queue){
    const [{source,options},...remaining]=queue;
    const owner=state.models.find(m=>m.id===source.owner);
    state.pending={kind:'effectChoice',stage:'postDeployment',key:'effect-'+(state.rev+1),
      id:owner.id,rollerSide:owner.side,source,options,remaining};
  }
  function choose(state,command){
    const p=state.pending;
    if(p?.kind!=='effectChoice'||p.stage!=='postDeployment'||command.type!=='chooseEffect'||
       command.key!==p.key||!p.options.includes(command.choice))throw Error('Invalid or stale effect choice');
    const owner=state.models.find(m=>m.id===p.id);
    const source=owner&&sources(owner).find(s=>s.key===p.source.key);
    if(!source||!handlers[source.effect].choose||owner.side!==p.rollerSide)throw Error('Stale effect source');
    if(command.actor!=null&&command.actor!=='shared'&&command.actor!==owner.side)throw Error('Wrong effect owner');
    state.pending=null;
    handlers[source.effect].choose({state,choice:command.choice},owner,source);
    if(p.remaining.length)prompt(state,p.remaining);
  }

  function stamp(owners){
    return ordered(owners).map(job=>job.source.key);
  }
  function syncLegacy(owner){
    // A manual correction can disable both flags before re-enabling Tough.
    const source=sources({...owner,tough:true}).find(x=>x.effect==='tough');
    if(owner.toughUsed)memory(owner,source,'battle').used=true;
    else if(owner.effectState?.battle)delete owner.effectState.battle[source.key];
  }
  return {sources,run,reset,joint,stamp,syncLegacy,deployment,choose};
}

module.exports={createHooks,validateEffects,memory,rejectClientEffects};
