import { createError } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  routeSceneId,
  sceneRoute,
  sceneSlug,
} from '~/server/utils/animatorSavedScenes'
import { withdrawScene } from '~/server/utils/animatorSceneSharing'

export default sceneRoute(async (event, owner) => {
  const id = routeSceneId(event)
  await withdrawScene(owner.userId, id)
  const { count } = await prisma.arcadeCabinetSave.deleteMany({
    where: { userId: owner.userId, gameSlug: sceneSlug(id) },
  })
  if (!count)
    throw createError({ statusCode: 404, message: 'Scene not found.' })
  return { id }
})
