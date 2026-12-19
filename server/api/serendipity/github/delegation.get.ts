import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '@/server/utils/prisma'
import { errorHandler } from '@/server/utils/error'
import { requireGithubActionContext } from '@/server/utils/serendipityGithubGuard'
import { delegationKey } from '@/server/utils/serendipityGithubActions'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const query = getQuery(event)
    const { repo } = await requireGithubActionContext(event, query.repo)
    if (
      typeof query.pull !== 'string' ||
      !/^[1-9]\d{0,9}$/.test(query.pull) ||
      typeof query.head !== 'string' ||
      !/^[a-f0-9]{40}$/i.test(query.head)
    )
      throw createError({ statusCode: 400, message: 'Invalid fix lookup.' })
    const todo = await prisma.todo.findUnique({
      where: {
        serendipityRequestKey: delegationKey(
          repo,
          Number(query.pull),
          query.head,
        ),
      },
      select: {
        id: true,
        status: true,
        title: true,
        priority: true,
        createdAt: true,
        updatedAt: true,
      },
    })
    return {
      success: true,
      data: {
        repo,
        pull: Number(query.pull),
        headSha: query.head.toLowerCase(),
        todo,
        dispatchEnabled:
          process.env.SERENDIPITY_AGENT_DISPATCH_ENABLED === 'true',
      },
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message:
        handled.statusCode && handled.statusCode < 500
          ? handled.message
          : 'Fix request status unavailable.',
    }
  }
})
