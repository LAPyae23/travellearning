import {build} from '../src/game/world.ts'
import {Raycaster,Vector3} from 'three'
import assert from 'node:assert/strict'
global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
// Per-world resources are released once, while shared shapes survive teardown.
const first=build(), second=build()
const otherGeometries=new Set(), shared=new Set()
second.group.traverse(o=>{if(o.geometry)otherGeometries.add(o.geometry)})
const owned=new Set()
first.group.traverse(o=>{
 if(o.isInstancedMesh)owned.add(o)
 if(o.geometry)(otherGeometries.has(o.geometry)?shared:owned).add(o.geometry)
 if(o.material)owned.add(o.material)
 if(o.material?.map)owned.add(o.material.map)
})
let released=0
for(const asset of shared)asset.addEventListener('dispose',()=>assert.fail('shared geometry disposed'))
for(const asset of owned)asset.addEventListener('dispose',()=>released++)
first.dispose()
assert(owned.size>0&&shared.size>0)
assert.equal(released,owned.size)
second.dispose()
const {group,walls,display}=build()
group.updateMatrixWorld()
function test(from,to,expected){
 let a=new Vector3(...from),d=new Vector3(...to).sub(a).normalize()
 const hit=new Raycaster(a,d,0,2.65).intersectObject(group)[0]
 const t=hit?.object.userData.hit??hit?.object.userData.targets?.[hit.instanceId]
 console.log(expected,t?.name,t?.use(),t?.use())
 t?.parts.forEach(f=>{f(true);f(false)})
 assert.equal(t?.name.split(' ')[0],expected)
}
test([0,1.62,-3],[0,1.93,-4.8],'Door')
test([-2.52,1.62,-1.45],[-2.52,1.55,-2.56],'Register')
test([-4.79,1.62,-1.61],[-4.79,1.65,-3.67],'Aoi')
test([3.53,1.62,2.7],[3.53,1.4,4],'Office')
test([0,1.62,.65],[1.8,1.46,.65],'Onigiri')
test([0,1.62,.65],[-1.8,1.46,.65],'Bento')
test([0,1.62,0],[0,1.93,-4.8],undefined)
import {blocked} from '../src/game/world.ts'
for (const [x,z] of [[6,0],[0,-5],[0,5],[-6,0],[-3,-2.5],[3.5,4.2],[1.95,0],[-1.95,0]])assert(blocked(x,z,walls))
for(let z=-4.5;z<4.5;z+=.1)assert(!blocked(0,z,walls))
test([0,1.62,.65],[-1.8,1.06,.65],'Matcha')
test([0,1.62,.65],[-1.8,.66,.65],'Ramen')
for(let i=0;i<3;i++){
 const z=build(i);z.group.updateMatrixWorld()
 const hit=new Raycaster(new Vector3(0,1.4,.51),new Vector3(0,-.3,-1).normalize(),0,2.65).intersectObject(z.group,true)[0]
 assert.equal((hit.object.userData.hit??hit.object.userData.targets[hit.instanceId]).name,'Practice '+i)
}
const shelves=build(-1,['a','b','c','d','e'])
shelves.group.updateMatrixWorld()
for(let k=0;k<3;k++)for(let i=0;i<5;i++){
 const eye=new Vector3(4.52,1.62,3.12)
 const hit=new Raycaster(eye,new Vector3(5.07,1.74-i*.36,3.3+(k-1)*.76).sub(eye).normalize(),0,2.65).intersectObject(shelves.group,true)[0]
 assert.equal((hit.object.userData.hit??hit.object.userData.targets[hit.instanceId]).name,'Practice '+(i+3+k*5))
}
console.log('Three travel counters and five shelves passed')

import {workplaceSpawn} from '../src/game/world.ts'
import {jobs} from '../src/game/career.ts'
assert.deepEqual(jobs.slice(1).reverse(),['新人バイト','バイト','シフトリーダー','副店長','店長'])
const spawn=workplaceSpawn()
assert.deepEqual(spawn,{x:.36,y:1.62,z:4.08,yaw:.065})
assert(!blocked(spawn.x,spawn.z,walls))
assert(!blocked(spawn.x,spawn.z-.3,walls))
const normal=group.getObjectByName('POS screen').getWorldDirection(new Vector3())
assert(normal.z<-.8&&normal.y>0)
test([-2.52,1.62,-3.6],[-2.47,1.57,-2.65],'Register')
const texture=group.getObjectByName('POS screen').material.map
display(730,1000,0,true)
const version=texture.version
display(730,1000,0,true)
assert.equal(texture.version,version)
display(730,1000,270,true)
assert(texture.version>version)

