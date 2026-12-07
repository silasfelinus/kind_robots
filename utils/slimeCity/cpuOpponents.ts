// CPU OPPONENTS. Silas, 2026-12-07 PT (VS, iPad): "We should be able to choose
// the deck we fight against. That said, it would be nice to have some optional
// vs decks to fight against. Non playable, but should pull from the pool of
// available cards, with some sort of smart sorting percentage range of
// 2play/1play, fighters versus gear."
//
// The catalog holds every crew's starter deck plus STREET DECKS: CPU-only
// decks dealt from a crew's whole card pool and the mercenaries. Each street
// archetype names a band for its fighter share and its two-play share (only
// fighters cost two plays; spells, traps and gear always cost one), and the
// deck is built to the middle of both bands. Everything here is a pure
// function of the card list, so the server rebuilds the same deck to replay a
// reward match.
import type { ClashOptions } from './clash'
import { CLASH_DECK_SIZE, clashDeck, clashPlayCost } from './clash'
import { CARDS, TEAMS, type Card, type TeamId } from './prototypes'
import { rarityOf } from './progression'

export type CpuArchetypeId = 'brawlers' | 'swarm' | 'heavies' | 'schemers'
export interface CpuArchetype {
  id: CpuArchetypeId
  name: string
  /** One line for the picker. */
  blurb: string
  /** Share of the deck that is fighters, [low, high]. */
  fighters: readonly [number, number]
  /** Share of the deck that costs two plays, [low, high]. */
  twoPlay: readonly [number, number]
  /** Most mercenaries the deck hires. */
  mercenaries: number
}
/**
 * The bands sit around the starters (65-80% fighters, 15-30% two-play) and
 * push one way each: wide and cheap, big and slow, or trick-heavy.
 */
export const CPU_ARCHETYPES: readonly CpuArchetype[] = [
  {
    id: 'brawlers',
    name: 'BRAWLERS',
    blurb: 'A straight street fight: mostly fighters, a few heavies.',
    fighters: [0.65, 0.75],
    twoPlay: [0.15, 0.25],
    mercenaries: 4,
  },
  {
    id: 'swarm',
    name: 'SWARM',
    blurb: 'Wide and cheap: one-play fighters in every alley.',
    fighters: [0.75, 0.85],
    twoPlay: [0, 0.1],
    mercenaries: 5,
  },
  {
    id: 'heavies',
    name: 'HEAVIES',
    blurb: 'Slow and huge: a third of the deck costs two plays.',
    fighters: [0.65, 0.75],
    twoPlay: [0.3, 0.4],
    mercenaries: 6,
  },
  {
    id: 'schemers',
    name: 'SCHEMERS',
    blurb: 'Tricks first: half the deck is spells, traps and gear.',
    fighters: [0.5, 0.6],
    twoPlay: [0.1, 0.2],
    mercenaries: 5,
  },
]

/** A deck the CPU fields. `ally` is set only for a two-crew deck. */
export interface CpuFoeDeck {
  /** starter:<crew>, street:<crew>:<archetype> or library:<saved deck id>. */
  id: string
  name: string
  team: TeamId
  ally: TeamId | null
  cards: string[]
}
export interface CpuOpponent extends CpuFoeDeck {
  kind: 'starter' | 'street'
  archetype?: CpuArchetypeId
}

/** Fighters and two-play cards in a deck. */
export function cpuDeckShape(cards: readonly string[]): {
  size: number
  fighters: number
  twoPlay: number
} {
  const known = cards
    .map((id) => CARDS.find((card) => card.id === id))
    .filter((card): card is Card => !!card)
  return {
    size: known.length,
    fighters: known.filter((card) => card.kind === 'creature').length,
    twoPlay: known.filter((card) => clashPlayCost(card) === 2).length,
  }
}

/** Small seeded generator (mulberry32) keyed by a string. */
function rngFor(key: string): () => number {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}
/**
 * Which of a few seeded deals each street deck uses: the one that played
 * closest to even against the six starters in a CPU-vs-CPU sweep
 * (utils/scripts/slimeCityStreetDecks.ts), so no street deck is a pushover
 * or a wall. Missing entries use deal 0.
 */
