import { randomBytes } from 'node:crypto'
import { createError } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  assertSceneUsable,
  MAX_SAVED_SCENES,
  readSceneBody,
  savedScenePayload,
  SCENE_SLUG_PREFIX,
  sceneRoute,
  sceneSlug,
} from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (event, owner) => {
  const { version } = await readSceneBody(event)
  await assertSceneUsable(version.scene, owner)
  const held = await prisma.arcadeCabinetSave.count({
    where: {
      userId: owner.userId,
      gameSlug: { startsWith: SCENE_SLUG_PREFIX },
    },
  })
  if (held >= MAX_SAVED_SCENES)
    throw createError({
      statusCode: 409,
      message: `You have ${MAX_SAVED_SCENES} saved scenes. Delete one first.`,
    })
  const id = randomBytes(8).toString('hex')
  await prisma.arcadeCabinetSave.create({
    data: {
      userId: owner.userId,
      gameSlug: sceneSlug(id),
      payload: savedScenePayload({ ...version, previous: null }),
    },
  })
  return { id, name: version.name, revision: 0, hasPrevious: false }
})
