// /server/utils/artImageBytes.ts
import { promises as fs } from 'node:fs'
import path from 'node:path'
import prisma from '@/server/utils/prisma'
import { getImageStorageRoot } from '@/server/utils/imageStorageRoot'

export type ArtImageBytes = { base64: string; fileType: string }

type BoundedArtRead =
  | { approvedStill: true; maxBytes: number }
  | { ownerId: number; includeMature: boolean; maxBytes: number }

const EXTENSION_TYPES: Record<string, string> = {
  '.png': 'png',
  '.jpg': 'jpeg',
  '.jpeg': 'jpeg',
  '.webp': 'webp',
  '.gif': 'gif',
}

/*
 * An ArtImage's bytes, wherever they live.
 *
 * A finished render starts in ArtImage.imageData, and artImageOffload.ts later
 * moves it to IMAGES_PATH, leaving imagePath `/images/...` and imageData null.
 * Code that read imageData alone stopped seeing the image at that moment: the
 * music-video clip route (t-009) sent an empty first frame for every offloaded
 * scene still, so "animate this scene" lost the scene. This reads the database
 * copy first and falls back to the offloaded file, refusing any path that would
 * escape the storage root.
 */
export async function readArtImageBytes(
  artImageId: number | null | undefined,
  bounded?: BoundedArtRead,
): Promise<ArtImageBytes | null> {
  if (!artImageId) return null
  const image = await prisma.artImage.findUnique({
    where: {
      id: artImageId,
      ...(bounded
        ? {
            isActive: true,
            ...('ownerId' in bounded ? { userId: bounded.ownerId } : {}),
            ...('includeMature' in bounded && bounded.includeMature
              ? {}
              : { isMature: false }),
          }
        : {}),
    },
    select: { imageData: true, imagePath: true, fileType: true },
  })
  if (!image) return null

  const storedType = String(image.fileType || 'png').toLowerCase()
  if (image.imageData) {
    const raw = image.imageData
    const comma = raw.indexOf(',')
    const base64 =
      raw.startsWith('data:') && comma >= 0 ? raw.slice(comma + 1) : raw
    if (bounded && base64.length > Math.ceil(bounded.maxBytes / 3) * 4)
      return null
    return { base64, fileType: storedType === 'jpg' ? 'jpeg' : storedType }
  }

  let served = String(image.imagePath || '').split('?')[0] ?? ''
  if (bounded && 'ownerId' in bounded) {
    for (const origin of [
      'https://kindrobots.org',
      'https://media.acrocatranch.com',
    ]) {
      if (served.startsWith(origin + '/images/')) {
        served = served.slice(origin.length)
        break
      }
    }
  }
  if (!served.startsWith('/images/')) return null
  const root = getImageStorageRoot()
  const absolute = path.resolve(root, served.slice('/images/'.length))
  if (absolute !== root && !absolute.startsWith(root + path.sep)) return null
  try {
    const bytes = bounded
      ? await readBoundedPublishedImage(root, absolute, bounded.maxBytes)
      : await fs.readFile(absolute)
    if (!bytes) return null
    const fileType =
      EXTENSION_TYPES[path.extname(absolute).toLowerCase()] ?? storedType
    return { base64: bytes.toString('base64'), fileType }
  } catch {
    return null
  }
}

async function readBoundedPublishedImage(
  root: string,
  candidate: string,
  maxBytes: number,
): Promise<Buffer | null> {
  const canonicalRoot = await fs.realpath(root)
  const canonicalFile = await fs.realpath(candidate)
  if (
    !canonicalFile.startsWith(canonicalRoot + path.sep) ||
    !['.png', '.jpg', '.jpeg', '.webp'].includes(
      path.extname(canonicalFile).toLowerCase(),
    )
  )
    return null
  const input = await fs.open(canonicalFile, 'r')
  try {
    const stat = await input.stat()
    if (!stat.isFile() || stat.size <= 0 || stat.size > maxBytes) return null
    const bytes = await input.readFile()
    return bytes.length <= maxBytes ? bytes : null
  } finally {
    await input.close()
  }
}

/** The bytes as a data URL, or '' when there are none (the ComfyUI input shape). */
export async function readArtImageDataUrl(
  artImageId: number | null | undefined,
): Promise<string> {
  const bytes = await readArtImageBytes(artImageId)
  return bytes ? `data:image/${bytes.fileType};base64,${bytes.base64}` : ''
}
