import {
  findSavedScene,
  openableScene,
  routeSceneId,
  sceneHead,
  sceneRoute,
} from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (event, owner) => {
  const id = routeSceneId(event)
  const { row, saved } = await findSavedScene(owner, id)
  return {
    ...(await sceneHead(owner, id, row.revision, saved)),
    ...(await openableScene(saved.scene, owner)),
  }
})
