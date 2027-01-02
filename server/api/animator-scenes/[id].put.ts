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
  sceneHead,
  sceneRoute,
  sceneSlug,
} from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (event, owner) => {
  const id = routeSceneId(event)
  const { body, version } = await readSceneBody(event)
  const revision = expectedRevision(body.expectedRevision)
  const { previous: _older, ...previous } = (await findSavedScene(owner, id))
    .saved
  await assertSceneUsable(version.scene, owner)
  const saved = { ...version, previous }
  const written = await writeAccountSave(
    prisma.arcadeCabinetSave,
    owner.userId,
    sceneSlug(id),
    savedScenePayload(saved),
    revision,
  )
  if (!written.ok) throw conflict()
  return sceneHead(owner, id, written.revision, saved)
})
