// /server/api/art/enqueue.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { authAndGate } from '../../utils/comfyGate'
import {
  ART_REQUEST_KEY_REUSABLE_STATUSES,
  artRequestKeyFingerprint,
  normalizeArtRequestKey,
} from '../../utils/artRequestKey'
import { resolveEnqueueLoraResource } from '../../utils/artLoraResource'
import {
  assertOwnedActiveArtCollectionIds,
  normalizeRequestedArtCollectionIds,
} from '../../utils/generatedArtCollections'
import {
  buildDefaultComfyWorkflow,
  buildSdxlImg2ImgWorkflow,
} from '../comfy/sdxl/utils/workflow'
import { buildFluxWorkflowFromRequest } from '../comfy/flux/utils/workflow'
import { buildKrea2WorkflowFromRequest } from '../comfy/krea2/utils/workflow'
import { extractWorkflowPrompt } from '../comfy/utils/engineWorkflow'
import {
  buildFlux2KleinEditWorkflowFromRequest,
  buildFlux2KleinWorkflowFromRequest,
} from '../comfy/flux2/utils/workflow'
import { buildZImageWorkflowFromRequest } from '../comfy/zimage/utils/workflow'
import {
  ACESTEP_MAX_BPM,
  ACESTEP_MAX_SECONDS,
  ACESTEP_MIN_BPM,
  ACESTEP_MIN_SECONDS,
  aceStepTimeoutSeconds,
  buildAceStepSongWorkflow,
} from '../comfy/acestep/utils/workflow'
import {
  buildKontextWorkflow,
  getKontextImageExtension,
} from '../comfy/kontext/utils/workflow'
import {
  buildLtxImageToVideoWorkflow,
  ltxFrameCount,
} from '../comfy/ltx/utils/imageToVideoWorkflow'
import { normalizeVideoOutputFormat } from '../comfy/utils/videoOutput'
import { applyVideoLoraChain } from '../comfy/utils/videoLoraChain'
import {
  effectiveWanMode,
  validateVideoModelSelection,
  type VideoModelPaths,
  type WanVideoMode,
} from '~/utils/videoModelResources'
import { effectiveShowMature } from '~/server/utils/contentAccess'
import {
  applyVideoImageFit,
  normalizeVideoImageFit,
} from '../comfy/utils/videoImageFit'
import {
  buildWanImageToVideoWorkflow,
  wanFrameCount,
} from '../comfy/wan/utils/imageToVideoWorkflow'
import {
  checkArtPromptContract,
  type ArtPromptViolation,
} from '../../utils/artPromptContract'
import {
  applyArtFacetsToPayload,
  normalizeArtFacetIds,
  resolveArtFacetSelection,
  enforceArtReferenceVisibility,
} from '../../utils/artFacetSelection'
import {
  buildEntityArtPrompt,
  prepareEntityArtEnqueue,
  type EntityArtRequest,
} from '../../utils/entityArt'

import { resolveArtRandomReferenceReplay } from '../../utils/artRandomReferenceReplay'
import { requireDailyDreamMember } from '../../utils/dailyDreamRequests'
import {
  prepareDreamArtSetDispatch,
  assertDreamArtSetReplay,
  createDreamArtSetJob,
} from '../../utils/dreamArtSetDispatch'
import { isDreamArtSetRequestKey } from '~/utils/dreamArtSetReceipt'
import { isDreamCreationArtKey } from '../../utils/dailyDreamCreationArtPayload'
import { isDreamDerivativeArtKey } from '../../utils/dailyDreamDerivativeClaimContract'

const ART_FACET_WORKFLOW_KEY = '__kindRobotsFacetSelection'

type EnqueueEngine =
  | 'a1111'
  | 'comfy'
  | 'sdxl-img2img'
  | 'flux'
  | 'krea2'
  | 'flux2'
  | 'kontext'
  | 'ltx'
  | 'wan'
  | 'zimage'
  | 'acestep'

type JsonRecord = Record<string, unknown>

type NarrativeEnqueueContext = {
  product: 'storybook' | 'taskmaster' | 'davinci'
  sessionId: string
  beatId: string
  moment: string
  dedupeKey: string
}

// brainstorm/t-016: kept separate from NarrativeEnqueueContext rather than
// widening its product union -- that shape's beatId/moment/dedupeKey exist
// for narrative-beat dedup (see narrativeRequest below), which Brainstorm
// candidates have no equivalent of. This is provenance-only: it never gates
// or deduplicates the request, it just gets tagged onto the ArtJob payload
// (mirrors how entityArt/narrativeContext do the same) so the job stays
// traceable back to its BrainstormSession/candidate/source.
type BrainstormEnqueueContext = {
  product: 'brainstorm'
  candidateId: string
  sessionId: number | null
  source?: {
    modelType: string
    id?: number | null
    slug?: string | null
  } | null
}

type ArtEnqueueRequest = {
  engine?: string | null
  promptString?: string | null
  prompt?: string | null
  artPrompt?: string | null
  basePromptString?: string | null
  facetIds?: number[] | null
  negativePrompt?: string | null
  checkpoint?: string | null
  sampler?: string | null
  scheduler?: string | null
  steps?: number | null
  cfg?: number | null
  cfgHalf?: boolean | null
  guidance?: number | null
  denoise?: number | null
  seed?: number | null
  originalWeight?: number | null
  width?: number | null
  height?: number | null
  variant?: 'dev' | 'schnell' | null
  jsonPrompt?: Record<string, unknown> | unknown[] | null
  loraName?: string | null
  loraStrength?: number | null
  loras?: Array<{
    resourceId?: number | null
    name?: string | null
    strength?: number | null
  }> | null
  checkpointResourceId?: number | null
  videoCheckpointResourceId?: number | null
  videoLowCheckpointResourceId?: number | null
  videoWanMode?: WanVideoMode | null
  /** Internal only: server-resolved paths, NEVER trusted from the request. */
  videoModelPaths?: VideoModelPaths | null
  loraResourceIds?: number[] | null
  // Kontext base-UNet override (coloring-book/t-039). `.gguf` keeps the
  // UnetLoaderGGUF path, `.safetensors` switches to core UNETLoader. Unset
  // preserves the previous hardcoded default.
  unetName?: string | null
  unetWeightDtype?: string | null
  designer?: string | null
  isPublic?: boolean | null
  isMature?: boolean | null
  serverId?: number | null
  serverName?: string | null
  projectSlug?: string | null
  /** Stable caller name for this request; see server/utils/artRequestKey.ts. */
  requestKey?: string | null
  artCollectionId?: number | null
  artCollectionIds?: number[] | null
  priority?: number | null
  narrativeContext?: NarrativeEnqueueContext | null
  brainstormContext?: BrainstormEnqueueContext | null
  sourceImageBase64?: string | null
  firstImageBase64?: string | null
  secondImageBase64?: string | null
  durationSeconds?: number | null
  fps?: number | null
  frameRate?: number | null
  loop?: boolean | null
  outputFormat?: string | null
  presetId?: string | null
  imageFit?: string | null
  renderScale?: number | null
  latentUpscaleModel?: string | null
  refineSampler?: string | null
  refineSigmas?: string | null
  timeoutSeconds?: number | null
  // acestep (music-video/t-010): promptString carries the style tags; the
  // lyrics ride separately so the image prompt contract never reads them.
  lyrics?: string | null
  bpm?: number | null
  keyscale?: string | null
  timeSignature?: string | null
  language?: string | null
  workflow?: Record<string, unknown> | null
  randomReferenceReplay?: unknown
  entityArt?: EntityArtRequest | null
}

