import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  dreamArtSetCompletedOrdinals,
  dreamArtSetNextOrdinals,
  dreamArtSetRetryable,
} from '../dreamArtSetUi'
import {
  parseDreamArtSetPreviewChunk,
  previewDreamArtSetChunk,
} from '../dreamArtSetPreview'
import {
  parseDreamArtSetAttachment,
  dreamArtSetAttachmentAllowed,
  dreamArtSetCompletionMatches,
} from '../dreamArtSetAttachment'
import {
  dreamArtSetRequestKey,
  dreamArtSetReceiptDecision,
  parseDreamArtSetDispatch,
  isDreamArtSetRequestKey,
} from '../dreamArtSetReceipt'
import { buildDreamArtSetChunks, normalizeDreamArtSet } from '../dreamArtSet'

import { dreamDerivativeCompletionMatches } from '../../server/utils/dailyDreamDerivativeReceipt'
import {
  canonicalJson,
  sha256,
  hashArtImageData,
  enrichArtJobPayload,
  attachCompletionTrace,
} from '../../server/utils/artJobProvenance'
import { artRequestKeyFingerprint } from '../../server/utils/artRequestKey'

const raw = {
  version: 1,
  requestKey: 'set-1',
  engine: 'krea2',
  count: 50,
  prompt: 'A portrait of {object:character} in {facet:style}',
  seed: 418,
}
const input = normalizeDreamArtSet(raw)
assert.equal(input.isPublic, false)
assert.equal(input.isMature, false)
const pool = Array.from({ length: 50 }, (_, i) => ({
  kind: 'character',
  sourceId: i + 1,
  value: 'character ' + (i + 1),
  isPublic: true,
  isMature: false,
}))
const style = {
  kind: 'facet',
  sourceId: 70,
  value: 'ink wash',
  isPublic: true,
  isMature: false,
}
const resolve = (key: string) => (key === 'object:character' ? pool : [style])
const first = buildDreamArtSetChunks(input, resolve, [], 0)
assert.deepEqual(
  first.map((chunk) => chunk.images.length),
  [25, 25],
)
const images = first.flatMap((chunk) => chunk.images)
assert.equal(new Set(images.map((image) => image.ordinal)).size, 50)
assert.equal(new Set(images.map((image) => image.seed)).size, 50)
assert.equal(
  new Set(images.map((image) => image.selections['object:character']?.sourceId))
    .size,
  50,
)
assert.deepEqual(first, buildDreamArtSetChunks(input, resolve, [], 0))
assert.equal(
  buildDreamArtSetChunks(
    normalizeDreamArtSet({ ...raw, count: 10 }),
    resolve,
    [],
    0,
  )[0]?.images.length,
  10,
)
assert.throws(() => normalizeDreamArtSet({ ...raw, count: 51 }))
assert.throws(() => normalizeDreamArtSet({ ...raw, engine: 'comfy' }))
assert.throws(() => normalizeDreamArtSet({ ...raw, engine: 'openai' }))
assert.throws(() => normalizeDreamArtSet({ ...raw, plan: [] }))
assert.throws(() => buildDreamArtSetChunks(input, () => [], [], 0))
assert.throws(() =>
  buildDreamArtSetChunks(
    normalizeDreamArtSet({ ...raw, isPublic: true }),
    () => [{ ...style, isPublic: false }],
    [],
    0,
  ),
)
assert.throws(() =>
  buildDreamArtSetChunks(input, () => [{ ...style, isMature: true }], [], 0),
)
const route = readFileSync(
  'server/api/daily-dream-studio/art-sets/index.post.ts',
  'utf8',
)
assert.ok(route.includes('requireDailyDreamMember(event)'))
assert.ok(route.includes('private, no-store'))
assert.ok(route.includes('userId_requestKey'))
assert.ok(route.includes('update: {}'))
assert.ok(!route.includes('prisma.artJob.create'))
const planner = readFileSync('server/utils/dreamArtSetPlan.ts', 'utf8')
assert.ok(planner.includes('buildArtRandomPools(keys,'))
assert.ok(planner.includes('resolveArtFacetSelection'))
assert.ok(planner.includes('resolveRandomCheckpointFamily'))
console.log('Dream Studio art-set plan contract passed.')

