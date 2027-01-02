export type GlbAccessor = {
  bufferView?: number
  byteOffset?: number
  componentType: number
  count: number
  type: string
  normalized?: boolean
  min?: number[]
  max?: number[]
  sparse?: {
    count: number
    indices: { bufferView: number; byteOffset?: number; componentType: number }
    values: { bufferView: number; byteOffset?: number }
  }
}

export type GlbBufferView = {
  buffer: number
  byteOffset?: number
  byteLength: number
  byteStride?: number
  target?: number
  extensions?: unknown
}

export type GlbPrimitive = {
  attributes: Record<string, number>
  indices?: number
  material?: number
  mode?: number
  targets?: Record<string, number>[]
  extensions?: Record<string, unknown>
}

export type GlbNode = {
  children?: number[]
  matrix?: number[]
  translation?: [number, number, number]
  rotation?: [number, number, number, number]
  scale?: [number, number, number]
  mesh?: number
  skin?: number
}

export type GlbDocument = {
  asset: { version: string }
  scene?: number
  scenes?: { nodes?: number[] }[]
  nodes?: GlbNode[]
  meshes?: { primitives: GlbPrimitive[] }[]
  skins?: { joints: number[]; inverseBindMatrices?: number }[]
  animations?: { samplers: { input: number; output: number }[] }[]
  materials?: { alphaMode?: string }[]
  images?: { bufferView?: number; uri?: string }[]
  accessors?: GlbAccessor[]
  bufferViews?: GlbBufferView[]
  buffers?: { byteLength: number; uri?: string }[]
  extensionsUsed?: string[]
}

export type Glb = { doc: GlbDocument; bin: Uint8Array }

export class MeshRefusal extends Error {}

export const MAX_WORKSHOP_BYTES = 64 * 1024 * 1024
const JSON_CHUNK = 0x4e4f534a
const BIN_CHUNK = 0x004e4942

const COMPONENT_BYTES: Record<number, number> = {
  5120: 1,
  5121: 1,
  5122: 2,
  5123: 2,
  5125: 4,
  5126: 4,
}
const COMPONENTS: Record<string, number> = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT4: 16,
}

export function parseGlb(bytes: Uint8Array): Glb {
  if (bytes.byteLength > MAX_WORKSHOP_BYTES)
    throw new MeshRefusal('This model is larger than the 64 MB limit.')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (
    bytes.byteLength < 28 ||
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== bytes.byteLength
  )
    throw new MeshRefusal('This file is not a complete GLB model.')
  const jsonBytes = view.getUint32(12, true)
  const binStart = 20 + jsonBytes
  if (
    view.getUint32(16, true) !== JSON_CHUNK ||
    jsonBytes % 4 ||
    binStart + 8 > bytes.byteLength ||
    view.getUint32(binStart + 4, true) !== BIN_CHUNK ||
    binStart + 8 + view.getUint32(binStart, true) !== bytes.byteLength
  )
    throw new MeshRefusal('This file is not a complete GLB model.')
  let doc: GlbDocument
  try {
    doc = JSON.parse(new TextDecoder().decode(bytes.subarray(20, binStart)))
  } catch {
    throw new MeshRefusal('This model has an unreadable description.')
  }
  if (doc?.asset?.version !== '2.0' || !Array.isArray(doc.meshes))
    throw new MeshRefusal('This model holds no mesh.')
  if (
    doc.buffers?.length !== 1 ||
    doc.buffers[0]!.uri !== undefined ||
    doc.images?.some((image) => image.uri !== undefined)
  )
    throw new MeshRefusal('This model depends on files outside itself.')
  const bin = bytes.subarray(binStart + 8)
  for (const item of doc.bufferViews ?? [])
    if (
      item.buffer !== 0 ||
      !count(item.byteLength) ||
      !count(item.byteOffset ?? 0) ||
      (item.byteOffset ?? 0) + item.byteLength > bin.byteLength
    )
      throw new MeshRefusal('This model points outside its own data.')
  return { doc, bin }
}

function count(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0
}

export function buildGlb(
  doc: GlbDocument,
  bin: Uint8Array,
): Uint8Array<ArrayBuffer> {
  const json = new TextEncoder().encode(JSON.stringify(doc))
  const jsonBytes = align(json.byteLength)
  const binBytes = align(bin.byteLength)
  const bytes = new Uint8Array(28 + jsonBytes + binBytes)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, 0x46546c67, true)
  view.setUint32(4, 2, true)
  view.setUint32(8, bytes.byteLength, true)
  view.setUint32(12, jsonBytes, true)
  view.setUint32(16, JSON_CHUNK, true)
  bytes.fill(0x20, 20, 20 + jsonBytes)
  bytes.set(json, 20)
  view.setUint32(20 + jsonBytes, binBytes, true)
  view.setUint32(24 + jsonBytes, BIN_CHUNK, true)
  bytes.set(bin, 28 + jsonBytes)
  return bytes
}

