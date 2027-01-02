import { Matrix4, Quaternion, Vector3 } from 'three'
import {
  MeshRefusal,
  align,
  buildGlb,
  decodeNumbers,
  elementBytes,
  parseGlb,
  readAccessor,
  readIndices,
  readNumbers,
  viewBytes,
  type Glb,
  type GlbAccessor,
  type GlbBufferView,
  type GlbDocument,
  type GlbPrimitive,
} from '@/utils/meshGlb'
import { patchHoles } from '@/utils/meshHoles'
import { slimPart } from '@/utils/meshSlim'

export { MeshRefusal }

export type MeshReport = {
  triangles: number
  vertices: number
  primitives: number
  repeatedVertices: number
  unusedVertices: number
  repeatedTriangles: number
  flatTriangles: number
  brokenNormals: number
  primitivesWithoutNormals: number
  openEdges: number
  size: [number, number, number]
  materials: number
  textures: number
  joints: number
  skinnedPrimitives: number
  unweightedVertices: number
  unbalancedVertices: number
  morphTargets: number
  animations: number
}

export type MeshChanges = {
  repeatedVertices: number
  unusedVertices: number
  repeatedTriangles: number
  flatTriangles: number
  rebuiltNormals: number
  flatTrianglesKept: number
  brokenNormalsKept: number
}

export type MeshProof = {
  trianglesChecked: number
  trianglesRemoved: number
  trianglesAdded: number
  normalsRebuilt: number
  joints: number
  animations: number
  textures: number
}

export type MeshRepair = {
  bytes: Uint8Array<ArrayBuffer> | null
  changes: MeshChanges
  proof: MeshProof | null
}

export type MeshFill = {
  bytes: Uint8Array<ArrayBuffer> | null
  holesFilled: number
  openingsLeft: number
  trianglesAdded: number
}

export type MeshSlim = { bytes: Uint8Array<ArrayBuffer>; drift: number }

export const MAX_WORKSHOP_TRIANGLES = 500_000
const MAX_SLIM_DRIFT = 0.003
const LAYER_GAP = 0.004
const FAILED_CHECK = 'The repaired copy failed its own check.'

const REWRITABLE_EXTENSIONS =
  /^(KHR_materials_\w+|KHR_texture_\w+|KHR_lights_punctual|KHR_mesh_quantization|EXT_texture_(webp|avif)|VRM|VRMC_(vrm|springBone|materials_mtoon|node_constraint)\w*)$/

type Stream = { key: string; index: number; size: number; bytes: Uint8Array }

type Cluster = {
  primitives: GlbPrimitive[]
  streams: Stream[]
  vertices: number
  positions: Float64Array
  normals: Float64Array | null
  canMove: boolean
}

type RestPart = { primitive: GlbPrimitive; points: Float64Array }

type Corners = { indices: Uint32Array; blended: boolean }

function primitivesOf(doc: GlbDocument) {
  return (doc.meshes ?? []).flatMap((mesh) => mesh.primitives)
}

function streamKeys(primitive: GlbPrimitive): [string, number][] {
  return [
    ...Object.entries(primitive.attributes),
    ...(primitive.targets ?? []).flatMap((target, slot) =>
      Object.entries(target).map(([name, index]): [string, number] => [
        `${slot}:${name}`,
        index,
      ]),
    ),
  ]
}

function clustersOf(glb: Glb): Cluster[] {
  const groups = new Map<string, GlbPrimitive[]>()
  for (const primitive of primitivesOf(glb.doc)) {
    const key = JSON.stringify(streamKeys(primitive))
    groups.set(key, [...(groups.get(key) ?? []), primitive])
  }
  return [...groups.values()].map((primitives) => {
    const first = primitives[0]!
    const position = first.attributes.POSITION
    if (
      position === undefined ||
      glb.doc.accessors?.[position]?.type !== 'VEC3'
    )
      throw new MeshRefusal('This model has a part with no shape.')
    const vertices = glb.doc.accessors[position]!.count
    const streams = streamKeys(first).map(([key, index]) => {
      const bytes = readAccessor(glb, index)
      const size = elementBytes(glb.doc.accessors![index]!)
      if (bytes.byteLength !== size * vertices)
        throw new MeshRefusal('This model has parts that do not line up.')
      return { key, index, size, bytes }
    })
    const positions = readNumbers(glb, position)
    if (!positions.every(Number.isFinite))
      throw new MeshRefusal('This model has points with no real position.')
    const normal = first.attributes.NORMAL
    return {
      primitives,
      streams,
      vertices,
      positions,
      normals: normal === undefined ? null : readNumbers(glb, normal),
      canMove: 'JOINTS_0' in first.attributes || Boolean(first.targets?.length),
    }
  })
}

