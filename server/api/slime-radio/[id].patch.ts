import { createError, defineEventHandler, readBody } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import {
  assertRadioStudioStation,
  entryKind,
  readRadioEntryId,
  toRadioDto,
} from '@/server/utils/slimeRadio'
import {
  isRadioSegmentType,
  normalizeDoc,
  normalizeEntryFields,
} from '@/utils/slimeCity/radio/doc'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const id = readRadioEntryId(event)
    const current = await prisma.slimeRadioEntry.findUnique({ where: { id } })
    if (!current) {
      throw createError({ statusCode: 404, message: 'Radio entry not found.' })
    }
    const body = ((await readBody(event)) ?? {}) as Record<string, unknown>
    const fields = normalizeEntryFields(
      { ...body, kind: current.kind },
      {
        kind: entryKind(current),
        segmentType: isRadioSegmentType(current.segmentType)
          ? current.segmentType
          : null,
        station: current.station,
        title: current.title,
        artist: current.artist,
        pitch: current.pitch,
        genre: current.genre,
        styleTags: current.styleTags,
      },
    )
    assertRadioStudioStation(fields.station)
    const row = await prisma.slimeRadioEntry.update({
      where: { id },
      data: {
        ...fields,
        ...(body.doc === undefined
          ? {}
          : { doc: JSON.stringify(normalizeDoc(fields.kind, body.doc)) }),
        ...(typeof body.sortOrder === 'number' &&
        Number.isInteger(body.sortOrder)
          ? { sortOrder: body.sortOrder }
          : {}),
        ...(body.isActive === false ? { isActive: false } : {}),
      },
    })
    return {
      success: true,
      statusCode: 200,
      message: row.isActive ? 'Radio entry saved.' : 'Radio entry removed.',
      data: { entry: toRadioDto(row) },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
