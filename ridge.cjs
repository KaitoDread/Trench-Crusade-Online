const G = require('./public/geometry.js');
const bands = require('./bands.json');
function setup(s) {
  const terrain = [];
  function patch(name,x,y,w,h,z,kind) {
    terrain.push({id:'ridge'+terrain.length,name,x,y,w,h,z,kind,opaque:true,cover:true,solid:false});
  }
  for(const [name,x,y,w,h] of [
    ['North spur',10,6,8,12],['East watch',26,6,8,12],
    ['Crown',18,18,8,12],['West watch',10,30,8,12],['South spur',26,30,8,12]
  ]) patch(name,x-w/2,y-h/2,w,h,3,'platform');
  for(const [x,y,w,h] of [[8,15,1,4],[16,7,4,1],[11,20,1,3],[3,12,2,1]])
    for(const [a,b] of [[x,y],[36-x-w,36-y-h]]) patch('Sandbags',a,b,w,h,.8,'cover');
  return Object.assign(s,{terrain,models:[],reserve:bands.map(m=>({...s.models[0],...m,spent:[],
    dashBonus:m.side==='B'?1:0})),deploy:'A',done:[],cap:1000,log:['Five Heights · Tanz deploys first.']});
}
function deploy(s,c,requireSide,log) {
  const side=s.deploy, other=side==='A'?'B':'A';
  requireSide(side);
  const spent=a=>s.models.filter(m=>m.side===a).reduce((n,m)=>n+m.cost,0);
  if(c.type==='limit'&&!s.models.length&&[700,1000].includes(c.cap)){
    s.cap=c.cap;
    log('Deployment limit: '+s.cap+' ducats');
    return;
  }
  if(c.type==='finishDeployment'&&spent(side)>0){
    s.done.push(side);
    log(side+' finishes deployment.');
  } else if(c.type==='deploy'){
    const m=s.reserve.find(m=>m.id===c.id&&m.side===side);
    if(!m)throw Error('Select an unplaced model from '+side+'.');
    if(spent(side)+m.cost>s.cap)throw Error('Over the ducat limit.');
    const {x,y}=c;
    if(!Number.isFinite(x)||!Number.isFinite(y)||(side==='A'?x+m.r>6:x-m.r<30)||!G.valid({x,y},m,s))
      throw Error('Fit the whole base inside your zone, clear of other bases.');
    s.reserve=s.reserve.filter(v=>v.id!==m.id);
    s.models.push({...m,x,y,z:0});
    log(side+' deployed '+m.name+' · '+spent(side)+'D');
  } else throw Error('Complete deployment first.');
  s.deploy=[other,side].find(a=>!s.done.includes(a)&&s.reserve.some(m=>m.side===a&&m.cost+spent(a)<=s.cap))||null;
  if(!s.deploy){s.reserve=[];log('Deployment complete · Turn 1');}
}
module.exports={setup,deploy};
