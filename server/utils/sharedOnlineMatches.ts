import prisma from './prisma'
import { SF_ONLINE_GAME } from './superfamousOnlineLobby'
import { expireSuperfamousMatch } from './superfamousOnlineService'
import { createNotification } from './notify'
import {
  onlineMatchService,
  OnlineMatchError,
  type OnlineMatch,
  type OnlineMatchStore,
  type ResolveRules,
} from './onlineMatchService'
import {
  SPACE_COUCH_RULES,
  expeditionRulesFor,
} from '../../utils/gameOfCaptains/multiplayer/expeditionMatch'
import {
  DEEPHEART_COMPETITIVE_RULES,
  competitiveRulesFor,
} from '../../utils/deepheart/deckbuilding/competitiveDelve'

import {
  ONLINE_DRAFT_RULES,
  ONLINE_COMPACT_DRAFT_RULES,
  ONLINE_CONSTRUCTED_RULES,
} from '../../utils/checkmateChaos/onlineDraft'

import { BOG_WITCH_ONLINE_RULES } from '../../utils/bogWitch/online'
import { ONLINE_PUBLIC_RULES } from '../../utils/checkmateChaos/onlinePublic'
import { resolveAccountDeck } from './checkmateChaosDeckSetup'
import { creditOnlineChaosQuests } from './checkmateChaosCollection'
import { onlineChaosQuestCredit } from './checkmateChaosQuestCredit'

type Row = { revision: number; payload: string }
function decode(row: Row) {
  return {
    revision: row.revision,
    match: JSON.parse(row.payload) as OnlineMatch,
  }
}
const store: OnlineMatchStore = {
  async create(match) {
    // Lock all human participants in a stable order. Account deletion
    // locks the same user row before scanning its membership index, so an
    // invitation cannot race a purge and leave a dangling account in JSON.
    // Rematches use this same creation policy.
    await prisma.$transaction(async (tx) => {
      const users = match.config.seats
        .flatMap((seat) => (seat.kind === 'human' ? [seat.userId] : []))
        .sort((a, b) => a - b)
      for (const userId of users) {
        await tx.$queryRaw`SELECT id FROM User WHERE id = ${userId} FOR UPDATE`
      }
      const others = users.filter((id) => id !== match.owner)
      const allowed = await tx.user.count({
        where: { id: { in: users }, isRestricted: false },
      })
      if (allowed !== users.length) throw new OnlineMatchError('forbidden')
      const friends = await tx.userRelation.count({
        where: {
          userId: match.owner,
          relatedUserId: { in: others },
          type: 'FRIEND',
          status: 'ACCEPTED',
        },
      })
      const blocked = await tx.userRelation.count({
        where: {
          type: 'BLOCK',
          OR: [
            { userId: match.owner, relatedUserId: { in: others } },
            { relatedUserId: match.owner, userId: { in: others } },
          ],
        },
      })
      if (friends !== others.length || blocked)
        throw new OnlineMatchError('forbidden')
      const active = await tx.asyncGameMatch.count({
        where: {
          status: { in: ['lobby', 'playing'] },
          Members: { some: { userId: match.owner } },
        },
      })
      if (active >= 12) throw new OnlineMatchError('rate-limit')
      await tx.asyncGameMatch.create({
        data: {
          id: match.id,
          game: match.game,
          status: match.status,
          payload: JSON.stringify(match),
          Members: { create: users.map((userId) => ({ userId })) },
        },
      })
    })
  },
  async get(id) {
    const row = await prisma.asyncGameMatch.findFirst({
      where: { id, game: { not: SF_ONLINE_GAME } },
      select: { revision: true, payload: true },
    })
    return row ? decode(row) : null
  },
  async compareAndSwap(id, revision, match) {
    const result = await prisma.asyncGameMatch.updateMany({
      where: { id, revision, game: { not: SF_ONLINE_GAME } },
      data: {
        revision: { increment: 1 },
        payload: JSON.stringify(match),
        status: match.status,
      },
    })
    if (
      result.count === 1 &&
      match.status === 'finished' &&
      match.game.startsWith('checkmate-chaos-')
    ) {
      await recordFinishedChaosMatch(match)
    }
    return result.count === 1
  },
  async list(userId) {
    const rows = await prisma.asyncGameMatch.findMany({
      where: { game: { not: SF_ONLINE_GAME }, Members: { some: { userId } } },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
      select: { revision: true, payload: true },
      take: 100,
    })
    return rows.map(decode)
  },
}
// The registry is the sole trusted runtime dispatch. The erased generic is
// internal to storage: no client supplies rules, state, seed or seat ownership.
const resolve: ResolveRules = (game, config) => {
  if (game === BOG_WITCH_ONLINE_RULES.game)
    return BOG_WITCH_ONLINE_RULES as ReturnType<ResolveRules>
  const rules =
    game === SPACE_COUCH_RULES.game
      ? expeditionRulesFor(config)
      : game === DEEPHEART_COMPETITIVE_RULES.game
        ? competitiveRulesFor(config ? { game, ...config } : undefined)
        : game === ONLINE_DRAFT_RULES.game
          ? ONLINE_DRAFT_RULES
          : game === ONLINE_COMPACT_DRAFT_RULES.game
            ? ONLINE_COMPACT_DRAFT_RULES
            : game === ONLINE_CONSTRUCTED_RULES.game
              ? ONLINE_CONSTRUCTED_RULES
              : (ONLINE_PUBLIC_RULES.find((entry) => entry.game === game) ??
                null)
  return rules as ReturnType<ResolveRules>
}
async function recordFinishedChaosMatch(match: OnlineMatch, onlyUser?: number) {
  for (const seat of match.config.seats) {
    if (
      seat.kind !== 'human' ||
      (onlyUser !== undefined && seat.userId !== onlyUser)
    )
      continue
    try {
      const credit = onlineChaosQuestCredit(match, seat.userId, resolve)
      if (credit)
        await creditOnlineChaosQuests(
          prisma.arcadeCabinetSave,
          seat.userId,
          credit,
        )
    } catch {
      // The match already committed; collection load retries missed credit.
      console.warn('[checkmate-chaos] match quest credit deferred')
    }
  }
}

