import { defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { writeCardReview } from '~/server/utils/checkmateChaosReview'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  return {
    success: true,
    data: await writeCardReview(prisma, auth, await readBody(event)),
  }
})
