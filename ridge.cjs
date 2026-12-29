const G = require('./public/geometry.js');
const bands = require('./bands.json');
function setup(s) {
  const terrain = [];
  function patch(name,x,y,w,h,z,kind) {
    terrain.push({id:'ridge'+terrain.length,name,x,y,w,h,z,kind,opaque:true,cover:true,solid:false});
  }
  // Offset the four outer platforms by one full footprint plus the lane.
  const cx=G.W/2,cy=G.H/2,w=8,h=10,lane=6;
  for(const [name,col,row] of [
    ['North spur',-1,-1],['East watch',1,-1],['Crown',0,0],
    ['West watch',-1,1],['South spur',1,1]
  ]) patch(name,cx+col*(w+lane)-w/2,cy+row*(h+lane)-h/2,w,h,3,'platform');
  for(const [x,y,width,height] of [[10,20,1,4],[22,10,4,1],[13,25,1,3],[7,15,3,1]])
    for(const [a,b] of [[x,y],[G.W-x-width,G.H-y-height]]) patch('Sandbags',a,b,width,height,.8,'cover');
  return Object.assign(s,{terrain,models:[],reserve:bands.map(m=>({...s.models[0],...m,spent:[],
    dashBonus:m.side==='B'?1:0})),deploy:'A',done:[],cap:1000,log:['Five Heights · Tanz deploys first.']});
}
function loadBand(s,c,requireSide,log){
  if(s.models.length||!['A','B'].includes(c.side))throw Error('Load a warband before the first placement.');
  requireSide(c.side);
  function label(x){
    if(typeof x!=='string'||!x.trim()||x.length>48)throw Error('Use a name of 1–48 characters.');
    return x.trim();
  }
  function stat(x,min,max){
    if(!Number.isInteger(x)||x<min||x>max)throw Error('Check the numbers in the warband library.');
    return x;
  }
  const side=c.side,name=label(c.name);
  if(!Array.isArray(c.units)||!c.units.length||c.units.length>24)throw Error('Choose 1–24 units.');
  const roster=c.units.map((m,i)=>{
    const traits=w=>({heavy:w.heavy===true,ignoreArmour:w.ignoreArmour===true,
      element:G.elements.includes(w.element)?w.element:''});
    const gun=m.gun?{...traits(m.gun),hit:stat(m.gun.hit??0,-3,3),risky:m.gun.risky===true,name:label(m.gun.name),range:stat(m.gun.range,1,72),shots:stat(m.gun.shots,1,6),assault:!!m.gun.assault,bonus:stat(m.gun.bonus??0,-3,6)}:null;
    if(!Array.isArray(m.blades)||m.blades.length>2)throw Error('Equip up to two melee weapons.');
    const blades=m.blades.map(w=>({...traits(w),twoHanded:w.twoHanded===true,hit:stat(w.hit??0,-3,3),name:label(w.name),bonus:stat(w.bonus,-3,6)}));
    if(!Array.isArray(m.gear)||!Array.isArray(m.abilities)||m.gear.length>8||m.abilities.length>12)throw Error('Invalid equipment or abilities.');
    const kit=[...(gun?[gun.name]:[]),...blades.map(w=>w.name),...m.gear.slice(0,8).map(label)];
    const abilities=m.abilities.slice(0,12).map(label);
    if(G.hands({blades,abilities,kit})>2)throw Error('Melee weapons require more than two hands.');
    const focus=m.focus||'';
    if(focus&&(!Object.hasOwn(G.specials,focus)||!abilities.includes(focus)))throw Error('Choose an equipped special for the skill bonus.');
    const notes=m.notes??'';
    if(typeof notes!=='string'||notes.length>1200)throw Error('Invalid profile notes.');
    return {notes,glory:stat(m.glory??0,0,10000),focus,id:side.toLowerCase()+(i+1),side,name:label(m.name),role:label(m.role),kit,gun,blades,abilities,
      m:stat(m.m,1,24),melee:stat(m.melee,-6,6),ranged:stat(m.ranged,-6,6),armour:stat(m.armour,0,3),cost:stat(m.cost,0,10000),
      r:stat(m.base,10,100)/50.8,bodyHeight:stat(m.height,10,150)/25.4,range:gun?.range||0,
      dashBonus:stat(m.dashBonus,0,1),tough:!!m.tough,toughUsed:false,spent:[],blood:0,blessing:0,
      status:'Ready',x:0,y:0,z:0,activated:false,dashReady:false,halfMove:false};
  });
  if(roster.every(m=>m.cost>s.cap))throw Error('No affordable units for this limit.');
  s.reserve=s.reserve.filter(m=>m.side!==side).concat(roster);
  s.names={...s.names,[side]:name};
  log(side+' loaded '+name+' · '+roster.length+' models');
}

function deploy(s,c,requireSide,log) {
  const side=s.deploy, other=side==='A'?'B':'A';
  if(c.type==='loadBand')return loadBand(s,c,requireSide,log);
  requireSide(side);
  if(c.type==='scenario'&&!s.models.length){
    if(s.high){
      delete s.high;delete s.scores;
      s.terrain=setup(require('./engine.cjs').initial()).terrain;
      log('Five Heights · 6″ deployment strips');
    }else require('./high-ground.cjs').setup(s);
    if(s.board)s.board.height=G.boardHeight(s);
    return;
  }
  const spent=a=>s.models.filter(m=>m.side===a).reduce((n,m)=>n+m.cost,0);
  if(c.type==='limit'&&!s.models.length&&[700,1000].includes(c.cap)){
    s.cap=c.cap;
    log('Deployment limit: '+s.cap+' ducats');
    return;
  }
  if(c.type==='finishDeployment'&&s.models.some(m=>m.side===side)){
    s.done.push(side);
    log(side+' finishes deployment.');
  } else if(c.type==='deploy'){
    const m=s.reserve.find(m=>m.id===c.id&&m.side===side);
    if(!m)throw Error('Select an unplaced model from '+side+'.');
    if(spent(side)+m.cost>s.cap)throw Error('Over the ducat limit.');
    const {x,y}=G.deploymentSpot(m,s,c);
    s.reserve=s.reserve.filter(v=>v.id!==m.id);
    s.models.push({...m,x,y,z:0});
    log(side+' deployed '+m.name+' · '+spent(side)+'D');
  } else throw Error('Complete deployment first.');
  s.deploy=[other,side].find(a=>!s.done.includes(a)&&s.reserve.some(m=>m.side===a&&m.cost+spent(a)<=s.cap))||null;
  if(!s.deploy){s.reserve=[];log('Deployment complete · Turn 1');}
}
module.exports={setup,deploy};
