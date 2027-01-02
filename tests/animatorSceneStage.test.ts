import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Box3, Euler, MathUtils, Vector3, type Object3D } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { POSE_JOINTS, type PoseJoint } from '../utils/animatorPosePractice'
import { SCENE_ASSETS, type ScenePose } from '../utils/animatorScene'
import {
  applyScenePose,
  groundModel,
  poseJoints,
  readJointAngles,
} from '../utils/animatorSceneStage'

async function loadRig(src: string) {
  const file = await readFile(
    fileURLToPath(new URL(`../public${src}`, import.meta.url)),
  )
  const jsonEnd = 20 + file.readUInt32LE(12)
  const document = JSON.parse(file.toString('utf8', 20, jsonEnd))
  delete document.images
  delete document.textures
  delete document.materials
  for (const mesh of document.meshes)
    for (const primitive of mesh.primitives) delete primitive.material
  const json = Buffer.from(JSON.stringify(document))
  const padded = Buffer.concat([
    json,
    Buffer.alloc((4 - (json.length % 4)) % 4, ' '),
  ])
  const header = Buffer.from(file.subarray(0, 20))
  header.writeUInt32LE(padded.length, 12)
  header.writeUInt32LE(20 + padded.length + file.length - jsonEnd, 8)
  const glb = Uint8Array.from(
    Buffer.concat([header, padded, file.subarray(jsonEnd)]),
  )
  return (await new GLTFLoader().parseAsync(glb.buffer, '')).scene
}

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
