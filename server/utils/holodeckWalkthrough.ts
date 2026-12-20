import { createError, type H3Event } from 'h3'
import { requireHumanApiUser } from './authGuard'
import prisma from './prisma'
import {
  WALKTHROUGH_HISTORY_LIMIT,
  WALKTHROUGH_ID,
  WALKTHROUGH_LATEST_LIMIT,
  latestWalkthroughRows,
  readWalkthroughStage,
  walkthroughAnswer,
  type WalkthroughAnswer,
  type WalkthroughAnswerInput,
  type WalkthroughAnswerRow,
  type WalkthroughStage,
  type WalkthroughStageInput,
} from '~/utils/holodeck/walkthrough'

const ANSWER_SELECT = {
  id: true,
  userId: true,
  scriptVersion: true,
  stepId: true,
  title: true,
  verdict: true,
  choice: true,
  note: true,
  device: true,
  build: true,
  createdAt: true,
} as const

/**
 * The walkthrough belongs to the owner: a signed-in administrator's own
 * human session, the same account the Holodeck lets dress the companions.
 * Server keys, delegated credentials, guests and Family accounts are refused.
 */
export async function requireWalkthroughOwner(event: H3Event) {
  const auth = await requireHumanApiUser(event)
  if (
    auth.kind !== 'jwt' ||
    auth.isServerKey ||
    auth.user.isGuest ||
    auth.user.id === 10 ||
    !auth.user.isActive ||
    auth.user.isRestricted ||
    auth.isAdmin !== true
  )
    throw createError({
      statusCode: 403,
      message: 'Administrator session required.',
    })
  return { userId: auth.user.id, username: auth.user.username || 'admin' }
}

function answers(rows: readonly WalkthroughAnswerRow[]) {
  return rows.flatMap((row) => {
    const answer = walkthroughAnswer(row)
    return answer ? [{ ...answer, userId: row.userId }] : []
  })
}

async function latestRows(userId?: number): Promise<WalkthroughAnswerRow[]> {
  const where = {
    walkthrough: WALKTHROUGH_ID,
    ...(userId === undefined ? {} : { userId }),
  }
  const newest = await prisma.holodeckWalkthroughAnswer.groupBy({
    by: ['userId', 'stepId'],
    where,
    _max: { id: true },
    orderBy: { _max: { id: 'desc' } },
    take: WALKTHROUGH_LATEST_LIMIT,
  })
  const ids = newest.flatMap((group) =>
    group._max.id === null ? [] : [group._max.id],
  )
  if (!ids.length) return []
  return latestWalkthroughRows(
    await prisma.holodeckWalkthroughAnswer.findMany({
      where: { id: { in: ids } },
      select: ANSWER_SELECT,
    }),
  )
}

/** This account's newest answer for each step, oldest answer first. */
export async function latestWalkthroughAnswers(
  userId: number,
): Promise<WalkthroughAnswer[]> {
  return answers(await latestRows(userId)).map(
    ({ userId: _owner, ...answer }) => answer,
  )
}

export async function saveWalkthroughAnswer(
  userId: number,
  input: WalkthroughAnswerInput,
): Promise<WalkthroughAnswer> {
  const row = await prisma.holodeckWalkthroughAnswer.create({
    data: { userId, walkthrough: WALKTHROUGH_ID, ...input },
    select: ANSWER_SELECT,
  })
  const saved = walkthroughAnswer(row)
  if (!saved)
    throw createError({ statusCode: 500, message: 'Answer not saved.' })
  return saved
}

export async function loadWalkthroughStage(
  userId: number,
): Promise<WalkthroughStage | null> {
  const row = await prisma.holodeckWalkthroughStage.findUnique({
    where: { userId },
    select: { walkthrough: true, payload: true, updatedAt: true },
  })
  if (!row || row.walkthrough !== WALKTHROUGH_ID) return null
  return readWalkthroughStage(row.payload, row.updatedAt)
}

export async function saveWalkthroughStage(
  userId: number,
  input: WalkthroughStageInput | null,
): Promise<WalkthroughStage | null> {
  if (!input) {
    await prisma.holodeckWalkthroughStage.deleteMany({ where: { userId } })
    return null
  }
  const payload = JSON.stringify(input)
  const updatedAt = new Date()
  const row = await prisma.holodeckWalkthroughStage.upsert({
    where: { userId },
    create: { userId, walkthrough: WALKTHROUGH_ID, payload, updatedAt },
    update: { walkthrough: WALKTHROUGH_ID, payload, updatedAt },
    select: { payload: true, updatedAt: true },
  })
  return readWalkthroughStage(row.payload, row.updatedAt)
}

/** Every account's answers, for an administrator or an agent reading results. */
export async function walkthroughReport() {
  const history = await prisma.holodeckWalkthroughAnswer.findMany({
    where: { walkthrough: WALKTHROUGH_ID },
    orderBy: { id: 'desc' },
    take: WALKTHROUGH_HISTORY_LIMIT,
    select: ANSWER_SELECT,
  })
  return {
    walkthrough: WALKTHROUGH_ID,
    latest: answers(await latestRows()),
    history: answers(history),
  }
}
