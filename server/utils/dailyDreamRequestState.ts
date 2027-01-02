import { createError } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { retryDailyDreamDelivery } from './dailyDreamDelivery'
import {
  dailyDreamDraftWhere,
  resolveDailyDreamDraft,
  type DailyDreamMemberAuth,
} from './dailyDreamRequests'
import {
  DAILY_DREAM_IN_FLIGHT_STATUSES,
  DAILY_DREAM_OWNER_CANCELLABLE_STATUSES,
  DAILY_DREAM_SELECTABLE_OUTPUT_STATUSES,
  DAILY_DREAM_SELECTABLE_REQUEST_STATUSES,
  DAILY_DREAM_SETTLED_OUTPUT_STATUSES,
  dailyDreamStatusAfterSelection,
  dailyDreamSubmittedStatus,
  type DailyDreamRequestStatus,
  type DailyDreamSelectionInput,
} from '~/utils/dailyDreamLifecycle'
import { normalizeDailyDreamInput } from '~/utils/dailyDreamRequest'
import { dailyDreamImageModelsEqual } from '~/utils/dailyDreamImageModel'
import {
  dailyDreamInputWithOutputModel,
  dailyDreamReviewModelSnapshot,
  readDailyDreamStoredInput,
  withDailyDreamImageModelDigests,
  type DailyDreamImageModelDigests,
} from '~/utils/dailyDreamStoredInput'
import {
  assertDailyDreamImageModelDigests,
  resolveDailyDreamOutputModels,
} from './dailyDreamImageModels'

/** Owner view of a request: its outputs and their pitches, newest round first. */
export const dailyDreamRequestInclude = {
  Outputs: {
    orderBy: { id: 'asc' },
    include: {
      Pitches: {
        orderBy: [{ round: 'desc' }, { ordinal: 'asc' }],
        take: 60,
      },
    },
  },
} satisfies Prisma.DailyDreamRequestInclude

/** Lease tokens belong to workers; owners never receive them. */
export const dailyDreamOwnerOmit = {
  leaseToken: true,
  leaseOwner: true,
} satisfies Prisma.DailyDreamRequestOmit

function changed(): never {
  throw createError({ statusCode: 409, message: 'Request changed; reload it.' })
}

async function loadOwned(id: number, auth: DailyDreamMemberAuth) {
  const row = await prisma.dailyDreamRequest.findFirst({
    where: { id, ...dailyDreamDraftWhere(auth) },
    include: dailyDreamRequestInclude,
    omit: dailyDreamOwnerOmit,
  })
  return row
    ? { ...row, input: readDailyDreamStoredInput(row.input).input }
    : null
}

/**
 * DRAFT -> QUEUED (pitch) or QUEUED_FOR_CREATION (direct). Revalidates the
 * stored draft against current access policy, freezes the input revision and
 * creates one output row per stable output key. Replaying the same submit
 * returns the submitted request instead of a conflict.
 */
export async function submitDailyDreamRequest(
  id: number,
  revision: number,
  auth: DailyDreamMemberAuth,
  expectedModels?: DailyDreamImageModelDigests,
) {
  const existing = await loadOwned(id, auth)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Request not found.' })
  }
  // The queue can advance before a client recovers from a lost receipt.
  // An older submit for this owned request must not queue it again.
  if (
    existing.submittedAt &&
    existing.revision > revision &&
    existing.status !== 'CANCELLED'
  ) {
    return existing
  }
  if (existing.status !== 'DRAFT' || existing.revision !== revision) changed()

  // A draft receipt is not permanent permission: check access again now.
  const draft = await resolveDailyDreamDraft(
    {
      input: existing.input,
      isPublic: existing.isPublic,
      isMature: existing.isMature,
    },
    auth,
  )
  const input = normalizeDailyDreamInput(draft.input)
  const { digests } = await resolveDailyDreamOutputModels(auth, draft, input)
  if (expectedModels !== undefined)
    assertDailyDreamImageModelDigests(digests, expectedModels)
  const next = dailyDreamSubmittedStatus(input.pitchCount)
  const where = { id, ...dailyDreamDraftWhere(auth) }

  await prisma.$transaction(async (tx) => {
    const last = await tx.dailyDreamRequest.aggregate({
      where: { userId: auth.user.id, status: { not: 'DRAFT' } },
      _max: { queuePosition: true },
    })
    const result = await tx.dailyDreamRequest.updateMany({
      where: { ...where, revision, status: 'DRAFT' },
      data: {
        status: next.request,
        input: withDailyDreamImageModelDigests(input, digests),
        submittedAt: new Date(),
        provider: input.provider,
        queuePosition: (last._max.queuePosition ?? 0) + 1,
        revision: { increment: 1 },
      },
    })
    if (!result.count) changed()
    await tx.dailyDreamOutput.createMany({
      data: input.outputs.map((output) => ({
        requestId: id,
        outputKey: output.key,
        kind: output.kind,
        status: next.output,
      })),
      skipDuplicates: true,
    })
  })
  return (await loadOwned(id, auth)) ?? changed()
}