type SaveBlock = {
  isPublic: boolean
  isMature: boolean
  designer: string | null
  artCollectionIds: number[]
}

type QueuedImage = { name: string; imageData: string }

const ENGINE_ALIASES: Record<string, EnqueueEngine> = {
  krea: 'krea2',
  'krea-2': 'krea2',
  'krea2-turbo': 'krea2',
  klein: 'flux2',
  'flux2-klein': 'flux2',
  'flux-2': 'flux2',
  sdxl: 'comfy',
  'z-image': 'zimage',
  zimageturbo: 'zimage',
  'z-image-turbo': 'zimage',
  'sdxl-restyle': 'sdxl-img2img',
  'sdxl-i2i': 'sdxl-img2img',
  'sdxl-image': 'sdxl-img2img',
  'ace-step': 'acestep',
  ace: 'acestep',
}
/*
 * Lanes whose text encoder is CLIP reading danbooru-style tags (SD 1.5, SDXL,
 * Pony, Illustrious) rather than a T5/Qwen encoder that follows instructions.
 * They get the tag-style entity context; see EntityArtPromptStyle in
 * server/utils/entityArt.ts for what the prose block does to a Pony prompt.
 * krea2/flux2/kontext/zimage are Flux- or Qwen-family and stay on prose.
 */
const TAG_PROMPT_ENGINES = new Set<EnqueueEngine>([
  'a1111',
  'comfy',
  'sdxl-img2img',
])

const VIDEO_ENGINES = new Set<EnqueueEngine>(['ltx', 'wan'])
/*
 * Audio lanes. The art prompt contract is about what a caption-conditioned
 * image model paints; song tags and lyrics are neither, so it is not applied,
 * and Facets / entity art (which rewrite promptString) are refused because the
 * provenance check needs promptString to equal the graph's tags verbatim.
 */
const AUDIO_ENGINES = new Set<EnqueueEngine>(['acestep'])
const GATE_ENGINE: Record<
  EnqueueEngine,
  'comfy' | 'flux' | 'kontext' | 'ltx' | 'wan'
> = {
  a1111: 'comfy',
  comfy: 'comfy',
  'sdxl-img2img': 'comfy',
  flux: 'flux',
  krea2: 'comfy',
  flux2: 'comfy',
  kontext: 'kontext',
  ltx: 'ltx',
  wan: 'wan',
  // Z-Image loads its own UNet/CLIP/VAE, so it gates as an ordinary comfy job.
  zimage: 'comfy',
  // Bills like a 1024 still. Fine while the music video creator is admin-only.
  acestep: 'comfy',
}
const SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]*$/
const DEFAULT_ENQUEUE_PRIORITY = 100
const DEFAULT_ENQUEUE_ENGINE: EnqueueEngine = 'krea2'

function resourcePreviewAttemptFingerprint(
  metadata: {
    entityType: string
    entityId: number
    field: string
    mode: string
  } | null,
): string | null {
  if (
    metadata?.entityType !== 'resource' ||
    metadata.mode !== 'recreate' ||
    !Number.isInteger(metadata.entityId) ||
    metadata.entityId <= 0
  ) {
    return null
  }
  return `resource-preview:${metadata.entityId}:${metadata.field}`
}

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonRecord)
    : {}
}

function narrativeRequest(
  body: ArtEnqueueRequest | null,
): NarrativeEnqueueContext | null {
  const raw = asRecord(body?.narrativeContext)
  if (!Object.keys(raw).length) return null

  const product = String(raw.product || '')
  const sessionId = String(raw.sessionId || '').trim()
  const beatId = String(raw.beatId || '').trim()
  const moment = String(raw.moment || '').trim()
  const dedupeKey = String(raw.dedupeKey || '').trim()
  const allowedMoments = new Set([
    'opening',
    'chapter',
    'location',
    'character-introduction',
    'pivotal-event',
    'finale',
  ])

  if (
    product !== 'storybook' &&
    product !== 'taskmaster' &&
    product !== 'davinci'
  ) {
    throw createError({
      statusCode: 400,
      message: 'Invalid narrative product.',
    })
  }
  if (!sessionId || sessionId.length > 160 || !beatId || beatId.length > 160) {
    throw createError({
      statusCode: 400,
      message: 'Invalid narrative session or beat identity.',
    })
  }
  if (!allowedMoments.has(moment)) {
    throw createError({
      statusCode: 400,
      message: 'Invalid narrative art moment.',
    })
  }

  const expectedKey = [product, sessionId, beatId, moment].join(':')
  if (dedupeKey !== expectedKey || dedupeKey.length > 400) {
    throw createError({
      statusCode: 400,
      message: 'Invalid narrative art dedupe key.',
    })
  }

  return { product, sessionId, beatId, moment, dedupeKey }
}

function brainstormRequest(
  body: ArtEnqueueRequest | null,
): BrainstormEnqueueContext | null {
  const raw = asRecord(body?.brainstormContext)
  if (!Object.keys(raw).length) return null

  const candidateId = String(raw.candidateId || '').trim()
  if (!candidateId || candidateId.length > 200) {
    throw createError({
      statusCode: 400,
      message: 'Invalid Brainstorm candidate id.',
    })
  }

  const rawSessionId = Number(raw.sessionId)
  const sessionId =
    Number.isInteger(rawSessionId) && rawSessionId > 0 ? rawSessionId : null

  const rawSource = asRecord(raw.source)
  const sourceModelType = String(rawSource.modelType || '').trim()
  const source = sourceModelType
    ? {
        modelType: sourceModelType.slice(0, 80),
        ...(Number.isInteger(Number(rawSource.id)) && Number(rawSource.id) > 0
          ? { id: Number(rawSource.id) }
          : {}),
        ...(typeof rawSource.slug === 'string' && rawSource.slug.trim()
          ? { slug: rawSource.slug.trim().slice(0, 160) }
          : {}),
      }
    : null

  return { product: 'brainstorm', candidateId, sessionId, source }
}

