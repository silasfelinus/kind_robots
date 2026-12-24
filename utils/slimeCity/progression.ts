// Slime City account progression rules. Pure seeded rewards/pack draws used by
// the authenticated server, which exclusively owns wallet and inventory writes.
// The real-money/cash-out path is deliberately absent.
import { FACTION_CAMPAIGNS } from './campaign'
import { MERCENARY_RARE_IDS } from './mercenaryCards'
import { MYTHIC_ANSWER_RARE_IDS, MYTHIC_IDS } from './mythicCards'
import {
  BASE_CARD_IDS,
  BASE_CARD_SET,
  COLLECTION_EDITION,
} from './baseCollection'
import {
  packsOpen,
  unlockedStarterCards,
  unlockWins,
  type UnlockLedger,
} from './factionUnlocks'
import { GUTTER_CROWN_WAVE_THREE_RARE_IDS } from './gutterCrownWaveThree'
import { GUTTER_CROWN_FINALE_A_RARE_IDS } from './gutterCrownFinaleA'
import { GUTTER_CROWN_FINALE_B_RARE_IDS } from './gutterCrownFinaleB'
import {
  CARDS,
  TEAMS,
  seededHash,
  type Card,
  type Command,
  type MatchState,
  type Side,
  type TeamId,
} from './prototypes'

export const PACK_COST = 100
export const PACK_SIZE = 3
export const DAILY_PAID_BATTLES = 10
export type Rarity = 'common' | 'uncommon' | 'rare' | 'mythic'
export type ChallengePeriod = 'daily' | 'weekly'
export type ChallengeMetric =
  | 'battles'
  | 'wins'
  | 'blackoutWins'
  | 'factionWins'
  | 'allianceWins'
  | 'creatures'
  | 'levelThreePlays'
  | 'plays'
  | 'crews'
export interface Challenge {
  id: string
  period: ChallengePeriod
  title: string
  description: string
  metric: ChallengeMetric
  team?: TeamId
  target: number
  meat: number
}
export interface ChallengeSlot {
  id: string
  value: number
  crews: string[]
}
export interface ChallengeWindow {
  key: string
  battles: number
  wins: number
  blackoutWins: number
  factionWins: number
  allianceWins: number
  creatures: number
  levelThreePlays: number
  plays: number
  crews: string[]
  paidBattles: number
  slots: ChallengeSlot[]
  cancelled: string[]
  claimed: string[]
}
export interface Progression {
  version: 1
  /** Spendable Meat. Packs spend it; duplicate refunds return some. */
  meat: number
  wizPackVouchers?: number
  /**
   * Lifetime Meat earned from fights and bounties, never reduced by spending.
   * Silas, 2026-11-28 PT (kind_robots#6091): "Just meat. We don't need to
   * separately give xp. All can be earned with meat." Account level derives
   * from this. Older saves carried separate XP; restore seeds this from the
   * larger of their XP and Meat, so no account loses a level or spendable Meat.
   */
  earned: number
  /** Only stamped when an account is explicitly prepared for paid Meat. */
  meatAccounting?: 'earned-separate'
  wins: number
  /**
   * Lifetime wins of every match the server settled: CPU, story, Tower and
   * claimed guest fights (as `wins` counts them) plus fair PvP duel wins.
   * Faction unlocks derive from it (utils/slimeCity/factionUnlocks.ts).
   */
  victories?: number
  /**
   * Set on saves that existed before faction unlocks (collection edition 5):
   * they keep all six crews and the pack shop.
   */
  legacyUnlocks?: true
  losses: number
  draws: number
  cards: string[]
  receipts: string[]
  opened: number
  lastPack: string[]
  lastPackDuplicates: string[] | null
  daily: ChallengeWindow
  weekly: ChallengeWindow
  evergreen: EvergreenLedger
  lastReward: string
  /**
   * Collection edition this save was restored under. Absent on saves from
   * before the 2026-12-01 collection reset, which still hold the relocked
   * formerly free cards; restore strips those once and stamps the edition.
   */
  collection?: typeof COLLECTION_EDITION
  /**
   * t-106: Tower floors the server itself verified as won, by run seed (the
   * last TOWER_RUN_MEMORY runs). Only these can earn the full-climb reward.
   */
  towerRuns?: TowerRunRecord[]
  /** The card the last verified full Tower climb awarded, for its screen. */
  lastTowerCard?: string | null
}
export interface TowerRunRecord {
  seed: number
  floors: number[]
}
export const TOWER_RUN_MEMORY = 8
/** The final Tower floor is always the boss. */
export const TOWER_BOSS_FLOOR = 11
/** Every complete climb fights at least this many floors (authored map). */
export const TOWER_MIN_FIGHT_FLOORS = 5
/** Owner-authorized full-climb bonus, paid once per verified run. */
export const TOWER_VICTORY_MEAT = 150
/** Rival boss life a floor fight must at least carry, so floors cannot be
 * claimed with easier terms than any real run deals (32 + 2/floor, minus the
 * strongest life blessing). */
export function towerFloorMinEnemyLife(floor: number): number {
  return Math.max(20, 28 + floor * 2)
}
/**
 * Permanent missions (Conductor slime-city/t-010): claimed once ever, paid
 * through the same server-verified claim as the bounties. Only facts the
 * server itself recorded from replayed fights or the wallet count toward them.
 */
export interface EvergreenLedger {
  crewWins: TeamId[]
  boutWins: EvergreenBout[]
  topLevel: number
  towerFights: number
  towerWins: number
  campaignRivals: Partial<Record<TeamId, TeamId[]>>
  claimed: string[]
}
export const EVERGREEN_BOUTS = [
  'rival',
  'contract',
  'campaign',
  'tower',
] as const
export type EvergreenBout = (typeof EVERGREEN_BOUTS)[number]
export type EvergreenMetric =
  | 'wins'
  | 'fights'
  | 'crewWins'
  | 'rivalWins'
  | 'towerWins'
  | 'towerFights'
  | 'campaignChapters'
  | 'towerStarterVictory'
  | 'owned'
  | 'topLevel'
  | 'unlocked'
export interface EvergreenMission {
  id: string
  title: string
  description: string
  metric: EvergreenMetric
  team?: TeamId
  target: number
  meat: number
}
/**
 * JOURNEY's missions, shelved while JOURNEY is closed
 * (utils/slimeCity/journeyGate.ts): kept so they can come back, but not
 * listed, counted or claimable.
 */
