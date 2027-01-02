import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  BufferGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  PlaneGeometry,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { buildGlb, parseGlb, type GlbDocument } from '../utils/meshGlb'
import {
  MeshRefusal,
  fillMeshHoles,
  inspectMesh,
  proveRepair,
  slimMesh,
} from '../utils/meshWorkshop'

type Part = {
  geometry: BufferGeometry
  at?: [number, number, number]
  morph?: number
}

function model(parts: Part[], rigged = false) {
  const chunks: Uint8Array[] = []
  const doc: GlbDocument = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: parts.map((_, index) => index) }],
    nodes: parts.map(({ at }, mesh) => ({
      mesh,
      ...(at ? { translation: at } : {}),
      ...(rigged ? { skin: 0 } : {}),
    })),
    meshes: [],
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
  }
  let length = 0
  const store = (data: Float32Array | Uint32Array, type: string) => {
    const bytes = new Uint8Array(data.slice().buffer)
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type]!
    doc.bufferViews!.push({
      buffer: 0,
      byteOffset: length,
      byteLength: bytes.length,
    })
    chunks.push(bytes)
    length += bytes.length
    return (
      doc.accessors!.push({
        bufferView: doc.bufferViews!.length - 1,
        componentType: data instanceof Float32Array ? 5126 : 5125,
        count: data.length / width,
        type,
      }) - 1
    )
  }
  for (const { geometry, morph } of parts) {
    const points = geometry.getAttribute('position')
    const attributes: Record<string, number> = {
      POSITION: store(Float32Array.from(points.array), 'VEC3'),
      NORMAL: store(
        Float32Array.from(geometry.getAttribute('normal').array),
        'VEC3',
      ),
      TEXCOORD_0: store(
        Float32Array.from(geometry.getAttribute('uv').array),
        'VEC2',
      ),
    }
    if (rigged) {
      const bend = Array.from({ length: points.count }, (_, vertex) =>
        Math.min(1, Math.max(0, points.getY(vertex) + 0.5)),
      )
      attributes.WEIGHTS_0 = store(
        Float32Array.from(bend.flatMap((upper) => [1 - upper, upper, 0, 0])),
        'VEC4',
      )
      const joints = Uint32Array.from(bend.flatMap(() => [0, 1, 0, 0]))
      attributes.JOINTS_0 = store(
        new Uint32Array(Uint16Array.from(joints).buffer),
        'SCALAR',
      )
      Object.assign(doc.accessors![attributes.JOINTS_0]!, {
        componentType: 5123,
        type: 'VEC4',
        count: points.count,
      })
    }
    doc.meshes!.push({
      primitives: [
        {
          attributes,
          indices: store(Uint32Array.from(geometry.index!.array), 'SCALAR'),
          ...(morph === undefined
            ? {}
            : {
                targets: [
                  {
                    POSITION: store(
                      Float32Array.from(points.array, (_, slot) =>
                        points.getY(Math.floor(slot / 3)) > morph ? 0.1 : 0,
                      ),
                      'VEC3',
                    ),
                  },
                ],
              }),
        },
      ],
    })
  }
  if (rigged) {
    const unit = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
    const [lower, upper] = [doc.nodes!.length, doc.nodes!.length + 1]
    doc.nodes!.push({ children: [upper] }, {})
    doc.scenes![0]!.nodes!.push(lower)
    doc.skins = [
      {
        joints: [lower, upper],
        inverseBindMatrices: store(
          Float32Array.from([...unit, ...unit]),
          'MAT4',
        ),
      },
    ]
  }
  const bin = new Uint8Array(length)
  doc.bufferViews!.forEach((view, index) =>
    bin.set(chunks[index]!, view.byteOffset),
  )
  doc.buffers![0]!.byteLength = length
  return buildGlb(doc, bin)
}

function sheet(cut: (x: number, y: number) => boolean = () => false) {
  const geometry = new PlaneGeometry(4, 4, 40, 40)
  const points = geometry.getAttribute('position')
  const index = [...geometry.index!.array]
  const kept: number[] = []
  for (let at = 0; at < index.length; at += 3) {
    const corners = index.slice(at, at + 3)
    const middle = (axis: 0 | 1) =>
      corners.reduce(
        (sum, corner) => sum + points.array[corner * 3 + axis]!,
        0,
      ) / 3
    if (!cut(middle(0), middle(1))) kept.push(...corners)
  }
  geometry.setIndex(kept)
  return geometry
}

const punched = () => sheet((x, y) => Math.hypot(x, y) < 0.13)
const ball = (detail: number) => {
  const geometry = new IcosahedronGeometry(1, detail)
  geometry.deleteAttribute('uv')
  const welded = mergeVertices(geometry)
  welded.setAttribute(
    'uv',
    new Float32BufferAttribute(
      new Float32Array(welded.getAttribute('position').count * 2),
      2,
    ),
  )
  return welded
}

