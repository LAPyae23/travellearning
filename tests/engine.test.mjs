import assert from 'node:assert/strict'
import {place,predict,clusters,transition,mastery,recommend} from '../src/ml/engine.ts'
import {Shift} from '../src/game/shift.ts'
for(let i=0;i<=6;i++)assert.equal(place(Array.from({length:6},(_,j)=>+(j<i))),Math.min(5,7-i))
const a=Array.from({length:16},(_,i)=>({level:i%2?4:5,seconds:i%2?15:2,skill:i%2,ok:!(i%2),retry:0}))
assert.equal(transition(a,5).p,1)
assert.equal(clusters(a).find(p=>p.weak).name,'Vocabulary')
assert.equal(recommend(a).i,1)
assert(mastery(a.filter(r=>r.ok))>mastery(a.filter(r=>!r.ok)))
assert.equal(predict([],5),null)
assert(predict(a,6)>.7)
assert.notEqual(predict(a,6),predict(a,4))
let saved
global.localStorage={setItem:(_,v)=>saved=v,getItem:()=>saved}
const s=new Shift()
s.owned=[1,4];s.audioOnly=true;s.toggle()
for(let i=0;i<280;i++)s.update(.05)
s.start();s.scan(0);s.scan(1);s.update(2);s.answer(-1);s.update(1);s.answer(s.correct)
const copy=new Shift()
copy.load()
assert.deepEqual(copy.owned,s.owned)
assert.deepEqual(copy.logs.map(r=>[r.seconds,r.retry,r.skill,r.ok]),[[2,0,2,false],[1,1,2,true]])
console.log('Learning models and saved history passed')