function cornersOf(glb: Glb, cluster: Cluster, primitive: GlbPrimitive) {
  if ((primitive.mode ?? 4) !== 4) return null
  const indices =
    primitive.indices === undefined
      ? Uint32Array.from({ length: cluster.vertices }, (_, index) => index)
      : readIndices(glb, primitive.indices)
  if (indices.length % 3 || indices.some((index) => index >= cluster.vertices))
    throw new MeshRefusal('This model has an incomplete triangle list.')
  const material = glb.doc.materials?.[primitive.material ?? -1]
  return { indices, blended: material?.alphaMode === 'BLEND' }
}

function firstMatches(vertices: number, streams: Stream[]): Uint32Array {
  const buckets = new Map<number, number[]>()
  const first = new Uint32Array(vertices)
  const same = (left: number, right: number) =>
    streams.every(({ bytes, size }) => {
      for (let byte = 0; byte < size; byte++)
        if (bytes[left * size + byte] !== bytes[right * size + byte])
          return false
      return true
    })
  for (let vertex = 0; vertex < vertices; vertex++) {
    let hash = 2166136261
    for (const { bytes, size } of streams)
      for (let at = vertex * size; at < (vertex + 1) * size; at++)
        hash = Math.imul(hash ^ bytes[at]!, 16777619)
    const bucket = buckets.get(hash)
    const match = bucket?.find((candidate) => same(candidate, vertex))
    first[vertex] = match ?? vertex
    if (match !== undefined) continue
    if (bucket) bucket.push(vertex)
    else buckets.set(hash, [vertex])
  }
  return first
}

function moving(streams: Stream[]) {
  return streams.filter(({ key }) =>
    /^(\d+:)?POSITION$|^JOINTS_|^WEIGHTS_/.test(key),
  )
}

function faceNormal(positions: Float64Array, a: number, b: number, c: number) {
  const point = (vertex: number, axis: number) => positions[vertex * 3 + axis]!
  const [ux, uy, uz, vx, vy, vz] = [
    point(b, 0) - point(a, 0),
    point(b, 1) - point(a, 1),
    point(b, 2) - point(a, 2),
    point(c, 0) - point(a, 0),
    point(c, 1) - point(a, 1),
    point(c, 2) - point(a, 2),
  ] as const
  return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const
}

function isFlat(positions: Float64Array, a: number, b: number, c: number) {
  return !(Math.hypot(...faceNormal(positions, a, b, c)) > 0)
}

function isBroken(normals: Float64Array, vertex: number) {
  return !(
    Math.hypot(
      normals[vertex * 3]!,
      normals[vertex * 3 + 1]!,
      normals[vertex * 3 + 2]!,
    ) > 0
  )
}

function survey(cluster: Cluster, parts: Corners[]) {
  const same = firstMatches(cluster.vertices, cluster.streams)
  const movesAs = firstMatches(cluster.vertices, moving(cluster.streams))
  const plans = parts.map(({ indices, blended }) => {
    const seen = new Set<string>()
    const flat: number[] = []
    const closed: number[] = []
    const repeated: number[] = []
    for (let at = 0; at < indices.length; at += 3) {
      const [a, b, c] = [indices[at]!, indices[at + 1]!, indices[at + 2]!]
      if (isFlat(cluster.positions, a, b, c)) {
        flat.push(at)
        const stuck =
          movesAs[a] === movesAs[b] ||
          movesAs[b] === movesAs[c] ||
          movesAs[c] === movesAs[a]
        if (stuck || !cluster.canMove) closed.push(at)
        continue
      }
      const corners = [same[a]!, same[b]!, same[c]!]
      const lead = corners.indexOf(Math.min(...corners))
      const key = [0, 1, 2].map((step) => corners[(lead + step) % 3]).join()
      if (!blended && seen.has(key)) repeated.push(at)
      seen.add(key)
    }
    return { flat, closed, repeated }
  })
  return { same, plans }
}

export function inspectMesh(bytes: Uint8Array): MeshReport {
  return inspectGlb(parseGlb(bytes))
}

function inspectGlb(glb: Glb): MeshReport {
  const { doc } = glb
  const report: MeshReport = {
    triangles: 0,
    vertices: 0,
    primitives: 0,
    repeatedVertices: 0,
    unusedVertices: 0,
    repeatedTriangles: 0,
    flatTriangles: 0,
    brokenNormals: 0,
    primitivesWithoutNormals: 0,
    openEdges: 0,
    size: restSize(glb),
    materials: doc.materials?.length ?? 0,
    textures: doc.images?.length ?? 0,
    joints: new Set((doc.skins ?? []).flatMap((skin) => skin.joints)).size,
    skinnedPrimitives: 0,
    unweightedVertices: 0,
    unbalancedVertices: 0,
    morphTargets: 0,
    animations: doc.animations?.length ?? 0,
  }
  for (const cluster of clustersOf(glb)) {
    const parts = cluster.primitives
      .map((primitive) => cornersOf(glb, cluster, primitive))
      .filter((part) => part !== null)
    report.primitives += cluster.primitives.length
    report.vertices += cluster.vertices
    report.triangles += parts.reduce(
      (total, part) => total + part.indices.length / 3,
      0,
    )
    if (report.triangles > MAX_WORKSHOP_TRIANGLES)
      throw new MeshRefusal(
        `This model is over the ${MAX_WORKSHOP_TRIANGLES.toLocaleString('en-US')} triangle limit.`,
      )
    const { same, plans } = survey(cluster, parts)
    for (const plan of plans) {
      report.flatTriangles += plan.flat.length
      report.repeatedTriangles += plan.repeated.length
    }
    const used = new Uint8Array(cluster.vertices)
    for (const part of parts) for (const index of part.indices) used[index] = 1
    for (let vertex = 0; vertex < cluster.vertices; vertex++) {
      if (same[vertex] !== vertex) report.repeatedVertices++
      else if (parts.length === cluster.primitives.length && !used[vertex])
        report.unusedVertices++
      if (cluster.normals && isBroken(cluster.normals, vertex))
        report.brokenNormals++
    }
    if (!cluster.normals)
      report.primitivesWithoutNormals += cluster.primitives.length
    report.morphTargets += cluster.primitives.reduce(
      (total, primitive) => total + (primitive.targets?.length ?? 0),
      0,
    )
    weigh(glb, cluster, report)
    report.openEdges += openEdges(cluster, parts)
  }
  if (!report.triangles) throw new MeshRefusal('This model holds no triangles.')
  return report
}