export async function reconcileOnlineChaosQuests(userId: number) {
  try {
    const rows = await prisma.asyncGameMatch.findMany({
      where: {
        game: { startsWith: 'checkmate-chaos-' },
        status: 'finished',
        Members: { some: { userId } },
      },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
      select: { payload: true },
      take: 100,
    })
    for (const row of rows) {
      await recordFinishedChaosMatch(
        JSON.parse(row.payload) as OnlineMatch,
        userId,
      )
    }
  } catch {
    console.warn('[checkmate-chaos] quest reconciliation deferred')
  }
}

export const sharedOnlineMatches = onlineMatchService(
  store,
  resolve,
  (user, selection) =>
    resolveAccountDeck(prisma.arcadeCabinetSave, user, selection),
  async ({ userId, actorId, matchId, kind }) => {
    const titles = {
      invite: 'Checkmate Chaos invitation',
      accepted: 'Checkmate Chaos invitation accepted',
      turn: 'Your turn in Checkmate Chaos',
      finished: 'Checkmate Chaos match ended',
      'draw-offer': 'Checkmate Chaos draw offered',
    }
    await createNotification({
      userId,
      actorId,
      type: 'SYSTEM',
      title: titles[kind],
      linkPath: '/checkmate-chaos-invite/' + encodeURIComponent(matchId),
    })
  },
)

/** Existing accepted-friend directory, filtered by blocks and restrictions. */
export async function listOnlineMatchFriends(userId: number) {
  const blocked = await prisma.userRelation.findMany({
    where: { type: 'BLOCK', OR: [{ userId }, { relatedUserId: userId }] },
    select: { userId: true, relatedUserId: true },
  })
  const excluded = blocked.map((row) =>
    row.userId === userId ? row.relatedUserId : row.userId,
  )
  const rows = await prisma.userRelation.findMany({
    where: {
      userId,
      type: 'FRIEND',
      status: 'ACCEPTED',
      relatedUserId: { notIn: excluded },
      RelatedUser: { isRestricted: false },
    },
    select: {
      RelatedUser: { select: { id: true, username: true, avatarImage: true } },
    },
    take: 100,
  })
  return rows
    .map((row) => row.RelatedUser)
    .sort((a, b) => a.username.localeCompare(b.username))
}

/** Cursor scans avoid starvation behind idle human-turn matches. */
export async function recoverOnlineMatchCpu(
  cursor: string | null,
): Promise<string | null> {
  const rows = await prisma.asyncGameMatch.findMany({
    where: { status: 'playing', ...(cursor ? { id: { gt: cursor } } : {}) },
    orderBy: { id: 'asc' },
    select: { id: true, game: true },
    take: 20,
  })
  for (const row of rows) {
    try {
      if (row.game === SF_ONLINE_GAME) await expireSuperfamousMatch(row.id)
      else await sharedOnlineMatches.drainCpu(row.id, 16)
    } catch {
      console.warn('[online-matches] match recovery deferred')
    }
  }
  return rows.length === 20 ? rows[rows.length - 1]!.id : null
}
