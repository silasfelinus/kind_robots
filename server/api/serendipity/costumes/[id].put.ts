import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { findMeshShowcaseItem } from '~/server/utils/meshShowcase'
import {
  parseArtJobPayload,
  serializeArtJobPayload,
} from '~/server/utils/artJobPayload'
import {
  costumeCandidate,
  requireCostumeAdmin,
} from '~/server/utils/costumeCatalog'
import {
  isCostumeSlot,
  type CostumeSelection,
} from '~/utils/holodeck/costumeCatalog'

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireCostumeAdmin(event)
    const body = await readBody<{
      slot?: unknown
      runtimeSha256?: unknown
      previous?: unknown
    }>(event)
    if (
      !body ||
      Object.keys(body).some(
        (key) => !['slot', 'runtimeSha256', 'previous'].includes(key),
      ) ||
      (body.slot !== null && !isCostumeSlot(body.slot)) ||
      typeof body.runtimeSha256 !== 'string' ||
      !/^[a-f0-9]{64}$/.test(body.runtimeSha256) ||
      (body.previous !== null && typeof body.previous !== 'string')
    )
      throw createError({
        statusCode: 400,
        message: 'Select a costume slot and current runtime revision.',
      })

    const { job } = await findMeshShowcaseItem(
      Number(getRouterParam(event, 'id')),
    )
    const candidate = costumeCandidate(job)
    if (
      !candidate ||
      candidate.runtimeSha256 !== body.runtimeSha256 ||
      (candidate.selection?.selectedAt ?? null) !== body.previous
    )
      throw createError({
        statusCode: 409,
        message: 'Catalog selection changed. Reload first.',
      })

    const payload = parseArtJobPayload(job.payload)
    const selection: CostumeSelection | null =
      body.slot === null
        ? null
        : {
            slot: body.slot,
            runtimeSha256: candidate.runtimeSha256,
            selectedBy: auth.user.id,
            selectedAt: new Date().toISOString(),
          }
    if (selection) payload.costumeSelection = selection
    else delete payload.costumeSelection
    const updated = await prisma.artJob.updateMany({
      where: { id: job.id, status: 'DONE', payload: job.payload },
      data: { payload: serializeArtJobPayload(payload) },
    })
    if (updated.count !== 1)
      throw createError({
        statusCode: 409,
        message: 'Catalog selection changed. Reload first.',
      })
    return { success: true, data: { ...candidate, selection }, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
