// /utils/scripts/verifyArtQueueRelaySlotRelease.ts
//
// Regression guard for the "two jobs shown as running" dashboard symptom
// (2026-09-12: ArtJob #21788, attempt 2, sat RUNNING for 63 minutes next to
// the live #21803 — its earlier "timed out" error still on the card).
//
// The home relay is one slot: claim → render → report → poll again. A claim
// poll from an agent that still holds a RUNNING row therefore proves the row
// was abandoned (relay restart, lost /complete POST, crash in process()), and
// claim.post.ts must release it — PENDING with attempts intact, FAILED once
// the budget is spent — BEFORE the paused check and the idle fast path, so
// the released row is visible to both. This also guards the queue browser's
// completed ordering: DONE jobs are completion history, so the latest updated
// row must lead even when an older ArtJob id finishes after newer ids.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { formatArtJobProcessingTime } from '../artJobFields'
import {
  RELAY_CLAIM_RELEASE_REASON,
  relayClaimReleaseError,
} from '../../server/utils/artJobRelaySlot'

const route = readFileSync('server/api/art/queue/claim.post.ts', 'utf8')
const listRoute = readFileSync('server/api/art/queue/index.get.ts', 'utf8')
const util = readFileSync('server/utils/artJobRelaySlot.ts', 'utf8')
const card = readFileSync('components/art/artjob-queue-card.vue', 'utf8')
const fields = readFileSync('utils/artJobFields.ts', 'utf8')
const slideshow = readFileSync('components/art/artjob-slideshow.vue', 'utf8')

function assertIncludes(source: string, name: string, required: string) {
  if (!source.includes(required)) {
    throw new Error(`${name} is missing: ${required}`)
  }
}

for (const required of [
  "import { releaseAbandonedRelayClaims } from '../../../utils/artJobRelaySlot'",
  'singleSlot?: boolean | null',
  'const singleSlot = body?.singleSlot !== false',
  'await releaseAbandonedRelayClaims(claimedBy, MAX_ATTEMPTS)',
]) {
  assertIncludes(route, 'Art queue claim relay-slot release', required)
}

const releaseAt = route.indexOf('await releaseAbandonedRelayClaims(')
const pausedAt = route.indexOf('if (await isQueuePaused())')
const fastPathAt = route.indexOf(
  'const queueSignal = await prisma.artJob.findFirst',
)
if (releaseAt < 0 || pausedAt < 0 || fastPathAt < 0) {
  throw new Error(
    'Art queue claim route lost a landmark the release ordering depends on.',
  )
}
if (!(releaseAt < pausedAt && releaseAt < fastPathAt)) {
  throw new Error(
    'releaseAbandonedRelayClaims must run before the paused check and the idle fast path.',
  )
}

for (const required of [
  "where: { status: 'RUNNING', claimedBy }",
  "where: { id: job.id, status: 'RUNNING', claimedAt: job.claimedAt }",
  "const status = job.attempts >= maxAttempts ? 'FAILED' : 'PENDING'",
  'claimedAt: null,',
  'claimedBy: null,',
]) {
  assertIncludes(util, 'artJobRelaySlot release', required)
}

if (util.includes('attempts: 0') || util.includes('attempts: { set: 0 }')) {
  throw new Error(
    'Releasing an abandoned claim must keep the attempt count (mirrors requeue resetAttempts=false).',
  )
}

if (relayClaimReleaseError(null) !== RELAY_CLAIM_RELEASE_REASON) {
  throw new Error(
    'Release error without a prior error should be the bare reason.',
  )
}
const kept = relayClaimReleaseError(
  '  ComfyUI image job timed out after 600s  ',
)
if (
  !kept.startsWith(RELAY_CLAIM_RELEASE_REASON) ||
  !kept.endsWith('Previous error: ComfyUI image job timed out after 600s')
) {
  throw new Error(
    `Release error must keep the prior attempt's error, got: ${kept}`,
  )
}
if (relayClaimReleaseError('x'.repeat(5000)).length !== 4000) {
  throw new Error('Release error must be capped at the 4000-char error column.')
}