function facetRequest(body: ArtEnqueueRequest | null): {
  facetIds: number[]
  basePromptString: string
  facetBudget?: number
} {
  const carrier = asRecord(asRecord(body?.workflow)[ART_FACET_WORKFLOW_KEY])
  const directIds = normalizeArtFacetIds(body?.facetIds)
  const carrierIds = normalizeArtFacetIds(carrier.facetIds)
  return {
    facetIds: directIds.length ? directIds : carrierIds,
    facetBudget:
      typeof carrier.facetBudget === 'number' &&
      Number.isInteger(carrier.facetBudget) &&
      carrier.facetBudget >= 0 &&
      carrier.facetBudget <= 480
        ? carrier.facetBudget
        : undefined,
    basePromptString: String(
      body?.basePromptString || carrier.basePromptString || '',
    ).trim(),
  }
}

function normalizeEngine(value: unknown): EnqueueEngine {
  const raw = String(value || DEFAULT_ENQUEUE_ENGINE).toLowerCase()
  const engine = ENGINE_ALIASES[raw] ?? raw
  if (
    engine === 'a1111' ||
    engine === 'comfy' ||
    engine === 'sdxl-img2img' ||
    engine === 'flux' ||
    engine === 'krea2' ||
    engine === 'flux2' ||
    engine === 'kontext' ||
    engine === 'ltx' ||
    engine === 'wan' ||
    engine === 'zimage' ||
    engine === 'acestep'
  ) {
    return engine
  }
  throw createError({
    statusCode: 400,
    message:
      engine === 'openai'
        ? 'OpenAI generation is synchronous; call the OpenAI image endpoint instead.'
        : `Unsupported enqueue engine "${engine}".`,
  })
}

