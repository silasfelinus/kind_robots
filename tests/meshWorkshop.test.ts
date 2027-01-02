import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  buildGlb,
  parseGlb,
  readAccessor,
  type GlbDocument,
} from '../utils/meshGlb'
import {
  MeshRefusal,
  inspectMesh,
  proveRepair,
  repairMesh,
} from '../utils/meshWorkshop'

const SETS = new URL('../public/holodeck/sets/', import.meta.url)
const figure = (name: string) =>
  new Uint8Array(readFileSync(new URL(name, SETS)))

type Streams = {
  positions: number[]
  normals: number[]
  indices: number[]
  skin?: { joints: number[]; weights: number[] }
}

function model(
  { positions, normals, indices, skin }: Streams,
  change: (doc: GlbDocument) => void = () => {},
) {
  const chunks = [
    new Uint8Array(new Float32Array(positions).buffer),
    new Uint8Array(new Float32Array(normals).buffer),
    new Uint8Array(new Uint32Array(indices).buffer),
    ...(skin
      ? [
          new Uint8Array(skin.joints),
          new Uint8Array(new Float32Array(skin.weights).buffer),
          new Uint8Array(
            new Float32Array(
              [0, 1].flatMap(() => [
                1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
              ]),
            ).buffer,
          ),
        ]
      : []),
  ]
  const vertices = positions.length / 3
  const bin = new Uint8Array(chunks.reduce((sum, item) => sum + item.length, 0))
  let offset = 0
  const bufferViews = chunks.map((chunk) => {
    bin.set(chunk, offset)
    offset += chunk.length
    return {
      buffer: 0,
      byteOffset: offset - chunk.length,
      byteLength: chunk.length,
    }
  })
  const doc: GlbDocument = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: skin
      ? [{ children: [1, 2] }, { mesh: 0, skin: 0 }, { children: [3] }, {}]
      : [{ mesh: 0 }],
    meshes: [
      {
        primitives: [
          {
            attributes: {
              POSITION: 0,
              NORMAL: 1,
              ...(skin ? { JOINTS_0: 3, WEIGHTS_0: 4 } : {}),
            },
            indices: 2,
          },
        ],
      },
    ],
    ...(skin ? { skins: [{ joints: [2, 3], inverseBindMatrices: 5 }] } : {}),
    accessors: [
      { bufferView: 0, componentType: 5126, count: vertices, type: 'VEC3' },
      { bufferView: 1, componentType: 5126, count: vertices, type: 'VEC3' },
      {
        bufferView: 2,
        componentType: 5125,
        count: indices.length,
        type: 'SCALAR',
      },
      ...(skin
        ? [
            {
              bufferView: 3,
              componentType: 5121,
              count: vertices,
              type: 'VEC4',
            },
            {
              bufferView: 4,
              componentType: 5126,
              count: vertices,
              type: 'VEC4',
            },
            { bufferView: 5, componentType: 5126, count: 2, type: 'MAT4' },
          ]
        : []),
    ],
    bufferViews,
    buffers: [{ byteLength: bin.length }],
  }
  change(doc)
  return buildGlb(doc, bin)
}

const up = (total: number) => Array.from({ length: total }, () => [0, 0, 1])
const UNTIDY: Streams = {
  positions: [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 0, 0],
    [1, 1, 0],
    [2, 0, 0],
    [9, 9, 9],
  ].flat(),
  normals: [...up(4).flat(), 0, 0, 0, ...up(2).flat()],
  indices: [0, 1, 2, 3, 4, 2, 2, 0, 1, 0, 1, 5],
}
const weights = (total: number, second: number[]) => ({
  joints: Array.from({ length: total }, (_, index) => [
    second.includes(index) ? 1 : 0,
    0,
    0,
    0,
  ]).flat(),
  weights: Array.from({ length: total }, () => [1, 0, 0, 0]).flat(),
})

test('a static repair merges, trims and rebuilds without touching the source', () => {
  const source = model(UNTIDY)
  const original = source.slice()
  const before = inspectMesh(source)
  assert.equal(before.repeatedVertices, 1)
  assert.equal(before.unusedVertices, 1)
  assert.equal(before.repeatedTriangles, 1)
  assert.equal(before.flatTriangles, 1)
  assert.equal(before.brokenNormals, 1)

  const { bytes, changes, proof } = repairMesh(source)
  assert.deepEqual(source, original)
  assert.ok(bytes)
  assert.equal(changes.rebuiltNormals, 1)
  assert.equal(proof?.trianglesRemoved, 2)
  const after = inspectMesh(bytes)
  assert.equal(after.triangles, 2)
  assert.equal(after.vertices, 4)
  assert.deepEqual(
    [
      after.repeatedVertices,
      after.unusedVertices,
      after.repeatedTriangles,
      after.flatTriangles,
      after.brokenNormals,
    ],
    [0, 0, 0, 0, 0],
  )
  assert.equal(repairMesh(bytes).bytes, null)
})

