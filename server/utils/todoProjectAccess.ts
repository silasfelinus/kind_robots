// /server/utils/todoProjectAccess.ts
//
// The one rule for adding Todos to a Project: an admin, or the Project's
// owner. Shared by POST /api/todos and the TextJob Todo handler
// (text-generation/t-020) so both paths enforce the same permission.
import { createError } from 'h3'
import prisma from './prisma'
import { userIsAdmin } from './authUser'

type TodoActor = Parameters<typeof userIsAdmin>[0] & { id: number }

export async function assertCanAddProjectTodos(
  user: TodoActor,
  projectId: number,
) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, userId: true, title: true },
  })
  if (!project) {
    throw createError({ statusCode: 404, message: 'Project not found.' })
  }
  if (!userIsAdmin(user) && project.userId !== user.id) {
    throw createError({
      statusCode: 403,
      message: 'You do not have permission to add Todos to this Project.',
    })
  }
  return project
}
