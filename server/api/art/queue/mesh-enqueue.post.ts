import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import { requireMachineUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import { admitMesh3d } from '~/server/utils/admitMesh3d'
import { parseMesh3dSubmission } from '~/utils/mesh3dArtJob'

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin || auth.user.isActive !== true)
      throw createError({ statusCode: 403, message: 'Admin access required.' })

    const submission = parseMesh3dSubmission(await readBody(event))
    if (!submission)
      throw createError({
        statusCode: 400,
        message: 'Invalid versioned mesh request or request key.',
      })

    const result = await admitMesh3d(auth, submission)
    const statusCode = result.reused ? 200 : 201
    event.node.res.statusCode = statusCode
    return {
      success: true,
      message: result.reused ? 'Existing mesh job reused.' : 'Mesh job queued.',
      data: {
        jobId: result.id,
        status: result.status,
        deduplicated: result.reused,
      },
      statusCode,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