export default defineEventHandler(async (event) => {
  try {
    const rawBody = (await readBody(event)) as
      (ArtEnqueueRequest & { dreamArtSetId?: unknown }) | null
    const dreamSet =
      rawBody && Object.prototype.hasOwnProperty.call(rawBody, 'dreamArtSetId')
        ? await prepareDreamArtSetDispatch(
            rawBody,
            await requireDailyDreamMember(event),
          )
        : null
    const body: ArtEnqueueRequest | null = dreamSet?.body ?? rawBody
    const engine = normalizeEngine(body?.engine)
    const requestedPrompt = String(
      body?.promptString || body?.artPrompt || body?.prompt || '',
    ).trim()
    if (!requestedPrompt) {
      throw createError({
        statusCode: 400,
        message: 'Missing required field: "promptString".',
      })
    }

    const projectSlug = body?.projectSlug?.trim().toLowerCase() || null
    if (projectSlug && !SLUG_PATTERN.test(projectSlug)) {
      throw createError({ statusCode: 400, message: 'Invalid projectSlug.' })
    }
    // Validated before the mana gate: a malformed key is the caller's bug, not a charge.
    const requestKey = normalizeArtRequestKey(body?.requestKey)
    if (
      isDreamCreationArtKey(requestKey) ||
      isDreamDerivativeArtKey(requestKey)
    )
      throw createError({
        statusCode: 400,
        message: 'Reserved Dream Studio creation key.',
      })
    if (!dreamSet && isDreamArtSetRequestKey(requestKey))
      throw createError({
        statusCode: 400,
        message: 'Reserved Art Set request key.',
      })
    const narrativeContext = narrativeRequest(body)
    const brainstormContext = brainstormRequest(body)
    if (AUDIO_ENGINES.has(engine)) assertPlainAudioRequest(body)

    const videoFrames = VIDEO_ENGINES.has(engine)
      ? resolveVideoFrames(engine, body)
      : null
    const gate = await authAndGate(event, {
      engine: GATE_ENGINE[engine],
      steps: body?.steps ?? null,
      width: body?.width ?? null,
      height: body?.height ?? null,
      frames: videoFrames,
      serverId: body?.serverId ?? null,
    })
    if (dreamSet && (gate.user.id !== dreamSet.userId || !gate.free))
      throw createError({
        statusCode: 403,
        message:
          'Art Sets require an eligible free Family or Admin generation account.',
      })
    const isAdmin = gate.isAdmin
    const requestedArtCollectionIds = await assertOwnedActiveArtCollectionIds(
      prisma,
      normalizeRequestedArtCollectionIds(body),
      gate.user.id,
    )
    const entityArt = body?.entityArt
      ? await prepareEntityArtEnqueue(event, prisma, body.entityArt, {
          user: { id: gate.user.id },
          isAdmin,
        })
      : null

    if (
      entityArt?.metadata.mode === 'img2img' &&
      engine !== 'sdxl-img2img' &&
      engine !== 'kontext' &&
      engine !== 'krea2'
    ) {
      throw createError({
        statusCode: 400,
        message: 'Entity img2img supports Krea 2, SDXL img2img or Kontext.',
      })
    }
    if (
      entityArt?.metadata.mode === 'recreate' &&
      (engine === 'sdxl-img2img' || engine === 'kontext')
    ) {
      throw createError({
        statusCode: 400,
        message:
          'Entity recreation requires a prompt-only engine such as Krea 2.',
      })
    }

    const resourcePreviewFingerprint = resourcePreviewAttemptFingerprint(
      entityArt?.metadata ?? null,
    )
    if (resourcePreviewFingerprint) {
      const existingPreviewJob = await prisma.artJob.findFirst({
        where: {
          userId: gate.user.id,
          attemptFingerprint: resourcePreviewFingerprint,
          status: { in: ['PENDING', 'RUNNING'] },
        },
        orderBy: { createdAt: 'desc' },
      })
      if (existingPreviewJob) {
        event.node.res.statusCode = 200
        return {
          success: true,
          message: 'Existing Resource preview art job reused.',
          statusCode: 200,
          data: {
            jobId: existingPreviewJob.id,
            status: existingPreviewJob.status,
            deduplicated: true,
            mana: { charged: 0 },
          },
        }
      }
    }

    /*
     * ONE REQUEST, ONE RENDER. A caller that names its request (Conductor's
     * ledger cells) gets its existing live or finished job back instead of a
     * second render when it resubmits -- which is exactly what happens after a
     * killed session or a timed-out workflow lost the job id it had written to
     * disk. FAILED/CANCELLED jobs are not reused, so a failed cell re-renders.
     * A Resource preview keeps its own fingerprint (that column holds one).
     */
    const requestKeyFingerprint =
      requestKey && !resourcePreviewFingerprint
        ? artRequestKeyFingerprint(requestKey)
        : null
    if (requestKeyFingerprint && !dreamSet) {
      const existingRequestJob = await prisma.artJob.findFirst({
        where: {
          userId: gate.user.id,
          attemptFingerprint: requestKeyFingerprint,
          status: { in: [...ART_REQUEST_KEY_REUSABLE_STATUSES] },
        },
        orderBy: { id: 'desc' },
      })
      if (existingRequestJob) {
        event.node.res.statusCode = 200
        return {
          success: true,
          message: 'Existing art job for this requestKey reused.',
          statusCode: 200,
          data: {
            jobId: existingRequestJob.id,
            status: existingRequestJob.status,
            artImageId: existingRequestJob.artImageId,
            deduplicated: true,
            mana: { charged: 0 },
          },
        }
      }
    }

    const bodyWithEntityArt: ArtEnqueueRequest | null =
      entityArt?.sourceImageBase64
        ? { ...(body ?? {}), sourceImageBase64: entityArt.sourceImageBase64 }
        : body

    if (narrativeContext) {
      const existingJob = await prisma.artJob.findFirst({
        where: {
          userId: gate.user.id,
          projectSlug,
          status: { notIn: ['FAILED', 'CANCELLED'] },
          payload: {
            contains: `"dedupeKey":"${narrativeContext.dedupeKey}"`,
          },
        },
        orderBy: { createdAt: 'desc' },
      })

      if (existingJob) {
        event.node.res.statusCode = 200
        return {
          success: true,
          message: 'Existing narrative art job reused.',
          statusCode: 200,
          data: {
            jobId: existingJob.id,
            status: existingJob.status,
            deduplicated: true,
            mana: { charged: 0 },
          },
        }
      }
    }

    const randomReferences =
      body?.randomReferenceReplay == null
        ? null
        : await resolveArtRandomReferenceReplay({
            raw: body.randomReferenceReplay,
            engine,
            checkpoint: body.checkpoint,
            userId: gate.user.id,
            isAdmin,
            prompt: requestedPrompt,
            facetIds: facetRequest(body).facetIds,
            facetBasePrompt: facetRequest(body).basePromptString,
            isMature: body.isMature === true,
            isPublic: body.isPublic ?? true,
          })
    const resolvedLora = await resolveEnqueueLoraResource({
      body: (bodyWithEntityArt ?? {}) as ArtEnqueueRequest &
        Record<string, unknown>,
      engine,
      userId: gate.user.id,
      isAdmin,
    })
    let resolvedBody = resolvedLora.body as ArtEnqueueRequest
    if (randomReferences) {
      if (
        randomReferences.loraIds.some(
          (id) => !resolvedLora.resourceIds.includes(id),
        )
      ) {
        throw createError({
          statusCode: 400,
          message: 'Rolled LoRA missing from enqueue selection.',
        })
      }
      resolvedBody = {
        ...resolvedBody,
        isMature: Boolean(resolvedBody.isMature || randomReferences.isMature),
        isPublic: randomReferences.isPublic && (resolvedBody.isPublic ?? true),
      }
    }
    if (VIDEO_ENGINES.has(engine)) {
      const mode = effectiveWanMode(
        resolvedBody.videoWanMode,
        Boolean(resolvedBody.secondImageBase64?.trim()),
      )
      const id = resolvedBody.videoCheckpointResourceId
      const lowId = resolvedBody.videoLowCheckpointResourceId
      const ids = [id, lowId].filter(
        (value): value is number => value !== null && value !== undefined,
      )
      if (ids.some((value) => !Number.isInteger(value) || value < 1)) {
        throw createError({
          statusCode: 400,
          message: 'Invalid video model Resource ID.',
        })
      }
      const modelResources = ids.length
        ? await prisma.resource.findMany({
            where: {
              id: { in: ids },
              isActive: true,
              OR: isAdmin
                ? undefined
                : [{ isPublic: true }, { userId: gate.user.id }],
            },
            select: {
              id: true,
              name: true,
              localPath: true,
              resourceType: true,
              supportedServer: true,
              generation: true,
              description: true,
              isActive: true,
              isMature: true,
            },
          })
        : []
      let selection: ReturnType<typeof validateVideoModelSelection>
      try {
        selection = validateVideoModelSelection({
          engine: engine as 'ltx' | 'wan',
          mode,
          ids: {
            videoCheckpointResourceId: id,
            videoLowCheckpointResourceId: lowId,
          },
          resources: modelResources,
        })
      } catch (error) {
        throw createError({
          statusCode: 400,
          message:
            error instanceof Error
              ? error.message
              : 'Invalid video checkpoint selection.',
        })
      }
      // Account consent and restrictive CHILD roles remain authoritative even
      // when a caller knows the ID of a mature model Resource.
      if (selection.isMature) {
        const consent = await prisma.user.findUnique({
          where: { id: gate.user.id },
          select: {
            showMature: true,
            Role: true,
            UserRoles: { select: { role: true } },
          },
        })
        if (!effectiveShowMature(consent)) {
          throw createError({
            statusCode: 403,
            message: 'Mature video checkpoints require mature-content opt-in.',
          })
        }
      }
      // Replace caller-supplied workflow model paths with catalog-verified ones,
      // including on default-model jobs. Mature checkpoints force private output.
      const upgradesMaturity = selection.isMature && !resolvedBody.isMature
      resolvedBody = {
        ...resolvedBody,
        videoWanMode: mode,
        videoModelPaths: selection.paths,
        ...(upgradesMaturity ? { isMature: true, isPublic: false } : {}),
        checkpointResourceId: selection.selectedIds[0] ?? null,
      }
    }

    const requestedFacets = facetRequest(resolvedBody)
    if (randomReferences)
      requestedFacets.facetBudget = randomReferences.facetBudget
    const basePromptString = requestedFacets.basePromptString || requestedPrompt
    const contextualBasePrompt = entityArt
      ? buildEntityArtPrompt(basePromptString, entityArt.target, {
          style: TAG_PROMPT_ENGINES.has(engine) ? 'tags' : 'prose',
        })
      : basePromptString
    const facets = await resolveArtFacetSelection({
      facetIds: requestedFacets.facetIds,
      userId: gate.user.id,
      isAdmin,
      includeMature: Boolean(resolvedBody.isMature),
    })

    if (dreamSet)
      await assertDreamArtSetReplay(dreamSet, randomReferences, facets)
    const visibilityPayload: Record<string, unknown> = {
      save: {
        isPublic: resolvedBody.isPublic ?? true,
        isMature: resolvedBody.isMature ?? false,
      },
    }
    enforceArtReferenceVisibility(visibilityPayload, facets)
    const visibility = asRecord(visibilityPayload.save)
    const save = {
      isPublic: visibility.isPublic === true,
      isMature: visibility.isMature === true,
      designer: resolvedBody.designer?.trim() || null,
      artCollectionIds: requestedArtCollectionIds,
    }
    /*
     * Check the CALLER'S OWN text, before any entity context is composed into
     * it. This is the contract's authoring signal and it is a separate job
     * from checking the render below. Neither one blocks -- see the note at
     * the bottom of this pair.
     *
     * Both are needed, because they fail in opposite directions.
     * `buildKreaSemanticPrompt` SANITIZES: it rewrites "a red cube, no
     * bystanders, plain ground" to "a red cube, plain ground" on the way to the
     * CLIP node. So gating only the graph would accept a prompt whose author
     * wrote a negation, silently, and leave that negation sitting in the stored
     * artPrompt to be re-sent forever -- which is the exact condition the
     * 2026-09-19 repair pass existed to clean up across 1,154 records.
     *
     * `basePromptString` is the right string for this and the composed one is
     * not: the entity's Description and Effect are not the caller's art
     * direction, and judging them is what produced 13 false refusals.
     */
    type PromptWarning = ArtPromptViolation & { scope: 'author' | 'render' }
    const isAudio = AUDIO_ENGINES.has(engine)
    const promptWarnings: PromptWarning[] = isAudio
      ? []
      : checkArtPromptContract({
          prompt: basePromptString,
          engine,
          steps: resolvedBody.steps ?? null,
          cfg: resolvedBody.cfg ?? null,
        }).map((violation) => ({ ...violation, scope: 'author' }))

    const previewPayload: Record<string, unknown> = {}
    const promptString = applyArtFacetsToPayload(
      previewPayload,
      contextualBasePrompt,
      facets,
      requestedFacets.facetBudget,
    )

    const priority = Number.isInteger(resolvedBody.priority)
      ? Number(resolvedBody.priority)
      : DEFAULT_ENQUEUE_PRIORITY

    const { jobEngine, payload } = buildJobPayload(engine, {
      body: resolvedBody,
      promptString,
      save,
      loraRecommendedCfgs: resolvedLora.recommendedCfgs,
    })
    applyArtFacetsToPayload(
      payload,
      contextualBasePrompt,
      facets,
      requestedFacets.facetBudget,
    )
    if (randomReferences)
      payload.randomReferenceProvenance = randomReferences.provenance
    if (narrativeContext) payload.narrativeContext = narrativeContext
    if (brainstormContext) payload.brainstormContext = brainstormContext
    if (entityArt) payload.entityArt = entityArt.metadata
    if (resourcePreviewFingerprint)
      payload.attemptFingerprint = resourcePreviewFingerprint
    else if (requestKeyFingerprint) {
      payload.attemptFingerprint = requestKeyFingerprint
      payload.requestKey = requestKey
    }

    /*
     * And check the string the renderer actually receives, not the caller's
     * `promptString`. For krea2 the two are NOT the same: the workflow builder
     * runs the prompt through `buildKreaSemanticPrompt` before it reaches the
     * CLIP node, which is where kind-robots#2896 strips an entity's rules text
     * back out. Gating the pre-semantic string therefore judged words that are
     * never rendered.
     *
     * That is not theoretical. On 2026-09-20 it refused 13 of the negation
     * repair's re-renders whose rendered prompt was clean, quoting phrases --
     * "when the scene", "no single person should", "never for the person" --
     * that existed only in the entity Description `buildEntityArtPrompt`
     * appends. From the caller's end a rejection quoting a phrase absent from the
     * prompt it sent reads as the contract having lost its mind, and the same
     * gate blocks a human re-rendering any Reward whose rules text happens to
     * contain a negation.
     *
     * And gate what the renderer will actually receive, which after the
     * sanitizer is not the caller's text either.
     *
     * Read out of the GRAPH specifically, via `extractWorkflowPrompt`, not via
     * `extractRenderRequest` -- that one prefers `payload.promptString` and only
     * falls back to the CLIP node, which is right for edit/requeue (they want
     * the caller's request) and useless for a gate. The first attempt at this
     * fix used it and was a silent no-op: production reported the new commit and
     * went on quoting the same entity text back. A payload with no graph to read
     * falls back to `promptString` rather than going unchecked.
     */
    let renderedPrompt = promptString
    try {
      const fromGraph = extractWorkflowPrompt(payload)
      if (fromGraph.trim()) renderedPrompt = fromGraph
    } catch {
      // Keep promptString: an un-introspectable payload is still checked.
    }
    if (!isAudio) {
      promptWarnings.push(
        ...checkArtPromptContract({
          prompt: renderedPrompt,
          engine,
          steps: resolvedBody.steps ?? null,
          cfg: resolvedBody.cfg ?? null,
        }).map((violation): PromptWarning => ({
          ...violation,
          scope: 'render',
        })),
      )
    }

    /*
     * ADVISORY, NOT A GATE. Silas, 2026-09-20, after this endpoint had spent a
     * morning refusing legitimate re-renders: "just make prompts that work ...
     * maybe loosen things to a warning when it comes to actually submitting
     * prompts? This shouldn't be an issue that comes to me."
     *
     * Blocking here bought very little and cost a lot. What actually protects
     * the image is `buildKreaSemanticPrompt`, which strips negations and entity
     * rules text out of the caption on its way to the CLIP node whether or not
     * anyone was warned. The contract's real value is telling a PRODUCER that
     * its stored artPrompt needs fixing -- and a 422 is a terrible way to say
     * that, because it lands on whoever pressed Generate rather than on whoever
     * wrote the prompt, and it stops work that would have rendered fine.
     *
     * So the violations ride along on the job instead. `scope: 'author'` is the
     * caller's own text, which a producer can fix at the source;
     * `scope: 'render'` is what reaches the graph, which is the one that would
     * actually show up in the picture. Conductor's repair scripts read stored
     * prompts directly and remain the place this gets cleaned up in bulk.
     *
     * The producer lane (/api/art/queue) still refuses: nothing sanitizes a
     * caller-built workflow, so there the contract is the only thing between a
     * bad prompt and the model.
     */
    if (promptWarnings.length) {
      payload.promptWarnings = promptWarnings
      console.warn(
        `[art/enqueue] prompt contract warnings (${promptWarnings.length}):`,
        promptWarnings.map((w) => `${w.scope}:${w.rule}`).join(', '),
      )
    }

    const provenanceResources = {
      checkpointResourceId:
        Number.isInteger(resolvedBody.checkpointResourceId) &&
        Number(resolvedBody.checkpointResourceId) > 0
          ? Number(resolvedBody.checkpointResourceId)
          : null,
      loraResourceIds: resolvedLora.resourceIds,
      checkpointName: resolvedBody.checkpoint?.trim() || null,
      loraNames: resolvedLora.resourceNames,
      ...(VIDEO_ENGINES.has(engine) && resolvedBody.videoLowCheckpointResourceId
        ? {
            videoLowCheckpointResourceId:
              resolvedBody.videoLowCheckpointResourceId,
          }
        : {}),
    }
    if (
      provenanceResources.checkpointResourceId ||
      provenanceResources.loraResourceIds.length ||
      provenanceResources.checkpointName ||
      provenanceResources.loraNames.length
    ) {
      payload.resources = provenanceResources
    }

    if (dreamSet)
      payload.dreamArtSet = { id: dreamSet.setId, ordinal: dreamSet.ordinal }
    const jobData = {
      engine: jobEngine,
      payload: JSON.stringify(payload),
      attemptFingerprint: resourcePreviewFingerprint ?? requestKeyFingerprint,
      priority,
      projectSlug,
      userId: gate.user.id,
    }
    const result = dreamSet
      ? await createDreamArtSetJob(dreamSet, jobData)
      : {
          job: await prisma.artJob.create({ data: jobData }),
          deduplicated: false,
        }
    const { job } = result
    if (result.deduplicated) {
      event.node.res.statusCode = 200
      return {
        success: true,
        message: 'Existing Art Set image receipt reused.',
        statusCode: 200,
        data: {
          jobId: job.id,
          status: job.status,
          deduplicated: true,
          mana: { charged: 0 },
        },
      }
    }
    const { balance } = await gate.commit(`art-enqueue:${job.id}`)
    event.node.res.statusCode = 201
    return {
      success: true,
      message: 'Art job queued. Poll /api/art/queue/:id until DONE.',
      statusCode: 201,
      data: {
        jobId: job.id,
        status: job.status,
        deduplicated: false,
        mana: { balance, charged: gate.cost },
      },
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Failed to queue art job.',
      statusCode: event.node.res.statusCode,
    }
  }
})

