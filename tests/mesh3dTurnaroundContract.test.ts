import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseMesh3dSubmission } from '../utils/mesh3dArtJob'
import {
  TURNAROUND_MESH_ANGLES,
  canonicalTurnaroundMeshManifest,
  parseTurnaroundMeshDraft,
  prepareTurnaroundMeshManifest,
} from '../server/utils/mesh3dTurnaroundContract'

const draft = {
  schemaVersion: 2,
  profile: 'mv-turbo',
  sheetId: '080b233a-79c8-4bc9-93aa-62e69e8fb507',
  sheetRevision: 8,
  seed: 40,
}

function fixture() {
  const { sheetId, sheetRevision } = draft
  const angles = Object.fromEntries(
    TURNAROUND_MESH_ANGLES.map((angle, index) => [
      angle,
      {
        jobId: 80 + index,
        artImageId: 70 + index,
        contentSha256: String(index + 1).repeat(64),
      },
    ]),
  )
  const sheet = {
    kind: 'verified-figure-turnaround',
    sheetId,
    sheetRevision,
    ownerId: 7,
    pose: 't',
    isPublic: false,
    isMature: false,
    angles,
  }
  const outputs = TURNAROUND_MESH_ANGLES.map((angle) => ({
    kind: 'verified-figure-turnaround-view',
    sheetId,
    sheetRevision,
    ownerId: 7,
    pose: 't',
    angle,
    jobStatus: 'DONE',
    approved: true,
    isActive: true,
    isPublic: false,
    isMature: false,
    ...angles[angle]!,
  }))
  const reads: string[] = []
  const server = {
    enabled: true,
    worker: {
      schemaVersion: 2,
      profile: 'mv-turbo',
      supportsFourAngleInputs: true,
    },
    requester: { id: 7, isActive: true, isAdmin: true, showMature: false },
    lookup: {
      async loadSavedSheet(
        ownerId: number,
        key: NonNullable<ReturnType<typeof parseTurnaroundMeshDraft>>,
      ) {
        reads.push('sheet')
        assert.equal(ownerId, 7)
        assert.deepEqual(key, draft)
        return sheet
      },
      async loadApprovedOutput(jobId: number, imageId: number) {
        reads.push('output:' + jobId)
        return outputs.find(
          (row) => row.jobId === jobId && row.artImageId === imageId,
        )
      },
    },
  }
  return { server, sheet, outputs, reads }
}

test('a V2 draft is only a stable sheet lookup; the V1 mesh parser stays closed', () => {
  assert.deepEqual(parseTurnaroundMeshDraft(draft), draft)
  for (const extra of [
    { ownerId: 7 },
    { isMature: false },
    { angles: { front: 70 } },
    { verifiedReceipt: fixture().sheet },
    { referenceUrl: 'https://example.test/art.png' },
    { workflow: {} },
  ])
    assert.equal(parseTurnaroundMeshDraft({ ...draft, ...extra }), null)
  for (const override of [
    { schemaVersion: 1 },
    { profile: 'v2.1' },
    { sheetId: 'browser-only' },
    { sheetRevision: 0 },
    { seed: 2 ** 32 },
    { seed: 1.5 },
  ])
    assert.equal(parseTurnaroundMeshDraft({ ...draft, ...override }), null)

  assert.equal(
    parseMesh3dSubmission({
      requestKey: 'test-v2',
      payload: {
        media: 'mesh-3d',
        mesh3d: {
          schemaVersion: 2,
          profile: 'mv-turbo',
          referenceArtImageId: 70,
          seed: 40,
        },
      },
    }),
    null,
  )
  assert.ok(
    parseMesh3dSubmission({
      requestKey: 'test-v1',
      payload: {
        media: 'mesh-3d',
        mesh3d: {
          schemaVersion: 1,
          profile: 'mv-turbo',
          referenceArtImageId: 70,
          seed: 40,
        },
      },
    }),
  )
})

