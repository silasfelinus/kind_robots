import { createError, defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { meshDigest, readBounded } from '~/server/utils/meshDeliveryReceipt'
import {
  importedMeshFingerprint,
  importedMeshStorage,
  listImportedMeshIds,
  readImportedMesh,
} from '~/server/utils/meshImportReceipt'

const PAGE = 16

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  const auth = await requireHumanApiUser(event)
  if (!auth.isAdmin || auth.kind !== 'jwt')
    throw createError({
      statusCode: 403,
      statusMessage: 'Admin access required.',
    })
  const cursor = getQuery(event).cursor
  if (cursor !== undefined && !meshDigest(cursor))
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid import cursor.',
    })
  const storage = importedMeshStorage()
  if (!storage)
    throw createError({
      statusCode: 503,
      statusMessage: 'Unreal delivery is not connected to Studio.',
    })

  const ids = await Promise.all([
    listImportedMeshIds(storage),
    readBounded(storage.ledger, 4 * 1024 * 1024).then((bytes) => {
      const ledger = JSON.parse(bytes.toString('utf8'))
      if (ledger?.schemaVersion !== 1 || !Array.isArray(ledger.packs))
        throw new Error('Invalid ledger')
    }),
  ])
    .then(([ids]) => ids)
    .catch(() => {
      throw createError({
        statusCode: 503,
        statusMessage: 'Unreal delivery could not be read.',
      })
    })
  const remaining = ids.filter((id) => !cursor || id > cursor)
  const page = remaining.slice(0, PAGE)
  const occupied = page.length
    ? await prisma.artJob.findMany({
        where: {
          projectSlug: 'holodeck',
          attemptFingerprint: { in: page.map(importedMeshFingerprint) },
        },
        select: { attemptFingerprint: true },
      })
    : []
  const reserved = new Set(occupied.map((row) => row.attemptFingerprint))
  const items = []
  for (const id of page) {
    if (reserved.has(importedMeshFingerprint(id))) continue
    const checked = await readImportedMesh(storage, id).catch(() => null)
    if (!checked) continue
    const { review } = checked
    items.push({
      id,
      title:
        review.objectPath.split('/').at(-1)?.split('.')[0]?.slice(0, 80) ||
        'Unreal model',
      triangles: review.triangles,
    })
  }
  return {
    success: true,
    data: {
      items,
      nextCursor: remaining.length > PAGE ? page.at(-1) : null,
    },
  }
})
