import {
  createError,
  defineEventHandler,
  getRouterParam,
  readBody,
  setHeader,
} from 'h3'
import prisma from '~/server/utils/prisma'
import { requireMachineUser } from '~/server/utils/authGuard'
import { effectiveShowMature } from '~/server/utils/contentAccess'
import { userIsAdmin } from '~/server/utils/authUser'
import { readArtImageBytes } from '~/server/utils/artImageBytes'
import { parseArtJobPayload } from '~/server/utils/artJobPayload'
import { errorHandler } from '~/server/utils/error'
import {
  isMesh3dRequest,
  MESH_REFERENCE_MAX_BYTES,
  meshReferenceLeaseMatches,
  meshReferenceMime,
  meshReferenceVisible,
} from '~/utils/mesh3dArtJob'

const missing = () =>
  createError({ statusCode: 404, message: 'Mesh reference unavailable.' })

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  setHeader(event, 'X-Content-Type-Options', 'nosniff')
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey)
      throw createError({ statusCode: 403, message: 'Relay access required.' })

    const id = Number(getRouterParam(event, 'id'))
    if (!Number.isSafeInteger(id) || id <= 0) throw missing()
    const body = await readBody<{ agentId?: unknown; attempt?: unknown }>(event)
    const job = await prisma.artJob.findUnique({ where: { id } })
    if (
      !job ||
      !meshReferenceLeaseMatches(
        job,
        body?.agentId,
        body?.attempt,
        Date.now(),
      )
    )
      throw missing()

    const payload = parseArtJobPayload(job.payload)
    if (!isMesh3dRequest(payload)) throw missing()
    const referenceId = payload.mesh3d.referenceArtImageId

    const authorize = async () => {
      const requester = await prisma.user.findUnique({
        where: { id: job.userId },
        include: { UserRoles: { select: { role: true } } },
      })
      const image = await prisma.artImage.findUnique({
        where: { id: referenceId },
        select: {
          id: true,
          userId: true,
          isPublic: true,
          isMature: true,
          isActive: true,
          updatedAt: true,
        },
      })
      if (
        !requester ||
        !userIsAdmin(requester) ||
        !image ||
        !meshReferenceVisible(image, {
          id: requester.id,
          isActive: requester.isActive,
          showMature: effectiveShowMature(requester),
        })
      )
        throw missing()
      return image
    }

    const before = await authorize()
    const source = await readArtImageBytes(referenceId)
    if (!source) throw missing()
    if (source.base64.length > Math.ceil(MESH_REFERENCE_MAX_BYTES / 3) * 4)
      throw createError({ statusCode: 413, message: 'Mesh reference too large.' })
    const bytes = Buffer.from(source.base64, 'base64')
    const mime = meshReferenceMime(bytes)
    if (!mime)
      throw createError({
        statusCode: 415,
        message: 'Unsupported mesh reference image.',
      })

    const current = await prisma.artJob.findUnique({ where: { id } })
    const after = await authorize()
    if (
      !current ||
      current.userId !== job.userId ||
      current.payload !== job.payload ||
      !meshReferenceLeaseMatches(
        current,
        body?.agentId,
        body?.attempt,
        Date.now(),
      ) ||
      after.updatedAt?.getTime() !== before.updatedAt?.getTime()
    )
      throw missing()

    setHeader(event, 'Content-Type', mime)
    setHeader(event, 'Content-Length', bytes.length)
    return bytes
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
