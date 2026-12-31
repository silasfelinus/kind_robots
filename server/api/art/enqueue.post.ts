// /server/api/art/enqueue.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '../../utils/prisma'
import { errorHandler } from '../../utils/error'
import { authAndGate } from '../../utils/comfyGate'
import { effectiveShowMature } from '../../utils/contentAccess'
import { requireChatMeshAdmin } from '../../utils/chatMeshAvailability'
import {
  normalizeFigureForgeSource,
  vettedFictionalFigureSource,
} from '../../utils/figureForgeSource'
import { prepareFigureExpressionRequest } from '../../utils/figureExpressionSheet'
import {
  FIGURE_EXPRESSION_RECEIPT,
  isFigureExpressionKey,
} from '~/utils/figureExpressionSheet'
import {
  buildFigureArtRequest,
  figureSheetClass,
  parseFigureArtDraft,
  type FigureArtDraft,
} from '~/utils/figureForge'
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
import { extractWorkflowPrompt } from '../comfy/utils/engineWorkflow'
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
import { asRecord } from '~/utils/artJobFields'
import {
  type ArtEnqueueRequest,
  type EnqueueEngine,
  type NarrativeEnqueueContext,
  type BrainstormEnqueueContext,
  VIDEO_ENGINES,
  AUDIO_ENGINES,
  DEFAULT_ENQUEUE_PRIORITY,
  SLUG_PATTERN,
  assertPlainAudioRequest,
  normalizeEnqueueEngine,
  buildJobPayload,
  resolveEnqueueVideoModels,
  resolveVideoFrames,
} from '../../utils/artEnqueuePayload'

const ART_FACET_WORKFLOW_KEY = '__kindRobotsFacetSelection'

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

export default defineEventHandler(async (event) => {
  try {
    const rawBody = (await readBody(event)) as
      | (ArtEnqueueRequest & {
          dreamArtSetId?: unknown
          figureForge?: unknown
          figureExpression?: unknown
        })
      | null
    let figureBody: ArtEnqueueRequest | null = null
    let figureView: FigureArtDraft['view'] | null = null
    let figureClass: ReturnType<typeof figureSheetClass> | null = null
    if (rawBody && Object.hasOwn(rawBody, 'figureForge')) {
      const auth = await requireChatMeshAdmin(event)
      const draft =
        Object.keys(rawBody).length === 1
          ? parseFigureArtDraft(rawBody.figureForge)
          : null
      if (!draft)
        throw createError({
          statusCode: 400,
          message: 'Invalid Figure Forge reference request.',
        })
      if (
        (draft.spec.variant === 'anatomy' || draft.spec.markMature) &&
        !effectiveShowMature(auth.user)
      )
        throw createError({
          statusCode: 403,
          message: 'Mature content must be enabled for mature references.',
        })
      if (draft.sourceImageBase64) {
        try {
          draft.sourceImageBase64 = await normalizeFigureForgeSource(
            draft.sourceImageBase64,
          )
        } catch {
          throw createError({
            statusCode: 400,
            message:
              'The reference image must be a valid JPEG up to 1024 × 1024.',
          })
        }
      }
      let verifiedFictionalJpeg: string | undefined
      if (draft.fictionalArtBase64) {
        try {
          verifiedFictionalJpeg = await vettedFictionalFigureSource(
            draft.fictionalArtBase64,
            draft.view,
          )
        } catch {
          throw createError({
            statusCode: 400,
            message:
              'Choose the unmodified approved original character illustration for private anatomy.',
          })
        }
      }
      figureBody = buildFigureArtRequest(draft, verifiedFictionalJpeg)
      figureView = draft.view
      figureClass = figureSheetClass(draft.spec)
    }
    let expressionBody: ArtEnqueueRequest | null = null
    let expressionOwnerId: number | null = null
    if (rawBody && Object.hasOwn(rawBody, 'figureExpression')) {
      const auth = await requireChatMeshAdmin(event)
      expressionOwnerId = auth.user.id
      expressionBody =
        Object.keys(rawBody).length === 1
          ? await prepareFigureExpressionRequest(rawBody.figureExpression)
          : null
      if (!expressionBody)
        throw createError({
          statusCode: 400,
          message:
            'Choose a valid clothed expression-sheet reference JPEG up to 1024 × 1024.',
        })
    }
    const dreamSet =
      rawBody && Object.prototype.hasOwnProperty.call(rawBody, 'dreamArtSetId')
        ? await prepareDreamArtSetDispatch(
            rawBody,
            await requireDailyDreamMember(event),
          )
        : null
    const body: ArtEnqueueRequest | null =
      figureBody ?? expressionBody ?? dreamSet?.body ?? rawBody
    const engine = normalizeEnqueueEngine(body?.engine)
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
    if (requestKey?.startsWith('figure-forge:') && !figureBody)
      throw createError({
        statusCode: 400,
        message: 'Reserved Figure Forge request key.',
      })
    if (isFigureExpressionKey(requestKey) && !expressionBody)
      throw createError({
        statusCode: 400,
        message: 'Reserved expression-sheet request key.',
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
    if (expressionBody && (!gate.isAdmin || gate.user.id !== expressionOwnerId))
      throw createError({
        statusCode: 403,
        message:
          'The expression sheet must use the same administrator account.',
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
      resolvedBody = await resolveEnqueueVideoModels(resolvedBody, {
        engine,
        userId: gate.user.id,
        isAdmin,
      })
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
    if (figureView && figureClass)
      payload.figureForge = { view: figureView, classification: figureClass }
    if (expressionBody) payload.figureExpression = FIGURE_EXPRESSION_RECEIPT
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
