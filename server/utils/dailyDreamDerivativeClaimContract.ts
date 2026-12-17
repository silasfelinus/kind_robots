import {
  canonicalJson,
  hashArtImageData,
  readArtJobProvenance,
  sha256,
} from './artJobProvenance'
import { parseArtJobPayload } from './artJobPayload'
import {
  readRelayCheckpointInventory,
  relayCheckpointNameDigest,
  RELAY_CHECKPOINT_MAX_AGE_MS,
} from './relayAgentRegistry'
import { artRequestKeyFingerprint } from './artRequestKey'

export function isDreamDerivativeArtKey(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    value.trim().toLowerCase().startsWith('ddsheet:')
  )
}

export function isDreamDerivativeArtPayload(value: unknown): boolean {
  const payload = parseArtJobPayload(value)
  return (
    isDreamDerivativeArtKey(payload.requestKey) ||
    payload.dreamStudioDerivative != null
  )
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function id(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 2147483647
  )
}
function key(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(value)
}
function digest(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
}

/** Match the claiming relay itself, not another relay in the global registry.
 * Unknown/stale inventories are not evidence of reference-image capability.
 * Unrelated and legacy jobs keep their existing routing. */
export function dreamDerivativeRelayEligible(
  value: unknown,
  capability: {
    supportsInputImages: boolean
    supportsCompletionProof: boolean
    supportsDerivativeAttemptReceipt?: boolean
    engines: readonly string[]
    checkpointInventory: unknown
  },
  now = Date.now(),
): boolean {
  if (!isDreamDerivativeArtPayload(value)) return true
  const payload = parseArtJobPayload(value)
  const checkpoint = record(payload.resources).checkpointName
  const inventory = readRelayCheckpointInventory(capability.checkpointInventory)
  return (
    capability.supportsInputImages &&
    capability.supportsCompletionProof &&
    capability.supportsDerivativeAttemptReceipt === true &&
    capability.engines.includes('COMFY') &&
    typeof checkpoint === 'string' &&
    checkpoint.length > 0 &&
    !!inventory &&
    now - inventory.sampledAtMs >= 0 &&
    now - inventory.sampledAtMs <= RELAY_CHECKPOINT_MAX_AGE_MS &&
    inventory.digests.includes(relayCheckpointNameDigest(checkpoint))
  )
}

/** Structural validation is necessary but not sufficient for admission.
 * The coordinator must also bind this to an immutable stored run receipt
 * and revalidate the original owner's source and selected profile. */
export function readFrozenDreamDerivativeClaim(
  value: unknown,
  job: {
    userId: number
    engine: string
    projectSlug: string | null
    attemptFingerprint: string | null
  },
) {
  const payload = parseArtJobPayload(value)
  const tag = record(payload.dreamStudioDerivative)
  const save = record(payload.save)
  const resources = record(payload.resources)
  const workflow = record(payload.workflow)
  const provenance = readArtJobProvenance(payload)
  const requestKey = payload.requestKey
  if (
    !id(job.userId) ||
    job.engine !== 'COMFY' ||
    job.projectSlug !== 'daily-dream-studio' ||
    tag.version !== 1 ||
    !key(tag.runKey) ||
    !key(tag.stepKey) ||
    !id(tag.characterId) ||
    !id(tag.ordinal) ||
    tag.ordinal > 20 ||
    !id(tag.sourceImageId) ||
    !digest(tag.sourceImageHash) ||
    !digest(tag.profileDigest) ||
    !digest(tag.workflowDigest) ||
    typeof tag.seed !== 'number' ||
    !Number.isSafeInteger(tag.seed) ||
    tag.seed < 0 ||
    tag.seed > 2147483647 ||
    typeof requestKey !== 'string' ||
    requestKey !==
      'ddsheet:' +
        sha256(
          canonicalJson({
            userId: job.userId,
            version: 1,
            runKey: tag.runKey,
            stepKey: tag.stepKey,
            characterId: tag.characterId,
            ordinal: tag.ordinal,
          }),
        ) ||
    job.attemptFingerprint !== artRequestKeyFingerprint(requestKey) ||
    tag.seed !== Number.parseInt(sha256(requestKey).slice(0, 7), 16) ||
    payload.engine !== 'comfy' ||
    payload.entityArt != null ||
    typeof save.isPublic !== 'boolean' ||
    typeof save.isMature !== 'boolean' ||
    !Array.isArray(save.artCollectionIds) ||
    save.artCollectionIds.length !== 0 ||
    !id(resources.checkpointResourceId) ||
    typeof resources.checkpointName !== 'string' ||
    !Object.keys(workflow).length ||
    sha256(canonicalJson(workflow)) !== tag.workflowDigest ||
    provenance?.workflowHash !== tag.workflowDigest ||
    provenance.requireCompletionProof !== true ||
    provenance.idempotencyKey !== requestKey ||
    typeof payload.promptString !== 'string' ||
    provenance.promptHash !== sha256(payload.promptString) ||
    !Array.isArray(payload.images) ||
    payload.images.length !== 1
  )
    return null

  const uploaded = record(payload.images[0])
  const loader = record(workflow['1'])
  const imageLoader = record(workflow['4'])
  const sampler = record(workflow['6'])
  if (
    loader.class_type !== 'CheckpointLoaderSimple' ||
    record(loader.inputs).ckpt_name !== resources.checkpointName ||
    imageLoader.class_type !== 'LoadImage' ||
    typeof uploaded.name !== 'string' ||
    !/^ddsheet-[a-f0-9]{32}\.(png|jpeg|webp)$/.test(uploaded.name) ||
    record(imageLoader.inputs).image !== uploaded.name ||
    typeof uploaded.imageData !== 'string' ||
    uploaded.imageData.length > 12 * 1024 * 1024 ||
    hashArtImageData(uploaded.imageData) !== tag.sourceImageHash ||
    sampler.class_type !== 'KSampler' ||
    record(sampler.inputs).seed !== tag.seed
  )
    return null
  return {
    requestKey,
    runKey: tag.runKey,
    stepKey: tag.stepKey,
    characterId: tag.characterId,
    ordinal: tag.ordinal,
    sourceImageId: tag.sourceImageId,
    sourceImageHash: tag.sourceImageHash,
    profileDigest: tag.profileDigest,
    workflowDigest: tag.workflowDigest,
    seed: tag.seed,
    checkpointId: resources.checkpointResourceId,
    checkpointName: resources.checkpointName,
    scope: {
      userId: job.userId,
      isPublic: save.isPublic,
      isMature: save.isMature,
    },
  }
}

/** Claim-time receipt marker persists independently of the relay registry.
 * Only legacy first attempts already in flight may omit the number. */
export function requiresDerivativeAttemptReceipt(payload: unknown): boolean {
  return parseArtJobPayload(payload).derivativeAttemptReceiptRequired === true
}

export function derivativeCompletionAttemptMatches(
  job: {
    status: string
    attempts: number
    claimedAt: unknown
    claimedBy: unknown
    payload?: unknown
  },
  reported: unknown,
): boolean {
  return (
    job.status === 'RUNNING' &&
    job.claimedAt != null &&
    typeof job.claimedBy === 'string' &&
    job.claimedBy.length > 0 &&
    Number.isSafeInteger(job.attempts) &&
    job.attempts > 0 &&
    ((reported === undefined &&
      job.attempts === 1 &&
      !requiresDerivativeAttemptReceipt(job.payload)) ||
      (typeof reported === 'number' &&
        Number.isSafeInteger(reported) &&
        reported === job.attempts))
  )
}
