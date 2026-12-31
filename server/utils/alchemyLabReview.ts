import { createError } from 'h3'
import type prisma from './prisma'
import {
  appendReviewFollowUp,
  reviewAllowed,
  reviewInput,
  reviewReceipts,
  reviewTitlePrefix,
  REVIEW_PREFIX,
  type ReviewReceipt,
} from '../../utils/alchemyLab/adminReview'

type ReviewDb = typeof prisma

type ReviewActor = Parameters<typeof reviewAllowed>[0]

function requireReviewAdmin(auth: ReviewActor) {
  if (!reviewAllowed(auth))
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
}

export async function listLabReviews(
  db: Pick<ReviewDb, 'todo'>,
  auth: ReviewActor,
) {
  requireReviewAdmin(auth)
  const rows = await db.todo.findMany({
    where: {
      userId: 1,
      category: 'AGENT',
      title: { startsWith: REVIEW_PREFIX },
    },
    select: { id: true, title: true, status: true },
  })
  return reviewReceipts(rows)
}

export async function writeLabReview(
  db: Pick<ReviewDb, '$transaction'>,
  auth: ReviewActor,
  input: unknown,
) {
  requireReviewAdmin(auth)
  const record = reviewInput(input)
  if (!record)
    throw createError({
      statusCode: 400,
      statusMessage: 'Choose a valid globe and enter a note.',
    })
  const description =
    record.description + '\n\nSubmitted by admin #' + auth.user.id
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(
        async (tx) => {
          const owner = await tx.user.findUnique({
            where: { id: 1 },
            select: { id: true, isActive: true },
          })
          if (!owner?.isActive)
            throw createError({
              statusCode: 503,
              statusMessage: 'Conductor account unavailable.',
            })
          const existing = await tx.todo.findFirst({
            where: {
              userId: owner.id,
              category: 'AGENT',
              title: { startsWith: reviewTitlePrefix(record.key) },
              status: 'OPEN',
            },
            orderBy: { id: 'desc' },
            select: { id: true, status: true, description: true },
          })
          if (existing) {
            const description = appendReviewFollowUp(
              existing.description,
              record.note,
              auth.user.id,
            )
            if (description !== (existing.description ?? '').trimEnd())
              await tx.todo.update({
                where: { id: existing.id },
                data: { description },
              })
            return { id: existing.id, status: existing.status }
          }
          return tx.todo.create({
            data: {
              title: record.title,
              description,
              userId: owner.id,
              category: 'AGENT',
              priority: 'NORMAL',
              status: 'OPEN',
            },
            select: { id: true, status: true },
          })
        },
        { isolationLevel: 'Serializable' },
      )
    } catch (error) {
      if (attempt >= 3 || (error as { code?: string })?.code !== 'P2034')
        throw error
    }
  }
}
