import { createError } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  routeSceneId,
  sceneRoute,
  sceneSlug,
} from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (event, owner) => {
  const id = routeSceneId(event)
  const { count } = await prisma.arcadeCabinetSave.deleteMany({
    where: { userId: owner.userId, gameSlug: sceneSlug(id) },
  })
  if (!count)
    throw createError({ statusCode: 404, message: 'Scene not found.' })
  return { id }
})
