import { createError } from 'h3'
import prisma from '~/server/utils/prisma'
import {
  characterPayload,
  characterSlug,
  findCharacter,
  readCharacterBody,
  routeCharacterId,
} from '~/server/utils/animatorCharacters'
import {
  expectedRevision,
  sceneRoute,
} from '~/server/utils/animatorSavedScenes'
import { writeAccountSave } from '~/server/utils/gameSaves'

export default sceneRoute(async (event, owner) => {
  const id = routeCharacterId(event)
  const { body, saved } = await readCharacterBody(event)
  const revision = expectedRevision(body.expectedRevision)
  await findCharacter(owner, id)
  const written = await writeAccountSave(
    prisma.arcadeCabinetSave,
    owner.userId,
    characterSlug(id),
    characterPayload(saved),
    revision,
  )
  if (!written.ok)
    throw createError({
      statusCode: 409,
      message:
        'This character changed somewhere else. Open it again before saving.',
    })
  return { id, revision: written.revision, ...saved }
})
