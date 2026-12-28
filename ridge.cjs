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
// Project onto the legal centre rectangle. At the front, try tangent positions
// along the line first, so a crowded rank fills sideways before moving back.
function deploymentSpot(m,s,click){
  const {x,y}=click,r=m.r,left=m.side==='A';
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>G.W||y<0||y>G.H||
    (left?x>6+r:x<30-r))throw Error('Choose your deployment zone or its front line.');
  const front=left?6-r:30+r;
  const preferred=left?Math.max(r,Math.min(front,x)):Math.min(G.W-r,Math.max(front,x));
  const Y=Math.max(r,Math.min(G.H-r,y));
  let best=null,distance=Infinity;
  for(let i=0;i<=Math.ceil((6-2*r)*100);i++){
    for(const X of i?[preferred-i/100,preferred+i/100]:[preferred]){
      if(X<(left?r:front)||X>(left?front:G.W-r))continue;
      const ys=[Y,r,G.H-r];
      for(const v of s.models){
        const h2=(r+v.r)**2-(X-v.x)**2;
        if(h2>0)ys.push(v.y-Math.sqrt(h2),v.y+Math.sqrt(h2));
      }
      for(const cy of ys){
        const p={x:X,y:cy},d=G.dist(p,click);
        if(d<distance&&G.valid(p,m,s)){distance=d;best=p;}
      }
    }
    if(best&&(preferred===front||i/100>distance))break;
  }
  if(!best)throw Error('No open space in this deployment zone.');
  return best;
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
    const {x,y}=deploymentSpot(m,s,c);
    s.reserve=s.reserve.filter(v=>v.id!==m.id);
    s.models.push({...m,x,y,z:0});
    log(side+' deployed '+m.name+' · '+spent(side)+'D');
  } else throw Error('Complete deployment first.');
  s.deploy=[other,side].find(a=>!s.done.includes(a)&&s.reserve.some(m=>m.side===a&&m.cost+spent(a)<=s.cap))||null;
  if(!s.deploy){s.reserve=[];log('Deployment complete · Turn 1');}
}
module.exports={setup,deploy};
