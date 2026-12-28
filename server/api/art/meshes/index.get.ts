import { defineEventHandler, getQuery, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import {
  isPublicMesh,
  MESH_NOT_DELETED,
  MESH_SHOWCASE_SELECT,
  meshLedgerKey,
  meshShowcaseItem,
} from '~/server/utils/meshShowcase'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import {
  importedMeshEntry,
  importedMeshStorage,
  MESH_IMPORT_PREFIX,
  readImportedMesh,
  sameImportedReview,
} from '~/server/utils/meshImportReceipt'
import { MESH3D_FINGERPRINT_PREFIX } from '~/utils/mesh3dArtJob'

export default defineEventHandler(async (event) => {
  try {
    const admin = getQuery(event).scope === 'admin'
    if (admin) {
      setHeader(event, 'Cache-Control', 'private, no-store')
      await requireAdminApiUser(event)
    }
    const jobs = await prisma.artJob.findMany({
      where: {
        projectSlug: 'holodeck',
        status: 'DONE',
        artImageId: null,
        ...MESH_NOT_DELETED,
        OR: [
          { attemptFingerprint: { startsWith: MESH3D_FINGERPRINT_PREFIX } },
          ...(admin
            ? [
                {
                  engine: 'CUSTOM' as const,
                  attemptFingerprint: { startsWith: MESH_IMPORT_PREFIX },
                },
              ]
            : []),
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: 48,
      select: MESH_SHOWCASE_SELECT,
    })
    const data: Array<{
      id: number
      key?: string | null
      title: string
      bytes: number
      sha256: string
      approvedAt: string
      private?: boolean
      runtime: { bytes: number; sha256: string; triangles: number } | null
    }> = jobs.flatMap((job) => {
      const item = meshShowcaseItem(job)
      if (!item || !item.catalog || !isPublicMesh(item)) return []
      return [
        {
          id: item.jobId,
          key: meshLedgerKey(item.requestKey),
          title: item.catalog.title,
          bytes: item.bytes,
          sha256: item.sha256,
          approvedAt: item.catalog.approvedAt,
          runtime: item.runtime
            ? {
                bytes: item.runtime.bytes,
                sha256: item.runtime.sha256,
                triangles: item.runtime.triangles,
              }
            : null,
        },
      ]
    })
    if (admin) {
      const storage = importedMeshStorage()
      if (storage) {
        for (const job of jobs) {
          if (!job.attemptFingerprint?.startsWith(MESH_IMPORT_PREFIX)) continue
          const item = importedMeshEntry(job.payload)
          if (!item) continue
          const checked = await readImportedMesh(
            storage,
            item.sourceSha256,
          ).catch(() => null)
          if (!checked || !sameImportedReview(item, checked.review)) continue
          data.push({
            id: job.id,
            private: true,
            title: item.title,
            bytes: item.bytes,
            sha256: item.sourceSha256,
            approvedAt: item.approvedAt,
            runtime: {
              bytes: item.bytes,
              sha256: item.runtimeSha256,
              triangles: item.triangles,
            },
          })
        }
      }
    } else setHeader(event, 'Cache-Control', 'public, max-age=60')
    return { success: true, data, statusCode: 200 }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return handled
  }
})
