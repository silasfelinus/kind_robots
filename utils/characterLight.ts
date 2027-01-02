import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  Ray,
  Skeleton,
  SkinnedMesh,
  Vector3,
  type Bone,
  type Group,
  type MeshStandardMaterial,
} from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { buildStudioClips } from './animatorClips'
import { assembleCharacter, type PartLoader } from './characterAssembler'
import type { CharacterRecipe } from './characterRecipe'
import { buildGlb, parseGlb } from './meshGlb'

/** What a headset can draw a few of at once. */
const TRIANGLES = { face: 3200, body: 6200, hair: 2400, glass: 200 }
const TEXTURE = 512
const EXPRESSIONS = ['blinkLeft', 'blinkRight', 'smile', 'aa']
const WEIGHT_OF = { normal: 0.4, color: 1, joint: 0.4, expression: 2 }
const MAX_COLUMNS = 32
const UNDER = 0.02
const TOUCH = 0.0003
const SAME_JOINTS = 0.45
const TUCK = 0.0015
const SAME_MOVE = 0.001

type Region = keyof typeof TRIANGLES
type Column = { weight: number; read: (vertex: number) => number }

function regionOf(mesh: SkinnedMesh): Region {
  if (mesh.name === 'hair') return 'hair'
  if (mesh.name.endsWith('glass')) return 'glass'
  return mesh.name.startsWith('face') ? 'face' : 'body'
}

/** The studio moves never bend a finger, so each one follows its hand. */
function withoutFingers(root: Group, bones: Bone[]) {
  const hands = bones.filter(({ name }) => /Hand$/.test(name))
  const fingers = new Map<Bone, Bone>()
  for (const hand of hands)
    hand.traverse((bone) => fingers.set(bone as Bone, hand))
  const carriers = bones.map((bone) => fingers.get(bone) ?? bone)
  const kept = bones.filter((bone, i) => carriers[i] === bone)
  const joint = carriers.map((bone) => kept.indexOf(bone))
  for (const bone of bones) if (!kept.includes(bone)) bone.removeFromParent()
  root.updateMatrixWorld(true)
  return { skeleton: new Skeleton(kept), joint }
}

type Cover = { at: Vector3[]; facing: Vector3; motion: Motion }
type Motion = { joints: Map<number, number>; moves: Vector3[] }

function motionOf(geometry: BufferGeometry, i: number): Motion {
  const { skinIndex, skinWeight } = geometry.attributes
  const joints = new Map<number, number>()
  for (let k = 0; k < 4; k++) {
    const weight = skinWeight!.getComponent(i, k)
    const bone = skinIndex!.getComponent(i, k)
    if (weight) joints.set(bone, (joints.get(bone) ?? 0) + weight)
  }
  const moves = (geometry.morphAttributes.position ?? []).map((target) =>
    new Vector3().fromBufferAttribute(target, i),
  )
  return { joints, moves }
}

function movesAlong(one: Motion, other: Motion) {
  let shared = 0
  for (const [bone, weight] of one.joints)
    shared += Math.min(weight, other.joints.get(bone) ?? 0)
  if (shared < SAME_JOINTS) return false
  const still = new Vector3()
  const count = Math.max(one.moves.length, other.moves.length)
  for (let i = 0; i < count; i++)
    if ((one.moves[i] ?? still).distanceTo(other.moves[i] ?? still) > SAME_MOVE)
      return false
  return true
}

const cell = (x: number) => Math.floor(x / UNDER)

/**
 * Drops what lies just under something else that moves with it: skin under
 * cloth, scalp under hair. With fewer triangles it would show through.
 */
