// /utils/gameAppearanceCards.ts
//
// Turns GameAppearance rows into one card per Play game, joined with
// utils/gameRegistry.ts, for the "Appears in" strip. Pure, so tests and the
// store share it.
import {
  findGame,
  gameRoleLabel,
  GAME_REGISTRY,
  type GameAppearanceEntityType,
  type GameAppearanceSourceValue,
  type GameAppearanceStatusValue,
  type GameRegistryEntry,
} from './gameRegistry'

export type GameAppearanceRecord = {
  id: number
  entityType: GameAppearanceEntityType
  entityId: number
  gameKey: string
  role: string
  gameEntityKey: string | null
  status: GameAppearanceStatusValue
  source: GameAppearanceSourceValue
  note: string | null
  projectId: number | null
  todoId: number | null
}

export type GameAppearanceRole = {
  id: number
  role: string
  label: string
  status: GameAppearanceStatusValue
  note: string | null
}

export type GameAppearanceCard = {
  game: GameRegistryEntry
  roles: GameAppearanceRole[]
  status: GameAppearanceStatusValue
}

const STATUS_RANK: Record<GameAppearanceStatusValue, number> = {
  CANON: 0,
  WIRED: 1,
  PLANNED: 2,
}

const GAME_ORDER = new Map(
  GAME_REGISTRY.map((game, index) => [game.key, index]),
)

export function gameAppearanceEntityKey(
  entityType: string,
  entityId: number,
): string {
  return `${entityType}:${entityId}`
}

export function groupGameAppearances(
  records: GameAppearanceRecord[],
): GameAppearanceCard[] {
  const cards = new Map<string, GameAppearanceCard>()
  for (const record of records) {
    const game = findGame(record.gameKey)
    if (!game) continue
    const card = cards.get(game.key) ?? {
      game,
      roles: [],
      status: record.status,
    }
    card.roles.push({
      id: record.id,
      role: record.role,
      label: gameRoleLabel(game.key, record.role),
      status: record.status,
      note: record.note,
    })
    if (STATUS_RANK[record.status] < STATUS_RANK[card.status]) {
      card.status = record.status
    }
    cards.set(game.key, card)
  }
  return [...cards.values()].sort(
    (a, b) =>
      STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
      (GAME_ORDER.get(a.game.key) ?? 0) - (GAME_ORDER.get(b.game.key) ?? 0),
  )
}
