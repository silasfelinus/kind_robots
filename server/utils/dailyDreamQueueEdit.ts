import { createError } from 'h3'
import prisma from './prisma'
import {
  dailyDreamDraftWhere,
  resolveDailyDreamDraft,
  type DailyDreamMemberAuth,
} from './dailyDreamRequests'
import {
  dailyDreamOwnerOmit,
  dailyDreamRequestInclude,
} from './dailyDreamRequestState'
import {
  readDailyDreamStoredInput,
  withDailyDreamImageModelDigests,
} from '~/utils/dailyDreamStoredInput'
import { resolveDailyDreamOutputModels } from './dailyDreamImageModels'
import {
  dailyDreamCanEditQueued,
  dailyDreamSameQueuedShape,
  dailyDreamWaitingStatus,
} from '~/utils/dailyDreamQueueEdit'

function changed(): never {
  throw createError({
    statusCode: 409,
    message: 'Queue changed; refresh and try again.',
  })
}

/** Edit directions, references and scope only before any worker claim.
 * Preserve existing output identities, stage and pitch count; no deletes. */
export async function editQueuedDailyDream(
  id: number,
  revision: number,
  raw: unknown,
  auth: DailyDreamMemberAuth,
) {
  const owner = dailyDreamDraftWhere(auth)
  const existing = await prisma.dailyDreamRequest.findFirst({
    where: { id, ...owner },
    include: { Outputs: true, _count: { select: { Claims: true } } },
  })
  if (!existing)
    throw createError({ statusCode: 404, message: 'Request unavailable.' })
  const input = readDailyDreamStoredInput(existing.input).input
  if (
    existing.revision !== revision ||
    existing.leaseToken ||
    existing._count.Claims ||
    !dailyDreamCanEditQueued({ ...existing, input })
  )
    changed()
  const draft = await resolveDailyDreamDraft(raw, auth)
  if (!dailyDreamSameQueuedShape(input, draft.input))
    throw createError({
      statusCode: 400,
      message:
        'Queued edits preserve output types, output count and pitch count. Cancel and compose a new request to change the structure.',
    })
  const { digests } = await resolveDailyDreamOutputModels(
    auth,
    draft,
    draft.input,
  )
  const result = await prisma.dailyDreamRequest.updateMany({
    where: {
      id,
      ...owner,
      revision,
      status: existing.status,
      leaseToken: null,
      attempts: 0,
      Claims: { none: {} },
    },
    data: {
      ...draft,
      input: withDailyDreamImageModelDigests(draft.input, digests),
      provider: draft.input.provider,
      providerState: null,
      revision: { increment: 1 },
    },
  })
  if (result.count !== 1) changed()
  const row = await prisma.dailyDreamRequest.findFirst({
    where: { id, ...owner },
    include: dailyDreamRequestInclude,
    omit: dailyDreamOwnerOmit,
  })
  if (!row) changed()
  return { ...row, input: readDailyDreamStoredInput(row.input).input }
}

/** Only swap two visible requests belonging to the same owner, stage and
 * provider. Both revisions are CAS'd in deterministic ID order in one
 * transaction; worker claims and other swaps cannot partially win. */
export async function swapDailyDreamQueue(
  id: number,
  revision: number,
  otherId: number,
  otherRevision: number,
  auth: DailyDreamMemberAuth,
) {
  if (id === otherId) changed()
  const owner = dailyDreamDraftWhere(auth)
  await prisma.$transaction(
    async (tx) => {
      const rows = await tx.dailyDreamRequest.findMany({
        where: { ...owner, id: { in: [id, otherId] } },
        select: {
          id: true,
          revision: true,
          status: true,
          provider: true,
          queuePosition: true,
          leaseToken: true,
        },
      })
      const left = rows.find((row) => row.id === id)
      const right = rows.find((row) => row.id === otherId)
      if (
        !left ||
        !right ||
        left.revision !== revision ||
        right.revision !== otherRevision ||
        !dailyDreamWaitingStatus(left.status) ||
        left.status !== right.status ||
        left.provider !== right.provider ||
        left.leaseToken ||
        right.leaseToken ||
        left.queuePosition < 1 ||
        right.queuePosition < 1 ||
        left.queuePosition === right.queuePosition
      )
        changed()
      for (const row of [left, right].sort((a, b) => a.id - b.id)) {
        const updated = await tx.dailyDreamRequest.updateMany({
          where: {
            ...owner,
            id: row.id,
            revision: row.revision,
            status: row.status,
            provider: row.provider,
            queuePosition: row.queuePosition,
            leaseToken: null,
          },
          data: {
            queuePosition:
              row.id === left.id ? right.queuePosition : left.queuePosition,
            revision: { increment: 1 },
          },
        })
        if (updated.count !== 1) changed()
      }
    },
    { isolationLevel: 'Serializable' },
  )
  return { swapped: true }
}