function buildJobPayload(
  engine: EnqueueEngine,
  ctx: {
    body: ArtEnqueueRequest
    promptString: string
    save: SaveBlock
    loraRecommendedCfgs: Array<number | null>
  },
): { jobEngine: 'A1111' | 'COMFY'; payload: Record<string, unknown> } {
  const { body, promptString, save, loraRecommendedCfgs } = ctx
  if (engine === 'a1111') {
    return {
      jobEngine: 'A1111',
      payload: {
        promptString,
        negativePrompt: body.negativePrompt ?? '',
        steps: body.steps ?? null,
        cfg: body.cfg ?? null,
        cfgHalf: body.cfgHalf ?? false,
        width: body.width ?? null,
        height: body.height ?? null,
        sampler: body.sampler ?? null,
        seed: body.seed ?? null,
        checkpoint: body.checkpoint ?? null,
        save,
      },
    }
  }
  if (engine === 'ltx' || engine === 'wan') {
    return buildVideoJobPayload(engine, ctx)
  }
  if (engine === 'acestep') {
    return buildAudioJobPayload(ctx)
  }

  if (engine === 'flux') {
    const source = normalizeArtSourceImage(body.sourceImageBase64, 'flux1')
    const { workflow } = buildFluxWorkflowFromRequest({
      variant: body.variant ?? null,
      // Was omitted, so every Flux job silently rendered base flux1-dev with
      // the caller's LoRA selection discarded. See the LoRA note in
      // server/api/comfy/flux/utils/workflow.ts.
      loras: body.loras ?? null,
      prompt: promptString,
      negativePrompt: body.negativePrompt ?? null,
      width: body.width ?? null,
      height: body.height ?? null,
      steps: body.steps ?? null,
      cfg: body.cfg ?? null,
      guidance: body.guidance ?? null,
      seed: body.seed ?? null,
      sampler: body.sampler ?? null,
      scheduler: body.scheduler ?? null,
      denoise: body.denoise ?? null,
      imageName: source?.name ?? null,
    })
    return {
      jobEngine: 'COMFY',
      payload: {
        workflow,
        promptString,
        ...(source ? { images: [source] } : {}),
        save,
      },
    }
  }

  if (engine === 'zimage') {
    /*
     * No negativePrompt is passed through: the Z-Image graph derives its
     * negative by zeroing the positive conditioning (ConditioningZeroOut), so
     * there is no node for a caller's negative text to reach. cfg and sampler
     * are fixed by the distilled model rather than taken from the request.
     */
    const { workflow } = buildZImageWorkflowFromRequest({
      prompt: promptString,
      width: body.width ?? null,
      height: body.height ?? null,
      steps: body.steps ?? null,
      seed: body.seed ?? null,
      loraName: body.loraName ?? null,
      loraStrength: body.loraStrength ?? null,
      loras: body.loras ?? null,
    })
    return { jobEngine: 'COMFY', payload: { workflow, promptString, save } }
  }

  if (engine === 'krea2') {
    const source = normalizeArtSourceImage(body.sourceImageBase64, 'krea2')
    const { workflow } = buildKrea2WorkflowFromRequest({
      prompt: promptString,
      negativePrompt: body.negativePrompt ?? null,
      width: body.width ?? null,
      height: body.height ?? null,
      steps: body.steps ?? null,
      cfg: body.cfg ?? null,
      seed: body.seed ?? null,
      sampler: body.sampler ?? null,
      scheduler: body.scheduler ?? null,
      denoise: body.denoise ?? null,
      imageName: source?.name ?? null,
      loraName: body.loraName ?? null,
      loraStrength: body.loraStrength ?? null,
      loras: body.loras ?? null,
    })
    return {
      jobEngine: 'COMFY',
      payload: {
        workflow,
        promptString,
        ...(source ? { images: [source] } : {}),
        save,
      },
    }
  }

  if (engine === 'flux2') {
    const source = normalizeArtSourceImage(body.sourceImageBase64, 'flux2')
    const { workflow } = source
      ? buildFlux2KleinEditWorkflowFromRequest({
          prompt: promptString,
          jsonPrompt: body.jsonPrompt ?? null,
          negativePrompt: body.negativePrompt ?? null,
          imageName: source.name,
          steps: body.steps ?? null,
          cfg: body.cfg ?? null,
          seed: body.seed ?? null,
          sampler: body.sampler ?? null,
          loraName: body.loraName ?? null,
          loraStrength: body.loraStrength ?? null,
          loras: body.loras ?? null,
        })
      : buildFlux2KleinWorkflowFromRequest({
          prompt: promptString,
          jsonPrompt: body.jsonPrompt ?? null,
          negativePrompt: body.negativePrompt ?? null,
          width: body.width ?? null,
          height: body.height ?? null,
          steps: body.steps ?? null,
          cfg: body.cfg ?? null,
          seed: body.seed ?? null,
          sampler: body.sampler ?? null,
          scheduler: body.scheduler ?? null,
          denoise: body.denoise ?? null,
          loraName: body.loraName ?? null,
          loraStrength: body.loraStrength ?? null,
          loras: body.loras ?? null,
        })
    return {
      jobEngine: 'COMFY',
      payload: {
        workflow,
        promptString,
        ...(source ? { images: [source] } : {}),
        save,
      },
    }
  }

  if (engine === 'sdxl-img2img') {
    const source = normalizeArtSourceImage(
      body.sourceImageBase64,
      'sdxl_restyle',
      true,
    )
    const { workflow } = buildSdxlImg2ImgWorkflow({
      prompt: promptString,
      negativePrompt: body.negativePrompt ?? null,
      imageName: source!.name,
      checkpoint: body.checkpoint ?? null,
      cfgValue: body.cfg ?? null,
      steps: body.steps ?? null,
      seed: body.seed ?? null,
      sampler: body.sampler ?? null,
      scheduler: body.scheduler ?? null,
      originalWeight: body.originalWeight ?? null,
      denoise: body.denoise ?? null,
      loraName: body.loraName ?? null,
      loraStrength: body.loraStrength ?? null,
      loras: body.loras ?? null,
    })
    return {
      jobEngine: 'COMFY',
      payload: {
        workflow,
        promptString,
        images: [source!],
        save,
      },
    }
  }

  if (engine === 'kontext') {
    const source = normalizeArtSourceImage(
      body.sourceImageBase64,
      'kontext_queue',
      true,
    )
    const workflow = buildKontextWorkflow({
      prompt: promptString,
      imageName: source!.name,
      width: body.width ?? null,
      height: body.height ?? null,
      steps: body.steps ?? null,
      guidance: body.guidance ?? null,
      seed: body.seed ?? null,
      sampler: body.sampler ?? null,
      scheduler: body.scheduler ?? null,
      denoise: body.denoise ?? null,
      originalWeight: body.originalWeight ?? null,
      loraName: body.loraName ?? null,
      loraStrength: body.loraStrength ?? null,
      loras: body.loras ?? null,
      // Optional base-UNet override. Exists so the Kontext checkpoint can be
      // swapped without a deploy while the corrupted-noise defect
      // (coloring-book/t-039) is bisected -- the UNet was hardcoded, so "is the
      // GGUF quant the cause?" was untestable. Unset keeps the default.
      unetName: body.unetName ?? null,
      unetWeightDtype: body.unetWeightDtype ?? null,
    })
    return {
      jobEngine: 'COMFY',
      payload: {
        workflow,
        promptString,
        images: [source!],
        save,
      },
    }
  }

  const workflow = buildDefaultComfyWorkflow({
    prompt: promptString,
    negativePrompt: body.negativePrompt ?? '',
    // null, not 3. A literal default here wins over `input.cfgValue ||
    // profile.cfg` in the builder and made SDXL_DISTILLED_PROFILE.cfg (2)
    // unreachable, so turbo checkpoints rendered over-guided at 3 -- 343 queued
    // LoRA probes on dreamshaperXL Turbo among them. `steps` already deferred
    // to the profile correctly; cfg was the one that did not.
    cfgValue: body.cfg ?? null,
    seed: body.seed ?? null,
    steps: body.steps ?? undefined,
    checkpoint: body.checkpoint ?? null,
    sampler: body.sampler ?? null,
    loraName: body.loraName ?? null,
    loraStrength: body.loraStrength ?? null,
    loras: body.loras ?? null,
    loraRecommendedCfgs,
    width: body.width ?? null,
    height: body.height ?? null,
  })
  return { jobEngine: 'COMFY', payload: { workflow, promptString, save } }
}

