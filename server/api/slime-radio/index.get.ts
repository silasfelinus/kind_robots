import { defineEventHandler } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import {
  ensureRadioSeeds,
  refreshSongJobs,
  toRadioDto,
} from '@/server/utils/slimeRadio'
import { RADIO_STUDIO_STATIONS } from '@/utils/kindRadio/studio'
import { RADIO_VOICES } from '@/utils/slimeCity/radio/voices'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const seeded = await ensureRadioSeeds()
    const rows = await refreshSongJobs(
      await prisma.slimeRadioEntry.findMany({
        where: { isActive: true },
        orderBy: [{ station: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
      }),
    )
    const durations = await prisma.slimeRadioAudio.findMany({
      select: { entryId: true, durationSec: true },
    })
    return {
      success: true,
      statusCode: 200,
      message: seeded ? `Added ${seeded} canon entries.` : 'Radio entries.',
      data: {
        entries: rows.map(toRadioDto),
        segmentDurations: Object.fromEntries(
          durations.map((row) => [row.entryId, row.durationSec]),
        ),
        stations: RADIO_STUDIO_STATIONS,
        voices: RADIO_VOICES,
      },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
