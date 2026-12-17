// /utils/scripts/verifyArtJobAudioMedia.test.ts
//
// Contract test for music-video/t-020: songs ride the ArtImage/ArtJob path.
// Pure functions only -- no prisma, no database, no Nuxt/H3 runtime.
//
// The assertions that earn their keep: an audio job is never claimable by a relay
// that cannot handle audio (it would store the song as a png), ogg is audio rather
// than video, and nothing about images or video changes for existing jobs.
import assert from 'node:assert/strict'
import { artJobMeshSummary, artJobTitle } from '../artJobFields'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { verifyMeshDelivery } from '../../server/utils/meshDeliveryReceipt'
import {
  buildQwenSpeechPayload,
  QWEN_SPEECH_REVISIONS,
  supportedQwenSpeechRevisions,
} from '../qwenSpeechArtJob'
import type { CharacterVoiceProfile } from '../characterVoiceProfile'

import { isAudioType, resolveArtImageSource } from '../artImageSource.js'
import {
  artJobClaimableBy,
  isAudioArtJobPayload,
  isMesh3dArtJobPayload,
  isFastRestyleArtJobPayload,
  isGrabBagRestyleArtJobPayload,
  isStrengthRestyleArtJobPayload,
  isVideoRestyleArtJobPayload,
} from '../artJobMedia.js'

import {
  isMesh3dRequest,
  MESH_REFERENCE_LEASE_MS,
  meshReferenceLeaseMatches,
  meshLeaseOwnerMatches,
  meshClaimCapability,
  meshReferenceMime,
  meshReferenceVisible,
  parseMesh3dSubmission,
  sameMesh3dSubmission,
} from '../mesh3dArtJob'

const B64 = 'A'.repeat(64)

{
  const mp3 = resolveArtImageSource({ imageData: B64, fileType: 'mp3' })
  assert.equal(mp3.kind, 'audio')
  assert.ok(mp3.src.startsWith('data:audio/mpeg;base64,'))

  const ogg = resolveArtImageSource({ imageData: B64, fileType: 'ogg' })
  assert.equal(ogg.kind, 'audio')
  assert.ok(ogg.src.startsWith('data:audio/ogg;base64,'))

  assert.equal(
    resolveArtImageSource({ imageData: B64, fileType: 'flac' }).kind,
    'audio',
  )
  assert.equal(
    resolveArtImageSource({ imageData: B64, fileType: 'wav' }).kind,
    'audio',
  )
  assert.equal(
    resolveArtImageSource({ imageData: 'data:audio/mpeg;base64,' + B64 }).kind,
    'audio',
  )
  assert.equal(
    resolveArtImageSource({ imagePath: '/media/song.mp3' }).kind,
    'audio',
  )
  assert.equal(
    resolveArtImageSource({ imagePath: '/media/song.mp3', fileType: 'mp3' })
      .src,
    '/media/song.mp3',
  )
}
console.log(
  '✅ mp3, ogg, flac, wav, data:audio URLs and .mp3 paths resolve as audio',
)

{
  assert.equal(
    resolveArtImageSource({ imageData: B64, fileType: 'mp4' }).kind,
    'video',
  )
  assert.equal(
    resolveArtImageSource({ imageData: B64, fileType: 'webm' }).kind,
    'video',
  )
  assert.equal(
    resolveArtImageSource({ imageData: B64, fileType: 'webp' }).kind,
    'image',
  )
  assert.equal(resolveArtImageSource({ imageData: B64 }).kind, 'image')
  assert.equal(
    resolveArtImageSource({ imagePath: '/media/clip.mp4' }).kind,
    'video',
  )
  assert.equal(
    resolveArtImageSource({ imagePath: '/media/still.webp' }).kind,
    'image',
  )
  assert.equal(resolveArtImageSource(null).kind, 'none')
}
console.log('✅ images and video resolve exactly as before')

{
  assert.ok(
    isAudioType('mp3') &&
      isAudioType('audio/mpeg') &&
      isAudioType(null, 'a.flac'),
  )
  assert.ok(
    !isAudioType('mp4') && !isAudioType('png') && !isAudioType(null, 'a.webp'),
  )
  assert.ok(!isAudioType('webp', 'mislabelled.mp3'))
}
console.log(
  '✅ isAudioType trusts an explicit fileType over the path extension',
)

