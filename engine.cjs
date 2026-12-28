const {randomInt}=require('node:crypto');
const G=require('./public/geometry.js');
const {W,H,baseRange,visibility,valid,planMove,hitsRect,attackInfo,surface}=G;
function roll(mod=0,mode='success',count=2,rng=randomInt){if(!Number.isInteger(mod)||!Number.isInteger(count)||Math.abs(mod)>12||count<1||count>30)throw Error('Invalid dice settings');const dice=Array.from({length:mode==='raw'?count:count+Math.abs(mod)},()=>rng(1,7));const ranked=dice.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v||a.i-b.i);const chosen=mode==='raw'?ranked:mod<0?ranked.slice(0,count):ranked.slice(-count);const keptIndices=chosen.map(x=>x.i),kept=chosen.map(x=>x.v);return {dice,kept,keptIndices,total:kept.reduce((a,b)=>a+b,0)};}
const success=total=>total<7?'Failure':total===12?'Critical success':'Success';
const injury=total=>total<=1?'No effect':total<=6?'Minor hit':total<=8?'Down':'Out of action';
function initial(){return {rev:0,turn:1,active:null,pending:null,lastRoll:null,terrain:[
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
 ].map(u=>({z:0,bodyHeight:1.5,ranged:0,armour:0,blood:0,blessing:0,halfMove:false,status:'Ready',activated:false,spent:[],dashReady:false,...u})),log:['Room created. Editable demo profiles; not official stats.']};}
