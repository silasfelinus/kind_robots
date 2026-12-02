// CLASH ALLIANCE TOWER: a repeatable twelve-floor run, distinct from the
// five-chapter, one-faction Story campaigns. Pure state, deterministic choices.
import {
  ALLIANCE_DECK_SIZE,
  allianceProblems,
  validAllianceDeck,
  type AllianceDeck,
} from './alliance'
import { CARDS, TEAMS, seededHash, type TeamId } from './prototypes'
import { MYTHIC_WAVE_IDS } from './mythicCards'
import { rarityOf } from './progression'
import { TOWER_BEATS } from './towerBeats'

export const TOWER_FLOORS = 12
export type TowerPhase = 'route' | 'battle' | 'draft' | 'failed' | 'complete'
export const TOWER_MIN_DECK = 12
export const TOWER_MAX_DECK = 36
export type TowerHazard = 'snare' | 'riot' | 'rest' | 'vault'
export interface TowerRoute {
  id: string
  title: string
  scene: string
  hazard: TowerHazard
  foe: TeamId
  reward: string
}
export const TOWER_MODIFIERS = [
  {
    id: 'extra-meat',
    name: 'Extra Meat',
    good: true,
    axis: 'playerLife',
    amount: 6,
    text: '+6 starting boss life',
  },
  {
    id: 'rival-debt',
    name: 'Rival Debt',
    good: true,
    axis: 'enemyLife',
    amount: -4,
    text: 'Rival starts with 4 less life',
  },
  {
    id: 'second-helping',
    name: 'Second Helping',
    good: true,
    axis: 'playerHand',
    amount: 1,
    text: '+1 opening card',
  },
  {
    id: 'empty-rival-pockets',
    name: 'Pickpocket',
    good: true,
    axis: 'enemyHand',
    amount: -1,
    text: 'Rival opens with one fewer card',
  },
  {
    id: 'bad-blood',
    name: 'Bad Blood',
    good: false,
    axis: 'playerLife',
    amount: -6,
    text: '-6 starting boss life',
  },
  {
    id: 'rival-rations',
    name: 'Rival Rations',
    good: false,
    axis: 'enemyLife',
    amount: 4,
    text: 'Rival starts with 4 extra life',
  },
  {
    id: 'empty-pockets',
    name: 'Empty Pockets',
    good: false,
    axis: 'playerHand',
    amount: -1,
    text: '-1 opening card',
  },
  {
    id: 'stacked-deal',
    name: 'Stacked Deal',
    good: false,
    axis: 'enemyHand',
    amount: 1,
    text: 'Rival opens with one extra card',
  },
] as const

export type TowerModifier = (typeof TOWER_MODIFIERS)[number]
export type TowerModifierId = TowerModifier['id']

export function rollTowerModifiers(seed: number): TowerModifierId[] {
  const good = TOWER_MODIFIERS.filter((modifier) => modifier.good)
  const first = good[seededHash(seed, 1101) % good.length]!
  const remaining = good.filter((modifier) => modifier.axis !== first.axis)
  const second = remaining[seededHash(seed, 1102) % remaining.length]!
  const bad = TOWER_MODIFIERS.filter(
    (modifier) =>
      !modifier.good &&
      modifier.axis !== first.axis &&
      modifier.axis !== second.axis,
  )
  return [first.id, second.id, bad[seededHash(seed, 1103) % bad.length]!.id]
}

export interface TowerRun {
  /** Unversioned runs predate starting modifiers. */
  version?: 2 | 3
  currency?: number
  modifiers?: TowerModifierId[]
  seed: number
  floor: number
  deck: AllianceDeck
  phase: TowerPhase
  chosen: TowerRoute | null
  scars: number
  guard: number
  relics: string[]
  /** Number of cleared fights, never wallet currency. */
  sparks: number
}
export interface TowerMeta {
  runs: number
  bestFloor: number
  cinders: number
  cards: string[]
}
export interface TowerSave {
  run: TowerRun | null
  meta: TowerMeta
}
export function freshTower(): TowerSave {
  return { run: null, meta: { runs: 0, bestFloor: 0, cinders: 0, cards: [] } }
}

const HAZARD_REWARDS: Record<TowerHazard, string> = {
  snare: 'Rival starts with reinforced boss life',
  riot: 'A louder rival awaits',
  rest: 'Restore some starting boss life',
  vault: 'Claim a reusable ward after victory',
}