{
  assert.ok(isAudioArtJobPayload({ media: 'audio' }))
  assert.ok(isAudioArtJobPayload(JSON.stringify({ media: ' Audio ' })))
  assert.ok(!isAudioArtJobPayload({ media: 'video' }))
  assert.ok(!isAudioArtJobPayload({}))
  assert.ok(!isAudioArtJobPayload('{not json'))
  assert.ok(!isAudioArtJobPayload(null))
}
console.log('✅ audio jobs are recognised from object or JSON-string payloads')

{
  const none = { supportsInputImages: false, supportsAudio: false }
  const images = { supportsInputImages: true, supportsAudio: false }
  const all = { supportsInputImages: true, supportsAudio: true }

  assert.ok(artJobClaimableBy({ prompt: 'x' }, none))
  assert.ok(artJobClaimableBy({ media: 'video' }, none))
  assert.ok(!artJobClaimableBy({ images: ['a'] }, none))
  assert.ok(artJobClaimableBy({ images: ['a'] }, images))

  assert.ok(!artJobClaimableBy({ media: 'audio' }, images))
  assert.ok(!artJobClaimableBy(JSON.stringify({ media: 'audio' }), images))
  assert.ok(artJobClaimableBy({ media: 'audio' }, all))
  assert.ok(
    !artJobClaimableBy(
      { media: 'audio', images: ['a'] },
      { supportsInputImages: false, supportsAudio: true },
    ),
  )
}
console.log(
  '✅ only an audio-capable relay may claim an audio job; image gating is unchanged',
)

console.log('✅ verifyArtJobAudioMedia: all assertions passed')

assert.equal(isVideoRestyleArtJobPayload({ media: 'video-restyle-vace' }), true)
assert.equal(isVideoRestyleArtJobPayload({ media: 'video' }), false)
assert.equal(
  artJobClaimableBy(
    { media: 'video-restyle-vace', workflow: { fake: 'image-workflow' } },
    { supportsInputImages: true, supportsAudio: true },
  ),
  false,
)

assert.equal(
  artJobClaimableBy(
    { media: 'video-restyle-vace' },
    {
      supportsInputImages: true,
      supportsAudio: true,
      supportsVideoRestyle: true,
    },
  ),
  true,
)
assert.equal(
  artJobClaimableBy(
    { media: 'video-restyle-vace' },
    {
      supportsInputImages: true,
      supportsAudio: true,
      supportsVideoRestyle: false,
    },
  ),
  false,
)

{
  const vace = { media: 'video-restyle-vace', videoRestyle: { phase: 'pilot' } }
  const grabBag = {
    media: 'video-restyle-vace',
    videoRestyle: {
      phase: 'pilot',
      styleSchedule: [{ index: 0, styleId: 'noir' }],
      stylePrompts: { noir: 'Expressionist animated noir' },
    },
  }
  const relay = { supportsInputImages: true, supportsAudio: true }
  assert.equal(isGrabBagRestyleArtJobPayload(grabBag), true)
  assert.equal(isGrabBagRestyleArtJobPayload(JSON.stringify(grabBag)), true)
  assert.equal(isGrabBagRestyleArtJobPayload(vace), false)
  assert.equal(
    artJobClaimableBy(vace, { ...relay, supportsVideoRestyle: true }),
    true,
  )
  assert.equal(
    artJobClaimableBy(grabBag, { ...relay, supportsVideoRestyle: true }),
    false,
    'a relay without per-window looks must never render a Grab bag in one style',
  )
  assert.equal(
    artJobClaimableBy(grabBag, {
      ...relay,
      supportsVideoRestyle: true,
      supportsVideoRestyleGrabBag: true,
    }),
    true,
  )
  assert.equal(
    artJobClaimableBy(grabBag, { ...relay, supportsVideoRestyleGrabBag: true }),
    false,
  )
}
console.log('✅ Grab bag VACE jobs need a per-window-look relay')

