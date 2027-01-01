import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  capturePoseKey,
  poseDraftKey,
  readPoseKeys,
  samplePoseLoop,
  type PoseKey,
} from '../utils/animatorPosePractice.ts'

test('capture replaces a slot and samples continuously across the loop seam', () => {
  let keys: PoseKey[] = []
  keys = capturePoseKey(keys, 2, { RightForeArm: [40, 0, 0] })
  keys = capturePoseKey(keys, 6, {})
  keys = capturePoseKey(keys, 2, { RightForeArm: [60, 0, 0] })
  assert.deepEqual(
    keys.map(({ frame }) => frame),
    [2, 6],
  )
  assert.deepEqual(samplePoseLoop(keys, 2).RightForeArm, [60, 0, 0])
  assert.deepEqual(samplePoseLoop(keys, 4).RightForeArm, [30, 0, 0])
  assert.deepEqual(samplePoseLoop(keys, 0).RightForeArm, [30, 0, 0])
  assert.deepEqual(samplePoseLoop(keys, 8), samplePoseLoop(keys, 0))
})

test('saved pose data validates ranges and named joints; keys remain account-specific', () => {
  const valid = [{ frame: 0, pose: { Head: [0, 35, -90] } }]
  assert.deepEqual(readPoseKeys(JSON.stringify(valid)), valid)
  for (const malformed of [
    '"not a pose"',
    '[{"frame":8,"pose":{}}]',
    '[{"frame":0,"pose":{}},{"frame":0,"pose":{}}]',
    '[{"frame":1,"pose":{"Head":[0,100,0]}}]',
    '[{"frame":1,"pose":{"Head":[0,30]}}]',
    '[{"frame":2,"pose":{"Unknown":[0,0,0]}}]',
    '[{"frame":2,"pose":{"__proto__":[0,0,0]}}]',
  ])
    assert.equal(readPoseKeys(malformed), null)
  assert.notEqual(poseDraftKey(7), poseDraftKey(8))
})