function dropCovered(geometries: BufferGeometry[]) {
  const grid = new Map<string, Cover[]>()
  for (const geometry of geometries) {
    const { position } = geometry.attributes
    const corners = geometry.index!.array
    for (let i = 0; i < corners.length; i += 3) {
      const at = [0, 1, 2].map((k) =>
        new Vector3().fromBufferAttribute(position!, corners[i + k]!),
      )
      const facing = at[1]!
        .clone()
        .sub(at[0]!)
        .cross(at[2]!.clone().sub(at[0]!))
      if (!facing.lengthSq()) continue
      const cover = {
        at,
        facing: facing.normalize(),
        motion: motionOf(geometry, corners[i]!),
      }
      const box = new Box3().setFromPoints(at)
      for (let x = cell(box.min.x); x <= cell(box.max.x); x++)
        for (let y = cell(box.min.y); y <= cell(box.max.y); y++)
          for (let z = cell(box.min.z); z <= cell(box.max.z); z++) {
            const key = `${x},${y},${z}`
            const held = grid.get(key)
            if (held) held.push(cover)
            else grid.set(key, [cover])
          }
    }
  }
  const ray = new Ray()
  const hit = new Vector3()
  const end = new Vector3()
  for (const geometry of geometries) {
    const { position, normal } = geometry.attributes
    const hidden = Array.from({ length: position!.count }, (_, i) => {
      ray.origin.fromBufferAttribute(position!, i)
      ray.direction.fromBufferAttribute(normal!, i)
      end.copy(ray.origin).addScaledVector(ray.direction, UNDER)
      const motion = motionOf(geometry, i)
      const cells = new Set(
        [0, 0.5, 1].map((share) => {
          const { x, y, z } = end.clone().lerp(ray.origin, share)
          return `${cell(x)},${cell(y)},${cell(z)}`
        }),
      )
      return [...cells].some((key) =>
        (grid.get(key) ?? []).some(({ at, facing, motion: over }) => {
          if (facing.dot(ray.direction) < 0.5) return false
          if (!ray.intersectTriangle(at[0]!, at[1]!, at[2]!, false, hit))
            return false
          const gap = hit.distanceTo(ray.origin)
          return gap > TOUCH && gap < UNDER && movesAlong(motion, over)
        }),
      )
    })
    hidden.forEach((under, i) => {
      if (!under) return
      hit.fromBufferAttribute(normal!, i).multiplyScalar(-TUCK)
      end.fromBufferAttribute(position!, i).add(hit)
      position!.setXYZ(i, end.x, end.y, end.z)
    })
    const corners = [...geometry.index!.array]
    geometry.setIndex(
      corners.filter((_, i) => {
        const first = i - (i % 3)
        return [0, 1, 2].some((k) => !hidden[corners[first + k]!])
      }),
    )
  }
}

function columnsOf(geometry: BufferGeometry): Column[] {
  const { normal, color, skinIndex, skinWeight } = geometry.attributes
  const columns: Column[] = []
  const add = (attribute: typeof normal | undefined, weight: number) => {
    if (attribute)
      for (let axis = 0; axis < 3; axis++)
        columns.push({ weight, read: (i) => attribute.getComponent(i, axis) })
  }
  add(normal, WEIGHT_OF.normal)
  add(color, WEIGHT_OF.color)
  for (const target of geometry.morphAttributes.position ?? [])
    add(target, WEIGHT_OF.expression)
  const pulls = new Map<number, Map<number, number>>()
  for (let i = 0; i < skinIndex!.count; i++)
    for (let k = 0; k < 4; k++) {
      const weight = skinWeight!.getComponent(i, k)
      if (!weight) continue
      const bone = skinIndex!.getComponent(i, k)
      const pull = pulls.get(bone) ?? new Map<number, number>()
      pull.set(i, (pull.get(i) ?? 0) + weight)
      pulls.set(bone, pull)
    }
  const strongest = [...pulls.values()].sort((a, b) => b.size - a.size)
  for (const pull of strongest.slice(0, MAX_COLUMNS - columns.length))
    columns.push({ weight: WEIGHT_OF.joint, read: (i) => pull.get(i) ?? 0 })
  return columns
}

/** Eyes are small layers on layers, so the glossy pieces keep every triangle. */
function slimIndex(
  geometry: BufferGeometry,
  matte: number,
  triangles: number,
): Uint32Array {
  const all = Uint32Array.from(geometry.index!.array)
  const index = all.slice(0, matte)
  const gloss = all.slice(matte)
  triangles -= gloss.length / 3
  if (index.length <= triangles * 3) return all
  const { position } = geometry.attributes
  const columns = columnsOf(geometry)
  const values = new Float32Array(position!.count * columns.length)
  columns.forEach(({ read }, at) => {
    for (let i = 0; i < position!.count; i++)
      values[i * columns.length + at] = read(i)
  })
  const [slim] = MeshoptSimplifier.simplifyWithAttributes(
    index,
    position!.array as Float32Array,
    3,
    values,
    columns.length,
    columns.map(({ weight }) => weight),
    null,
    triangles * 3,
    1,
    ['Permissive'],
  )
  return Uint32Array.from([...slim, ...gloss])
}

