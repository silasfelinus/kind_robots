// POST /api/text-jobs/:id/todos — validated project Todo result handler
// (text-generation/t-020). Body: { projectId, mode?: 'preview' | 'create' }.
// Preview (the default) validates the job's structured output and marks
// duplicates without writing anything; `create` applies the non-duplicate
// items once, as the caller's private OPEN AGENT Todos on that Project,
// behind a unique per-job audit receipt (a repeat replays the receipt).
// Admin only, like the rest of the text lane.
import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import { errorHandler } from '../../../utils/error'
import { requireAdminApiUser } from '../../../utils/authGuard'
import { applyTextJobTodos } from '../../../utils/textTodoHandler'
import { parseTextTodoRequest } from '../../../utils/textTodoRules'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid TextJob id.' })
    }
    const request = parseTextTodoRequest(await readBody(event))
    const result = await applyTextJobTodos({
      jobId: id,
      projectId: request.projectId,
      mode: request.mode,
      actor: auth.user,
      origin: 'MANUAL',
    })
    const statusCode = request.mode === 'create' && !result.replayed ? 201 : 200
    event.node.res.statusCode = statusCode
    return {
      success: true,
      data: {
        mode: request.mode,
        project: { id: result.project.id, title: result.project.title },
        replayed: result.replayed,
        receipt: result.receipt,
        items: result.items,
      },
      statusCode,
    }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Failed to apply TextJob Todos.',
      statusCode,
    }
  }
})
