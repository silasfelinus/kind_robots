import { createError, readBody } from 'h3'
import prisma from '~/server/utils/prisma'
import { writeAccountSave } from '~/server/utils/gameSaves'
import {
  conflict,
  expectedRevision,
  findSavedScene,
  openableScene,
  routeSceneId,
  savedScenePayload,
  sceneRoute,
  sceneSlug,
} from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (event, owner) => {
  const id = routeSceneId(event)
  const body = await readBody<{ expectedRevision?: unknown } | null>(event)
  const revision = expectedRevision(body?.expectedRevision)
  const { saved } = await findSavedScene(owner, id)
  if (!saved.previous)
    throw createError({
      statusCode: 409,
      message: 'This scene has no earlier version.',
    })
  const { previous, ...current } = saved
  const opened = await openableScene(previous.scene, owner)
  const written = await writeAccountSave(
    prisma.arcadeCabinetSave,
    owner.userId,
    sceneSlug(id),
    savedScenePayload({ ...previous, previous: current }),
    revision,
  )
  if (!written.ok) throw conflict()
  return {
    id,
    name: previous.name,
    revision: written.revision,
    hasPrevious: true,
    ...opened,
  }
})
