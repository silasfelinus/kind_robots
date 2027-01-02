import {
  findSavedScene,
  routeSceneId,
  sceneHead,
  sceneRoute,
} from '~/server/utils/animatorSavedScenes'
import { withdrawScene } from '~/server/utils/animatorSceneSharing'

export default sceneRoute(async (event, owner) => {
  const id = routeSceneId(event)
  const { row, saved } = await findSavedScene(owner, id)
  await withdrawScene(owner.userId, id)
  return sceneHead(owner, id, row.revision, saved)
})
