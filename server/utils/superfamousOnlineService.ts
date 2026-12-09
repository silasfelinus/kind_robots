import { randomInt, randomUUID } from 'node:crypto'
import { createError } from 'h3'
import prisma from './prisma'
import {
  SF_ONLINE_GAME,
  sfOnlineAccept,
  sfOnlineCommand,
  sfOnlineExpire,
  sfOnlineLobby,
  sfOnlinePick,
  sfOnlineProjection,
  sfOnlineResign,
  sfOnlineStart,
  type SfOnlineRecord,
} from './superfamousOnlineLobby'

const fail = (statusCode: number, message: string): never => {
  throw createError({ statusCode, message })
}

type Row = { id: string; revision: number; payload: string }

function decode(row: Row): SfOnlineRecord {
  return JSON.parse(row.payload) as SfOnlineRecord
}

function project(row: Row, account: number) {
  const view = sfOnlineProjection(decode(row), account)
  if (!view) return fail(404, 'Match not found.')
  return { id: row.id, revision: row.revision, ...view }
}

async function load(id: string, account: number) {
  const row = await prisma.asyncGameMatch.findFirst({
    where: {
      id,
      game: SF_ONLINE_GAME,
      Members: { some: { userId: account } },
    },
    select: { id: true, revision: true, payload: true },
  })
  if (!row) return fail(404, 'Match not found.')
  return row
}

async function commit(row: Row, next: SfOnlineRecord) {
  const payload = JSON.stringify(next)
  const changed = await prisma.asyncGameMatch.updateMany({
    where: { id: row.id, game: SF_ONLINE_GAME, revision: row.revision },
    data: {
      revision: { increment: 1 },
      status: next.status,
      payload,
    },
  })
  if (changed.count !== 1) return fail(409, 'Match changed. Refresh and retry.')
  return { id: row.id, revision: row.revision + 1, payload }
}

export async function createSuperfamousLobby(
  owner: number,
  opponents: number[],
) {
  const record = sfOnlineLobby(owner, opponents, randomInt(1, 0x7fffffff))
  if (!record) return fail(400, 'Choose one to three distinct friends.')
  const id = randomUUID()
  const payload = JSON.stringify(record)
  await prisma.$transaction(async (tx) => {
    const accounts = [...record.accounts].sort((a, b) => a - b)
    for (const account of accounts)
      await tx.$queryRaw`SELECT id FROM User WHERE id = ${account} FOR UPDATE`
    const allowed = await tx.user.count({
      where: {
        id: { in: accounts },
        isActive: true,
        isGuest: false,
        isRestricted: false,
      },
    })
    const friends = await tx.userRelation.count({
      where: {
        userId: owner,
        relatedUserId: { in: opponents },
        type: 'FRIEND',
        status: 'ACCEPTED',
      },
    })
    const blocked = await tx.userRelation.count({
      where: {
        type: 'BLOCK',
        userId: { in: accounts },
        relatedUserId: { in: accounts },
      },
    })
    if (allowed !== accounts.length || friends !== opponents.length || blocked)
      return fail(403, 'These players cannot join the same match.')
    const active = await tx.asyncGameMatch.count({
      where: {
        status: { in: ['lobby', 'playing'] },
        Members: { some: { userId: owner } },
      },
    })
    if (active >= 12)
      return fail(429, 'Finish a match before starting another.')
    await tx.asyncGameMatch.create({
      data: {
        id,
        game: SF_ONLINE_GAME,
        status: record.status,
        payload,
        Members: { create: accounts.map((userId) => ({ userId })) },
      },
    })
  })
  return project({ id, revision: 0, payload }, owner)
}

export async function getSuperfamousMatch(id: string, account: number) {
  let row = await load(id, account)
  const expired = sfOnlineExpire(decode(row), Date.now())
  if (expired) {
    try {
      row = await commit(row, expired)
    } catch {
      row = await load(id, account)
    }
  }
  return project(row, account)
}

export async function listSuperfamousMatches(account: number) {
  const rows = await prisma.asyncGameMatch.findMany({
    where: { game: SF_ONLINE_GAME, Members: { some: { userId: account } } },
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
    select: { id: true, revision: true, payload: true },
    take: 100,
  })
  return rows.map((row) => {
    const view = project(row, account)
    return {
      id: view.id,
      revision: view.revision,
      seat: view.seat,
      owner: view.owner,
      status: view.status,
      seats: view.seats,
      round: view.game?.game.round ?? null,
      deadline: view.game?.deadline ?? null,
    }
  })
}

export type SfOnlineAction =
  | { type: 'accept' | 'start' | 'resign' }
  | { type: 'pick'; pick: unknown }
  | { type: 'command'; command: unknown }

export async function updateSuperfamousMatch(
  id: string,
  account: number,
  revision: number,
  action: SfOnlineAction,
) {
  const row = await load(id, account)
  if (row.revision !== revision)
    return fail(409, 'Match changed. Refresh and retry.')
  const record = decode(row)
  const now = Date.now()
  const expired = sfOnlineExpire(record, now)
  if (expired) {
    await commit(row, expired)
    return fail(409, 'Turn expired. Refresh the match.')
  }
  const next =
    action.type === 'accept'
      ? sfOnlineAccept(record, account)
      : action.type === 'pick'
        ? sfOnlinePick(record, account, action.pick)
        : action.type === 'start'
          ? sfOnlineStart(record, account, now)
          : action.type === 'resign'
            ? sfOnlineResign(record, account)
            : action.type === 'command'
              ? sfOnlineCommand(record, account, action.command, now)
              : null
  if (!next) return fail(409, 'That action is not available.')
  return project(await commit(row, next), account)
}

export async function expireSuperfamousMatch(id: string) {
  const row = await prisma.asyncGameMatch.findFirst({
    where: { id, game: SF_ONLINE_GAME, status: 'playing' },
    select: { id: true, revision: true, payload: true },
  })
  if (!row) return
  const next = sfOnlineExpire(decode(row), Date.now())
  if (next) await commit(row, next)
}
