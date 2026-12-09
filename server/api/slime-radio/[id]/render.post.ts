import { createError, defineEventHandler, readBody } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import {
  assertRadioStudioStation,
  entryKind,
  readRadioEntryId,
  toRadioDto,
  voiceSegment,
} from '@/server/utils/slimeRadio'
import {
  buildRadioSongRequest,
  parseStoredDoc,
  type RadioSegmentDoc,
  type RadioSongDoc,
} from '@/utils/slimeCity/radio/doc'

import { radioStudioProjectSlug } from '@/utils/kindRadio/studio'

type EnqueueResponse = {
  success?: boolean
  message?: string
  data?: { jobId?: number }
}

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const id = readRadioEntryId(event)
    const row = await prisma.slimeRadioEntry.findUnique({ where: { id } })
    if (!row || !row.isActive) {
      throw createError({ statusCode: 404, message: 'Radio entry not found.' })
    }
    const body = ((await readBody(event)) ?? {}) as {
      seed?: unknown
      force?: unknown
    }
    assertRadioStudioStation(row.station)
    const kind = entryKind(row)

    if (kind === 'song') {
      if (
        row.audioJobId &&
        ['PENDING', 'RUNNING'].includes(row.audioStatus) &&
        body.force !== true
      ) {
        return {
          success: true,
          statusCode: 200,
          message: 'This song is already rendering.',
          data: { entry: toRadioDto(row), reused: true },
        }
      }
      const doc = parseStoredDoc('song', row.doc) as RadioSongDoc
      if (!doc.lyrics.length && doc.instrumental !== true) {
        throw createError({
          statusCode: 400,
          message: 'Write lyrics first or select Instrumental.',
        })
      }
      const seed =
        typeof body.seed === 'number' &&
        Number.isInteger(body.seed) &&
        body.seed >= 0
          ? body.seed
          : row.audioJobId
            ? Math.floor(Math.random() * 2_147_483_647)
            : null
      const request = {
        ...buildRadioSongRequest(row.slug, row, doc, seed),
        projectSlug: radioStudioProjectSlug(row.station),
      }
      const response = await event.$fetch<EnqueueResponse, string>(
        '/api/art/enqueue',
        { method: 'POST', body: request },
      )
      const jobId = Number(response?.data?.jobId)
      if (!response?.success || !Number.isInteger(jobId) || jobId <= 0) {
        throw createError({
          statusCode: 502,
          message: response?.message || 'Song enqueue did not return a job id.',
        })
      }
      const updated = await prisma.slimeRadioEntry.update({
        where: { id },
        data: {
          audioStatus: 'PENDING',
          audioJobId: jobId,
          audioError: null,
          audioUpdatedAt: new Date(),
        },
      })
      return {
        success: true,
        statusCode: 200,
        message: 'Song queued on ACE-Step.',
        data: { entry: toRadioDto(updated), reused: false },
      }
    }

    const doc = parseStoredDoc('segment', row.doc) as RadioSegmentDoc
    await prisma.slimeRadioEntry.update({
      where: { id },
      data: {
        audioStatus: 'RUNNING',
        audioError: null,
        audioUpdatedAt: new Date(),
      },
    })
    try {
      const durationSec = await voiceSegment(id, doc)
      const updated = await prisma.slimeRadioEntry.update({
        where: { id },
        data: { audioStatus: 'DONE', audioUpdatedAt: new Date() },
      })
      return {
        success: true,
        statusCode: 200,
        message: `Voiced ${Math.round(durationSec)} seconds.`,
        data: { entry: toRadioDto(updated), durationSec },
      }
    } catch (error) {
      await prisma.slimeRadioEntry.update({
        where: { id },
        data: {
          audioStatus: 'FAILED',
          audioError: String((error as Error)?.message || error).slice(0, 2000),
          audioUpdatedAt: new Date(),
        },
      })
      throw error
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
