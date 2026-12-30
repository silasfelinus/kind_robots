import { createHash } from 'node:crypto'
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireChatMeshAdmin } from '@/server/utils/chatMeshAvailability'
import {
  chatArtOwner,
  chatArtSettings,
} from '@/server/utils/chatArtPreferences'
import { currentChatMeshAvailability } from '@/server/utils/chatMeshAvailability'
import { admitMesh3d } from '@/server/utils/admitMesh3d'
import {
  chatMeshSubmission,
  parseChatMeshDraft,
} from '@/utils/chatMeshPreferences'

/** Direct administrator session only; no delegated/bot credentials and no
 * admission on GET. Uses the same mesh queue as the existing machine API. */
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireChatMeshAdmin(event)
  const available = currentChatMeshAvailability()
  if (available.state !== 'ready')
    throw createError({
      statusCode: 503,
      message: '3D rendering is not available right now.',
    })
  const draft = parseChatMeshDraft(await readBody(event))
  if (!draft)
    throw createError({ statusCode: 400, message: 'Invalid 3D model draft.' })
  const owner = await chatArtOwner(auth.user.id)
  const seed = createHash('sha256')
    .update(draft.requestKey)
    .digest()
    .readUInt32BE(0)
  const submission = chatMeshSubmission(
    draft,
    chatArtSettings(owner).meshProfile,
    available.profiles,
    seed,
  )
  if (!submission)
    throw createError({
      statusCode: 400,
      message: 'Choose an available 3D model.',
    })
  const result = await admitMesh3d(auth, submission, true)
  event.node.res.statusCode = result.reused ? 200 : 201
  return { success: true, data: { jobId: result.id, status: result.status } }
})
