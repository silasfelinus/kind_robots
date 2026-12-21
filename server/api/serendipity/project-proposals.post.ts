import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import {
  conductorGet,
  conductorIsPublic,
  conductorPut,
} from '@/server/utils/conductor-github'
import { errorHandler } from '@/server/utils/error'
import { submitReviewedProjectProposal } from '@/server/utils/serendipityProjectProposals'
import { readProjectProposal } from '@/utils/serendipityProjectProposal'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireAdminApiUser(event)
    if (auth.kind !== 'jwt')
      throw createError({
        statusCode: 403,
        message: 'Sign in to review and submit a pitch.',
      })
    let input: ReturnType<typeof readProjectProposal>
    try {
      input = readProjectProposal(await readBody(event))
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Invalid or unconfirmed public proposal.',
      })
    }
    const receipt = await submitReviewedProjectProposal(
      {
        read: conductorGet,
        confirmedPublic: conductorIsPublic,
        write: async (path, content) => {
          const current = await requireAdminApiUser(event)
          if (current.kind !== 'jwt' || current.user.id !== auth.user.id)
            throw createError({
              statusCode: 403,
              message: 'Your session changed before submission.',
            })
          await conductorPut(
            path,
            content,
            'pitch: confirmed Serendipity review submission',
          )
        },
      },
      input,
      auth.user.id,
      new Date(),
    )
    event.node.res.statusCode = receipt.deduplicated ? 200 : 201
    return { success: true, data: receipt }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message:
        event.node.res.statusCode < 500
          ? handled.message
          : 'Conductor did not confirm the proposal. Retry the same request to check.',
      statusCode: event.node.res.statusCode,
    }
  }
})