/**
 * Owner cancellation. Allowed before and between worker stages; refused while
 * a worker holds the request so a half-written catalog bundle is never
 * orphaned. Settled outputs keep their receipts.
 */
export async function cancelDailyDreamRequest(
  id: number,
  revision: number,
  auth: DailyDreamMemberAuth,
) {
  const existing = await loadOwned(id, auth)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Request not found.' })
  }
  if (existing.status === 'CANCELLED' && existing.revision === revision + 1) {
    return existing
  }
  if (
    DAILY_DREAM_IN_FLIGHT_STATUSES.includes(
      existing.status as DailyDreamRequestStatus,
    )
  ) {
    throw createError({
      statusCode: 409,
      message:
        'This request is being worked on now; cancel it after this stage.',
    })
  }
  if (
    existing.revision !== revision ||
    !DAILY_DREAM_OWNER_CANCELLABLE_STATUSES.includes(
      existing.status as DailyDreamRequestStatus,
    )
  ) {
    changed()
  }
  await prisma.$transaction(async (tx) => {
    const result = await tx.dailyDreamRequest.updateMany({
      where: {
        id,
        ...dailyDreamDraftWhere(auth),
        revision,
        status: existing.status,
      },
      data: { status: 'CANCELLED', revision: { increment: 1 } },
    })
    if (!result.count) changed()
    await tx.dailyDreamOutput.updateMany({
      where: {
        requestId: id,
        status: { notIn: [...DAILY_DREAM_SETTLED_OUTPUT_STATUSES] },
      },
      data: { status: 'CANCELLED', revision: { increment: 1 } },
    })
  })
  return (await loadOwned(id, auth)) ?? changed()
}

/**
 * Owner chooses (or changes) the pitch for one output, with an optional
 * comment. The pitch must belong to that output's latest round. The request
 * row is locked first, so concurrent selections on sibling outputs serialize
 * and exactly one of them advances the request to QUEUED_FOR_CREATION.
 */
