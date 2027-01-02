import prisma from '~/server/utils/prisma'
import { writeAccountSave } from '~/server/utils/gameSaves'
import {
  assertSceneUsable,
  conflict,
  expectedRevision,
  findSavedScene,
  readSceneBody,
  routeSceneId,
  savedScenePayload,
  sceneRoute,
  sceneSlug,
} from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (event, owner) => {
  const id = routeSceneId(event)
  const { body, version } = await readSceneBody(event)
  const revision = expectedRevision(body.expectedRevision)
  const { saved } = await findSavedScene(owner, id)
  await assertSceneUsable(version.scene, owner)
  const written = await writeAccountSave(
    prisma.arcadeCabinetSave,
    owner.userId,
    sceneSlug(id),
    savedScenePayload({
      ...version,
      previous: { name: saved.name, scene: saved.scene },
    }),
    revision,
  )
  if (!written.ok) throw conflict()
  return {
    id,
    name: version.name,
    revision: written.revision,
    hasPrevious: true,
  }
})