// A chosen Tower fight is persisted verbatim. Accept the exact old four-scene
// route vocabulary in existing in-progress saves; do not accept arbitrary
// user-controlled display copy as a valid signed-off route.
const LEGACY_ROUTE_COPY: Record<TowerHazard, readonly [string, string]> = {
  snare: [
    'THE NEEDLE GATE',
    'A wire net skims the ceiling. The pit announcer asks who packed the bolt cutters.',
  ],
  riot: [
    'THE SHATTERED STANDS',
    'Spectators throw fireworks onto a board nobody remembers building.',
  ],
  rest: [
    'THE PATCHWORK CLINIC',
    'The nurse can stabilize the crew, but the debt collectors are coming up the stairs.',
  ],
  vault: [
    'THE BRASS VAULT',
    'A tempting lockbox sits in the only safe-looking corridor. It is definitely not empty.',
  ],
}

export function towerRoutes(run: TowerRun): [TowerRoute, TowerRoute] | null {
  if (run.phase !== 'route' || run.floor >= TOWER_FLOORS) return null
  const ids = TEAMS.map((team) => team.id)
  const hazards: TowerHazard[] = ['snare', 'riot', 'rest', 'vault']
  const pick = (index: number): TowerRoute => {
    const roll = seededHash(run.seed, run.floor, 881)
    const firstHazard = (run.floor + (roll % hazards.length)) % hazards.length
    const hazard =
      run.floor === TOWER_FLOORS - 1
        ? 'riot'
        : hazards[(firstHazard + index * (1 + (roll % 2))) % hazards.length]!
    const reward = HAZARD_REWARDS[hazard]
    const beat = TOWER_BEATS[run.floor]!
    const route = beat.routes[index]!
    const foe = ids[(run.floor + (roll % ids.length) + index) % ids.length]!
    return {
      id: String(run.floor) + ':' + index,
      title:
        run.floor === TOWER_FLOORS - 1
          ? 'THE GRAND PIT · ' + foe.toUpperCase()
          : route.title,
      scene: `${beat.setting} ${route.scene}`,
      hazard,
      foe,
      reward,
    }
  }
  return [pick(0), pick(1)]
}

/** Tower-only legacy cards never enter the server-owned reward inventory.
 * A new eligible card replaces the last Alliance slot for this run.
 */
export function towerDeckWithLegacy(
  deck: AllianceDeck,
  meta: TowerMeta,
): AllianceDeck {
  const unlocked = [...meta.cards].reverse().find((id) => {
    const card = CARDS.find((entry) => entry.id === id)
    return (
      card &&
      !deck.cards.includes(id) &&
      (card.team === deck.general ||
        card.team === deck.ally ||
        card.team === 'mercenary')
    )
  })
  return unlocked
    ? { ...deck, cards: [...deck.cards.slice(0, -1), unlocked] }
    : { ...deck, cards: [...deck.cards] }
}

export function startTower(
  deck: AllianceDeck,
  seed: number,
  meta: TowerMeta = freshTower().meta,
): TowerRun {
  if (allianceProblems(deck).length)
    throw new Error('Build a legal ' + ALLIANCE_DECK_SIZE + '-card Alliance.')
  return {
    version: 3,
    currency: 0,
    modifiers: rollTowerModifiers(seed >>> 0),
    seed: seed >>> 0,
    floor: 0,
    deck: towerDeckWithLegacy(deck, meta),
    phase: 'route',
    chosen: null,
    scars: 0,
    guard: Math.min(6, Math.floor(meta.cinders / 12)),
    relics: [],
    sparks: 0,
  }
}

export function validTowerDeck(raw: unknown): raw is AllianceDeck {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false
  const deck = raw as AllianceDeck
  return (
    Array.isArray(deck.cards) &&
    deck.cards.length >= TOWER_MIN_DECK &&
    deck.cards.length <= TOWER_MAX_DECK &&
    deck.cards.every((id) => typeof id === 'string') &&
    allianceProblems(deck).every(
      (problem) =>
        problem === 'Requires exactly ' + ALLIANCE_DECK_SIZE + ' cards',
    )
  )
}

