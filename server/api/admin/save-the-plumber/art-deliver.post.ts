import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { createError, defineEventHandler, readBody } from 'h3'
import sharp from 'sharp'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { readArtImageBytes } from '~/server/utils/artImageBytes'
import { mediaShareRootIsMounted } from '~/server/utils/artImageOffload'
import {
  PLUMBER_DELIVERY_ART,
  parsePlumberKeeperKeys,
  plumberKeeperShareRelative,
} from '~/utils/arcade/games/savePlumberArtDelivery'

// Writes curated Save the Plumber Gen-2 keepers from their stored ArtImage
// bytes onto the durable media share. Destinations and sources are pinned in
// savePlumberArtDelivery.ts; callers only pick keys. Dry-run by default.
// Nothing here renders, publishes a route, changes ArtImage privacy or
// overwrites an existing file (a differing file is reported as a conflict).

type DeliveryRequest = {
  keys?: unknown
  write?: unknown
  curated?: unknown
}

type DeliveryResult = {
  key: string
  url: string
  artJobId: number
  artImageId: number
  bytes?: number
  sha256?: string
  width?: number
  height?: number
  status:
    'would-write' | 'written' | 'already-delivered' | 'conflict' | 'unavailable'
  reason?: string
}

const digest = (bytes: Buffer): string =>
  createHash('sha256').update(bytes).digest('hex')

async function existingDigest(file: string): Promise<string | null> {
  try {
    return digest(await fs.readFile(file))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    const body = (await readBody<DeliveryRequest>(event)) ?? {}
    if (typeof body !== 'object' || Array.isArray(body)) {
      throw createError({ statusCode: 400, message: 'JSON object required.' })
    }
    let keys: ReturnType<typeof parsePlumberKeeperKeys>
    try {
      keys = parsePlumberKeeperKeys(body.keys)
    } catch (error) {
      throw createError({
        statusCode: 400,
        message: error instanceof Error ? error.message : 'Invalid keys.',
      })
    }
    if (typeof body.write !== 'undefined' && typeof body.write !== 'boolean') {
      throw createError({ statusCode: 400, message: 'write must be boolean.' })
    }
    const write = body.write === true
    if (write && body.curated !== true) {
      throw createError({
        statusCode: 403,
        message: 'Actual delivery requires curated: true.',
      })
    }

    const configured = process.env.IMAGES_PATH?.trim()
    if (!configured) {
      throw createError({
        statusCode: 503,
        message: 'Durable IMAGES_PATH is not configured.',
      })
    }
    const root = path.resolve(configured)
    if (!(await mediaShareRootIsMounted(root))) {
      throw createError({
        statusCode: 503,
        message: 'Durable image share is not mounted.',
      })
    }

    const keepers = keys.map((key) => ({ key, ...PLUMBER_DELIVERY_ART[key] }))
    const [jobs, images] = await Promise.all([
      prisma.artJob.findMany({
        where: { id: { in: keepers.map((k) => k.job) }, status: 'DONE' },
        select: { id: true, artImageId: true },
      }),
      prisma.artImage.findMany({
        where: {
          id: { in: keepers.map((k) => k.image) },
          isActive: true,
          isMature: false,
        },
        select: { id: true },
      }),
    ])
    const jobImage = new Map(jobs.map((job) => [job.id, job.artImageId]))
    const activeImages = new Set(images.map((image) => image.id))

    const results: DeliveryResult[] = []
    for (const keeper of keepers) {
      const result: DeliveryResult = {
        key: keeper.key,
        url: keeper.path,
        artJobId: keeper.job,
        artImageId: keeper.image,
        status: 'unavailable',
      }
      results.push(result)
      if (
        jobImage.get(keeper.job) !== keeper.image ||
        !activeImages.has(keeper.image)
      ) {
        result.reason =
          'Pinned DONE ArtJob/ArtImage pair is missing, inactive or mature.'
        continue
      }
      try {
        const source = await readArtImageBytes(keeper.image)
        if (!source) {
          result.reason = 'Original ArtImage bytes are unavailable.'
          continue
        }
        const original = Buffer.from(source.base64, 'base64')
        const metadata = await sharp(original).metadata()
        if (
          !metadata.width ||
          !metadata.height ||
          metadata.width < 400 ||
          metadata.height < 250 ||
          (metadata.pages ?? 1) > 1
        ) {
          result.reason = 'Image dimensions or page count failed validation.'
          continue
        }
        const webp = await sharp(original)
          .webp({ quality: 82, effort: 5 })
          .toBuffer()
        result.width = metadata.width
        result.height = metadata.height
        result.bytes = webp.length
        result.sha256 = digest(webp)

        const destination = path.join(root, plumberKeeperShareRelative(keeper))
        if (!destination.startsWith(root + path.sep)) {
          result.reason = 'Destination escaped the media share.'
          continue
        }
        const previous = await existingDigest(destination)
        if (previous) {
          result.status =
            previous === result.sha256 ? 'already-delivered' : 'conflict'
          if (result.status === 'conflict') {
            result.reason = 'Different on-disk bytes; manual curation required.'
          }
          continue
        }
        if (!write) {
          result.status = 'would-write'
          continue
        }

        await fs.mkdir(path.dirname(destination), { recursive: true })
        const temporary = path.join(
          path.dirname(destination),
          `.${path.basename(destination)}.${randomUUID()}.tmp`,
        )
        try {
          await fs.writeFile(temporary, webp, { flag: 'wx' })
          // link() is atomic and never replaces a concurrently installed file.
          await fs.link(temporary, destination)
          result.status = 'written'
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
          const winner = await existingDigest(destination)
          result.status =
            winner === result.sha256 ? 'already-delivered' : 'conflict'
          if (result.status === 'conflict') {
            result.reason = 'Another export won the destination race.'
          }
        } finally {
          await fs.unlink(temporary).catch(() => undefined)
        }
      } catch (error) {
        result.reason =
          error instanceof Error ? error.message : 'Image could not be read.'
      }
    }
    return {
      success: true,
      statusCode: 200,
      dryRun: !write,
      message: write
        ? 'Media-share writes attempted; verify final HTTP URLs independently.'
        : 'Dry-run only. No files or ArtImage rows were changed.',
      data: { results },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      statusCode: event.node.res.statusCode,
      message: handled.message || 'Save the Plumber art delivery failed.',
      data: null,
    }
  }
})