export const SHELVED_JOURNEY_MISSIONS: EvergreenMission[] = [
  {
    id: 'ever-rival',
    title: 'Called Out',
    description: 'Win a SOLO story rival bout in the city.',
    metric: 'rivalWins',
    target: 1,
    meat: 40,
  },
  {
    id: 'ever-journey-catgirls',
    title: 'Nine Lives, All Free',
    description: 'Win all five Gene Riot Catgirls Journey chapter battles.',
    metric: 'campaignChapters',
    team: 'catgirls',
    target: FACTION_CAMPAIGNS.catgirls.chapters.length,
    meat: 150,
  },
  {
    id: 'ever-journey-bloodfairies',
    title: 'The Final Encore',
    description: 'Win all five Bloodfairies Journey chapter battles.',
    metric: 'campaignChapters',
    team: 'bloodfairies',
    target: FACTION_CAMPAIGNS.bloodfairies.chapters.length,
    meat: 150,
  },
  {
    id: 'ever-journey-ironjaw',
    title: 'Unchained Chrome',
    description: 'Win all five Ironjaw Journey chapter battles.',
    metric: 'campaignChapters',
    team: 'ironjaw',
    target: FACTION_CAMPAIGNS.ironjaw.chapters.length,
    meat: 150,
  },
  {
    id: 'ever-journey-riot',
    title: 'The Beautiful Catastrophe',
    description: 'Win all five Anarkiss Journey chapter battles.',
    metric: 'campaignChapters',
    team: 'riot',
    target: FACTION_CAMPAIGNS.riot.chapters.length,
    meat: 150,
  },
  {
    id: 'ever-journey-undertow',
    title: 'The City That Listens',
    description: 'Win all five Undertow Journey chapter battles.',
    metric: 'campaignChapters',
    team: 'undertow',
    target: FACTION_CAMPAIGNS.undertow.chapters.length,
    meat: 150,
  },
  {
    id: 'ever-journey-exchange',
    title: 'Paid in Full',
    description: 'Win all five Meat Exchange Journey chapter battles.',
    metric: 'campaignChapters',
    team: 'exchange',
    target: FACTION_CAMPAIGNS.exchange.chapters.length,
    meat: 150,
  },
]
export const EVERGREEN_MISSIONS: EvergreenMission[] = [
  {
    id: 'ever-first-win',
    title: 'First Blood Sausage',
    description: 'Win your first CPU fight.',
    metric: 'wins',
    target: 1,
    meat: 25,
  },
  {
    id: 'ever-three-crews',
    title: 'Turf Tourist',
    description: 'Win a fight with three different crews.',
    metric: 'crewWins',
    target: 3,
    meat: 50,
  },
  {
    id: 'ever-six-crews',
    title: 'Every Gang in Town',
    description: 'Win a fight with each of the six crews.',
    metric: 'crewWins',
    target: TEAMS.length,
    meat: 120,
  },
  {
    id: 'ever-tower',
    title: 'Up the Meat Tower',
    description: 'Win a Tower fight.',
    metric: 'towerWins',
    target: 1,
    meat: 60,
  },
  {
    id: 'ever-third-star',
    title: 'Third Star',
    description: 'Evolve a fighter to level 3 in a CPU fight.',
    metric: 'topLevel',
    target: 3,
    meat: 40,
  },
  {
    id: 'ever-collector',
    title: "Butcher's Binder",
    description: 'Open 12 different cards in packs.',
    metric: 'unlocked',
    target: 12,
    meat: 75,
  },
  {
    id: 'ever-regular',
    title: 'Pit Regular',
    description: 'Finish 25 CPU fights, win or lose.',
    metric: 'fights',
    target: 25,
    meat: 60,
  },
  {
    id: 'ever-tower-regular',
    title: 'Tower Tenant',
    description: 'Finish 10 Tower fights.',
    metric: 'towerFights',
    target: 10,
    meat: 75,
  },
  {
    id: 'ever-tower-veteran',
    title: 'Penthouse Predator',
    description: 'Win 5 Tower fights.',
    metric: 'towerWins',
    target: 5,
    meat: 100,
  },
  {
    id: 'ever-collection-175',
    title: 'Full Freezer',
    description: 'Collect 175 different cards.',
    metric: 'owned',
    target: 175,
    meat: 75,
  },
  {
    id: 'ever-collection-225',
    title: 'Cold Storage King',
    description: 'Collect 225 different cards.',
    metric: 'owned',
    target: 225,
    meat: 100,
  },
  {
    id: 'ever-collection-275',
    title: 'The Meat Museum',
    description: 'Collect 275 different cards.',
    metric: 'owned',
    target: 275,
    meat: 150,
  },
  {
    id: 'ever-wins-50',
    title: 'Fifty Cuts',
    description: 'Win 50 CPU fights.',
    metric: 'wins',
    target: 50,
    meat: 100,
  },
  {
    id: 'ever-fights-100',
    title: 'Centurion of the Pit',
    description: 'Finish 100 CPU fights.',
    metric: 'fights',
    target: 100,
    meat: 150,
  },
  ...TEAMS.map((team): EvergreenMission => ({
    id: 'ever-tower-starter-' + team.id,
    title: team.name + ' Ascent',
    description:
      'Clear all twelve Tower floors with the ' +
      team.name +
      ' faction starter.',
    metric: 'towerStarterVictory',
    team: team.id,
    target: 1,
    meat: 0,
  })),
]
export const CHALLENGES: Challenge[] = [
  {
    id: 'daily-entry',
    period: 'daily',
    title: 'Punch the Meat Clock',
    description: 'Finish 3 eligible matches.',
    metric: 'battles',
    target: 3,
    meat: 20,
  },
  {
    id: 'daily-victor',
    period: 'daily',
    title: 'Fresh Cut',
    description: 'Win 3 eligible matches.',
    metric: 'wins',
    target: 3,
    meat: 35,
  },
  {
    id: 'daily-summons',
    period: 'daily',
    title: 'Stock the Freezer',
    description: 'Play 5 cards at level 3 in eligible matches.',
    metric: 'levelThreePlays',
    target: 5,
    meat: 25,
  },
  {
    id: 'daily-crew-win',
    period: 'daily',
    title: 'Crew Cut',
    description: 'Win 3 matches leading any crew.',
    metric: 'wins',
    target: 3,
    meat: 25,
  },
  {
    id: 'daily-fighters',
    period: 'daily',
    title: 'Double Chop',
    description: 'Play 5 fighters in eligible matches.',
    metric: 'creatures',
    target: 5,
    meat: 25,
  },
  {
    id: 'daily-crews',
    period: 'daily',
    title: 'Taste the Town',
    description: 'Fight using 3 different crews.',
    metric: 'crews',
    target: 3,
    meat: 30,
  },
  {
    id: 'weekly-crew-wins',
    period: 'weekly',
    title: 'House Specialty',
    description: 'Win 10 matches leading any crew.',
    metric: 'wins',
    target: 10,
    meat: 60,
  },
  {
    id: 'weekly-fighters',
    period: 'weekly',
    title: 'Pit Full of Teeth',
    description: 'Play 20 fighters in eligible matches.',
    metric: 'creatures',
    target: 20,
    meat: 60,
  },
  {
    id: 'weekly-victories',
    period: 'weekly',
    title: 'Prime Cut Champion',
    description: 'Win 15 eligible matches.',
    metric: 'wins',
    target: 15,
    meat: 125,
  },
  {
    id: 'weekly-crews',
    period: 'weekly',
    title: 'Mixed Grill',
    description: 'Fight using 5 different crews.',
    metric: 'crews',
    target: 5,
    meat: 85,
  },
  {
    id: 'weekly-cards',
    period: 'weekly',
    title: 'Butcher-Paper Riot',
    description: 'Play 20 cards in eligible matches.',
    metric: 'plays',
    target: 20,
    meat: 110,
  },
  {
    id: 'weekly-battles',
    period: 'weekly',
    title: 'Overtime at the Pit',
    description: 'Finish 20 eligible matches.',
    metric: 'battles',
    target: 20,
    meat: 100,
  },
]