test('omitted capability, unsupported relay and inactive or non-admin identities never read provenance', async () => {
  const f = fixture()
  for (const override of [
    { enabled: undefined },
    { enabled: false },
    { worker: undefined },
    { worker: { ...f.server.worker, schemaVersion: 1 } },
    { worker: { ...f.server.worker, supportsFourAngleInputs: false } },
    { requester: { ...f.server.requester, isAdmin: false } },
    { requester: { ...f.server.requester, isActive: false } },
  ])
    assert.equal(
      await prepareTurnaroundMeshManifest(draft, { ...f.server, ...override }),
      null,
    )
  assert.equal(
    await prepareTurnaroundMeshManifest(
      { ...draft, receipt: f.sheet },
      f.server,
    ),
    null,
  )
  assert.deepEqual(f.reads, [])
})

test('requires a private authoritative saved sheet and exactly four distinct angle receipts', async () => {
  const f = fixture()
  const lookUp = (value: unknown) => ({
    ...f.server,
    lookup: { ...f.server.lookup, loadSavedSheet: async () => value },
  })
  for (const row of [
    undefined,
    { sheetId: draft.sheetId, angles: f.sheet.angles },
    { ...f.sheet, ownerId: 8 },
    { ...f.sheet, sheetRevision: 7 },
    { ...f.sheet, isPublic: true },
    { ...f.sheet, angles: { front: f.sheet.angles.front } },
    {
      ...f.sheet,
      angles: { ...f.sheet.angles, right: { ...f.sheet.angles.left } },
    },
    {
      ...f.sheet,
      angles: {
        ...f.sheet.angles,
        left: {
          ...f.sheet.angles.left,
          contentSha256: f.sheet.angles.front?.contentSha256,
        },
      },
    },
  ])
    assert.equal(await prepareTurnaroundMeshManifest(draft, lookUp(row)), null)
  assert.deepEqual(f.reads, [])
})

test('an angle must still prove the same saved set, pose, owner, stage, and exact approved bytes', async () => {
  for (const alteration of [
    { kind: 'emotion-sheet' },
    { angle: 'back' },
    { pose: 'a' },
    { ownerId: 8 },
    { sheetId: 'another-set' },
    { sheetRevision: 1 },
    { jobStatus: 'FAILED' },
    { approved: false },
    { isActive: false },
    { isPublic: true },
    { contentSha256: '0'.repeat(64) },
  ]) {
    const f = fixture()
    Object.assign(f.outputs[1]!, alteration)
    assert.equal(await prepareTurnaroundMeshManifest(draft, f.server), null)
  }
})

test('maturity never downgrades from any angle, and canonical binding is stable and angle-sensitive', async () => {
  const f = fixture()
  const good = await prepareTurnaroundMeshManifest(draft, f.server)
  assert.ok(good)
  assert.equal(good.isPublic, false)
  assert.deepEqual(Object.keys(good.angles), TURNAROUND_MESH_ANGLES)
  assert.deepEqual(f.reads, [
    'sheet',
    'output:80',
    'output:81',
    'output:82',
    'output:83',
  ])
  const ref = canonicalTurnaroundMeshManifest(good)
  assert.notEqual(
    canonicalTurnaroundMeshManifest({
      ...good,
      angles: {
        ...good.angles,
        left: good.angles.right,
        right: good.angles.left,
      },
    }),
    ref,
  )
  assert.notEqual(canonicalTurnaroundMeshManifest({ ...good, seed: 99 }), ref)
  f.outputs[2]!.isMature = true
  assert.equal(await prepareTurnaroundMeshManifest(draft, f.server), null)
  f.server.requester.showMature = true
  assert.equal(
    (await prepareTurnaroundMeshManifest(draft, f.server))?.isMature,
    true,
  )
  f.outputs[2]!.isMature = false
  f.sheet.isMature = true
  assert.equal(
    (await prepareTurnaroundMeshManifest(draft, f.server))?.isMature,
    true,
  )
})
