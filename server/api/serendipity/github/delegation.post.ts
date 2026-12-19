import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireGithubActionContext } from '@/server/utils/serendipityGithubGuard'
import { githubOperationsPull } from '@/server/utils/serendipityGithubOperations'
import {
  delegationHash,
  delegationKey,
  delegationTodo,
  parseDelegationRequest,
} from '@/server/utils/serendipityGithubActions'

const select = {
  id: true,
  status: true,
  title: true,
  priority: true,
  createdAt: true,
  updatedAt: true,
} as const

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    let request: ReturnType<typeof parseDelegationRequest>
    try {
      request = parseDelegationRequest(await readBody(event))
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Confirm a fix request with its exact head.',
      })
    }
    const { auth, repo, token } = await requireGithubActionContext(
      event,
      request.repo,
    )
    if (process.env.SERENDIPITY_AGENT_DISPATCH_ENABLED !== 'true')
      throw createError({
        statusCode: 503,
        message: 'Agent dispatch is not enabled yet.',
      })

    const key = delegationKey(repo, request.pull, request.expectedHeadSha)
    const existing = await prisma.todo.findUnique({
      where: { serendipityRequestKey: key },
      select,
    })
    if (existing)
      return {
        success: true,
        data: { repo, pull: request.pull, todo: existing, deduplicated: true },
      }

    const pull = await githubOperationsPull(repo, request.pull, token, true)
    if (pull.headSha.toLowerCase() !== request.expectedHeadSha) {
      event.node.res.statusCode = 409
      return {
        success: false,
        message: 'The pull request has a newer head. Review it again first.',
        data: { repo, pull: pull.number, headSha: pull.headSha },
      }
    }
    if (pull.readiness === 'ready') {
      event.node.res.statusCode = 409
      return {
        success: false,
        message:
          'This pull request is ready to merge, so there is nothing to fix.',
        data: { repo, pull: pull.number, headSha: pull.headSha },
      }
    }

    const { title, description } = delegationTodo(
      pull,
      request.notes,
      auth.user.username,
    )
    try {
      const todo = await prisma.todo.create({
        data: {
          title,
          description,
          priority: request.priority,
          userId: auth.user.id,
          status: 'OPEN',
          category: 'AGENT',
          serendipityRequestKey: key,
          serendipityRequestHash: delegationHash(title, description),
        },
        select,
      })
      event.node.res.statusCode = 201
      return {
        success: true,
        data: { repo, pull: pull.number, todo, deduplicated: false },
      }
    } catch (error) {
      const raced = await prisma.todo.findUnique({
        where: { serendipityRequestKey: key },
        select,
      })
      if (raced)
        return {
          success: true,
          data: { repo, pull: pull.number, todo: raced, deduplicated: true },
        }
      throw error
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message:
        handled.statusCode && handled.statusCode < 500
          ? handled.message
          : 'Fix request not confirmed. Refresh before trying again.',
    }
  }
})