/** A rotating slot per theme, excluding its most recent assignment. */
export function challengeTheme(id: string): string {
  return id.split('~')[0]!
}
function alternatives(base: Challenge): Challenge[] {
  const daily = base.period === 'daily'
  const variant = (
    key: string,
    title: string,
    description: string,
    target: number,
    metric = base.metric,
    team?: TeamId,
  ): Challenge => ({
    ...base,
    id: base.id + '~' + key,
    title,
    description,
    target,
    metric,
    ...(team ? { team } : {}),
  })
  if (base.id === 'daily-crew-win' || base.id === 'weekly-crew-wins') {
    return [
      {
        ...base,
        team: TEAMS[0]!.id,
        description: `Win ${base.target} matches leading ${TEAMS[0]!.name}.`,
      },
      ...TEAMS.slice(1).map((team) =>
        variant(
          team.id,
          team.name,
          `Win ${base.target} matches leading ${team.name}.`,
          base.target,
          'wins',
          team.id,
        ),
      ),
    ]
  }
  switch (base.metric) {
    case 'battles':
      return [
        base,
        ...[daily ? 4 : 12, daily ? 5 : 16].map((n) =>
          variant('matches-' + n, 'Pit Shift', `Finish ${n} matches.`, n),
        ),
      ]
    case 'wins':
      return [
        base,
        ...[daily ? 4 : 10, daily ? 5 : 20].map((n) =>
          variant('wins-' + n, 'Winning Streak', `Win ${n} matches.`, n),
        ),
      ]
    case 'levelThreePlays':
      return [
        base,
        variant('three', 'Triple Threat', 'Play 3 level-three cards.', 3),
        variant('four', 'Veteran Crew', 'Play 4 level-three cards.', 4),
      ]
    case 'plays':
      return [
        base,
        variant(
          'veterans',
          'Veteran Crew',
          'Play 10 level-three cards.',
          10,
          'levelThreePlays',
        ),
        variant(
          'elite',
          'Elite Brigade',
          'Play 15 level-three cards.',
          15,
          'levelThreePlays',
        ),
      ]
    case 'creatures':
      return [
        base,
        ...[daily ? 3 : 12, daily ? 4 : 16].map((n) =>
          variant('fighters-' + n, 'Pit Crew', `Play ${n} fighters.`, n),
        ),
      ]
    case 'crews':
      return [
        base,
        variant(
          'more-crews',
          'Around the City',
          `Fight using ${daily ? 4 : 6} different factions.`,
          daily ? 4 : 6,
        ),
        ...TEAMS.map((team) =>
          variant(
            team.id,
            'Crew Loyalty',
            `Finish ${daily ? 3 : 15} matches leading ${team.name}.`,
            daily ? 3 : 15,
            'battles',
            team.id,
          ),
        ),
      ]
    default:
      return [base]
  }
}
const CHALLENGE_POOLS = CHALLENGES.map(alternatives)
export const ROTATING_CHALLENGES = CHALLENGE_POOLS.flat()
function challengeById(id: string): Challenge | undefined {
  return ROTATING_CHALLENGES.find((quest) => quest.id === id)
}
function freshSlot(
  pool: Challenge[],
  key: string,
  previous?: string,
): ChallengeSlot {
  const choices = pool.filter((quest) => quest.id !== previous)
  // Deterministic in a Pacific window, independent of refreshes and devices.
  let hash = 2166136261
  for (const char of key + ':' + pool[0]!.id)
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  const selected = (choices.length ? choices : pool)[
    (hash >>> 0) % (choices.length || pool.length)
  ]!
  return { id: selected.id, value: 0, crews: [] }
}
function legacySlots(
  win: ChallengeWindow,
  period: ChallengePeriod,
): ChallengeSlot[] {
  return CHALLENGES.filter((quest) => quest.period === period).map((quest) => ({
    id: quest.id,
    value: quest.team
      ? 0
      : Math.min(quest.target, challengeValue(win, quest.metric)),
    crews: quest.metric === 'crews' ? [...new Set(win.crews)] : [],
  }))
}

const RARE_IDS = new Set([
  ...TEAMS.flatMap((t) => [
    t.signature,
    t.special[0]!,
    // t-051 (2026-11-18): Razor Spurs left the Bloodfairies legacy list as a
    // fighter. She stays rare and Blood Mic, now in her old gear slot, stays common.
    t.id === 'bloodfairies' ? 'spurs' : t.special[2]!,
    // Ninth Life Collar followed as a fighter; Lab-Escape Atlas took her
    // Catgirls legacy slot and stays common while the Collar stays rare.
    ...(t.id === 'catgirls'
      ? ['ninthlife']
      : t.id === 'undertow'
        ? [t.special[4]!]
        : []),
  ]),
  // Four rare reserves preserve one rare + two normal cards for all 24 packs.
  'splice-runner',
  'pogo-punk',
  'union-millwright',
  'pipe-seer',
  // Wave two has one marquee creature and one tactical rare per crew.
  's1-roof-phantom',
  's1-surgical-piercers',
  's1-riot-choir',
  's1-confetti-cannon',
  's1-walking-foundry',
  's1-forge-spark',
  's1-blast-radius',
  's1-no-witnesses',
  's1-basement-ghost',
  's1-blue-ink-deadfall',
  's1-executive-repo',
  's1-margin-call',
])
/**
 * Mythic is the tier above rare (Silas, 2026-12-01 PT, Conductor
 * slime-city/t-080: "Mythics should really feel like mythics"). Only the
 * mythic wave holds it; its rare answers stay rare.
 */
export function rarityOf(card: Card): Rarity {
  if (MYTHIC_IDS.has(card.id)) return 'mythic'
  if (
    RARE_IDS.has(card.id) ||
    MYTHIC_ANSWER_RARE_IDS.has(card.id) ||
    MERCENARY_RARE_IDS.has(card.id) ||
    GUTTER_CROWN_WAVE_THREE_RARE_IDS.has(card.id) ||
    GUTTER_CROWN_FINALE_A_RARE_IDS.has(card.id) ||
    GUTTER_CROWN_FINALE_B_RARE_IDS.has(card.id)
  )
    return 'rare'
  return card.cost >= 3 ? 'uncommon' : 'common'
}
export const RARE_COUNT = CARDS.filter(
  (card) => rarityOf(card) === 'rare',
).length
export const MYTHIC_COUNT = CARDS.filter(
  (card) => rarityOf(card) === 'mythic',
).length
/** Rare and mythic both fill a pack's lead slot. */
export function isRareOrBetter(card: Card): boolean {
  const rarity = rarityOf(card)
  return rarity === 'rare' || rarity === 'mythic'
}

/** Calendar windows reset at midnight MONDAY (weekly) and midnight daily in Pacific time. */
export function pacificPeriod(date: Date, period: ChallengePeriod): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const val = (part: string) =>
    parts.find((item) => item.type === part)?.value ?? '00'
  const y = Number(val('year')),
    m = Number(val('month')),
    d = Number(val('day'))
  const day = new Date(Date.UTC(y, m - 1, d))
  if (period === 'weekly') {
    const offset = (day.getUTCDay() + 6) % 7
    day.setUTCDate(day.getUTCDate() - offset)
  }
  return day.toISOString().slice(0, 10)
}
/**
 * Milliseconds until a period's next Pacific reset: midnight for daily,
 * midnight going into Monday for weekly. Evergreen never resets (null).
 */
