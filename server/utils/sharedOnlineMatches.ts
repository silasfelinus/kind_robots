import prisma from './prisma'
import {
  onlineMatchService,
  type OnlineMatch,
  type OnlineMatchStore,
  type ResolveRules,
} from './onlineMatchService'
import { SPACE_COUCH_RULES } from '../../utils/gameOfCaptains/multiplayer/expeditionMatch'
import { DEEPHEART_COMPETITIVE_RULES } from '../../utils/deepheart/deckbuilding/competitiveDelve'

type Row = { revision: number; payload: string }
function decode(row: Row) {
  return {
    revision: row.revision,
    match: JSON.parse(row.payload) as OnlineMatch,
  }
}
const store: OnlineMatchStore = {
  async create(match) {
    await prisma.asyncGameMatch.create({
      data: {
        id: match.id,
        game: match.game,
        status: match.status,
        payload: JSON.stringify(match),
        Members: {
          create: match.config.seats.flatMap((seat) =>
            seat.kind === 'human' ? [{ userId: seat.userId }] : [],
          ),
        },
      },
    })
  },
  async get(id) {
    const row = await prisma.asyncGameMatch.findUnique({
      where: { id },
      select: { revision: true, payload: true },
    })
    return row ? decode(row) : null
  },
  async compareAndSwap(id, revision, match) {
    const result = await prisma.asyncGameMatch.updateMany({
      where: { id, revision },
      data: {
        revision: { increment: 1 },
        payload: JSON.stringify(match),
        status: match.status,
      },
    })
    return result.count === 1
  },
  async list(userId) {
    const rows = await prisma.asyncGameMatch.findMany({
      where: { Members: { some: { userId } } },
      orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
      select: { revision: true, payload: true },
      take: 100,
    })
    return rows.map(decode)
  },
}
// The registry is the sole trusted runtime dispatch. The erased generic is
// internal to storage: no client supplies rules, state, seed or seat ownership.
const resolve: ResolveRules = (game) => {
  const rules =
    game === SPACE_COUCH_RULES.game
      ? SPACE_COUCH_RULES
      : game === DEEPHEART_COMPETITIVE_RULES.game
        ? DEEPHEART_COMPETITIVE_RULES
        : null
  return rules as ReturnType<ResolveRules>
}
export const sharedOnlineMatches = onlineMatchService(store, resolve)
