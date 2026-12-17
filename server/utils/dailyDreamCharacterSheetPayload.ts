import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { dailyDreamKey } from '~/utils/dailyDreamIdentity'
import {
  buildDailyDreamCharacterReferenceWorkflow,
  type DailyDreamResolvedImageModel,
} from './dailyDreamImageWorkflow'
import { canonicalJson, enrichArtJobPayload, sha256 } from './artJobProvenance'
import { artRequestKeyFingerprint } from './artRequestKey'
import { MAX_SHEET_INGREDIENT_CHARS } from './dailyDreamSheetIngredients'
import { assertQueuedArtPromptContract } from './artJobQueueSettings'

const MAX_SOURCE_BYTES = 8 * 1024 * 1024
const MAX_SOURCE_PIXELS = 4 * 1024 * 1024
const VIEWS = [
  'full body front view, neutral standing pose',
  'full body side profile, neutral standing pose',
  'full body rear view, neutral standing pose',
  'full body three quarter view, neutral standing pose',
  'head and shoulders, neutral expression',
  'head and shoulders, smiling expression',
  'head and shoulders, surprised expression',
  'head and shoulders, determined expression',
] as const
const positiveId = (value: number) =>
  Number.isSafeInteger(value) && value > 0 && value <= 2147483647
const digest = (value: string) => /^[a-f0-9]{64}$/.test(value)

type Scope = { userId: number; isPublic: boolean; isMature: boolean }
type Source = {
  characterId: number
  artImageId: number
  compactPrompt: string
  base64: string
  fileType: string
  sourceImageHash: string
}

/** Inputs are server-resolved snapshots, not arbitrary member-provided bytes,
 * model paths or graphs. This adapter does not authorize or enqueue jobs.
 * The caller must revalidate ACL, profile identity and live worker capability
 * against the frozen run at admission. */
export async function buildDailyDreamCharacterSheetPayload(input: {
  scope: Scope
  runKey: string
  stepKey: string
  ordinal: number
  source: Source
  model: DailyDreamResolvedImageModel
  profileDigest: string
  ingredients?: readonly string[]
}) {
  const { scope, source, model, ordinal, profileDigest } = input
  const ingredients = input.ingredients ?? []
  if (
    !Array.isArray(ingredients) ||
    ingredients.some(
      (clause) => typeof clause !== 'string' || !clause.trim(),
    ) ||
    ingredients.join(', ').length > MAX_SHEET_INGREDIENT_CHARS
  )
    throw new Error('Invalid frozen character-sheet ingredients.')
  const runKey = dailyDreamKey(input.runKey)
  const stepKey = dailyDreamKey(input.stepKey)
  if (
    !positiveId(scope.userId) ||
    typeof scope.isPublic !== 'boolean' ||
    typeof scope.isMature !== 'boolean' ||
    !positiveId(source.characterId) ||
    !positiveId(source.artImageId) ||
    !Number.isInteger(ordinal) ||
    ordinal < 1 ||
    ordinal > 20 ||
    model.engine !== 'comfy' ||
    !digest(profileDigest) ||
    !digest(source.sourceImageHash) ||
    typeof source.compactPrompt !== 'string' ||
    !source.compactPrompt.trim() ||
    source.compactPrompt.length > 1000 ||
    typeof source.base64 !== 'string' ||
    source.base64.length > Math.ceil(MAX_SOURCE_BYTES / 3) * 4 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(source.base64)
  )
    throw new Error('Invalid frozen character reference.')
  const bytes = Buffer.from(source.base64, 'base64')
  if (
    !bytes.length ||
    bytes.length > MAX_SOURCE_BYTES ||
    bytes.toString('base64') !== source.base64 ||
    createHash('sha256').update(bytes).digest('hex') !== source.sourceImageHash
  )
    throw new Error('Character reference bytes changed.')
  const image = sharp(bytes, {
    limitInputPixels: MAX_SOURCE_PIXELS,
    failOn: 'error',
  })
  const metadata = await image.metadata()
  const format =
    source.fileType.toLowerCase() === 'jpg'
      ? 'jpeg'
      : source.fileType.toLowerCase()
  if (
    !['png', 'jpeg', 'webp'].includes(format) ||
    metadata.format !== format ||
    (metadata.pages ?? 1) !== 1 ||
    !metadata.width ||
    !metadata.height ||
    metadata.width * metadata.height > MAX_SOURCE_PIXELS ||
    metadata.width > 2048 ||
    metadata.height > 2048
  )
    throw new Error('Unsupported character reference image.')
  // Decode the bounded image, not just a plausible header.
  await image.raw().toBuffer()

  const view = VIEWS[(ordinal - 1) % VIEWS.length]!
  const identity = {
    version: 1,
    runKey,
    stepKey,
    characterId: source.characterId,
    ordinal,
  }
  const requestKey =
    'ddsheet:' + sha256(canonicalJson({ userId: scope.userId, ...identity }))
  const seed = Number.parseInt(sha256(requestKey).slice(0, 7), 16)
  const name = 'ddsheet-' + sha256(requestKey).slice(0, 32) + '.' + format
  const promptString = [
    source.compactPrompt.replace(/\s+/g, ' ').trim(),
    ...ingredients,
    view,
    'consistent character design, matching clothing and colors, plain background',
  ].join(', ')
  const workflow = buildDailyDreamCharacterReferenceWorkflow(
    model,
    promptString,
    seed,
    name,
  )
  const tag = {
    ...identity,
    sourceImageId: source.artImageId,
    sourceImageHash: source.sourceImageHash,
    profileDigest,
    workflowDigest: sha256(canonicalJson(workflow)),
    seed,
  }
  const raw = {
    engine: 'comfy',
    requestKey,
    promptString,
    workflow,
    images: [
      { name, imageData: 'data:image/' + format + ';base64,' + source.base64 },
    ],
    resources: {
      checkpointResourceId: model.checkpointId,
      checkpointName: model.checkpoint,
    },
    save: {
      isPublic: scope.isPublic,
      isMature: scope.isMature,
      designer: 'Dream Studio',
      artCollectionIds: [],
    },
    dreamStudioDerivative: tag,
  }
  assertQueuedArtPromptContract('COMFY', raw)
  const { payload } = enrichArtJobPayload('COMFY', raw, {
    projectSlug: 'daily-dream-studio',
    idempotencyKey: requestKey,
    requireCompletionProof: true,
  })
  return {
    engine: 'COMFY' as const,
    userId: scope.userId,
    projectSlug: 'daily-dream-studio',
    priority: 100,
    attemptFingerprint: artRequestKeyFingerprint(requestKey),
    payload: JSON.stringify(payload),
    receipt: { requestKey, tag, scope },
  }
}
