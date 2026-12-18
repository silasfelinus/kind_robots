import assert from 'node:assert/strict'
import { artJobMeshSummary, artJobTitle } from '../artJobFields'

{
  const job = {
    id: 84083,
    attempts: 1,
    status: 'RUNNING',
    payload: {
      media: 'mesh-3d',
      mesh3d: {
        schemaVersion: 1,
        profile: 'mv-turbo',
        referenceArtImageId: 290125,
        seed: 93723,
      },
      meshRequestKey: 'holodeck:pilot:mushroom-throne:v1',
    },
  }
  assert.equal(artJobTitle(job), 'Image to 3D mesh · ArtImage #290125')
  assert.equal(artJobMeshSummary(job)?.seed, 93723)
  assert.equal(
    artJobMeshSummary(job)?.stage,
    'Claimed by relay · stage not yet reported',
  )
  assert.equal(artJobMeshSummary(job)?.delivery, null)
  const done = {
    ...job,
    status: 'DONE',
    payload: {
      ...job.payload,
      meshDelivery: {
        catalogApproved: false,
        deliveryReceiptSha256: 'a'.repeat(64),
        receipt: {
          schemaVersion: 1,
          status: 'private-delivery',
          approval: 'not-catalogued',
          jobId: job.id,
          attempt: 1,
          referenceArtImageId: 290125,
          artifact: {
            filename: 'model.glb',
            bytes: 2048,
            sha256: 'b'.repeat(64),
          },
        },
      },
    },
  }
  assert.equal(artJobMeshSummary(done)?.delivery?.bytes, 2048)
  assert.equal(artJobMeshSummary({ ...done, attempts: 2 })?.delivery, null)
  assert.equal(
    artJobMeshSummary({ ...done, status: 'RUNNING' })?.delivery,
    null,
  )
  assert.equal(artJobMeshSummary({ ...job, payload: { media: 'image' } }), null)
}

{
  const job = {
    id: 84083,
    status: 'RUNNING',
    attempts: 1,
    payload: {
      media: 'mesh-3d',
      mesh3d: {
        schemaVersion: 1,
        profile: 'mv-turbo',
        referenceArtImageId: 290125,
        seed: 93723,
      },
      meshProgress: {
        attempt: 1,
        stage: 'blocked',
        reportedAt: '2026-12-17T22:00:00Z',
      },
    },
  }
  assert.equal(artJobMeshSummary(job)?.progressStage, 'blocked')
  assert.equal(artJobMeshSummary({ ...job, attempts: 2 })?.progressStage, null)
  assert.equal(
    artJobMeshSummary({ ...job, status: 'DONE' })?.progressStage,
    null,
  )
}
