import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { Box3, Vector3, type Object3D, type SkinnedMesh } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { buildStudioClips, missingBones } from '../utils/animatorClips'
import { poseJoints } from '../utils/animatorSceneRig'
import { POSE_JOINTS } from '../utils/animatorPosePractice'
import { assembleCharacter } from '../utils/characterAssembler'
import { lightCharacter } from '../utils/characterLight'
import { CHARACTER_EXPRESSIONS } from '../utils/characterParts'
import {
  defaultCharacter,
  randomCharacter,
  wearPart,
  type CharacterRecipe,
} from '../utils/characterRecipe'
import { loadRig } from './helpers/loadRig'

const files = new Map<string, Promise<Object3D>>()

async function read(src: string): Promise<Object3D> {
  if (src.includes('/hair-')) return loadRig(src)
  const bytes = await readFile(new URL(`../public${src}`, import.meta.url))
  const glb = Uint8Array.from(bytes).buffer
  return (await new GLTFLoader().parseAsync(glb, '')).scene
}

function load(src: string) {
  if (!files.has(src)) files.set(src, read(src))
  return files.get(src)!
}

const build = (recipe: CharacterRecipe) => assembleCharacter(recipe, load)

function meshes(root: Object3D) {
  const found: SkinnedMesh[] = []
  root.traverse((node) => {
    if ((node as SkinnedMesh).isSkinnedMesh) found.push(node as SkinnedMesh)
  })
  return found
}

const mesh = (root: Object3D, name: string) =>
  meshes(root).find((item) => item.name === name)!

const shaped = (shape: CharacterRecipe['shape']) => ({
  ...defaultCharacter(),
  shape,
})

test('people, animals and robots all stand on the floor with the studio’s joints', async () => {
  for (const recipe of [
    defaultCharacter(),
    randomCharacter(4, 'human'),
    randomCharacter(9, 'animal'),
    randomCharacter(2, 'robot'),
  ]) {
    const root = await build(recipe)
    const skins = meshes(root)
    assert.ok(skins.length <= 6, `${skins.length} draw calls`)
    assert.equal(new Set(skins.map(({ skeleton }) => skeleton)).size, 1)
    assert.deepEqual(missingBones(root), [])
    assert.equal(poseJoints(root).size, Object.keys(POSE_JOINTS).length)
    const box = new Box3().setFromObject(root, true)
    assert.ok(Math.abs(box.min.y) < 0.002, `feet at ${box.min.y}`)
    assert.ok(box.max.y > 1.2 && box.max.y < 2.6, `top at ${box.max.y}`)
    for (const { geometry } of skins) {
      const { position, normal, skinWeight, skinIndex } = geometry.attributes
      for (const list of [position!, normal!, skinWeight!])
        assert.ok((list.array as Float32Array).every(Number.isFinite))
      const bones = skins[0]!.skeleton.bones.length
      assert.ok((skinIndex!.array as Uint16Array).every((at) => at < bones))
      assert.ok(
        [...(geometry.index?.array ?? [])].every((at) => at < position!.count),
      )
    }
  }
})

test('a built character moves its body and its face', async () => {
  const root = await build(defaultCharacter())
  const clips = buildStudioClips(root, []).map(({ name }) => name)
  for (const name of ['idle', 'talk', 'walk', 'wave', 'dance'])
    assert.ok(clips.includes(name), name)
  const face = mesh(root, 'face-matte')
  for (const name of CHARACTER_EXPRESSIONS)
    assert.ok(name in face.morphTargetDictionary!, name)

  const hand = () =>
    root.getObjectByName('LeftHand')!.getWorldPosition(new Vector3())
  const low = hand()
  root.getObjectByName('LeftArm')!.rotateZ(Math.PI / 2)
  root.updateMatrixWorld(true)
  assert.ok(hand().y > low.y + 0.3)
})