export function towerDraftCards(run: TowerRun): (typeof CARDS)[number][] {
  if (run.phase !== 'draft' || run.deck.cards.length >= TOWER_MAX_DECK)
    return []
  const pool = CARDS.filter(
    (card) =>
      (card.team === run.deck.general ||
        card.team === run.deck.ally ||
        card.team === 'mercenary') &&
      !run.deck.cards.includes(card.id),
  )
  const chosen: (typeof CARDS)[number][] = []
  for (let index = 0; index < 3 && pool.length; index++) {
    const at = seededHash(run.seed, run.floor, 1501, index) % pool.length
    chosen.push(pool.splice(at, 1)[0]!)
  }
  return chosen
}

export function resolveTowerDraft(
  run: TowerRun,
  cardId: string | null,
): TowerRun {
  if (run.phase !== 'draft') return run
  if (
    cardId !== null &&
    !towerDraftCards(run).some((card) => card.id === cardId)
  )
    return run
  return {
    ...run,
    phase: 'route',
    deck:
      cardId === null
        ? run.deck
        : { ...run.deck, cards: [...run.deck.cards, cardId] },
  }
}

export function chooseTowerRoute(run: TowerRun, id: string): TowerRun {
  const route = towerRoutes(run)?.find((option) => option.id === id)
  return route ? { ...run, phase: 'battle', chosen: route } : run
}

export function towerModifiers(run: TowerRun): TowerModifier[] {
  return (run.modifiers ?? []).flatMap((id) => {
    const modifier = TOWER_MODIFIERS.find((entry) => entry.id === id)
    return modifier ? [modifier] : []
  })
}

function modifierAmount(run: TowerRun, axis: TowerModifier['axis']): number {
  return towerModifiers(run)
    .filter((modifier) => modifier.axis === axis)
    .reduce((sum, modifier) => sum + modifier.amount, 0)
}

export function towerOpeningHand(run: TowerRun): {
  player: number
  enemy: number
} {
  return {
    player: modifierAmount(run, 'playerHand'),
    enemy: modifierAmount(run, 'enemyHand'),
  }
}

/** Temporary difficulty terms. Neither side's life may escape Clash caps. */
export function towerBosses(run: TowerRun): {
  player: number
  enemy: number
} {
  const hazard = run.chosen?.hazard
  return {
    player: Math.max(
      20,
      Math.min(
        60,
        40 -
          run.scars +
          run.guard +
          (hazard === 'rest' ? 6 : 0) +
          modifierAmount(run, 'playerLife'),
      ),
    ),
    enemy: Math.max(
      20,
      Math.min(
        60,
        32 +
          run.floor * 2 +
          (hazard === 'snare' ? 6 : 0) +
          modifierAmount(run, 'enemyLife'),
      ),
    ),
  }
}

export function resolveTowerBattle(
  run: TowerRun,
  result: 'player' | 'enemy' | 'draw',
): TowerRun {
  if (run.phase !== 'battle' || !run.chosen) return run
  if (result !== 'player') return { ...run, phase: 'failed', chosen: null }
  const cleared = run.floor + 1
  const relic =
    run.chosen.hazard === 'vault' && !run.relics.includes('BRASS WARD')
      ? ['BRASS WARD']
      : []
  return {
    ...run,
    floor: cleared,
    sparks: run.sparks + 1 + (run.chosen.hazard === 'riot' ? 1 : 0),
    scars:
      run.chosen.hazard === 'snare'
        ? run.scars + 2
        : Math.max(0, run.scars - (run.chosen.hazard === 'rest' ? 2 : 0)),
    guard: Math.min(8, run.guard + (relic.length ? 2 : 0)),
    relics: [...run.relics, ...relic],
    chosen: null,
    ...(run.version === 3
      ? {
          currency:
            (run.currency ?? 0) + (run.chosen.hazard === 'riot' ? 5 : 3),
        }
      : {}),
    phase:
      cleared >= TOWER_FLOORS
        ? 'complete'
        : run.version === 3
          ? 'draft'
          : 'route',
  }
}

/** Post-run cards are unlocks only for the tower, not account pack inventory. */
export function towerSpoils(
  run: TowerRun,
  meta: TowerMeta,
): [(typeof CARDS)[number], (typeof CARDS)[number]] | null {
  if ((run.phase !== 'failed' && run.phase !== 'complete') || run.floor < 1)
    return null
  const available = CARDS.filter(
    (card) =>
      (card.team === run.deck.general ||
        card.team === run.deck.ally ||
        card.team === 'mercenary') &&
      !MYTHIC_WAVE_IDS.has(card.id) &&
      !meta.cards.includes(card.id),
  )
  if (available.length < 2) return null
  const pick = (items: typeof available, salt: number) =>
    items[seededHash(run.seed, run.floor, meta.runs, salt) % items.length]!
  const rare = available.filter((card) => rarityOf(card) === 'rare')
  const first = pick(run.floor >= 4 && rare.length ? rare : available, 41)
  const second = pick(
    available.filter((card) => card.id !== first.id),
    47,
  )
  return [first, second]
}