function normalizeArtSourceImage(
  raw: string | null | undefined,
  prefix: string,
  required = false,
): QueuedImage | null {
  const trimmed = String(raw || '').trim()
  if (!trimmed) {
    if (required) {
      throw createError({
        statusCode: 400,
        message: 'This image-generation mode requires "sourceImageBase64".',
      })
    }
    return null
  }

  const normalized = trimmed.startsWith('data:image/')
    ? trimmed
    : `data:image/png;base64,${trimmed}`
  const extension = getKontextImageExtension(normalized)
  return {
    name: `kr_${prefix}_${crypto.randomUUID()}.${extension}`,
    imageData: normalized,
  }
}

function normalizeVideoImage(raw: string, slot: 'first' | 'last'): QueuedImage {
  const trimmed = raw.trim()
  const normalized = trimmed.startsWith('data:image/')
    ? trimmed
    : `data:image/png;base64,${trimmed}`
  const extension = getKontextImageExtension(normalized)
  return {
    name: `kr_video_${slot}_${crypto.randomUUID()}.${extension}`,
    imageData: normalized,
  }
}

function requireVideoNumber(
  value: number | null | undefined,
  field: string,
  min: number,
  max: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw createError({
      statusCode: 400,
      message: `Video generation requires numeric "${field}".`,
    })
  }
  if (value < min || value > max) {
    throw createError({
      statusCode: 400,
      message: `Video "${field}" must be between ${min} and ${max}.`,
    })
  }
  return value
}