function weigh(glb: Glb, cluster: Cluster, report: MeshReport) {
  const sets = Object.entries(cluster.primitives[0]!.attributes).filter(
    ([name]) => name.startsWith('WEIGHTS_'),
  )
  if (!sets.length) return
  report.skinnedPrimitives += cluster.primitives.length
  const totals = new Float64Array(cluster.vertices)
  for (const [, index] of sets)
    readNumbers(glb, index).forEach(
      (weight, slot) => (totals[slot >> 2]! += weight),
    )
  for (const total of totals) {
    if (!(total > 0)) report.unweightedVertices++
    else if (Math.abs(total - 1) > 0.01) report.unbalancedVertices++
  }
}

function openEdges(cluster: Cluster, parts: Corners[]) {
  const place = firstMatches(
    cluster.vertices,
    cluster.streams.filter(({ key }) => key === 'POSITION'),
  )
  const faces = new Map<number, number>()
  for (const { indices } of parts)
    for (let at = 0; at < indices.length; at += 3)
      for (let side = 0; side < 3; side++) {
        const from = place[indices[at + side]!]!
        const to = place[indices[at + ((side + 1) % 3)]!]!
        if (from === to) continue
        const edge = Math.min(from, to) * cluster.vertices + Math.max(from, to)
        faces.set(edge, (faces.get(edge) ?? 0) + 1)
      }
  let open = 0
  for (const total of faces.values()) if (total === 1) open++
  return open
}

function restParts(glb: Glb): RestPart[] {
  const { doc } = glb
  const nodes = doc.nodes ?? []
  const world: Matrix4[] = []
  const place = (index: number, parent: Matrix4, depth: number) => {
    const node = nodes[index]
    if (!node || depth > nodes.length)
      throw new MeshRefusal('This model has a broken part list.')
    const local = node.matrix
      ? new Matrix4().fromArray(node.matrix)
      : new Matrix4().compose(
          new Vector3(...(node.translation ?? [0, 0, 0])),
          new Quaternion(...(node.rotation ?? [0, 0, 0, 1])),
          new Vector3(...(node.scale ?? [1, 1, 1])),
        )
    world[index] = parent.clone().multiply(local)
    for (const child of node.children ?? [])
      place(child, world[index]!, depth + 1)
  }
  const scene = doc.scenes?.[doc.scene ?? 0]
  for (const root of scene?.nodes ?? []) place(root, new Matrix4(), 0)
  const parts: RestPart[] = []
  const point = new Vector3()
  const moved = new Vector3()
  nodes.forEach((node, index) => {
    if (node.mesh === undefined || !world[index]) return
    const skin = node.skin === undefined ? undefined : doc.skins?.[node.skin]
    const binds =
      skin?.inverseBindMatrices === undefined
        ? null
        : readNumbers(glb, skin.inverseBindMatrices)
    const bones = skin?.joints.map((joint, slot) => {
      const bone = (world[joint] ?? new Matrix4()).clone()
      return binds
        ? bone.multiply(new Matrix4().fromArray(binds, slot * 16))
        : bone
    })
    for (const primitive of doc.meshes![node.mesh]?.primitives ?? []) {
      const positions = readNumbers(glb, primitive.attributes.POSITION!)
      const joints =
        bones && primitive.attributes.JOINTS_0 !== undefined
          ? readNumbers(glb, primitive.attributes.JOINTS_0)
          : null
      const weights =
        joints && primitive.attributes.WEIGHTS_0 !== undefined
          ? readNumbers(glb, primitive.attributes.WEIGHTS_0)
          : null
      const points = new Float64Array(positions.length)
      parts.push({ primitive, points })
      for (let at = 0; at < positions.length; at += 3) {
        point.fromArray(positions as unknown as number[], at)
        if (joints && weights) {
          const sum = new Vector3()
          let total = 0
          for (let slot = 0; slot < 4; slot++) {
            const weight = weights[(at / 3) * 4 + slot]!
            const bone = bones![joints[(at / 3) * 4 + slot]!]
            if (!weight || !bone) continue
            total += weight
            sum.addScaledVector(moved.copy(point).applyMatrix4(bone), weight)
          }
          if (total) point.copy(sum.divideScalar(total))
        } else point.applyMatrix4(world[index]!)
        point.toArray(points, at)
      }
    }
  })
  return parts
}

