import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addSceneInstance,
  defaultSceneTransform,
  duplicateSceneInstance,
  emptyAnimatorScene,
  MAX_SCENE_INSTANCES,
  MAX_SCENE_JSON,
  MAX_SCENE_KEYS,
  readAnimatorScene,
  removeSceneInstance,
  resetSceneTransform,
  selectSceneInstance,
  setSceneTimeline,
  setSceneTransform,
  updateSceneInstance,
  type AnimatorScene,
  type SceneAssetId,
  type SceneKey,
  type SceneVector,
} from '../utils/animatorScene'

const at = (...position: SceneVector) => ({
  ...defaultSceneTransform(),
  position,
})
const key = (frame: number, pose: SceneKey['pose'] = {}): SceneKey => ({
  frame,
  pose,
  transform: defaultSceneTransform(),
})
const read = (value: unknown) => readAnimatorScene(JSON.stringify(value))

test('two actors and a prop keep separate transforms, poses, keys and names', () => {
  const empty = emptyAnimatorScene()
  let scene = addSceneInstance(empty, 'serendipity', 'actor-a')
  scene = duplicateSceneInstance(scene, 'actor-a', 'actor-b')
  scene = addSceneInstance(scene, 'top-hat', 'prop')
  const move = at(2, 3, 4)
  scene = setSceneTransform(scene, 'actor-b', move)
  move.position[0] = 99
  scene = updateSceneInstance(scene, 'actor-b', {
    pose: { LeftArm: [0, 0, 45] },
    keys: [key(0), key(36, { LeftArm: [0, 0, 90] })],
  })
  assert.deepEqual(scene.instances[0]!.transform.position, [0, 0, 0])
  assert.deepEqual(scene.instances[0]!.pose, {})
  assert.deepEqual(scene.instances[0]!.keys, [])
  assert.deepEqual(scene.instances[1]!.transform.position, [2, 3, 4])
  assert.deepEqual(
    scene.instances.map((item) => item.name),
    ['Serendipity', 'Serendipity 2', 'Top hat'],
  )
  assert.equal(scene.selectedId, 'prop')
  scene = selectSceneInstance(scene, 'actor-b')
  assert.deepEqual(read(scene), scene)
  scene = resetSceneTransform(scene, 'actor-b')
  assert.deepEqual(scene.instances[1]!.transform, defaultSceneTransform())
  scene = removeSceneInstance(scene, 'actor-b')
  assert.equal(scene.selectedId, null)
  assert.equal(scene.instances.length, 2)
  assert.equal(empty.instances.length, 0)
})

test('a duplicate moves with its whole path and leaves the source alone', () => {
  let scene = addSceneInstance(emptyAnimatorScene(), 'sabrina', 'a')
  scene = updateSceneInstance(scene, 'a', { keys: [key(0), key(12)] })
  scene = duplicateSceneInstance(scene, 'a', 'b', [1, 0, -1])
  for (const item of scene.instances[1]!.keys)
    assert.deepEqual(item.transform.position, [1, 0, -1])
  for (const item of scene.instances[0]!.keys)
    assert.deepEqual(item.transform.position, [0, 0, 0])
})

test('duplicate IDs, unapproved references and invalid edits are rejected', () => {
  let scene = addSceneInstance(emptyAnimatorScene(), 'male-base', 'actor')
  assert.equal(addSceneInstance(scene, 'female-base', 'actor'), scene)
  assert.equal(
    addSceneInstance(scene, 'https://example.test/a.glb' as SceneAssetId, 'x'),
    scene,
  )
  assert.equal(selectSceneInstance(scene, 'unknown'), scene)
  for (const transform of [
    { ...defaultSceneTransform(), scale: [0, 1, 1] as SceneVector },
    at(Infinity, 0, 0),
    { ...defaultSceneTransform(), position: Array(3) as SceneVector },
  ])
    assert.equal(setSceneTransform(scene, 'actor', transform), scene)
  assert.equal(
    updateSceneInstance(scene, 'actor', { pose: { Head: [181, 0, 0] } }),
    scene,
  )
  assert.equal(updateSceneInstance(scene, 'actor', { name: '  ' }), scene)
  assert.equal(
    updateSceneInstance(scene, 'actor', { keys: [key(12), key(0)] }),
    scene,
  )
  for (let i = 1; i < MAX_SCENE_INSTANCES; i++)
    scene = addSceneInstance(scene, 'top-hat', `prop-${i}`)
  assert.equal(scene.instances.length, MAX_SCENE_INSTANCES)
  assert.equal(addSceneInstance(scene, 'top-hat', 'overflow'), scene)
  assert.equal(
    updateSceneInstance(scene, 'prop-1', { pose: { Head: [1, 0, 0] } }),
    scene,
  )
})