function resolveVideoFrames(
  engine: EnqueueEngine,
  body: ArtEnqueueRequest | null | undefined,
): number {
  const fps = requireVideoNumber(body?.fps ?? body?.frameRate, 'fps', 1, 60)
  const duration = requireVideoNumber(
    body?.durationSeconds,
    'durationSeconds',
    0.25,
    30,
  )
  return engine === 'wan'
    ? wanFrameCount(duration, fps)
    : ltxFrameCount(duration, fps)
}

function buildVideoJobPayload(
  engine: 'ltx' | 'wan',
  ctx: { body: ArtEnqueueRequest; promptString: string; save: SaveBlock },
): { jobEngine: 'COMFY'; payload: Record<string, unknown> } {
  const { body, promptString, save } = ctx
  const isWan = engine === 'wan'
  const width = requireVideoNumber(body.width, 'width', 64, 2048)
  const height = requireVideoNumber(body.height, 'height', 64, 2048)
  const frameRate = requireVideoNumber(body.fps ?? body.frameRate, 'fps', 1, 60)
  const duration = requireVideoNumber(
    body.durationSeconds,
    'durationSeconds',
    0.25,
    30,
  )

  if (typeof body.loop !== 'boolean') {
    throw createError({
      statusCode: 400,
      message: 'Video generation requires boolean "loop".',
    })
  }
  if (!body.outputFormat?.trim()) {
    throw createError({
      statusCode: 400,
      message: 'Video generation requires "outputFormat".',
    })
  }
  if (body.negativePrompt == null) {
    throw createError({
      statusCode: 400,
      message:
        'Video generation requires explicit "negativePrompt" (empty is allowed).',
    })
  }

  const negativePrompt = body.negativePrompt.trim()
  const images: QueuedImage[] = []
  let firstImageName: string | null = null
  let lastImageName: string | null = null

  if (body.firstImageBase64?.trim()) {
    const first = normalizeVideoImage(body.firstImageBase64, 'first')
    firstImageName = first.name
    images.push(first)
  }
  if (body.secondImageBase64?.trim()) {
    const last = normalizeVideoImage(body.secondImageBase64, 'last')
    lastImageName = last.name
    images.push(last)
  }
  if (
    !firstImageName &&
    !(isWan && body.videoWanMode === 'ti2v' && !lastImageName)
  ) {
    throw createError({
      statusCode: 400,
      message:
        'Select a first image, or choose WAN TI2V for prompt-only video.',
    })
  }

  const loop = body.loop
  const outputFormat = normalizeVideoOutputFormat(body.outputFormat)
  const frames = isWan
    ? wanFrameCount(duration, frameRate)
    : ltxFrameCount(duration, frameRate)
  const renderScale = isWan
    ? 1
    : requireVideoNumber(body.renderScale, 'renderScale', 0.25, 1)
  const latentUpscaleModel = body.latentUpscaleModel?.trim() || null
  const refineSampler = body.refineSampler?.trim() || null
  const refineSigmas = body.refineSigmas?.trim() || null
  const timeoutSeconds =
    body.timeoutSeconds == null
      ? null
      : requireVideoNumber(body.timeoutSeconds, 'timeoutSeconds', 60, 86_400)
  const presetId = body.presetId?.trim() || null

  if (
    !isWan &&
    renderScale < 1 &&
    (!latentUpscaleModel || !refineSampler || !refineSigmas)
  ) {
    throw createError({
      statusCode: 400,
      message:
        'LTX renderScale below 1 requires latentUpscaleModel, refineSampler, and refineSigmas.',
    })
  }

  const workflow = isWan
    ? buildWanImageToVideoWorkflow({
        prompt: promptString,
        negativePrompt,
        firstImageName,
        lastImageName,
        width,
        height,
        duration,
        frameRate,
        seed: body.seed ?? null,
        steps: body.steps ?? null,
        cfg: body.cfg ?? null,
        sampler: body.sampler ?? null,
        scheduler: body.scheduler ?? null,
        outputFormat,
        mode: body.videoWanMode,
        ti2vUnet: body.videoModelPaths?.wanTi2v,
        highNoiseUnet: body.videoModelPaths?.wanHigh,
        lowNoiseUnet: body.videoModelPaths?.wanLow,
      })
    : buildLtxImageToVideoWorkflow({
        prompt: promptString,
        negativePrompt,
        firstImageName: firstImageName!,
        lastImageName,
        width,
        height,
        duration,
        frameRate,
        seed: body.seed ?? null,
        steps: body.steps ?? null,
        cfg: body.cfg ?? null,
        sampler: body.sampler ?? null,
        outputFormat,
        renderScale,
        latentUpscaleModel,
        refineSampler,
        refineSigmas,
        checkpoint: body.videoModelPaths?.ltxCheckpoint,
      })

  applyVideoImageFit(workflow, engine, normalizeVideoImageFit(body.imageFit), {
    width,
    height,
  })

  const videoLoras = applyVideoLoraChain(workflow, engine, {
    loras: body.loras,
    loraName: body.loraName,
    loraStrength: body.loraStrength,
  })

  const renderWidth = Math.max(64, Math.round((width * renderScale) / 8) * 8)
  const renderHeight = Math.max(64, Math.round((height * renderScale) / 8) * 8)

  return {
    jobEngine: 'COMFY',
    payload: {
      workflow,
      promptString,
      images,
      media: 'video',
      timeoutSeconds,
      video: {
        model: engine,
        videoWanMode: body.videoWanMode ?? null,
        videoCheckpointResourceId: body.videoCheckpointResourceId ?? null,
        videoLowCheckpointResourceId: body.videoLowCheckpointResourceId ?? null,
        presetId,
        loop,
        fps: frameRate,
        durationSeconds: duration,
        frames,
        width,
        height,
        renderScale,
        renderWidth,
        renderHeight,
        latentUpscaleModel,
        hasFirstImage: Boolean(firstImageName),
        hasLastImage: Boolean(lastImageName),
        hasLora: videoLoras.length > 0,
        loraCount: videoLoras.length,
        loraStrengths: videoLoras.map((lora) => lora.strength),
        outputFormat,
      },
      save,
    },
  }
}

