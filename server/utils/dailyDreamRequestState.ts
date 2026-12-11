import { createError } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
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

function changed(): never {
  throw createError({ statusCode: 409, message: 'Request changed; reload it.' })
}

function loadOwned(id: number, auth: DailyDreamMemberAuth) {
  return prisma.dailyDreamRequest.findFirst({
    where: { id, ...dailyDreamDraftWhere(auth) },
    include: dailyDreamRequestInclude,
  })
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
) {
  const existing = await loadOwned(id, auth)
  if (!existing) {
    throw createError({ statusCode: 404, message: 'Request not found.' })
  }
  if (
    existing.submittedAt &&
    existing.revision === revision + 1 &&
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
  const next = dailyDreamSubmittedStatus(input.pitchCount)
  const where = { id, ...dailyDreamDraftWhere(auth) }

  await prisma.$transaction(async (tx) => {
    const result = await tx.dailyDreamRequest.updateMany({
      where: { ...where, revision, status: 'DRAFT' },
      data: {
        status: next.request,
        submittedAt: new Date(),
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
  if (
    replay?.status === 'READY' &&
    replay.selectedPitchId === selection.pitchId &&
    replay.selectionComment === selection.comment &&
    replay.revision === selection.revision + 1
  ) {
    return current
  }
  await prisma.$transaction(async (tx) => {
    const locked = await tx.dailyDreamRequest.updateMany({
      where: {
        id,
        ...owner,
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
    const siblings = await tx.dailyDreamOutput.findMany({
      where: { requestId: id },
      select: { status: true },
    })
    await tx.dailyDreamRequest.update({
      where: { id },
      data: {
        status: dailyDreamStatusAfterSelection(
          siblings.map((sibling) => sibling.status),
        ),
      },
    })
  })
  return (await loadOwned(id, auth)) ?? changed()
}
