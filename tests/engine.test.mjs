import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const trainedData=JSON.parse(readFileSync(new URL('../public/data/trained_models.json',import.meta.url),'utf8'))
globalThis.fetch=async path=>{
 assert.equal(String(path),'/data/trained_models.json')
 return {ok:true,json:async()=>trainedData}
}
const {adaptation,infer,bktMastery,getTrainedModel,loadTrainedModel,MODEL_SKILLS}=await import('../src/ml/mlEngine.ts')
const {forecast}=await import('../src/ml/forecast.ts')
const localValues=new Map()
globalThis.localStorage={getItem:key=>localValues.get(key)??null,setItem:(key,value)=>localValues.set(key,String(value)),removeItem:key=>localValues.delete(key)}
const {profile,restore,record,recordPeek,resetDemoProgress,key}=await import('../src/services/storageService.ts')
const {loadLearningItems,loadWorkplaceDialogues,normalizeDialogue}=await import('../src/services/contentService.ts')
await loadTrainedModel()

const liveRow={level:'N4',station:'checkout',npc_text:'袋は？',choices:['いいえ','はい','後で'],correct_index:1,hint_mm:'အိတ်'}
const live=normalizeDialogue(liveRow,5)
assert.equal(live.level,4)
assert.equal(live.kind,'checkout')
assert.equal(live.question,liveRow.npc_text)
assert.equal(live.my,liveRow.hint_mm)
assert.equal(normalizeDialogue({...liveRow,station:'office'},5).kind,'office')
assert.equal(normalizeDialogue({...liveRow,correct_index:3},5),null)
const {duty}=await import('../src/game/shift.ts')
assert.deepEqual(duty(4,0,'',0,0,[live]).answers,['はい','いいえ','後で'])

const jaPack=JSON.parse(readFileSync(new URL('../public/languages/ja.json',import.meta.url),'utf8'))
assert.equal(jaPack.kanjiLab.length,100)
for(const level of [5,4,3,2,1]){
 const cards=jaPack.kanjiLab.filter(item=>item.level===level)
 assert.equal(cards.length,20)
 assert(cards.every(item=>item.text&&item.reading&&item.meaning&&item.meaning_mm))
 const localItems=await loadLearningItems('ja',level,jaPack.kanjiLab)
 assert.equal(localItems.length,20)
 const dialogues=await loadWorkplaceDialogues('ja',level)
 assert.equal(dialogues.filter(row=>row.kind==='checkout').length,10)
 assert.equal(dialogues.filter(row=>row.kind==='interview').length,4)
}

