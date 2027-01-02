import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AnimationMixer, LoopOnce, Vector3, type Object3D } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import {
  addSceneInstance,
  emptyAnimatorScene,
  SCENE_ASSETS,
  SCENE_FPS,
  setSceneContact,
  setSceneTimeline,
  type SceneAssetId,
} from '../utils/animatorScene'
import { exportScene, playedFrames } from '../utils/animatorSceneExport'
import { groundModel, poseScene, sceneBody } from '../utils/animatorSceneGrip'
import { pasteSceneMotion, setSceneKey } from '../utils/animatorSceneMotion'
import { loadRig } from './helpers/loadRig'

class NodeFileReader {
  result: ArrayBuffer | null = null
  onloadend: (() => void) | null = null
  async readAsArrayBuffer(blob: Blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}
Object.assign(globalThis, { FileReader: NodeFileReader })

const load = (id: SceneAssetId) =>
  loadRig(SCENE_ASSETS[id as keyof typeof SCENE_ASSETS].src)
const source = { load, dispose: () => undefined }

function pair() {
  let scene = emptyAnimatorScene()
  for (const [id, asset, x] of [
    ['a', 'male-base', 0],
    ['b', 'female-base', 0.8],
    ['hat', 'top-hat', 2],
  ] as const)
    scene = addSceneInstance(scene, asset, id, {
      position: [x, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    })
  scene = setSceneKey(scene, 'a', 0, { pose: { LeftArm: [0, 0, 20] } })
  scene = setSceneKey(scene, 'a', 30, {
    pose: { LeftArm: [0, 0, 50], Spine: [10, 20, 0] },
    transform: {
      position: [0, 0, 0.3],
      rotation: [0, 30, 0],
      scale: [1, 1, 1],
    },
  })
  scene = setSceneContact(scene, 'hat', {
    limb: 'Root',
    to: { id: 'b', joint: 'Head' },
    position: [0, 0.2, 0],
    rotation: [0, 0, 0],
    start: 0,
    end: 71,
  })
  return setSceneContact(scene, 'b', {
    limb: 'RightHand',
    to: { id: 'a', joint: 'LeftHand' },
    position: [0, 0, 0.05],
    rotation: null,
    start: 0,
    end: 71,
  })
}

const named = (root: Object3D, name: string) =>
  root.getObjectByName(name)!.getWorldPosition(new Vector3())

test('a downloaded scene opens as one file and moves as it did on stage', async () => {
  const scene = pair()
  const file = await exportScene(scene, source)
  const gltf = await new GLTFLoader().parseAsync(file, '')
  assert.equal(gltf.animations.length, 1)
  const clip = gltf.animations[0]!
  assert.equal(clip.duration, 3)
  assert.ok(clip.validate())

  const bodies = new Map<string, ReturnType<typeof sceneBody>>()
  for (const { id, assetId } of scene.instances) {
    const model = await load(assetId)
    groundModel(model)
    bodies.set(id, sceneBody(model))
  }
  const mixer = new AnimationMixer(gltf.scene)
  const action = mixer.clipAction(clip)
  action.setLoop(LoopOnce, 1)
  action.clampWhenFinished = true
  action.play()
  const [male, female, hat] = ['Male_base', 'Female_base', 'Top_hat'].map(
    (name) => gltf.scene.getObjectByName(name)!,
  )
  for (const frame of [0, 12, 30, 51, 71]) {
    mixer.setTime(frame / SCENE_FPS)
    gltf.scene.updateMatrixWorld(true)
    poseScene(scene, bodies, frame)
    const bone = (id: string, joint: 'LeftHand' | 'RightHand') =>
      bodies.get(id)!.joints.get(joint)!.bone.getWorldPosition(new Vector3())
    const hand = (root: Object3D, side: string) => {
      let found: Object3D | null = null
      root.traverse((node) => {
        if (new RegExp(`^${side}Hand(_\\d+)?$`).test(node.name)) found ??= node
      })
      return found!.getWorldPosition(new Vector3())
    }
    assert.ok(hand(male!, 'Left').distanceTo(bone('a', 'LeftHand')) < 1e-3)
    assert.ok(hand(female!, 'Right').distanceTo(bone('b', 'RightHand')) < 1e-3)
    assert.ok(
      hat!
        .getWorldPosition(new Vector3())
        .distanceTo(bodies.get('hat')!.holder.getWorldPosition(new Vector3())) <
        1e-3,
    )
  }
  mixer.setTime(0)
  const start = named(gltf.scene, male!.name)
  mixer.setTime(clip.duration)
  assert.ok(named(gltf.scene, male!.name).distanceTo(start) < 1e-4)
})

test('each play mode is written as one play-through, and private models stay in', async () => {
  const timeline = { frames: 12, mode: 'loop', easing: 'smooth' } as const
  assert.deepEqual(playedFrames({ ...timeline, mode: 'once' }).length, 12)
  assert.deepEqual(playedFrames(timeline).slice(-2), [11, 0])
  assert.deepEqual(
    playedFrames({ ...timeline, mode: 'reverse' }).slice(0, 2),
    [0, 11],
  )
  assert.equal(playedFrames({ ...timeline, mode: 'pingpong' }).length, 23)
  const loads: string[] = []
  await assert.rejects(
    exportScene(addSceneInstance(pair(), 'import:5', 'own'), {
      ...source,
      load: (id) => {
        loads.push(id)
        return load(id)
      },
    }),
  )
  assert.deepEqual(loads, [])
})

test('copied motion starts from where the other character stands and faces', () => {
  let scene = pair()
  const { keys } = scene.instances[0]!
  const at = (index: number) => scene.instances[1]!.keys[index]!
  scene = setSceneTimeline(scene, { frames: 144 })
  const b = scene.instances[1]!
  scene = {
    ...scene,
    instances: scene.instances.map((item) =>
      item === b
        ? { ...b, transform: { ...b.transform, rotation: [0, 90, 0] } }
        : item,
    ),
  }
  scene = pasteSceneMotion(scene, 'b', { frames: 72, keys }, 0)
  assert.deepEqual([at(0).frame, at(1).frame], [0, 60])
  assert.deepEqual(at(0).transform.position, [0.8, 0, 0])
  assert.ok(Math.abs(at(1).transform.position[0] - 1.1) < 1e-9)
  assert.deepEqual(at(1).transform.rotation, [0, 120, 0])
  assert.deepEqual(at(1).pose, keys[1]!.pose)
  const prop = pasteSceneMotion(scene, 'hat', { frames: 72, keys }, 0)
  assert.deepEqual(prop.instances[2]!.keys[1]!.pose, {})
  assert.equal(pasteSceneMotion(scene, 'b', { frames: 72, keys: [] }, 0), scene)
})
