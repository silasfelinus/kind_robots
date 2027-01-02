import prisma from '~/server/utils/prisma'
import {
  MAX_SAVED_SCENES,
  readSavedScene,
  SCENE_SLUG_PREFIX,
  sceneRoute,
} from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (_event, owner) => {
  const rows = await prisma.arcadeCabinetSave.findMany({
    where: {
      userId: owner.userId,
      gameSlug: { startsWith: SCENE_SLUG_PREFIX },
    },
    orderBy: { updatedAt: 'desc' },
    take: MAX_SAVED_SCENES,
    select: { gameSlug: true, payload: true, updatedAt: true },
  })
  return rows.map((row) => {
    const saved = readSavedScene(row.payload)
    return {
      id: row.gameSlug.slice(SCENE_SLUG_PREFIX.length),
      name: saved?.name ?? 'Unreadable scene',
      objects: saved?.scene.instances.length ?? 0,
      updatedAt: row.updatedAt,
    }
  })
})