test('a small hole is filled from its own points and the outer edge is not', () => {
  const source = model([{ geometry: punched() }], true)
  const original = source.slice()
  const before = inspectMesh(source)
  const filled = fillMeshHoles(source)
  assert.deepEqual(source, original)
  assert.equal(filled.holesFilled, 1)
  assert.equal(filled.openingsLeft, 1)
  const after = inspectMesh(filled.bytes!)
  assert.equal(after.triangles, before.triangles + filled.trianglesAdded)
  assert.equal(after.openEdges, 160)
  assert.equal(after.unweightedVertices, 0)
  assert.equal(after.vertices, before.vertices - before.unusedVertices)
  assert.equal(fillMeshHoles(filled.bytes!).bytes, null)
})

test('openings that mean something are left alone', () => {
  const wide = sheet((x, y) => Math.hypot(x, y) < 0.9)
  assert.equal(fillMeshHoles(model([{ geometry: wide }])).bytes, null)

  const eye = model([
    { geometry: punched() },
    { geometry: ball(2).scale(0.1, 0.1, 0.1), at: [0, 0, -0.06] },
  ])
  assert.equal(fillMeshHoles(eye).holesFilled, 0)

  const torn = punched()
  const uv = torn.getAttribute('uv')
  const split = torn.index!.array.slice()
  const points = torn.getAttribute('position')
  const copies = new Map<number, number>()
  const grown = { position: [...points.array], uv: [...uv.array] }
  for (let at = 0; at < split.length; at += 3) {
    const corners = [split[at]!, split[at + 1]!, split[at + 2]!]
    if (corners.reduce((sum, corner) => sum + points.getX(corner), 0) <= 0)
      continue
    corners.forEach((corner, side) => {
      if (!copies.has(corner)) {
        copies.set(corner, grown.position.length / 3)
        grown.position.push(...points.array.slice(corner * 3, corner * 3 + 3))
        grown.uv.push(uv.getX(corner) + 5, uv.getY(corner))
      }
      split[at + side] = copies.get(corner)!
    })
  }
  const seamed = new BufferGeometry()
  seamed.setAttribute('position', new Float32BufferAttribute(grown.position, 3))
  seamed.setAttribute('uv', new Float32BufferAttribute(grown.uv, 2))
  seamed.setIndex([...split])
  seamed.computeVertexNormals()
  assert.equal(fillMeshHoles(model([{ geometry: seamed }])).holesFilled, 0)
})

test('the proof rejects patches that were not announced or use new points', () => {
  const source = model([{ geometry: punched() }], true)
  const { bytes, trianglesAdded } = fillMeshHoles(source)
  assert.throws(() => proveRepair(source, bytes!), MeshRefusal)
  assert.equal(
    proveRepair(source, bytes!, trianglesAdded).trianglesAdded,
    trianglesAdded,
  )
  const { doc, bin } = parseGlb(bytes!.slice())
  const weights = doc.meshes![0]!.primitives[0]!.attributes.WEIGHTS_0!
  const view = doc.bufferViews![doc.accessors![weights]!.bufferView!]!
  for (let at = 0; at < view.byteLength; at += 16)
    bin[view.byteOffset! + at + 2]! ^= 1
  assert.throws(
    () => proveRepair(source, buildGlb(doc, bin), trianglesAdded),
    MeshRefusal,
  )
})

test('slimming keeps original points, every joint and the face shapes', async () => {
  const source = model([{ geometry: ball(40), morph: 0.6 }], true)
  const original = source.slice()
  const before = inspectMesh(source)
  const { bytes } = await slimMesh(source, 0.5)
  assert.deepEqual(source, original)
  const after = inspectMesh(bytes)
  assert.ok(after.triangles < before.triangles * 0.75)
  assert.equal(after.openEdges, 0)
  assert.equal(after.unweightedVertices, 0)
  assert.equal(after.joints, before.joints)
  const moved = (file: Uint8Array) => {
    const { doc, bin } = parseGlb(file)
    const [primitive] = doc.meshes![0]!.primitives
    const accessor = doc.accessors![primitive!.targets![0]!.POSITION!]!
    const view = doc.bufferViews![accessor.bufferView!]!
    return new Float32Array(
      bin.slice(view.byteOffset, view.byteOffset! + view.byteLength).buffer,
    ).filter(Boolean).length
  }
  assert.equal(moved(bytes), moved(source))
})

test('slimming is refused when it would show', async () => {
  const refused = (bytes: Uint8Array) =>
    assert.rejects(slimMesh(bytes, 0.25), MeshRefusal)
  await refused(model([{ geometry: ball(1) }]))
  const layered = ball(40)
  await refused(
    model([
      { geometry: layered },
      { geometry: layered.clone().scale(1.001, 1.001, 1.001) },
    ]),
  )
})

test('a real starter figure slims to under half without losing its rig', async () => {
  const source = new Uint8Array(
    readFileSync(
      new URL(
        '../public/holodeck/sets/adult-studio/male-base.glb',
        import.meta.url,
      ),
    ),
  )
  const { bytes } = await slimMesh(source, 0.25)
  const after = inspectMesh(bytes)
  assert.ok(after.triangles < 22436 / 2)
  assert.equal(after.joints, 24)
  assert.equal(after.unweightedVertices, 0)
  assert.equal(after.openEdges, 0)
})
