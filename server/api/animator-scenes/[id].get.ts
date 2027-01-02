import {
  findSavedScene,
  openableScene,
  routeSceneId,
  sceneRoute,
} from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (event, owner) => {
  const id = routeSceneId(event)
  const { row, saved } = await findSavedScene(owner, id)
  return {
    id,
    name: saved.name,
    revision: row.revision,
    hasPrevious: saved.previous !== null,
    ...(await openableScene(saved.scene, owner)),
  }
})
