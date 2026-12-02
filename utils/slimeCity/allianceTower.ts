// CLASH ALLIANCE TOWER: a repeatable twelve-floor run, distinct from the
// five-chapter, one-faction Story campaigns. Pure state, deterministic choices.
import {
  ALLIANCE_DECK_SIZE,
  STARTER_MATCHUPS,
  soloStarter,
  allianceProblems,
  validAllianceDeck,
  type AllianceDeck,
} from './alliance'
import { CARDS, TEAMS, seededHash, type TeamId } from './prototypes'
import { PACK_WAVE_IDS } from './mythicCards'
import {
  rarityOf,
  TOWER_STARTER_CINDERS,
  towerStarterMissionTeam,
} from './progression'
import { TOWER_BEATS } from './towerBeats'
import {
  towerAuthoredScene,
  towerStory,
  towerDeckScene,
} from './towerEncounters'

export const TOWER_FLOORS = 12
export type TowerPhase =
  'route' | 'battle' | 'draft' | 'encounter' | 'failed' | 'complete'
export type TowerNodeKind =
  | 'battle'
  | 'merchant'
  | 'destroyer'
  | 'clinic'
  | 'modifier'
  | 'boss'
  | 'narrative'
  | 'gift'
  | 'upgrade'
export interface TowerVisit {
  route: string
  action: string
  result: string
}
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
  kind?: TowerNodeKind
  encounterKey?: string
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

export const TOWER_VICTORY_RELICS = [
  {
    id: 'shredders-blessing',
    name: "The Shredder's Blessing",
    text: 'Remove three starting cards.',
    count: 3,
  },
  {
    id: 'double-exposure',
    name: 'Double Exposure',
    text: 'Two chosen cards start each battle at level 2.',
    count: 2,
  },
  {
    id: 'brass-ward',
    name: 'Brass Ward',
    text: '+3 starting boss life.',
    count: 0,
  },
  {
    id: 'stitch-kit',
    name: 'Stitch Kit',
    text: 'Recover two scars per victory.',
    count: 0,
  },
  {
    id: 'loaded-draw',
    name: 'Loaded Draw',
    text: '+1 opening card in each battle.',
    count: 0,
  },
] as const
export type TowerRelicId = (typeof TOWER_VICTORY_RELICS)[number]['id']
const isRelic = (id: unknown): id is TowerRelicId =>
  TOWER_VICTORY_RELICS.some((relic) => relic.id === id)

