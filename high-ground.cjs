const G=require('./public/geometry.js');
const sides=['A','B'];
const objectives=s=>s.terrain.filter(t=>t.objective);
function setup(s){
 const terrain=[];
 s.high={locked:{},rounds:[],finished:null};
 const middle=G.boardHeight(s)/2;
 for(const [name,dx,dy] of [['North spur',-8,-8],['East watch',8,-8],['Crown',0,0],['West watch',-8,8],['South spur',8,8]]){
   terrain.push({name,id:'hill'+(terrain.length+1),objective:terrain.length+1,kind:'platform',
     x:G.W/2+dx-2.5,y:middle+dy-2.5,w:5,h:5,z:3,opaque:true,cover:true});
 }
 // Keep the two cross-board lanes and the central 3″ slots open.
 // Rotate each position 180° for the opposite deployment.
 function pair(name,kind,x,y,w,h){
   for(const [a,b] of [[x,y],[G.W-x-w,2*middle-y-h]])
     terrain.push({id:(kind==='cover'?'bags':'post')+terrain.length,name,kind,
       x:a,y:b,w,h,z:kind==='cover'?.8:3,opaque:true,cover:true});
 }
 // Block oblique shots into a staging area while leaving a route on either side.
 pair('Redoubt','platform',13.5,15.5,4.5,4);
 // Ruins break up the back line. Leave the full deployment front accessible.
 pair('Ruins','platform',3,6,4,4);
 pair('Ruins','platform',3,24,4,4);
 pair('Ammo','cover',5,15,1,1);
 pair('Ammo','cover',5,20,1,1);
 for(const t of terrain)if(t.name==='Ruins')t.name=t.x<24?'Chapel':'Altar';
 // Face incoming east/west fire. Thin front-line banks leave 3″ to the hills.
 pair('Sandbags','cover',10,3,.5,3);
 pair('Sandbags','cover',10,22.25,.5,3);
 // Joined returns shelter the northern and southern approaches.
 pair('Sandbags','cover',22,4,1,7);
 pair('Sandbags','cover',23,4,3,1);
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