const keys = Array.from({ length: 50 }, (_, i) =>
  dreamArtSetRequestKey(42, i + 1),
)
assert.equal(new Set(keys).size, 50)
assert.notEqual(keys[0], dreamArtSetRequestKey(43, 1))
assert.ok(isDreamArtSetRequestKey('DDSET:42:1'))
assert.throws(() => dreamArtSetRequestKey(42, 51))
assert.deepEqual(parseDreamArtSetDispatch({ dreamArtSetId: 42, ordinal: 1 }), {
  setId: 42,
  ordinal: 1,
  retryJobId: null,
})
assert.throws(() =>
  parseDreamArtSetDispatch({
    dreamArtSetId: 42,
    ordinal: 1,
    prompt: 'override',
  }),
)
assert.throws(() =>
  parseDreamArtSetDispatch({ dreamArtSetId: 42, ordinal: 51 }),
)
assert.equal(dreamArtSetReceiptDecision(null, null), 'create')
assert.equal(dreamArtSetReceiptDecision(null, 5), 'conflict')
for (const status of ['PENDING', 'RUNNING', 'DONE', 'FAILED', 'CANCELLED']) {
  assert.equal(dreamArtSetReceiptDecision({ id: 5, status }, null), 'reuse')
  assert.equal(dreamArtSetReceiptDecision({ id: 6, status }, 5), 'reuse')
}
assert.equal(
  dreamArtSetReceiptDecision({ id: 5, status: 'FAILED' }, 5),
  'create',
)
assert.equal(
  dreamArtSetReceiptDecision({ id: 5, status: 'CANCELLED' }, 5),
  'create',
)
assert.equal(dreamArtSetReceiptDecision({ id: 5, status: 'DONE' }, 5), 'reuse')
const dispatchSource = readFileSync(
  'server/utils/dreamArtSetDispatch.ts',
  'utf8',
)
assert.ok(dispatchSource.includes('FOR UPDATE'))
assert.ok(dispatchSource.includes('verifyStoredRandomReferences'))
assert.ok(dispatchSource.includes('verifyStoredFixedFacets'))
assert.ok(dispatchSource.includes('resolveDreamArtSetCheckpoint(input, auth)'))
assert.ok(dispatchSource.includes('userId: auth.user.id'))
const enqueueSource = readFileSync('server/api/art/enqueue.post.ts', 'utf8')
assert.ok(enqueueSource.includes('await requireDailyDreamMember(event)'))
assert.ok(enqueueSource.includes('!gate.free'))
assert.ok(
  enqueueSource.includes(
    'await assertDreamArtSetReplay(dreamSet, randomReferences, facets)',
  ),
)
assert.ok(
  enqueueSource.includes('await createDreamArtSetJob(dreamSet, jobData)'),
)
assert.ok(enqueueSource.includes('isDreamArtSetRequestKey(requestKey)'))
const queueSource = readFileSync('server/api/art/queue/index.post.ts', 'utf8')
assert.ok(queueSource.includes('isDreamArtSetRequestKey(requestKey)'))

const selection = parseDreamArtSetAttachment({
  targetType: 'location',
  targetId: 42,
  ordinals: [26, 2, 2],
})
assert.deepEqual(selection, {
  targetType: 'location',
  targetId: 42,
  ordinals: [2, 26],
})
for (const invalid of [
  { targetType: 'unknown', targetId: 1, ordinals: [1] },
  { targetType: 'character', targetId: 1, ordinals: [] },
  { targetType: 'character', targetId: 1, ordinals: [51] },
  { targetType: 'character', targetId: 1, ordinals: [1], artImageId: 1 },
  {
    targetType: 'character',
    targetId: 1,
    ordinals: Array.from({ length: 26 }, (_, i) => i + 1),
  },
])
  assert.throws(() => parseDreamArtSetAttachment(invalid))