export interface TowerRun {
  /** Unversioned runs predate starting modifiers. */
  version?: 2 | 3
  currency?: number
  path?: TowerVisit[]
  authoredEncounters?: true
  modifiers?: TowerModifierId[]
  equippedRelic?: TowerRelicId
  relicCards?: string[]
  levelTwoCards?: string[]
  victoryRelicAwarded?: TowerRelicId | null
  starterFaction?: TeamId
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
  victoryRelics?: TowerRelicId[]
  starterVictories?: TeamId[]
  starterClaims?: TeamId[]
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

const NODE_PAIRS: readonly (readonly [TowerNodeKind, TowerNodeKind])[] = [
  ['battle', 'battle'],
  ['merchant', 'destroyer'],
  ['clinic', 'modifier'],
  ['battle', 'battle'],
  ['destroyer', 'merchant'],
  ['modifier', 'clinic'],
  ['battle', 'battle'],
  ['merchant', 'destroyer'],
  ['clinic', 'modifier'],
  ['battle', 'battle'],
  ['battle', 'merchant'],
  ['boss', 'boss'],
]
const AUTHORED_NODE_PAIRS: readonly (readonly [
  TowerNodeKind,
  TowerNodeKind,
])[] = [
  ['battle', 'battle'],
  ['merchant', 'gift'],
  ['narrative', 'narrative'],
  ['battle', 'battle'],
  ['destroyer', 'upgrade'],
  ['narrative', 'narrative'],
  ['battle', 'battle'],
  ['clinic', 'modifier'],
  ['narrative', 'narrative'],
  ['battle', 'battle'],
  ['battle', 'merchant'],
  ['boss', 'boss'],
]
const NODE_COPY = {
  merchant: [
    'The Scrap Bazaar',
    'Three salvaged cards are for sale. Spend only run Scrap.',
    'Buy one card for 3 Scrap or decline',
  ],
  destroyer: [
    'The Jaw Crusher',
    'An industrial shredder rattles hungrily. Its operator takes Scrap.',
    'Remove one card for 1 Scrap or decline',
  ],
  clinic: [
    'The Patchwork Clinic',
    'A back-alley medic offers a quick stitch or a costly full treatment.',
    'Recover scars or spend Scrap for guard',
  ],
  modifier: [
    'The Gutter Oracle',
    'An oracle offers a protective graft in exchange for a painful debt.',
    'Trade scars for guard or leave',
  ],
} as const

export function towerNodeKind(route: TowerRoute): TowerNodeKind {
  return route.kind ?? 'battle'
}
export function towerIsFight(route: TowerRoute): boolean {
  return towerNodeKind(route) === 'battle' || towerNodeKind(route) === 'boss'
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
    const pair = (run.authoredEncounters ? AUTHORED_NODE_PAIRS : NODE_PAIRS)[
      run.floor
    ]!
    const kind = run.path ? pair[(index + (roll % 2)) % 2]! : undefined
    const authored =
      run.authoredEncounters && kind
        ? towerAuthoredScene(run.seed, run.floor, index, kind)
        : undefined
    const copy = authored
      ? [authored.title, authored.scene, authored.reward]
      : kind &&
          (kind === 'merchant' ||
            kind === 'destroyer' ||
            kind === 'clinic' ||
            kind === 'modifier')
        ? NODE_COPY[kind]
        : undefined
    return {
      id: String(run.floor) + ':' + index,
      ...(kind ? { kind } : {}),
      ...(authored ? { encounterKey: authored.key } : {}),
      title:
        run.floor === TOWER_FLOORS - 1
          ? 'THE GRAND PIT · ' + foe.toUpperCase()
          : (copy?.[0] ?? route.title),
      scene: copy
        ? `${beat.setting} ${copy[1]}`
        : `${beat.setting} ${route.scene}`,
      hazard,
      foe,
      reward: copy?.[2] ?? reward,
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

export function towerFactionStarter(team: TeamId): AllianceDeck {
  const pair = STARTER_MATCHUPS.find(([general]) => general === team)
  if (!pair) throw new Error('Unknown faction starter.')
  return { general: team, ally: pair[1], cards: soloStarter(team) }
}

export function towerStartingDeck(
  deck: AllianceDeck,
  meta: TowerMeta,
  starter?: TeamId,
): AllianceDeck {
  return starter
    ? towerFactionStarter(starter)
    : towerDeckWithLegacy(deck, meta)
}

export function claimTowerStarterMission(
  save: TowerSave,
  id: string,
): TowerSave {
  const team = towerStarterMissionTeam(id)
  if (
    !team ||
    !save.meta.starterVictories?.includes(team) ||
    save.meta.starterClaims?.includes(team)
  )
    return save
  return {
    ...save,
    meta: {
      ...save.meta,
      starterClaims: [...(save.meta.starterClaims ?? []), team],
      cinders: Math.min(1000000, save.meta.cinders + TOWER_STARTER_CINDERS),
    },
  }
}

export function towerRelicSelectionValid(
  deck: AllianceDeck,
  meta: TowerMeta,
  relic: TowerRelicId | undefined,
  cards: readonly string[],
): boolean {
  if (!relic) return cards.length === 0
  const definition = TOWER_VICTORY_RELICS.find((entry) => entry.id === relic)
  return (
    !!definition &&
    !!meta.victoryRelics?.includes(relic) &&
    cards.length === definition.count &&
    new Set(cards).size === cards.length &&
    cards.every((id) => deck.cards.includes(id)) &&
    (relic !== 'shredders-blessing' ||
      deck.cards.length - cards.length >= TOWER_MIN_DECK)
  )
}

export function towerLevelTwoCards(run: TowerRun): string[] {
  return (run.levelTwoCards ?? []).filter((id) => run.deck.cards.includes(id))
}

export function removeTowerCards(
  run: TowerRun,
  ids: readonly string[],
): TowerRun {
  if (
    !ids.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !run.deck.cards.includes(id)) ||
    run.deck.cards.length - ids.length < TOWER_MIN_DECK
  )
    return run
  return {
    ...run,
    deck: {
      ...run.deck,
      cards: run.deck.cards.filter((id) => !ids.includes(id)),
    },
    ...(run.levelTwoCards
      ? { levelTwoCards: run.levelTwoCards.filter((id) => !ids.includes(id)) }
      : {}),
  }
}

export function startTower(
  deck: AllianceDeck,
  seed: number,
  meta: TowerMeta = freshTower().meta,
  relic?: TowerRelicId,
  cards: readonly string[] = [],
  branching = false,
  starter?: TeamId,
): TowerRun {
  if (allianceProblems(deck).length)
    throw new Error('Build a legal ' + ALLIANCE_DECK_SIZE + '-card Alliance.')
  const startingDeck = towerStartingDeck(deck, meta, starter)
  const canonical = towerFactionStarter(startingDeck.general)
  const starterFaction =
    startingDeck.ally === canonical.ally &&
    startingDeck.cards.length === canonical.cards.length &&
    canonical.cards.every((id) => startingDeck.cards.includes(id))
      ? startingDeck.general
      : undefined
  if (!towerRelicSelectionValid(startingDeck, meta, relic, cards))
    throw new Error('Choose an unlocked relic and its required cards.')
  const preparedDeck =
    relic === 'shredders-blessing'
      ? {
          ...startingDeck,
          cards: startingDeck.cards.filter((id) => !cards.includes(id)),
        }
      : startingDeck
  return {
    version: 3,
    currency: 0,
    ...(branching
      ? {
          path: [],
          authoredEncounters: true,
          ...(starterFaction ? { starterFaction } : {}),
        }
      : {}),
    modifiers: rollTowerModifiers(seed >>> 0),
    seed: seed >>> 0,
    floor: 0,
    deck: preparedDeck,
    ...(relic ? { equippedRelic: relic, relicCards: [...cards] } : {}),
    ...(relic === 'double-exposure' ? { levelTwoCards: [...cards] } : {}),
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
  return route
    ? {
        ...run,
        phase: towerIsFight(route) ? 'battle' : 'encounter',
        chosen: route,
      }
    : run
}

export interface TowerEncounterChoice {
  id: string
  label: string
  chip: string
  cardId?: string
  disabled?: boolean
  action:
    | 'buy'
    | 'remove'
    | 'rest'
    | 'treatment'
    | 'graft'
    | 'skip'
    | 'upgrade'
    | 'story'
  cost: number
  gain?: number
  scars?: number
  guard?: number
  result?: string
}

export function towerEncounterChoices(run: TowerRun): TowerEncounterChoice[] {
  if (run.phase !== 'encounter' || !run.chosen) return []
  const prefix = run.chosen.id + ':'
  const scrap = run.currency ?? 0
  const kind = towerNodeKind(run.chosen)
  const choices: TowerEncounterChoice[] = []
  const scene = towerDeckScene(run.chosen.encounterKey)
  const story = towerStory(run.chosen.encounterKey)
  if (kind === 'narrative' && story) {
    return story.actions.map((action, index) => ({
      ...action,
      id: prefix + 'story-' + index,
      action: 'story',
      disabled: scrap < action.cost,
    }))
  }
  if (kind === 'merchant' || kind === 'gift') {
    const cost = scene?.cost ?? 3
    for (const card of towerDraftCards({ ...run, phase: 'draft' }).slice(
      0,
      scene?.count ?? 3,
    )) {
      choices.push({
        id: prefix + card.id,
        label: card.name,
        chip: cost ? cost + ' Scrap' : 'Free gift',
        cardId: card.id,
        action: 'buy',
        cost,
        disabled: scrap < cost,
      })
    }
  } else if (kind === 'destroyer' || kind === 'upgrade') {
    const cost = scene?.cost ?? 1
    const pool =
      kind === 'upgrade'
        ? run.deck.cards.filter((id) => !towerLevelTwoCards(run).includes(id))
        : [...run.deck.cards]
    for (let i = 0; i < 3 && pool.length; i++) {
      const id = pool.splice(
        seededHash(run.seed, run.floor, 1641, i) % pool.length,
        1,
      )[0]!
      choices.push({
        id: prefix + id,
        label: CARDS.find((card) => card.id === id)!.name,
        chip:
          (kind === 'upgrade' ? 'Level 2' : 'Destroy') +
          ' · ' +
          cost +
          ' Scrap',
        cardId: id,
        action: kind === 'upgrade' ? 'upgrade' : 'remove',
        cost,
        disabled:
          scrap < cost ||
          (kind === 'destroyer' && run.deck.cards.length <= TOWER_MIN_DECK),
      })
    }
  } else if (kind === 'clinic') {
    choices.push(
      {
        id: prefix + 'rest',
        label: 'Quick stitch',
        chip: 'Heal 3 scars',
        action: 'rest',
        cost: 0,
      },
      {
        id: prefix + 'treatment',
        label: 'Reinforced stitches',
        chip: 'Heal 5 scars · +1 guard · 2 Scrap',
        action: 'treatment',
        cost: 2,
        disabled: scrap < 2,
      },
    )
  } else if (kind === 'modifier') {
    choices.push({
      id: prefix + 'graft',
      label: 'Take the graft',
      chip: '+3 guard · +1 scar',
      action: 'graft',
      cost: 0,
      disabled: run.guard > 5,
    })
  }
  choices.push({
    id: prefix + 'skip',
    label: 'Walk away',
    chip: 'No change',
    action: 'skip',
    cost: 0,
  })
  return choices
}

export function resolveTowerEncounter(run: TowerRun, id: string): TowerRun {
  if (!run.path || !run.chosen || run.phase !== 'encounter') return run
  const choice = towerEncounterChoices(run).find((entry) => entry.id === id)
  if (!choice || choice.disabled) return run
  let next = {
    ...run,
    currency: Math.min(
      1000000,
      (run.currency ?? 0) - choice.cost + (choice.gain ?? 0),
    ),
  }
  if (choice.action === 'buy' && choice.cardId)
    next = {
      ...next,
      deck: { ...next.deck, cards: [...next.deck.cards, choice.cardId] },
    }
  if (choice.action === 'remove' && choice.cardId)
    next = {
      ...removeTowerCards(next, [choice.cardId]),
      currency: next.currency,
    }
  if (choice.action === 'upgrade' && choice.cardId)
    next.levelTwoCards = [...towerLevelTwoCards(run), choice.cardId]
  if (choice.action === 'story') {
    next.scars = Math.max(0, Math.min(1000, run.scars + (choice.scars ?? 0)))
    next.guard = Math.max(0, Math.min(8, run.guard + (choice.guard ?? 0)))
  }
  if (choice.action === 'rest') next.scars = Math.max(0, next.scars - 3)
  if (choice.action === 'treatment') {
    next.scars = Math.max(0, next.scars - 5)
    next.guard = Math.min(8, next.guard + 1)
  }
  if (choice.action === 'graft') {
    next.guard += 3
    next.scars += 1
  }
  return {
    ...next,
    floor: run.floor + 1,
    phase: 'route',
    chosen: null,
    path: [
      ...run.path,
      {
        route: run.chosen.id,
        action: choice.id,
        result: choice.result
          ? choice.result +
            ' · ' +
            (next.currency - (run.currency ?? 0)) +
            ' Scrap · ' +
            (next.scars - run.scars) +
            ' scars · ' +
            (next.guard - run.guard) +
            ' guard'
          : choice.label + ' · ' + choice.chip,
      },
    ],
  }
}

export function towerMap(run: TowerRun): TowerRoute[][] {
  return Array.from(
    { length: TOWER_FLOORS },
    (_, floor) =>
      towerRoutes({ ...run, floor, phase: 'route', chosen: null }) ?? [],
  )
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
    player:
      modifierAmount(run, 'playerHand') +
      (run.equippedRelic === 'loaded-draw' ? 1 : 0),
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
          (run.equippedRelic === 'brass-ward' ? 3 : 0) +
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
    ...(run.path
      ? {
          path: [
            ...run.path,
            { route: run.chosen.id, action: 'victory', result: 'Battle won' },
          ],
        }
      : {}),
    sparks: run.sparks + 1 + (run.chosen.hazard === 'riot' ? 1 : 0),
    scars: Math.max(
      0,
      run.scars +
        (run.chosen.hazard === 'snare'
          ? 2
          : run.chosen.hazard === 'rest'
            ? -2
            : 0) -
        (run.equippedRelic === 'stitch-kit' ? 2 : 0),
    ),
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

export function awardTowerVictory(save: TowerSave): TowerSave {
  const run = save.run
  if (
    !run ||
    run.phase !== 'complete' ||
    run.floor !== TOWER_FLOORS ||
    run.victoryRelicAwarded !== undefined
  )
    return save
  const starterVictories = save.meta.starterVictories ?? []
  const meta =
    run.starterFaction && !starterVictories.includes(run.starterFaction)
      ? {
          ...save.meta,
          starterVictories: [...starterVictories, run.starterFaction],
        }
      : save.meta
  const owned = meta.victoryRelics ?? []
  const pool = TOWER_VICTORY_RELICS.filter((relic) => !owned.includes(relic.id))
  const awarded = pool.length
    ? pool[seededHash(run.seed, 1901) % pool.length]!.id
    : null
  return {
    run: { ...run, victoryRelicAwarded: awarded },
    meta: awarded ? { ...meta, victoryRelics: [...owned, awarded] } : meta,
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
      !PACK_WAVE_IDS.has(card.id) &&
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
  const { meta } = awardTowerVictory(save)
  return {
    run: null,
    meta: {
      ...meta,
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
  if (
    meta.victoryRelics !== undefined &&
    (!Array.isArray(meta.victoryRelics) ||
      new Set(meta.victoryRelics).size !== meta.victoryRelics.length ||
      !meta.victoryRelics.every(isRelic))
  )
    return false
  const validTeams = (value: unknown): value is TeamId[] =>
    Array.isArray(value) &&
    new Set(value).size === value.length &&
    value.every((id) => TEAMS.some((team) => team.id === id))
  if (meta.starterVictories !== undefined && !validTeams(meta.starterVictories))
    return false
  if (
    meta.starterClaims !== undefined &&
    (!validTeams(meta.starterClaims) ||
      !validTeams(meta.starterVictories) ||
      meta.starterClaims.some(
        (id) => !(meta.starterVictories as TeamId[]).includes(id),
      ))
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
    !['route', 'battle', 'draft', 'encounter', 'failed', 'complete'].includes(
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
  if (
    run.authoredEncounters !== undefined &&
    (run.authoredEncounters !== true || !Array.isArray(run.path))
  )
    return false
  if (run.path !== undefined) {
    if (
      run.version !== 3 ||
      !Array.isArray(run.path) ||
      run.path.length !== run.floor ||
      !run.path.every(
        (visit, index) =>
          record(visit) &&
          [index + ':0', index + ':1'].includes(visit.route as string) &&
          typeof visit.action === 'string' &&
          typeof visit.result === 'string' &&
          visit.result.length <= 200,
      )
    )
      return false
  } else if (run.phase === 'encounter') return false
  const deck = run.deck as AllianceDeck
  if (
    run.starterFaction !== undefined &&
    (run.version !== 3 ||
      run.starterFaction !== deck.general ||
      deck.ally !== towerFactionStarter(deck.general).ally)
  )
    return false
  const owned = (meta.victoryRelics ?? []) as TowerRelicId[]
  if (run.equippedRelic !== undefined) {
    if (!isRelic(run.equippedRelic) || !owned.includes(run.equippedRelic))
      return false
    const definition = TOWER_VICTORY_RELICS.find(
      (entry) => entry.id === run.equippedRelic,
    )!
    if (
      !Array.isArray(run.relicCards) ||
      run.relicCards.length !== definition.count ||
      new Set(run.relicCards).size !== run.relicCards.length ||
      !run.relicCards.every((id) =>
        CARDS.some(
          (card) =>
            card.id === id &&
            (card.team === deck.general ||
              card.team === deck.ally ||
              card.team === 'mercenary'),
        ),
      )
    )
      return false
  } else if (run.relicCards !== undefined) return false
  if (
    run.levelTwoCards !== undefined &&
    (!Array.isArray(run.levelTwoCards) ||
      new Set(run.levelTwoCards).size !== run.levelTwoCards.length ||
      !run.levelTwoCards.every((id) => deck.cards.includes(id)))
  )
    return false
  if (
    run.victoryRelicAwarded !== undefined &&
    (run.phase !== 'complete' ||
      (run.victoryRelicAwarded === null
        ? owned.length !== TOWER_VICTORY_RELICS.length
        : !isRelic(run.victoryRelicAwarded) ||
          !owned.includes(run.victoryRelicAwarded)))
  )
    return false
  if (run.phase === 'battle' || run.phase === 'encounter') {
    if (!record(run.chosen)) return false
    const routes = towerRoutes({
      ...(run as unknown as TowerRun),
      chosen: null,
      phase: 'route',
    })
    return !!routes?.some((route) => {
      if ((run.phase === 'battle') !== towerIsFight(route)) return false
      if (JSON.stringify(route) === JSON.stringify(run.chosen)) return true
      if (run.path) return false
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
  const run = save.run
  if (
    !run ||
    (run.phase !== 'failed' && run.phase !== 'complete') ||
    towerSpoils(run, save.meta)
  )
    return save
  const { meta } = awardTowerVictory(save)
  return {
    run: null,
    meta: {
      ...meta,
      runs: meta.runs + 1,
      bestFloor: Math.max(meta.bestFloor, run.floor),
      cinders: meta.cinders + run.sparks,
    },
  }
}