export function align(size: number) {
  return Math.ceil(size / 4) * 4
}

export function viewBytes(glb: Glb, index: number): Uint8Array {
  const view = glb.doc.bufferViews?.[index]
  if (!view) throw new MeshRefusal('This model points at missing data.')
  const start = view.byteOffset ?? 0
  return glb.bin.subarray(start, start + view.byteLength)
}

export function elementBytes(accessor: GlbAccessor) {
  const size =
    (COMPONENT_BYTES[accessor.componentType] ?? 0) *
    (COMPONENTS[accessor.type] ?? 0)
  if (!size)
    throw new MeshRefusal('This model stores its data in an unknown way.')
  return size
}

export function readAccessor(glb: Glb, index: number): Uint8Array {
  const accessor = glb.doc.accessors?.[index]
  if (!accessor || !count(accessor.count))
    throw new MeshRefusal('This model points at missing data.')
  const size = elementBytes(accessor)
  if (accessor.count * size > MAX_WORKSHOP_BYTES * 2)
    throw new MeshRefusal('This model declares more data than it holds.')
  const packed = new Uint8Array(accessor.count * size)
  const copy = (
    from: Uint8Array,
    offset: number,
    stride: number,
    items: number,
    place: (item: number) => number,
  ) => {
    if (items && offset + stride * (items - 1) + size > from.byteLength)
      throw new MeshRefusal('This model points outside its own data.')
    for (let item = 0; item < items; item++) {
      const start = offset + item * stride
      packed.set(from.subarray(start, start + size), place(item) * size)
    }
  }
  if (accessor.bufferView !== undefined) {
    const stride = glb.doc.bufferViews?.[accessor.bufferView]?.byteStride
    copy(
      viewBytes(glb, accessor.bufferView),
      accessor.byteOffset ?? 0,
      stride ?? size,
      accessor.count,
      (item) => item,
    )
  }
  if (accessor.sparse) {
    const { sparse } = accessor
    const slots = readIntegers(
      viewBytes(glb, sparse.indices.bufferView),
      sparse.indices.byteOffset ?? 0,
      sparse.indices.componentType,
      sparse.count,
    )
    if (slots.some((slot) => slot >= accessor.count))
      throw new MeshRefusal('This model points outside its own data.')
    copy(
      viewBytes(glb, sparse.values.bufferView),
      sparse.values.byteOffset ?? 0,
      size,
      sparse.count,
      (item) => slots[item]!,
    )
  }
  return packed
}

function readIntegers(
  bytes: Uint8Array,
  offset: number,
  componentType: number,
  items: number,
): Uint32Array {
  const size = COMPONENT_BYTES[componentType]
  if (
    ![5121, 5123, 5125].includes(componentType) ||
    !size ||
    !count(items) ||
    offset + items * size > bytes.byteLength
  )
    throw new MeshRefusal('This model points outside its own data.')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const result = new Uint32Array(items)
  for (let item = 0; item < items; item++) {
    const at = offset + item * size
    result[item] =
      size === 1
        ? view.getUint8(at)
        : size === 2
          ? view.getUint16(at, true)
          : view.getUint32(at, true)
  }
  return result
}

export function readIndices(glb: Glb, index: number): Uint32Array {
  const accessor = glb.doc.accessors?.[index]
  if (accessor?.type !== 'SCALAR')
    throw new MeshRefusal('This model points at missing data.')
  return readIntegers(
    readAccessor(glb, index),
    0,
    accessor.componentType,
    accessor.count,
  )
}

export function readNumbers(glb: Glb, index: number): Float64Array {
  return decodeNumbers(glb.doc.accessors![index]!, readAccessor(glb, index))
}

export function decodeNumbers(
  accessor: GlbAccessor,
  bytes: Uint8Array,
): Float64Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const size = COMPONENT_BYTES[accessor.componentType]!
  const values = new Float64Array(bytes.byteLength / size)
  const scale = accessor.normalized
    ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[accessor.componentType]
    : undefined
  for (let index = 0; index < values.length; index++) {
    const at = index * size
    const raw =
      accessor.componentType === 5126
        ? view.getFloat32(at, true)
        : accessor.componentType === 5125
          ? view.getUint32(at, true)
          : accessor.componentType === 5123
            ? view.getUint16(at, true)
            : accessor.componentType === 5122
              ? view.getInt16(at, true)
              : accessor.componentType === 5121
                ? view.getUint8(at)
                : view.getInt8(at)
    values[index] = scale ? Math.max(raw / scale, -1) : raw
  }
  return values
}
