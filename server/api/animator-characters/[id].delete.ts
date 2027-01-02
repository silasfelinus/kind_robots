import { createError } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  characterSlug,
  routeCharacterId,
} from '~/server/utils/animatorCharacters'
import { sceneRoute } from '~/server/utils/animatorSavedScenes'
import { takeOutOfHolodeck } from '~/server/utils/holodeckCharacters'

export default sceneRoute(async (event, owner) => {
  const id = routeCharacterId(event)
  await takeOutOfHolodeck(owner.userId, id)
  const { count } = await prisma.arcadeCabinetSave.deleteMany({
    where: { userId: owner.userId, gameSlug: characterSlug(id) },
  })
  if (!count)
    throw createError({ statusCode: 404, message: 'Character not found.' })
  return { id }
})
