import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Box3,
  Vector3,
  type InterleavedBufferAttribute,
  type Mesh,
  type Object3D,
} from 'three'
import {
  CHARACTER_BONES,
  CHARACTER_EXPRESSIONS,
  characterPart,
  PART_SLOTS,
  type CharacterPart,
} from './characterParts'
import { partGroup, type CharacterRecipe } from './characterRecipe'

/** Returns a fresh or shared copy of a part file. The assembler never edits it. */
export type PartLoader = (src: string) => Promise<Object3D>

type Attribute = BufferAttribute | InterleavedBufferAttribute
type Finish = 'matte' | 'gloss' | 'glass'
type Piece = {
  finish: Finish
  talking: boolean
  positions: Float32Array
  colors: Float32Array
  joints: Uint16Array
  weights: Float32Array
  index: number[]
  expressions: Map<string, Float32Array>
}

const CAP = characterPart('buzz')!
const HEAD_BONE = CHARACTER_BONES.findIndex(({ name }) => name === 'Head')
const WELD = 1e5
/** Animal and robot heads are drawn larger and sit lower than a person's. */
const CARTOON = { size: 1.16, drop: 0.02, neck: -0.175, chin: -0.1 }
const SKULL = [0, 0.0715, 0.02] as const
/** The frog's eyes sit on top of its head, and so do its hats. */
const HAT_LIFT: Record<string, number> = { 'frog-head': 0.05 }
const ON_HEAD: readonly string[] = ['head', 'headwear', 'eyewear']
const LASHES_FROM = 0.25
const HAIR_REACH = 0.07
const HAIR_GAP = 0.004
const TEMPLE = 0.04
const FIXED: Record<string, string> = {
  sclera: '#f7f1e8',
  pupil: '#120d14',
  shine: '#ffffff',
  lash: '#171018',
  teeth: '#f6f0e2',
  mouth: '#4a1420',
  nose: '#2a1a1f',
  joint: '#3a3843',
  glass: '#bfe6ee',
}
const FINISH: Record<string, Finish> = {
  sclera: 'gloss',
  iris: 'gloss',
  pupil: 'gloss',
  shine: 'gloss',
  nose: 'gloss',
  metal: 'gloss',
  lamp: 'gloss',
  glass: 'glass',
}
const MATERIALS: Record<Finish, () => MeshStandardMaterial> = {
  matte: () =>
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.68,
      side: DoubleSide,
    }),
  gloss: () =>
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.22,
      metalness: 0.05,
      side: DoubleSide,
    }),
  glass: () =>
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.1,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
}

function paintColor(
  recipe: CharacterRecipe,
  part: CharacterPart,
  paint: string,
): Color {
  const { colors, makeup } = recipe
  const color = (id: string) => new Color(colors[id] ?? FIXED.joint)
  if (FIXED[paint]) return new Color(FIXED[paint])
  if (paint === 'skin') return color('skin')
  if (paint === 'fur2') return color('accent')
  if (paint === 'iris' || paint === 'lamp') return color('eyes')
  if (paint === 'lid')
    return color('skin').lerp(color('lids'), 0.15 + makeup * 0.85)
  if (paint === 'brow') return color('hair').lerp(new Color('#171018'), 0.45)
  if (paint === 'metal' || paint === 'base') return color(paint)
  if (paint === 'hair') return color(part.slot === 'tail' ? 'tail' : 'hair')
  return color(paint === 'main' ? part.slot : `${part.slot}Trim`)
}

function readPositions(mesh: Mesh, recipe: CharacterRecipe) {
  const { position } = mesh.geometry.attributes as { position: Attribute }
  const out = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    out[i * 3] = position.getX(i)
    out[i * 3 + 1] = position.getY(i)
    out[i * 3 + 2] = position.getZ(i)
  }
  const targets = mesh.geometry.morphAttributes.position ?? []
  const expressions = new Map<string, Float32Array>()
  for (const [name, at] of Object.entries(mesh.morphTargetDictionary ?? {})) {
    const target = targets[at]
    if (!target) continue
    const amount = (recipe.shape as Record<string, number>)[name]
    if (CHARACTER_EXPRESSIONS.includes(name)) {
      const deltas = new Float32Array(position.count * 3)
      for (let i = 0; i < position.count; i++) {
        deltas[i * 3] = target.getX(i)
        deltas[i * 3 + 1] = target.getY(i)
        deltas[i * 3 + 2] = target.getZ(i)
      }
      expressions.set(name, deltas)
    } else if (amount)
      for (let i = 0; i < position.count; i++) {
        out[i * 3]! += target.getX(i) * amount
        out[i * 3 + 1]! += target.getY(i) * amount
        out[i * 3 + 2]! += target.getZ(i) * amount
      }
  }
  return { positions: out, expressions }
}

