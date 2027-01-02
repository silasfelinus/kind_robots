import { createError, getQuery } from 'h3'
import {
  findCharacter,
  routeCharacterId,
} from '~/server/utils/animatorCharacters'
import { sceneRoute } from '~/server/utils/animatorSavedScenes'
import {
  readLightCharacter,
  sendToHolodeck,
} from '~/server/utils/holodeckCharacters'

// The light copy must come from the saved revision, never from unsaved edits.
export default sceneRoute(async (event, owner) => {
  const id = routeCharacterId(event)
  const { row } = await findCharacter(owner, id)
  if (String(row.revision) !== getQuery(event).revision)
    throw createError({
      statusCode: 409,
      message: 'This character changed somewhere else. Open it again first.',
    })
  await sendToHolodeck(owner.userId, id, await readLightCharacter(event))
  return { id }
})
