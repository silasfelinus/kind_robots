import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  AnimationMixer,
  Bone,
  SkinnedMesh,
  Vector3,
  type Object3D,
} from 'three'
import { createHandstandLesson } from '../utils/animatorHandstand'
import { buildStudioClips } from '../utils/animatorClips'
import {
  SCENE_ASSETS,
  addSceneInstance,
  emptyAnimatorScene,
  readAnimatorScene,
  setSceneContact,
  type SceneAssetId,
  type ScenePose,
} from '../utils/animatorScene'
import { groundModel, poseScene, sceneBody } from '../utils/animatorSceneGrip'
import { applyScenePose, poseJoints } from '../utils/animatorSceneRig'
import { loadRig } from './helpers/loadRig'

const COPIES = [
  ['serendipity', 'serendipity-smooth', ['body', 'tattoo']],
  ['sabrina', 'sabrina-smooth', ['body', 'tattoo']],
  ['female-base-front', 'female-base-smooth', ['suit']],
  ['male-base-front', 'male-base-smooth', ['suit']],
] as const

const RAISED: ScenePose = { LeftArm: [0, 0, 105], RightArm: [0, 0, -105] }

function bones(model: Object3D) {
  model.updateMatrixWorld(true)
  const places = new Map<string, number[]>()
  model.traverse((node) => {
    if (node instanceof Bone) places.set(node.name, node.matrixWorld.toArray())
  })
  return places
}

function assertSameBones(copy: Object3D, source: Object3D) {
  const wanted = bones(source)
  const found = bones(copy)
  assert.equal(found.size, wanted.size)
  for (const [name, place] of wanted)
    for (const [at, value] of found.get(name)!.entries())
      assert.ok(Math.abs(value - place[at]!) < 1e-3, name)
}

function surface(model: Object3D, parts: readonly string[]) {
  model.updateMatrixWorld(true)
  return parts.map((part) => {
    const mesh = model.getObjectByName(part)
    assert.ok(mesh instanceof SkinnedMesh)
    return Array.from({ length: mesh.geometry.attributes.position!.count }).map(
      (_, vertex) =>
        mesh
          .getVertexPosition(vertex, new Vector3())
          .applyMatrix4(mesh.matrixWorld),
    )
  })
}

function pulledSkin(model: Object3D, part: string) {
  const joints = poseJoints(model)
  applyScenePose(joints, {})
  const [rest] = surface(model, [part])
  applyScenePose(joints, RAISED)
  const [raised] = surface(model, [part])
  const index = (model.getObjectByName(part) as SkinnedMesh).geometry.index!
  const pulled = new Set<string>()
  let worst = 0
  for (let corner = 0; corner < index.count; corner++) {
    const a = index.getX(corner)
    const b = index.getX(corner % 3 === 2 ? corner - 2 : corner + 1)
    const before = rest![a]!.distanceTo(rest![b]!)
    const pull = raised![a]!.distanceTo(raised![b]!) - before
    worst = Math.max(worst, pull)
    if (pull > Math.max(0.02, before))
      pulled.add([Math.min(a, b), Math.max(a, b)].join())
  }
  return { worst, count: pulled.size }
}

for (const [original, smooth, parts] of COPIES) {
  const source = SCENE_ASSETS[original].src
  const copy = SCENE_ASSETS[smooth].src

  test(`${smooth} differs from its original only in arm skin weights`, () => {
    const before = readFileSync(`public${source}`)
    const after = readFileSync(`public${copy}`)
    assert.equal(after.length, before.length)
    const jsonLength = before.readUInt32LE(12)
    const gltf = JSON.parse(before.subarray(20, 20 + jsonLength).toString())
    const sizes: Record<number, number> = { 5121: 1, 5123: 2, 5126: 4 }
    for (const part of parts) {
      const { mesh } = gltf.nodes.find(
        ({ name }: { name?: string }) => name === part,
      )
      const { attributes } = gltf.meshes[mesh].primitives[0]
      for (const name of ['JOINTS_0', 'WEIGHTS_0']) {
        const accessor = gltf.accessors[attributes[name]]
        const view = gltf.bufferViews[accessor.bufferView]
        const start =
          28 + jsonLength + (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
        const end = start + accessor.count * 4 * sizes[accessor.componentType]!
        assert.ok(
          !after.subarray(start, end).equals(before.subarray(start, end)),
        )
        before.copy(after, start, start, end)
      }
    }
    assert.ok(after.equals(before))
  })

  test(`${smooth} rests the same and pulls its skin less with raised arms`, async () => {
    const [from, to] = await Promise.all([loadRig(source), loadRig(copy)])
    const rest = surface(from, parts)
    for (const [part, points] of surface(to, parts).entries())
      for (const [vertex, point] of points.entries())
        assert.ok(point.distanceTo(rest[part]![vertex]!) < 0.001)
    const before = pulledSkin(from, parts[0])
    const after = pulledSkin(to, parts[0])
    assert.ok(after.count < before.count * 0.8)
    assert.ok(after.worst < before.worst)
  })

  test(`${smooth} plays the same clips, handstand and holds`, async () => {
    const load = async (src: string) => {
      const model = await loadRig(src)
      groundModel(model)
      return model
    }
    const [from, to] = await Promise.all([load(source), load(copy)])
    const clips = [from, to].map((model) => buildStudioClips(model, []))
    assert.ok(clips[0]!.length)
    assert.deepEqual(
      clips[1]!.map(({ name }) => name),
      clips[0]!.map(({ name }) => name),
    )
    const mixers = [from, to].map((model) => new AnimationMixer(model))
    for (const [at, clip] of clips[0]!.entries()) {
      for (const [side, mixer] of mixers.entries()) {
        mixer.stopAllAction()
        mixer.clipAction(clips[side]![at]!).play()
        mixer.setTime(clip.duration * 0.4)
      }
      assertSameBones(to, from)
    }

    const upside = await Promise.all([load(source), load(copy)])
    for (const model of upside) createHandstandLesson(model)!.sample(0)
    assertSameBones(upside[1]!, upside[0]!)

    const stacked = []
    for (const id of [original, smooth] as SceneAssetId[]) {
      const src = id === original ? source : copy
      const held = new Map([
        ['a', sceneBody(await load(src))],
        ['b', sceneBody(await load(src))],
      ])
      let scene = addSceneInstance(emptyAnimatorScene(), id, 'a')
      scene = addSceneInstance(scene, id, 'b')
      scene = setSceneContact(scene, 'b', {
        limb: 'Root',
        to: { id: 'a', joint: 'Spine' },
        position: [0, 0.35, 0],
        rotation: [0, 0, 0],
        start: 0,
        end: 71,
      })
      scene = setSceneContact(scene, 'a', {
        limb: 'LeftHand',
        to: { id: 'b', joint: 'LeftLeg' },
        position: [0.03, 0, 0.05],
        rotation: null,
        start: 0,
        end: 71,
      })
      const saved = readAnimatorScene(JSON.stringify(scene))
      assert.deepEqual(saved, scene)
      poseScene(scene, held, 0)
      stacked.push(held)
    }
    for (const id of ['a', 'b'])
      assertSameBones(stacked[1]!.get(id)!.holder, stacked[0]!.get(id)!.holder)
  })
}
