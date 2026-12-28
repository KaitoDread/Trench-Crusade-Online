(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.Geometry=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 const W=36,H=36,EPS=1e-8,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const inside=(p,t)=>p.x>=t.x-EPS&&p.x<=t.x+t.w+EPS&&p.y>=t.y-EPS&&p.y<=t.y+t.h+EPS;
 const rectDist=(p,t)=>Math.hypot(p.x-clamp(p.x,t.x,t.x+t.w),p.y-clamp(p.y,t.y,t.y+t.h));
 const circleRect=(p,r,t)=>rectDist(p,t)<r-EPS;
 const surface=(p,s)=>Math.max(0,...s.terrain.filter(t=>t.kind==='platform'&&inside(p,t)).map(t=>t.z||0));
 const level=(u,s)=>Number.isFinite(u.z)?u.z:surface(u,s);
 const height=u=>u.status==='Down'?Math.min(u.bodyHeight||1.5,.35):u.bodyHeight||1.5;
 const baseRange=(a,b,s)=>Math.hypot(Math.max(0,dist(a,b)-a.r-b.r),s?level(a,s)-level(b,s):(a.z||0)-(b.z||0));
 function clip(a,b,t){let lo=0,hi=1;for(const [p,d,min,max] of [[a.x,b.x-a.x,t.x,t.x+t.w],[a.y,b.y-a.y,t.y,t.y+t.h]]){if(Math.abs(d)<EPS){if(p<min||p>max)return null;}else{let x=(min-p)/d,y=(max-p)/d;if(x>y)[x,y]=[y,x];lo=Math.max(lo,x);hi=Math.min(hi,y);if(lo>hi)return null;}}return [lo,hi];}
 const hitsRect=(a,b,t)=>!!clip(a,b,t);
 function rayBlocked(a,b,t){if(!t.opaque)return false;const hit=clip(a,b,t);if(!hit)return false;const [lo,hi]=hit;const z1=a.z+(b.z-a.z)*lo,z2=a.z+(b.z-a.z)*hi;const bottom=t.kind==='platform'?0:t.bottom||0;const top=t.z??99;return Math.min(z1,z2)<top-EPS&&Math.max(z1,z2)>bottom+EPS;}
 function visibility(a,b,s){if(a.id===b.id||b.status==='Out'||a.status==='Out')return {visible:false,clear:0,total:0,cover:false};const eye={x:a.x,y:a.y,z:level(a,s)+height(a)*.85};const samples=[];for(let f of [.22,.55,.9]){samples.push({x:b.x,y:b.y,z:level(b,s)+height(b)*f});for(let k=0;k<12;k++){let angle=k*Math.PI/6;samples.push({x:b.x+Math.cos(angle)*b.r*.7,y:b.y+Math.sin(angle)*b.r*.7,z:level(b,s)+height(b)*f});}}
 const blockers=s.terrain.filter(t=>t.opaque);let clear=samples.filter(p=>!blockers.some(t=>rayBlocked(eye,p,t))).length;
 const cover=clear>0&&clear<samples.length&&blockers.some(t=>{
 const z=t.z??99;return t.cover!==false&&z-level(b,s)>=.5-EPS&&Math.max(t.w,t.h)>=2*b.r-EPS&&rectDist(b,t)<=b.r+.10&&samples.some(p=>rayBlocked(eye,p,t));});
 return {visible:clear>0,clear,total:samples.length,cover};
 }
 function valid(p,u,s){let z=surface(p,s);return p.x>=u.r&&p.x<=W-u.r&&p.y>=u.r&&p.y<=H-u.r&&!s.terrain.some(t=>t.solid&&t.kind!=='platform'&&(t.z??99)>z+EPS&&(t.bottom||0)<z+height(u)&&circleRect(p,u.r,t))&&!s.models.some(v=>v.id!==u.id&&v.status!=='Out'&&Math.abs(z-level(v,s))<Math.max(height(v),height(u))&&dist(p,v)<u.r+v.r-EPS);}
 function planMove(u,points,budget,s,method="safe"){let crossing=null,p={x:u.x,y:u.y,z:level(u,s)},used=0,path=[p],reason='Destination reached';const engaged=s.models.filter(v=>v.id!==u.id&&v.side!==u.side&&v.status!=='Out'&&baseRange(u,v,s)<=1+EPS);const other=s.models.filter(v=>v.id!==u.id&&v.side!==u.side&&v.status!=='Out'&&!engaged.includes(v));
 outer:for(const target of points){const d=dist(p,target);if(d<EPS)continue;const origin=p,n=Math.max(1,Math.ceil(d/.04));for(let i=1;i<=n;i++){let f=i/n,next={x:origin.x+(target.x-origin.x)*f,y:origin.y+(target.y-origin.y)*f};next.z=surface(next,s);
 const edge=Math.abs(next.z-p.z)>1+EPS;
 if(!valid(next,u,s)){reason='Blocked by terrain, model or board edge';path.push(p);break outer;}
 const probe={...u,...next};if(other.some(v=>baseRange(probe,v,s)<=1+EPS)||engaged.some(v=>baseRange(probe,v,s)>1+EPS)){reason='Enemy engagement boundary; use manual charge or retreat';path.push(p);break outer;}
 if(edge){
   const up=next.z>p.z, risky=method==='risk', price=risky?(up?3:0):6;
   if(!s.cap||crossing||Math.abs(next.z-p.z)!==3){reason='Elevation boundary';path.push(p);break outer;}
   // Absorb the final sampling step at the lip, so a 6-inch model can ascend.
   if(used+price>budget+EPS&&!(used<=.041&&budget>=price)){
     reason='Stop at ledge · need '+price+'″';path.push(p);break outer;
   }
   crossing={up,risky,before:p,landing:next,price};
   used=Math.min(budget,used+price);p=next;path.push(p);continue;
 }
 let cost=dist(p,next)*(s.terrain.some(t=>t.kind==='difficult'&&inside(next,t))?2:1);if(used+cost>budget+EPS){const rest=budget-used,f=rest/cost;const end={x:p.x+(next.x-p.x)*f,y:p.y+(next.y-p.y)*f,z:p.z};end.z=surface(end,s);if(rest>EPS&&valid(end,u,s)&&Math.abs(end.z-p.z)<=1+EPS){p=end;used=budget;}reason='Movement allowance reached';path.push(p);break outer;}used+=cost;p=next;
 }path.push(p);}
 return {x:p.x,y:p.y,z:p.z,used,path,reason,crossing};}
 function attackInfo(a,b,s){const los=visibility(a,b,s),d=baseRange(a,b,s),long=d>a.range/2,high=level(a,s)-level(b,s)>=3-EPS;return {...los,d,long,high,inRange:d<=a.range+EPS,mod:(a.ranged||0)+(high?1:0)-(long?1:0)-(los.cover?1:0)-(a.status==='Down'?1:0)};}
 return {W,H,dist,inside,rectDist,surface,level,height,baseRange,hitsRect,rayBlocked,visibility,valid,planMove,attackInfo};
});
