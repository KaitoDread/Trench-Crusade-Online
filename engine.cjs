const {randomInt}=require('node:crypto');
const G=require('./public/geometry.js');
const {W,baseRange,visibility,planMove,hitsRect,attackInfo,surface}=G;
function roll(mod=0,mode='success',count=2,rng=randomInt){if(!Number.isInteger(mod)||!Number.isInteger(count)||Math.abs(mod)>12||count<1||count>30)throw Error('Invalid dice settings');const dice=Array.from({length:mode==='raw'?count:count+Math.abs(mod)},()=>rng(1,7));const ranked=dice.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v||a.i-b.i);const chosen=mode==='raw'?ranked:mod<0?ranked.slice(0,count):ranked.slice(-count);const keptIndices=chosen.map(x=>x.i),kept=chosen.map(x=>x.v);return {dice,kept,keptIndices,total:kept.reduce((a,b)=>a+b,0)};}
const success=total=>total<7?'Failure':total>=12?'Critical success':'Success';
const injury=total=>total<=1?'No effect':total<=6?'Minor hit':total<=8?'Down':'Out of action';
function initial(){return {rev:0,turn:1,active:null,pending:null,lastRoll:null,undoDepth:0,undoLabel:null,undoRequest:null,undoSerial:0,terrain:[
 {id:'t1',name:'Ruined wall',x:15,y:4,w:1.5,h:10,z:3.5,kind:'wall',solid:true,opaque:true,cover:true},
 {id:'t2',name:'Bunker roof',x:13,y:22,w:5,h:5,z:3,kind:'platform',solid:false,opaque:true,cover:true},
 {id:'t3',name:'Sandbags',x:23,y:13,w:7,h:1,z:.8,kind:'cover',solid:false,opaque:true,cover:true},
 {id:'t4',name:'Rubble',x:5,y:16,w:6,h:5,z:0,kind:'difficult',solid:false,opaque:false,cover:false},
 {id:'t5',name:'Hill · lower',x:24,y:22,w:8,h:8,z:1,kind:'platform',solid:false,opaque:true,cover:true},
 {id:'t6',name:'Hill · upper',x:26,y:24,w:5,h:4,z:3,kind:'platform',solid:false,opaque:true,cover:true}
 ],models:[
 {id:'a1',name:'Jergal',side:'A',x:5,y:7,r:.63,m:6,range:24},
 {id:'a2',name:'Faker',side:'A',x:7,y:12,r:.63,m:6,range:12},
 {id:'a3',name:'Rifleman',side:'A',x:6,y:26,r:.55,m:6,range:24},
 {id:'b1',name:'Lieutenant',side:'B',x:28,y:7,r:.79,m:6,range:18},
 {id:'b2',name:'Sniper',side:'B',x:28,y:19,r:.63,m:6,range:36},
 {id:'b3',name:'Rifleman',side:'B',x:29,y:27,r:.55,m:6,range:24,z:3}
 ].map(u=>({z:0,bodyHeight:1.5,ranged:0,armour:0,blood:0,blessing:0,halfMove:false,tough:false,toughUsed:false,status:'Ready',activated:false,spent:[],dashReady:false,...u})),log:['Room created. Editable demo profiles; not official stats.']};}