const scope = { isPublic: false, isMature: false }
const scoped = { userId: 7, isActive: true, ...scope }
assert.ok(dreamArtSetAttachmentAllowed(7, scope, scoped))
for (const patch of [
  { userId: 8 },
  { isActive: false },
  { isPublic: true },
  { isMature: true },
  { isMature: null },
]) {
  assert.ok(!dreamArtSetAttachmentAllowed(7, scope, { ...scoped, ...patch }))
}
const complete = {
  status: 'DONE',
  artImageId: 321,
  payload: JSON.stringify({
    dreamArtSet: { id: 42, ordinal: 2 },
    requestKey: 'ddset:42:2',
  }),
}
assert.ok(dreamArtSetCompletionMatches(complete, 42, 2, 'ddset:42:2'))
assert.ok(!dreamArtSetCompletionMatches(complete, 42, 3, 'ddset:42:3'))
assert.ok(
  !dreamArtSetCompletionMatches(
    { ...complete, status: 'RUNNING' },
    42,
    2,
    'ddset:42:2',
  ),
)
assert.ok(
  !dreamArtSetCompletionMatches(
    { ...complete, payload: '{}' },
    42,
    2,
    'ddset:42:2',
  ),
)
const attachmentSource = readFileSync(
  'server/utils/dreamArtSetAttachment.ts',
  'utf8',
)
assert.ok(attachmentSource.includes("isolationLevel: 'Serializable'"))
assert.ok(attachmentSource.includes('tx.entityArtImage.createMany'))
assert.ok(attachmentSource.includes('skipDuplicates: true'))
assert.ok(attachmentSource.includes('ArtImages: { connect:'))
assert.ok(!attachmentSource.includes('data: { artImageId:'))
assert.ok(!attachmentSource.includes('data: { imagePath:'))
const locations = readFileSync('server/utils/artRandomPools.ts', 'utf8')
assert.ok(locations.includes("source === 'location'"))
assert.ok(locations.includes("dreamType: 'LOCATION'"))
const locationGallery = readFileSync(
  'server/utils/artFixedReferences.ts',
  'utf8',
)
assert.ok(locationGallery.includes("dreamType: 'LOCATION'"))
const locationInput = normalizeDreamArtSet({
  ...raw,
  prompt: '{object:character:123} visits {object:location}',
})
const locationPool = Array.from({ length: 50 }, (_, i) => ({
  kind: 'location',
  sourceId: i + 1,
  value: 'location ' + (i + 1),
  isPublic: true,
  isMature: false,
}))
const scenes = buildDreamArtSetChunks(
  locationInput,
  (key) =>
    key === 'object:location' ? locationPool : [{ ...pool[0]!, sourceId: 123 }],
  [],
  0,
).flatMap((chunk) => chunk.images)
assert.equal(
  new Set(scenes.map((image) => image.selections['object:location']?.sourceId))
    .size,
  50,
)
assert.ok(
  scenes.every(
    (image) => image.selections['object:character:123']?.sourceId === 123,
  ),
)

async function verifyFrozenPreview() {
  const plan = { chunks: first, facets: [], facetBudget: 0 }
  const invalid = (): never => {
    throw new Error('Preview unavailable')
  }
  const preview = await previewDreamArtSetChunk(
    input,
    plan,
    1,
    resolve,
    [],
    invalid,
  )
  assert.equal(preview.images.length, 25)
  assert.equal(preview.images[0]?.ordinal, 26)
  assert.equal(preview.images[24]?.ordinal, 50)
  assert.equal(preview.images[0]?.prompt, first[1]?.images[0]?.prompt)
  const removed = first[1]?.images[0]?.selections['object:character']?.sourceId
  await assert.rejects(
    previewDreamArtSetChunk(
      input,
      plan,
      1,
      (key) =>
        key === 'object:character'
          ? pool.filter((p) => p.sourceId !== removed)
          : [style],
      [],
      invalid,
    ),
    /Preview unavailable/,
  )
  await assert.rejects(
    previewDreamArtSetChunk(
      input,
      plan,
      1,
      (key) =>
        key === 'object:character'
          ? pool.map((p) =>
              p.sourceId === removed ? { ...p, value: 'changed' } : p,
            )
          : [style],
      [],
      invalid,
    ),
    /Preview unavailable/,
  )
  assert.equal(parseDreamArtSetPreviewChunk(undefined), 0)
  assert.equal(parseDreamArtSetPreviewChunk('1'), 1)
  for (const invalidChunk of ['2', '-1', ['0'], 0])
    assert.throws(() => parseDreamArtSetPreviewChunk(invalidChunk))
  const previewRoute = readFileSync(
    'server/api/daily-dream-studio/art-sets/[id]/preview.get.ts',
    'utf8',
  )
  assert.ok(previewRoute.includes('requireDailyDreamMember(event)'))
  assert.ok(previewRoute.includes('private, no-store'))
  const previewServer = readFileSync(
    'server/utils/dreamArtSetPreview.ts',
    'utf8',
  )
  assert.ok(previewServer.includes('loadOwnedDreamArtSet(id, auth)'))
  assert.ok(previewServer.includes('resolveArtFacetSelection'))
  assert.ok(previewServer.includes('resolveDreamArtSetCheckpoint'))
  assert.ok(!route.includes('...(matches ? { plan } : {})'))
}
void verifyFrozenPreview().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

