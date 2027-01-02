const test=require('node:test');
const assert=require('node:assert/strict');
const play=require('./acceptance.cjs');
const {vp}=require('../public/geometry.js');

for(const red of 'AB')test('The High Ground current pair, Red Brigade on '+red+', 1000D cap',()=>{
  const {commands,finished,scores}=play(red);
  const count=type=>commands.filter(c=>c.type===type).length;
  assert.equal(count('assignWear'),4);
  assert.equal(count('pairTeam'),1);
  assert.equal(count('chooseCannonMode'),5);
  assert.ok(count('chooseRecovery')>0);
  assert.ok(count('shoot')>0&&count('closeInjury')>0&&count('chooseClimb')>0);
  assert.ok(commands.every(c=>!c.override));
  assert.deepEqual(finished,{reason:'Turn 5',winner:red});
  assert.deepEqual(['A','B'].map(side=>vp({scores},side,true)),red==='A'?[24,12]:[16,22]);
});