export async function selectDailyDreamPitch(
  id: number,
  outputKey: string,
  selection: DailyDreamSelectionInput,
  auth: DailyDreamMemberAuth,
) {
  const owner = dailyDreamDraftWhere(auth)
  const current = await loadOwned(id, auth)
  if (!current) {
    throw createError({ statusCode: 404, message: 'Request not found.' })
  }
  const replay = current.Outputs.find(
    (output) => output.outputKey === outputKey,
  )
  const previous = current.input.outputs.find(
    (output) => output.key === outputKey,
  )
  if (!previous) {
    throw createError({ statusCode: 404, message: 'Output not found.' })
  }
  const changeModel =
    selection.imageModel !== undefined &&
    !dailyDreamImageModelsEqual(previous.imageModel, selection.imageModel)
  if (
    replay?.status === 'READY' &&
    replay.selectedPitchId === selection.pitchId &&
    replay.selectionComment === selection.comment &&
    replay.revision === selection.revision + 1 &&
    !changeModel
  ) {
    return current
  }
  let resolvedDigest: string | undefined
  if (changeModel) {
    if (
      !DAILY_DREAM_SELECTABLE_REQUEST_STATUSES.includes(
        current.status as DailyDreamRequestStatus,
      )
    )
      changed()
    const input = dailyDreamInputWithOutputModel(
      current.input,
      outputKey,
      selection.imageModel ?? null,
    )
    const output = input.outputs.find((output) => output.key === outputKey)!
    const { digests } = await resolveDailyDreamOutputModels(auth, current, {
      ...input,
      outputs: [output],
    })
    resolvedDigest = digests[outputKey]
  }
  await prisma.$transaction(async (tx) => {
    const locked = await tx.dailyDreamRequest.updateMany({
      where: {
        id,
        ...owner,
        ...(changeModel ? { revision: current.revision } : {}),
        status: { in: [...DAILY_DREAM_SELECTABLE_REQUEST_STATUSES] },
      },
      data: { revision: { increment: 1 } },
    })
    if (!locked.count) {
      const exists = await tx.dailyDreamRequest.count({
        where: { id, ...owner },
      })
      if (!exists) {
        throw createError({ statusCode: 404, message: 'Request not found.' })
      }
      throw createError({
        statusCode: 409,
        message: 'Pitches cannot be chosen at this stage.',
      })
    }
    const output = await tx.dailyDreamOutput.findUnique({
      where: { requestId_outputKey: { requestId: id, outputKey } },
    })
    if (!output) {
      throw createError({ statusCode: 404, message: 'Output not found.' })
    }
    const pitch = await tx.dailyDreamPitch.findFirst({
      where: {
        id: selection.pitchId,
        requestId: id,
        outputId: output.id,
        round: output.pitchRound,
      },
      select: { id: true },
    })
    if (!pitch) {
      throw createError({
        statusCode: 400,
        message: 'That pitch is not a current choice for this output.',
      })
    }
    const updated = await tx.dailyDreamOutput.updateMany({
      where: {
        id: output.id,
        revision: selection.revision,
        status: { in: [...DAILY_DREAM_SELECTABLE_OUTPUT_STATUSES] },
      },
      data: {
        status: 'READY',
        selectedPitchId: pitch.id,
        selectionComment: selection.comment,
        revision: { increment: 1 },
      },
    })
    if (!updated.count) changed()
    let modelSnapshot:
      ReturnType<typeof dailyDreamReviewModelSnapshot> | undefined
    if (changeModel) {
      const row = await tx.dailyDreamRequest.findUnique({
        where: { id },
        select: { input: true },
      })
      if (!row) changed()
      try {
        modelSnapshot = dailyDreamReviewModelSnapshot(
          row.input,
          outputKey,
          selection.imageModel ?? null,
          resolvedDigest,
        )
      } catch (error) {
        throw createError({
          statusCode: 400,
          message:
            error instanceof Error ? error.message : 'Invalid image model.',
        })
      }
    }
    const siblings = await tx.dailyDreamOutput.findMany({
      where: { requestId: id },
      select: { status: true },
    })
    await tx.dailyDreamRequest.update({
      where: { id },
      data: {
        ...(modelSnapshot ? { input: modelSnapshot } : {}),
        status: dailyDreamStatusAfterSelection(
          siblings.map((sibling) => sibling.status),
        ),
      },
    })
  })
  return (await loadOwned(id, auth)) ?? changed()
}

/** Waiting states in which an owner may explicitly change the text engine. */
export const DAILY_DREAM_REROUTABLE_STATUSES: readonly DailyDreamRequestStatus[] =
  ['QUEUED', 'AWAITING_SELECTION', 'QUEUED_FOR_CREATION', 'FAILED']

/**
 * Explicit owner reroute between agent and local text engines. Nothing is
 * ever rerouted automatically; an unavailable provider only waits.
 */
export async function rerouteDailyDreamRequest(
  id: number,
  revision: number,
  provider: 'agent' | 'local',
  auth: DailyDreamMemberAuth,
) {
  const existing = await loadOwned(id, auth)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Request not found.' })
  }
  if (existing.provider === provider && existing.revision === revision + 1) {
    return existing
  }
  if (
    existing.revision !== revision ||
    !DAILY_DREAM_REROUTABLE_STATUSES.includes(
      existing.status as DailyDreamRequestStatus,
    )
  ) {
    changed()
  }
  const result = await prisma.dailyDreamRequest.updateMany({
    where: {
      id,
      ...dailyDreamDraftWhere(auth),
      revision,
      status: existing.status,
    },
    data: {
      provider,
      providerState: null,
      nextAttemptAt: null,
      revision: { increment: 1 },
    },
  })
  if (!result.count) changed()
  return (await loadOwned(id, auth)) ?? changed()
}

