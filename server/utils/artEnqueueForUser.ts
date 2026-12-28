// /server/utils/artEnqueueForUser.ts
//
// Queue one ArtJob for a user without an HTTP request. Scheduled runners (the
// forum's bots) work from worker polls, where nobody is signed in, so they
// cannot call POST /api/art/enqueue. The body, LoRA and video-model access,
// maturity rules and payload are the endpoint's own.
//
// Only accounts that generate for free may be charged this way: there is no
// request to show a mana price to, so anyone else is refused.
import { createError } from 'h3'
import prisma from './prisma'
import { userHasRole, userIsAdmin } from './authUser'
import { resolveEnqueueLoraResource } from './artLoraResource'
import {
  ART_REQUEST_KEY_REUSABLE_STATUSES,
  artRequestKeyFingerprint,
  normalizeArtRequestKey,
} from './artRequestKey'
import { checkArtPromptContract } from './artPromptContract'
import { sealArtJobPayload } from './sealedJob'
import {
  AUDIO_ENGINES,
  DEFAULT_ENQUEUE_PRIORITY,
  SLUG_PATTERN,
  VIDEO_ENGINES,
  buildJobPayload,
  normalizeEnqueueEngine,
  resolveEnqueueVideoModels,
  type ArtEnqueueRequest,
} from './artEnqueuePayload'

type OwnedArtRequest = Omit<
  ArtEnqueueRequest,
  | 'entityArt'
  | 'narrativeContext'
  | 'brainstormContext'
  | 'randomReferenceReplay'
  | 'facetIds'
  | 'artCollectionId'
  | 'artCollectionIds'
  | 'videoModelPaths'
>

async function freeGenerationOwner(userId: number) {
  const owner = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      isActive: true,
      Role: true,
      UserRoles: { select: { role: true } },
    },
  })
  const isAdmin = owner ? userIsAdmin(owner) : false
  if (!owner?.isActive || (!isAdmin && !userHasRole(owner, 'FAMILY'))) {
    throw createError({
      statusCode: 403,
      message: 'Scheduled art needs a free Family or Admin account.',
    })
  }
  return { id: owner.id, isAdmin }
}

export async function enqueueArtForUser(
  userId: number,
  body: OwnedArtRequest,
  /** Extra payload fields the caller reads back from the finished job. */
  tags: Record<string, unknown> = {},
  options: {
    /** A private forum's job: the row shows a stand-in to everyone who lists
     * the queue (sealedJob.ts). */
    sealed?: boolean
    /** Why the finished prompt, LoRA words included, may not be drawn. */
    refuses?: (prompt: string) => string | null
  } = {},
): Promise<{ jobId: number; reused: boolean }> {
  const engine = normalizeEnqueueEngine(body.engine)
  if (!body.promptString?.trim()) {
    throw createError({ statusCode: 400, message: 'Missing "promptString".' })
  }
  const projectSlug = body.projectSlug?.trim().toLowerCase() || null
  if (projectSlug && !SLUG_PATTERN.test(projectSlug)) {
    throw createError({ statusCode: 400, message: 'Invalid projectSlug.' })
  }
  const owner = await freeGenerationOwner(userId)

  const requestKey = normalizeArtRequestKey(body.requestKey)
  const attemptFingerprint = requestKey
    ? artRequestKeyFingerprint(requestKey)
    : null
  if (attemptFingerprint) {
    const existing = await prisma.artJob.findFirst({
      where: {
        userId: owner.id,
        attemptFingerprint,
        status: { in: [...ART_REQUEST_KEY_REUSABLE_STATUSES] },
      },
      orderBy: { id: 'desc' },
      select: { id: true },
    })
    if (existing) return { jobId: existing.id, reused: true }
  }

  const loras = await resolveEnqueueLoraResource({
    body: body as ArtEnqueueRequest & Record<string, unknown>,
    engine,
    userId: owner.id,
    isAdmin: owner.isAdmin,
  })
  let resolved = loras.body as ArtEnqueueRequest
  if (VIDEO_ENGINES.has(engine)) {
    resolved = await resolveEnqueueVideoModels(resolved, {
      engine,
      userId: owner.id,
      isAdmin: owner.isAdmin,
    })
  }

  // LoRA triggers are appended to basePromptString, as the endpoint reads it.
  const promptString = String(
    resolved.basePromptString || resolved.promptString || body.promptString,
  ).trim()
  const refusal = options.refuses?.(promptString)
  if (refusal) throw createError({ statusCode: 400, message: refusal })
  const { jobEngine, payload } = buildJobPayload(engine, {
    body: resolved,
    promptString,
    save: {
      isPublic: resolved.isPublic === true,
      isMature: resolved.isMature === true,
      designer: resolved.designer?.trim() || null,
      artCollectionIds: [],
    },
    loraRecommendedCfgs: loras.recommendedCfgs,
  })
  if (!AUDIO_ENGINES.has(engine)) {
    const warnings = checkArtPromptContract({
      prompt: promptString,
      engine,
      steps: resolved.steps ?? null,
      cfg: resolved.cfg ?? null,
    }).map((violation) => ({ ...violation, scope: 'author' }))
    if (warnings.length) payload.promptWarnings = warnings
  }
  const resources = {
    checkpointResourceId: resolved.checkpointResourceId ?? null,
    loraResourceIds: loras.resourceIds,
    checkpointName: resolved.checkpoint?.trim() || null,
    loraNames: loras.resourceNames,
  }
  if (
    resources.checkpointResourceId ||
    resources.checkpointName ||
    resources.loraResourceIds.length ||
    resources.loraNames.length
  ) {
    payload.resources = resources
  }

  const stored = {
    ...payload,
    ...tags,
    ...(attemptFingerprint ? { attemptFingerprint, requestKey } : {}),
  }
  const job = await prisma.artJob.create({
    data: {
      engine: jobEngine,
      payload: options.sealed
        ? sealArtJobPayload(stored)
        : JSON.stringify(stored),
      attemptFingerprint,
      priority: Number.isInteger(resolved.priority)
        ? Number(resolved.priority)
        : DEFAULT_ENQUEUE_PRIORITY,
      projectSlug,
      userId: owner.id,
    },
    select: { id: true },
  })
  return { jobId: job.id, reused: false }
}
