// GET /api/todos/project/:projectId
// Returns todos scoped to a first-class Project, ordered for workspace display.
import { createError, defineEventHandler, H3Error } from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireApiUser } from '@/server/utils/authGuard'
import { userIsAdmin } from '@/server/utils/authUser'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireApiUser(event)
    const projectId = Number(event.context.params?.projectId)

    if (!Number.isInteger(projectId) || projectId <= 0) {
      throw createError({ statusCode: 400, message: 'Invalid projectId.' })
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { userId: true },
    })

    if (!project) {
      throw createError({ statusCode: 404, message: 'Project not found.' })
    }

    if (!userIsAdmin(auth.user) && project.userId !== auth.user.id) {
      throw createError({
        statusCode: 403,
        message: 'You do not have permission to view this Project.',
      })
    }

    // Project access governs the collection. Do not additionally filter by the
    // Todo creator: admins and project agents may create tasks on the owner's
    // behalf, and those tasks still belong in the Project workspace.
    const todos = await prisma.todo.findMany({
      where: { projectId },
      orderBy: [
        { order: 'asc' },
        { priority: 'asc' },
        { createdAt: 'desc' },
      ],
    })

    return { success: true, data: todos }
  } catch (error) {
    if (error instanceof H3Error) throw error
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      ...handled,
      statusCode: event.node.res.statusCode,
    }
  }
})
