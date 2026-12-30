// /server/api/art/queue/[id]/reenqueue.post.ts
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '../../../../utils/prisma'
import { isMesh3dArtJobPayload } from '~/utils/artJobMedia'
import { isDreamCreationArtKey } from '../../../../utils/dailyDreamCreationArtPayload'
import { isFigureExpressionReceipt } from '~/utils/figureExpressionSheet'
import { isDreamDerivativeArtPayload } from '../../../../utils/dailyDreamDerivativeClaimContract'
import {
  parseArtJobPayload,
  attemptFingerprintFromPayload,
  decodeArtJobPayload,
  serializeArtJobPayload,
} from '../../../../utils/artJobPayload'
import { errorHandler } from '../../../../utils/error'
import { requireMachineUser } from '../../../../utils/authGuard'
import {
  applyArtJobOverrides,
  ART_JOB_RETRY_MODES,
  prepareArtJobRetryPayload,
  type ArtJobOverrides,
  type ArtJobRetryMode,
} from '../../../../utils/artJobRetry'
import { refreshArtJobLoraResources } from '../../../../utils/artJobResourceRefresh'
import { applyArtJobVisibility } from '../../../../utils/artJobVisibility'
import {
  applyArtFacetsToPayload,
  readArtFacetIds,
  resolveArtFacetSelection,
  enforceArtReferenceVisibility,
  storedArtFacetBudget,
} from '../../../../utils/artFacetSelection'
import {
  assessArtPrompt,
  cleanArtPrompt,
} from '../../../../utils/artPromptQuality'
import {
  buildWorkflowForEngine,
  extractRenderRequest,
  resolvePresetEngine,
} from '../../../comfy/utils/engineWorkflow'

type VisibilityOverrides = ArtJobOverrides & {
  isMature?: boolean | null
  isPublic?: boolean | null
}

