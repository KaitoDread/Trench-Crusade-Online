'use strict';

// Only server code defines executable handlers. Catalog rows may reference their IDs.
const phases=new Set(['availability','mode','preSuccess','preInjury','preResult','postResolution',
  'postDeployment','jointActivation','reset','regeneration']);
const scopes=['activation','turn','battle'];
const registry=Object.freeze({
  fierceLoyalty:Object.freeze({
    priority:20,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_packloyalty',
    postDeployment({state,offer},dog,source){
      if(!dog.abilities.includes('Fierce Loyalty'))return;
      const ids=state.models.filter(m=>m.side===dog.side&&m.modelId!=='md_trenchcompanion_attack').map(m=>m.id);
      if(ids.length)offer(source,ids);
    },
    choose({state,choice},dog){
      const owner=state.models.find(m=>m.id===choice);
      dog.ownerId=owner.id;
      const faction=id=>['kw_antioch','kw_pilgrim'].includes(id);
      dog.combatKeywords=[...dog.combatKeywords.filter(k=>!faction(k)),...(owner.combatKeywords||[]).filter(faction)].sort();
    }
  }),
  loyalHound:Object.freeze({
    priority:30,
    accepts:(group,row)=>group==='upgrades'&&row.id==='up_trenchdog_fireteam',
    postDeployment({state,offer},dog,source){
      if(dog.modelId!=='md_trenchcompanion_attack')return;
      const ids=state.models.filter(m=>m.side===dog.side&&m!==dog).map(m=>m.id);
      if(ids.length)offer(source,['skip',...ids]);
    },
    choose({state,choice},dog){
      if(choice==='skip')return;
      const friend=state.models.find(m=>m.id===choice);
      if(dog.houndPartner||friend?.houndPartner||friend?.side!==dog.side||friend===dog)throw Error('Fireteam member unavailable');
      dog.houndPartner=friend.id;
      friend.houndPartner=dog.id;
    }
  }),
  strengthThroughPain:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_strengththroughpain',
    preSuccess(ctx,owner,source,modify){
      const p=ctx.pending;
      if(owner!==ctx.actor||!['fight','strike'].includes(p.kind)||p.profile?.pistol||!owner.abilities.includes('Strength Through Pain'))return;
      if(p.kind==='fight')p.protectedRoll=true;
      modify('mod',owner.blood);
      p.details.push('Strength Through Pain +'+owner.blood+'D');
    }
  }),
  prisoner:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&['ab_maddash','ab_feebleflailing'].includes(row.id),
    preSuccess(ctx,owner,source,modify){
      const p=ctx.pending;
      if(owner!==ctx.actor)return;
      if(owner.imported?.model?.abilities&&!owner.imported.model.abilities.some(x=>x['ability-id']===source.id))return;
      if(source.id==='ab_maddash'&&p.kind==='dash'&&p.risky)modify('mod',1);
      if(source.id==='ab_feebleflailing'&&['fight','strike'].includes(p.kind)&&p.profile?.id==='eq_unarmed_nopenalty')modify('mod',-1);
    }
  }),
  movementDice:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&['ab_agile','ab_mountaineer','ab_advanceddesign'].includes(row.id),
    preSuccess(ctx,owner,source,modify){
      const p=ctx.pending;
      if(owner!==ctx.actor||!p.risky)return;
      // Safe routes and ladders do not generate a Risky Climb check.
      const bonus=source.id==='ab_mountaineer'&&p.kind==='climb'?'Ropes and Pitons':
        source.id==='ab_agile'&&owner.abilities.includes('Agile')&&['climb','jump','dive','dash'].includes(p.kind)?'Agile':
        source.id==='ab_advanceddesign'&&p.kind==='dash'&&p.boost?'Advanced Design':null;
      if(!bonus||p.modifiers?.some(entry=>entry.source.id===source.id))return;
      const dice=bonus==='Advanced Design'?2:1;
      modify('mod',dice);
      p.details.push(bonus+' +'+dice+'D');
    }
  }),
  companionAgile:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_fourpaws',
    preSuccess(ctx,owner,source,modify){
      const p=ctx.pending;
      if(owner!==ctx.actor||!p.risky||!['dash','climb','jump'].includes(p.kind))return;
      if(owner.imported?.model?.abilities&&!owner.imported.model.abilities.some(x=>x['ability-id']==='ab_fourpaws'))return;
      modify('mod',1);
      p.details.push('Agile +1D');
    }
  }),
  steadfast:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_steadfast',
    preResult(ctx,owner,source){
      if(owner!==ctx.target||ctx.raw!=='Down'||ctx.result!=='Down')return;
      ctx.result='Minor hit';
      ctx.detail=' (Steadfast)';
      ctx.replacement=source;
    }
  }),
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
  absoluteFaith:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_absolutefaith',
    preSuccess(ctx,owner){
      const p=ctx.pending;
      if(owner===ctx.actor&&p.kind==='shoot'&&owner.abilities.includes('Absolute Faith')){
        p.protectedRoll=true;
        p.details.push('Absolute Faith · no opponent Blood penalty');
      }
    }
  }),
  ballisticBox:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_ballisticboxarmour',
    preInjury(ctx,owner,source,modify){
      const p=ctx.pending;
      if(owner!==ctx.target||!p.shrapnel||p.boxApplied)return;
      p.boxApplied=true;
      modify('mod',-1);
      p.details.push('Ballistic Box Armour −1 injury die');
    }
  }),
  blessedStigmata:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_blessedstigmata',
    regeneration(ctx,owner){
      if(owner===ctx.actor&&ctx.removed&&owner.abilities.includes('Blessed Stigmata'))
        owner.blessing=Math.min(6,owner.blessing+1);
    }
  }),
  aim:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_aim',
    availability(ctx,owner){
      if(owner===ctx.actor&&ctx.action==='aim')ctx.canAim=true;
    },
    postResolution(ctx,owner){
      if(owner===ctx.actor&&ctx.pending.kind==='aim'&&ctx.raw!=='Failure')owner.aimed=true;
    }
  }),
  dangerous:Object.freeze({
    priority:50,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_dangerous',
    postResolution(ctx,owner,source){
      const p=ctx.pending;
      if(ctx.actor===owner&&p.profile?.instanceId===source.instance&&ctx.raw!=='Failure')
        owner.blood=Math.min(6,owner.blood+1);
    }
  }),
  weaponInjury:Object.freeze({
    priority:40,
    accepts:(group,row)=>group==='abilities'&&['ab_despatch','ab_liquidfire','ab_tungstenorichalcumalloyshot'].includes(row.id),
    preInjury(ctx,owner,source,modify){
      const p=ctx.pending;
      if(ctx.actor!==owner||source.instance!==p.weaponInstance)return;
      if(source.id==='ab_tungstenorichalcumalloyshot'&&!p.long){
        modify('mod',1);
        p.details.push('Alloy Shot +1 injury die');
      }
      if(source.id==='ab_despatch'&&ctx.target.status==='Down'||source.id==='ab_liquidfire'&&p.critical){
        modify('adjust',ctx.target.armour||0);
        p.details.push('Ignore Armour · '+(source.id==='ab_despatch'?'Despatch':'Liquid Fire'));
      }
    }
  }),
  autoCannon:Object.freeze({
    priority:50,
    accepts:(group,row)=>group==='abilities'&&row.id==='ab_fullauto',
    mode(ctx,owner,source){
      if(ctx.action!=='shoot'||source.kind!=='equipment')return;
      if(ctx.weaponInstance){
        if(ctx.weaponInstance===source.instance)ctx.cannon=source.instance;
        return;
      }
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
      for(const item of owner.equipment)if(!owner.consumed?.includes(item.instanceId))visit(item.id,'equipment',item.instanceId);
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
  // Per-side choices follow individual deployment effects (including the extra Hound pair).
  function deployment(state,warbands=false){
    if(warbands){
      const teams=[],wear=[];
      for(const side of ['A','B']){
        const models=state.models.filter(m=>m.side===side&&m.status!=='Out');
        const brigade=models.some(m=>m.catalogUnit&&m.variant==='red');
        if(brigade||models.some(m=>m.catalogUnit&&m.combatKeywords?.includes('kw_antioch')))
          teams.push({kind:'fireteams',rollerSide:side,pairs:[]});
        const ducats=models.reduce((n,m)=>n+m.cost,0);
        if(brigade&&ducats>=200)wear.push({kind:'wear',rollerSide:side,ducats,
          remaining:Math.floor(ducats/200),assigned:[]});
      }
      if(teams.length||wear.length)state.setupQueue=[...teams,...wear];
    }
    const queue=[];
    run('postDeployment',state.models,{state,offer(source,options){
      if(!handlers[source.effect]?.choose||!Array.isArray(options)||!options.length||
        options.some(v=>typeof v!=='string'||!v)||new Set(options).size!==options.length)
        throw Error('Invalid deployment choice');
      queue.push({source,options:[...options]});
    }});
    if(queue.length)prompt(state,queue);
    if(!state.pending)nextSetup(state);
  }
  function prompt(state,queue){
    let [{source,options},...remaining]=queue;
    const owner=state.models.find(m=>m.id===source.owner);
    if(source.effect==='loyalHound'){
      options=options.filter(id=>id==='skip'||!state.models.find(m=>m.id===id)?.houndPartner);
      if(owner.houndPartner||options.length===1){if(remaining.length)prompt(state,remaining);return;}
    }
    state.pending={kind:'effectChoice',stage:'postDeployment',key:'effect-'+(state.rev+1)+'-'+source.effect+'-'+owner.id,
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
    if(!state.pending)nextSetup(state);
  }

  function nextSetup(state){
    while(state.setupQueue?.length){
      const step=state.setupQueue[0],side=step.rollerSide;
      const friends=state.models.filter(m=>m.side===side&&m.status!=='Out');
      let eligible;
      if(step.kind==='fireteams'){
        eligible=friends.filter(m=>!m.houndPartner&&!m.fireteamPartner);
        if(step.pairs.length===2||eligible.length<2){state.setupQueue.shift();continue;}
      }else{
        if(!step.remaining){state.setupQueue.shift();continue;}
        eligible=friends.filter(m=>m.blood<6);
        const fresh=eligible.filter(m=>!step.assigned.includes(m.id));
        if(fresh.length)eligible=fresh;
      }
      state.pending={...step,stage:'warbandSetup',key:'setup-'+(state.rev+1)+'-'+side,
        options:eligible.map(m=>m.id),title:step.kind==='fireteams'?'Fireteams':'Wear and Tear'};
      return;
    }
    delete state.setupQueue;
  }
  function chooseSetup(state,c){
    const p=state.pending,step=state.setupQueue?.[0];
    if(!step||p.key!==c.key||c.side!=null&&c.side!==p.rollerSide)throw Error('Stale setup choice');
    const member=id=>state.models.find(m=>m.id===id&&p.options.includes(id)&&m.side===p.rollerSide);
    if(step.kind==='fireteams'){
      if(c.type==='finishTeams')state.setupQueue.shift();
      else{
        const a=member(c.first),b=member(c.second);
        if(c.type!=='pairTeam'||!a||!b||a===b)throw Error('Choose two available friendly models');
        a.fireteamPartner=b.id;b.fireteamPartner=a.id;
        step.pairs.push([a.id,b.id]);
        state.log.unshift('Fireteam · '+a.name+' and '+b.name);
      }
    }else{
      const m=member(c.choice);
      if(c.type!=='assignWear'||!m||m.blood>=6)throw Error('Choose an eligible friendly model for Wear and Tear');
      m.blood++;step.assigned.push(m.id);step.remaining--;
      state.log.unshift('Wear and Tear · '+m.name+' +1 Blood');
    }
    state.pending=null;
    nextSetup(state);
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
  return {sources,run,reset,joint,stamp,syncLegacy,deployment,choose,chooseSetup};
}

module.exports={createHooks,validateEffects,memory,rejectClientEffects};
