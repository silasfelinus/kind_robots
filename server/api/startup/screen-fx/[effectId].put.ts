// /server/api/startup/screen-fx/[effectId].put.ts
import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import {
  invalidateStartupBootConfig,
  startupFailure,
} from '@/server/utils/startupManager'
import { isAnimationEffectId } from '@/stores/animationCatalog'
import { LOOP_COMMENT_MAX } from '@/utils/startupManager'

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const effectId = String(getRouterParam(event, 'effectId') ?? '')
    if (!isAnimationEffectId(effectId)) {
      throw createError({ statusCode: 404, message: 'Unknown Screen FX.' })
    }
    const body = ((await readBody(event)) ?? {}) as {
      startupEnabled?: unknown
      comment?: unknown
    }
    if (
      body.startupEnabled !== undefined &&
      typeof body.startupEnabled !== 'boolean'
    ) {
      throw createError({
        statusCode: 400,
        message: 'startupEnabled is on or off.',
      })
    }
    if (
      body.comment !== undefined &&
      body.comment !== null &&
      typeof body.comment !== 'string'
    ) {
      throw createError({ statusCode: 400, message: 'Comment must be text.' })
    }
    const comment =
      typeof body.comment === 'string' ? body.comment.trim() || null : null
    if (comment && comment.length > LOOP_COMMENT_MAX) {
      throw createError({ statusCode: 400, message: 'Comment is too long.' })
    }

    const patch = {
      ...(typeof body.startupEnabled === 'boolean'
        ? { startupEnabled: body.startupEnabled }
        : {}),
      ...(body.comment !== undefined ? { comment } : {}),
      updatedById: auth.user?.id ?? null,
    }
    const setting = await prisma.screenFxSetting.upsert({
      where: { effectId },
      create: { effectId, ...patch },
      update: patch,
    })
    invalidateStartupBootConfig()
    return {
      success: true,
      data: {
        effectId: setting.effectId,
        startupEnabled: setting.startupEnabled,
        comment: setting.comment,
        updatedAt: setting.updatedAt.toISOString(),
      },
    }
  } catch (error) {
    return startupFailure(event, error, 'Failed to save the Screen FX setting.')
  }
})
