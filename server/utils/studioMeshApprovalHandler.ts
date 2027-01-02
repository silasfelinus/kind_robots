import {
  createError,
  defineEventHandler,
  readBody,
  setHeader,
  type H3Event,
} from 'h3'
import { meshDigest } from './meshDeliveryReceipt'
import {
  authorizePrivateStudioImport,
  privateStudioMeshEntry,
  type ReadPrivateStudioMaterial,
} from './privateStudioMeshReceipt'

export type StudioImportApprovalAuth = { kind: string; user: { id: number } }
export type StudioImportApprovalRequest = {
  studio?: unknown
  producer?: unknown
  sourceSha256?: unknown
  runtimeSha256?: unknown
  title?: unknown
}
type Approval = NonNullable<ReturnType<typeof authorizePrivateStudioImport>>
type DraftRow = {
  id: number
  userId: number | null
  status: string
  payload: unknown
}
type PrivateTransaction = {
  find(): Promise<DraftRow | null>
  create(data: {
    projectSlug: 'holodeck'
    engine: 'CUSTOM'
    status: 'DONE'
    userId: number
    attemptFingerprint: string
    payload: Approval['payload'] & {
      meshImport: Approval['payload']['meshImport'] & { approvedAt: string }
    }
  }): Promise<{ id: number }>
}
export type StudioPrivateApproval = {
  read: ReadPrivateStudioMaterial
  // The adapter must keep this identity exclusive until commit or rollback,
  // not release a connection lock just before the transaction commits.
  withFingerprint<T>(
    owner: number,
    fingerprint: string,
    approve: (tx: PrivateTransaction) => Promise<T>,
  ): Promise<T>
}
const unavailable = () =>
  createError({
    statusCode: 409,
    message: 'The reviewed private candidate or its entitlement changed.',
  })
const exact = (row: unknown, expected: Approval) => {
  const entry = privateStudioMeshEntry(row)
  return (
    !!entry &&
    Object.entries(expected.payload.meshImport).every(
      ([key, value]) => key === 'title' || entry[key] === value,
    )
  )
}
const result = (event: H3Event, id: number, reused: boolean) => {
  const statusCode = reused ? 200 : 201
  event.node.res.statusCode = statusCode
  return { success: true, data: { id, reused }, statusCode }
}

export function createStudioMeshApprovalHandler(deps: {
  authorize(event: H3Event): Promise<StudioImportApprovalAuth>
  legacy(
    event: H3Event,
    auth: StudioImportApprovalAuth,
    body: StudioImportApprovalRequest | null | undefined,
  ): Promise<unknown>
  error(error: unknown): { statusCode?: number }
  privateApproval?: StudioPrivateApproval
}) {
  return defineEventHandler(async (event) => {
    setHeader(event, 'Cache-Control', 'private, no-store')
    try {
      const auth = await deps.authorize(event)
      const body = await readBody<StudioImportApprovalRequest>(event)
      if (body?.studio === true && auth.kind !== 'jwt')
        throw createError({
          statusCode: 403,
          message: 'Studio sign-in required.',
        })
      if (body?.producer === undefined)
        return await deps.legacy(event, auth, body)
      if (body.producer !== 'owner-staged-glb')
        throw createError({
          statusCode: 400,
          message: 'Unsupported Studio import producer.',
        })
      if (body.studio !== true || auth.kind !== 'jwt')
        throw createError({
          statusCode: 403,
          message: 'Studio sign-in required.',
        })
      const { privateApproval } = deps
      if (!privateApproval)
        throw createError({
          statusCode: 503,
          message: 'Private Studio intake is not configured.',
        })
      const digest = body.sourceSha256
      const title = typeof body.title === 'string' ? body.title.trim() : ''
      if (
        !meshDigest(digest) ||
        body.runtimeSha256 !== digest ||
        !title ||
        title.length > 80
      )
        throw createError({
          statusCode: 400,
          message:
            'A reviewed private source, runtime digest and title are required.',
        })
      const owner = auth.user.id
      const read = async () => {
        const material = await privateApproval
          .read(owner, digest)
          .catch(() => null)
        return (
          material &&
          authorizePrivateStudioImport(owner, digest, title, material)
        )
      }
      const pending = await read()
      if (!pending) throw unavailable()
      const approved = await privateApproval.withFingerprint(
        owner,
        pending.attemptFingerprint,
        async (tx) => {
          const current = await read()
          if (
            !current ||
            current.attemptFingerprint !== pending.attemptFingerprint ||
            !exact(pending.payload, current)
          )
            throw unavailable()
          const existing = await tx.find()
          if (existing) {
            if (
              existing.userId !== owner ||
              existing.status !== 'DONE' ||
              !exact(existing.payload, current)
            )
              throw unavailable()
            return { id: existing.id, reused: true }
          }
          const row = await tx.create({
            userId: owner,
            projectSlug: 'holodeck',
            engine: 'CUSTOM',
            status: 'DONE',
            attemptFingerprint: current.attemptFingerprint,
            payload: {
              ...current.payload,
              meshImport: {
                ...current.payload.meshImport,
                approvedAt: new Date().toISOString(),
              },
            },
          })
          return { id: row.id, reused: false }
        },
      )
      return result(event, approved.id, approved.reused)
    } catch (error) {
      const handled = deps.error(error)
      event.node.res.statusCode = handled.statusCode || 500
      return handled
    }
  })
}