test('sliders change the body and the clothes with it', async () => {
  const width = async (shape: CharacterRecipe['shape']) => {
    const { position } = mesh(await build(shaped(shape)), 'body-matte').geometry
      .attributes
    const points = Array.from({ length: position!.count }, (_, i) =>
      new Vector3().fromBufferAttribute(position!, i),
    )
    const waist = points.filter(
      ({ y, x }) => y > 0.98 && y < 1.02 && Math.abs(x) < 0.3,
    )
    return Math.max(...waist.map(({ z }) => z))
  }
  assert.ok((await width({ belly: 1 })) > (await width({})) + 0.03)

  const head = async (shape: CharacterRecipe['shape']) =>
    (await build(shaped(shape)))
      .getObjectByName('Head')!
      .getWorldPosition(new Vector3()).y
  assert.ok((await head({ height: 1 })) > (await head({ height: -1 })) + 0.25)
})

test('skin under sleeves and trousers is left out', async () => {
  const triangles = async (recipe: CharacterRecipe) =>
    mesh(await build(recipe), 'body-matte').geometry.index!.count / 3
  const bare = {
    ...defaultCharacter(),
    parts: { body: 'human-body', head: 'human-head' },
  }
  const { triangles: cloth } = (
    await import('../utils/characterParts')
  ).characterPart('opera-gloves')!
  const gloved = await triangles(wearPart(bare, 'opera-gloves'))
  assert.ok(gloved < (await triangles(bare)) + cloth)
})

test('long hair lies outside the clothes it falls on', async () => {
  const root = await build({
    ...wearPart(defaultCharacter(), 'wig-flip'),
    shape: { shoulders: 1, weight: 0.6 },
  })
  const body = mesh(root, 'body-matte').geometry.attributes
  const hair = mesh(root, 'hair').geometry.attributes.position!
  const point = new Vector3()
  const near = new Vector3()
  const normal = new Vector3()
  let sunk = 0
  for (let i = 0; i < hair.count; i += 7) {
    point.fromBufferAttribute(hair, i)
    let least = 0.05
    let depth = 0
    for (let k = 0; k < body.position!.count; k++) {
      near.fromBufferAttribute(body.position!, k).sub(point)
      const gap = near.length()
      if (gap >= least) continue
      least = gap
      depth = near.dot(normal.fromBufferAttribute(body.normal!, k))
    }
    if (depth > 0.008) sunk++
  }
  assert.ok(sunk < 12, `${sunk} points under the cloth`)
})

test('the headset copy is a fraction of the weight and keeps the same figure', async () => {
  const triangles = (root: Object3D) =>
    meshes(root).reduce((sum, { geometry }) => sum + geometry.index!.count, 0) /
    3
  for (const recipe of [
    defaultCharacter(),
    randomCharacter(2, 'human'),
    randomCharacter(6, 'animal'),
    randomCharacter(5, 'robot'),
  ]) {
    const full = await build(recipe)
    const light = await lightCharacter(recipe, load)
    const skins = meshes(light)
    assert.ok(skins.length <= 4, `${skins.length} draw calls`)
    assert.ok(triangles(light) <= 12_500, `${triangles(light)} triangles`)
    assert.ok(triangles(light) < triangles(full) / 2)
    const [was, is] = [full, light].map((root) =>
      new Box3().setFromObject(root, true),
    )
    assert.ok(was!.min.distanceTo(is!.min) < 0.02)
    assert.ok(was!.max.distanceTo(is!.max) < 0.02)
    assert.deepEqual(missingBones(light), [])
    assert.equal(buildStudioClips(light, []).length, 5)
    for (const { geometry, skeleton } of skins) {
      const { skinIndex, skinWeight } = geometry.attributes
      for (let i = 0; i < skinIndex!.count; i++) {
        const four = [0, 1, 2, 3]
        const held = four.map((k) => skinWeight!.getComponent(i, k))
        assert.ok(Math.abs(held.reduce((a, b) => a + b) - 1) < 1e-6)
        for (const k of four)
          assert.ok(skinIndex!.getComponent(i, k) < skeleton.bones.length)
      }
    }
    const { morphTargetDictionary } = mesh(light, 'face')
    for (const name of ['blinkLeft', 'blinkRight', 'smile'])
      assert.ok(name in morphTargetDictionary!, name)
  }
})
