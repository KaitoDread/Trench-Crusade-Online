const G=require('./public/geometry.js');
const sides=['A','B'];
const objectives=s=>s.terrain.filter(t=>t.objective);
function setup(s){
 const terrain=[];
 s.high={locked:{},rounds:[],finished:null};
 const middle=G.boardHeight(s)/2;
 for(const [name,dx,dy] of [['North spur',-8,-8],['East watch',8,-8],['Crown',0,0],['West watch',-8,8],['South spur',8,8]]){
   terrain.push({name,id:'hill'+(terrain.length+1),objective:terrain.length+1,kind:'platform',
     x:G.W/2+dx-2.5,y:middle+dy-2.5,w:5,h:5,z:6,opaque:true,cover:true});
 }
 // Paired staging terraces share a face with each objective. Leave the outer faces exposed.
 for(const [x,y] of [[18.5,8],[25.5,8],[17.5,16],[26.5,16],[18.5,24],[25.5,24]]){
   terrain.push({id:'terrace'+terrain.length,name:'Terrace',kind:'platform',x,y,w:4,h:4,z:3,opaque:true,cover:true});
 }
 // Separate low barricades in the north/south approach bands. The old
 // L-shaped clusters left misleading slivers between platforms and sandbags:
 // visually open, but too tight for a full miniature base. Keep all five
 // objectives and their six staging terraces exactly where they are.
 // These low obstacles are traversable, but the spaces between them and the
 // raised platforms are deliberately generous even for large bases.
 const sandbags=[
   [11,2,3,1],[21,2,3,1],[31,2,3,1],
   [11,33,3,1],[21,33,3,1],[31,33,3,1]
 ];
 for(const [x,y,w,h] of sandbags)
   terrain.push({id:'bags'+terrain.length,name:'Sandbags',kind:'cover',
     x,y,w,h,z:.8,opaque:true,cover:true});
 s.terrain=terrain;
 s.scores={};
 for(const side of sides)s.scores[side]={points:0,deeds:[],dives:0,control:0,priority:0};
 s.log=['The High Ground · A deploys first.'];
 return s;
}
function choose(s,c,secrets){
 const side=c.side;
 if(!sides.includes(side)||s.high.locked[side]||!objectives(s).some(t=>t.id===c.objective))
   throw Error('Choose an available priority for your side.');
 secrets[side]=c.objective;
 s.high.locked[side]=true;
}
function deed(s,side,i,log){
 const tally=s.scores[side];
 if(!tally.deeds.includes(i)){
   tally.deeds.push(i);log(side+' completed '+G.highDeeds[i]);
 }
}
function visit(s,log){
 for(const m of s.models){
   if(m.status==='Out')continue;
   const t=objectives(s).find(t=>G.onObjective(m,t));
   if(!t)continue;
   m.visits??=[];
   if(m.visits.includes(t.id))continue;
   m.visits.push(t.id);
   if(m.visits.length===5)deed(s,m.side,4,log);
 }
}
function kill(s,m,v,p,log){
 const from=objectives(s).find(t=>G.onObjective(m,t));
 const to=objectives(s).find(t=>G.onObjective(v,t));
 if(p.diving){
   s.scores[m.side].dives++;log(m.name+' · diving melee kill +1 VP');deed(s,m.side,2,log);
 }
 if(p.defended&&to)deed(s,m.side,1,log);
 if(p.attack==='shoot'&&from&&to&&to.z>from.z)deed(s,m.side,3,log);
}
function finish(s,reason,winner,log){
 s.high.finished={reason,winner};
 log((winner?winner+' wins':'Draw')+' · '+reason);
}
function round(s,secrets,log){
 const control=G.objectiveControl(s),earned={A:0,B:0};
 for(const t of control)if(t.owner)earned[t.owner]+=2;
 s.high.rounds.push({turn:s.turn,earned,owners:control.map(t=>t.owner)});
 for(const side of sides)s.scores[side].control+=earned[side];
 log('Turn '+s.turn+' objectives · A +'+earned.A+' · B +'+earned.B+' VP');
 if(s.turn!==5)return;
 s.high.reveal={...secrets};
 for(const side of sides){
   const owner=control.find(t=>t.id===secrets[side]).owner;
   if(owner)s.scores[owner].priority+=3;
 }
 const diff=G.vp(s,'A',true)-G.vp(s,'B',true);
 finish(s,'Turn 5',diff===0?null:diff>0?'A':'B',log);
}
module.exports={setup,choose,visit,kill,finish,round};
