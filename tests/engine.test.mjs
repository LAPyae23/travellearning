import assert from 'node:assert/strict'
import {adaptation,infer,getTrainedModel,MODEL_SKILLS} from '../src/ml/mlEngine.ts'
import {forecast} from '../src/ml/forecast.ts'
import {profile} from '../src/services/storageService.ts'

const model=getTrainedModel()
assert(model.meta.metrics)
assert(model.scaler&&model.kmeans&&model.hmm_bkt)
assert(model.mlp.W1&&model.mlp.b1&&model.mlp.W2&&model.mlp.b2)
assert.equal(MODEL_SKILLS.length,5)
const learner=profile('ml-test','ja')
const struggling=infer(learner)
assert.equal(struggling.cluster,'Struggling')
assert(struggling.y_hat>=0&&struggling.y_hat<=1)
assert.equal(adaptation(learner).hints,'my')
learner.mastery={Vocab:98,Speaking:98,Reading:98,Listening:98,Kanji:98}
assert.equal(infer(learner).cluster,'Fast-Track')
const outlook=forecast(learner)
assert(outlook.daysToJlptReady>=outlook.daysToNextRank)
assert.equal(outlook.whatIfDaily.length,31)
assert(outlook.whatIfDaily.at(-1).daily>=outlook.whatIfDaily[0].daily)
assert(outlook.whatIfAlternateDays.at(-1).alternateDays>=outlook.whatIfAlternateDays[0].alternateDays)
console.log('Offline trained inference and mastery forecast passed')