const study=await import('../src/services/storageService.ts')
const memory=new Map()
Object.defineProperty(global,'localStorage',{configurable:true,value:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}})
const a=study.restore('new_student','ja')
assert.equal(a.day,0)
study.record(a,'Listening',true,410)
assert.equal(study.restore(a.id,'en').logs[0].user_id,a.id)
assert.equal(a.logs[0].rank,a.level)
assert(a.logs[0].mlp_yhat>=0&&a.logs[0].mlp_yhat<=1)
assert(['Struggling','Steady','Fast-Track'].includes(a.logs[0].cluster))
const other=study.restore('demo_n2','fr')
assert.equal(other.logs.length,0)
assert.equal(other.day,1)
assert(other.mastery.Vocab>0&&other.mastery.Vocab<100)
study.record(other,'Vocab',true,300)
assert.equal(other.interview,false)
assert.equal(Array(6).fill(true).reduce(study.adapt,3),1)
assert.equal(Array(6).fill(false).reduce(study.adapt,3),5)
assert(study.passes(4,5))
assert(!study.passes(3,5))
for(const lang of Object.keys(study.languages)){
 const {default:pack}=await import('../public/languages/'+lang+'.json',{with:{type:'json'}})
 assert.equal(pack.meta.lang,lang)
 for(const field of ["open","closed","checkout","drinks","coffee","lunch","office"])assert(pack.signage[field])
 for(const rank of study.ranks){
  assert(pack.placementTest['N'+rank].length>=2)
  assert(pack.skipTests['N'+rank].length>=2)
  if(lang==='ja')assert.equal(pack.kanjiLab.filter(item=>item.level===rank).length,20)
 }
}
const {authenticate}=await import('../src/services/authService.ts')
const student=await authenticate('student@example.org','offline-test',true)
assert.equal((await authenticate('Student@example.org','offline-test',false)).id,student.id)
await assert.rejects(authenticate('student@example.org','incorrect',false))

import {Shift,deck,duty,shiftMinutes,swap,Theft} from '../src/game/shift.ts'
assert.deepEqual([0,105,210,220].map(t=>shiftMinutes(t)),[540,780,1020,1020])
for(const rank of [5,4,3,2,1]){
 const order=deck(rank)
 assert.equal(order.length,10)
 const prompts=order.map(i=>duty(rank,i,'抹茶',700,1000).question)
 assert.equal(new Set(prompts).size,10)
 assert(!prompts.some(q=>/[{}]/.test(q)))
 for(let i=0;i<10;i++)assert(duty(rank,i,'抹茶',700,1000).my.trim())
}
assert.equal(swap('{time} {item} {reason}',{time:'14時',item:'茶',reason:'破損'}),'14時 茶 破損')
const thief=new Theft()
thief.tick(2.1)
assert.equal(thief.phase,'run')
assert(!thief.catch(thief.x,thief.z))
thief.stop()
thief.tick(1)
assert(thief.z>0)
assert(!thief.catch(5,4))
assert(thief.catch(thief.x,thief.z))
assert(!thief.catch(thief.x,thief.z))
thief.tick(3)
assert.equal(thief.phase,'gone')
const escape=new Theft()
escape.tick(3)
escape.tick(3)
assert.equal(escape.phase,'gone')

const day=new Shift()
day.storageKey='test:shift'
day.examiner=true
day.open=true
day.theft=new Theft()
day.theft.stop()
day.player.x=day.theft.x
day.player.z=day.theft.z
const before=day.balance
day.bonk()
day.bonk()
assert.equal(day.balance,before+500)
assert.deepEqual(day.vocab,['万引き'])
for(let i=0;i<211;i++)day.update(1)
assert.equal(day.stage,'summary')
assert.equal(day.minutes,1020)
assert(day.arrivals>=8&&day.arrivals<=10)

