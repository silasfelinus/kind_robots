import {
  canonicalJson,
  hashArtImageData,
  readArtJobProvenance,
  sha256,
} from './artJobProvenance'
import { parseArtJobPayload } from './artJobPayload'
import { artRequestKeyFingerprint } from './artRequestKey'
import { dreamArtSetAttachmentAllowed } from '~/utils/dreamArtSetAttachment'

export type DreamDerivativeReceipt = {
  requestKey: string
  tag: {
    version: number
    runKey: string
    stepKey: string
    characterId: number
    ordinal: number
    sourceImageId: number
    sourceImageHash: string
    profileDigest: string
    workflowDigest: string
    seed: number
  }
  scope: { userId: number; isPublic: boolean; isMature: boolean }
}
type Job = {
  id: number
  userId: number
  engine: string
  projectSlug: string | null
  status: string
  artImageId: number | null
  attemptFingerprint: string | null
  payload: string
}
type ScopedImage = {
  id: number
  userId: number | null
  isActive: boolean | null
  isPublic: boolean | null
  isMature: boolean | null
  fileType: string
}
const hash = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const positive = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value > 0 &&
  value <= 2147483647
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

/** Expected receipt must come from immutable server-side execution state.
 * Job ID alone, completion status alone and arbitrary member metadata cannot
 * grant attachment authority. */
export function dreamDerivativeCompletionMatches(
  expected: DreamDerivativeReceipt,
  job: Job,
  image: ScopedImage,
  outputBase64: string,
): boolean {
  const { scope, tag, requestKey } = expected
  if (
    tag.version !== 1 ||
    !positive(scope.userId) ||
    !positive(tag.characterId) ||
    !positive(tag.sourceImageId) ||
    !positive(tag.ordinal) ||
    tag.ordinal > 20 ||
    !/^[A-Za-z0-9_-]{1,80}$/.test(tag.runKey) ||
    !/^[A-Za-z0-9_-]{1,80}$/.test(tag.stepKey) ||
    !hash(tag.profileDigest) ||
    !hash(tag.sourceImageHash) ||
    !hash(tag.workflowDigest) ||
    !Number.isSafeInteger(tag.seed) ||
    tag.seed < 0 ||
    tag.seed > 2147483647 ||
    requestKey !==
      'ddsheet:' +
        sha256(
          canonicalJson({
            userId: scope.userId,
            version: 1,
            runKey: tag.runKey,
            stepKey: tag.stepKey,
            characterId: tag.characterId,
            ordinal: tag.ordinal,
          }),
        ) ||
    job.status !== 'DONE' ||
    job.engine !== 'COMFY' ||
    job.projectSlug !== 'daily-dream-studio' ||
    job.userId !== scope.userId ||
    job.attemptFingerprint !== artRequestKeyFingerprint(requestKey) ||
    job.artImageId !== image.id ||
    !positive(image.id) ||
    image.id === tag.sourceImageId ||
    !dreamArtSetAttachmentAllowed(scope.userId, scope, image) ||
    !['png', 'jpeg', 'jpg', 'webp'].includes(image.fileType.toLowerCase())
  )
    return false
  const payload = parseArtJobPayload(job.payload)
  const provenance = readArtJobProvenance(payload)
  const completion = record(provenance?.completion)
  const save = record(payload.save)
  return (
    payload.requestKey === requestKey &&
    canonicalJson(payload.dreamStudioDerivative) === canonicalJson(tag) &&
    save.isPublic === scope.isPublic &&
    save.isMature === scope.isMature &&
    sha256(canonicalJson(payload.workflow ?? null)) === tag.workflowDigest &&
    typeof payload.promptString === 'string' &&
    provenance?.promptHash === sha256(payload.promptString) &&
    provenance.workflowHash === tag.workflowDigest &&
    provenance.requireCompletionProof === true &&
    completion.status === 'VERIFIED' &&
    completion.verified === true &&
    completion.workflowHash === tag.workflowDigest &&
    completion.promptHash === provenance.promptHash &&
    completion.workflowPromptHash === provenance.workflowPromptHash &&
    hash(completion.imageHash) &&
    hashArtImageData(outputBase64) === completion.imageHash
  )
}
