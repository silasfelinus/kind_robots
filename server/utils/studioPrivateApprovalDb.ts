import { createError } from 'h3'
import { MESH_IMPORT_PREFIX } from './meshImportReceipt'
import type { ReadPrivateStudioMaterial } from './privateStudioMeshReceipt'
import type { StudioPrivateApproval } from './studioMeshApprovalHandler'

type ApprovalRow = {
  id: number
  status: string
  payload: unknown
  userId: number | null
}

type ApprovalTx = {
  $queryRaw<T>(query: TemplateStringsArray, ...values: unknown[]): PromiseLike<T>
  artJob: {
    findMany(input: {
      where: {
        projectSlug: 'holodeck'
        userId: number
        attemptFingerprint: string
      }
      select: { id: true; status: true; payload: true; userId: true }
      take: 2
    }): PromiseLike<ApprovalRow[]>
    create(input: {
      data: {
        projectSlug: 'holodeck'
        engine: 'CUSTOM'
        status: 'DONE'
        userId: number
        attemptFingerprint: string
        payload: string
      }
      select: { id: true }
    }): PromiseLike<{ id: number }>
  }
}

type ApprovalDb = {
  $transaction<T>(
    execute: (tx: ApprovalTx) => Promise<T>,
    options: {
      isolationLevel: 'ReadCommitted'
      maxWait: number
      timeout: number
    },
  ): Promise<T>
}

const unavailable = () =>
  createError({
    statusCode: 409,
    message: 'Private import owner or receipt changed.',
  })

/** Available to a separately approved producer; the ordinary route installs none. */
export function studioPrivateApprovalDb(
  prisma: ApprovalDb,
  read: ReadPrivateStudioMaterial,
): StudioPrivateApproval {
  return {
    read,
    async withFingerprint(owner, fingerprint, approve) {
      if (
        !Number.isInteger(owner) ||
        owner < 1 ||
        owner > 2_147_483_647 ||
        !fingerprint.startsWith(MESH_IMPORT_PREFIX) ||
        fingerprint.length !== 64 ||
        !/^[a-f0-9]+$/.test(fingerprint.slice(MESH_IMPORT_PREFIX.length))
      )
        throw unavailable()
      return prisma.$transaction(
        async (tx) => {
          // InnoDB releases this row lock only when this transaction commits or
          // rolls back. A second owner approval cannot read a pre-commit result.
          const rows = await tx.$queryRaw<
            Array<{ id: number }>
          >`SELECT id FROM \`User\` WHERE id = ${owner} FOR UPDATE`
          if (rows.length !== 1) throw unavailable()
          return approve({
            async find() {
              const existing = await tx.artJob.findMany({
                where: {
                  projectSlug: 'holodeck',
                  userId: owner,
                  attemptFingerprint: fingerprint,
                },
                select: { id: true, status: true, payload: true, userId: true },
                take: 2,
              })
              if (existing.length > 1) throw unavailable()
              return existing[0] ?? null
            },
            async create(data) {
              const { payload } = data
              if (
                data.userId !== owner ||
                data.attemptFingerprint !== fingerprint ||
                data.projectSlug !== 'holodeck' ||
                data.engine !== 'CUSTOM' ||
                data.status !== 'DONE' ||
                payload.media !== 'mesh-import' ||
                payload.attemptFingerprint !== fingerprint ||
                payload.save.isPublic !== false ||
                payload.save.isMature !== false ||
                payload.meshImport.producer !== 'owner-staged-glb' ||
                payload.meshImport.visibility !== 'private' ||
                payload.meshImport.ownerId !== owner ||
                payload.meshImport.approvedBy !== owner ||
                payload.meshImport.isPublic !== false ||
                payload.meshImport.isMature !== false
              )
                throw unavailable()
              return tx.artJob.create({
                data: { ...data, payload: JSON.stringify(payload) },
                select: { id: true },
              })
            },
          })
        },
        { isolationLevel: 'ReadCommitted', maxWait: 3_000, timeout: 10_000 },
      )
    },
  }
}