const daily=study.profile('examiner','ja')
assert.equal(study.dailyModal(daily.phase,'TV'),'review')
for(const phase of ['COMMUTE_TO_WORK','KONBINI_SHIFT','COMMUTE_HOME','EVENING_APARTMENT']){
 study.advanceDay(daily)
 assert.equal(daily.phase,phase)
}
assert.equal(study.dailyModal(daily.phase,'TV'),null)
assert.equal(study.dailyModal(daily.phase,''),null)
study.advanceDay(daily)
const slept=study.restore(daily.id,'ja')
assert.equal(study.dailyModal(slept.phase,''),'sleep')
assert.deepEqual([slept.day,slept.streak],[2,1])
study.advanceDay(slept)
assert.deepEqual([slept.phase,slept.day,slept.streak],['MORNING_APARTMENT',2,1])

const learner = study.profile('desk-test','ja')
learner.words.明 = .699
assert(study.showRuby(learner,'明'))
assert(!study.showRuby(learner,'明',false))
assert(!study.showRuby(study.profile('demo_n1','ja'),'明'))
learner.words.明 = .70
assert(!study.showRuby(learner,'明'))
study.gradeWord(learner,'明','bright','peek')
const peeked = study.restore(learner.id,'ja')
assert.equal(peeked.peekTimes.length,1)
assert.equal(peeked.logs.length,0)
assert.equal(peeked.cards[study.reviewKey('ja','明')],undefined)
assert.equal(peeked.words[study.reviewKey('ja','明')],.70)
for (const n of [1,2,3,4,5]) {
 const player = study.profile('examiner','ja')
 player.level=n
 player.mastery.Kanji=0
 assert.equal(study.showRuby(player,'月'), n>=4)
}
study.activateProfile(other,false)
assert.equal(await study.canExportAll(other),false)
assert.match(await study.exportTelemetryCsv(other),/demo_n2/)
await assert.rejects(study.exportTelemetryCsv(a))
await assert.rejects(study.exportAllTelemetryCsv(other))
study.resetDemoProgress(other.id,other.lang)
assert(!study.isActiveProfile(other))
await assert.rejects(study.exportTelemetryCsv(other))
const switching = new Shift()
switching.applyLevel(3)
assert.deepEqual([switching.level,switching.workplace,switching.ruby],[3,3,false])
switching.workplaceDialogues=[{level:5}]
let resolveOld
const oldRequest=switching.reloadDialogues(()=>new Promise(resolve=>{resolveOld=resolve}))
assert.deepEqual(switching.workplaceDialogues,[])
switching.applyLevel(4)
assert(switching.ruby)
await switching.reloadDialogues(async()=>[{level:4}])
resolveOld([{level:3}])
await oldRequest
assert.deepEqual(switching.workplaceDialogues,[{level:4}])
const legacy=study.profile('legacy-review','ja')
legacy.words={明:.4};legacy.cards={明:'Again'};legacy.glosses={明:'bright'};legacy.reviewed={明:1}
memory.set(study.key(legacy.id),JSON.stringify(legacy))
const migrated=study.restore(legacy.id,'ja')
assert.equal(migrated.words['ja:明'],.4)
assert.equal(migrated.cards['ja:明'],'Again')
assert.equal(migrated.glosses['ja:明'],'bright')
assert.equal(migrated.reviewed['ja:明'],1)
assert.equal(study.masteryOf(migrated,'明'),.4)
const ml=await import('../src/ml/mlEngine.ts')
const forecast=await import('../src/ml/forecast.ts')
assert(ml.getTrainedModel().meta.metrics)
assert(ml.getTrainedModel().mlp.W1&&ml.getTrainedModel().mlp.W2)
assert.equal(ml.MODEL_SKILLS.length,5)
const struggling=study.profile('ml-check','ja')
assert.equal(ml.infer(struggling).cluster,'Struggling')
assert(ml.infer(struggling).y_hat>=0&&ml.infer(struggling).y_hat<=1)
assert.equal(ml.adaptation(struggling).hints,'my')
struggling.mastery={Vocab:98,Speaking:98,Reading:98,Listening:98,Kanji:98}
assert.equal(ml.infer(struggling).cluster,'Fast-Track')
const projection=forecast.forecast(struggling)
assert(projection.daysToJlptReady>=projection.daysToNextRank)
assert.equal(projection.whatIfDaily.length,31)
assert(projection.whatIfDaily.at(-1).daily>=projection.whatIfDaily[0].daily)
const csv=study.csv([{user_id:'u,1',lang:'ja',rank:5,skill:'Kanji',correct:true,response_time_ms:400,retries:0,hmm_mastery_after:.62,mlp_yhat:.7,cluster:'Steady',timestamp:'2026-01-01T00:00:00Z'}])
assert.equal(csv.split('\r\n')[0],'user_id,lang,rank,skill,correct,response_time_ms,retries,hmm_mastery_after,mlp_yhat,cluster,timestamp')
assert(csv.includes('"u,1"'))
for (const lang of Object.keys(study.languages))
  assert.equal(study.labMode(lang),lang==='ja'?'kanji':'flashcards')

