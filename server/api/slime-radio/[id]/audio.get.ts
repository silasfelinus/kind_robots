import { createError, defineEventHandler, sendRedirect, setHeader } from 'h3'
import { requireApiUser } from '@/server/utils/authGuard'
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
    // Admins hear anything in the studio; signed-in players hear only what is
    // on the air (active and finished), the same set the tune endpoint lists.
    const auth = await requireApiUser(event)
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
    if (!row || (!auth.isAdmin && !onAir)) {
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
      setHeader(event, 'Content-Type', audio.contentType)
      return Buffer.from(audio.audioData)
    }

    if (!row.audioArtImageId) {
      throw createError({
        statusCode: 404,
        message: 'This song has not been rendered yet.',
      })
    }
    const image = await prisma.artImage.findUnique({
      where: { id: row.audioArtImageId },
      select: { imageData: true, imagePath: true, fileType: true },
    })
    if (!image) {
      throw createError({ statusCode: 404, message: 'Song file not found.' })
    }
    if (!image.imageData) {
      if (image.imagePath) return sendRedirect(event, image.imagePath, 302)
      throw createError({
        statusCode: 404,
        message: 'Song bytes are unavailable.',
      })
    }
    setHeader(
      event,
      'Content-Type',
      AUDIO_TYPES[String(image.fileType || '').toLowerCase()] || 'audio/mpeg',
    )
    return Buffer.from(image.imageData, 'base64')
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
