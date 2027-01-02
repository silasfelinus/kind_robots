import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Bone, Box3, Euler, MathUtils, Vector3, type Object3D } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { POSE_JOINTS, type PoseJoint } from '../utils/animatorPosePractice'
import {
  inspectAnimationRig,
  rigReadiness,
} from '../utils/animatorRigInspection'
import { SCENE_ASSETS, type ScenePose } from '../utils/animatorScene'
import {
  applyScenePose,
  poseJoints,
  readJointAngles,
} from '../utils/animatorSceneRig'
import { groundModel } from '../utils/animatorSceneStage'
import { loadRig } from './helpers/loadRig'

const at = (model: Object3D, joint: PoseJoint) => {
  model.updateMatrixWorld(true)
  return model.getObjectByName(joint)!.getWorldPosition(new Vector3())
}

const characters = Object.values(SCENE_ASSETS).filter(
  (asset) => asset.kind === 'character',
)

for (const { label, src } of characters)
  test(`${label} poses in body directions, apart from a copy of the same rig`, async () => {
    const source = await loadRig(src)
    groundModel(source)
    const a = clone(source)
    const b = clone(source)
    const joints = poseJoints(a)
    assert.equal(joints.size, Object.keys(POSE_JOINTS).length)
    const start = new Map(
      [...joints.keys()].map((joint) => [joint, at(b, joint)]),
    )

    const pose: ScenePose = {
      LeftArm: [0, 0, 60],
      RightForeArm: [-70, 0, 0],
      Head: [0, 35, 0],
    }
    applyScenePose(joints, pose)
    assert.ok(at(a, 'LeftHand').y > start.get('LeftHand')!.y + 0.25)
    assert.ok(at(a, 'RightHand').z > start.get('RightHand')!.z + 0.12)
    assert.ok(at(a, 'RightFoot').distanceTo(start.get('RightFoot')!) < 1e-6)
    for (const [joint, before] of start)
      assert.ok(at(b, joint).distanceTo(before) < 1e-6)

    for (const [joint, role] of joints) {
      const read = readJointAngles(role)
      const wanted = pose[joint] ?? [0, 0, 0]
      for (const axis of [0, 1, 2])
        assert.ok(Math.abs(read[axis]! - wanted[axis]!) < 0.2)
    }

    applyScenePose(joints, {})
    for (const [joint, before] of start)
      assert.ok(at(a, joint).distanceTo(before) < 1e-5)
  })

test('models stand on the floor at the center of their own spot', async () => {
  for (const { src } of Object.values(SCENE_ASSETS)) {
    const model = await loadRig(src)
    model.rotation.copy(new Euler(0, MathUtils.degToRad(20), 0))
    groundModel(model)
    const box = new Box3().setFromObject(model, true)
    const center = box.getCenter(new Vector3())
    assert.ok(Math.abs(box.min.y) < 1e-4)
    assert.ok(Math.hypot(center.x, center.z) < 1e-4)
  }
})

test('an imported rig is posable only when its skeleton proves a standing body', async () => {
  const mixamo: Record<string, string> = {
    Spine02: 'Spine',
    Spine01: 'Spine1',
    Spine: 'Spine2',
    neck: 'Neck',
  }
  const imported = async () => {
    const model = await loadRig(SCENE_ASSETS['male-base'].src)
    model.traverse((node) => {
      if (node instanceof Bone)
        node.name = `mixamorig${mixamo[node.name] ?? node.name}`
    })
    return model
  }
  const model = await imported()
  const joints = poseJoints(model)
  assert.equal(joints.size, Object.keys(POSE_JOINTS).length)
  const hand = () => {
    model.updateMatrixWorld(true)
    return joints.get('LeftHand')!.bone.getWorldPosition(new Vector3())
  }
  const before = hand()
  applyScenePose(joints, { LeftArm: [0, 0, 60] })
  assert.ok(hand().y > before.y + 0.25)
  const report = inspectAnimationRig(await imported(), [])
  assert.equal(rigReadiness(report, false), 'Ready to animate')

  const lying = await imported()
  lying.children.forEach((child) => child.rotateX(Math.PI / 2))
  assert.equal(poseJoints(lying).size, 0)
  const unknown = await imported()
  unknown.getObjectByName('mixamorigLeftArm')!.name = 'wing'
  assert.equal(poseJoints(unknown).size, 0)
  assert.equal(
    rigReadiness(inspectAnimationRig(unknown, []), false),
    'Needs mapping',
  )
  assert.equal(poseJoints(await loadRig(SCENE_ASSETS.kettledrum.src)).size, 0)
})