import {morningReady,eveningReady,stations,shopper} from '../src/game/shift.ts'
import {readFileSync} from 'node:fs'
assert.deepEqual([0,1,2,3,4].map(morningReady),[false,false,false,true,true])
for(let bits=0;bits<4;bits++)
 assert.equal(eveningReady(!!(bits&1),!!(bits&2)),bits===3)

function locked(s){
 s.end()
 assert.equal(s.stage,'walk')
 assert(s.note.includes(stations[s.nextDuty][0]))
}
function visit(s){
 const [,x,,z]=stations[s.nextDuty]
 Object.assign(s.player,{x,z})
 assert(s.useStation())
 if(s.dialogue){
  const step=s.progress
  s.respond(-1)
  assert.equal(s.progress,step)
  s.respond(s.correct)
 }
}
function checkout(s){
 s.start()
 s.scan(0);s.scan(1)
 s.answer(s.correct)
 for(const denomination of [1000,500,100,50,10,1])
  while(s.change+denomination<=s.paid-s.total)s.add(denomination)
 s.approve()
 assert.equal(s.stage,'walk')
}
for(const rank of [5,4,3,2,1]){
 const s=new Shift()
 s.level=rank;s.resetQuest()
 s.storageKey='rank-'+rank
 s.minutes=1019;s.update(1);locked(s)
 s.minutes=540
 s.complete(s.tasks.at(-1))
 assert.equal(s.progress,0)
 if(rank>=4)s.toggle()
 if(rank===4){
  locked(s)
  s.people=[{...shopper(0),route:[],ready:true,holding:true,x:-3.36,z:-1.57}]
  visit(s)
  s.update(2.4);locked(s)
  assert.equal(s.nextDuty,'heat')
  s.update(.1)
  assert.equal(s.nextDuty,'register')
 }
 if(rank===3){
  for(const id of ['left','right','parcel']){
   assert.equal(s.nextDuty,id);locked(s);visit(s)
  }
  locked(s)
  assert(s.theft)
  s.update(6)
  assert(s.theft)
  s.theft.stop()
  Object.assign(s.player,{x:s.theft.x,z:s.theft.z})
  s.bonk()
 }
 if(rank===1||rank===2){
  if(rank===1){assert.equal(s.nextDuty,'complaint');visit(s)}
  locked(s)
  assert.equal(s.nextDuty,rank===1?'hq':'order')
  s.complete(s.nextDuty)
  locked(s)
  assert.equal(s.nextDuty,rank===1?'hire':'exchange')
  visit(s)
 }
 for(let i=0;i<({5:3,4:2,2:1}[rank]??0);i++){
  locked(s)
  s.people=[{...shopper(i),ready:true}]
  checkout(s)
  if(rank===4)assert.equal(s.task.en,i?'Change':'Directions')
 }
 assert(s.canEnd)
 s.end()
 assert.equal(s.stage,'summary')
}
const terminal=readFileSync(new URL('../src/components/Terminal.tsx',import.meta.url),'utf8')
const dailyHud=readFileSync(new URL('../src/components/DailyHud.tsx',import.meta.url),'utf8')
const furigana=readFileSync(new URL('../src/components/FuriganaText.tsx',import.meta.url),'utf8')
assert.doesNotMatch(terminal,/Airport|Train Station|Ramen Shop|Travel →|\.\.\.licenses|leave\(i\)/)
assert.match(terminal,/packs\.slice\(3\)/)
assert.match(terminal,/skip-test/)
assert.match(terminal,/Export All Pilot Students CSV/)
assert.doesNotMatch(terminal,/Decision tree fitted to simulated answer profiles/)
assert.match(dailyHud,/reviewed\?\.\[reviewKey\(p\.lang/)
assert.match(dailyHud,/p\.cards\[reviewKey\(p\.lang/)
assert.match(furigana,/p\.words\?\.\[reviewKey\(p\.lang/)

