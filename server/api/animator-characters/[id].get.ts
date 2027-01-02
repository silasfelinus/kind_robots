import {
  findCharacter,
  routeCharacterId,
} from '~/server/utils/animatorCharacters'
import { sceneRoute } from '~/server/utils/animatorSavedScenes'

export default sceneRoute(async (event, owner) => {
  const id = routeCharacterId(event)
  const { row, saved } = await findCharacter(owner, id)
  return { id, revision: row.revision, ...saved }
})
