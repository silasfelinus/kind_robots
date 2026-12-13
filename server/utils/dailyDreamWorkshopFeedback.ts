import { createError } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import type { DailyDreamMemberAuth } from './dailyDreamRequests'
import { viewerShowsMature } from './contentAccess'
import { dailyDreamSharedWhere } from '~/utils/dailyDreamShared'
import {
  DREAM_WORKSHOP_REACTIONS,
  workshopFeedbackCounts,
  type DreamWorkshopAction,
  type DreamWorkshopFeedback,
} from '~/utils/dailyDreamWorkshopFeedback'

// prisma is $extends()-wrapped, so derive the transaction client type from the
// instance instead of Prisma.TransactionClient (same as server/utils/aquarium.ts).
type TransactionClient = Parameters<
  Parameters<typeof prisma.$transaction>[0]
>[0]

function unavailable(): never {
  throw createError({ statusCode: 404, message: 'Shared request unavailable.' })
}

function workshopAuthorWhere() {
  return {
    isActive: true,
    OR: [
      { id: 1 },
      { Role: { in: ['FAMILY', 'ADMIN'] as const } },
      { UserRoles: { some: { role: { in: ['FAMILY', 'ADMIN'] as const } } } },
    ],
  } satisfies Prisma.UserWhereInput
}

async function readFeedback(
  tx: TransactionClient,
  requestId: number,
  auth: DailyDreamMemberAuth,
  before: number,
): Promise<DreamWorkshopFeedback> {
  const request = await tx.dailyDreamRequest.findFirst({
    where: {
      id: requestId,
      ...dailyDreamSharedWhere(viewerShowsMature(auth.user)),
    },
    select: { id: true },
  })
  if (!request) unavailable()
  const authorWhere = workshopAuthorWhere()
  const [groups, mine, rows] = await Promise.all([
    tx.dailyDreamFeedback.groupBy({
      by: ['vote', 'reaction'],
      where: { requestId, User: authorWhere },
      _count: { _all: true },
    }),
    tx.dailyDreamFeedback.findUnique({
      where: { requestId_userId: { requestId, userId: auth.user.id } },
      select: { vote: true, reaction: true },
    }),
    tx.dailyDreamComment.findMany({
      where: {
        requestId,
        User: authorWhere,
        ...(before ? { id: { lt: before } } : {}),
      },
      orderBy: { id: 'desc' },
      take: 21,
      select: {
        id: true,
        body: true,
        createdAt: true,
        userId: true,
        User: { select: { username: true } },
      },
    }),
  ])
  const page = rows.slice(0, 20)
  return {
    ...workshopFeedbackCounts(
      groups.map((row) => ({
        vote: row.vote,
        reaction: row.reaction,
        count: row._count._all,
      })),
    ),
    mine: {
      vote: mine?.vote === 1 ? 1 : mine?.vote === -1 ? -1 : 0,
      reaction:
        DREAM_WORKSHOP_REACTIONS.find((item) => item === mine?.reaction) ??
        null,
    },
    comments: page.map((row) => ({
      id: row.id,
      body: row.body,
      createdAt: row.createdAt.toISOString(),
      author: row.User.username,
      mine: row.userId === auth.user.id,
    })),
    nextBefore: rows.length > 20 ? (page[19]?.id ?? null) : null,
  }
}

export async function readDailyDreamWorkshopFeedback(
  requestId: number,
  auth: DailyDreamMemberAuth,
  before: number,
) {
  return prisma.$transaction(
    (tx) => readFeedback(tx, requestId, auth, before),
    { isolationLevel: 'Serializable' },
  )
}

/** Bundle-level feedback has its own target rather than overloading catalog
 * Reaction foreign keys. Separate vote/reaction state from append-only
 * comments. No mutation of request revisions, queue slots or selections. */
export async function writeDailyDreamWorkshopFeedback(
  requestId: number,
  auth: DailyDreamMemberAuth,
  action: DreamWorkshopAction,
) {
  return prisma.$transaction(
    async (tx) => {
      const request = await tx.dailyDreamRequest.findFirst({
        where: {
          id: requestId,
          ...dailyDreamSharedWhere(viewerShowsMature(auth.user)),
        },
        select: { id: true },
      })
      if (!request) unavailable()
      const userId = auth.user.id
      if (action.action === 'comment') {
        const comment = await tx.dailyDreamComment.upsert({
          where: {
            requestId_userId_commentKey: {
              requestId,
              userId,
              commentKey: action.commentKey,
            },
          },
          create: {
            requestId,
            userId,
            commentKey: action.commentKey,
            body: action.body,
          },
          update: {},
          select: { body: true },
        })
        if (comment.body !== action.body)
          throw createError({
            statusCode: 409,
            message: 'Comment receipt changed.',
          })
      } else {
        const change =
          action.action === 'vote'
            ? { vote: action.vote }
            : { reaction: action.reaction }
        await tx.dailyDreamFeedback.upsert({
          where: { requestId_userId: { requestId, userId } },
          create: { requestId, userId, ...change },
          update: change,
        })
      }
      return readFeedback(tx, requestId, auth, 0)
    },
    { isolationLevel: 'Serializable' },
  )
}