function bonePlaces({ shape }: CharacterRecipe) {
  return CHARACTER_BONES.map(({ at, shapes }) => {
    const place = new Vector3(...at)
    for (const [id, amount] of Object.entries(shape))
      if (shapes[id])
        place.addScaledVector(new Vector3(...shapes[id]), amount ?? 0)
    return place
  })
}

function skullPlace(recipe: CharacterRecipe) {
  return bonePlaces(recipe)[HEAD_BONE]!.add(new Vector3(...SKULL))
}

/** Grows a cartoon head about the skull, easing back to the body's own neck. */
function enlarge(
  positions: Float32Array,
  expressions: Map<string, Float32Array>,
  recipe: CharacterRecipe,
) {
  const skull = skullPlace(recipe)
  const point = new Vector3()
  for (let i = 0; i < positions.length; i += 3) {
    point.fromArray(positions, i).sub(skull)
    const ease = MathUtils.smoothstep(point.y, CARTOON.neck, CARTOON.chin)
    const size = 1 + (CARTOON.size - 1) * ease
    point.multiplyScalar(size).add(skull)
    point.y -= CARTOON.drop * ease
    point.toArray(positions, i)
    for (const deltas of expressions.values())
      for (let k = 0; k < 3; k++) deltas[i + k]! *= size
  }
}

/** Skin that every garment above it hides, so it can never show through. */
function covered(hides: CharacterPart['hide'][], limb: Attribute) {
  const within = (value: number, range?: [number, number]) =>
    Boolean(range && value >= range[0] && value <= range[1])
  return (i: number) => {
    const arm = limb.getX(i) * 2
    const leg = limb.getY(i) * 2
    return hides.map((hide) =>
      arm > 0.01 ? within(arm, hide.arm) : leg > 0 && within(leg, hide.leg),
    )
  }
}

function paintFace(
  recipe: CharacterRecipe,
  paint: Attribute,
  i: number,
  base: Color,
  out: Color,
) {
  const { colors, makeup } = recipe
  const tint = (id: string) => new Color(colors[id])
  const lips = base.clone().multiply(new Color('#e08a80'))
  lips.lerp(tint('lips'), makeup)
  out.copy(base)
  out.lerp(new Color('#d2604e'), paint.getZ(i) * (0.1 + makeup * 0.22))
  out.lerp(tint('lids'), paint.getY(i) * makeup * 0.9)
  return out.lerp(lips, paint.getX(i))
}

function readPiece(
  mesh: Mesh,
  part: CharacterPart,
  recipe: CharacterRecipe,
  hides: CharacterPart['hide'][],
): Piece | null {
  const paint = (mesh.material as MeshStandardMaterial).name
  if (paint === 'lash' && recipe.makeup < LASHES_FROM) return null
  const { geometry } = mesh
  const { positions, expressions } = readPositions(mesh, recipe)
  if (ON_HEAD.includes(part.slot) && partGroup(recipe) !== 'human')
    enlarge(positions, expressions, recipe)
  const lift = HAT_LIFT[recipe.parts.head]
  if (lift && part.slot === 'headwear' && part.id !== 'space-helmet')
    for (let i = 1; i < positions.length; i += 3) positions[i]! += lift
  const count = positions.length / 3
  const { skinIndex, skinWeight, _paint, _limb } =
    geometry.attributes as Record<string, Attribute | undefined>
  if (!skinIndex || !skinWeight || !geometry.index)
    throw new Error(`${part.id} is not a character part.`)
  const joints = new Uint16Array(count * 4)
  const weights = new Float32Array(count * 4)
  const colors = new Float32Array(count * 3)
  const base = paintColor(recipe, part, paint)
  const color = base.clone()
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 4; k++) {
      joints[i * 4 + k] = skinIndex.getComponent(i, k)
      weights[i * 4 + k] = skinWeight.getComponent(i, k)
    }
    if (_paint) paintFace(recipe, _paint, i, base, color)
    color.toArray(colors, i * 3)
  }
  let index = [...geometry.index.array]
  if (_limb && hides.length) {
    const hidden = covered(hides, _limb)
    const flags = Array.from({ length: count }, (_, i) => hidden(i))
    const kept: number[] = []
    for (let i = 0; i < index.length; i += 3) {
      const corners = index.slice(i, i + 3)
      if (!hides.some((_, h) => corners.every((corner) => flags[corner]![h])))
        kept.push(...corners)
    }
    index = kept
  }
  return {
    finish: FINISH[paint] ?? 'matte',
    talking: part.slot === 'head',
    positions,
    colors,
    joints,
    weights,
    index,
    expressions,
  }
}

function meshesOf(root: Object3D): Mesh[] {
  const meshes: Mesh[] = []
  root.updateMatrixWorld(true)
  root.traverse((node) => {
    if ((node as Mesh).isMesh) meshes.push(node as Mesh)
  })
  return meshes
}