const High=require('./high-ground.cjs');
const {createHooks,rejectClientEffects}=require('./effects.cjs');
const catalog=require('./data/index.cjs');
const hooks=createHooks(catalog);
const cannonProfiles=catalog.weapons.find(w=>w.id==='eq_autocannon').profiles;
function cannonMode(model,itemId,mode){
 const item=model?.equipment?.find(e=>e.instanceId===itemId);
 const profile=cannonProfiles.find(p=>p.id===mode);
 if(!profile||item?.id!=='eq_autocannon'||model.gun?.name!=='Auto Cannon'||
    !hooks.sources(model).some(s=>s.effect==='autoCannon'&&s.instance===itemId))
   throw Error('Invalid Auto Cannon mode or item');
 return {itemId,mode,label:mode==='bursts'?'Bursts':'Full Auto',shots:profile.shots,
   risky:profile.traits.includes('risky'),reload:profile.traits.includes('reload')};
}
function apply(s,c,rng=randomInt,secrets={}){
 const H=G.boardHeight(s);
 const previousActive=s.active;
 let request;
 rejectClientEffects(c);
 const fail=m=>{throw Error(m)}, find=id=>s.models.find(m=>m.id===id),u=find(c.id);
 const need=()=>{if(!u)fail('Select a model');},live=()=>{need();if(u.status==='Out')fail('Model is out of action');},active=()=>{live();if(s.active!==u.id)fail('Activate this model first');requireSide(u.side);};
 const log=m=>{s.log.unshift(m);s.log=s.log.slice(0,100);};
 const num=(v,min,max)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail('Invalid number');return v;};
 const int=(v,min,max)=>{num(v,min,max);if(!Number.isInteger(v))fail('Use whole numbers for dice');return v;};
 const pos=p=>({x:num(p?.x,0,W),y:num(p?.y,0,H)}),string=(v,n=60)=>{if(typeof v!=='string'||!v.trim()||v.length>n)fail('Invalid text');return v.trim();};
 const end=(m,reason)=>{delete m.cannonVolley;delete m.volley;delete m.dive;m.activated=true;m.dashReady=false;s.active=null;log(m.name+' ends activation'+(reason?' — '+reason:''));};
 const opponent=side=>side==='A'?'B':'A';
 const actor=c.actor??'shared';
 if(!['A','B','shared'].includes(actor))fail('Choose Warband A, B or Shared.');
 const requireSide=side=>{if(side&&actor!=='shared'&&actor!==side)fail('Waiting for Warband '+side+'.');};
 const pending=(p)=>{const m=find(p.id),v=find(p.target);
   if(request?.modes.length&&m===request.actor)p.actionMode=c.actionMode;
   const weapon=p.kind==='shoot'?m?.gun:['strike','fight'].includes(p.kind)?m?.blades?.[p.weapon]:null;
   if(weapon?.ignoreArmour)p.ignoreArmour=true;
   if(['shoot','fight','strike'].includes(p.kind)){
     p.elements=G.elementsFor(m,weapon,p.kind);
     for(const element of p.elements)p.details.push(element+' · extra Blood after injury unless negated');
   }
   if(p.kind==='dash'&&G.music(m,s)){p.mod++;p.details.push('Musical Instrument +1D');}
   if(weapon?.hit){
     if(p.kind!=='shoot')p.mod+=weapon.hit;
     p.details.push(weapon.name+' '+(weapon.hit>0?'+':'')+weapon.hit+'D to hit');
   }
   const stage=p.kind==='injury'?'injurySpend':p.mode!=='raw'&&m&&m.blood>0?'opponentBlood':'roll';
   if(m?.abilities?.includes('Agile')&&['dash','climb','jump','dive'].includes(p.kind)){p.mod++;p.details.push('Agile +1');}
   if(p.mode==='success'&&m){
     hooks.run(p.kind==='injury'?'preInjury':'preSuccess',[m,v],{state:s,actor:m,target:v,pending:p});
     const stamp=hooks.stamp([m,v]);
     if(stamp.length)p.effectSources=stamp;
   }
   s.pending={...p,key:'roll-'+(s.rev+1),rollerSide:m?.side??(p.kind==='free'&&actor!=='shared'?actor:null),stage,blood:0,blessing:0,bloodbath:false,deadly:false};
 };
 function cannonShot(m,attack,mode){
   const shot=(m.volley?.length||0)+1;
   const label=mode.label+' '+shot+'/'+mode.shots;
   pending({...attack,cannon:mode,risky:mode.risky,title:attack.title+' · '+label,
     details:[...attack.details,'Auto Cannon · '+label+(mode.reload?' · Risky · Reload':'')]});
 }
 function finishCannon(m,mode){
   if(!mode||m.volley||s.active!==m.id)return;
   delete m.cannonVolley;
   if(mode.reload)end(m,'Full Auto · Reload');
 }
 const requireStage=(p,stage)=>{if(p.stage!==stage)fail('Resolve the current '+p.stage+' step first.');};
 const refund=p=>{const m=find(p.kind==='injury'?p.target:p.id);if(m){m.blood=Math.min(6,m.blood+(p.blood||0)+(p.bathCost||0));m.blessing=Math.min(6,m.blessing+(p.blessing||0));}};
 const ordinaryInjury=(v,applied,detail)=>{
   if(applied==='Minor hit')v.blood=Math.min(6,v.blood+1);
   if(applied==='Down'){v.blood=Math.min(6,v.blood+(v.status==='Down'?2:1));v.status='Down';if(s.active===v.id)end(v,'model down');}
   if(applied==='Out of action'){v.status='Out';if(s.active===v.id)end(v,'model out');}
   return applied+detail;
 };
 if(s.deploy){
   require('./ridge.cjs').deploy(s,c,requireSide,log);
   if(!s.deploy){
     hooks.reset(s,'battle');
     hooks.deployment(s);
   }
   s.rev++;return s;
 }
 if(s.pending?.kind==='effectChoice'){
   hooks.choose(s,c);
   s.rev++;return s;
 }
 if(s.high){
   if(s.high.finished)fail('Battle finished. Undo to revise the result.');
   if(!s.high.locked.A||!s.high.locked.B){
     if(c.type!=='priority')fail('Choose both secret priorities before play.');
     requireSide(c.side);High.choose(s,c,secrets);
     log(c.side+' locked a secret priority.');s.rev++;return s;
   }
 }
 if(s.pending?.stage==='element'){
   const p=s.pending;
   if(c.type!=='chooseElement'||p.key!==c.key||!G.elements.includes(c.element))fail('Choose an element first.');
   requireSide(p.rollerSide);
   const caster=find(p.id);
   caster.element=c.element;s.pending=null;
   log(caster.name+' adds '+c.element+' to ranged attacks.');s.rev++;return s;
 }
 if(s.pending?.stage==='weaponMode'){
   const p=s.pending,m=find(p.id);
   requireSide(p.rollerSide);
   if(p.key!==c.key||(c.id!==undefined&&c.id!==p.id)||!m||s.active!==m.id||m.side!==p.rollerSide)fail('Stale Auto Cannon choice');
   if(c.type==='cancelRoll'){s.pending=null;log('Cancelled Auto Cannon choice.');}
   else{
     if(c.type!=='chooseCannonMode'||c.itemId!==p.itemId)fail('Choose a mode for the selected Auto Cannon');
     const mode=cannonMode(m,c.itemId,c.mode);
     cannonShot(m,p.attack,mode);
     log(m.name+' · Auto Cannon · '+mode.label);
   }
   s.rev++;return s;
 }
 if(s.pending&&!['placeCharge','freeStrike','chooseClimb','resolveRoll','cancelRoll','manualInjury','chooseBlood','chooseInjurySpend','chooseInjuryBlessing'].includes(c.type))fail('Resolve the pending dice prompt first.');
 const rolling=()=>{
   const p=s.pending;
   if(!p||p.key!==c.key)fail('No matching pending roll');
   if(p.mode==='success'&&p.id){
     if(p.cannon)cannonMode(find(p.id),p.cannon.itemId,p.cannon.mode);
     const current=hooks.stamp([find(p.id),find(p.target)]);
     if(JSON.stringify(current)!==JSON.stringify(p.effectSources||[]))fail('Stale effect sources');
   }
   return p;
 };
 if(!s.pending&&u?.dashReady&&s.active===u.id&&!['move','jumpDown','end','skipDash','status'].includes(c.type))fail('Finish or skip the successful Dash first.');

 if(s.resume&&!['continueMove','finishMove'].includes(c.type))fail('Choose where to use the remaining movement or stop.');
 function chooseCrossing(p,choice){
   const m=find(p.id);
   if(p.lookout&&(choice==='climbDown'||p.up&&choice==='risk'))fail('Use the 3″ lookout ladder.');
   if(choice==='climbDown'&&!p.up&&p.riskyEnd&&p.riskLeft>=3-1e-8){
     pending({kind:'climb',mode:'success',risky:true,mod:0,id:m.id,action:p.action,
       title:m.name+' · Climb down',destination:p.riskyEnd,failure:p.riskyBefore,
       offer:p,descentCost:3,
       details:['Pass: climb down for 3″. Fail: stay above and end activation.']});
     return;
   }
   if(choice==='risk'&&p.riskyEnd){
     pending({kind:p.up?'climb':'jump',mode:'success',risky:true,mod:0,id:m.id,action:p.action,
       title:m.name+(p.up?' · Climb':' · Jump down'),destination:p.riskyEnd,failure:p.up?p.riskyBefore:p.riskyEnd,
       offer:p,details:[p.up?'Pass: climb for 3″. Fail: stop below and end activation.':'Pass: descend for 0″. Fail: land Down and end activation.']});
     return;
   }
   if(choice==='safe'&&p.safeEnd){Object.assign(m,p.safeEnd);landed(m,{...p,remaining:p.safeLeft},0);}
   else if(choice!=='stop')fail('Choose an affordable crossing or stop here.');
   if(p.action==='Move'){if(!m.spent.includes('Move'))m.spent.push('Move');}else m.dashReady=false;
   s.pending=null;
   log(m.name+(choice==='stop'?' stops at the ledge.':' crosses for '+(p.lookout?3:6)+'″ without rolling.'));
 }
 function offerLedge(m,points,budget,r,action,continuing=false){
   const risk=planMove(m,points,budget,s,'risk').crossing;
   const safe=planMove(m,points,budget,s,'safe').crossing;
   const planned=c.planTop===true&&r.ledge.up;
   const advance=how=>planned?G.ascent(m,points,budget,s,how):null;
   const a=advance('risk'),b=advance('safe');
   const destination=t=>({x:t.x,y:t.y,z:t.z});
   if(c.ascent&&!(c.ascent==='risk'?a:c.ascent==='safe'?b:c.ascent==='stop'&&planned))fail('Climb unavailable at this destination');
   delete m.offhand;
   Object.assign(m,{x:r.x,y:r.y,z:r.z});
   s.pending={kind:'ledge',stage:'ledge',key:'ledge-'+(s.rev+1),id:m.id,rollerSide:m.side,
     action,title:m.name+' · '+action,remaining:r.ledge.remaining,up:r.ledge.up,lookout:r.ledge.lookout,continuing,
     riskyEnd:a?destination(a):risk?.landing??null,riskyBefore:risk?.before,riskLeft:a?.remaining??risk?.remaining,riskWalk:a?.walk,
     safeEnd:b?destination(b):safe?.landing??null,safeLeft:b?.remaining??safe?.remaining,safeWalk:b?.walk};
   log(m.name+' reaches the ledge · '+r.ledge.remaining.toFixed(2)+'″ remaining.');
   if(c.ascent)chooseCrossing(s.pending,c.ascent);
 }
 function landed(m,offer,cost){
   const remaining=Math.max(0,offer.remaining-cost);
   if(remaining>.025){
     s.resume={id:m.id,action:offer.action,remaining};
     log(m.name+' has '+remaining.toFixed(2)+'″ of '+offer.action+' left.');
   }
 }
 function advanceRetreat(){
   const r=s.retreat,m=find(r.id);
   s.pending=null;
   if(m.status!=='Ready'){log(m.name+' stopped before leaving melee');delete s.retreat;return;}
   while(r.queue.length){
     const striker=find(r.queue.shift());
     if(!G.weapons(striker).length)continue;
     s.pending={stage:'strikeChoice',kind:'reaction',id:striker.id,target:m.id,rollerSide:striker.side,
       key:'reaction-'+(s.rev+1),title:striker.name+' · Free strike?'};
     return;
   }
   delete s.retreat;
   if(r.edge){
     Object.assign(m,r.edge.before);
     s.pending={...r.edge,kind:'ledge',stage:'ledge',key:'ledge-'+(s.rev+1),id:m.id,
       rollerSide:m.side,action:'Disengage',title:m.name+' · Disengage'};
     log(m.name+' reaches the ledge after free strikes.');
     return;
   }
   Object.assign(m,r.destination);log(m.name+' disengages');
 }
 if(!s.pending&&u?.cannonVolley?.reload&&['charge','move','disengage','fight','special','manualRisky','manualCheck','dash','jumpDown'].includes(c.type))
   fail('Finish Full Auto or stop shooting to Reload');
 if(!s.pending&&u?.volley&&['charge','move','disengage','fight','special','manualRisky','manualCheck','dash','jumpDown'].includes(c.type)){delete u.volley;delete u.cannonVolley;}
 if(u&&['move','dash','jumpDown'].includes(c.type)&&G.blockedMove(u))fail('Heavy weapon fired. Cannot Move or Dash.');
 if(u&&c.type==='shoot'&&G.blockedShot(u))fail('Heavy weapon unavailable after Move or Dash.');
 if(u&&!s.pending){
   request={state:s,actor:u,target:find(c.target),action:c.type,command:c,allowed:true,modes:[]};
   hooks.run('availability',[u,request.target],request);
   if(!request.allowed)fail(request.reason||'Action unavailable');
   hooks.run('mode',[u],request);
   if(request.modes.length&&!request.modes.includes(c.actionMode))fail('Choose a valid action mode');
   if(c.actionMode!==undefined&&!request.modes.length)fail('Unexpected action mode');
 }else if(c.actionMode!==undefined)fail('Unexpected action mode');
 switch(c.type){
 case 'stopShooting':active();if(!u.volley)fail('No follow-up shot');delete u.volley;log(u.name+' finishes shooting.');finishCannon(u,u.cannonVolley);break;

 case 'flee':{
   if(!s.high||!['A','B'].includes(c.side))fail('Choose the fleeing side.');
   requireSide(c.side);High.finish(s,'Warband '+c.side+' fled',opponent(c.side),log);
 }break;
 case 'score':{
   requireSide(c.side);
   if(!['A','B'].includes(c.side))fail('Choose a side');
   s.scores??={A:{points:0,deeds:[]},B:{points:0,deeds:[]}};
   const tally=s.scores[c.side];
   if(c.deed!==undefined){
     const i=int(c.deed,0,5);
     if(tally.deeds.includes(i))tally.deeds=tally.deeds.filter(x=>x!==i);
     else tally.deeds.push(i);
     log(c.side+' updated deed '+(i+1));
   }else{
     const n=int(c.delta,-1,1);
     if((s.high?G.vp(s,c.side):tally.points)+n<0)fail('No manual VP to remove');
     tally.points+=n;log(c.side+' '+(n>0?'+':'')+n+' VP');
   }
 }break;
 case 'special':{
   active();
   const name=c.name,ability=G.specials[name];
   if(!Object.hasOwn(G.specials,name)||!ability||!(name==='Medi-Kit'?G.hasTrait(u,name):u.abilities?.includes(name))||u.spent.includes(name))fail('Action unavailable');
   const v=find(c.target);
   if(['Trample','Medi-Kit'].includes(name)&&!G.specialTargets(name,u,s).includes(v))fail('No eligible target within 1″.');
   if(name==='Laying On Hands'&&(!v||u.side!==v.side||v.status==='Out'||baseRange(u,v,s)>6))fail('Select a friendly model within 6″');
   pending({id:u.id,kind:'special',name,target:v?.id,title:u.name+' · '+name,mode:'success',mod:ability.mod+Number(u.focus===name),risky:ability.risky,details:[ability.text,...(u.focus===name?['Skill bonus +1D']:[])]});
 }break;
 case 'disengage':{
   active();const foes=G.engagedWith(u,s);
   if(!foes.length||u.spent.some(x=>['Move','Charge','Retreat'].includes(x)))fail('Disengage needs melee and unused movement');
   const exit=c.exit===undefined?pos(c):G.exits(u,s)[int(c.exit,0,23)]?.point;
   if(!exit)fail('Choose a marked exit');
   const plan=G.retreatPlan(u,exit,s);
   const destination={x:plan.x,y:plan.y,z:plan.z};
   if((!plan.used&&!plan.retreatEdge)||G.engagedWith({...u,...destination},s).length)fail('Choose a clear destination beyond melee range');
   delete u.offhand;u.spent.push('Retreat');
   s.retreat={id:u.id,destination,edge:plan.retreatEdge,queue:foes.map(v=>v.id)};
   advanceRetreat();
 }break;
 case 'freeStrike':{
   const p=rolling();requireStage(p,'strikeChoice');requireSide(p.rollerSide);
   const striker=find(p.id),target=find(p.target);
   if(c.skip===true){log(striker.name+' declines free strike');advanceRetreat();break;}
   const w=G.weapons(striker)[int(c.weapon,0,20)];
   if(!w)fail('Select a melee weapon');
   const cover=visibility(striker,target,s).cover;
   pending({kind:'strike',weapon:c.weapon,defended:cover,injuryBonus:striker.blades?.[c.weapon]?.bonus??(w==='Sacrificial Blade'?2:0),mode:'success',id:p.id,target:p.target,title:striker.name+' · Free strike · '+w,
     mod:(striker.melee||0)-Number(cover),details:[target.name+' is disengaging.',cover?'Defended obstacle −1':'Single melee attack']});
 }break;

 case 'activate': live();requireSide(u.side);if(s.active)fail('End current activation first');if(u.activated)fail('Already activated');s.active=u.id;
 if(request?.partner)hooks.joint(s,[u.id,request.partner]);
 if(G.hasTrait(u,'Mastery of the Elements')&&!u.element&&u.range>0){
   s.pending={kind:'element',stage:'element',key:'element-'+(s.rev+1),id:u.id,rollerSide:u.side,title:u.name+' · Mastery of the Elements'};
 }
 if(u.status==='Down'){u.status='Ready';u.halfMove=true;log(u.name+' stands up — half movement this turn');}log(u.name+' activates');break;
 case 'end': active();end(u,u.cannonVolley?.reload?'Full Auto · Reload':'');break;
 case 'turn':if(s.active)fail('End activation first');if(s.high){High.round(s,secrets,log);if(s.high.finished)break;}hooks.reset(s,'turn');s.turn++;for(const m of s.models){m.activated=false;m.spent=[];delete m.volley;delete m.cannonVolley;delete m.dive;delete m.offhand;m.dashReady=false;m.halfMove=false;}log('Turn '+s.turn);break;
 case 'placeCharge':{
   const p=rolling();requireStage(p,'landing');requireSide(p.rollerSide);
   const m=find(p.id),v=find(p.target),q=pos(c);
   if(!G.landingLegal(m,v,q,s))fail('Choose open space on the target’s level within 1″, clear of other enemies.');
   Object.assign(m,q,{z:surface(q,s)});
   s.pending=null;
   log(m.name+' lands beside '+v.name+' · '+baseRange(m,v,s).toFixed(2)+'″ apart.');
 }break;
 case 'charge':case 'fight':{
   active();
   const v=find(c.target);
   if(!v)fail('Choose an enemy');
   const info=G.combat(u,v,s);
   if(info[c.type])fail(info[c.type]);
   if(c.type==='charge'){
     const need=G.needed(u,v,s,c.method==='risk'?'risk':'safe');
     if(!need)fail('This route cannot reach melee even on a 6.');
     pending({kind:'charge',mode:'raw',count:1,id:u.id,target:v.id,mod:0,method:c.method==='risk'?'risk':'safe',
       title:u.name+' · Charge → '+v.name,details:['Need '+need+'+ to reach melee.','Move '+G.reach(u)+'″ + 1D6, maximum 12″.','Measured route · '+baseRange(u,v,s).toFixed(2)+'″ to contact. Fight separately within 1″.']});
   }else{
     const w=info.options.find(x=>x.i===(c.weapon??info.options[0].i));
     if(!w)fail('Choose an unused melee weapon');
     const off=u.spent.includes('Fight');
     pending({kind:'fight',defended:info.cover,diving:!!u.dive,injuryBonus:u.blades?.[w.i]?.bonus??(w.name==='Sacrificial Blade'?2:0),id:u.id,target:v.id,mode:'success',weapon:w.i,
       title:u.name+' · '+w.name+' → '+v.name,
       mod:(u.melee||0)+Number(!!u.dive)-Number(info.cover)-Number(off)+int(c.mod??0,-6,6),
       details:[u.dive?'Diving charge +1':'','Melee '+(u.melee||0),info.cover?'Defended obstacle −1':'',off?'Off hand −1':'','Adjust special weapon effects manually.'].filter(Boolean)});
   }
 }break;
 case 'dash':active();if(u.spent.includes('Dash'))fail('Dash already attempted');if(u.status==='Down')fail('Resolve standing up manually first');pending({kind:'dash',id:u.id,title:u.name+' · Dash',mode:'success',risky:true,mod:int(c.mod??0,-12,12)+(u.dashBonus||0),details:[...(u.dashBonus?['Warband bonus · +1 Dash die']:[]),'Risky roll: failure ends activation.']});break;
 case 'manualCheck':case 'manualRisky':active();{const risky=c.type==='manualRisky';pending({kind:c.type,id:u.id,title:u.name+' · '+string(c.label||(risky?'Risky action':'Success action')),mode:'success',risky,mod:int(c.mod??0,-12,12),details:[risky?'Resolve special effects by agreement. Failure ends activation.':'Resolve special effects by agreement.']});}break;
 case 'skipDash':active();if(!u.dashReady)fail('No pending Dash');u.dashReady=false;log(u.name+' skips Dash movement');break;
 case 'jumpDown':{
   active();
   if(c.action!==(u.dashReady?'Dash':'Move'))fail('Choose the current movement action');
   if(!u.dashReady&&u.spent.some(x=>['Move','Retreat','Charge'].includes(x)))fail('Movement used');
   const routes=G.jumps(u,s),route=c.edge===undefined?routes[0]:routes.find(x=>x.name===c.edge);
   if(!route)fail('No clear reachable landing. Check the edge or disengage first.');
   const left=Math.max(0,G.reach(u)-route.cost);
   pending({kind:'jump',id:u.id,mode:'success',risky:true,mod:0,action:c.action,jumpLeft:left,
     title:u.name+' · Jump down · '+route.name,destination:route.landing,failure:route.landing,
     details:['Approach '+route.cost.toFixed(2)+'″ · Descent 0″ on success.',
       'Pass: land and spend up to '+left.toFixed(2)+'″. Fail: land Down and end activation.']});
 }break;
 case 'continueMove':case 'finishMove':{
   active();
   if(!s.resume||s.resume.id!==u.id)fail('No remaining movement');
   if(c.type==='continueMove'){
     if(!Array.isArray(c.points)||!c.points.length||c.points.length>20)fail('Invalid route');
     const points=c.points.map(pos),budget=s.resume.remaining;
     const r=planMove(u,points,budget,s,'safe',true);
     if(r.ledge){const action=s.resume.action;delete s.resume;offerLedge(u,points,budget,r,action,true);break;}
     if(r.used<.001)fail('Choose a clear point on this level or stop.');
     Object.assign(u,{x:r.x,y:r.y,z:r.z});
     log(u.name+' continues '+s.resume.action+' for '+r.used.toFixed(2)+'″.');
   }else log(u.name+' finishes movement.');
   delete s.resume;
 }break;
 case 'chooseClimb':{
   const p=rolling();requireStage(p,'ledge');requireSide(p.rollerSide);
   chooseCrossing(p,c.choice);
 }break;
 case 'move':active();if(u.status==='Down')fail('Resolve standing up manually first');if(!['Move','Dash'].includes(c.action))fail('Invalid action');if(u.dashReady&&c.action!=='Dash')fail('Finish Dash first');if(c.action==='Move'&&(u.spent.includes('Move')||u.spent.includes('Retreat')||u.spent.includes('Charge')))fail('Move already used');if(c.action==='Dash'&&!u.dashReady)fail('Pass Dash roll first');if(!Array.isArray(c.points)||!c.points.length||c.points.length>20)fail('Invalid route');{const points=c.points.map(pos),budget=G.reach(u);
 if(!['safe','risk',undefined].includes(c.method))fail('Invalid movement method');
 const r=planMove(u,points,budget,s,c.method,true);
 if(r.ledge){
   offerLedge(u,points,budget,r,c.action);
   break;
 }
 if(r.used<.001&&!r.crossing)fail(r.reason);
 const destination={x:r.x,y:r.y,z:r.z};
 if(r.crossing?.risky){
   const {up,before,landing}=r.crossing;
   pending({kind:up?'climb':'jump',id:u.id,mode:'success',risky:true,mod:0,
     title:u.name+(up?' · Climb':' · Jump down'),action:c.action,destination,
     failure:up?before:landing,details:[up?'Pass: climb for 3″. Fail: stop below and end activation.':'Pass: descend for 0″. Fail: land Down and end activation.']});
   break;
 }
 delete u.offhand;Object.assign(u,destination);if(c.action==='Move')u.spent.push('Move');else u.dashReady=false;
 log(u.name+' '+c.action+': '+r.used.toFixed(2)+'″ allowance used — '+r.reason);}break;
 case 'place':live();requireSide(u.side);{
   const p=pos(c);p.z=surface(p,s);
   if((c.z!=null&&num(c.z,0,24)!==p.z)||!G.finalPosition(p,u,s))fail('Choose a clear, fully supported base position.');
   Object.assign(u,p);log('MANUAL: '+u.name+' placed at '+u.x.toFixed(1)+', '+u.y.toFixed(1)+' · elevation '+u.z+'″');}break;
 case 'shoot':active();{if(!c.override&&!G.assault(u)&&u.spent.some(x=>['Charge','Fight'].includes(x)))fail('Requires Assault');const v=find(c.target);if(!v||v.id===u.id||v.status==='Out'||v.side===u.side)fail('Invalid target');if((!c.override||request.cannon)&&!G.canShoot(u,v,s))fail('No shots left or target outside the 6″ group.');const info=attackInfo(u,v,s),manual=!!c.override;const engaged=s.models.some(x=>x.side!==u.side&&x.status!=='Out'&&baseRange(u,x,s)<=1);const friendly=s.models.some(x=>x.side===u.side&&x.id!==u.id&&x.status!=='Out'&&baseRange(x,v,s)<=1);if(!manual&&(!info.visible||!info.inRange||engaged||friendly))fail('Target restricted; adjudicate melee or LOS and use override if appropriate.');const details=['Ranged '+(u.ranged||0),info.long?'Long range −1':'Short range',info.high?'Elevation +1':'No elevation bonus',info.cover?'Suggested cover −1':'No suggested cover',u.status==='Down'?'Down −1':'',manual?'Manual exception — check target and modifiers':''].filter(Boolean);const attack={kind:'shoot',injuryBonus:u.gun?.bonus??0,id:u.id,target:v.id,title:u.name+' → '+v.name,mode:'success',risky:!!(u.gun?.risky||c.risky),mod:int(c.mod??0,-6,6)+info.mod,details,manual};
   if(!request.cannon){
     if(c.mode!==undefined||c.itemId!==undefined)fail('Unexpected weapon mode');
     pending(attack);break;
   }
   if(c.mode!==undefined||c.itemId!==undefined||c.risky)fail('Choose Auto Cannon mode at the prompt');
   if(u.cannonVolley){
     if(u.cannonVolley.itemId!==request.cannon)fail('Stale Auto Cannon item');
     cannonShot(u,attack,cannonMode(u,request.cannon,u.cannonVolley.mode));
   }else{
     s.pending={kind:'cannonMode',stage:'weaponMode',key:'mode-'+(s.rev+1),id:u.id,target:v.id,
       rollerSide:u.side,itemId:request.cannon,title:'Auto Cannon · '+v.name,attack};
   }
 }break;
 case 'roll':{const mode=c.mode==='raw'?'raw':'success';pending({kind:'free',mode,title:(mode==='raw'?'Raw dice':'Success check')+(c.label===undefined?'':' · '+string(c.label)),mod:mode==='raw'?0:int(c.mod??0,-12,12),count:mode==='raw'?int(c.count,1,30):2,details:['Independent shared roll.']});}break;
 case 'chooseBlood':{let p=rolling();requireStage(p,'opponentBlood');const m=find(p.id);requireSide(opponent(m.side));const blood=int(c.blood??0,0,m.blood);m.blood-=blood;p.blood=blood;p.stage='roll';log('Warband '+opponent(m.side)+' '+(blood?'spends '+blood+' blood to penalize '+m.name:'declines to spend blood on '+m.name));}break;
 case 'chooseInjurySpend':{let p=rolling();requireStage(p,'injurySpend');requireSide(p.rollerSide);let v=find(p.target);const bath=!!c.bloodbath,deadly=!!c.deadly,bathCost=bath?(v.status==='Down'?3:6):0;int(bathCost,0,v.blood);const blood=int(c.blood??0,0,v.blood-bathCost);const mod=int(c.mod??p.mod,-12,12),adjust=int(c.adjust??p.adjust,-6,12);
 if(Math.abs(mod+blood)>12)fail('Injury dice modifier exceeds prototype limit.');
 v.blood-=bathCost+blood;Object.assign(p,{bloodbath:bath,bathCost,blood,deadly,mod,adjust,stage:v.blessing>0?'injuryBlessing':'roll'});
 log(p.title+' — '+(bath?'Bloodbath ('+bathCost+' blood)':'Normal injury')+(blood?' + '+blood+' extra blood':'')+(deadly?' · Deadly':''));}break;
 case 'chooseInjuryBlessing':{let p=rolling();requireStage(p,'injuryBlessing');let v=find(p.target);requireSide(v.side);let blessing=int(c.blessing??0,0,v.blessing);if(Math.abs(p.mod+p.blood-blessing)>12)fail('Final injury modifier exceeds prototype limit.');v.blessing-=blessing;p.blessing=blessing;p.stage='roll';log('Warband '+v.side+' '+(blessing?'spends '+blessing+' blessing on '+v.name:'declines injury blessing for '+v.name));}break;
 case 'cancelRoll':{let p=rolling();if(s.retreat)fail('Use Undo for a disengage');if(p.stage==='ledge')fail('Choose a ledge option');if(p.action==='Charge')fail('Undo the charge instead');if(p.kind==='trample')fail('Undo the entire Trample action.');if(p.kind==='injury')fail('Resolve or choose manual injury');requireSide(p.rollerSide);refund(p);s.pending=p.offer?{...p.offer,key:'ledge-'+(s.rev+1)}:null;log('Cancelled unrolled prompt: '+p.title);}break;
 case 'manualInjury':{let p=rolling();if(p.kind!=='injury')fail('Not an injury prompt');requireSide(p.rollerSide);refund(p);s.pending=null;if(s.retreat)advanceRetreat();finishCannon(find(p.id),p.cannon);log('MANUAL injury: '+p.title+' — use dice tray and adjust markers/status by agreement.');}break;
 case 'resolveRoll':{let p=rolling();requireStage(p,'roll');requireSide(p.rollerSide);let m=find(p.id),v=find(p.target);
 if(c.blood!==undefined&&c.blood!==0)fail('Blood spending must be decided in its own step.');
 if(p.kind==='injury'&&(c.mod!==undefined||c.adjust!==undefined||c.blessing!==undefined&&c.blessing!==0))fail('Injury settings are locked; use the spending steps first.');
 let mod=p.mode==='raw'?0:p.kind==='injury'?p.mod+p.blood-p.blessing:int(c.mod??p.mod,-12,12)-p.blood;
 let count=p.mode==='raw'?p.count:p.kind==='injury'?(2+(p.deadly?1:0)+(p.bloodbath?1:0)):2,adjust=p.kind==='injury'?p.adjust:0;
 if(p.kind==='charge'&&(c.mod||c.blessing))fail('Charge uses one unmodified die');
 let blessing=m&&p.kind!=='injury'?int(c.blessing??0,0,m.blessing):0;mod+=blessing;if(Math.abs(mod)>12)fail('Final modifier exceeds prototype dice limit');
 let r=roll(mod,p.mode,count,rng),total=r.total+adjust,result=p.mode==='raw'?'Total':p.kind==='injury'?injury(total):success(total);if(blessing){m.blessing-=blessing;log(m.name+' spends '+blessing+' blessing');}s.pending=null;
 if(m&&!['fight','injury','strike'].includes(p.kind))delete m.offhand;
 const outcome={state:s,actor:m,target:v,pending:p,raw:result,result,detail:''};
 let effect='';if(p.kind==='dash'){m.spent.push('Dash');if(total>=7){m.dashReady=true;effect='Choose Dash move next.';}else{end(m,'failed risky Dash');effect='Activation ended.';}}
 const startHeight=m?.z;
 function chargeResult(a,b){
   if(baseRange(a,b,s)>1+1e-8)return 'Charge fell short.';
   if(!G.landingLegal(a,b,a,s))fail('Charge has no legal landing.');
   if(startHeight===a.z)return 'Reached '+b.name+'. Choose Fight.';
   s.pending={kind:'chargeLanding',stage:'landing',action:'Charge',key:'landing-'+(s.rev+1),
     id:a.id,target:b.id,rollerSide:a.side};
   return 'Confirm a landing within 1″ of '+b.name+'.';
 }
 if(p.kind==='special'){
   m.spent.push(p.name);
   if(total<7&&p.risky){end(m,'failed '+p.name);effect='Activation ended.';}
   if(total>=7){
     effect=G.specials[p.name].text;
     if(p.name==='Medi-Kit'){
       v.blood=Math.max(0,v.blood-1);effect=v.name+' · '+v.blood+' Blood remaining.';
     }
     if(p.name==='Trample'){
       const cover=G.combat(m,v,s).cover;
       pending({id:m.id,target:v.id,kind:'trample',mode:'success',ignoreArmour:true,defended:cover,
         mod:(m.melee||0)-Number(!!cover),title:m.name+' · Trample attack → '+v.name,
         details:['Melee '+(m.melee||0),'Ignore Armour',...(cover?['Defended obstacle −1']:[])]});
       effect='Trample succeeded. Roll the melee attack.';
     }
     if(p.name==='Laying On Hands'){v.blood=Math.max(0,v.blood-(total===12?3:1));effect=v.name+': '+v.blood+' blood remaining.';}
     if(p.name==='Enforced Orthodoxy')for(const f of s.models)if(f.side===m.side&&f.status==='Down'&&baseRange(m,f,s)<=8)f.status='Ready';
   }
 }
 if(p.kind==='charge'){
   const budget=Math.min(12,G.reach(m)+total);
   const path=G.chargePath(m,v,s,budget,p.method);
   const destination={x:path.x,y:path.y,z:path.z};
   m.spent.push('Charge');
   result=budget+'″ charge';
   if(path.crossing?.risky){
     const {up,before,landing,dive}=path.crossing;
     pending({kind:dive?'dive':up?'climb':'jump',action:'Charge',mode:'success',risky:true,id:m.id,target:v.id,mod:0,
       title:m.name+(dive?' · Diving Charge':up?' · Charge climb':' · Charge jump'),destination,failure:up?before:landing,
       details:[dive?'Pass: +1 melee die this activation. Fail: land Down in melee.':up?'Climb for 3″ or stop below.':'Jump for 0″ or land Down.','Undo to take back the entire charge.']});
     effect='Resolve the ledge roll.';
   }else{
     Object.assign(m,destination);
     effect=chargeResult(m,v);
   }
 }
 if(p.kind==='dive'){
   Object.assign(m,p.destination);
   if(total<7){m.status='Down';end(m,'failed diving charge');effect='Landed Down in melee.';}
   else{m.dive=true;effect='Diving charge · +1 melee die this activation.';}
   effect+=' '+chargeResult(m,v);
 }
 if(['climb','jump'].includes(p.kind)){
   Object.assign(m,total>=7?p.destination:p.failure);
   if(p.action==='Move'){if(!m.spent.includes('Move'))m.spent.push('Move');}else m.dashReady=false;
   if(total<7){
     if(p.kind==='jump')m.status='Down';
     end(m,'failed '+p.kind);
     effect=p.kind==='jump'?'Landed Down. Activation ended.':'Stopped at the ledge. Activation ended.';
   }else if(p.jumpLeft!==undefined){
     landed(m,{action:p.action,remaining:p.jumpLeft},0);
     effect='Landed · descent cost 0″.'+(s.resume?' '+s.resume.remaining.toFixed(2)+'″ left.':'');
   }else if(p.offer){
     landed(m,{...p.offer,remaining:p.offer.riskLeft},p.descentCost??0);
     effect=(p.kind==='jump'?'Landed · descent 0″. ':'Climbed. ')+(s.resume?'Choose where to spend '+s.resume.remaining.toFixed(2)+'″.':'Movement complete.');
   }else if(p.action==='Charge')effect=chargeResult(m,v);else effect='Movement completed at '+m.z+'″ elevation.';
 }
 if(p.kind==='manualRisky'&&total<7){end(m,'failed risky action');effect='Activation ended.';}
 if(['shoot','fight','strike','trample'].includes(p.kind)){
   const melee=p.kind!=='shoot',down=melee&&v.status==='Down';
   if(p.kind==='fight'){
     m.offhand=!m.spent.includes('Fight')&&G.weapons(m).length===2?1-p.weapon:null;
     if(!m.spent.includes('Fight'))m.spent.push('Fight');
   }else if(!melee){
     const first=!m.spent.includes('Shoot');
     if(first)m.spent.push('Shoot');
     if(p.cannon)m.cannonVolley=p.cannon;
     if((first||m.volley)&&G.shots(m)>1){
       m.volley??=[];
       m.volley.push({x:v.x,y:v.y,z:v.z,r:v.r});
       if(m.volley.length>=G.shots(m))delete m.volley;
     }
   }
   if(total<7){effect='Miss.';if(p.risky){end(m,'failed risky attack');effect='Miss; activation ended.';}}else{effect='Hit. Choose injury spending next.';const artificial=G.hasTrait(v,'Artificial Life');
     const elements=(p.elements||[]).filter(x=>!G.negates(v,x));
     pending({kind:'injury',...(p.cannon?{cannon:p.cannon}:{}),elements,attack:p.kind,diving:p.diving,defended:p.defended,id:m.id,target:v.id,title:'Injury · '+v.name+(p.cannon?' · '+p.cannon.label:''),mode:'success',mod:Number(total===12)+Number(down)-Number(artificial),adjust:(p.injuryBonus||0)-(p.ignoreArmour?0:v.armour||0),
       details:[...(artificial?['Artificial Life −1 injury die']:[]),...(p.elements||[]).map(x=>x+(elements.includes(x)?' +1 Blood after injury':' negated')),...(p.injuryBonus?['Weapon injury adjustment '+p.injuryBonus]:[]),...(down?['Down in melee +1 injury die']:[]),total===12?'Critical hit +1 injury die':'Normal hit',p.ignoreArmour?'Ignore Armour':'Armour '+(-(v.armour||0)),'Review weapon effects before committing injury spending.']});}}
 if(p.kind==='injury'){
   hooks.run('preResult',[m,v],outcome);
   const applied=ordinaryInjury(v,outcome.result,outcome.detail);v.blood=Math.min(6,v.blood+(p.elements?.length||0));if(s.high&&v.status==='Out')High.kill(s,m,v,p,log);effect=v.name+': '+applied+(p.elements?.length?' · '+p.elements.join(' + '):'')+' · '+v.blood+' blood remaining';}
 if(p.cannon&&!s.pending&&s.active===m.id){
   if(p.cannon.reload&&!m.volley)effect+=' Reload ends activation.';
   finishCannon(m,p.cannon);
 }
 if(p.mode==='success'&&m)hooks.run('postResolution',[m,v],outcome);
 if(s.retreat&&!s.pending&&['strike','injury'].includes(p.kind))advanceRetreat();
 s.lastRoll={...r,...(p.cannon?{cannon:p.cannon}:{}),...(p.modifiers?{modifiers:p.modifiers}:{}),...(outcome.replacement?{replacement:outcome.replacement,appliedResult:outcome.result}:{}),key:p.key,title:p.title,kind:p.kind,mod,adjust,modifiedTotal:total,result,effect,target:p.target,blood:p.blood,bloodbath:p.bloodbath,deadly:p.deadly,keptCount:count};log(p.title+': ['+r.dice.join(', ')+'] → '+total+' · '+result+(effect?' — '+effect:''));}break;
 case 'status':need();if(!['Ready','Down','Out'].includes(c.status))fail('Invalid status');if(u.status==='Out'&&c.status!=='Out'&&!G.finalPosition(u,u,s))fail('Clear the base before restoring this model.');u.status=c.status;if(['Out','Down'].includes(u.status)&&s.active===u.id)end(u,'model '+u.status.toLowerCase());log(u.name+': '+u.status);break;
 case 'blood':need();u.blood=Math.max(0,Math.min(6,u.blood+int(c.delta,-1,1)));log(u.name+': '+u.blood+' blood');break;
 case 'blessing':need();u.blessing=Math.max(0,Math.min(6,u.blessing+int(c.delta,-1,1)));log(u.name+': '+u.blessing+' blessing');break;
 case 'edit':need();{
   if(c.tough&&hooks.sources(u).some(source=>source.effect==='mementoMori'))
     fail('A War Prophet with Memento Mori cannot have Tough.');
   let next={...u,name:string(c.name),m:num(c.m,0,36),range:num(c.range,0,72),r:num(c.r,.15,3),bodyHeight:num(c.bodyHeight??u.bodyHeight,.25,6),ranged:int(c.ranged??u.ranged,-6,6),armour:int(c.armour??u.armour,0,3),z:num(c.z??u.z,0,24),tough:c.tough===undefined?!!u.tough:!!c.tough,toughUsed:c.toughUsed===undefined?!!u.toughUsed:!!c.toughUsed};if(!G.finalPosition(next,next,s))fail('New base does not fit');Object.assign(u,next);
   if(c.toughUsed!==undefined||c.tough!==undefined)hooks.syncLegacy(u);
   log(u.name+' profile edited');}break;
 case 'add':{let p=pos(c),v={id:'m'+s.rev,name:string(c.name),side:c.side==='B'?'B':'A',...p,z:surface(p,s),r:.63,m:6,range:24,bodyHeight:1.5,ranged:0,armour:0,blood:0,blessing:0,halfMove:false,tough:false,toughUsed:false,status:'Ready',activated:false,spent:[],dashReady:false};if(!G.finalPosition(v,v,s))fail('New base does not fit');s.models.push(v);log(v.name+' deployed');}break;
 case 'remove':need();s.models=s.models.filter(m=>m.id!==u.id);if(s.active===u.id)s.active=null;log(u.name+' removed');break;
 case 'terrain':{let kind=['wall','cover','platform','difficult','open'].includes(c.kind)?c.kind:'wall';let t={id:'t'+s.rev,name:string(c.name),x:num(c.x,0,W),y:num(c.y,0,H),w:num(c.w,.1,W),h:num(c.h,.1,H),z:num(c.z??3,0,24),kind,solid:kind==='wall',opaque:['wall','cover','platform'].includes(kind),cover:['wall','cover','platform'].includes(kind)};if(kind==='cover'&&t.z>1)fail('Traversable low cover must be 1 inch or lower; use wall for taller obstacles');if(t.x+t.w>W||t.y+t.h>H)fail('Terrain outside board');const next={...s,terrain:[...s.terrain,t]};
   if(s.models.some(m=>m.status!=='Out'&&G.finalPosition(m,m,s)&&!G.finalPosition(m,m,next)))fail('Terrain would overlap a model.');
   s.terrain=next.terrain;log('Terrain added: '+t.name);}break;
 case 'removeTerrain':if(s.terrain.some(t=>t.id===c.id&&t.objective))fail('Scenario objectives are fixed.');{
   const next={...s,terrain:s.terrain.filter(t=>t.id!==c.id)};
   if(s.models.some(m=>m.status!=='Out'&&G.finalPosition(m,m,s)&&!G.finalPosition(m,m,next)))fail('Move models off this terrain first.');
   s.terrain=next.terrain;log('Terrain removed');break;
 }
 case 'note':log('NOTE: '+string(c.text,240));break;
 default:fail('Unknown command');
 }
 if(previousActive&&!s.active)hooks.reset(s,'activation');
 if(s.high&&!s.high.finished){
   High.visit(s,log);
   for(const side of ['A','B'])if(!s.models.some(m=>m.side===side&&m.status!=='Out')){
     High.finish(s,'Warband '+side+' eliminated',opponent(side),log);break;
   }
 }
 s.rev++;return s;
}
module.exports={...G,initial,apply,roll,success,injury};
