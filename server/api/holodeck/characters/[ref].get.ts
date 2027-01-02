import { defineEventHandler, send, setHeader } from 'h3'
import { errorHandler } from '~/server/utils/error'
import { requireCompanionViewer } from '~/server/utils/holodeckCompanionAvatar'
import { holodeckCharacterModel } from '~/server/utils/holodeckCharacters'

// A built character standing in a Holodeck room, for the household accounts
// that can enter one. The reference is only ever written in a room's own scene.
export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'Vary', 'Authorization')
  try {
    await requireCompanionViewer(event)
    const { bytes, sha256 } = await holodeckCharacterModel(event)
    setHeader(event, 'ETag', `"${sha256}"`)
    return send(event, bytes, 'model/gltf-binary')
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