function restSize(glb: Glb): [number, number, number] {
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (const { points } of restParts(glb))
    points.forEach((value, at) => {
      low[at % 3] = Math.min(low[at % 3]!, value)
      high[at % 3] = Math.max(high[at % 3]!, value)
    })
  const [x, y, z] = high.map((value, axis) => value - low[axis]!)
  return Number.isFinite(x) ? [x!, y!, z!] : [0, 0, 0]
}

function assertRewritable(doc: GlbDocument) {
  const foreign = (doc.extensionsUsed ?? []).find(
    (name) => !REWRITABLE_EXTENSIONS.test(name),
  )
  if (foreign)
    throw new MeshRefusal(
      `This model uses ${foreign}, which a repair could damage.`,
    )
  const { accessors, bufferViews, images, ...rest } = doc
  const hidden = JSON.stringify([
    rest,
    (images ?? []).map(({ bufferView: _view, ...image }) => image),
  ]).includes('"bufferView"')
  if (
    hidden ||
    !accessors?.length ||
    bufferViews?.some((view) => view.extensions)
  )
    throw new MeshRefusal(
      'This model is packed in a way a repair could damage.',
    )
}

type Edit = (
  cluster: Cluster,
  corners: Corners[],
) => { streams: Stream[]; lists: number[][] } | null

function rewrite(glb: Glb, edit: Edit): Uint8Array<ArrayBuffer> | null {
  assertRewritable(glb.doc)
  const doc = structuredClone(glb.doc)
  const fresh = new Map<number, Uint8Array>()
  const clusters = clustersOf(glb)
  const targets = clustersOf({ doc, bin: glb.bin })
  const readers = countReaders(glb.doc, clusters)
  const write = (index: number, bytes: Uint8Array, count: number) => {
    if (readers.get(index)!.size > 1)
      throw new MeshRefusal(
        'Two parts of this model share the same data, so a repair could damage one.',
      )
    fresh.set(index, bytes)
    const accessor = doc.accessors![index]!
    accessor.count = count
    if (accessor.min || accessor.max)
      Object.assign(accessor, limits(accessor, bytes))
  }

  clusters.forEach((cluster, slot) => {
    const corners = cluster.primitives
      .map((primitive) => cornersOf(glb, cluster, primitive))
      .filter((part) => part !== null)
    if (corners.length < cluster.primitives.length) return
    const change = edit(cluster, corners)
    if (!change) return
    const { streams, lists } = change
    if (lists.some((list) => !list.length))
      throw new MeshRefusal('A repair would empty one part of this model.')
    const used = new Set<number>()
    for (const list of lists) for (const vertex of list) used.add(vertex)
    const kept = [...used].sort((a, b) => a - b)
    const order = new Map(kept.map((vertex, position) => [vertex, position]))
    for (const { index, size, bytes } of streams) {
      const packed = new Uint8Array(kept.length * size)
      kept.forEach((vertex, position) =>
        packed.set(
          bytes.subarray(vertex * size, (vertex + 1) * size),
          position * size,
        ),
      )
      write(index, packed, kept.length)
    }
    lists.forEach((list, index) => {
      const primitive = targets[slot]!.primitives[index]!
      if (primitive.indices === undefined) {
        primitive.indices =
          doc.accessors!.push({
            componentType: kept.length < 65535 ? 5123 : 5125,
            count: 0,
            type: 'SCALAR',
          }) - 1
        readers.set(primitive.indices, new Set(['new']))
      }
      const { componentType } = doc.accessors![primitive.indices]!
      const mapped = list.map((vertex) => order.get(vertex)!)
      const bytes = new Uint8Array(
        componentType === 5121
          ? Uint8Array.from(mapped).buffer
          : componentType === 5123
            ? Uint16Array.from(mapped).buffer
            : Uint32Array.from(mapped).buffer,
      )
      write(primitive.indices, bytes, mapped.length)
    })
  })
  return fresh.size ? pack(glb, doc, fresh) : null
}

