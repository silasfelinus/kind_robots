import { createHash } from 'node:crypto'
import { createError } from 'h3'
import type { PrismaClient } from '../../prisma/generated/prisma/client'
import {
  reviewInput,
  reviewReceipts,
  REVIEW_PREFIX,
  type ReviewReceipt,
} from '../../utils/checkmateChaos/adminReview'

export function reviewAllowed(auth: {
  isAdmin: boolean
  user: { id: number; isGuest?: boolean | null }
}) {
  return auth.isAdmin && !auth.user.isGuest && auth.user.id !== 10
}

export function reviewRecord(input: unknown, adminId: number) {
  const review = reviewInput(input)
  if (!review) return null
  const description = review.description + '\n\nSubmitted by admin #' + adminId
  const digest = createHash('sha256').update(description).digest('hex')
  return { title: review.title + ' · ' + digest, description }
}

export async function submitReview(
  record: NonNullable<ReturnType<typeof reviewRecord>>,
  transaction: (
    record: NonNullable<ReturnType<typeof reviewRecord>>,
  ) => Promise<ReviewReceipt>,
) {
  // Serializable read+insert transactions can lose a concurrent race. Retry
  // the whole operation, never merely the insert.
  for (let attempt = 0; ; attempt++) {
    try {
      return await transaction(record)
    } catch (error) {
      if (attempt >= 3 || (error as { code?: string })?.code !== 'P2034')
        throw error
    }
  }
}

type ReviewActor = Parameters<typeof reviewAllowed>[0]

function requireReviewAdmin(auth: ReviewActor) {
  if (!reviewAllowed(auth))
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
}

export async function listCardReviews(
  db: Pick<PrismaClient, 'todo'>,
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

export async function writeCardReview(
  db: Pick<PrismaClient, '$transaction'>,
  auth: ReviewActor,
  input: unknown,
) {
  requireReviewAdmin(auth)
  const record = reviewRecord(input, auth.user.id)
  if (!record)
    throw createError({
      statusCode: 400,
      statusMessage: 'Choose a valid card and enter a note.',
    })
  return submitReview(record, (entry) =>
    db.$transaction(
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
          where: { userId: owner.id, category: 'AGENT', title: entry.title },
          select: { id: true, status: true },
        })
        if (existing) return existing
        return tx.todo.create({
          data: {
            ...entry,
            userId: owner.id,
            category: 'AGENT',
            priority: 'NORMAL',
            status: 'OPEN',
          },
          select: { id: true, status: true },
        })
      },
      { isolationLevel: 'Serializable' },
    ),
  )
}