export function msUntilReset(
  period: ChallengePeriod | 'evergreen',
  now = new Date(),
): number | null {
  if (period === 'evergreen') return null
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    hourCycle: 'h23',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(now)
  const val = (part: string) =>
    parts.find((item) => item.type === part)?.value ?? '0'
  const elapsed =
    (Number(val('hour')) * 3600 +
      Number(val('minute')) * 60 +
      Number(val('second'))) *
    1000
  const day = 86_400_000
  const untilMidnight = day - elapsed
  if (period === 'daily') return untilMidnight
  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(
    val('weekday'),
  )
  return untilMidnight + (6 - Math.max(0, weekday)) * day
}
function window(
  date: Date,
  period: ChallengePeriod,
  previous?: ChallengeWindow,
): ChallengeWindow {
  const key = pacificPeriod(date, period)
  const oldSlots =
    previous?.slots ?? (previous ? legacySlots(previous, period) : [])
  const slots = CHALLENGE_POOLS.filter(
    (pool) => pool[0]!.period === period,
  ).map((pool) => {
    const old = oldSlots.find((slot) => challengeTheme(slot.id) === pool[0]!.id)
    if (
      old &&
      !previous?.claimed.includes(old.id) &&
      !previous?.cancelled?.includes(old.id)
    )
      return old
    return freshSlot(pool, key, old?.id)
  })
  return {
    key,
    slots,
    cancelled: [],
    battles: 0,
    wins: 0,
    blackoutWins: 0,
    factionWins: 0,
    allianceWins: 0,
    creatures: 0,
    levelThreePlays: 0,
    plays: 0,
    crews: [],
    paidBattles: 0,
    claimed: [],
  }
}
function newEvergreen(): EvergreenLedger {
  return {
    crewWins: [],
    boutWins: [],
    topLevel: 0,
    towerFights: 0,
    towerWins: 0,
    campaignRivals: {},
    claimed: [],
  }
}
export function newProgression(now = new Date()): Progression {
  return {
    version: 1,
    meat: 0,
    earned: 0,
    wins: 0,
    victories: 0,
    losses: 0,
    draws: 0,
    cards: unlockedStarterCards({}),
    receipts: [],
    opened: 0,
    lastPack: [],
    lastPackDuplicates: null,
    daily: window(now, 'daily'),
    weekly: window(now, 'weekly'),
    evergreen: newEvergreen(),
    lastReward:
      'Win CPU battles to earn virtual Meat. In Slime City, Meat is money.',
    collection: COLLECTION_EDITION,
  }
}
export function refreshPeriods(
  progress: Progression,
  now = new Date(),
): Progression {
  const daily = pacificPeriod(now, 'daily'),
    weekly = pacificPeriod(now, 'weekly')
  if (progress.daily.key === daily && progress.weekly.key === weekly)
    return progress
  return {
    ...progress,
    daily:
      progress.daily.key === daily
        ? progress.daily
        : window(now, 'daily', progress.daily),
    weekly:
      progress.weekly.key === weekly
        ? progress.weekly
        : window(now, 'weekly', progress.weekly),
  }
}
export function levelFor(earned: number): number {
  return Math.floor(Math.sqrt(Math.max(0, earned) / 100)) + 1
}
/** Lifetime Meat at which the next level starts (level N at (N-1)^2 x 100). */
export function nextLevelMeat(earned: number): number {
  const level = levelFor(earned)
  return level * level * 100
}
/**
 * What a bounty counts, as the Slime Board shows it: "3/5 FACTION WINS".
 * Silas, 2026-11-28 PT: "if we need 5 faction wins, for example, it should
 * show how close they are x/5."
 */
const METRIC_UNITS: Record<
  ChallengeMetric | EvergreenMetric,
  readonly [string, string]
> = {
  battles: ['MATCH', 'MATCHES'],
  wins: ['WIN', 'WINS'],
  blackoutWins: ['CLASH WIN', 'CLASH WINS'],
  factionWins: ['FACTION WIN', 'FACTION WINS'],
  allianceWins: ['ALLIANCE WIN', 'ALLIANCE WINS'],
  creatures: ['FIGHTER PLAYED', 'FIGHTERS PLAYED'],
  levelThreePlays: ['LEVEL 3 PLAY', 'LEVEL 3 PLAYS'],
  plays: ['CARD PLAYED', 'CARDS PLAYED'],
  crews: ['CREW', 'DIFFERENT CREWS'],
  fights: ['FIGHT', 'FIGHTS'],
  crewWins: ['WINNING CREW', 'WINNING CREWS'],
  rivalWins: ['RIVAL WIN', 'RIVAL WINS'],
  towerWins: ['TOWER WIN', 'TOWER WINS'],
  towerFights: ['TOWER FIGHT', 'TOWER FIGHTS'],
  campaignChapters: ['CHAPTER WON', 'CHAPTERS WON'],
  towerStarterVictory: ['FULL ASCENT', 'FULL ASCENTS'],
  owned: ['UNIQUE CARD', 'UNIQUE CARDS'],
  topLevel: ['LEVEL', 'TOP LEVEL'],
  unlocked: ['CARD UNLOCKED', 'CARDS UNLOCKED'],
}
/** The unit under a bounty's x/target counter, e.g. "FACTION WINS". */
export function bountyUnit(
  metric: ChallengeMetric | EvergreenMetric,
  target: number,
): string {
  const [one, many] = METRIC_UNITS[metric]
  return target === 1 ? one : many
}
/** Lifetime Meat at which the current level started. */
export function levelFloorMeat(earned: number): number {
  const level = levelFor(earned)
  return (level - 1) * (level - 1) * 100
}
export function challengeValue(
  win: ChallengeWindow,
  metric: ChallengeMetric,
): number {
  return metric === 'crews' ? win.crews.length : win[metric]
}
export function currentChallenges(progress: Progression, now = new Date()) {
  const fresh = refreshPeriods(progress, now)
  return [fresh.daily, fresh.weekly].flatMap((win) =>
    win.slots.flatMap((slot) => {
      const c = challengeById(slot.id)
      if (!c) return []
      const claimed = win.claimed.includes(c.id)
      const cancelled = win.cancelled.includes(c.id)
      return [
        {
          ...c,
          value: claimed ? c.target : Math.min(slot.value, c.target),
          ready: slot.value >= c.target && !claimed && !cancelled,
          claimed,
          cancelled,
        },
      ]
    }),
  )
}
export function evergreenValue(
  progress: Progression,
  metric: EvergreenMetric,
  team?: TeamId,
): number {
  const ever = progress.evergreen
  switch (metric) {
    case 'wins':
      return progress.wins
    case 'fights':
      return progress.wins + progress.losses + progress.draws
    case 'crewWins':
      return ever.crewWins.length
    case 'rivalWins':
      return Number(ever.boutWins.includes('rival'))
    case 'towerWins':
      return ever.towerWins
    case 'towerFights':
      return ever.towerFights
    case 'towerStarterVictory':
      return 0
    case 'campaignChapters':
      return team ? (ever.campaignRivals[team]?.length ?? 0) : 0
    case 'owned':
      return new Set(progress.cards).size
    case 'topLevel':
      return ever.topLevel
    case 'unlocked':
      return new Set(progress.cards.filter((id) => !BASE_CARD_SET.has(id))).size
  }
}
export const TOWER_STARTER_CINDERS = 12

export interface TowerStarterLedger {
  starterVictories?: TeamId[]
  starterClaims?: TeamId[]
}

export function towerStarterMissionTeam(id: string): TeamId | undefined {
  return EVERGREEN_MISSIONS.find(
    (mission) => mission.id === id && mission.metric === 'towerStarterVictory',
  )?.team
}