function apply(s,c,rng=randomInt){
 const fail=m=>{throw Error(m)}, find=id=>s.models.find(m=>m.id===id),u=find(c.id);
 const need=()=>{if(!u)fail('Select a model');},live=()=>{need();if(u.status==='Out')fail('Model is out of action');},active=()=>{live();if(s.active!==u.id)fail('Activate this model first');};
 const log=m=>{s.log.unshift(m);s.log=s.log.slice(0,100);};
 const num=(v,min,max)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail('Invalid number');return v;};
 const int=(v,min,max)=>{num(v,min,max);if(!Number.isInteger(v))fail('Use whole numbers for dice');return v;};
 const pos=p=>({x:num(p?.x,0,W),y:num(p?.y,0,H)}),string=(v,n=60)=>{if(typeof v!=='string'||!v.trim()||v.length>n)fail('Invalid text');return v.trim();};
 const end=(m,reason)=>{m.activated=true;m.dashReady=false;s.active=null;log(m.name+' ends activation'+(reason?' — '+reason:''));};
 const pending=(p)=>{s.pending={...p,key:'roll-'+(s.rev+1)};};
 if(s.pending&&!['resolveRoll','cancelRoll','manualInjury','applyInjury','skipInjury'].includes(c.type))fail('Resolve the pending dice prompt first.');
 const rolling=()=>{if(!s.pending||s.pending.key!==c.key)fail('No matching pending roll');return s.pending;};
 if(u?.dashReady&&s.active===u.id&&!['move','end','skipDash','status'].includes(c.type))fail('Finish or skip the successful Dash first.');
 switch(c.type){
 case 'activate': live();if(s.active)fail('End current activation first');if(u.activated)fail('Already activated');s.active=u.id;if(u.status==='Down'){u.status='Ready';u.halfMove=true;log(u.name+' stands up — half movement this turn');}log(u.name+' activates');break;
 case 'end': active();end(u);break;
 case 'turn':if(s.active)fail('End activation first');s.turn++;for(const m of s.models){m.activated=false;m.spent=[];m.dashReady=false;m.halfMove=false;}log('Turn '+s.turn);break;
 case 'dash':active();if(u.spent.includes('Dash'))fail('Dash already attempted');if(u.status==='Down')fail('Resolve standing up manually first');pending({kind:'dash',id:u.id,title:u.name+' · Dash',mode:'success',risky:true,mod:int(c.mod??0,-12,12),details:['Risky roll: failure ends activation.']});break;
 case 'manualRisky':active();pending({kind:'manualRisky',id:u.id,title:u.name+' · '+string(c.label||'Risky action'),mode:'success',risky:true,mod:int(c.mod??0,-12,12),details:['Resolve special effects by agreement. Failure ends activation.']});break;
 case 'skipDash':active();if(!u.dashReady)fail('No pending Dash');u.dashReady=false;log(u.name+' skips Dash movement');break;
 case 'move':active();if(u.status==='Down')fail('Resolve standing up manually first');if(!['Move','Dash'].includes(c.action))fail('Invalid action');if(u.dashReady&&c.action!=='Dash')fail('Finish Dash first');if(c.action==='Move'&&u.spent.includes('Move'))fail('Move already used');if(c.action==='Dash'&&!u.dashReady)fail('Pass Dash roll first');if(!Array.isArray(c.points)||!c.points.length||c.points.length>20)fail('Invalid route');{let r=planMove(u,c.points.map(pos),u.halfMove?u.m/2:u.m,s);if(r.used<.001)fail(r.reason);Object.assign(u,{x:r.x,y:r.y,z:r.z});if(c.action==='Move')u.spent.push('Move');else u.dashReady=false;log(u.name+' '+c.action+': '+r.used.toFixed(2)+'″ allowance used — '+r.reason);}break;
 case 'place':live();{let p=pos(c);if(p.x<u.r||p.x>W-u.r||p.y<u.r||p.y>H-u.r)fail('Base must stay on board');Object.assign(u,p,{z:c.z==null?surface(p,s):num(c.z,0,24)});log('MANUAL: '+u.name+' placed at '+u.x.toFixed(1)+', '+u.y.toFixed(1)+' · elevation '+u.z+'″');}break;
 case 'shoot':active();{if(u.spent.includes('Shoot')&&!c.override)fail('Shoot already used; use override for exceptions');const v=find(c.target);if(!v||v.id===u.id||v.status==='Out'||v.side===u.side)fail('Invalid target');const info=attackInfo(u,v,s),manual=!!c.override;const engaged=s.models.some(x=>x.side!==u.side&&x.status!=='Out'&&baseRange(u,x,s)<=1);const friendly=s.models.some(x=>x.side===u.side&&x.id!==u.id&&x.status!=='Out'&&baseRange(x,v,s)<=1);if(!manual&&(!info.visible||!info.inRange||engaged||friendly))fail('Target restricted; adjudicate melee or LOS and use override if appropriate.');const details=['Ranged '+(u.ranged||0),info.long?'Long range −1':'Short range',info.high?'Elevation +1':'No elevation bonus',info.cover?'Suggested cover −1':'No suggested cover',u.status==='Down'?'Down −1':'',manual?'Manual exception — check target and modifiers':''].filter(Boolean);pending({kind:'shoot',id:u.id,target:v.id,title:u.name+' → '+v.name,mode:'success',risky:!!c.risky,mod:int(c.mod??0,-6,6)+info.mod,details,manual});}break;
 case 'roll':{const mode=c.mode==='raw'?'raw':'success';pending({kind:'free',mode,title:mode==='raw'?'Raw dice':'Success check',mod:mode==='raw'?0:int(c.mod??0,-12,12),count:mode==='raw'?int(c.count,1,30):2,details:['Independent shared roll.']});}break;
 case 'cancelRoll':{let p=rolling();if(['injury','injuryReview'].includes(p.kind))fail('Resolve or choose manual injury');s.pending=null;log('Cancelled unrolled prompt: '+p.title);}break;
 case 'manualInjury':{let p=rolling();if(p.kind!=='injury')fail('Not an injury prompt');s.pending=null;log('MANUAL injury: '+p.title+' — use dice tray and adjust markers/status by agreement.');}break;
 case 'applyInjury':case 'skipInjury':{let p=rolling();if(p.kind!=='injuryReview')fail('No injury review pending');let v=find(p.target);if(c.type==='applyInjury'){if(p.result==='Minor hit')v.blood=Math.min(6,v.blood+1);if(p.result==='Down'){v.blood=Math.min(6,v.blood+(v.status==='Down'?2:1));v.status='Down';}if(p.result==='Out of action')v.status='Out';log(v.name+' injury applied: '+p.result);}else log('MANUAL injury outcome for '+v.name+'; edit markers/status by agreement.');s.pending=null;}break;
 case 'resolveRoll':{let p=rolling();if(p.kind==='injuryReview')fail('Review the injury result');let m=find(p.id),v=find(p.target),mod=p.mode==='raw'?0:int(c.mod??p.mod,-12,12),count=p.mode==='raw'?p.count:2,adjust=p.kind==='injury'?int(c.adjust??p.adjust,-3,12):0;
 const markerModel=p.kind==='injury'?v:m;if(markerModel&&p.mode!=='raw'){let blood=int(c.blood??0,0,markerModel.blood),blessing=int(c.blessing??0,0,markerModel.blessing);mod+=p.kind==='injury'?blood-blessing:blessing-blood;if(Math.abs(mod)>12)fail('Final modifier exceeds prototype dice limit');markerModel.blood-=blood;markerModel.blessing-=blessing;if(blood||blessing)log(markerModel.name+' markers spent: '+blood+' blood, '+blessing+' blessing');}let r=roll(mod,p.mode,count,rng),total=r.total+adjust,result=p.mode==='raw'?'Total':p.kind==='injury'?injury(total):success(total);s.pending=null;
 let effect='';if(p.kind==='dash'){m.spent.push('Dash');if(total>=7){m.dashReady=true;effect='Choose Dash move next.';}else{end(m,'failed risky Dash');effect='Activation ended.';}}
 if(p.kind==='manualRisky'&&total<7){end(m,'failed risky action');effect='Activation ended.';}
 if(p.kind==='shoot'){if(!m.spent.includes('Shoot'))m.spent.push('Shoot');if(total<7){effect='Miss.';if(p.risky||c.risky===true){end(m,'failed risky attack');effect='Miss; activation ended.';}}else{effect='Hit. Injury requires a separate roll.';pending({kind:'injury',id:m.id,target:v.id,title:'Injury · '+v.name,mode:'success',mod:total===12?1:0,adjust:-(v.armour||0),details:[total===12?'Critical hit +1 injury die':'Normal hit','Armour '+(-(v.armour||0)),'Adjust for battlekit, blood and other effects. Use manual resolution for special injury rules.']});}}
 if(p.kind==='injury'){effect='Confirm the basic injury result, or resolve manually for special rules.';pending({kind:'injuryReview',target:v.id,title:'Apply injury · '+v.name,result,details:['Confirm ordinary result only. Use manual resolution for Tough or other exceptions.']});}
 s.lastRoll={...r,key:p.key,title:p.title,kind:p.kind,mod,adjust,modifiedTotal:total,result,effect,target:p.target};log(p.title+': ['+r.dice.join(', ')+'] → '+total+' · '+result+(effect?' — '+effect:''));}break;
 case 'status':need();if(!['Ready','Down','Out'].includes(c.status))fail('Invalid status');u.status=c.status;if(['Out','Down'].includes(u.status)&&s.active===u.id)end(u,'model '+u.status.toLowerCase());log(u.name+': '+u.status);break;
 case 'blood':need();u.blood=Math.max(0,Math.min(6,u.blood+int(c.delta,-1,1)));log(u.name+': '+u.blood+' blood');break;
 case 'blessing':need();u.blessing=Math.max(0,Math.min(6,u.blessing+int(c.delta,-1,1)));log(u.name+': '+u.blessing+' blessing');break;
 case 'edit':need();{let next={...u,name:string(c.name),m:num(c.m,0,36),range:num(c.range,0,72),r:num(c.r,.15,3),bodyHeight:num(c.bodyHeight??u.bodyHeight,.25,6),ranged:int(c.ranged??u.ranged,-6,6),armour:int(c.armour??u.armour,0,3),z:num(c.z??u.z,0,24)};if(next.r!==u.r&&!valid(next,next,s))fail('New base does not fit');Object.assign(u,next);log(u.name+' profile edited');}break;
 case 'add':{let p=pos(c),v={id:'m'+s.rev,name:string(c.name),side:c.side==='B'?'B':'A',...p,z:surface(p,s),r:.63,m:6,range:24,bodyHeight:1.5,ranged:0,armour:0,blood:0,blessing:0,halfMove:false,status:'Ready',activated:false,spent:[],dashReady:false};if(!valid(v,v,s))fail('New base does not fit');s.models.push(v);log(v.name+' deployed');}break;
 case 'remove':need();s.models=s.models.filter(m=>m.id!==u.id);if(s.active===u.id)s.active=null;log(u.name+' removed');break;
 case 'terrain':{let kind=['wall','cover','platform','difficult','open'].includes(c.kind)?c.kind:'wall';let t={id:'t'+s.rev,name:string(c.name),x:num(c.x,0,W),y:num(c.y,0,H),w:num(c.w,.1,W),h:num(c.h,.1,H),z:num(c.z??3,0,24),kind,solid:kind==='wall',opaque:['wall','cover','platform'].includes(kind),cover:['wall','cover','platform'].includes(kind)};if(kind==='cover'&&t.z>1)fail('Traversable low cover must be 1 inch or lower; use wall for taller obstacles');if(t.x+t.w>W||t.y+t.h>H)fail('Terrain outside board');s.terrain.push(t);log('Terrain added: '+t.name);}break;
 case 'removeTerrain':s.terrain=s.terrain.filter(t=>t.id!==c.id);log('Terrain removed (check model elevations)');break;
 case 'note':log('NOTE: '+string(c.text,240));break;
 default:fail('Unknown command');
 }s.rev++;return s;
}
module.exports={...G,initial,apply,roll,success,injury};
