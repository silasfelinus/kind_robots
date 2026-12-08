// /server/api/kind-radio/tune.get.ts
//
// The Kind Radio dial for signed-in listeners: every finished entry on a
// generated station in the registry. Entries are radio studio rows
// (SlimeRadioEntry); audio is fetched per entry from
// /api/slime-radio/[id]/audio. Embed stations need no entries.
import { defineEventHandler, setHeader } from 'h3'
import { requireApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import { refreshSongJobs } from '@/server/utils/slimeRadio'
import { KIND_RADIO_STATION_IDS } from '@/utils/kindRadio/stations'
import type { TunerEntry } from '@/utils/slimeCity/radio/tuner'

export default defineEventHandler(async (event) => {
  try {
    await requireApiUser(event)
    const rows = await refreshSongJobs(
      await prisma.slimeRadioEntry.findMany({
        where: {
          isActive: true,
          station: { in: [...KIND_RADIO_STATION_IDS] },
        },
        orderBy: [{ station: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
      }),
    )
    const entries: TunerEntry[] = rows
      .filter((row) => row.audioStatus === 'DONE')
      .map((row) => ({
        id: row.id,
        kind: row.kind === 'song' ? 'song' : 'segment',
        station: row.station,
        title: row.title,
        artist: row.artist,
        sortOrder: row.sortOrder,
      }))
    setHeader(event, 'Cache-Control', 'private, no-store')
    return {
      success: true,
      statusCode: 200,
      message: 'Kind Radio is on the air.',
      data: { entries },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
