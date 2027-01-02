import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Group, Quaternion, Vector3 } from 'three'
import {
  addSceneInstance,
  duplicateSceneInstance,
  emptyAnimatorScene,
  readAnimatorScene,
  removeSceneInstance,
  SCENE_ASSETS,
  setSceneContact,
  setSceneTimeline,
  updateSceneInstance,
  type AnimatorScene,
  type SceneAssetId,
  type SceneVector,
} from '../utils/animatorScene'
import {
  contactWeight,
  type SceneContact,
} from '../utils/animatorSceneContacts'
import {
  contactFrame,
  contactGoal,
  limbPlace,
  limbTips,
  poseScene,
  touchPoint,
  type SceneBody,
} from '../utils/animatorSceneGrip'
import { setSceneKey } from '../utils/animatorSceneMotion'
import { poseJoints } from '../utils/animatorSceneRig'
import { groundModel } from '../utils/animatorSceneStage'
import { loadRig } from './helpers/loadRig'

const LAST = 71
const hold = (change: Partial<SceneContact>): SceneContact => ({
  limb: 'RightHand',
  to: null,
  position: [0, 0, 0],
  rotation: null,
  start: 0,
  end: LAST,
  ...change,
})

async function body(asset: keyof typeof SCENE_ASSETS): Promise<SceneBody> {
  const model = await loadRig(SCENE_ASSETS[asset].src)
  const holder = new Group()
  holder.add(model)
  groundModel(model)
  const joints = poseJoints(model)
  return { holder, joints, tips: limbTips(model, joints) }
}

function build(...cast: [string, SceneAssetId, SceneVector][]): AnimatorScene {
  return cast.reduce(
    (scene, [id, asset, position]) =>
      addSceneInstance(scene, asset, id, {
        position,
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      }),
    emptyAnimatorScene(),
  )
}

const gapOf = (
  scene: AnimatorScene,
  bodies: Map<string, SceneBody>,
  id: string,
  limb: SceneContact['limb'],
) => {
  const contact = scene.instances
    .find((item) => item.id === id)!
    .contacts.find((item) => item.limb === limb)!
  return limbPlace(bodies.get(id)!, limb).point.distanceTo(
    contactGoal(contact, contactFrame(contact.to, bodies)!),
  )
}

test('four figures and a prop stay in touch through a whole moving loop', async () => {
  const bodies = new Map([
    ['base', await body('male-base')],
    ['left', await body('serendipity')],
    ['right', await body('female-base')],
    ['top', await body('sabrina')],
    ['hat', await body('top-hat')],
  ])
  let scene = build(
    ['base', 'male-base', [0, 0, 0]],
    ['left', 'serendipity', [-0.75, 0, 0]],
    ['right', 'female-base', [0.75, 0, 0]],
    ['top', 'sabrina', [0, 0, 1]],
    ['hat', 'top-hat', [2, 0, 0]],
  )
  const holds: [string, SceneContact][] = [
    [
      'top',
      hold({
        limb: 'Root',
        to: { id: 'base', joint: 'Spine' },
        position: [0, 0.3, 0],
        rotation: [0, 0, 0],
      }),
    ],
    ['hat', hold({ ...rideOn('top', 'Head'), position: [0, 0.3, 0] })],
    [
      'left',
      hold({
        limb: 'LeftHand',
        to: { id: 'base', joint: 'RightArm' },
        position: [-0.05, 0, 0.06],
      }),
    ],
    [
      'right',
      hold({
        limb: 'RightHand',
        to: { id: 'base', joint: 'LeftArm' },
        position: [0.05, 0, 0.06],
        rotation: [0, 0, 0],
      }),
    ],
    [
      'left',
      hold({ limb: 'LeftFoot', position: [-0.65, 0, 0], rotation: [0, 0, 0] }),
    ],
  ]
  for (const [id, contact] of holds) {
    const next = setSceneContact(scene, id, contact)
    assert.notEqual(next, scene)
    scene = next
  }
  scene = setSceneKey(scene, 'base', 0)
  scene = setSceneKey(scene, 'base', 36, {
    pose: { Spine: [8, 10, 0], Hips: [4, 0, 3] },
  })
  const resting = bodies.get('right')!.joints.get('LeftHand')!.bone
  poseScene(scene, bodies, 0)
  const before = resting.getWorldPosition(new Vector3())
  let travelled = 0
  const top = limbPlace(bodies.get('top')!, 'Root').point
  for (let frame = 0; frame <= LAST; frame += 3) {
    const gaps = poseScene(scene, bodies, frame)
    assert.equal(gaps.size, 3)
    for (const [id, { limb }] of holds)
      assert.ok(
        gapOf(scene, bodies, id, limb) < 1e-3,
        `${id} ${limb} slips at ${frame}`,
      )
    travelled = Math.max(
      travelled,
      limbPlace(bodies.get('top')!, 'Root').point.distanceTo(top),
    )
    assert.ok(resting.getWorldPosition(new Vector3()).distanceTo(before) < 1e-6)
  }
  assert.ok(travelled > 0.05)
})

function rideOn(id: string, joint: 'Head' | null): SceneContact {
  return hold({ limb: 'Root', to: { id, joint }, rotation: [0, 0, 0] })
}