const model=getTrainedModel()
assert.equal(model.meta.metrics.mlp_accuracy,trainedData.meta.metrics.mlp_accuracy)
assert(model.scaler&&model.kmeans&&model.hmm_bkt)
assert(model.mlp.W1&&model.mlp.b1&&model.mlp.W2&&model.mlp.b2)
assert.equal(model.scaler.features.length,5)
assert.equal(model.kmeans.labels.join(','),'Struggling,Steady,Fast-Track')
assert.equal(model.mlp.W1.length,16)
assert.equal(model.mlp.W1[0].length,5)
assert.equal(model.mlp.W2.length,1)
assert.equal(model.mlp.W2[0].length,16)
assert.equal(model.hmm_bkt.p_init[0],trainedData.hmm_bkt.skills.Vocab.p_init)
assert.equal(MODEL_SKILLS.length,5)
const learner=profile('ml-test','ja')
for(const level of [5,4,3,2,1]){
 const demo=profile(`demo_n${level}`,'ja')
 assert.equal(demo.level,level)
 assert.equal(demo.day,1)
 assert.equal(demo.logs.length,0)
 assert.equal(Object.keys(demo.words).length,0)
 assert.equal(Object.keys(demo.reviewed).length,0)
 assert.deepEqual(Object.values(demo.mastery),trainedData.hmm_bkt.skills.Vocab?MODEL_SKILLS.map(skill=>trainedData.hmm_bkt.skills[skill].p_init*100):Object.values(demo.mastery))
}
const legacy=profile('demo_n3','ja')
legacy.day=5
legacy.logs.push({skill:'Vocab',correct:true,retries:0,response_time_ms:250,timestamp:'2026-01-01T00:00:00.000Z'})
localStorage.setItem(key(legacy.id),JSON.stringify({...legacy,demoProgressVersion:undefined}))
localStorage.setItem(key(legacy.id)+':shift',JSON.stringify({xp:200,coins:40,progress:8}))
const migrated=restore(legacy.id,'ja')
assert.equal(migrated.day,1)
assert.equal(migrated.logs.length,0)
assert.equal(localStorage.getItem(key(legacy.id)+':shift'),null)
localStorage.setItem(key('demo_n4')+':shift','old progress')
const reset=resetDemoProgress('demo_n4','ja')
assert.equal(reset.level,4)
assert.equal(reset.day,1)
assert.equal(reset.logs.length,0)
assert.equal(localStorage.getItem(key('demo_n4')+':shift'),null)
const struggling=infer(learner)
assert(['Struggling','Steady','Fast-Track'].includes(struggling.cluster))
assert(struggling.y_hat>=0&&struggling.y_hat<=1)
const learned=adaptation(learner)
assert.equal(learned.hints,learned.cluster==='Struggling'||learned.y_hat<.5?'my':learned.cluster==='Fast-Track'&&learned.y_hat>.75?'off':'en')
assert.equal(learned.playbackRate,learned.cluster==='Struggling'?.8:learned.cluster==='Fast-Track'?1.15:1)
assert.equal(learned.replyCushionSeconds,learned.cluster==='Struggling'?5:0)
assert.equal(learned.shoplifterBoost,learned.y_hat>.8)
const correct={...learner,logs:[{skill:'Vocab',correct:true,retries:0,response_time_ms:400,timestamp:'2026-01-01T00:00:00.000Z'}]}
assert(infer(correct).mastery.Vocab>struggling.mastery.Vocab)
learner.mastery={Vocab:98,Speaking:98,Reading:98,Listening:98,Kanji:98}
assert(['Struggling','Steady','Fast-Track'].includes(infer(learner).cluster))
const outlook=forecast(learner)
assert(outlook.daysToJlptReady>=outlook.daysToNextRank)
assert.equal(outlook.whatIfDaily.length,31)
assert(outlook.whatIfDaily.at(-1).daily>=outlook.whatIfDaily[0].daily)
assert(outlook.whatIfAlternateDays.at(-1).alternateDays>=outlook.whatIfAlternateDays[0].alternateDays)
console.log('Offline trained inference and mastery forecast passed')


// Exercise the actual five-feature model rather than only the fallback scaler.
const reader=profile('reader','ja')
record(reader,'Reading',true,700,0,'ja',3)
assert.equal(reader.logs[0].hint_count,3)
assert.equal(reader.logs[0].retries,0)
for(const skill of MODEL_SKILLS)
 assert.equal(infer(reader).mastery[skill],bktMastery(reader,skill))
const baseline=structuredClone(reader)
recordPeek(reader)
assert.deepEqual(infer(reader).mastery,infer(baseline).mastery)
const legacyLookup={...baseline,logs:[...baseline.logs,{skill:'Kanji',hint:'peek',correct:false,retries:0,response_time_ms:0}]}
assert.deepEqual(infer(legacyLookup),infer(reader))
const withoutHintFeature={...model,scaler:{...model.scaler,features:model.scaler.features.map(f=>f==='hints'?'Kanji':f)}}
assert.deepEqual(infer(reader,withoutHintFeature),infer(baseline,withoutHintFeature))

// Sync failures are scoped to the operation, and error messages never reach logs.
const sync = await import('../src/services/syncStatus.ts')
const warnings = []
const originalWarn = console.warn
try {
  console.warn = (...args) => warnings.push(args.join(' '))
  sync.beginSync('cloud-guest')
  sync.syncFailed('profile select', { code: '42501', message: 'private@example.com' })
  sync.syncOk('learning_items select')
  assert.equal(sync.syncStatus(), 'sync-error')
  assert.match(warnings[0], /42501/)
  assert(!warnings[0].includes('private@example.com'))
  sync.syncOk('profile select')
  assert.equal(sync.syncStatus(), 'cloud-guest')
  sync.beginSync('cloud-account')
  assert.equal(sync.syncStatus(), 'cloud-account')
  sync.beginSync('local-fallback')
  assert.equal(sync.syncStatus(), 'local-fallback')
} finally { console.warn = originalWarn }
