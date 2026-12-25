import {Shift,rate,money} from '../src/game/shift.ts'
import assert from 'node:assert/strict'
const cushioned=new Shift()
cushioned.stage='scan';cushioned.replyCushion=5
cushioned.scan(0);cushioned.scan(1)
assert.equal(cushioned.seconds,25)
for(let level=1;level<=5;level++){
 const s=new Shift()
 s.level=level;s.resetQuest()
 const advance=n=>{for(let i=0;i<n*20;i++)s.update(.05)}
 advance(1);assert.equal(s.people.length,0)
 if(level===1||level===3){
  advance(30)
  assert.equal(s.queue.length,0)
  s.start();s.end()
  assert.equal(s.stage,'walk')
  assert.equal(s.nextDuty,level===1?'complaint':'left')
  continue
 }
 if(level===2){
  s.complete('order')
  Object.assign(s.player,{x:-3.36,z:-1.57})
  assert(s.useStation())
  s.respond(s.correct)
 }else s.toggle()
 advance(30);assert.equal(s.queue.length,3)
 if(level===4){
  s.start();assert.equal(s.stage,'walk')
  Object.assign(s.player,{x:-4.48,z:-3.55})
  assert(s.useStation())
  advance(2.5)
 }
 assert.equal(s.nextDuty,'register')
 for(let i=0;i<4;i++){
  assert(s.customer)
  s.start();assert.equal(s.stage,'scan')
  s.scan(1);s.scan(1);assert.equal(s.stage,'scan');s.scan(0)
  assert.equal(s.stage,'reply')
  if(level===2)advance(21)
  s.answer((s.correct+1)%3);s.answer(s.correct)
  assert.equal(s.stage,'cash');s.approve();assert.equal(s.stage,'cash')
  for(const v of money)while(s.change+v<=s.paid-s.total)s.add(v)
  s.approve();assert.equal(s.stats.served,i+1)
  advance(4)
 }
 s.end();assert.equal(s.stamps.length,1);assert.equal(rate(s.stats.exact,s.stats.approvals),'50%')
 assert.equal(s.stats.replies,level===2?12:8)
 s.next();assert.equal(s.stats.sales,0);assert.equal(s.xp,100);assert.equal(s.open,level===2)
 s.minutes=1019;advance(2);assert.equal(s.stage,'walk')
 assert(!s.canEnd)
 s.examiner=true;advance(2);assert.equal(s.stage,'summary')
 console.log('N'+level+' passed')
}