export function currentEvergreen(
  progress: Progression,
  tower?: TowerStarterLedger,
) {
  return EVERGREEN_MISSIONS.map((m) => {
    const starter = m.metric === 'towerStarterVictory' ? m.team : undefined
    const value = starter
      ? Number(tower?.starterVictories?.includes(starter) ?? false)
      : evergreenValue(progress, m.metric, m.team)
    const claimed = starter
      ? (tower?.starterClaims?.includes(starter) ?? false)
      : progress.evergreen.claimed.includes(m.id)
    return {
      ...m,
      value: Math.min(value, m.target),
      ready: value >= m.target && !claimed,
      claimed,
      cancelled: false,
    }
  })
}
export function slimeBoardReadyCount(
  progress: Progression,
  now: Date,
  packsEnabled: boolean,
): number {
  const ready = [
    ...currentChallenges(progress, now),
    ...currentEvergreen(progress),
  ].filter((quest) => quest.ready && !quest.claimed).length
  return ready + Number(packsEnabled && canBuyPack(progress))
}
/** A battle receipt is based on the actual recorded engine command history. */
export function battleReceipt(match: MatchState): string {
  return JSON.stringify([
    match.mode,
    match.teamId,
    match.foeId,
    match.seed,
    match.rules,
    match.commands,
  ])
}
export interface BattleOutcome {
  victor: Side | 'draw'
  /** Unique per battle: the same transcript is never paid twice. */
  receipt: string
  /** 'blackout' (legacy) or 'clash'. Clash wins count as the pit's wins. */
  mode: string
  format?: 'solo' | 'alliance'
  teamId: TeamId
  /** The player's card plays and how many of them were creatures. */
  plays: string[]
  /**
   * Clash pays by the after-match report (matchReport.ts): base plus life
   * kept, flawless, damage dealt and knockouts. Absent: the flat base.
   */
  meat?: number
  /** The story bout this fight was issued as, when it was one. */
  bout?: string
  /** The highest level any of the player's cards reached in the fight. */
  topLevel?: number
  /** Actual plays made at level 3, not cards that merely reached that level. */
  levelThreePlays?: number
  foeId?: TeamId
  /** A Tower floor fight: its run seed and floor, bounded by the server. */
  towerRun?: { seed: number; floor: number }
}
export function awardBattle(
  original: Progression,
  match: MatchState,
  now = new Date(),
): Progression {
  if (!match.victor || !match.commands.some((c) => c.t === 'end'))
    return original
  return awardOutcome(
    original,
    {
      victor: match.victor,
      receipt: battleReceipt(match),
      mode: match.mode,
      teamId: match.teamId,
      plays: match.commands
        .filter(
          (c): c is Extract<Command, { t: 'deploy' }> =>
            c.t === 'deploy' && c.side === 'player',
        )
        .map((c) => c.card),
    },
    now,
  )
}
/** Update a period from a server-verified match, independently of base pay. */
export function recordChallengeBattle(
  win: ChallengeWindow,
  outcome: Pick<
    BattleOutcome,
    'victor' | 'mode' | 'format' | 'teamId' | 'plays' | 'levelThreePlays'
  >,
  paid = false,
): ChallengeWindow {
  const victory = outcome.victor === 'player'
  const creatures = outcome.plays.filter((id) =>
    CARDS.some((card) => card.id === id && card.kind === 'creature'),
  ).length
  const delta = {
    battles: 1,
    wins: Number(victory),
    blackoutWins: Number(
      victory && (outcome.mode === 'blackout' || outcome.mode === 'clash'),
    ),
    factionWins: Number(victory && outcome.format === 'solo'),
    allianceWins: Number(victory && outcome.format === 'alliance'),
    creatures,
    levelThreePlays: outcome.levelThreePlays ?? 0,
    plays: outcome.plays.length,
  }
  const slots = win.slots.map((slot) => {
    const quest = challengeById(slot.id)
    if (
      !quest ||
      win.claimed.includes(slot.id) ||
      win.cancelled.includes(slot.id) ||
      (quest.team && quest.team !== outcome.teamId)
    )
      return slot
    const crews =
      quest.metric === 'crews'
        ? [...new Set([...slot.crews, outcome.teamId])]
        : slot.crews
    const value =
      quest.metric === 'crews' ? crews.length : slot.value + delta[quest.metric]
    return { ...slot, crews, value: Math.min(quest.target, value) }
  })
  return {
    ...win,
    slots,
    battles: win.battles + 1,
    wins: win.wins + Number(victory),
    blackoutWins:
      win.blackoutWins +
      Number(
        victory && (outcome.mode === 'blackout' || outcome.mode === 'clash'),
      ),
    factionWins: win.factionWins + Number(victory && outcome.format === 'solo'),
    allianceWins:
      win.allianceWins + Number(victory && outcome.format === 'alliance'),
    creatures: win.creatures + creatures,
    levelThreePlays: win.levelThreePlays + (outcome.levelThreePlays ?? 0),
    plays: win.plays + outcome.plays.length,
    crews: win.crews.includes(outcome.teamId)
      ? win.crews
      : [...win.crews, outcome.teamId],
    paidBattles: win.paidBattles + Number(paid),
  }
}

function addCampaignRival(
  rivals: EvergreenLedger['campaignRivals'],
  team: string,
  foe?: string,
): EvergreenLedger['campaignRivals'] {
  const crew = TEAMS.find((candidate) => candidate.id === team)?.id
  if (!crew) return rivals
  const opponent = FACTION_CAMPAIGNS[crew].chapters.find(
    (chapter) => chapter.foe === foe,
  )?.foe
  const won = rivals[crew] ?? []
  if (!opponent || won.includes(opponent)) return rivals
  return { ...rivals, [crew]: [...won, opponent] }
}

/** Recover permanent Journey/Tower milestones from server-settled matches. */
export function mergeVerifiedBouts(
  progress: Progression,
  history: readonly {
    mode: string
    teamId: string
    foeId: string
    result: string | null
    count: number
  }[],
): Progression {
  let campaignRivals = progress.evergreen.campaignRivals
  let towerFights = 0
  let towerWins = 0
  for (const row of history) {
    if (row.mode === 'clash-tower') {
      towerFights += row.count
      if (row.result === 'player') towerWins += row.count
    }
    if (row.mode === 'clash-campaign' && row.result === 'player')
      campaignRivals = addCampaignRival(campaignRivals, row.teamId, row.foeId)
  }
  return {
    ...progress,
    evergreen: {
      ...progress.evergreen,
      campaignRivals,
      towerFights: Math.max(progress.evergreen.towerFights, towerFights),
      towerWins: Math.max(progress.evergreen.towerWins, towerWins),
    },
  }
}