function assertPlainAudioRequest(body: ArtEnqueueRequest | null): void {
  const facetIds = Array.isArray(body?.facetIds) ? body.facetIds : []
  if (facetIds.length || body?.basePromptString?.trim()) {
    throw createError({
      statusCode: 400,
      message:
        'Song generation does not take Facets; put the style in promptString.',
    })
  }
  if (body?.entityArt || body?.narrativeContext || body?.brainstormContext) {
    throw createError({
      statusCode: 400,
      message:
        'Song generation does not take entity, narrative or brainstorm context.',
    })
  }
}

function requireAudioNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number {
  const parsed = Number(value)
  if (value == null || value === '' || !Number.isFinite(parsed)) {
    throw createError({
      statusCode: 400,
      message: `Song generation requires numeric "${field}".`,
    })
  }
  if (parsed < min || parsed > max) {
    throw createError({
      statusCode: 400,
      message: `"${field}" must be between ${min} and ${max}.`,
    })
  }
  return parsed
}

function buildAudioJobPayload(ctx: {
  body: ArtEnqueueRequest
  promptString: string
  save: SaveBlock
}): { jobEngine: 'COMFY'; payload: Record<string, unknown> } {
  const { body, promptString, save } = ctx
  const durationSeconds = Math.round(
    requireAudioNumber(
      body.durationSeconds,
      'durationSeconds',
      ACESTEP_MIN_SECONDS,
      ACESTEP_MAX_SECONDS,
    ),
  )
  const bpm =
    body.bpm == null
      ? null
      : Math.round(
          requireAudioNumber(body.bpm, 'bpm', ACESTEP_MIN_BPM, ACESTEP_MAX_BPM),
        )
  const timeoutSeconds =
    body.timeoutSeconds == null
      ? aceStepTimeoutSeconds(durationSeconds)
      : requireAudioNumber(body.timeoutSeconds, 'timeoutSeconds', 60, 86_400)
  const lyrics = typeof body.lyrics === 'string' ? body.lyrics : ''

  const workflow = buildAceStepSongWorkflow({
    tags: promptString,
    lyrics,
    durationSeconds,
    bpm,
    seed: body.seed ?? null,
    keyscale: body.keyscale ?? null,
    timeSignature: body.timeSignature ?? null,
    language: body.language ?? null,
  })
  const encoder = workflow['5']?.inputs ?? {}

  return {
    jobEngine: 'COMFY',
    payload: {
      workflow,
      promptString,
      engine: 'acestep',
      media: 'audio',
      timeoutSeconds,
      audio: {
        model: 'acestep-1.5-turbo',
        durationSeconds,
        bpm: encoder.bpm ?? null,
        seed: encoder.seed ?? null,
        keyscale: encoder.keyscale ?? null,
        timeSignature: encoder.timesignature ?? null,
        language: encoder.language ?? null,
        instrumental: !lyrics.trim(),
        format: 'mp3',
      },
      // Songs follow the request's visibility, public by default (Silas,
      // 2026-12-08 PT: "Songs should all be public"), and never join a
      // collection. Mature songs stay private (resolveMaturityPrivacy).
      save: { ...save, artCollectionIds: [] },
    },
  }
}
