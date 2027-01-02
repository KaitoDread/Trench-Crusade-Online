'use strict';
const assert=require('node:assert/strict');
const R=require('../src/room.cjs');
// Five turns on The High Ground. Try forward moves, then fire at the first legal enemy.
// Rejected paths and obscured targets stay out of the browser replay.
function play(red){
 const room=R.newRoom('high'),commands=[],s=()=>room.state;
 const other=a=>a==='A'?'B':'A';
 function send(actor,type,args={}){
   const command={actor,type,...args};
   R.applyCommand(room,command,()=>4);
   commands.push(command);
 }
 function attempt(...args){
   try{send(...args);return true;}catch(e){
     assert.match(e.message,/^(Target restricted;|Waiting for Warband [AB]\.|Only the roller can close this result\.|Stopped before occupied base or terrain)/);
     return false;
   }
 }
 assert.equal(s().cap,1000);
 for(const side of 'AB')send(side,'loadBand',{side,presetId:side===red?709601:703595});
 for(let i=1;i<=11;i++)for(const side of 'AB'){
   if(i>9&&side!==red)continue;
   send(side,'deploy',{id:side.toLowerCase()+i,x:side==='A'?3:45,y:i*3-1});
 }
 assert.equal(s().models.length,20);
 const r=red.toLowerCase();
 while(s().pending?.kind==='effectChoice'){
   const p=s().pending;
   send(p.rollerSide,'chooseEffect',{key:p.key,choice:r+(p.source.effect==='loyalHound'?2:1)});
 }
 send(red,'pairTeam',{key:s().pending.key,first:r+1,second:r+3});
 send(red,'finishTeams',{key:s().pending.key});
 for(let i=1;i<=4;i++)send(red,'assignWear',{key:s().pending.key,choice:r+i});
 for(const side of 'AB')send(side,'priority',{side,objective:'hill3'});
 function resolve(){
   for(let i=0;s().pending||s().injuryReview;i++){
     assert.ok(i<30);
     const p=s().pending||s().injuryReview,key=p.key;
     const [type,args]=!s().pending?['closeInjury',{}]:({
       opponentBlood:['chooseBlood',{}],injurySpend:['chooseInjurySpend',{}],
       injuryBlessing:['chooseInjuryBlessing',{}],regenerate:['chooseRecovery',{choice:'remove'}],
       ledge:['chooseClimb',{choice:p.safeEnd?'safe':p.riskyEnd&&!p.lookout?'risk':'stop'}],weaponMode:['chooseCannonMode',{itemId:p.itemId,mode:'full-auto'}]
     }[p.stage]||['resolveRoll',{}]);
     const side=p.rollerSide||'A';
     if(!attempt(side,type,{key,...args})){
       try{send(other(side),type,{key,...args});}catch(e){console.error(type,p.stage,p.kind,p.title);throw e;}
     }
   }
 }
 for(let turn=1;turn<=5;turn++){
   for(let i=1;i<=11;i++)for(const side of 'AB'){
     const id=side.toLowerCase()+i,unit=()=>s().models.find(m=>m.id===id);
     if(!unit()||unit().activated||unit().status!=='Ready')continue;
     send(side,'activate',{id,joint:side===red&&i===1});resolve();
     const m=unit();
     if(m.x<21||m.x>27)for(const d of [5,3,1]){
       if(attempt(side,'move',{id,action:'Move',points:[{x:m.x+(side==='A'?d:-d),y:m.y}]})){resolve();break;}
     }
     if(s().resume)send(side,'finishMove',{id});
     const gun=m.gun?.name&&m.equipment.find(e=>m.profiles[e.id]?.name===m.gun.name);
     if(s().active&&gun){
       for(const t of s().models.filter(t=>t.side!==side&&t.status==='Ready')){
         if(attempt(side,'shoot',{id,weaponId:gun.instanceId,target:t.id})){resolve();break;}
       }
     }
     if(s().active)send(side,'end',{id});
   }
   send('A','turn');resolve();
 }
 assert.equal(s().high.rounds.length,5);
 assert.ok(s().high.finished);
 return {commands,finished:s().high.finished,scores:s().scores};
}
if(require.main===module)console.log(JSON.stringify(['A','B'].map(play)));
module.exports=play;