test('a flat triangle that a joint can open is kept on a rig', () => {
  const opens = model({ ...UNTIDY, skin: weights(7, [5]) })
  const kept = repairMesh(opens)
  assert.equal(kept.changes.flatTriangles, 0)
  assert.equal(kept.changes.flatTrianglesKept, 1)
  assert.equal(inspectMesh(kept.bytes!).flatTriangles, 1)
  assert.equal(kept.proof?.joints, 2)
})

test('points that move with different joints are never merged', () => {
  const split = model({ ...UNTIDY, skin: weights(7, [3]) })
  assert.equal(inspectMesh(split).repeatedVertices, 0)
  assert.equal(repairMesh(split).changes.repeatedVertices, 0)
})

test('see-through parts keep their repeated triangles', () => {
  const glass = model(UNTIDY, (doc) => {
    doc.materials = [{ alphaMode: 'BLEND' }]
    doc.meshes![0]!.primitives[0]!.material = 0
  })
  assert.equal(repairMesh(glass).changes.repeatedTriangles, 0)
})

test('a repair is refused when it could damage the model', () => {
  const refused = (bytes: Uint8Array, reason: RegExp) =>
    assert.throws(
      () => repairMesh(bytes),
      (error) => error instanceof MeshRefusal && reason.test(error.message),
    )
  refused(new Uint8Array([1, 2, 3]), /complete GLB/)
  refused(model(UNTIDY).slice(0, -4), /complete GLB/)
  refused(
    model(UNTIDY, (doc) => (doc.buffers![0]!.uri = 'mesh.bin')),
    /outside itself/,
  )
  refused(
    model(UNTIDY, (doc) => (doc.extensionsUsed = ['EXT_mesh_gpu_instancing'])),
    /EXT_mesh_gpu_instancing/,
  )
  refused(
    model(UNTIDY, (doc) => (doc.accessors![0]!.count = 900)),
    /outside its own data/,
  )
  refused(
    model({ ...UNTIDY, positions: [NaN, ...UNTIDY.positions.slice(1)] }),
    /no real position/,
  )
  refused(
    model(UNTIDY, (doc) => {
      const [primitive] = doc.meshes![0]!.primitives
      doc.meshes!.push({
        primitives: [{ ...primitive!, attributes: { POSITION: 0 } }],
      })
    }),
    /share the same data/,
  )
})

test('the proof rejects a copy whose weights, joints or shape moved', () => {
  const source = model({ ...UNTIDY, skin: weights(7, [5]) })
  const copy = repairMesh(source).bytes!
  const altered = (change: (doc: GlbDocument, bin: Uint8Array) => void) => {
    const { doc, bin } = parseGlb(copy.slice())
    change(doc, bin)
    return buildGlb(doc, bin)
  }
  const nudge = (accessor: number) =>
    altered((doc, bin) => {
      const view = doc.bufferViews![doc.accessors![accessor]!.bufferView!]!
      bin[view.byteOffset! + 2]! ^= 1
    })
  for (const broken of [
    nudge(0),
    nudge(4),
    nudge(5),
    altered((doc) => (doc.nodes![3]!.translation = [0, 1, 0])),
    altered((doc) => (doc.accessors![2]!.count -= 3)),
  ])
    assert.throws(() => proveRepair(source, broken), MeshRefusal)
  assert.ok(proveRepair(source, copy))
})

test('the bundled starter figures are already clean', () => {
  for (const name of ['male-base', 'female-base']) {
    const source = figure(`adult-studio/${name}.glb`)
    const report = inspectMesh(source)
    assert.equal(report.joints, 24)
    assert.equal(report.unweightedVertices, 0)
    assert.equal(repairMesh(source).bytes, null)
  }
})

test('a real rigged figure keeps its rig, weights, faces, clips and textures', () => {
  const source = figure('sister-studio/serendipity.glb')
  const { bytes, changes, proof } = repairMesh(source)
  assert.ok(bytes && changes.repeatedVertices > 0)
  assert.equal(changes.rebuiltNormals, 1)
  const before = inspectMesh(source)
  const after = inspectMesh(bytes)
  assert.equal(after.repeatedVertices, 0)
  assert.equal(after.brokenNormals, 0)
  for (const key of [
    'triangles',
    'joints',
    'animations',
    'textures',
    'materials',
    'morphTargets',
    'openEdges',
    'size',
  ] as const)
    assert.deepEqual(after[key], before[key], key)
  assert.equal(proof?.trianglesChecked, before.triangles)
  const [old, next] = [parseGlb(source), parseGlb(bytes)]
  const binds = old.doc.skins![0]!.inverseBindMatrices!
  assert.deepEqual(readAccessor(next, binds), readAccessor(old, binds))
})