const uiReceipts = [
  { ordinal: 1, jobId: null, status: 'NOT_QUEUED' },
  { ordinal: 2, jobId: 22, status: 'FAILED' },
  { ordinal: 3, jobId: 23, status: 'DONE' },
  { ordinal: 26, jobId: null, status: 'NOT_QUEUED' },
]
assert.deepEqual(dreamArtSetNextOrdinals(uiReceipts, 0), [1])
assert.deepEqual(dreamArtSetNextOrdinals(uiReceipts, 1), [26])
assert.deepEqual(dreamArtSetNextOrdinals(uiReceipts, -1), [])
assert.ok(dreamArtSetRetryable(uiReceipts[1]))
assert.ok(!dreamArtSetRetryable(uiReceipts[2]))
const setDirectory = readFileSync(
  'server/api/daily-dream-studio/art-sets/index.get.ts',
  'utf8',
)
assert.ok(setDirectory.includes('requireDailyDreamMember(event)'))
assert.ok(setDirectory.includes('userId: auth.user.id'))
assert.ok(setDirectory.includes('private, no-store'))
assert.ok(!setDirectory.includes('plan: true'))
const artSetConsole = readFileSync(
  'components/dreams/dream-art-set-console.vue',
  'utf8',
)
assert.ok(artSetConsole.includes('useDreamArtSetStore'))
assert.ok(artSetConsole.includes('current !== epoch'))
assert.ok(artSetConsole.includes('stopDispatch.value'))
assert.ok(artSetConsole.includes('await store.dispatch(id, ordinal'))
assert.ok(artSetConsole.includes('await readPlan(current, id, chunk)'))
assert.ok(
  readFileSync('components/dreams/daily-dream-studio.vue', 'utf8').includes(
    '<dream-art-set-console',
  ),
)

assert.deepEqual(dreamArtSetCompletedOrdinals(uiReceipts, 0), [3])
assert.deepEqual(dreamArtSetCompletedOrdinals(uiReceipts, 1), [])
const deliverySource = readFileSync(
  'server/utils/dreamArtSetDelivery.ts',
  'utf8',
)
assert.ok(deliverySource.includes('dreamArtSetCompletionMatches'))
assert.ok(deliverySource.includes('userId: viewer.id'))
assert.ok(deliverySource.includes('dreamArtSetAttachmentAllowed'))
const renderRoute = readFileSync(
  'server/api/daily-dream-studio/art-sets/[id]/images/[ordinal].get.ts',
  'utf8',
)
assert.ok(renderRoute.includes('private, no-store'))
assert.ok(renderRoute.includes('viewerShowsMature(user)'))
assert.ok(renderRoute.includes('readDreamCardBytes'))
assert.ok(!renderRoute.includes('sendRedirect'))
const cancelRoute = readFileSync(
  'server/api/daily-dream-studio/art-sets/[id]/cancel.post.ts',
  'utf8',
)
assert.ok(cancelRoute.includes('requireDailyDreamMember(event)'))
assert.ok(cancelRoute.includes("status: 'PENDING'"))
assert.ok(cancelRoute.includes('payload: job.payload'))
const checkpointRoute = readFileSync(
  'server/api/daily-dream-studio/art-sets/checkpoints.get.ts',
  'utf8',
)
assert.ok(checkpointRoute.includes('visibilityWhere'))
assert.ok(checkpointRoute.includes('detectCheckpointFamily'))
assert.ok(
  artSetConsole.includes(
    'store.attach(id, attachType.value, targetId, ordinals)',
  ),
)

const targetDirectory = readFileSync(
  'server/api/daily-dream-studio/art-sets/[id]/targets.get.ts',
  'utf8',
)
assert.ok(targetDirectory.includes('loadOwnedDreamArtSet(id, auth)'))
assert.ok(targetDirectory.includes('userId: auth.user.id'))
assert.ok(targetDirectory.includes('isPublic: row.isPublic'))
assert.ok(targetDirectory.includes('isMature: row.isMature'))
assert.match(
  artSetConsole,
  /store\.targets\(\s*id,\s*attachType\.value,\s*attachSearch\.value,\s*after,?\s*\)/,
)

