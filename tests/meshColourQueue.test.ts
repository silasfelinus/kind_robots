import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import { artJobClaimableBy } from '../utils/artJobMedia'
import {
  describeMeshRejection,
  isMeshRejectionReason,
  parseMesh3dSubmission,
} from '../utils/mesh3dArtJob'
import {
  meshRuntimeEntry,
  readMeshRuntimeCandidate,
  recordedMeshRuntime,
} from '../server/utils/meshRuntime'

const request = (profile: string) => ({
  media: 'mesh-3d',
  mesh3d: { schemaVersion: 1, profile, referenceArtImageId: 5, seed: 7 },
})
const relay = {
  supportsInputImages: true,
  supportsAudio: true,
  mesh3dRevision: 1,
}

test('only a relay that says it can colour gets a coloured mesh', () => {
  const colour = request('trellis2')
  assert.ok(parseMesh3dSubmission({ requestKey: 'a:b', payload: colour }))
  assert.equal(artJobClaimableBy(colour, relay), false)
  assert.equal(
    artJobClaimableBy(colour, { ...relay, supportsMeshColour: true }),
    true,
  )
  assert.equal(artJobClaimableBy(request('v2.1'), relay), true)
  assert.equal(
    parseMesh3dSubmission({ requestKey: 'a:b', payload: request('v9') }),
    null,
  )
})

test('a run that failed while generating is told apart from a refused mesh', () => {
  assert.ok(isMeshRejectionReason('generation-failed'))
  assert.match(describeMeshRejection('generation-failed'), /while making/)
  assert.match(describeMeshRejection('surface-torn'), /rejected by validation/)
})

function glb(fill: number) {
  const data = Buffer.alloc(24, fill)
  data.write('glTF')
  data.writeUInt32LE(2, 4)
  data.writeUInt32LE(data.length, 8)
  return data
}
const sha = (data: Buffer) => createHash('sha256').update(data).digest('hex')

async function candidate(
  t: TestContext,
  copy: Buffer,
  source: string,
  metrics: { triangles: number; sourceTriangles: number; optimization: string },
) {
  const root = await mkdtemp(join(tmpdir(), 'mesh-runtime-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const folder = join(root, 'artjob-9-attempt-1', 'runtime-v1')
  await mkdir(folder, { recursive: true })
  await writeFile(join(folder, 'model.glb'), copy)
  await writeFile(
    join(folder, 'receipt.json'),
    JSON.stringify({
      schemaVersion: 1,
      status: 'runtime-candidate',
      sourceSha256: source,
      triangleBudget: 10_000,
      metrics: { schemaVersion: 1, blenderVersion: '5.2.5', ...metrics },
      artifact: {
        filename: 'model.glb',
        bytes: copy.length,
        sha256: sha(copy),
      },
    }),
  )
  process.env.KR_MESH_PRIVATE_DELIVERY_ROOT = root
  return readMeshRuntimeCandidate({
    jobId: 9,
    attempt: 1,
    sourceSha256: source,
  })
}

test('a mesh delivered inside the headset budget is its own headset copy', async (t) => {
  const data = glb(1)
  const whole = {
    triangles: 9400,
    sourceTriangles: 9400,
    optimization: 'none',
  }
  const read = await candidate(t, data, sha(data), whole)
  const entry = recordedMeshRuntime(read, sha(data), 3)
  assert.deepEqual(meshRuntimeEntry(entry, sha(data)), entry)
  assert.equal(meshRuntimeEntry({ ...entry, triangles: 9000 }, sha(data)), null)
  await assert.rejects(candidate(t, glb(2), sha(data), whole))
})

test('a simplified copy must still be a smaller, different file', async (t) => {
  const source = sha(glb(1))
  const cut = {
    triangles: 9000,
    sourceTriangles: 90_000,
    optimization: 'blender-decimate-collapse',
  }
  assert.equal((await candidate(t, glb(2), source, cut)).triangles, 9000)
  await assert.rejects(candidate(t, glb(1), source, cut))
  await assert.rejects(
    candidate(t, glb(2), source, { ...cut, triangles: 90_000 }),
  )
})
