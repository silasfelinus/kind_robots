import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addSceneInstance,
  defaultSceneTransform,
  duplicateSceneInstance,
  emptyAnimatorScene,
  MAX_SCENE_INSTANCES,
  readAnimatorScene,
  removeSceneInstance,
  resetSceneTransform,
  selectSceneInstance,
  setSceneTransform,
} from '../animatorScene.ts'

test('two actor instances and a prop retain separate transforms and selection', () => {
  const empty = emptyAnimatorScene()
  let scene = addSceneInstance(empty, 'serendipity', 'actor-a')
  scene = duplicateSceneInstance(scene, 'actor-a', 'actor-b')
  scene = addSceneInstance(scene, 'top-hat', 'prop')
  const move = { ...defaultSceneTransform(), position: [2, 3, 4] }
  scene = setSceneTransform(scene, 'actor-b', move)
  move.position[0] = 99
  assert.deepEqual(scene.instances[0].transform.position, [0, 0, 0])
  assert.deepEqual(scene.instances[1].transform.position, [2, 3, 4])
  assert.equal(scene.selectedId, 'prop')
  scene = selectSceneInstance(scene, 'actor-b')
  assert.equal(scene.selectedId, 'actor-b')
  assert.deepEqual(readAnimatorScene(JSON.stringify(scene)), scene)
  scene = resetSceneTransform(scene, 'actor-b')
  assert.deepEqual(scene.instances[1].transform, defaultSceneTransform())
  scene = removeSceneInstance(scene, 'actor-b')
  assert.equal(scene.selectedId, null)
  assert.equal(scene.instances.length, 2)
  assert.equal(empty.instances.length, 0)
})

test('duplicate IDs, unapproved references and invalid transforms are rejected', () => {
  let scene = addSceneInstance(emptyAnimatorScene(), 'male-base', 'actor')
  assert.equal(addSceneInstance(scene, 'female-base', 'actor'), scene)
  assert.equal(
    addSceneInstance(scene, 'https://example.test/a.glb', 'x'),
    scene,
  )
  assert.equal(selectSceneInstance(scene, 'unknown'), scene)
  assert.equal(
    setSceneTransform(scene, 'actor', {
      ...defaultSceneTransform(),
      scale: [0, 1, 1],
    }),
    scene,
  )
  assert.equal(
    setSceneTransform(scene, 'actor', {
      ...defaultSceneTransform(),
      position: [Infinity, 0, 0],
    }),
    scene,
  )
  assert.equal(
    setSceneTransform(scene, 'actor', {
      ...defaultSceneTransform(),
      position: Array(3),
    }),
    scene,
  )
  for (let i = 1; i < MAX_SCENE_INSTANCES; i++)
    scene = addSceneInstance(scene, 'top-hat', `prop-${i}`)
  assert.equal(scene.instances.length, MAX_SCENE_INSTANCES)
  assert.equal(addSceneInstance(scene, 'top-hat', 'overflow'), scene)
})

test('scene deserialization is exact, bounded and cannot inject raw paths', () => {
  const scene = addSceneInstance(emptyAnimatorScene(), 'sabrina', 'actor')
  const instance = scene.instances[0]
  const invalid = [
    { ...scene, version: 2 },
    { ...scene, selectedId: 'missing' },
    { ...scene, instances: [instance, instance] },
    { ...scene, instances: [{ ...instance, assetId: '__proto__' }] },
    { ...scene, instances: [{ ...instance, assetId: '/private/secret.glb' }] },
    { ...scene, instances: [{ ...instance, url: 'https://example.test' }] },
    {
      ...scene,
      instances: [
        {
          ...instance,
          transform: { ...instance.transform, rotation: [361, 0, 0] },
        },
      ],
    },
    { ...scene, instances: Array(17).fill(instance) },
  ]
  for (const value of invalid)
    assert.equal(readAnimatorScene(JSON.stringify(value)), null)
  assert.equal(readAnimatorScene(' '.repeat(64_001)), null)
  assert.equal(readAnimatorScene('{'), null)
})
