import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import {
  reviewAllowed,
  reviewRecord,
  submitReview,
} from '~/server/utils/checkmateChaosReview'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  if (!reviewAllowed(auth))
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
  const record = reviewRecord(await readBody(event), auth.user.id)
  if (!record)
    throw createError({
      statusCode: 400,
      statusMessage: 'Choose a valid card and enter a note.',
    })
  const data = await submitReview(record, (entry) =>
    prisma.$transaction(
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
  return { success: true, data }
})
