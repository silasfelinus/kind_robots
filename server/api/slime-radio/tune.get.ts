// /server/api/slime-radio/tune.get.ts
//
// The in-game radio dial for signed-in players: the stations and every active
// entry whose audio is finished. Drafts, removed entries and unrendered rows
// stay in the admin studio. Audio is fetched per entry from [id]/audio.
import { defineEventHandler, setHeader } from 'h3'
import { requireApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import { refreshSongJobs } from '@/server/utils/slimeRadio'
import { RADIO_STATIONS } from '@/utils/slimeCity/radio/stations'
import type { TunerEntry, TunerStation } from '@/utils/slimeCity/radio/tuner'

export default defineEventHandler(async (event) => {
  try {
    await requireApiUser(event)
    const rows = await refreshSongJobs(
      await prisma.slimeRadioEntry.findMany({
        where: { isActive: true },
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
    const stations: TunerStation[] = RADIO_STATIONS.map((station) => ({
      id: station.id,
      dial: station.dial,
      name: station.name,
      tagline: station.tagline,
    }))
    setHeader(event, 'Cache-Control', 'private, no-store')
    return {
      success: true,
      statusCode: 200,
      message: 'Slime City Radio is on the air.',
      data: { stations, entries },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