type ReenqueueBody = {
  mode?: string | null
  refreshSeed?: boolean
  preset?: string | null
  overrides?: VisibilityOverrides | null
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Admin access required to re-enqueue jobs.',
      })
    }

    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid job id.' })
    }

    const body = (await readBody(event).catch(
      () => null,
    )) as ReenqueueBody | null
    const mode = String(
      body?.mode || 'NEW_OUTPUT',
    ).toUpperCase() as ArtJobRetryMode
    const hasSeedOverride =
      typeof body?.overrides?.seed === 'number' &&
      Number.isFinite(body.overrides.seed)
    const refreshSeed = body?.refreshSeed !== false && !hasSeedOverride

    if (!ART_JOB_RETRY_MODES.has(mode)) {
      throw createError({
        statusCode: 400,
        message: 'mode must be NEW_OUTPUT or OVERWRITE.',
      })
    }

    const source = await prisma.artJob.findUnique({ where: { id } })
    if (!source) {
      throw createError({ statusCode: 404, message: `Job ${id} not found.` })
    }

    if (isMesh3dArtJobPayload(source.payload))
      throw createError({
        statusCode: 409,
        message: 'Mesh jobs require the dedicated mesh retry contract.',
      })

    const original = parseArtJobPayload(source.payload)
    if (isFigureExpressionReceipt(original))
      throw createError({
        statusCode: 409,
        message: 'Retry expression sheets from Animator Studio.',
      })
    if (original.media === 'mesh-import')
      throw createError({
        statusCode: 409,
        message: 'Imported meshes cannot be re-enqueued as art generation.',
      })
    if (
      isDreamCreationArtKey(original.requestKey) ||
      original.dreamStudioCreation != null ||
      isDreamDerivativeArtPayload(original)
    )
      throw createError({
        statusCode: 409,
        message: 'Retry Dream Studio creation artwork from its request.',
      })

    if (mode === 'OVERWRITE') {
      if (source.status !== 'DONE' || !source.artImageId) {
        throw createError({
          statusCode: 409,
          message:
            'Overwrite retries require a completed source job with an ArtImage.',
        })
      }
      const target = await prisma.artImage.findUnique({
        where: { id: source.artImageId },
        select: { id: true },
      })
      if (!target) {
        throw createError({
          statusCode: 409,
          message: `ArtImage ${source.artImageId} no longer exists.`,
        })
      }
    }

    const prepared = prepareArtJobRetryPayload(
      source.payload,
      source.id,
      source.artImageId,
      mode,
      refreshSeed,
    )
    const sourceRequest = extractRenderRequest(prepared)
    const currentBasePrompt = cleanArtPrompt(prepared.basePromptString)
    const requestedBasePrompt = cleanArtPrompt(
      body?.overrides?.basePromptString ?? body?.overrides?.promptString,
    )
    const basePrompt =
      requestedBasePrompt || currentBasePrompt || sourceRequest.prompt
    const hasFacetOverride = Array.isArray(body?.overrides?.facetIds)
    const facetIds = hasFacetOverride
      ? body?.overrides?.facetIds
      : readArtFacetIds(prepared)
    const facets = await resolveArtFacetSelection({
      facetIds,
      userId: source.userId,
      includeMature: true,
    })
    const facetBudget = storedArtFacetBudget(prepared)
    // Capture before overrides mutate the payload; keep source restrictions.
    const originalReferences = {
      facets: prepared.facets,
      randomReferenceProvenance: prepared.randomReferenceProvenance,
    }
    const previewPayload: Record<string, unknown> = {}
    const effectivePrompt = applyArtFacetsToPayload(
      previewPayload,
      basePrompt,
      facets,
      facetBudget,
    )
    const promptAssessment = assessArtPrompt(effectivePrompt)
    if (!promptAssessment.useful) {
      throw createError({
        statusCode: 422,
        message: `Retry blocked because the prompt is not usable (${promptAssessment.reasons.join(', ')}). Supply a specific prompt instead.`,
      })
    }

    const presetEngine = resolvePresetEngine(body?.preset)
    if (presetEngine) {
      prepared.workflow = buildWorkflowForEngine(presetEngine, {
        ...sourceRequest,
        prompt: effectivePrompt,
      })
      prepared.promptString = effectivePrompt
    }

    const renderOverrides: ArtJobOverrides = {
      ...body?.overrides,
      promptString: effectivePrompt,
    }
    delete renderOverrides.facetIds
    delete renderOverrides.basePromptString
    const overriddenPayload = applyArtJobOverrides(prepared, renderOverrides)
    const resourceRefresh = await refreshArtJobLoraResources(overriddenPayload)
    const payload = resourceRefresh.payload
    applyArtJobVisibility(payload, body?.overrides)
    enforceArtReferenceVisibility(payload, facets, originalReferences)
    applyArtFacetsToPayload(payload, basePrompt, facets, facetBudget)
    const jobEngine = presetEngine ? 'COMFY' : source.engine

    const job = await prisma.$transaction(async (tx) => {
      const created = await tx.artJob.create({
        data: {
          engine: jobEngine,
          payload: serializeArtJobPayload(payload),
          // Inherited from the source job's payload -- see
          // attemptFingerprintFromPayload. A re-enqueue that kept the
          // fingerprint in its payload but not in the column would silently
          // stop being a dedup target.
          attemptFingerprint: attemptFingerprintFromPayload(payload),
          priority: source.priority,
          projectSlug: source.projectSlug,
          projectId: source.projectId,
          userId: source.userId,
        },
      })

      if (source.status === 'FAILED' && mode === 'NEW_OUTPUT') {
        await tx.artJob.update({
          where: { id: source.id },
          data: {
            status: 'CANCELLED',
            claimedAt: null,
            claimedBy: null,
            error: `Superseded by corrected ArtJob ${created.id}.`,
          },
        })
      }

      return created
    })

    event.node.res.statusCode = 201
    return {
      success: true,
      message:
        mode === 'OVERWRITE'
          ? `Queued job ${job.id} to replace ArtImage ${source.artImageId}.`
          : `Re-enqueued job ${id} as new-output job ${job.id}.`,
      data: {
        job: decodeArtJobPayload(job),
        sourceJobId: id,
        mode,
        targetArtImageId: mode === 'OVERWRITE' ? source.artImageId : null,
        resourceRefresh: {
          changed: resourceRefresh.changed,
          loraResourceIds: resourceRefresh.loraResourceIds,
          loraNames: resourceRefresh.loraNames,
        },
      },
      statusCode: 201,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Failed to re-enqueue art job.',
      statusCode: event.node.res.statusCode,
    }
  }
})
