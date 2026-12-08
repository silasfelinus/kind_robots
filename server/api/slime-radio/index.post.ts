import { defineEventHandler, readBody } from 'h3'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import { assertRadioStudioStation, toRadioDto } from '@/server/utils/slimeRadio'
import {
  normalizeDoc,
  normalizeEntryFields,
  slugify,
} from '@/utils/slimeCity/radio/doc'

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const body = ((await readBody(event)) ?? {}) as Record<string, unknown>
    const fields = normalizeEntryFields(body)
    assertRadioStudioStation(fields.station)
    const base = slugify(`${fields.station}-${fields.title}`)
    let slug = base
    for (
      let n = 2;
      await prisma.slimeRadioEntry.findUnique({ where: { slug } });
      n++
    ) {
      slug = `${base}-${n}`
    }
    const last = await prisma.slimeRadioEntry.findFirst({
      where: { station: fields.station },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    })
    const row = await prisma.slimeRadioEntry.create({
      data: {
        ...fields,
        slug,
        doc: JSON.stringify(normalizeDoc(fields.kind, body.doc)),
        sortOrder: (last?.sortOrder ?? 0) + 10,
      },
    })
    return {
      success: true,
      statusCode: 200,
      message: 'Radio entry created.',
      data: { entry: toRadioDto(row) },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
