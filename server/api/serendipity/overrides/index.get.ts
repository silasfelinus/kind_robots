import { defineEventHandler, setResponseHeader } from 'h3'
import prisma from '../../../utils/prisma'
import {
  overrideFailure,
  presetView,
  readOverrideState,
  requireOverrideAdmin,
} from '../../../utils/globalOverrides'
import { overrideDelivery } from '../../../utils/globalOverrideDelivery'
import {
  OVERRIDE_AUDIENCES,
  OVERRIDE_MAX_MINUTES,
  OVERRIDE_MESSAGE_MAX,
  OVERRIDE_MIN_MINUTES,
  OVERRIDE_SETTINGS,
  activeOverride,
} from '@/utils/globalOverride'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireOverrideAdmin(event)
    const now = Date.now()
    const [state, presets, audit] = await Promise.all([
      readOverrideState(),
      prisma.globalOverridePreset.findMany({
        where: { retiredAt: null },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
      }),
      prisma.globalOverrideAudit.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 20,
        select: {
          id: true,
          operation: true,
          actorId: true,
          presetId: true,
          previousRevision: true,
          revision: true,
          expired: true,
          createdAt: true,
        },
      }),
    ])
    return {
      success: true,
      data: {
        canManage: auth.isOwner,
        serverTime: now,
        revision: state.revision,
        active: activeOverride(state, now),
        lapsed:
          state.active && !activeOverride(state, now) ? state.active : null,
        presets: presets.map(presetView).filter((row) => row !== null),
        delivery: overrideDelivery.report(state.revision),
        audit: audit.map((row) => ({
          ...row,
          createdAt: row.createdAt.toISOString(),
        })),
        registry: {
          settings: OVERRIDE_SETTINGS,
          audiences: OVERRIDE_AUDIENCES,
          minMinutes: OVERRIDE_MIN_MINUTES,
          maxMinutes: OVERRIDE_MAX_MINUTES,
          messageMax: OVERRIDE_MESSAGE_MAX,
        },
      },
    }
  } catch (error) {
    return overrideFailure(event, error, 'God Button status unavailable.')
  }
})
