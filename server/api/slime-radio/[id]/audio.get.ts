import { createError, defineEventHandler, setHeader } from 'h3'
import { readArtImageBytes } from '@/server/utils/artImageBytes'
import { getOptionalApiUser } from '@/server/utils/authGuard'
import { readContentFile } from '@/server/utils/contentFileStore'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import { readRadioEntryId } from '@/server/utils/slimeRadio'

const AUDIO_TYPES: Record<string, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
}

export default defineEventHandler(async (event) => {
  try {
    // Admins hear anything in the studio; everyone else, signed in or not
    // (Silas, 2026-12-08 PT), hears only what is on the air: active and
    // finished, the same set the tune endpoints list.
    const auth = await getOptionalApiUser(event)
    const id = readRadioEntryId(event)
    const row = await prisma.slimeRadioEntry.findUnique({
      where: { id },
      select: {
        kind: true,
        audioArtImageId: true,
        isActive: true,
        audioStatus: true,
      },
    })
    const onAir = row?.isActive === true && row.audioStatus === 'DONE'
    if (!row || (!auth?.isAdmin && !onAir)) {
      throw createError({ statusCode: 404, message: 'Radio entry not found.' })
    }

    setHeader(event, 'Cache-Control', 'private, no-store')
    setHeader(event, 'X-Content-Type-Options', 'nosniff')

    if (row.kind === 'segment') {
      const audio = await prisma.slimeRadioAudio.findUnique({
        where: { entryId: id },
      })
      if (!audio) {
        throw createError({
          statusCode: 404,
          message: 'This segment has not been voiced yet.',
        })
      }
      // Voiced after 2026-12-13 the WAV lives on the media share; older rows
      // keep it in the database until the backfill moves them.
      const bytes = audio.audioData
        ? Buffer.from(audio.audioData)
        : await readContentFile(audio.filePath)
      if (!bytes) {
        throw createError({
          statusCode: 404,
          message: 'Segment audio is unavailable.',
        })
      }
      setHeader(event, 'Content-Type', audio.contentType)
      return bytes
    }

    if (!row.audioArtImageId) {
      throw createError({
        statusCode: 404,
        message: 'This song has not been rendered yet.',
      })
    }
    // Read the bytes wherever they live (database or offloaded file) instead of
    // redirecting to the private /images path, which a signed-out listener
    // cannot open.
    const song = await readArtImageBytes(row.audioArtImageId)
    if (!song) {
      throw createError({
        statusCode: 404,
        message: 'Song bytes are unavailable.',
      })
    }
    setHeader(
      event,
      'Content-Type',
      AUDIO_TYPES[song.fileType.toLowerCase()] || 'audio/mpeg',
    )
    return Buffer.from(song.base64, 'base64')
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
