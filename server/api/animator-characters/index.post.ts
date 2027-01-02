import { randomBytes } from 'node:crypto'
import { createError } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  CHARACTER_SLUG_PREFIX,
  characterPayload,
  characterSlug,
  MAX_CHARACTERS,
  readCharacterBody,
} from '~/server/utils/animatorCharacters'
import { sceneRoute } from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (event, owner) => {
  const { saved } = await readCharacterBody(event)
  const held = await prisma.arcadeCabinetSave.count({
    where: {
      userId: owner.userId,
      gameSlug: { startsWith: CHARACTER_SLUG_PREFIX },
    },
  })
  if (held >= MAX_CHARACTERS)
    throw createError({
      statusCode: 409,
      message: `You have ${MAX_CHARACTERS} saved characters. Delete one first.`,
    })
  const id = randomBytes(8).toString('hex')
  await prisma.arcadeCabinetSave.create({
    data: {
      userId: owner.userId,
      gameSlug: characterSlug(id),
      payload: characterPayload(saved),
    },
  })
  return { id, revision: 0, ...saved }
})