const derivativeScope = { userId: 7, isPublic: false, isMature: false }
const derivativeIdentity = {
  version: 1,
  runKey: 'run-one',
  stepKey: 'sheet',
  characterId: 11,
  ordinal: 1,
}
const derivativeKey =
  'ddsheet:' + sha256(canonicalJson({ userId: 7, ...derivativeIdentity }))
const derivativeWorkflow = {
  '1': { class_type: 'CLIPTextEncode', inputs: { text: 'Red fox' } },
}
const derivativeTag = {
  ...derivativeIdentity,
  sourceImageId: 22,
  sourceImageHash: 'b'.repeat(64),
  profileDigest: 'a'.repeat(64),
  workflowDigest: sha256(canonicalJson(derivativeWorkflow)),
  seed: 3,
}
const derivativeExpected = {
  requestKey: derivativeKey,
  tag: derivativeTag,
  scope: derivativeScope,
}
const derivativeBytes = Buffer.from('completed image bytes').toString('base64')
const derivativeRaw = enrichArtJobPayload(
  'COMFY',
  {
    requestKey: derivativeKey,
    workflow: derivativeWorkflow,
    promptString: 'Red fox',
    dreamStudioDerivative: derivativeTag,
    save: derivativeScope,
  },
  { requireCompletionProof: true, idempotencyKey: derivativeKey },
)
const derivativePayload = attachCompletionTrace(derivativeRaw.payload, {
  status: 'VERIFIED',
  verified: true,
  imageHash: hashArtImageData(derivativeBytes),
  promptHash: derivativeRaw.provenance.promptHash,
  workflowHash: derivativeRaw.provenance.workflowHash,
  workflowPromptHash: derivativeRaw.provenance.workflowPromptHash,
})
const derivativeJob = {
  id: 8,
  userId: 7,
  engine: 'COMFY',
  status: 'DONE',
  artImageId: 24,
  projectSlug: 'daily-dream-studio',
  attemptFingerprint: artRequestKeyFingerprint(derivativeKey),
  payload: JSON.stringify(derivativePayload),
}
const derivativeImage = {
  id: 24,
  ...derivativeScope,
  isActive: true,
  fileType: 'png',
}
assert.equal(
  dreamDerivativeCompletionMatches(
    derivativeExpected,
    derivativeJob,
    derivativeImage,
    derivativeBytes,
  ),
  true,
)
for (const job of [
  { ...derivativeJob, status: 'RUNNING' },
  { ...derivativeJob, userId: 8 },
  { ...derivativeJob, artImageId: 25 },
  { ...derivativeJob, attemptFingerprint: null },
  { ...derivativeJob, payload: JSON.stringify(derivativeRaw.payload) },
  {
    ...derivativeJob,
    payload: JSON.stringify({
      ...derivativePayload,
      dreamStudioDerivative: { ...derivativeTag, characterId: 99 },
    }),
  },
  {
    ...derivativeJob,
    payload: JSON.stringify({ ...derivativePayload, workflow: {} }),
  },
])
  assert.equal(
    dreamDerivativeCompletionMatches(
      derivativeExpected,
      job,
      derivativeImage,
      derivativeBytes,
    ),
    false,
  )
for (const image of [
  { ...derivativeImage, isActive: false },
  { ...derivativeImage, isMature: true },
  { ...derivativeImage, isPublic: true },
  { ...derivativeImage, userId: 8 },
  { ...derivativeImage, fileType: 'mp4' },
])
  assert.equal(
    dreamDerivativeCompletionMatches(
      derivativeExpected,
      derivativeJob,
      image,
      derivativeBytes,
    ),
    false,
  )
assert.equal(
  dreamDerivativeCompletionMatches(
    derivativeExpected,
    derivativeJob,
    derivativeImage,
    Buffer.from('other bytes').toString('base64'),
  ),
  false,
)
const derivativeDelivery = readFileSync(
  'server/utils/dailyDreamDerivativeDelivery.ts',
  'utf8',
)
assert.match(derivativeDelivery, /skipDuplicates:\s*true/)
assert.match(derivativeDelivery, /isolationLevel:\s*'Serializable'/)
assert.ok(derivativeDelivery.includes('primary?.artImageId !== source.id'))
assert.ok(!derivativeDelivery.includes('tx.character.update'))