export function repairMesh(source: Uint8Array): MeshRepair {
  const glb = parseGlb(source)
  inspectGlb(glb)
  const changes: MeshChanges = {
    repeatedVertices: 0,
    unusedVertices: 0,
    repeatedTriangles: 0,
    flatTriangles: 0,
    rebuiltNormals: 0,
    flatTrianglesKept: 0,
    brokenNormalsKept: 0,
  }
  const bytes = rewrite(glb, (cluster, corners) => {
    const normals = rebuildNormals(glb, cluster, corners)
    const streams = cluster.streams.map((stream) =>
      stream.key === 'NORMAL' && normals.bytes
        ? { ...stream, bytes: normals.bytes }
        : stream,
    )
    const { plans } = survey(cluster, corners)
    const same = firstMatches(cluster.vertices, streams)
    const used = new Set<number>()
    const kept = new Set<number>()
    const lists = corners.map(({ indices }, part) => {
      const { closed, repeated, flat } = plans[part]!
      const removed = new Set([...closed, ...repeated])
      changes.flatTriangles += closed.length
      changes.flatTrianglesKept += flat.length - closed.length
      changes.repeatedTriangles += repeated.length
      const list: number[] = []
      indices.forEach((index, corner) => {
        used.add(index)
        if (removed.has(corner - (corner % 3))) return
        list.push(same[index]!)
        kept.add(same[index]!)
      })
      return list
    })
    changes.brokenNormalsKept += normals.kept
    changes.rebuiltNormals += normals.rebuilt
    changes.unusedVertices += cluster.vertices - used.size
    changes.repeatedVertices += used.size - kept.size
    const trimmed = plans.some(
      ({ closed, repeated }) => closed.length || repeated.length,
    )
    return trimmed || normals.rebuilt || kept.size < cluster.vertices
      ? { streams, lists }
      : null
  })
  if (!bytes) return { bytes, changes, proof: null }
  const proof = proveRepair(source, bytes)
  const removed = changes.flatTriangles + changes.repeatedTriangles
  if (
    proof.trianglesRemoved !== removed ||
    proof.normalsRebuilt > changes.rebuiltNormals
  )
    throw new MeshRefusal(FAILED_CHECK)
  return { bytes, changes, proof }
}

export function fillMeshHoles(source: Uint8Array): MeshFill {
  const glb = parseGlb(source)
  inspectGlb(glb)
  const clusters = clustersOf(glb)
  const placed = restParts(glb)
  const parts = placed.flatMap(({ primitive, points }, slot) => {
    const cluster = clusters.find(({ primitives }) =>
      primitives.includes(primitive),
    )!
    const corners = cornersOf(glb, cluster, primitive)
    if (!corners) return []
    return [
      {
        points,
        triangles: corners.indices,
        look: firstMatches(
          cluster.vertices,
          cluster.streams.filter(({ key }) => !/NORMAL$|TANGENT$/.test(key)),
        ),
        fillable:
          !corners.blended &&
          placed.findIndex((other) => other.primitive === primitive) === slot,
        primitive,
      },
    ]
  })
  const { patches, filled, left } = patchHoles(parts)
  const added = patches.reduce((total, patch) => total + patch.length / 3, 0)
  const bytes = rewrite(glb, (cluster, corners) => {
    const extra = cluster.primitives.map(
      (primitive) =>
        patches[parts.findIndex((part) => part.primitive === primitive)] ?? [],
    )
    if (!extra.some((patch) => patch.length)) return null
    return {
      streams: cluster.streams,
      lists: corners.map(({ indices }, part) => [...indices, ...extra[part]!]),
    }
  })
  if (bytes && proveRepair(source, bytes, added).trianglesAdded !== added)
    throw new MeshRefusal(FAILED_CHECK)
  return {
    bytes,
    holesFilled: filled,
    openingsLeft: left,
    trianglesAdded: added,
  }
}

export async function slimMesh(
  source: Uint8Array,
  share: number,
): Promise<MeshSlim> {
  const glb = parseGlb(source)
  const before = inspectGlb(glb)
  const size = Math.hypot(...before.size)
  const reach = size * MAX_SLIM_DRIFT
  const clusters = clustersOf(glb)
  const crowded = crowdedPlaces(glb, clusters, size * LAYER_GAP)
  const scales = partScales(glb)
  const lists = new Map<GlbPrimitive, number[]>()
  let drift = 0
  for (const [slot, cluster] of clusters.entries()) {
    const numbers = new Map(
      cluster.streams.map(({ key, index }) => [key, readNumbers(glb, index)]),
    )
    const same = firstMatches(cluster.vertices, cluster.streams)
    for (const primitive of cluster.primitives) {
      const corners = cornersOf(glb, cluster, primitive)
      if (!corners) continue
      const scale = scales.get(primitive) ?? 1
      const slimmed = await slimPart({
        triangles: corners.indices.map((index) => same[index]!),
        vertices: cluster.vertices,
        numbers,
        pinned: crowded[slot]!,
        share,
        reach: reach / scale,
      })
      lists.set(primitive, slimmed.triangles)
      drift = Math.max(drift, slimmed.drift * scale)
    }
  }
  const bytes = rewrite(glb, (cluster) => ({
    streams: cluster.streams,
    lists: cluster.primitives.map((primitive) => lists.get(primitive)!),
  }))
  if (!bytes) throw new MeshRefusal(FAILED_CHECK)
  const after = proveSlim(source, bytes)
  if (after.triangles > before.triangles * 0.95)
    throw new MeshRefusal(
      'This model cannot be slimmed further without changing its shape.',
    )
  return { bytes, drift: drift / size }
}