{
  const standard = {
    media: 'video-restyle-vace',
    videoRestyle: { phase: 'full' },
  }
  const fast = {
    media: 'video-restyle-vace',
    videoRestyle: { phase: 'full', renderSpeed: 'fast' },
  }
  const relay = {
    supportsInputImages: true,
    supportsAudio: true,
    supportsVideoRestyle: true,
    supportsVideoRestyleGrabBag: true,
  }
  assert.equal(isFastRestyleArtJobPayload(fast), true)
  assert.equal(isFastRestyleArtJobPayload(JSON.stringify(fast)), true)
  assert.equal(isFastRestyleArtJobPayload(standard), false)
  assert.equal(
    isFastRestyleArtJobPayload({
      media: 'image',
      videoRestyle: { renderSpeed: 'fast' },
    }),
    false,
  )
  assert.equal(artJobClaimableBy(standard, relay), true)
  assert.equal(
    artJobClaimableBy(fast, relay),
    false,
    'a relay without the CausVid LoRA must never claim a Fast draft',
  )
  assert.equal(
    artJobClaimableBy(fast, { ...relay, supportsVideoRestyleFast: true }),
    true,
  )
  assert.equal(
    artJobClaimableBy(fast, {
      ...relay,
      supportsVideoRestyle: false,
      supportsVideoRestyleFast: true,
    }),
    false,
  )
}
console.log('✅ Fast draft VACE jobs need a relay with the CausVid LoRA')

{
  const payload = {
    media: 'video-restyle-vace',
    videoRestyle: { overwriteStrength: 35 },
  }
  const base = {
    supportsInputImages: true,
    supportsAudio: true,
    supportsVideoRestyle: true,
  }
  assert.ok(isStrengthRestyleArtJobPayload(payload))
  assert.ok(!artJobClaimableBy(payload, base))
  assert.ok(
    artJobClaimableBy(payload, {
      ...base,
      supportsVideoRestyleStrength: true,
    }),
  )
  assert.ok(
    artJobClaimableBy(
      { ...payload, videoRestyle: { overwriteStrength: 100 } },
      base,
    ),
  )
  assert.ok(artJobClaimableBy({ media: 'video-restyle-vace' }, base))
}

{
  const profile: CharacterVoiceProfile = {
    version: 1,
    revision: 1,
    subject: { kind: 'bot', id: 'ami' },
    displayName: 'AMI',
    engine: {
      kind: 'qwen-custom',
      model: '0.6B',
      revision: QWEN_SPEECH_REVISIONS['0.6B'],
      voiceId: 'Ryan',
    },
    instructions: '',
    language: 'en',
    rate: 1,
    pitch: 1,
  }
  const payload = buildQwenSpeechPayload(profile, 'Hello from AMI.', 7)
  const relay = { supportsInputImages: true, supportsAudio: true }
  const capable = {
    ...relay,
    qwenSpeechRevisions: [QWEN_SPEECH_REVISIONS['0.6B']],
  }
  assert.equal(payload.save.isPublic, false)
  assert.equal(payload.workflow['1'].inputs.text, payload.promptString)
  assert.ok(isAudioArtJobPayload(payload))
  assert.equal(artJobClaimableBy(payload, relay), false)
  assert.equal(artJobClaimableBy(payload, capable), true)
  assert.equal(artJobClaimableBy(JSON.stringify(payload), capable), true)
  assert.equal(
    artJobClaimableBy(payload, { ...capable, supportsAudio: false }),
    false,
  )
  assert.equal(
    artJobClaimableBy(payload, {
      ...relay,
      qwenSpeechRevisions: [QWEN_SPEECH_REVISIONS['1.7B']],
    }),
    false,
  )
  assert.equal(
    artJobClaimableBy({ ...payload, engine: 'comfy', audio: undefined }, relay),
    false,
  )
  assert.equal(
    artJobClaimableBy({ ...payload, save: { isPublic: true } }, capable),
    false,
  )
  assert.equal(
    artJobClaimableBy({ ...payload, promptString: 'different text' }, capable),
    false,
  )
  assert.deepEqual(
    supportedQwenSpeechRevisions([
      QWEN_SPEECH_REVISIONS['0.6B'],
      'invalid',
      QWEN_SPEECH_REVISIONS['0.6B'],
    ]),
    [QWEN_SPEECH_REVISIONS['0.6B']],
  )
  assert.throws(() =>
    buildQwenSpeechPayload({ ...profile, rate: 0.9 }, 'Hello', 7),
  )
  assert.throws(() =>
    buildQwenSpeechPayload({ ...profile, instructions: 'Whisper' }, 'Hello', 7),
  )
  assert.throws(() => buildQwenSpeechPayload(profile, 'Hello', -1))
  assert.throws(() =>
    buildQwenSpeechPayload(
      { ...profile, engine: { kind: 'openai', voiceId: 'alloy' } },
      'Hello',
      7,
    ),
  )
}

