import { routeCharacterId } from '~/server/utils/animatorCharacters'
import { sceneRoute } from '~/server/utils/animatorSavedScenes'
import { takeOutOfHolodeck } from '~/server/utils/holodeckCharacters'

export default sceneRoute(async (event, owner) => {
  const id = routeCharacterId(event)
  await takeOutOfHolodeck(owner.userId, id)
  return { id }
})