/** Pay one verified battle: base Meat, bounty counters, receipts. */
export function awardOutcome(
  original: Progression,
  outcome: BattleOutcome,
  now = new Date(),
): Progression {
  const receipt = outcome.receipt
  if (original.receipts.includes(receipt)) return original
  const state = refreshPeriods(original, now)
  const victory = outcome.victor === 'player'
  const draw = outcome.victor === 'draw'
  const paid = state.daily.paidBattles < DAILY_PAID_BATTLES
  const earnedMeat = !paid
    ? 0
    : (outcome.meat ?? (victory ? 45 : draw ? 15 : 10))
  const updateWindow = (win: ChallengeWindow): ChallengeWindow =>
    recordChallengeBattle(win, outcome, paid)
  const ever = state.evergreen
  const bout = EVERGREEN_BOUTS.find((kind) => kind === outcome.bout)
  const evergreen: EvergreenLedger = {
    ...ever,
    towerFights: ever.towerFights + Number(bout === 'tower'),
    towerWins: ever.towerWins + Number(victory && bout === 'tower'),
    campaignRivals:
      victory && bout === 'campaign'
        ? addCampaignRival(ever.campaignRivals, outcome.teamId, outcome.foeId)
        : ever.campaignRivals,
    crewWins:
      victory && !ever.crewWins.includes(outcome.teamId)
        ? [...ever.crewWins, outcome.teamId]
        : ever.crewWins,
    boutWins:
      victory && bout && !ever.boutWins.includes(bout)
        ? [...ever.boutWins, bout]
        : ever.boutWins,
    topLevel: Math.max(
      ever.topLevel,
      Number.isSafeInteger(outcome.topLevel)
        ? Math.min(3, outcome.topLevel!)
        : 0,
    ),
  }
  return {
    ...recordVictory(state, victory),
    meat: state.meat + earnedMeat,
    earned: state.earned + earnedMeat,
    wins: state.wins + Number(victory),
    losses: state.losses + Number(outcome.victor === 'enemy'),
    draws: state.draws + Number(draw),
    receipts: [...state.receipts.slice(-255), receipt],
    ...(victory && outcome.towerRun
      ? { towerRuns: recordTowerFloor(state.towerRuns, outcome.towerRun) }
      : {}),
    daily: updateWindow(state.daily),
    weekly: updateWindow(state.weekly),
    evergreen,
    lastReward: paid
      ? `CPU ${victory ? 'win' : draw ? 'draw' : 'loss'} · your cut: +${earnedMeat} Meat`
      : 'Battle recorded · daily base-reward cap reached (10 bouts).',
  }
}
/**
 * Count one settled win toward faction unlocks and hand over the starter
 * cards of any crew it opens. Unlocks only ever add cards.
 */
export function recordVictory<T extends Progression>(
  state: T,
  won: boolean,
): T {
  if (!won) return state
  const victories = unlockWins(state) + 1
  return withFactionCards({ ...state, victories })
}

/** Own every starter card of the crews this save has open. */
export function withFactionCards<T extends Progression>(state: T): T {
  const missing = unlockedStarterCards(state).filter(
    (id) => !state.cards.includes(id),
  )
  return missing.length
    ? { ...state, cards: [...state.cards, ...missing] }
    : state
}

export function claimChallenge(
  original: Progression,
  id: string,
  now = new Date(),
): Progression {
  const c = challengeById(id)
  if (!c) return claimEvergreen(original, id, now)
  const state = refreshPeriods(original, now)
  const win = state[c.period]
  const slot = win.slots.find((item) => item.id === id)
  if (
    !slot ||
    win.claimed.includes(id) ||
    win.cancelled.includes(id) ||
    slot.value < c.target
  )
    return original
  return {
    ...state,
    meat: state.meat + c.meat,
    earned: state.earned + c.meat,
    [c.period]: { ...win, claimed: [...win.claimed, id] },
    lastReward: `${c.title} claimed · +${c.meat} Meat`,
  }
}
/** A dropped slot remains occupied until its next Pacific reset. */
export function cancelChallenge(
  original: Progression,
  id: string,
  now = new Date(),
): Progression {
  const c = challengeById(id)
  if (!c) return original
  const state = refreshPeriods(original, now)
  const win = state[c.period]
  if (
    !win.slots.some((slot) => slot.id === id) ||
    win.claimed.includes(id) ||
    win.cancelled.includes(id)
  )
    return original
  return {
    ...state,
    [c.period]: { ...win, cancelled: [...win.cancelled, id] },
    lastReward: `${c.title} cancelled · replacement at next reset.`,
  }
}
/** Claimed once ever: a repeat or an unmet mission changes nothing. */
export function claimEvergreen(
  original: Progression,
  id: string,
  now = new Date(),
): Progression {
  const m = EVERGREEN_MISSIONS.find((item) => item.id === id)
  if (!m || m.metric === 'towerStarterVictory') return original
  const state = refreshPeriods(original, now)
  if (
    state.evergreen.claimed.includes(id) ||
    evergreenValue(state, m.metric, m.team) < m.target
  )
    return original
  return {
    ...state,
    meat: state.meat + m.meat,
    earned: state.earned + m.meat,
    evergreen: {
      ...state.evergreen,
      claimed: [...state.evergreen.claimed, id],
    },
    lastReward: `${m.title} claimed for good · +${m.meat} Meat`,
  }
}
/** A missing or malformed ledger (older saves) starts empty. */
function restoreEvergreen(raw: unknown): EvergreenLedger {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    return newEvergreen()
  const e = raw as Partial<Record<keyof EvergreenLedger, unknown>>
  const list = (value: unknown) =>
    Array.isArray(value)
      ? [...new Set(value.filter((v): v is string => typeof v === 'string'))]
      : []
  const campaignRivals: EvergreenLedger['campaignRivals'] = {}
  const rawRivals = e.campaignRivals
  if (rawRivals && typeof rawRivals === 'object' && !Array.isArray(rawRivals)) {
    const entries = rawRivals as Record<string, unknown>
    for (const team of TEAMS) {
      const valid = list(entries[team.id]).filter((id): id is TeamId =>
        FACTION_CAMPAIGNS[team.id].chapters.some(
          (chapter) => chapter.foe === id,
        ),
      )
      if (valid.length) campaignRivals[team.id] = valid
    }
  }
  const towerWins = Math.max(
    Number(list(e.boutWins).includes('tower')),
    wholeCount(e.towerWins) ?? 0,
  )
  return {
    campaignRivals,
    towerWins,
    towerFights: Math.max(towerWins, wholeCount(e.towerFights) ?? 0),
    crewWins: list(e.crewWins).filter((id): id is TeamId =>
      TEAMS.some((t) => t.id === id),
    ),
    boutWins: list(e.boutWins).filter((id): id is EvergreenBout =>
      EVERGREEN_BOUTS.some((kind) => kind === id),
    ),
    topLevel:
      Number.isSafeInteger(e.topLevel) && (e.topLevel as number) > 0
        ? Math.min(3, e.topLevel as number)
        : 0,
    claimed: list(e.claimed).filter((id) =>
      [...EVERGREEN_MISSIONS, ...SHELVED_JOURNEY_MISSIONS].some(
        (m) => m.id === id && m.metric !== 'towerStarterVictory',
      ),
    ),
  }
}
function chooseOne(pool: Card[], seed: number, index: number): Card {
  return [...pool].sort(
    (a, b) =>
      seededHash(seed, index, a.id.length, CARDS.indexOf(a)) -
      seededHash(seed, index, b.id.length, CARDS.indexOf(b)),
  )[0]!
}
/**
 * Silas, 2026-11-11 PT: "we should have the possibility of duplicates ...
 * But duplicates should have a meat recovery bonus. No more than 50% returned
 * if all three are duplicates." Collection edition 4 (2026-12-02 PT): "the
 * meat packs again block those starter cards", so the pool is every card
 * outside the 120-card base.
 */
