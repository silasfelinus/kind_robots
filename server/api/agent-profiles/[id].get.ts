import { createError, defineEventHandler, getRouterParam } from 'h3'
import { errorHandler } from '../../utils/error'
import prisma from '../../utils/prisma'
import { requireHumanOrRainbowApiUser } from '@/server/utils/authGuard'
import { getAgentForumChannels } from '@/server/utils/agentForumPolicy'
import { parseAgentProfileId } from '~/server/utils/agentProfileRuntime'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireHumanOrRainbowApiUser(event)
    const id = parseAgentProfileId(getRouterParam(event, 'id'))
    const profile = await prisma.agentProfile.findUnique({
      where: { id },
      include: {
        Credentials: {
          select: { credentialId: true },
        },
      },
    })

    if (!profile) {
      throw createError({
        statusCode: 404,
        message: 'Agent profile not found.',
      })
    }
    if (profile.userId !== auth.user.id) {
      throw createError({
        statusCode: 403,
        message: 'You do not own this agent profile.',
      })
    }

    const { Credentials, ...safeProfile } = profile
    return {
      success: true,
      profile: {
        ...safeProfile,
        forumChannels: await getAgentForumChannels(id),
        credentialCount: Credentials.length,
      },
    }
  } catch (error) {
    const { message, statusCode } = errorHandler(error)
    event.node.res.statusCode = statusCode || 500
    return {
      success: false,
      message: message || 'Failed to load agent profile.',
    }
  }
})
