import { defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { writeLabReview } from '~/server/utils/alchemyLabReview'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  return {
    success: true,
    data: await writeLabReview(prisma, auth, await readBody(event)),
  }
})