export const PACK_POOL: readonly Card[] = CARDS.filter(
  (card) => !BASE_CARD_SET.has(card.id),
)
/** Meat back per duplicate: three duplicates return just under half a pack. */
export const PACK_DUPLICATE_REFUND = Math.floor(PACK_COST / (2 * PACK_SIZE))
export function canBuyPack(progress: Progression): boolean {
  return (
    packsOpen(progress) &&
    ((progress.wizPackVouchers ?? 0) > 0 || progress.meat >= PACK_COST) &&
    PACK_POOL.length >= PACK_SIZE
  )
}
/**
 * One rare (a mythic about one pack in eight) and two non-rares from the
 * whole-catalog pool, three different cards
 * per pack. Every purchase uses the same whole-catalog pool.
 * Previously opened cards can repeat; each refunds
 * PACK_DUPLICATE_REFUND Meat.
 *
 * Fighters first (Silas, 2026-12-01 PT, after a dozen packs: "most of them
 * have felt like gear, and it's underwhelming ... we need funner gear and a
 * better gear/character ratio"). The pool is mostly specials, so a flat draw
 * dealt a fighter about one card in seven. Now the rare slot is a fighter two
 * packs in three and the middle slot is always a fighter while the pool has
 * one; the last slot stays open to any card.
 */
export const PACK_SLOTS: readonly PackSlot[] = [
  { rare: true, fighterOdds: 2 / 3 },
  { rare: false, fighterOdds: 1 },
  { rare: false, fighterOdds: 0 },
]
export interface PackSlot {
  rare: boolean
  /** Chance this slot insists on a fighter; 0 leaves it open to any card. */
  fighterOdds: number
}
/**
 * Chance the rare slot upgrades to a mythic (t-080): about one pack in
 * eight, from its own seeded roll so the fighter odds stay as they were.
 */
export const MYTHIC_PACK_ODDS = 1 / 8
type PackTier = 'mythic' | 'rare' | 'normal'
function packTier(card: Card): PackTier {
  const rarity = rarityOf(card)
  return rarity === 'mythic' || rarity === 'rare' ? rarity : 'normal'
}
/** Whether a pack bought with this entropy at this count leads with a mythic. */
export function packRollsMythic(entropy: number, opened: number): boolean {
  return (seededHash(entropy, opened, 0x3e7a) % 1000) / 1000 < MYTHIC_PACK_ODDS
}
function recordTowerFloor(
  runs: readonly TowerRunRecord[] = [],
  won: { seed: number; floor: number },
): TowerRunRecord[] {
  const current = runs.find((run) => run.seed === won.seed)
  const floors = [...new Set([...(current?.floors ?? []), won.floor])].sort(
    (a, b) => a - b,
  )
  return [
    ...runs.filter((run) => run.seed !== won.seed),
    { seed: won.seed, floors },
  ].slice(-TOWER_RUN_MEMORY)
}

/** Why a verified Tower climb cannot be claimed yet, or ''. */
export function towerVictoryProblem(state: Progression, seed: number): string {
  if (state.receipts.includes(towerVictoryReceipt(seed)))
    return 'This climb was already rewarded.'
  const run = state.towerRuns?.find((entry) => entry.seed === seed)
  if (!run?.floors.includes(TOWER_BOSS_FLOOR))
    return 'The server has not verified a boss-floor win for this climb.'
  if (run.floors.length < TOWER_MIN_FIGHT_FLOORS)
    return 'The server verified too few floor fights for a full climb.'
  return ''
}
export const towerVictoryReceipt = (seed: number) =>
  JSON.stringify(['tower-victory', seed])

/**
 * t-106 (owner-authorized): a full Tower climb the server verified pays a
 * Meat bonus and one random card the account does not own yet, Mythics
 * included. With the whole catalog owned, the bonus is doubled instead.
 */
export function claimTowerVictory(
  original: Progression,
  seed: number,
  entropy: number,
): Progression {
  if (towerVictoryProblem(original, seed)) return original
  const missing = PACK_POOL.filter((card) => !original.cards.includes(card.id))
  const card = missing.length
    ? missing[seededHash(entropy, seed, 0x70e2) % missing.length]!
    : null
  const meat = card ? TOWER_VICTORY_MEAT : TOWER_VICTORY_MEAT * 2
  return {
    ...original,
    meat: original.meat + meat,
    earned: original.earned + meat,
    cards: card ? [...original.cards, card.id] : original.cards,
    receipts: [...original.receipts.slice(-255), towerVictoryReceipt(seed)],
    lastTowerCard: card?.id ?? null,
    lastReward: card
      ? 'Tower conquered · +' +
        meat +
        ' Meat and ' +
        card.name +
        ' joins your collection.'
      : 'Tower conquered · your collection is complete, so +' + meat + ' Meat.',
  }
}

export function buyPack(original: Progression, entropy: number): Progression {
  if (!canBuyPack(original)) return original
  let pool = [...PACK_POOL]
  const gained: string[] = []
  const mythic = packRollsMythic(entropy, original.opened)
  for (let slot = 0; slot < PACK_SIZE && pool.length; slot++) {
    const rule = PACK_SLOTS[slot] ?? { rare: false, fighterOdds: 0 }
    const index = original.opened * 3 + slot
    const roll = (seededHash(entropy, index, 0x9ac4) % 1000) / 1000
    const wantFighter = roll < rule.fighterOdds
    const wanted: PackTier[] = rule.rare
      ? mythic
        ? ['mythic', 'rare']
        : ['rare']
      : ['normal']
    const tiers = [
      ...wanted.flatMap((tier) => [
        pool.filter(
          (c) =>
            packTier(c) === tier && (!wantFighter || c.kind === 'creature'),
        ),
        pool.filter((c) => packTier(c) === tier),
      ]),
      pool,
    ]
    const card = chooseOne(
      tiers.find((tier) => tier.length) ?? pool,
      entropy,
      index,
    )
    gained.push(card.id)
    pool = pool.filter((c) => c.id !== card.id)
  }
  const fresh = gained.filter((id) => !original.cards.includes(id))
  const duplicates = gained.length - fresh.length
  const refund = duplicates * PACK_DUPLICATE_REFUND
  return {
    ...original,
    meat:
      original.meat -
      (original.wizPackVouchers ? 0 : PACK_COST) +
      (original.wizPackVouchers ? 0 : refund),
    wizPackVouchers: Math.max(0, (original.wizPackVouchers ?? 0) - 1),
    cards: [...original.cards, ...fresh],
    opened: original.opened + 1,
    lastPack: gained,
    lastPackDuplicates: gained.filter((id) => original.cards.includes(id)),
    lastReward: packRewardText(gained.length, duplicates),
  }
}
function packRewardText(count: number, duplicates: number): string {
  return (
    'Butcher-paper pack unwrapped · ' +
    (count - duplicates) +
    ' NEW' +
    (duplicates
      ? ' · ' +
        duplicates +
        (duplicates === 1 ? ' duplicate' : ' duplicates') +
        ' refunded ' +
        duplicates * PACK_DUPLICATE_REFUND +
        ' Meat.'
      : '.')
  )
}

export function lastPackSummary(progress: Progression): string {
  if (progress.lastPackDuplicates == null) {
    return progress.lastReward.startsWith('Butcher-paper pack unwrapped')
      ? progress.lastReward
      : 'Earlier pack · individual results were not recorded.'
  }
  return packRewardText(
    progress.lastPack.length,
    progress.lastPackDuplicates.length,
  )
}

const wholeCount = (value: unknown): number | null =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : null
/**
 * Lifetime Meat for a save. Saves from before Meat-only progression carry
 * `xp` instead of `earned`; XP and Meat were paid almost one-for-one, so the
 * larger of the two keeps every older account at or above its old level.
 */
