// /server/api/art/queue/[id]/edit.post.ts
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
} from 'h3'
import prisma from '../../../../utils/prisma'
import { isMesh3dArtJobPayload } from '~/utils/artJobMedia'
import { errorHandler } from '../../../../utils/error'
import { requireMachineUser } from '../../../../utils/authGuard'
import {
  decodeArtJobPayload,
  parseArtJobPayload,
  serializeArtJobPayload,
} from '../../../../utils/artJobPayload'
import {
  applyArtJobOverrides,
  workflowRendersPrompt,
  type ArtJobOverrides,
} from '../../../../utils/artJobRetry'
import { isDreamCreationArtKey } from '../../../../utils/dailyDreamCreationArtPayload'
import { isFigureExpressionReceipt } from '~/utils/figureExpressionSheet'
import { isDreamDerivativeArtPayload } from '../../../../utils/dailyDreamDerivativeClaimContract'
import { refreshArtJobLoraResources } from '../../../../utils/artJobResourceRefresh'
import { applyArtJobVisibility } from '../../../../utils/artJobVisibility'
import {
  applyArtFacetsToPayload,
  readArtFacetIds,
  resolveArtFacetSelection,
  enforceArtReferenceVisibility,
  storedArtFacetBudget,
} from '../../../../utils/artFacetSelection'
import { assessArtPrompt, cleanArtPrompt } from '../../../../utils/artPromptQuality'
import {
  buildWorkflowForEngine,
  extractRenderRequest,
  resolvePresetEngine,
} from '../../../comfy/utils/engineWorkflow'

type VisibilityOverrides = ArtJobOverrides & {
  isMature?: boolean | null
  isPublic?: boolean | null
}

type EditBody = {
  refreshSeed?: boolean
  preset?: string | null
  overrides?: VisibilityOverrides | null
}

function randomSeed(): number {
  return Math.floor(Math.random() * 2_147_483_647)
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Admin access required to edit queued ArtJobs.',
      })
    }

    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid job id.' })
    }

    const body = (await readBody(event).catch(() => null)) as EditBody | null
    const source = await prisma.artJob.findUnique({ where: { id } })
    if (!source) {
      throw createError({ statusCode: 404, message: `Job ${id} not found.` })
    }
    const original = parseArtJobPayload(source.payload)
    if (isFigureExpressionReceipt(original))
      throw createError({
        statusCode: 409,
        message: 'Retry expression sheets from Animator Studio.',
      })
    if (
      isDreamCreationArtKey(original.requestKey) ||
      original.dreamStudioCreation != null ||
      isDreamDerivativeArtPayload(original)
    )
      throw createError({
        statusCode: 409,
        message: 'Edit Dream Studio choices from the original request.',
      })
    if (isMesh3dArtJobPayload(source.payload))
      throw createError({
        statusCode: 409,
        message: 'Mesh jobs require the dedicated mesh retry contract.',
      })

    if (!['PENDING', 'FAILED', 'CANCELLED'].includes(source.status)) {
      throw createError({
        statusCode: 409,
        message:
          source.status === 'RUNNING'
            ? 'Running jobs are already claimed. Queue an edited replacement instead.'
            : 'Completed jobs must be re-enqueued as a new output or overwrite retry.',
      })
    }

    const resourceRefresh = await refreshArtJobLoraResources(source.payload)
    const payload = resourceRefresh.payload
    const currentRequest = extractRenderRequest(payload)
    const currentBasePrompt = cleanArtPrompt(payload.basePromptString)
    const previousPrompt = cleanArtPrompt(payload.promptString)
    const requestedBasePrompt = cleanArtPrompt(
      body?.overrides?.basePromptString ?? body?.overrides?.promptString,
    )
    const basePrompt = requestedBasePrompt || currentBasePrompt || currentRequest.prompt
    const hasFacetOverride = Array.isArray(body?.overrides?.facetIds)
    const facetIds = hasFacetOverride
      ? body?.overrides?.facetIds
      : readArtFacetIds(payload)
    const facets = await resolveArtFacetSelection({
      facetIds,
      userId: source.userId,
      includeMature: true,
    })
    const facetBudget = storedArtFacetBudget(payload)
    // Capture before overrides mutate the payload; keep source restrictions.
    const originalReferences = { facets: payload.facets, randomReferenceProvenance: payload.randomReferenceProvenance }
    const previewPayload: Record<string, unknown> = {}
    const prompt = applyArtFacetsToPayload(previewPayload, basePrompt, facets, facetBudget)
    const promptAssessment = assessArtPrompt(prompt)
    if (!promptAssessment.useful) {
      throw createError({
        statusCode: 422,
        message: `Job cannot be queued with this prompt (${promptAssessment.reasons.join(', ')}). Describe the visible subject, setting, composition, and concrete art direction.`,
      })
    }

    const explicitSeed = body?.overrides?.seed
    const hasExplicitSeed =
      typeof explicitSeed === 'number' && Number.isFinite(explicitSeed)
    const seed = hasExplicitSeed
      ? explicitSeed
      : body?.refreshSeed === false
        ? currentRequest.seed
        : randomSeed()
    const presetEngine = resolvePresetEngine(body?.preset)

    if (presetEngine) {
      payload.workflow = buildWorkflowForEngine(presetEngine, {
        ...currentRequest,
        prompt,
        negativePrompt:
          typeof body?.overrides?.negativePrompt === 'string'
            ? body.overrides.negativePrompt
            : currentRequest.negativePrompt,
        width: body?.overrides?.width ?? currentRequest.width,
        height: body?.overrides?.height ?? currentRequest.height,
        seed,
      })
      payload.promptString = prompt
    }

    const renderOverrides: ArtJobOverrides = {
      ...body?.overrides,
      promptString: prompt,
      ...(seed !== null ? { seed } : {}),
    }
    delete renderOverrides.facetIds
    delete renderOverrides.basePromptString
    const updatedPayload = applyArtJobOverrides(payload, renderOverrides)
    applyArtJobVisibility(updatedPayload, body?.overrides)
    enforceArtReferenceVisibility(updatedPayload, facets, originalReferences)
    applyArtFacetsToPayload(updatedPayload, basePrompt, facets, facetBudget)
    if (
      prompt !== previousPrompt &&
      !workflowRendersPrompt(updatedPayload, prompt)
    ) {
      throw createError({
        statusCode: 409,
        message:
          `Job ${id}'s workflow encoder could not be matched to its stored prompt, so this edit ` +
          'would change promptString but render the old scene. Queue a replacement job instead.',
      })
    }
    updatedPayload.queueEdit = {
      editedAt: new Date().toISOString(),
      editedByUserId: auth.user.id,
      preset: presetEngine ?? 'keep',
      loraPathChanged: resourceRefresh.changed,
      loraResourceIds: resourceRefresh.loraResourceIds,
      loraNames: resourceRefresh.loraNames,
    }

    const updated = await prisma.artJob.update({
      where: { id },
      data: {
        engine: presetEngine ? 'COMFY' : source.engine,
        payload: serializeArtJobPayload(updatedPayload),
        status: 'PENDING',
        attempts: 0,
        claimedAt: null,
        claimedBy: null,
        error: null,
      },
    })

    return {
      success: true,
      message: resourceRefresh.changed
        ? `Updated job ${id}, refreshed its LoRA Resource path, and returned it to PENDING.`
        : `Updated job ${id} and returned it to PENDING.`,
      data: { job: decodeArtJobPayload(updated) },
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Failed to edit queued ArtJob.',
      statusCode: event.node.res.statusCode,
    }
  }
})