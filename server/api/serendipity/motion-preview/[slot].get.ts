import {
  createError,
  defineEventHandler,
  getRouterParam,
  setResponseHeader,
} from 'h3'
import { open, realpath } from 'node:fs/promises'
import sharp from 'sharp'
import prisma from '@/server/utils/prisma'
import { requireVoiceSettingUser } from '@/server/utils/characterVoiceSettings'
import { viewerShowsMature } from '@/server/utils/contentAccess'
import { resolveConfinedExistingPath } from '@/server/utils/artArchiveFileOps'
import { getImageStorageRoot } from '@/server/utils/imageStorageRoot'
import {
  companionMotionPilot,
  MOTION_PREVIEW_MAX_BYTES,
  validMotionMetadata,
} from '@/utils/serendipityMotionPilot'

async function readCandidate(row: {
  imageData: string | null
  imagePath: string | null
}) {
  if (row.imageData) {
    const encoded = row.imageData.replace(/^data:image\/webp;base64,/, '')
    if (
      encoded.length > Math.ceil(MOTION_PREVIEW_MAX_BYTES / 3) * 4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)
    )
      return null
    return Buffer.from(encoded, 'base64')
  }
  if (!row.imagePath?.startsWith('/images/')) return null
  const root = await realpath(getImageStorageRoot())
  const file = await resolveConfinedExistingPath(
    root,
    row.imagePath.slice('/images/'.length),
  )
  const handle = await open(file, 'r')
  try {
    const info = await handle.stat()
    if (!info.isFile() || info.size < 1 || info.size > MOTION_PREVIEW_MAX_BYTES)
      return null
    const bytes = Buffer.alloc(info.size + 1)
    let offset = 0
    while (offset < bytes.length) {
      const result = await handle.read(
        bytes,
        offset,
        bytes.length - offset,
        offset,
      )
      if (result.bytesRead === 0) break
      offset += result.bytesRead
    }
    return offset === info.size ? bytes.subarray(0, offset) : null
  } finally {
    await handle.close()
  }
}

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')
  const unavailable = () =>
    createError({ statusCode: 404, message: 'Motion candidate unavailable.' })
  const auth = await requireVoiceSettingUser(event)
  const pilot = companionMotionPilot(getRouterParam(event, 'slot'))
  if (
    !auth.isAdmin ||
    !pilot ||
    (pilot.mature && !viewerShowsMature(auth.user))
  )
    throw unavailable()

  try {
    const anchor = await prisma.artJob.findFirst({
      where: {
        id: 83775,
        artImageId: 290048,
        projectSlug: 'serendipity',
        status: 'DONE',
      },
      select: { userId: true },
    })
    if (!anchor) throw unavailable()
    const job = await prisma.artJob.findFirst({
      where: {
        id: pilot.jobId,
        artImageId: pilot.imageId,
        userId: anchor.userId,
        projectSlug: 'serendipity',
        status: 'DONE',
      },
      select: { artImageId: true },
    })
    if (!job) throw unavailable()
    const image = await prisma.artImage.findFirst({
      where: {
        id: pilot.imageId,
        userId: anchor.userId,
        isActive: true,
        isPublic: false,
        isMature: pilot.mature,
      },
      select: { imageData: true, imagePath: true, fileType: true },
    })
    if (!image || image.fileType?.toLowerCase() !== 'webp') throw unavailable()
    const bytes = await readCandidate(image)
    if (!bytes || !bytes.length || bytes.length > MOTION_PREVIEW_MAX_BYTES)
      throw unavailable()
    const metadata = await sharp(bytes, {
      animated: true,
      limitInputPixels: 512 * 768 * 64,
    }).metadata()
    if (!validMotionMetadata(metadata)) throw unavailable()
    setResponseHeader(event, 'Content-Type', 'image/webp')
    return bytes
  } catch {
    throw unavailable()
  }
})
