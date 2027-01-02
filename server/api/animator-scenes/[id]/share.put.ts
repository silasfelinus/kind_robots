import { createError, readBody } from 'h3'
import {
  conflict,
  expectedRevision,
  findSavedScene,
  routeSceneId,
  sceneHead,
  sceneRoute,
} from '~/server/utils/animatorSavedScenes'
import { shareScene } from '~/server/utils/animatorSceneSharing'

type ShareBody = { visibility?: unknown; expectedRevision?: unknown } | null

export default sceneRoute(async (event, owner) => {
  const id = routeSceneId(event)
  const body = await readBody<ShareBody>(event)
  const revision = expectedRevision(body?.expectedRevision)
  const visibility = body?.visibility
  if (visibility !== 'SHARED' && visibility !== 'PUBLIC')
    throw createError({ statusCode: 400, message: 'Choose who can open it.' })
  const { row, saved } = await findSavedScene(owner, id)
  if (row.revision !== revision) throw conflict()
  await shareScene(owner.userId, id, visibility, { ...saved, revision })
  return sceneHead(owner, id, revision, saved)
})