test('deserialization is exact, bounded and cannot inject raw paths', () => {
  const scene = updateSceneInstance(
    addSceneInstance(emptyAnimatorScene(), 'sabrina', 'actor'),
    'actor',
    { keys: [key(0), key(24, { Spine: [10, 0, 0] })] },
  )
  const instance = scene.instances[0]!
  const withInstance = (change: object) => ({
    ...scene,
    instances: [{ ...instance, ...change }],
  })
  const invalid = [
    { ...scene, version: 3 },
    { ...scene, selectedId: 'missing' },
    { ...scene, extra: true },
    { ...scene, timeline: { ...scene.timeline, frames: 72.5 } },
    { ...scene, timeline: { ...scene.timeline, frames: 24 } },
    { ...scene, timeline: { ...scene.timeline, mode: 'spin' } },
    { ...scene, instances: [instance, instance] },
    withInstance({ assetId: '__proto__' }),
    withInstance({ assetId: '/private/secret.glb' }),
    withInstance({ url: 'https://example.test' }),
    withInstance({ pose: { Tail: [0, 0, 0] } }),
    withInstance({ name: 'a\nb' }),
    withInstance({ keys: [{ ...key(0), src: '/private/secret.glb' }] }),
    withInstance({ keys: [key(4), key(4)] }),
    withInstance({
      transform: { ...instance.transform, rotation: [361, 0, 0] },
    }),
    { ...scene, instances: Array(MAX_SCENE_INSTANCES + 1).fill(instance) },
  ]
  for (const value of invalid) assert.equal(read(value), null)
  assert.equal(readAnimatorScene(' '.repeat(MAX_SCENE_JSON + 1)), null)
  assert.equal(readAnimatorScene('{'), null)
  assert.equal(readAnimatorScene('null'), null)
})

test('version 1 documents open with names, rest poses and a timeline', () => {
  const old = {
    version: 1,
    instances: [
      { id: 'a', assetId: 'sabrina', transform: at(1, 0, 0) },
      { id: 'b', assetId: 'sabrina', transform: at(2, 0, 0) },
    ],
    selectedId: 'b',
  }
  const scene = read(old)
  assert.ok(scene)
  assert.equal(scene.version, 2)
  assert.deepEqual(
    scene.instances.map(({ name, pose, keys }) => ({ name, pose, keys })),
    [
      { name: 'Sabrina', pose: {}, keys: [] },
      { name: 'Sabrina 2', pose: {}, keys: [] },
    ],
  )
  assert.deepEqual(scene.instances[1]!.transform.position, [2, 0, 0])
  assert.deepEqual(read(scene), scene)
  assert.equal(read({ ...old, timeline: scene.timeline }), null)
})

test('the largest allowed scene still saves and reopens', () => {
  const pose = Object.fromEntries(
    [
      ['Head', 'neck', 'Spine', 'Hips'],
      ['LeftArm', 'LeftForeArm', 'LeftHand'],
      ['RightArm', 'RightForeArm', 'RightHand'],
      ['LeftUpLeg', 'LeftLeg', 'LeftFoot'],
      ['RightUpLeg', 'RightLeg', 'RightFoot'],
    ]
      .flat()
      .map((joint) => [joint, [-179.9, -179.9, -179.9]]),
  )
  const transform = {
    position: [-12.345, -12.345, -12.345] as SceneVector,
    rotation: [-359.9, -359.9, -359.9] as SceneVector,
    scale: [1.234, 1.234, 1.234] as SceneVector,
  }
  let scene: AnimatorScene = setSceneTimeline(emptyAnimatorScene(), {
    frames: 240,
  })
  const each = MAX_SCENE_KEYS / MAX_SCENE_INSTANCES
  for (let i = 0; i < MAX_SCENE_INSTANCES; i++) {
    scene = addSceneInstance(scene, 'sabrina', crypto.randomUUID(), transform)
    scene = updateSceneInstance(scene, scene.selectedId!, {
      pose,
      keys: Array.from({ length: each }, (_, n) => ({
        frame: n * 7,
        transform,
        pose,
      })),
    })
  }
  assert.ok(JSON.stringify(scene).length < MAX_SCENE_JSON)
  assert.deepEqual(read(scene), scene)
  const first = scene.instances[0]!
  assert.equal(
    updateSceneInstance(scene, first.id, { keys: [...first.keys, key(239)] }),
    scene,
  )
})

test('changing the length keeps every key inside the loop, in order', () => {
  let scene = addSceneInstance(emptyAnimatorScene(), 'sabrina', 'a')
  scene = updateSceneInstance(scene, 'a', {
    keys: [key(0), key(36), key(70), key(71)],
  })
  scene = setSceneTimeline(scene, { frames: 24 })
  assert.deepEqual(
    scene.instances[0]!.keys.map((item) => item.frame),
    [0, 12, 23],
  )
  assert.deepEqual(read(scene), scene)
  assert.equal(setSceneTimeline(scene, { frames: 1 }), scene)
})
