import { sceneRoute } from '~/server/utils/animatorSavedScenes'
import { scenesSharedWith } from '~/server/utils/animatorSceneSharing'

export default sceneRoute((_event, viewer) => scenesSharedWith(viewer.userId))