/** Lays hair that would sink into the cheeks or shoulders over them instead. */
function drape(
  hair: BufferGeometry,
  pieces: Piece[],
  normals: Float32Array[],
  top: number,
) {
  const { position } = hair.attributes as { position: BufferAttribute }
  hair.computeBoundingBox()
  const floor = hair.boundingBox!.min.y - HAIR_REACH
  const skin: number[][] = []
  pieces.forEach(({ finish, positions }, at) => {
    if (finish !== 'matte') return
    for (let i = 0; i < positions.length; i += 3)
      if (positions[i + 1]! > floor && positions[i + 1]! < top)
        skin.push([
          ...positions.subarray(i, i + 3),
          ...normals[at]!.subarray(i, i + 3),
        ])
  })
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    if (y > top) continue
    let nearest: number[] | null = null
    let least = HAIR_REACH ** 2
    for (const at of skin) {
      const gap = (at[0]! - x) ** 2 + (at[1]! - y) ** 2 + (at[2]! - z) ** 2
      if (gap < least) [nearest, least] = [at, gap]
    }
    if (!nearest) continue
    const [px, py, pz, nx, ny, nz] = nearest as [
      number,
      number,
      number,
      number,
      number,
      number,
    ]
    const out = (x - px) * nx + (y - py) * ny + (z - pz) * nz
    const push = HAIR_GAP - out
    if (push > 0)
      position.setXYZ(i, x + nx * push, y + ny * push, z + nz * push)
  }
}

/** Sits a sister studio wig where the skull cap of this head would be. */
function fitWig(
  wig: Object3D,
  cap: Object3D,
  part: CharacterPart,
  recipe: CharacterRecipe,
  pieces: Piece[],
  normals: Float32Array[],
): SkinnedMesh[] {
  const fit = part.wig!
  const box = new Box3()
  const point = new Vector3()
  for (const mesh of meshesOf(cap)) {
    const { positions } = readPositions(mesh, recipe)
    for (let i = 0; i < positions.length; i += 3)
      box.expandByPoint(point.fromArray(positions, i))
  }
  const width = box.max.x - box.min.x
  const skull = skullPlace(recipe)
  const place = new Matrix4()
    .makeTranslation(
      (box.min.x + box.max.x) / 2,
      box.max.y + width * fit.lift,
      (box.min.z + box.max.z) / 2 + width * fit.forward,
    )
    .scale(new Vector3().setScalar(width * fit.scale))
  return meshesOf(wig).map((mesh) => {
    const geometry = mesh.geometry
      .clone()
      .applyMatrix4(place.clone().multiply(mesh.matrixWorld))
    drape(geometry, pieces, normals, skull.y + TEMPLE)
    const { count } = geometry.attributes.position!
    const joints = new Uint16Array(count * 4)
    const weights = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      joints[i * 4] = HEAD_BONE
      weights[i * 4] = 1
    }
    geometry.setAttribute('skinIndex', new BufferAttribute(joints, 4))
    geometry.setAttribute('skinWeight', new BufferAttribute(weights, 4))
    const material = (mesh.material as MeshStandardMaterial).clone()
    material.color = paintColor(recipe, part, 'hair')
    if (fit.plain) material.map = null
    const fitted = new SkinnedMesh(geometry, material)
    fitted.name = 'hair'
    return fitted
  })
}

/** One normal per place, so skin stays smooth where two parts meet. */
function weldedNormals(pieces: Piece[]): Float32Array[] {
  const sums = new Map<string, Vector3>()
  const key = (positions: Float32Array, i: number) =>
    `${Math.round(positions[i * 3]! * WELD)},${Math.round(
      positions[i * 3 + 1]! * WELD,
    )},${Math.round(positions[i * 3 + 2]! * WELD)}`
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()]
  const keys = pieces.map(({ positions }) =>
    Array.from({ length: positions.length / 3 }, (_, i) => key(positions, i)),
  )
  pieces.forEach(({ positions, index }, at) => {
    for (let i = 0; i < index.length; i += 3) {
      const corners = [index[i]!, index[i + 1]!, index[i + 2]!]
      a.fromArray(positions, corners[0]! * 3)
      b.fromArray(positions, corners[1]! * 3).sub(a)
      c.fromArray(positions, corners[2]! * 3).sub(a)
      const normal = b.cross(c)
      for (const corner of corners) {
        const id = keys[at]![corner]!
        const sum = sums.get(id)
        if (sum) sum.add(normal)
        else sums.set(id, normal.clone())
      }
    }
  })
  for (const sum of sums.values()) sum.normalize()
  return pieces.map(({ positions }, at) => {
    const normals = new Float32Array(positions.length)
    keys[at]!.forEach((id, i) => sums.get(id)?.toArray(normals, i * 3))
    return normals
  })
}

