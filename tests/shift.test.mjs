import {Shift,rate,money} from '../src/game/shift.ts'
import assert from 'node:assert/strict'
for(let level=1;level<=5;level++){
 const s=new Shift()
 s.level=level
 const advance=n=>{for(let i=0;i<n*20;i++)s.update(.05)}
 advance(1);assert.equal(s.people.length,0)
 s.toggle();advance(30);assert.equal(s.queue.length,3)
 for(let i=0;i<4;i++){
  assert(s.customer)
  s.start();assert.equal(s.stage,'scan')
  s.scan(1);s.scan(1);assert.equal(s.stage,'scan');s.scan(0)
  assert.equal(s.stage,'reply')
  if(level===1)advance(21)
  s.answer((s.correct+1)%3);s.answer(s.correct)
  assert.equal(s.stage,'cash');s.approve();assert.equal(s.stage,'cash')
  for(const v of money)while(s.change+v<=s.paid-s.total)s.add(v)
  s.approve();assert.equal(s.stats.served,i+1)
  advance(4)
 }
 s.end();assert.equal(s.stamps.length,1);assert.equal(rate(s.stats.exact,s.stats.approvals),'50%')
 assert.equal(s.stats.replies,level===1?12:8)
 s.next();assert.equal(s.stats.sales,0);assert.equal(s.xp,100);assert(!s.open)
 s.minutes=1319;advance(2);assert.equal(s.stage,'summary')
 console.log('N'+level+' passed')
}
