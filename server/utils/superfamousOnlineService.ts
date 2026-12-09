import { randomInt, randomUUID } from 'node:crypto'
import { createError } from 'h3'
import prisma from './prisma'
import { createNotification } from './notify'
import {
  SF_ONLINE_GAME,
  SF_OPEN_INVITE_MS,
  sfOnlineAccept,
  sfOnlineCommand,
  sfOnlineExpire,
  sfOnlineLobby,
  sfOnlineOpen,
  sfOnlineJoin,
  sfOnlineOpenSummary,
  sfOnlineRematch,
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

async function notice(
  record: SfOnlineRecord,
  id: string,
  actor: number | null,
  title: string,
  recipients = record.accounts,
) {
  for (const userId of recipients) {
    if (userId <= 0 || userId === actor) continue
    await createNotification({
      userId,
      actorId: actor,
      type: 'SYSTEM',
      title,
      linkPath: '/play/superfamous?match=' + encodeURIComponent(id),
    })
  }
}

async function insertLobby(record: SfOnlineRecord, requireFriends: boolean) {
  const owner = record.owner
  const opponents = record.accounts.filter((id) => id !== owner)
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
    const friends = requireFriends
      ? await tx.userRelation.count({
          where: {
            userId: owner,
            relatedUserId: { in: opponents },
            type: 'FRIEND',
            status: 'ACCEPTED',
          },
        })
      : opponents.length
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
        OR: [
          { status: { in: ['lobby', 'playing'] } },
          {
            status: 'open',
            createdAt: { gt: new Date(Date.now() - SF_OPEN_INVITE_MS) },
          },
        ],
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
  if (opponents.length)
    await notice(record, id, owner, 'Superfamous challenge', opponents)
  return project({ id, revision: 0, payload }, owner)
}

export async function createSuperfamousLobby(
  owner: number,
  opponents: number[],
) {
  const record = sfOnlineLobby(owner, opponents, randomInt(1, 0x7fffffff))
  if (!record) return fail(400, 'Choose one to three distinct friends.')
  return insertLobby(record, true)
}

export async function createSuperfamousOpen(owner: number, seats: number) {
  const record = sfOnlineOpen(
    owner,
    seats,
    randomInt(1, 0x7fffffff),
    Date.now(),
  )
  if (!record) return fail(400, 'Choose two to four players.')
  return insertLobby(record, false)
}

export async function listSuperfamousOpen(account: number) {
  const now = Date.now()
  const rows = await prisma.asyncGameMatch.findMany({
    where: {
      game: SF_ONLINE_GAME,
      status: 'open',
      createdAt: { gte: new Date(now - SF_OPEN_INVITE_MS) },
      Members: { none: { userId: account } },
    },
    orderBy: { createdAt: 'desc' },
    select: { id: true, revision: true, payload: true },
    take: 100,
  })
  const blocked = await prisma.userRelation.findMany({
    where: {
      type: 'BLOCK',
      OR: [{ userId: account }, { relatedUserId: account }],
    },
    select: { userId: true, relatedUserId: true },
  })
  const excluded = new Set(
    blocked.map((row) =>
      row.userId === account ? row.relatedUserId : row.userId,
    ),
  )
  return rows
    .flatMap((row) => {
      const record = decode(row)
      if (record.accounts.some((id) => excluded.has(id))) return []
      const summary = sfOnlineOpenSummary(record, account, now)
      return summary ? [{ id: row.id, revision: row.revision, ...summary }] : []
    })
    .slice(0, 40)
}

export async function joinSuperfamousOpen(
  id: string,
  account: number,
  revision: number,
) {
  const joined = await prisma.$transaction(async (tx) => {
    const row = await tx.asyncGameMatch.findFirst({
      where: { id, game: SF_ONLINE_GAME, status: 'open' },
      select: { id: true, revision: true, payload: true },
    })
    if (!row) return fail(404, 'Open match not found.')
    if (row.revision !== revision)
      return fail(409, 'Match changed. Refresh and retry.')
    const record = decode(row)
    const next = sfOnlineJoin(record, account, Date.now())
    if (!next) return fail(409, 'This challenge is unavailable.')
    const accounts = [...next.accounts].sort((a, b) => a - b)
    for (const userId of accounts)
      await tx.$queryRaw`SELECT id FROM User WHERE id = ${userId} FOR UPDATE`
    const allowed = await tx.user.count({
      where: {
        id: { in: accounts },
        isActive: true,
        isGuest: false,
        isRestricted: false,
      },
    })
    const blocked = await tx.userRelation.count({
      where: {
        type: 'BLOCK',
        userId: { in: accounts },
        relatedUserId: { in: accounts },
      },
    })
    if (allowed !== accounts.length || blocked)
      return fail(404, 'Open match not found.')
    const active = await tx.asyncGameMatch.count({
      where: {
        OR: [
          { status: { in: ['lobby', 'playing'] } },
          {
            status: 'open',
            createdAt: { gt: new Date(Date.now() - SF_OPEN_INVITE_MS) },
          },
        ],
        Members: { some: { userId: account } },
      },
    })
    if (active >= 12) return fail(429, 'Finish a match before joining another.')
    const payload = JSON.stringify(next)
    const changed = await tx.asyncGameMatch.updateMany({
      where: { id, game: SF_ONLINE_GAME, revision, status: 'open' },
      data: { payload, status: next.status, revision: { increment: 1 } },
    })
    if (changed.count !== 1)
      return fail(409, 'Match changed. Refresh and retry.')
    await tx.asyncGameMatchMember.create({
      data: { matchId: id, userId: account },
    })
    return { id, revision: revision + 1, payload }
  })
  await notice(
    decode(joined),
    id,
    account,
    'A player joined your Superfamous challenge',
  )
  return project(joined, account)
}

export async function rematchSuperfamous(
  id: string,
  account: number,
  revision: number,
) {
  const row = await load(id, account)
  if (row.revision !== revision)
    return fail(409, 'Match changed. Refresh and retry.')
  const next = sfOnlineRematch(decode(row), account, randomInt(1, 0x7fffffff))
  if (!next) return fail(409, 'Rematch is not available.')
  return insertLobby(next, false)
}

export async function getSuperfamousMatch(id: string, account: number) {
  let row = await load(id, account)
  const expired = sfOnlineExpire(decode(row), Date.now())
  if (expired) {
    try {
      row = await commit(row, expired)
      await notice(
        expired,
        id,
        null,
        expired.status === 'finished'
          ? 'Superfamous match ended'
          : 'Your Superfamous turn deadline advanced',
      )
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
      openSeats: view.openSeats,
      openUntil: view.openUntil,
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
    await notice(
      expired,
      id,
      null,
      expired.status === 'finished'
        ? 'Superfamous match ended'
        : 'Your Superfamous turn deadline advanced',
    )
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
  const committed = await commit(row, next)
  if (action.type === 'accept')
    await notice(next, id, account, 'Superfamous challenge accepted', [
      next.owner,
    ])
  else if (action.type === 'start')
    await notice(next, id, account, 'Your Superfamous match has started')
  else if (next.status === 'finished' || next.status === 'resigned')
    await notice(next, id, account, 'Superfamous match ended')
  else if (
    record.match &&
    next.match &&
    record.match.deadline !== next.match.deadline
  )
    await notice(next, id, account, 'New phase in Superfamous')
  return project(committed, account)
}

export async function expireSuperfamousMatch(id: string) {
  const row = await prisma.asyncGameMatch.findFirst({
    where: { id, game: SF_ONLINE_GAME, status: 'playing' },
    select: { id: true, revision: true, payload: true },
  })
  if (!row) return
  const next = sfOnlineExpire(decode(row), Date.now())
  if (next) {
    await commit(row, next)
    await notice(
      next,
      id,
      null,
      next.status === 'finished'
        ? 'Superfamous match ended'
        : 'Your Superfamous turn deadline advanced',
    )
  }
}
