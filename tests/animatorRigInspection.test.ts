import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  AnimationClip,
  Bone,
  Group,
  Mesh,
  NumberKeyframeTrack,
  PlaneGeometry,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Float32BufferAttribute,
} from 'three'
import {
  inspectAnimationRig,
  rigReadiness,
} from '../utils/animatorRigInspection'

test('a name and an animation are not evidence of a bound skin', () => {
  const model = new Group()
  model.add(new Bone(), new Mesh(new PlaneGeometry()))
  const clip = new AnimationClip('Morph only', 1, [
    new NumberKeyframeTrack('.morphTargetInfluences[0]', [0, 1], [0, 1]),
  ])
  const report = inspectAnimationRig(model, [clip])
  assert.deepEqual(report, {
    skinnedPrimitives: 0,
    boundJoints: 0,
    nativeClips: 1,
    humanoid: false,
  })
  assert.equal(rigReadiness(report, true), 'Preview only')
})

test('physical skin binding supports inspection but needs a verified rig mapping', () => {
  const scene = new Group()
  const geometry = new PlaneGeometry()
  geometry.setAttribute(
    'skinIndex',
    new Uint16BufferAttribute(new Uint16Array(16), 4),
  )
  geometry.setAttribute(
    'skinWeight',
    new Float32BufferAttribute(
      [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      4,
    ),
  )
  const mesh = new SkinnedMesh(geometry)
  const bone = new Bone()
  mesh.add(bone)
  mesh.bind(new Skeleton([bone]))
  scene.add(mesh)
  const report = inspectAnimationRig(scene, [])
  assert.deepEqual(report, {
    skinnedPrimitives: 1,
    boundJoints: 1,
    nativeClips: 0,
    humanoid: false,
  })
  assert.equal(rigReadiness(report, false), 'Needs mapping')
  assert.equal(rigReadiness(report, true), 'Ready to animate')
})
