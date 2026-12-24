import assert from 'node:assert/strict'
import {similarity} from '../src/ml/engine.ts'
assert.equal(similarity('はい。','はい'),1)
assert(similarity('いいえ','はい')<.72)