// Picked 2026-12-07 from 16 deals each, 120 games per deal (12 seeds, both
// seats, five rival starters).
export const STREET_DEALS: Partial<Record<string, number>> = {
  'bloodfairies:brawlers': 9,
  'bloodfairies:swarm': 10,
  'bloodfairies:heavies': 4,
  'bloodfairies:schemers': 7,
  'catgirls:brawlers': 14,
  'catgirls:swarm': 8,
  'catgirls:heavies': 14,
  'catgirls:schemers': 11,
  'exchange:brawlers': 13,
  'exchange:swarm': 11,
  'exchange:heavies': 12,
  'exchange:schemers': 7,
  'ironjaw:brawlers': 3,
  'ironjaw:swarm': 12,
  'ironjaw:heavies': 9,
  'ironjaw:schemers': 7,
  'riot:brawlers': 12,
  'riot:swarm': 7,
  'riot:heavies': 5,
  'riot:schemers': 8,
  'undertow:brawlers': 3,
  'undertow:swarm': 8,
  'undertow:heavies': 15,
  'undertow:schemers': 15,
}
const middle = ([low, high]: readonly [number, number]) =>
  Math.round(((low + high) / 2) * CLASH_DECK_SIZE)

/**
 * A street deck: `team`'s cards and mercenaries, dealt to the middle of the
 * archetype's fighter and two-play bands. Crew cards come first (three picks
 * in four while the mercenary cap allows), at most one mythic, and the picks
 * are shuffled by crew and archetype so each deck has its own cards.
 */
export function streetDeck(
  team: TeamId,
  archetype: CpuArchetype,
  salt = STREET_DEALS[team + ':' + archetype.id] ?? 0,
): string[] {
  const rng = rngFor(team + ':' + archetype.id + (salt ? ':' + salt : ''))
  const fighters = middle(archetype.fighters)
  const twoPlay = Math.min(fighters, middle(archetype.twoPlay))
  const crew = CARDS.filter((card) => card.team === team)
  const mercs = CARDS.filter((card) => card.team === 'mercenary')
  const kinds = [
    {
      count: twoPlay,
      fits: (c: Card) => c.kind === 'creature' && clashPlayCost(c) === 2,
    },
    {
      count: fighters - twoPlay,
      fits: (c: Card) => c.kind === 'creature' && clashPlayCost(c) === 1,
    },
    {
      count: CLASH_DECK_SIZE - fighters,
      fits: (c: Card) => c.kind !== 'creature',
    },
  ]
  const picked: Card[] = []
  let hired = 0
  let mythics = 0
  const allowed = (card: Card) =>
    !picked.includes(card) && (rarityOf(card) !== 'mythic' || mythics < 1)
  const take = (card: Card) => {
    picked.push(card)
    if (card.team === 'mercenary') hired++
    if (rarityOf(card) === 'mythic') mythics++
  }
  for (const kind of kinds) {
    const own = shuffled(crew.filter(kind.fits), rng)
    const hire = shuffled(mercs.filter(kind.fits), rng)
    for (let n = 0; n < kind.count; n++) {
      const preferMerc = hired < archetype.mercenaries && rng() < 0.25
      const next =
        (preferMerc ? hire.find(allowed) : own.find(allowed)) ??
        own.find(allowed) ??
        (hired < archetype.mercenaries ? hire.find(allowed) : undefined) ??
        hire.find(allowed)
      if (next) take(next)
    }
  }
  // A thin pool tops up from anything legal so the deck is always 20.
  for (const card of shuffled([...crew, ...mercs], rng)) {
    if (picked.length >= CLASH_DECK_SIZE) break
    if (allowed(card)) take(card)
  }
  return picked.map((card) => card.id)
}

let catalog: CpuOpponent[] | null = null
/** Every crew's starter, then its street decks, crew by crew. */
export function cpuOpponents(): CpuOpponent[] {
  catalog ??= TEAMS.flatMap((team) => [
    {
      id: 'starter:' + team.id,
      name: team.name + ' · STARTER',
      kind: 'starter' as const,
      team: team.id,
      ally: null,
      cards: clashDeck(team.id),
    },
    ...CPU_ARCHETYPES.map((archetype) => ({
      id: 'street:' + team.id + ':' + archetype.id,
      name: team.name + ' · ' + archetype.name,
      kind: 'street' as const,
      archetype: archetype.id,
      team: team.id,
      ally: null,
      cards: streetDeck(team.id, archetype),
    })),
  ])
  return catalog
}
/** A catalog opponent by id, or null. */
export function cpuOpponent(id: unknown): CpuOpponent | null {
  return typeof id === 'string'
    ? (cpuOpponents().find((entry) => entry.id === id) ?? null)
    : null
}

/**
 * createClash options for a match against a chosen CPU deck: both decks
 * dealt as given, each seat keeping its own second crew (if any). The server
 * replay and the device build the opening with this same function.
 */
export function cpuFoeOptions(
  player: { cards: readonly string[]; ally: TeamId | null },
  foe: Pick<CpuFoeDeck, 'cards' | 'ally'>,
): Pick<ClashOptions, 'decks' | 'seatAllies'> {
  return {
    decks: { player: [...player.cards], enemy: [...foe.cards] },
    ...(player.ally || foe.ally
      ? { seatAllies: { player: player.ally, enemy: foe.ally } }
      : {}),
  }
}