{
  const mesh = {
    media: 'mesh-3d',
    mesh3d: {
      schemaVersion: 1,
      profile: 'mv-turbo',
      referenceArtImageId: 12,
      seed: 42,
    },
  }
  const legacy = { supportsInputImages: true, supportsAudio: true }
  const capable = { ...legacy, mesh3dRevision: 1 }
  assert.ok(isMesh3dArtJobPayload(JSON.stringify(mesh)))
  assert.ok(isMesh3dArtJobPayload({ media: ' MESH-3D ' }))
  assert.ok(isMesh3dRequest(mesh))
  assert.ok(!artJobClaimableBy(mesh, legacy))
  assert.ok(artJobClaimableBy(JSON.stringify(mesh), capable))
  assert.ok(!artJobClaimableBy(mesh, { ...capable, mesh3dRevision: 2 }))
  assert.ok(
    !artJobClaimableBy(mesh, { ...capable, supportsInputImages: false }),
  )
  assert.ok(!artJobClaimableBy({ media: 'mesh-3d' }, capable))
  assert.ok(!artJobClaimableBy({ ...mesh, workflow: {} }, capable))
  assert.ok(
    !artJobClaimableBy(
      { ...mesh, mesh3d: { ...mesh.mesh3d, referenceArtImageId: -1 } },
      capable,
    ),
  )
  assert.ok(
    !artJobClaimableBy(
      { ...mesh, mesh3d: { ...mesh.mesh3d, profile: '../custom' } },
      capable,
    ),
  )
  assert.ok(
    !artJobClaimableBy(
      { ...mesh, mesh3d: { ...mesh.mesh3d, outputPath: '../outside.glb' } },
      capable,
    ),
  )
  assert.ok(artJobClaimableBy({ prompt: 'image' }, capable))
  assert.ok(artJobClaimableBy({ media: 'audio' }, capable))
}

{
  const now = Date.now()
  const lease = {
    status: 'RUNNING',
    engine: 'COMFY',
    projectSlug: 'holodeck',
    claimedBy: 'mesh-relay',
    claimedAt: new Date(now - 1000),
    attempts: 2,
  }
  assert.ok(meshReferenceLeaseMatches(lease, 'mesh-relay', 2, now))
  assert.ok(!meshReferenceLeaseMatches(lease, 'other-relay', 2, now))
  assert.ok(!meshReferenceLeaseMatches(lease, 'mesh-relay', 1, now))
  assert.ok(
    !meshReferenceLeaseMatches(
      { ...lease, claimedAt: new Date(now - MESH_REFERENCE_LEASE_MS) },
      'mesh-relay',
      2,
      now,
    ),
  )
  assert.ok(
    !meshReferenceLeaseMatches(
      { ...lease, status: 'PENDING' },
      'mesh-relay',
      2,
      now,
    ),
  )
  const image = {
    userId: 7,
    isActive: true,
    isPublic: false,
    isMature: false,
  }
  const owner = { id: 7, isActive: true, showMature: false }
  assert.ok(meshReferenceVisible(image, owner))
  assert.ok(!meshReferenceVisible(image, { ...owner, id: 8 }))
  assert.ok(!meshReferenceVisible({ ...image, isActive: false }, owner))
  assert.ok(!meshReferenceVisible({ ...image, isMature: true }, owner))
  assert.ok(!meshReferenceVisible(image, { ...owner, isActive: false }))
  assert.ok(
    meshReferenceVisible({ ...image, isPublic: true }, { ...owner, id: 8 }),
  )
  assert.equal(
    meshReferenceMime(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])),
    'image/png',
  )
  assert.equal(
    meshReferenceMime(Uint8Array.from([255, 216, 255])),
    'image/jpeg',
  )
  assert.equal(meshReferenceMime(Uint8Array.from([60, 115, 118, 103])), null)
}