function partScales(glb: Glb) {
  const scales = new Map<GlbPrimitive, number>()
  for (const { primitive, points } of restParts(glb)) {
    const local = spread(readNumbers(glb, primitive.attributes.POSITION!))
    if (!scales.has(primitive))
      scales.set(primitive, local ? spread(points) / local || 1 : 1)
  }
  return scales
}

function spread(points: Float64Array) {
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  points.forEach((value, at) => {
    low[at % 3] = Math.min(low[at % 3]!, value)
    high[at % 3] = Math.max(high[at % 3]!, value)
  })
  return Math.hypot(...high.map((value, axis) => value - low[axis]!))
}

function crowdedPlaces(
  glb: Glb,
  clusters: Cluster[],
  reach: number,
): Uint8Array[] {
  const crowded = clusters.map(({ vertices }) => new Uint8Array(vertices))
  const cells = new Map<
    string,
    { slot: number; vertex: number; part: number }[]
  >()
  const points: { at: number[]; slot: number; vertex: number; part: number }[] =
    []
  restParts(glb).forEach(({ primitive, points: placed }, part) => {
    const slot = clusters.findIndex(({ primitives }) =>
      primitives.includes(primitive),
    )
    const corners = cornersOf(glb, clusters[slot]!, primitive)
    for (const vertex of new Set(corners?.indices ?? []))
      points.push({
        at: [...placed.subarray(vertex * 3, vertex * 3 + 3)],
        slot,
        vertex,
        part,
      })
  })
  for (const { at, ...owner } of points) {
    const cell = at.map((value) => Math.floor(value / reach)).join()
    const known = cells.get(cell)
    if (known) known.push(owner)
    else cells.set(cell, [owner])
  }
  for (const { at, slot, vertex, part } of points) {
    const [x, y, z] = at.map((value) => Math.floor(value / reach))
    for (let dx = -1; dx <= 1 && !crowded[slot]![vertex]; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++)
          if (
            cells
              .get(`${x! + dx},${y! + dy},${z! + dz}`)
              ?.some((other) => other.part !== part)
          )
            crowded[slot]![vertex] = 1
  }
  return crowded
}

function countReaders(doc: GlbDocument, clusters: Cluster[]) {
  const readers = new Map<number, Set<string>>()
  const note = (index: number | undefined, reader: string) => {
    if (index === undefined) return
    readers.set(index, (readers.get(index) ?? new Set()).add(reader))
  }
  clusters.forEach((cluster, slot) => {
    for (const { index } of cluster.streams) note(index, `cluster ${slot}`)
    cluster.primitives.forEach((primitive, part) =>
      note(primitive.indices, `corners ${slot} ${part}`),
    )
  })
  doc.skins?.forEach((skin) => note(skin.inverseBindMatrices, 'rig'))
  doc.animations?.forEach((animation) =>
    animation.samplers.forEach((sampler) => {
      note(sampler.input, 'animation')
      note(sampler.output, 'animation')
    }),
  )
  return readers
}

function rebuildNormals(glb: Glb, cluster: Cluster, parts: Corners[]) {
  const stream = cluster.streams.find(({ key }) => key === 'NORMAL')
  const { normals, positions } = cluster
  const result = { bytes: null as Uint8Array | null, rebuilt: 0, kept: 0 }
  if (!stream || !normals) return result
  const broken = new Map<number, [number, number, number]>()
  for (let vertex = 0; vertex < cluster.vertices; vertex++)
    if (isBroken(normals, vertex)) broken.set(vertex, [0, 0, 0])
  if (!broken.size) return result
  const place = firstMatches(
    cluster.vertices,
    cluster.streams.filter(({ key }) => key === 'POSITION'),
  )
  const around = new Map<number, [number, number, number]>()
  for (const vertex of broken.keys()) around.set(place[vertex]!, [0, 0, 0])
  const add = (sum: number[] | undefined, normal: readonly number[]) =>
    sum && normal.forEach((value, axis) => (sum[axis]! += value))
  for (const { indices } of parts)
    for (let at = 0; at < indices.length; at += 3) {
      const corners = [indices[at]!, indices[at + 1]!, indices[at + 2]!]
      const normal = faceNormal(
        positions,
        corners[0]!,
        corners[1]!,
        corners[2]!,
      )
      for (const corner of corners) {
        add(broken.get(corner), normal)
        add(around.get(place[corner]!), normal)
      }
    }
  const floats = glb.doc.accessors![stream.index]!.componentType === 5126
  const bytes = stream.bytes.slice()
  const view = new DataView(bytes.buffer)
  for (const [vertex, own] of broken) {
    const sum = Math.hypot(...own) > 0 ? own : around.get(place[vertex]!)!
    const length = Math.hypot(...sum)
    if (!floats || !(length > 0)) {
      result.kept++
      continue
    }
    sum.forEach((value, axis) =>
      view.setFloat32(vertex * 12 + axis * 4, value / length, true),
    )
    result.rebuilt++
  }
  if (result.rebuilt) result.bytes = bytes
  return result
}