export function restoreEarned(raw: {
  earned?: unknown
  xp?: unknown
  meat?: unknown
  meatAccounting?: unknown
}): number {
  const meat = wholeCount(raw.meat) ?? 0
  const earned = wholeCount(raw.earned)
  if (earned !== null) {
    return raw.meatAccounting === 'earned-separate'
      ? earned
      : Math.max(earned, meat)
  }
  return Math.max(wholeCount(raw.xp) ?? 0, meat)
}
/** Validate database JSON snapshots; the API owns all writes. */
function restoreTowerRuns(raw: unknown): TowerRunRecord[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter(
      (run): run is TowerRunRecord =>
        !!run &&
        typeof run === 'object' &&
        Number.isSafeInteger(run.seed) &&
        run.seed >= 0 &&
        run.seed <= 4294967295 &&
        Array.isArray(run.floors),
    )
    .map((run) => ({
      seed: run.seed,
      floors: [
        ...new Set(
          run.floors.filter(
            (floor) =>
              Number.isSafeInteger(floor) &&
              floor >= 0 &&
              floor <= TOWER_BOSS_FLOOR,
          ),
        ),
      ].sort((a, b) => a - b),
    }))
    .slice(-TOWER_RUN_MEMORY)
}

export function restoreProgression(
  raw: unknown,
  now = new Date(),
): Progression {
  const blank = newProgression(now)
  if (!raw || typeof raw !== 'object') return blank
  const p = raw as Partial<Progression> & { xp?: unknown }
  if (
    p.version !== 1 ||
    typeof p.meat !== 'number' ||
    !Number.isSafeInteger(p.meat) ||
    p.meat < 0 ||
    (p.earned === undefined
      ? wholeCount(p.xp) === null
      : wholeCount(p.earned) === null) ||
    !Array.isArray(p.cards) ||
    !Array.isArray(p.receipts) ||
    !p.daily ||
    !p.weekly
  )
    return blank
  const ids = new Set(CARDS.map((c) => c.id))
  const edition = p.collection as number | undefined
  // Faction unlocks (edition 5, Silas 2026-12-03 PT): any save stamped
  // before edition 5 existed before the change and keeps all six crews and
  // the pack shop. Only saves created since start gated.
  const ledger: UnlockLedger = {
    wins: p.wins,
    victories: p.victories,
    legacyUnlocks:
      p.legacyUnlocks === true || edition !== COLLECTION_EDITION || undefined,
  }
  // Collection edition 4 (Silas, 2026-12-02 PT): every account owned the
  // 120-card base. Cards opened under edition 3 (or later) stay; a save from
  // before the edition-3 purge keeps that purge and starts from the base.
  // Base cards come only from the crews this save has open.
  const opened =
    edition === 3 || edition === 4 || edition === COLLECTION_EDITION
      ? p.cards.filter(
          (id): id is string =>
            typeof id === 'string' && ids.has(id) && !BASE_CARD_SET.has(id),
        )
      : []
  const starters = ledger.legacyUnlocks
    ? [...BASE_CARD_IDS]
    : unlockedStarterCards(ledger)
  const cards = [...new Set([...starters, ...opened])]
  const lastPack = Array.isArray(p.lastPack)
    ? p.lastPack.filter(
        (id): id is string => typeof id === 'string' && cards.includes(id),
      )
    : []
  const duplicates = p.lastPackDuplicates
  const lastPackDuplicates =
    Array.isArray(duplicates) && duplicates.every((id) => lastPack.includes(id))
      ? [...new Set(duplicates)]
      : null
  const cleanWin = (
    w: ChallengeWindow,
    period: ChallengePeriod,
  ): ChallengeWindow => {
    if (
      !w ||
      typeof w.key !== 'string' ||
      !Array.isArray(w.crews) ||
      !Array.isArray(w.claimed)
    )
      return window(now, period)
    const n = (value: number) =>
      Number.isSafeInteger(value) && value >= 0 ? value : 0
    const clean: ChallengeWindow = {
      key: w.key,
      slots: [],
      cancelled: [],
      battles: n(w.battles),
      wins: n(w.wins),
      blackoutWins: n(w.blackoutWins),
      factionWins: n(w.factionWins),
      allianceWins: n(w.allianceWins),
      creatures: n(w.creatures),
      levelThreePlays: n(w.levelThreePlays),
      plays: n(w.plays),
      paidBattles: n(w.paidBattles),
      crews: w.crews.filter((id) => TEAMS.some((t) => t.id === id)),
      claimed: [],
    }
    const old = Array.isArray(w.slots) ? w.slots : legacySlots(clean, period)
    clean.slots = CHALLENGE_POOLS.filter(
      (pool) => pool[0]!.period === period,
    ).map((pool) => {
      const slot = old.find(
        (item) => item && pool.some((quest) => quest.id === item.id),
      )
      if (!slot) return freshSlot(pool, w.key)
      const quest = challengeById(slot.id)!
      const crews = Array.isArray(slot.crews)
        ? [
            ...new Set(
              slot.crews.filter((id) => TEAMS.some((team) => team.id === id)),
            ),
          ]
        : []
      return {
        id: slot.id,
        crews,
        value: Math.min(
          quest.target,
          quest.metric === 'crews' ? crews.length : n(slot.value),
        ),
      }
    })
    const active = new Set(clean.slots.map((slot) => slot.id))
    clean.claimed = [...new Set(w.claimed.filter((id) => active.has(id)))]
    clean.cancelled = Array.isArray(w.cancelled)
      ? [
          ...new Set(
            w.cancelled.filter(
              (id) => active.has(id) && !clean.claimed.includes(id),
            ),
          ),
        ]
      : []
    return clean
  }
  return refreshPeriods(
    {
      ...blank,
      meat: p.meat!,
      earned: restoreEarned(p),
      ...(p.meatAccounting === 'earned-separate' &&
      wholeCount(p.earned) !== null
        ? { meatAccounting: 'earned-separate' as const }
        : {}),
      cards,
      wins:
        typeof p.wins === 'number' && Number.isSafeInteger(p.wins) ? p.wins : 0,
      victories: unlockWins(ledger),
      ...(ledger.legacyUnlocks ? { legacyUnlocks: true as const } : {}),
      losses:
        typeof p.losses === 'number' && Number.isSafeInteger(p.losses)
          ? p.losses
          : 0,
      draws:
        typeof p.draws === 'number' && Number.isSafeInteger(p.draws)
          ? p.draws
          : 0,
      receipts: p.receipts.filter((id): id is string => typeof id === 'string'),
      opened:
        typeof p.opened === 'number' && Number.isSafeInteger(p.opened)
          ? p.opened
          : 0,
      lastPack,
      lastPackDuplicates,
      wizPackVouchers: wholeCount(p.wizPackVouchers) ?? 0,
      lastReward:
        typeof p.lastReward === 'string' && p.lastReward.length < 512
          ? p.lastReward
          : '',
      daily: cleanWin(p.daily, 'daily'),
      weekly: cleanWin(p.weekly, 'weekly'),
      evergreen: restoreEvergreen(p.evergreen),
      collection: COLLECTION_EDITION,
      towerRuns: restoreTowerRuns(p.towerRuns),
      lastTowerCard:
        typeof p.lastTowerCard === 'string' && cards.includes(p.lastTowerCard)
          ? p.lastTowerCard
          : null,
    },
    now,
  )
}
