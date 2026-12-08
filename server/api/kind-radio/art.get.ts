// /server/api/kind-radio/art.get.ts
//
// Kind Radio's painted station cards and world banners, for every listener.
// Each art key names an ArtJob (utils/kindRadio/art.ts); this returns the
// ArtImage of every finished job whose image is public, active and not
// mature. Unfinished renders are simply absent, and the dial keeps its
// gradient tile for them.
import { defineEventHandler, setHeader } from 'h3'
import { errorHandler } from '@/server/utils/error'
import prisma from '@/server/utils/prisma'
import { KIND_RADIO_ART_JOBS } from '@/utils/kindRadio/art'

export default defineEventHandler(async (event) => {
  try {
    const jobIds = [...new Set(Object.values(KIND_RADIO_ART_JOBS))]
    const jobs = await prisma.artJob.findMany({
      where: { id: { in: jobIds }, status: 'DONE', artImageId: { not: null } },
      select: { id: true, artImageId: true },
    })
    const imageIds = jobs
      .map((job) => job.artImageId)
      .filter((id): id is number => typeof id === 'number')
    const shown = new Set(
      (
        await prisma.artImage.findMany({
          where: {
            id: { in: imageIds },
            isActive: true,
            isPublic: true,
            isMature: false,
          },
          select: { id: true },
        })
      ).map((image) => image.id),
    )
    const imageByJob = new Map(
      jobs
        .filter((job) => job.artImageId && shown.has(job.artImageId))
        .map((job) => [job.id, job.artImageId as number]),
    )
    const art: Record<string, number> = {}
    for (const [key, jobId] of Object.entries(KIND_RADIO_ART_JOBS)) {
      const imageId = imageByJob.get(jobId)
      if (imageId) art[key] = imageId
    }
    setHeader(event, 'Cache-Control', 'public, max-age=300')
    return {
      success: true,
      statusCode: 200,
      message: `${Object.keys(art).length} Kind Radio paintings are ready.`,
      data: { art },
    }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