function merged(pieces: Piece[], normals: Float32Array[], talking: boolean) {
  const count = pieces.reduce((n, piece) => n + piece.positions.length / 3, 0)
  const geometry = new BufferGeometry()
  const join = (read: (piece: Piece, at: number) => Float32Array, size = 3) => {
    const all = new Float32Array(count * size)
    let offset = 0
    pieces.forEach((piece, at) => {
      const values = read(piece, at)
      all.set(values, offset)
      offset += (piece.positions.length / 3) * size
    })
    return new BufferAttribute(all, size)
  }
  geometry.setAttribute(
    'position',
    join(({ positions }) => positions),
  )
  geometry.setAttribute(
    'normal',
    join((_, at) => normals[at]!),
  )
  geometry.setAttribute(
    'color',
    join(({ colors }) => colors),
  )
  geometry.setAttribute(
    'skinWeight',
    join(({ weights }) => weights, 4),
  )
  const joints = new Uint16Array(count * 4)
  const index: number[] = []
  let offset = 0
  for (const piece of pieces) {
    joints.set(piece.joints, offset * 4)
    for (const corner of piece.index) index.push(corner + offset)
    offset += piece.positions.length / 3
  }
  geometry.setAttribute('skinIndex', new BufferAttribute(joints, 4))
  geometry.setIndex(index)
  if (talking) {
    geometry.morphTargetsRelative = true
    geometry.morphAttributes.position = CHARACTER_EXPRESSIONS.map((name) => {
      const target = join(
        ({ expressions, positions }) =>
          expressions.get(name) ?? new Float32Array(positions.length),
      )
      target.name = name
      return target
    })
  }
  return geometry
}

function buildBones(recipe: CharacterRecipe) {
  const places = bonePlaces(recipe)
  const bones = CHARACTER_BONES.map(({ name }) => {
    const bone = new Bone()
    bone.name = name
    return bone
  })
  CHARACTER_BONES.forEach(({ parent }, i) => {
    const up = CHARACTER_BONES.findIndex(({ name }) => name === parent)
    bones[i]!.position.copy(places[i]!)
    if (up < 0) return
    bones[i]!.position.sub(places[up]!)
    bones[up]!.add(bones[i]!)
  })
  return bones
}

export function wornParts(recipe: CharacterRecipe): CharacterPart[] {
  return PART_SLOTS.flatMap((slot) => characterPart(recipe.parts[slot]) ?? [])
}

/**
 * Turns a recipe into one posable character with the studio's shared joints,
 * its soles on the floor.
 * The body shape is worked into the points, and the face keeps its shapes.
 */
export async function assembleCharacter(
  recipe: CharacterRecipe,
  load: PartLoader,
): Promise<Group> {
  const parts = wornParts(recipe)
  const hides = parts.map(({ hide }) => hide).filter((h) => h.arm || h.leg)
  const files = await Promise.all(parts.map(({ src }) => load(src)))
  const cap = parts.some(({ wig }) => wig) ? await load(CAP.src) : null
  const pieces = parts.flatMap((part, at) =>
    part.wig
      ? []
      : meshesOf(files[at]!).flatMap(
          (mesh) => readPiece(mesh, part, recipe, hides) ?? [],
        ),
  )
  const floor = pieces.reduce(
    (low, { positions }) =>
      positions.reduce(
        (y, value, i) => (i % 3 === 1 ? Math.min(y, value) : y),
        low,
      ),
    Infinity,
  )
  const normals = weldedNormals(pieces)
  const root = new Group()
  root.name = 'character'
  const bones = buildBones(recipe)
  bones[0]!.position.y -= floor
  root.add(bones[0]!)
  root.updateMatrixWorld(true)
  const skeleton = new Skeleton(bones)
  for (const talking of [true, false])
    for (const finish of ['matte', 'gloss', 'glass'] as const) {
      const at = pieces.flatMap((piece, i) =>
        piece.talking === talking && piece.finish === finish ? [i] : [],
      )
      if (!at.length) continue
      const geometry = merged(
        at.map((i) => pieces[i]!),
        at.map((i) => normals[i]!),
        talking,
      )
      const material = MATERIALS[finish]()
      material.name = finish
      const mesh = new SkinnedMesh(geometry, material)
      mesh.name = `${talking ? 'face' : 'body'}-${finish}`
      geometry.translate(0, -floor, 0)
      mesh.bind(skeleton, new Matrix4())
      root.add(mesh)
    }
  for (const mesh of parts.flatMap((part, at) =>
    part.wig ? fitWig(files[at]!, cap!, part, recipe, pieces, normals) : [],
  )) {
    mesh.geometry.translate(0, -floor, 0)
    mesh.bind(skeleton, new Matrix4())
    root.add(mesh)
  }
  return root
}