export function claimTowerSpoil(save: TowerSave, cardId: string): TowerSave {
  const run = save.run
  if (!run || !towerSpoils(run, save.meta)?.some((card) => card.id === cardId))
    return save
  return {
    run: null,
    meta: {
      runs: save.meta.runs + 1,
      bestFloor: Math.max(save.meta.bestFloor, run.floor),
      cinders: save.meta.cinders + run.sparks,
      cards: [...save.meta.cards, cardId],
    },
  }
}

/** Strictly validate story-save snapshots. Tower state must not enter the
 * authenticated wallet, packs, PvP or rewarded CPU transcript ledger.
 */
export function validTowerSave(raw: unknown): raw is TowerSave {
  const record = (v: unknown): v is Record<string, unknown> =>
    !!v && typeof v === 'object' && !Array.isArray(v)
  const integer = (n: unknown, max: number): n is number =>
    Number.isSafeInteger(n) && typeof n === 'number' && n >= 0 && n <= max
  if (!record(raw) || !record(raw.meta)) return false
  const meta = raw.meta
  if (
    !integer(meta.runs, 1000000) ||
    !integer(meta.bestFloor, TOWER_FLOORS) ||
    !integer(meta.cinders, 1000000) ||
    !Array.isArray(meta.cards) ||
    meta.cards.length > CARDS.length ||
    new Set(meta.cards).size !== meta.cards.length ||
    !meta.cards.every(
      (id: unknown) =>
        typeof id === 'string' && CARDS.some((card) => card.id === id),
    )
  )
    return false
  if (raw.run === null) return true
  if (!record(raw.run)) return false
  const run = raw.run
  if (
    !integer(run.seed, 4294967295) ||
    (run.version === undefined
      ? run.modifiers !== undefined
      : (run.version !== 2 && run.version !== 3) ||
        !Array.isArray(run.modifiers) ||
        JSON.stringify(run.modifiers) !==
          JSON.stringify(rollTowerModifiers(run.seed as number))) ||
    !integer(run.floor, TOWER_FLOORS) ||
    (run.version === 3
      ? !validTowerDeck(run.deck) || !integer(run.currency, 1000000)
      : !validAllianceDeck(run.deck) || run.currency !== undefined) ||
    !['route', 'battle', 'draft', 'failed', 'complete'].includes(
      run.phase as string,
    ) ||
    (run.phase === 'draft' &&
      (run.version !== 3 || run.floor === 0 || run.floor >= TOWER_FLOORS)) ||
    !integer(run.scars, 1000) ||
    !integer(run.guard, 8) ||
    !integer(run.sparks, 1000) ||
    !Array.isArray(run.relics) ||
    run.relics.length > 1 ||
    !run.relics.every((id: unknown) => id === 'BRASS WARD') ||
    (run.phase === 'complete' && run.floor !== TOWER_FLOORS) ||
    (run.phase === 'route' && run.floor >= TOWER_FLOORS)
  )
    return false
  if (run.phase === 'battle') {
    if (!record(run.chosen)) return false
    const routes = towerRoutes({
      ...(run as unknown as TowerRun),
      chosen: null,
      phase: 'route',
    })
    return !!routes?.some((route) => {
      if (JSON.stringify(route) === JSON.stringify(run.chosen)) return true
      const [title, scene] = LEGACY_ROUTE_COPY[route.hazard]
      const previous = {
        ...route,
        title: run.floor === TOWER_FLOORS - 1 ? route.title : title,
        scene,
      }
      return JSON.stringify(previous) === JSON.stringify(run.chosen)
    })
  }
  return run.chosen === null
}

/** A floor-zero defeat earns no collectible card. No zero-cost reward farming. */
export function leaveEmptyTower(save: TowerSave): TowerSave {
  if (!save.run || save.run.phase !== 'failed' || save.run.floor !== 0)
    return save
  return {
    run: null,
    meta: { ...save.meta, runs: save.meta.runs + 1 },
  }
}
