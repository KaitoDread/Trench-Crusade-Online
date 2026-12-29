const G=require('./public/geometry.js');
const samples=require('./bands.json');
const guns=['Automatic Pistol','Submachine Gun','War-Cross','Blunderbuss','Grenade Launcher','Punt Gun','Auto Cannon'];
function original(side,name){
  const units=samples.filter(m=>m.side===side).map(m=>{
    const blades=G.weapons(m).map(name=>({name,bonus:name==='Sacrificial Blade'?2:0}));
    const weapon=m.kit.find(k=>guns.includes(k));
    const gun=weapon?{name:weapon,range:m.range,shots:G.shots(m),assault:!!G.assault(m),bonus:0}:null;
    const gear=m.kit.filter(k=>k!==weapon&&!blades.some(w=>w.name===k));
    const {name,role,cost,melee,ranged,armour,tough,abilities}=m;
    return {name,role,cost,m:m.m,melee,ranged,armour,tough,abilities,gun,blades,gear,
      dashBonus:Number(side==='B'),base:Math.round(m.r*50.8),height:Math.round(m.bodyHeight*25.4)};
  });
  return {name,units};
}

function op(role,cost,melee,ranged,armour,base,weapon,range,blade,gear,abilities,notes){
  const pistol=weapon==='Automatic Pistol';
  return {name:role,role,cost,m:6,melee,ranged,armour,base,height:base===60?100:base===50?70:40,
    gun:{name:weapon,range,heavy:['Halberd-Gun','Siege Jezzail'].includes(weapon),shots:pistol?2:1,assault:pistol||weapon==='Halberd-Gun',bonus:0},
    blades:blade?[{name:blade,bonus:0,twoHanded:['Halberd-Gun','Titan Zulfiqar'].includes(blade)}]:[],gear,
    abilities:role==='Jabirean Alchemist'?abilities:[...abilities,'Strong'],notes,tough:abilities.includes('Artificial Life'),
    dashBonus:0,glory:0};
}
const faris=()=>op('Fāris',116,1,1,2,32,'Halberd-Gun',24,'Halberd-Gun',
  ['Alchemical Ammunition','Mountaineer Kit','Standard Armour','Trench Shield'],['Mehteran'],
  'Elite · One dual-purpose Halberd-Gun. Resolve weapon and ammunition effects manually.');
const homunculus=()=>op('Takwin Homunculus',150,1,1,1,50,'Siege Jezzail',30,null,
  ['Trench Shield'],['Artificial Life','Re-creation'],
  'Troop · Upgrades · Human Hands, Hawk Eyes, Massive Size, Inhuman Strength, Additional Arm. Resolve special effects manually.');
const wisdom={name:'OP',units:[
  op('Jabirean Alchemist',143,1,2,2,32,'Automatic Pistol',12,'Trench Club',
    ['Combat Helmet','Medi-Kit','Musical Instrument','Reinforced Armour'],['Mastery of the Elements'],'Elite · Choose an element at first activation.'),
  op('Jabirean Alchemist',95,1,2,0,32,'Sniper Rifle',48,null,
    ['Combat Helmet'],['Mastery of the Elements'],'Elite · Resolve critical hit effects manually.'),
  faris(),faris(),
  op('Brazen Bull',230,2,0,2,60,'Flame Cannon',12,'Titan Zulfiqar',
    ['Standard Armour','Trench Shield'],['Artificial Life','Trample'],'Troop · Use manual resolution for Flame Cannon area attacks and special effects.'),
  homunculus(),homunculus()
]};
module.exports=[original('A','Tanz'),original('B','Say It With Me'),wisdom];