/** Keeps only the points still in use, in the smallest numbers that hold them. */
function packed(geometry: BufferGeometry, index: Uint32Array) {
  const at = new Map<number, number>()
  for (const corner of index) if (!at.has(corner)) at.set(corner, at.size)
  const from = [...at.keys()]
  const out = new BufferGeometry()
  const take = (
    source: BufferAttribute,
    Store: new (length: number) => BufferAttribute['array'],
    scale = 1,
  ) => {
    const array = new Store(from.length * source.itemSize)
    from.forEach((vertex, i) => {
      for (let k = 0; k < source.itemSize; k++) {
        const value = source.getComponent(vertex, k) * scale
        array[i * source.itemSize + k] =
          Store === Float32Array ? value : Math.round(value)
      }
    })
    return new BufferAttribute(array, source.itemSize, scale !== 1)
  }
  const source = geometry.attributes as Record<string, BufferAttribute>
  out.setAttribute('position', take(source.position!, Float32Array))
  out.setAttribute('normal', take(source.normal!, Int16Array, 32767))
  if (source.uv) out.setAttribute('uv', take(source.uv, Float32Array))
  if (source.color)
    out.setAttribute('color', take(source.color, Uint16Array, 65535))
  out.setAttribute('skinIndex', take(source.skinIndex!, Uint8Array))
  out.setAttribute(
    'skinWeight',
    evenWeights(take(source.skinWeight!, Uint8Array, 255)),
  )
  const targets = geometry.morphAttributes.position
  if (targets) {
    out.morphTargetsRelative = true
    out.morphAttributes.position = targets.map((target) => {
      const moved = take(target as BufferAttribute, Float32Array)
      moved.name = target.name
      return moved
    })
  }
  out.setIndex(
    new BufferAttribute(
      Uint16Array.from(index, (i) => at.get(i)!),
      1,
    ),
  )
  return out
}

/** Rounded weights still have to add up to one whole. */
function evenWeights(weights: BufferAttribute) {
  const { array } = weights
  for (let i = 0; i < array.length; i += 4) {
    const four = [0, 1, 2, 3].map((k) => array[i + k]!)
    const most = four.indexOf(Math.max(...four))
    array[i + most]! += 255 - four.reduce((sum, weight) => sum + weight, 0)
  }
  return weights
}

function regionGeometry(meshes: SkinnedMesh[], joint: number[]) {
  const geometries = meshes.map(({ geometry }) => {
    const { skinIndex } = geometry.attributes
    const joints = new Uint16Array(skinIndex!.count * 4).map(
      (_, i) => joint[skinIndex!.getComponent(i >> 2, i & 3)]!,
    )
    geometry.setAttribute('skinIndex', new BufferAttribute(joints, 4))
    if (geometry.morphAttributes.position)
      geometry.morphAttributes.position =
        geometry.morphAttributes.position.filter(({ name }) =>
          EXPRESSIONS.includes(name),
        )
    return geometry
  })
  const merged =
    geometries.length > 1 ? mergeGeometries(geometries) : geometries[0]!
  const names = geometries[0]!.morphAttributes.position
  merged.morphAttributes.position?.forEach((target, i) => {
    target.name = names![i]!.name
  })
  return merged
}

/** The same character with about a third of the triangles, in at most four pieces. */
export async function lightCharacter(
  recipe: CharacterRecipe,
  load: PartLoader,
): Promise<Group> {
  await MeshoptSimplifier.ready
  const root = await assembleCharacter(recipe, load)
  const meshes = root.children.filter((node) => node instanceof SkinnedMesh)
  const { skeleton, joint } = withoutFingers(root, meshes[0]!.skeleton.bones)
  dropCovered(
    meshes.flatMap((mesh) =>
      regionOf(mesh) === 'glass' ? [] : [mesh.geometry],
    ),
  )
  for (const region of Object.keys(TRIANGLES) as Region[]) {
    const pieces = meshes.filter((mesh) => regionOf(mesh) === region)
    if (!pieces.length) continue
    const matte = pieces[0]!.geometry.index!.count
    const geometry = regionGeometry(pieces, joint)
    const mesh = new SkinnedMesh(
      packed(geometry, slimIndex(geometry, matte, TRIANGLES[region])),
      pieces[0]!.material,
    )
    mesh.name = region
    const { map } = mesh.material as MeshStandardMaterial
    if (map) map.userData.mimeType = 'image/webp'
    mesh.bind(skeleton, new Matrix4())
    root.add(mesh)
  }
  root.remove(...meshes)
  return root
}

export async function exportLightCharacter(
  recipe: CharacterRecipe,
  load: PartLoader,
): Promise<Uint8Array<ArrayBuffer>> {
  const root = await lightCharacter(recipe, load)
  const file = (await new GLTFExporter().parseAsync(root, {
    binary: true,
    animations: buildStudioClips(root, []),
    maxTextureSize: TEXTURE,
  })) as ArrayBuffer
  return oneSkin(new Uint8Array(file))
}

/** The exporter writes the same skeleton once per piece. One is enough. */
function oneSkin(file: Uint8Array) {
  const { doc, bin } = parseGlb(file)
  doc.skins = doc.skins?.slice(0, 1)
  for (const node of doc.nodes ?? []) if (node.skin !== undefined) node.skin = 0
  return buildGlb(doc, bin)
}