for (const required of [
  'function validTimestamp(value: unknown): string | null',
  'const claimTime = new Date()',
  'candidate.payload.processingStartedAt',
  "candidate.status === 'RUNNING'",
  'candidate.claimedAt?.toISOString()',
  'enrichedPayload.processingStartedAt = processingStartedAt',
  'claimedAt: claimTime,',
  'const payloadForClaim = { ...samplerRepair.payload }',
  'delete payloadForClaim.processingStartedAt',
  // The frame rewrite (2026-09-21) sits between the sampler clamp and the gate,
  // so the gate and everything after it read payloadForGate. Without the
  // rewrite the frame-noun rule strands every queued row carrying "an
  // unpeopled frame" -- which DEFAULT_UNPEOPLED_ART_DIRECTION appended to every
  // object and product prompt -- failing forever at claim time.
  'const payloadForGate = repairFramePromptDeep(',
  'assertQueuedArtPromptContract(candidate.engine, payloadForGate)',
  'const currentProvenance = readArtJobProvenance(payloadForGate)',
]) {
  assertIncludes(route, 'Art queue stable processing start', required)
}

for (const required of [
  "status === 'PENDING'",
  "? [{ priority: 'desc' }, { id: 'asc' }]",
  ": status === 'DONE'",
  "? [{ updatedAt: 'desc' }, { id: 'desc' }]",
]) {
  assertIncludes(listRoute, 'Art queue list ordering', required)
}

for (const required of [
  'v-if="errorIsFromEarlierAttempt"',
  "props.job.status === 'RUNNING' || props.job.status === 'PENDING'",
]) {
  assertIncludes(
    card,
    'ArtJob queue card earlier-attempt error label',
    required,
  )
}

for (const required of [
  'const jobStartedAtValue = computed<string | Date | null>',
  'props.job.payload.processingStartedAt',
  'return props.job.claimedAt',
  "if (props.job.status !== 'RUNNING') return null",
  'const value = jobStartedAtValue.value',
  'formatDateTime(jobStartedAtValue)',
]) {
  assertIncludes(card, 'ArtJob queue card stable running timer', required)
}

for (const required of [
  'export function artJobFinishedAt(',
  'const retryCompletedAt = validTimestamp(asRecord(payload.retry).completedAt)',
  'asRecord(asRecord(payload.provenance).completion).verifiedAt',
  'return job.updatedAt ?? null',
]) {
  assertIncludes(fields, 'ArtJob finish timestamp reader', required)
}

for (const required of [
  'Queued {{ formatDateTime(job.createdAt) }}',
  'Started {{ formatDateTime(jobStartedAtValue) }}',
  'Finished {{ formatDateTime(jobFinishedAtValue) }}',
  "Processing time: {{ generationDuration || 'Unavailable' }}",
  "props.job.status === 'DONE' ? artJobFinishedAt(props.job) : null",
  'const generationDuration = computed<string>',
  'formatArtJobProcessingTime(jobStartedAtValue.value, jobFinishedAtValue.value)',
]) {
  assertIncludes(card, 'ArtJob queue card queued/start/finish timing', required)
}

assertIncludes(
  slideshow,
  'ArtJob slideshow finish timestamp',
  'currentJob.value ? artJobFinishedAt(currentJob.value) : null',
)

const start = '2026-12-13T12:00:00Z'
assert.equal(formatArtJobProcessingTime(start, start), '0s')
assert.equal(
  formatArtJobProcessingTime(start, '2026-12-13T12:03:42Z'),
  '3m 42s',
)
assert.equal(
  formatArtJobProcessingTime(start, '2026-12-13T13:05:09Z'),
  '1h 5m 9s',
)
assert.equal(formatArtJobProcessingTime(null, start), '')
assert.equal(formatArtJobProcessingTime(start, null), '')
assert.equal(formatArtJobProcessingTime('invalid', start), '')
assert.equal(formatArtJobProcessingTime(start, 'invalid'), '')
assert.equal(formatArtJobProcessingTime('2026-12-14T12:00:00Z', start), '')

console.log('Art queue relay-slot, list ordering, and timestamps verified.')
