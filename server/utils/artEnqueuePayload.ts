// /server/utils/artEnqueuePayload.ts
//
// What an ArtJob's payload looks like for each engine. Shared by
// POST /api/art/enqueue and by enqueueArtForUser (artEnqueueForUser.ts), which
// scheduled runners use because they have no signed-in request.
import { createError } from 'h3'
import prisma from './prisma'
import {
  buildDefaultComfyWorkflow,
  buildSdxlImg2ImgWorkflow,
} from '../api/comfy/sdxl/utils/workflow'
import { buildFluxWorkflowFromRequest } from '../api/comfy/flux/utils/workflow'
import { buildKrea2WorkflowFromRequest } from '../api/comfy/krea2/utils/workflow'
import {
  buildFlux2KleinEditWorkflowFromRequest,
  buildFlux2KleinWorkflowFromRequest,
} from '../api/comfy/flux2/utils/workflow'
import { buildZImageWorkflowFromRequest } from '../api/comfy/zimage/utils/workflow'
import {
  ACESTEP_MAX_BPM,
  ACESTEP_MAX_SECONDS,
  ACESTEP_MIN_BPM,
  ACESTEP_MIN_SECONDS,
  aceStepTimeoutSeconds,
  buildAceStepSongWorkflow,
} from '../api/comfy/acestep/utils/workflow'
import {
  buildKontextWorkflow,
  getKontextImageExtension,
} from '../api/comfy/kontext/utils/workflow'
import {
  buildLtxImageToVideoWorkflow,
  ltxFrameCount,
} from '../api/comfy/ltx/utils/imageToVideoWorkflow'
import { normalizeVideoOutputFormat } from '../api/comfy/utils/videoOutput'
import { applyVideoLoraChain } from '../api/comfy/utils/videoLoraChain'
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
} from '../api/comfy/utils/videoImageFit'
import {
  buildWanImageToVideoWorkflow,
  wanFrameCount,
} from '../api/comfy/wan/utils/imageToVideoWorkflow'
import type { EntityArtRequest } from './entityArt'

export type EnqueueEngine =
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

export type NarrativeEnqueueContext = {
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
export type BrainstormEnqueueContext = {
  product: 'brainstorm'
  candidateId: string
  sessionId: number | null
  source?: {
    modelType: string
    id?: number | null
    slug?: string | null
  } | null
}

export type ArtEnqueueRequest = {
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

export type SaveBlock = {
  isPublic: boolean
  isMature: boolean
  designer: string | null
  artCollectionIds: number[]
}

export type QueuedImage = { name: string; imageData: string }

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
export const VIDEO_ENGINES = new Set<EnqueueEngine>(['ltx', 'wan'])
/*
 * Audio lanes. The art prompt contract is about what a caption-conditioned
 * image model paints; song tags and lyrics are neither, so it is not applied,
 * and Facets / entity art (which rewrite promptString) are refused because the
 * provenance check needs promptString to equal the graph's tags verbatim.
 */
export const AUDIO_ENGINES = new Set<EnqueueEngine>(['acestep'])
export const SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]*$/
export const DEFAULT_ENQUEUE_PRIORITY = 100
export const DEFAULT_ENQUEUE_ENGINE: EnqueueEngine = 'krea2'

export function normalizeEnqueueEngine(value: unknown): EnqueueEngine {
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

/**
 * Replace a video request's model choices with catalog-verified paths, checked
 * against what this account may use.
 */
export async function resolveEnqueueVideoModels(
  body: ArtEnqueueRequest,
  owner: { engine: EnqueueEngine; userId: number; isAdmin: boolean },
): Promise<ArtEnqueueRequest> {
  const { engine, userId, isAdmin } = owner
  const mode = effectiveWanMode(
    body.videoWanMode,
    Boolean(body.secondImageBase64?.trim()),
  )
  const id = body.videoCheckpointResourceId
  const lowId = body.videoLowCheckpointResourceId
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
          OR: isAdmin ? undefined : [{ isPublic: true }, { userId }],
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
      where: { id: userId },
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
  const upgradesMaturity = selection.isMature && !body.isMature
  return {
    ...body,
    videoWanMode: mode,
    videoModelPaths: selection.paths,
    ...(upgradesMaturity ? { isMature: true, isPublic: false } : {}),
    checkpointResourceId: selection.selectedIds[0] ?? null,
  }
}

export function buildJobPayload(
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

export function resolveVideoFrames(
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

export function assertPlainAudioRequest(body: ArtEnqueueRequest | null): void {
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
