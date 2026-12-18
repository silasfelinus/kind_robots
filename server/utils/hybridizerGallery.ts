import type { H3Event } from 'h3'
import prisma from '~/server/utils/prisma'
import { clientIngredientKey } from '~/server/utils/hybridizerFusion'
import { hybridizerArtUrl } from '~/server/utils/hybridizerArt'
import { artImageIdsWithStoredBytes } from '~/server/utils/hybridizerVersions'
import {
  buildArtImageWhere,
  getArtImageAccessContext,
} from '~/server/utils/artImageAccess'
import type { HybridizerFusion } from '~/prisma/generated/prisma/client'

// Gallery cards show each finished hybrid's picture without a status call per
// card, under the same visibility rules as fusions/[id]/status.
export async function hybridizerFusionCards(
  event: H3Event,
  records: HybridizerFusion[],
  viewerId: number | null | undefined,
) {
  const imageIds = records
    .filter((record) => record.artImageId)
    .map((record) => record.artImageId as number)
  const images = imageIds.length
    ? await prisma.artImage.findMany({
        where: {
          AND: [
            { id: { in: imageIds } },
            buildArtImageWhere(await getArtImageAccessContext(event)),
          ],
        },
        select: {
          id: true,
          imagePath: true,
          isPublic: true,
          isMature: true,
          isActive: true,
          userId: true,
        },
      })
    : []
  const imageById = new Map(images.map((image) => [image.id, image]))
  const storedBytes = await artImageIdsWithStoredBytes(
    images.filter((image) => !image.imagePath).map((image) => image.id),
  )
  function deliverablePath(record: HybridizerFusion) {
    const image = record.artImageId
      ? imageById.get(record.artImageId)
      : undefined
    if (!image || image.isActive === false || image.isMature === true)
      return null
    const visible = record.isPublic
      ? image.isPublic === true
      : image.userId === record.creatorUserId || image.userId === viewerId
    return visible ? hybridizerArtUrl(image, storedBytes.has(image.id)) : null
  }
  return records.map((record) => ({
    key: 'fusion:' + record.id,
    title: record.title,
    taxonomy: 'HYBRID',
    sources: [
      clientIngredientKey(record.leftKey),
      clientIngredientKey(record.rightKey),
    ],
    depth: record.depth,
    createdAt: record.createdAt,
    status: record.status,
    isPublic: record.isPublic,
    artJobId: record.artJobId,
    artImageId: record.artImageId,
    imagePath: deliverablePath(record),
  }))
}
