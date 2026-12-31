import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { buildStudioClips, missingBones } from '../utils/animatorClips'
import {
  assertRiggableMesh,
  meshRigEntry,
  parseMeshyTask,
} from '../server/utils/meshyRig'

const SKELETON: Array<[string, string | null, [number, number, number]]> = [
  ['Hips', null, [0, 1, 0]],
  ['Spine02', 'Hips', [0, 1.12, 0]],
  ['Spine01', 'Spine02', [0, 1.24, 0]],
  ['Spine', 'Spine01', [0, 1.37, 0]],
  ['neck', 'Spine', [0, 1.45, 0]],
  ['Head', 'neck', [0, 1.53, 0]],
  ['LeftShoulder', 'Spine', [0.05, 1.4, 0]],
  ['LeftArm', 'LeftShoulder', [0.2, 1.4, 0]],
  ['LeftForeArm', 'LeftArm', [0.38, 1.22, 0]],
  ['LeftHand', 'LeftForeArm', [0.55, 1.05, 0]],
  ['RightShoulder', 'Spine', [-0.05, 1.4, 0]],
  ['RightArm', 'RightShoulder', [-0.2, 1.4, 0]],
  ['RightForeArm', 'RightArm', [-0.38, 1.22, 0]],
  ['RightHand', 'RightForeArm', [-0.55, 1.05, 0]],
  ['LeftUpLeg', 'Hips', [0.13, 0.9, 0]],
  ['LeftLeg', 'LeftUpLeg', [0.15, 0.5, 0]],
  ['LeftFoot', 'LeftLeg', [0.16, 0.1, 0]],
  ['RightUpLeg', 'Hips', [-0.13, 0.9, 0]],
  ['RightLeg', 'RightUpLeg', [-0.15, 0.5, 0]],
  ['RightFoot', 'RightLeg', [-0.16, 0.1, 0]],
]

function skeleton() {
  const root = new THREE.Group()
  const armature = new THREE.Group()
  armature.scale.setScalar(0.01)
  armature.rotation.x = Math.PI / 2
  root.add(armature)
  root.updateMatrixWorld(true)
  for (const [index, [name, parent, at]] of SKELETON.entries()) {
    const bone = new THREE.Bone()
    bone.name = name
    bone.position.set(...at)
    bone.rotation.set(index * 0.3, index * 0.2, index * 0.1)
    bone.updateMatrixWorld(true)
    ;(parent ? root.getObjectByName(parent)! : armature).attach(bone)
  }
  root.updateMatrixWorld(true)
  return root
}

function pose(root: THREE.Object3D, clip: THREE.AnimationClip, time: number) {
  const mixer = new THREE.AnimationMixer(root)
  mixer.clipAction(clip).play()
  mixer.setTime(time)
  root.updateMatrixWorld(true)
  return (name: string) =>
    root.getObjectByName(name)!.getWorldPosition(new THREE.Vector3())
}

test('generated clips move the body correctly whatever the bone axes are', () => {
  const clips = buildStudioClips(skeleton(), [])
  const named = (name: string) => clips.find((clip) => clip.name === name)!
  assert.deepEqual(
    clips.map((clip) => clip.name),
    ['idle', 'talk', 'walk', 'wave', 'dance'],
  )
  const wave = pose(skeleton(), named('wave'), 1.5)
  assert.ok(wave('RightHand').y > wave('Head').y)
  assert.ok(wave('LeftHand').y < wave('Hips').y + 0.1)
  const walk = pose(skeleton(), named('walk'), 1.1 / 4)
  assert.ok(walk('LeftFoot').z > walk('RightFoot').z + 0.2)
  const idle = pose(skeleton(), named('idle'), 0)
  assert.ok(Math.abs(idle('Hips').y - 1) < 0.01)
})

test('every generated clip loops without a jump', () => {
  for (const clip of buildStudioClips(skeleton(), []))
    for (const track of clip.tracks) {
      const size = track.getValueSize()
      const first = [...track.values.slice(0, size)]
      const last = [...track.values.slice(-size)]
      const same = first.every((v, i) => Math.abs(v - last[i]!) < 1e-4)
      const flipped = first.every((v, i) => Math.abs(v + last[i]!) < 1e-4)
      assert.ok(same || (size === 4 && flipped), `${clip.name} ${track.name}`)
    }
})

test('a model without the skeleton gets no clips', () => {
  assert.ok(missingBones(new THREE.Group()).length)
  assert.deepEqual(buildStudioClips(new THREE.Group(), []), [])
})

test('mature models stay gated and oversized models are never sent for rigging', () => {
  assert.throws(() => assertRiggableMesh({ isMature: true, bytes: 10 }))
  assert.throws(() => assertRiggableMesh({ isMature: false, bytes: 2e8 }))
  assertRiggableMesh({ isMature: false, bytes: 10 })
  assertRiggableMesh({ isMature: true, bytes: 10 }, true)
})

test('rig downloads come only from Meshy and records match the model', () => {
  const task = (url: string) => ({
    status: 'SUCCEEDED',
    progress: 100,
    result: { rigged_character_glb_url: url },
  })
  assert.ok(parseMeshyTask(task('https://assets.meshy.ai/a.glb')).url)
  assert.equal(parseMeshyTask(task('https://evilmeshy.ai/a.glb')).url, null)
  assert.equal(parseMeshyTask(task('http://assets.meshy.ai/a.glb')).url, null)
  assert.throws(() => parseMeshyTask({ status: 'odd' }))
  const row = {
    schemaVersion: 1,
    sha256: 'a',
    taskId: '018a210d-8ba4-705c-b111-1f1776f7f578',
    startedAt: new Date().toISOString(),
    startedBy: 1,
  }
  assert.ok(meshRigEntry(row, 'a'))
  assert.equal(meshRigEntry(row, 'b'), null)
})
