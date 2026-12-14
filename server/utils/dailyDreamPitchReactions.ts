import { createError } from 'h3'
import prisma from './prisma'
import { viewerShowsMature } from './contentAccess'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { dailyDreamSharedWhere } from '~/utils/dailyDreamShared'
import {
  emptyDreamPitchReactionCounts,
  DREAM_PITCH_REACTIONS,
  type DreamPitchReaction,
  type DreamPitchReactionSummary,
} from '~/utils/dailyDreamPitchReactions'

/** A member reads and reacts to current-round pitches on their own requests
 * and on submitted public requests in the shared workshop (mature only with
 * their own adult preference). Anything else is indistinguishable from a
 * missing pitch. */
function visibleRequestWhere(auth: DailyDreamMemberAuth) {
  const showMature = viewerShowsMature(auth.user)
  return {
    OR: [
      {
        userId: auth.user.id,
        ...(showMature ? {} : { isMature: false }),
      },
      dailyDreamSharedWhere(showMature),
    ],
  }
}

async function visiblePitchIds(
  auth: DailyDreamMemberAuth,
  where: { id?: number; requestId?: number },
) {
  const pitches = await prisma.dailyDreamPitch.findMany({
    where: { ...where, Request: { is: visibleRequestWhere(auth) } },
    select: { id: true, round: true, Output: { select: { pitchRound: true } } },
    take: 200,
  })
  return pitches
    .filter((pitch) => pitch.round === pitch.Output.pitchRound)
    .map((pitch) => pitch.id)
}

async function summaries(
  auth: DailyDreamMemberAuth,
  pitchIds: number[],
): Promise<Record<number, DreamPitchReactionSummary>> {
  const result: Record<number, DreamPitchReactionSummary> = {}
  for (const id of pitchIds)
    result[id] = { counts: emptyDreamPitchReactionCounts(), mine: null }
  if (!pitchIds.length) return result
  const rows = await prisma.dailyDreamPitchReaction.findMany({
    where: { pitchId: { in: pitchIds }, User: { is: { isActive: true } } },
    select: { pitchId: true, userId: true, reaction: true },
  })
  for (const row of rows) {
    const reaction = DREAM_PITCH_REACTIONS.find((r) => r === row.reaction)
    const entry = result[row.pitchId]
    if (!reaction || !entry) continue
    entry.counts[reaction]++
    if (row.userId === auth.user.id) entry.mine = reaction
  }
  return result
}

export async function readDailyDreamPitchReactions(
  auth: DailyDreamMemberAuth,
  requestId: number,
) {
  return summaries(auth, await visiblePitchIds(auth, { requestId }))
}

export async function writeDailyDreamPitchReaction(
  auth: DailyDreamMemberAuth,
  pitchId: number,
  reaction: DreamPitchReaction | null,
) {
  const [visible] = await visiblePitchIds(auth, { id: pitchId })
  if (visible !== pitchId)
    throw createError({ statusCode: 404, message: 'Pitch not found.' })
  if (reaction)
    await prisma.dailyDreamPitchReaction.upsert({
      where: { pitchId_userId: { pitchId, userId: auth.user.id } },
      create: { pitchId, userId: auth.user.id, reaction },
      update: { reaction },
    })
  else
    await prisma.dailyDreamPitchReaction.deleteMany({
      where: { pitchId, userId: auth.user.id },
    })
  return (await summaries(auth, [pitchId]))[pitchId]!
}
