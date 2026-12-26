import { readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { forumBotRoute, refuse } from '@/server/utils/forumBotRoute'

/** The one switch that stops every forum bot. */
export default forumBotRoute(async (event) => {
  await requireAdminApiUser(event)
  const body = await readBody<{ paused?: unknown } | undefined>(event)
  if (typeof body?.paused !== 'boolean') {
    refuse(400, 'Say whether to pause.')
  }
  const { paused } = await prisma.forumBotControl.upsert({
    where: { id: 1 },
    create: { id: 1, paused: body.paused },
    update: { paused: body.paused },
  })
  return { paused }
})