{
  const payload = {
    media: 'mesh-3d',
    mesh3d: {
      schemaVersion: 1,
      profile: 'mv-turbo',
      referenceArtImageId: 123,
      seed: 42,
    },
  }
  const body = { requestKey: 'holodeck:prop/chair', payload }
  const submission = parseMesh3dSubmission(body)
  assert.ok(submission)
  assert.equal(submission.priority, 0)
  assert.deepEqual(submission.payload, payload)
  assert.ok(
    sameMesh3dSubmission(
      { ...payload, meshRequestKey: body.requestKey },
      submission,
    ),
  )
  assert.ok(
    !sameMesh3dSubmission(
      {
        ...payload,
        meshRequestKey: body.requestKey,
        mesh3d: { ...payload.mesh3d, seed: 43 },
      },
      submission,
    ),
  )
  assert.equal(parseMesh3dSubmission({ ...body, requestKey: '' }), null)
  assert.equal(parseMesh3dSubmission({ ...body, priority: 1001 }), null)
  assert.equal(parseMesh3dSubmission({ ...body, projectSlug: 'other' }), null)
  assert.equal(
    parseMesh3dSubmission({ ...body, payload: { ...payload, save: {} } }),
    null,
  )
  assert.equal(
    parseMesh3dSubmission({
      ...body,
      payload: {
        ...payload,
        mesh3d: { ...payload.mesh3d, referenceArtImageId: 2_147_483_648 },
      },
    }),
    null,
  )
}
{
  const now = Date.now()
  const stale = {
    status: 'RUNNING',
    engine: 'COMFY',
    projectSlug: 'holodeck',
    claimedBy: 'ferngrotto',
    claimedAt: new Date(now - 30 * 60 * 1000),
    attempts: 2,
  }
  assert.ok(meshLeaseOwnerMatches(stale, 'ferngrotto', 2, now))
  assert.ok(!meshReferenceLeaseMatches(stale, 'ferngrotto', 2, now))
  assert.ok(!meshLeaseOwnerMatches(stale, 'other', 2, now))
  assert.ok(!meshLeaseOwnerMatches(stale, 'ferngrotto', 3, now))
  assert.ok(meshClaimCapability(true, true, 'ferngrotto', 1, true))
  assert.ok(!meshClaimCapability(false, true, 'ferngrotto', 1, true))
  assert.ok(!meshClaimCapability(true, false, 'ferngrotto', 1, true))
  assert.ok(!meshClaimCapability(true, true, '', 1, true))
  assert.ok(!meshClaimCapability(true, true, 'ferngrotto', 2, true))
  assert.ok(!meshClaimCapability(true, true, 'ferngrotto', 1, false))
}

{
  const root = await mkdtemp(join(tmpdir(), 'kr-mesh-delivery-'))
  try {
    const folder = join(root, 'artjob-42-attempt-1')
    await mkdir(folder)
    const glb = Buffer.alloc(20)
    glb.write('glTF')
    glb.writeUInt32LE(2, 4)
    glb.writeUInt32LE(glb.length, 8)
    const hash = (bytes: Uint8Array) =>
      createHash('sha256').update(bytes).digest('hex')
    const identity = { jobId: 42, attempt: 1, referenceArtImageId: 290125 }
    const receipt = {
      schemaVersion: 1,
      status: 'private-delivery',
      approval: 'not-catalogued',
      ...identity,
      promptId: 'fixture',
      sourceReceiptSha256: 'a'.repeat(64),
      validationReceiptSha256: 'b'.repeat(64),
      artifact: { filename: 'model.glb', bytes: glb.length, sha256: hash(glb) },
    }
    const marker = Buffer.from(JSON.stringify(receipt))
    await writeFile(join(folder, 'delivery.json'), marker)
    await writeFile(join(folder, 'model.glb'), glb)
    const verified = await verifyMeshDelivery(root, identity, hash(marker))
    assert.equal(verified.catalogApproved, false)
    assert.deepEqual(verified.receipt, receipt)
    await assert.rejects(verifyMeshDelivery(root, identity, 'c'.repeat(64)))
    await assert.rejects(
      verifyMeshDelivery(
        root,
        { ...identity, referenceArtImageId: 3 },
        hash(marker),
      ),
    )
    glb[19] = 1
    await writeFile(join(folder, 'model.glb'), glb)
    await assert.rejects(verifyMeshDelivery(root, identity, hash(marker)))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}
console.log('Mesh completion verifies private delivery bytes and exact attempt')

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