function limits(accessor: GlbAccessor, bytes: Uint8Array) {
  const values = decodeNumbers({ ...accessor, normalized: false }, bytes)
  const width = values.length / accessor.count
  const min = Array<number>(width).fill(Infinity)
  const max = Array<number>(width).fill(-Infinity)
  values.forEach((value, index) => {
    const axis = index % width
    min[axis] = Math.min(min[axis]!, value)
    max[axis] = Math.max(max[axis]!, value)
  })
  return { min, max }
}

function pack(glb: Glb, doc: GlbDocument, fresh: Map<number, Uint8Array>) {
  const views: GlbBufferView[] = []
  const chunks: Uint8Array[] = []
  const moved = new Map<number, number>()
  let length = 0
  const push = (view: Omit<GlbBufferView, 'byteOffset'>, bytes: Uint8Array) => {
    views.push({ ...view, byteOffset: length, byteLength: bytes.byteLength })
    chunks.push(bytes)
    length += align(bytes.byteLength)
    return views.length - 1
  }
  const keep = (index: number) => {
    const known = moved.get(index)
    if (known !== undefined) return known
    const next = push(doc.bufferViews![index]!, viewBytes(glb, index))
    moved.set(index, next)
    return next
  }
  const corners = new Set(
    primitivesOf(doc).map((primitive) => primitive.indices),
  )
  doc.accessors!.forEach((accessor, index) => {
    const bytes = fresh.get(index)
    if (!bytes) {
      if (accessor.bufferView !== undefined)
        accessor.bufferView = keep(accessor.bufferView)
      if (accessor.sparse) {
        const { indices, values } = accessor.sparse
        indices.bufferView = keep(indices.bufferView)
        values.bufferView = keep(values.bufferView)
      }
      return
    }
    delete accessor.byteOffset
    delete accessor.sparse
    if (corners.has(index)) {
      accessor.bufferView = push(
        { buffer: 0, byteLength: 0, target: 34963 },
        bytes,
      )
      return
    }
    const size = elementBytes(accessor)
    const stride = align(size)
    const spaced = new Uint8Array(accessor.count * stride)
    for (let item = 0; item < accessor.count; item++)
      spaced.set(bytes.subarray(item * size, (item + 1) * size), item * stride)
    accessor.bufferView = push(
      {
        buffer: 0,
        byteLength: 0,
        target: 34962,
        ...(stride === size ? {} : { byteStride: stride }),
      },
      spaced,
    )
  })
  for (const image of doc.images ?? [])
    if (image.bufferView !== undefined)
      image.bufferView = keep(image.bufferView)
  const bin = new Uint8Array(length)
  views.forEach((view, index) => bin.set(chunks[index]!, view.byteOffset))
  doc.bufferViews = views
  doc.buffers![0]!.byteLength = length
  return buildGlb(doc, bin)
}

function frame(doc: GlbDocument) {
  const {
    accessors: _accessors,
    bufferViews: _views,
    buffers: _buffers,
    images,
    meshes,
    ...rest
  } = doc
  return JSON.stringify([
    rest,
    images?.map(({ bufferView: _view, ...image }) => image),
    meshes?.map(({ primitives, ...mesh }) => [
      mesh,
      primitives.map(({ indices: _indices, ...primitive }) => primitive),
    ]),
  ])
}

function fail(): never {
  throw new MeshRefusal(FAILED_CHECK)
}

function proveSurroundings(source: Glb, copy: Glb) {
  if (frame(source.doc) !== frame(copy.doc)) fail()
  source.doc.images?.forEach((image, index) => {
    const other = copy.doc.images![index]!
    if (
      (image.bufferView === undefined) !== (other.bufferView === undefined) ||
      (image.bufferView !== undefined &&
        !equal(
          viewBytes(source, image.bufferView),
          viewBytes(copy, other.bufferView!),
        ))
    )
      fail()
  })
  const untouched = [
    ...(source.doc.skins ?? []).map((skin) => skin.inverseBindMatrices),
    ...(source.doc.animations ?? []).flatMap((animation) =>
      animation.samplers.flatMap(({ input, output }) => [input, output]),
    ),
  ]
  for (const index of untouched)
    if (
      index !== undefined &&
      (layout(source, index) !== layout(copy, index) ||
        !equal(readAccessor(source, index), readAccessor(copy, index)))
    )
      fail()
}

function knownVertices(source: Cluster, copy: Cluster): boolean[] {
  const both = source.streams.map((stream, place) => {
    const bytes = new Uint8Array(
      stream.bytes.length + copy.streams[place]!.bytes.length,
    )
    bytes.set(stream.bytes)
    bytes.set(copy.streams[place]!.bytes, stream.bytes.length)
    return { ...stream, bytes }
  })
  const first = firstMatches(source.vertices + copy.vertices, both)
  return [...first.subarray(source.vertices)].map(
    (vertex) => vertex < source.vertices,
  )
}