test('a hold eases in and out, and a letting go returns to the plain pose', async () => {
  const bodies = new Map([['a', await body('female-base')]])
  const plain = build(['a', 'female-base', [0, 0, 0]])
  poseScene(plain, bodies, 0)
  const rest = limbPlace(bodies.get('a')!, 'RightHand')
  const scene = setSceneContact(
    plain,
    'a',
    hold({
      position: [-0.3, 1.2, 0.3],
      rotation: [0, 0, 0],
      start: 24,
      end: 40,
    }),
  )
  let last = rest.point
  for (let frame = 0; frame <= LAST; frame += 0.5) {
    poseScene(scene, bodies, frame)
    const { point, rotation } = limbPlace(bodies.get('a')!, 'RightHand')
    assert.ok(point.distanceTo(last) < 0.09, `jumps at ${frame}`)
    last = point
    if (frame <= 18 || frame >= 46) {
      assert.ok(point.distanceTo(rest.point) < 1e-5)
      assert.ok(rotation.angleTo(rest.rotation) < 1e-3)
    }
    if (frame >= 24 && frame <= 40)
      assert.ok(rotation.angleTo(new Quaternion()) < 1e-3)
  }
  const { timeline } = scene
  const wrapped = hold({ start: 66, end: LAST })
  assert.ok(contactWeight(wrapped, timeline, 2) > 0)
  assert.equal(contactWeight(wrapped, { ...timeline, mode: 'once' }, 2), 0)
  assert.equal(contactWeight(hold({}), timeline, 71.5), 1)
})

test('bringing together lands on the surface, and a far reach is reported', async () => {
  const bodies = new Map([
    ['a', await body('male-base')],
    ['seat', await body('theater-seat')],
  ])
  const scene = build(
    ['a', 'male-base', [0, 0, 0]],
    ['seat', 'theater-seat', [3, 0, 0]],
  )
  poseScene(scene, bodies, 0)
  const from = limbPlace(bodies.get('a')!, 'LeftHand').point
  const spot = touchPoint('LeftHand', from, bodies.get('seat')!, null)
  assert.ok(spot.x < 3 && spot.x > 2.4)
  const crown = touchPoint('Root', from, bodies.get('a')!, 'Head')
  assert.ok(crown.y > 1.6 && crown.y < 2)
  const far = setSceneContact(
    scene,
    'a',
    hold({ limb: 'LeftHand', position: spot.toArray() }),
  )
  assert.ok(poseScene(far, bodies, 0).get('a LeftHand')! > 1)
})

test('holds that chase each other, or reach for nothing, are refused', () => {
  const pair = build(
    ['a', 'male-base', [0, 0, 0]],
    ['b', 'female-base', [1, 0, 0]],
    ['hat', 'top-hat', [2, 0, 0]],
  )
  const refused = (scene: AnimatorScene, id: string, contact: SceneContact) =>
    assert.equal(setSceneContact(scene, id, contact), scene)
  refused(pair, 'a', rideOn('a', null))
  refused(pair, 'a', hold({ to: { id: 'a', joint: 'RightForeArm' } }))
  refused(pair, 'a', hold({ to: { id: 'gone', joint: null } }))
  refused(pair, 'a', hold({ to: { id: 'hat', joint: 'Head' } }))
  refused(pair, 'hat', hold({}))
  refused(pair, 'a', hold({ end: 72 }))
  refused(pair, 'a', hold({ limb: 'Root', rotation: [0, 0, 0] }))

  const right = hold({ to: { id: 'b', joint: 'LeftHand' } })
  const linked = setSceneContact(pair, 'a', right)
  assert.notEqual(linked, pair)
  refused(
    linked,
    'b',
    hold({ limb: 'LeftHand', to: { id: 'a', joint: 'RightHand' } }),
  )
  const both = setSceneContact(
    linked,
    'b',
    hold({ to: { id: 'a', joint: 'LeftHand' } }),
  )
  assert.notEqual(both, linked)
  refused(
    setSceneContact(pair, 'a', rideOn('b', null)),
    'b',
    rideOn('a', 'Head'),
  )
  assert.deepEqual(readAnimatorScene(JSON.stringify(both)), both)
  const looped = structuredClone(both)
  looped.instances[1]!.contacts.push(
    hold({ limb: 'LeftHand', to: { id: 'a', joint: 'RightHand' } }),
  )
  assert.equal(readAnimatorScene(JSON.stringify(looped)), null)
})

test('holds follow copies, removals, a new length and older saved scenes', () => {
  let scene = build(
    ['a', 'male-base', [0, 0, 0]],
    ['b', 'female-base', [1, 0, 0]],
  )
  scene = setSceneContact(scene, 'a', hold({ to: { id: 'b', joint: 'Hips' } }))
  scene = setSceneContact(
    scene,
    'a',
    hold({ limb: 'LeftFoot', position: [0.1, 0, 0], start: 24, end: 48 }),
  )
  const copy = duplicateSceneInstance(scene, 'a', 'c', [0, 0, 2]).instances[2]!
  assert.deepEqual(
    copy.contacts.map(({ limb, position }) => [limb, position]),
    [['LeftFoot', [0.1, 0, 2]]],
  )
  assert.deepEqual(
    removeSceneInstance(scene, 'b').instances[0]!.contacts.map((c) => c.limb),
    ['LeftFoot'],
  )
  assert.deepEqual(
    setSceneTimeline(scene, { frames: 144 }).instances[0]!.contacts.map(
      ({ start, end }) => [start, end],
    ),
    [
      [0, 143],
      [48, 96],
    ],
  )
  const cleared = updateSceneInstance(scene, 'a', { contacts: [] })
  const older = {
    ...cleared,
    version: 2,
    instances: cleared.instances.map(({ contacts: _, ...item }) => item),
  }
  assert.deepEqual(readAnimatorScene(JSON.stringify(older)), cleared)
})