/**
 * Explicit owner retry of a FAILED request. It resumes at the stage that
 * failed: creation when every live output already has a selection (or the
 * request is direct), otherwise pitching. Attempts start over.
 */
export async function retryDailyDreamRequest(
  id: number,
  revision: number,
  auth: DailyDreamMemberAuth,
) {
  const existing = await loadOwned(id, auth)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Request not found.' })
  }
  if (
    existing.status !== 'FAILED' &&
    existing.revision === revision + 1 &&
    existing.attempts === 0
  ) {
    return existing
  }
  if (existing.status !== 'FAILED' || existing.revision !== revision) changed()
  if (existing.Outputs.some((output) => output.entityId !== null)) {
    await retryDailyDreamDelivery(id, revision, auth)
    return (await loadOwned(id, auth)) ?? changed()
  }
  const status =
    dailyDreamStatusAfterSelection(
      existing.Outputs.map((output) => output.status),
    ) === 'QUEUED_FOR_CREATION'
      ? 'QUEUED_FOR_CREATION'
      : 'QUEUED'
  await prisma.$transaction(async (tx) => {
    const result = await tx.dailyDreamRequest.updateMany({
      where: { id, ...dailyDreamDraftWhere(auth), revision, status: 'FAILED' },
      data: {
        status,
        attempts: 0,
        nextAttemptAt: null,
        lastError: null,
        providerState: null,
        revision: { increment: 1 },
      },
    })
    if (!result.count) changed()
    await tx.dailyDreamOutput.updateMany({
      where: { requestId: id, status: 'FAILED' },
      data: {
        status: status === 'QUEUED' ? 'PENDING' : 'READY',
        revision: { increment: 1 },
      },
    })
  })
  return (await loadOwned(id, auth)) ?? changed()
}

export async function reviseDailyDreamPitchReview(
  id: number,
  revision: number,
  action: 'regenerate' | 'defer',
  auth: DailyDreamMemberAuth,
) {
  const existing = await loadOwned(id, auth)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Request not found.' })
  }
  const nextStatus = action === 'regenerate' ? 'QUEUED' : 'AWAITING_SELECTION'
  if (normalizeDailyDreamInput(existing.input).pitchCount === 0) changed()
  if (existing.status === nextStatus && existing.revision === revision + 1) {
    return existing
  }
  if (
    existing.revision !== revision ||
    !DAILY_DREAM_SELECTABLE_REQUEST_STATUSES.includes(
      existing.status as DailyDreamRequestStatus,
    )
  ) {
    changed()
  }
  if (action === 'regenerate') {
    await resolveDailyDreamDraft(
      {
        input: existing.input,
        isPublic: existing.isPublic,
        isMature: existing.isMature,
      },
      auth,
    )
  }
  await prisma.$transaction(async (tx) => {
    const result = await tx.dailyDreamRequest.updateMany({
      where: {
        id,
        ...dailyDreamDraftWhere(auth),
        revision,
        status: existing.status,
      },
      data: {
        status: nextStatus,
        attempts: 0,
        nextAttemptAt: null,
        lastError: null,
        providerState: null,
        revision: { increment: 1 },
      },
    })
    if (!result.count) changed()
    if (action === 'regenerate') {
      const reset = await tx.dailyDreamOutput.updateMany({
        where: {
          requestId: id,
          status: { in: [...DAILY_DREAM_SELECTABLE_OUTPUT_STATUSES] },
        },
        data: {
          status: 'PENDING',
          selectedPitchId: null,
          revision: { increment: 1 },
        },
      })
      if (reset.count !== existing.Outputs.length || !reset.count) changed()
    }
  })
  return (await loadOwned(id, auth)) ?? changed()
}