function jointsInUse(glb: Glb): string {
  const inUse = clustersOf(glb).map(({ primitives }) => {
    const { attributes } = primitives[0]!
    const used = new Set<number>()
    for (const [name, index] of Object.entries(attributes)) {
      if (!name.startsWith('WEIGHTS_')) continue
      const joints = readNumbers(
        glb,
        attributes[name.replace('WEIGHTS', 'JOINTS')]!,
      )
      readNumbers(glb, index).forEach(
        (weight, slot) => weight > 0 && used.add(joints[slot]!),
      )
    }
    return [...used].sort((a, b) => a - b)
  })
  return JSON.stringify(inUse)
}

function proveSlim(sourceBytes: Uint8Array, copyBytes: Uint8Array): MeshReport {
  const source = parseGlb(sourceBytes)
  const copy = parseGlb(copyBytes)
  proveSurroundings(source, copy)
  const after = clustersOf(copy)
  clustersOf(source).forEach((cluster, slot) => {
    const other = after[slot]!
    if (
      cluster.streams.some(
        ({ index }, place) =>
          layout(source, index) !== layout(copy, other.streams[place]!.index),
      ) ||
      knownVertices(cluster, other).includes(false)
    )
      fail()
  })
  if (jointsInUse(source) !== jointsInUse(copy))
    throw new MeshRefusal(
      'Slimming would leave a joint with nothing to move, so it was refused.',
    )
  const report = inspectGlb(copy)
  const before = restSize(source)
  const limit = Math.hypot(...before) * MAX_SLIM_DRIFT * 2
  if (report.size.some((side, axis) => Math.abs(side - before[axis]!) > limit))
    throw new MeshRefusal('Slimming would change this model’s size.')
  return report
}

export function proveRepair(
  sourceBytes: Uint8Array,
  copyBytes: Uint8Array,
  patched = 0,
): MeshProof {
  const source = parseGlb(sourceBytes)
  const copy = parseGlb(copyBytes)
  proveSurroundings(source, copy)
  const proof: MeshProof = {
    trianglesChecked: 0,
    trianglesRemoved: 0,
    trianglesAdded: 0,
    normalsRebuilt: 0,
    joints: new Set((source.doc.skins ?? []).flatMap((skin) => skin.joints))
      .size,
    animations: source.doc.animations?.length ?? 0,
    textures: source.doc.images?.length ?? 0,
  }
  const before = clustersOf(source)
  const after = clustersOf(copy)
  before.forEach((cluster, slot) => {
    const other = after[slot]!
    const rebuilt = new Set<number>()
    if (
      cluster.streams.some(
        ({ index }, place) =>
          layout(source, index) !== layout(copy, other.streams[place]!.index),
      )
    )
      fail()
    const matches = (left: number, right: number) =>
      cluster.streams.every(({ key, size, bytes }, place) => {
        const copied = other.streams[place]!.bytes
        for (let byte = 0; byte < size; byte++)
          if (bytes[left * size + byte] !== copied[right * size + byte]) {
            if (
              key !== 'NORMAL' ||
              !isBroken(cluster.normals!, left) ||
              isBroken(other.normals!, right)
            )
              return false
            rebuilt.add(left)
            return true
          }
        return true
      })
    cluster.primitives.forEach((primitive, part) => {
      const original = cornersOf(source, cluster, primitive)
      const copied = cornersOf(copy, other, other.primitives[part]!)
      if (!original || !copied) {
        if (
          cluster.vertices !== other.vertices ||
          cluster.streams.some(
            ({ bytes }, place) => !equal(bytes, other.streams[place]!.bytes),
          ) ||
          (primitive.indices !== undefined &&
            !equal(
              readAccessor(source, primitive.indices),
              readAccessor(copy, other.primitives[part]!.indices!),
            ))
        )
          fail()
        return
      }
      const [plan] = survey(cluster, [original]).plans
      const removable = new Set([...plan!.closed, ...plan!.repeated])
      let next = 0
      for (let at = 0; at < original.indices.length; at += 3) {
        const kept =
          next < copied.indices.length &&
          [0, 1, 2].every((side) =>
            matches(original.indices[at + side]!, copied.indices[next + side]!),
          )
        if (kept) {
          next += 3
          proof.trianglesChecked++
        } else if (removable.has(at)) proof.trianglesRemoved++
        else fail()
      }
      if (next === copied.indices.length) return
      if (!patched) fail()
      const known = knownVertices(cluster, other)
      for (; next < copied.indices.length; next++)
        if (!known[copied.indices[next]!]) fail()
      proof.trianglesAdded +=
        (copied.indices.length - original.indices.length) / 3
    })
    proof.normalsRebuilt += rebuilt.size
  })
  return proof
}

function layout({ doc }: Glb, index: number) {
  const { componentType, type, normalized } = doc.accessors![index]!
  return `${componentType} ${type} ${Boolean(normalized)}`
}

function equal(left: Uint8Array, right: Uint8Array) {
  return (
    left.byteLength === right.byteLength &&
    left.every((byte, index) => byte === right[index])
  )
}
