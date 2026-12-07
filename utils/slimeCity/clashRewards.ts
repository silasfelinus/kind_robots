// Server-verified Clash reward matches (Silas, 2026-11-08 PT: "make a solo or
// alliance clash deck and play against cpu ... earning rewards and opening
// packs"). The server issues the seed and rival, keeps the player's deck, and
// pays only for a transcript it can replay exactly: every CPU command must be
// the one chooseClashCpu would pick, and every command must change the state.
import {
  allianceProblems,
  cpuAlliance,
  soloProblems,
  type AllianceDeck,
} from './alliance'
import {
  applyClashCommand,
  chooseClashCpu,
  CLASH_BOSS_RANGE,
  createClash,
  type ClashCommand,
  type ClashState,
} from './clash'
import { validTowerDeck } from './allianceTower'
import { cpuFoeOptions, cpuOpponent } from './cpuOpponents'
import { clashMatchReport, reportMeat } from './matchReport'
import {
  TOWER_BOSS_FLOOR,
  towerFloorMinEnemyLife,
  type BattleOutcome,
} from './progression'
import { CARDS, TEAMS, type Side, type TeamId } from './prototypes'

export type ClashRewardFormat = 'solo' | 'alliance'
/**
 * Silas, 2026-11-10 PT: "bounties and rewards should be activated", then "Do
 * it" to SOLO story, CAMPAIGN and TOWER fights paying out like PRACTICE. A
 * bout brings its own rival and boss life (its story terms); the server checks
 * the terms stay inside the Clash band and replays the fight like any other.
 */
export const CLASH_BOUT_KINDS = [
  'rival',
  'contract',
  'campaign',
  'tower',
] as const
export type ClashBoutKind = (typeof CLASH_BOUT_KINDS)[number]
export interface ClashBoutTerms {
  kind: ClashBoutKind
  bosses: Record<Side, number>
}
/** What the server stores when it issues a Clash reward match. */
export type ClashRewardSetup = (
  | { format: 'solo'; cards: string[] }
  | { format: 'alliance'; deck: AllianceDeck }
) & {
  bout?: ClashBoutTerms
  /** Tower bouts only: the run's terms, so the replay deals the same fight. */
  tower?: ClashTowerTerms
  /**
   * VS only: the catalog CPU deck the player chose to fight (cpuOpponents.ts),
   * so the replay deals the CPU that deck instead of a random crew's.
   */
  foe?: string
  balanceVersion?: 1 | 2
  powerVersion?: 1 | 2
}
/**
 * Silas, 2026-12-02 PT: "The tower should grant some meat even for a failed
 * run." Each Tower floor fight is a server-issued bout, so a lost floor still
 * pays the showed-up Meat. The run itself lives on the device, so the server
 * bounds these terms to what any run can roll instead of trusting them.
 */
export interface ClashTowerTerms {
  openingHand?: Record<Side, number>
  levelTwo?: string[]
  echoes?: Record<Side, number>
  enemyLevelTwo?: number
  /** t-106: which climb and floor this fight is, for the full-climb reward. */
  run?: { seed: number; floor: number }
}

/** Why Tower run terms are out of bounds, or ''. */
export function clashTowerTermsProblem(
  raw: unknown,
  cards: readonly string[],
  enemyLife = CLASH_BOSS_RANGE[1],
): string {
  if (raw === undefined) return ''
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    return 'Malformed Tower terms.'
  const v = raw as Record<string, unknown>
  const pair = (value: unknown, low: number, high: number) =>
    value === undefined ||
    (!!value &&
      typeof value === 'object' &&
      (['player', 'enemy'] as const).every((side) => {
        const n = (value as Record<string, unknown>)[side]
        return (
          Number.isSafeInteger(n) &&
          (n as number) >= low &&
          (n as number) <= high
        )
      }))
  if (!pair(v.openingHand, -2, 2))
    return 'Tower opening hands are out of range.'
  if (!pair(v.echoes, 0, 2)) return 'Tower echoes are out of range.'
  if (
    v.enemyLevelTwo !== undefined &&
    (!Number.isSafeInteger(v.enemyLevelTwo) ||
      (v.enemyLevelTwo as number) < 0 ||
      (v.enemyLevelTwo as number) > 4)
  )
    return 'Tower rival upgrades are out of range.'
  if (
    v.levelTwo !== undefined &&
    (!Array.isArray(v.levelTwo) ||
      v.levelTwo.length > 8 ||
      new Set(v.levelTwo).size !== v.levelTwo.length ||
      !v.levelTwo.every((id) => typeof id === 'string' && cards.includes(id)))
  )
    return 'Tower upgrades must be cards in the run deck.'
  if (v.run !== undefined) {
    const run = v.run as Record<string, unknown> | null
    if (
      !run ||
      typeof run !== 'object' ||
      !Number.isSafeInteger(run.seed) ||
      (run.seed as number) < 0 ||
      (run.seed as number) > 4294967295 ||
      !Number.isSafeInteger(run.floor) ||
      (run.floor as number) < 0 ||
      (run.floor as number) > TOWER_BOSS_FLOOR
    )
      return 'Malformed Tower run.'
    if (enemyLife < towerFloorMinEnemyLife(run.floor as number))
      return 'That rival is too soft for this Tower floor.'
  }
  return ''
}

export const CLASH_REWARD_MODES = {
  solo: 'clash',
  alliance: 'clash-alliance',
} as const
export const CLASH_TRANSCRIPT_MAX = 2000

/** The stored match mode: PRACTICE by format, bouts by kind. */
export function clashRewardMode(setup: ClashRewardSetup): string {
  return setup.bout
    ? 'clash-' + setup.bout.kind
    : CLASH_REWARD_MODES[setup.format]
}

/** Why bout terms are unusable, or ''. */
export function clashBoutProblem(format: unknown, raw: unknown): string {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    return 'Malformed bout terms.'
  const v = raw as Record<string, unknown>
  if (!CLASH_BOUT_KINDS.includes(v.kind as ClashBoutKind))
    return 'Unknown bout.'
  if (v.kind === 'tower' && format !== 'alliance')
    return 'Tower fights deal a Tower deck.'
  const bosses = v.bosses as Record<string, unknown> | null
  const [low, high] = CLASH_BOSS_RANGE
  const life = (n: unknown) =>
    Number.isSafeInteger(n) && (n as number) >= low && (n as number) <= high
  if (
    !bosses ||
    typeof bosses !== 'object' ||
    !life(bosses.player) ||
    !life(bosses.enemy)
  )
    return 'Boss life must stay between ' + low + ' and ' + high + '.'
  return ''
}

const isTeam = (v: unknown): v is TeamId =>
  typeof v === 'string' && TEAMS.some((t) => t.id === v)

/** Why a client-proposed reward deck is unusable for `teamId`, or ''. */
export function clashRewardSetupProblem(
  teamId: string,
  setup: unknown,
): string {
  if (!isTeam(teamId)) return 'Unknown Slime City crew.'
  if (!setup || typeof setup !== 'object') return 'Choose a Clash deck.'
  const v = setup as Record<string, unknown>
  if (v.bout !== undefined) {
    const problem = clashBoutProblem(v.format, v.bout)
    if (problem) return problem
  }
  if (v.foe !== undefined) {
    if (v.bout !== undefined) return 'A story bout names its own rival.'
    if (!cpuOpponent(v.foe)) return 'Unknown CPU deck.'
  }
  if (v.format === 'solo') {
    if (!Array.isArray(v.cards) || v.cards.length > 60) return 'Malformed deck.'
    const problems = soloProblems(teamId, v.cards as string[])
    return problems.length ? problems.join(' · ') : ''
  }
  if (v.format === 'alliance') {
    const deck = v.deck as AllianceDeck | undefined
    if (!deck || typeof deck !== 'object' || !Array.isArray(deck.cards))
      return 'Malformed two-crew deck.'
    if (deck.general !== teamId) return 'Your general must be your crew.'
    const tower = (v.bout as { kind?: unknown } | undefined)?.kind === 'tower'
    if (tower) {
      // A Tower run deck grows and shrinks on the climb (12 to 36 cards).
      if (!validTowerDeck(deck)) return 'Malformed Tower run deck.'
      return clashTowerTermsProblem(
        v.tower,
        deck.cards,
        (v.bout as ClashBoutTerms).bosses.enemy,
      )
    }
    if (v.tower !== undefined) return 'Only Tower bouts carry Tower terms.'
    const problems = allianceProblems(deck)
    return problems.length ? problems.join(' · ') : ''
  }
  return 'Choose a deck.'
}

/** The cards a setup brings, for TRICKLE ownership checks. */
export function clashRewardCards(setup: ClashRewardSetup): string[] {
  return setup.format === 'solo' ? setup.cards : setup.deck.cards
}

/** The exact opening state for an issued match. */
export function clashRewardStart(
  teamId: TeamId,
  foeId: TeamId,
  seed: number,
  setup: ClashRewardSetup,
): ClashState {
  const bosses = setup.bout ? { bosses: setup.bout.bosses } : {}
  const tower = setup.tower
    ? {
        ...(setup.tower.openingHand
          ? { openingHand: setup.tower.openingHand }
          : {}),
        ...(setup.tower.levelTwo
          ? { towerLevelTwo: setup.tower.levelTwo }
          : {}),
        ...(setup.tower.echoes ? { openingEchoes: setup.tower.echoes } : {}),
        ...(setup.tower.enemyLevelTwo
          ? { enemyLevelTwo: setup.tower.enemyLevelTwo }
          : {}),
      }
    : {}
  const balanceVersion = setup.balanceVersion ?? 2
  const powerVersion = setup.powerVersion ?? 2
  const foe = setup.foe ? cpuOpponent(setup.foe) : null
  if (foe)
    return createClash(
      setup.format === 'alliance' ? setup.deck.general : teamId,
      foe.team,
      seed,
      {
        ...cpuFoeOptions(
          setup.format === 'alliance'
            ? { cards: setup.deck.cards, ally: setup.deck.ally }
            : { cards: setup.cards, ally: null },
          foe,
        ),
        balanceVersion,
        powerVersion,
      },
    )
  return setup.format === 'alliance'
    ? createClash(teamId, foeId, seed, {
        alliance: { player: setup.deck, enemy: cpuAlliance(foeId, seed) },
        ...bosses,
        ...tower,
        balanceVersion,
        powerVersion,
      })
    : createClash(teamId, foeId, seed, {
        decks: { player: setup.cards },
        ...bosses,
        balanceVersion,
        powerVersion,
      })
}

const SHAPES: Record<string, (c: Record<string, unknown>) => boolean> = {
  play: (c) =>
    typeof c.card === 'string' &&
    CARDS.some((card) => card.id === c.card) &&
    Number.isSafeInteger(c.lane) &&
    (c.choice === undefined || c.choice === 1),
  power: (c) =>
    Number.isSafeInteger(c.lane) &&
    (c.team === undefined || typeof c.team === 'string'),
  activate: (c) => Number.isSafeInteger(c.uid) && Number(c.uid) > 0,
  move: (c) =>
    Number.isSafeInteger(c.uid) &&
    Number(c.uid) > 0 &&
    Number.isSafeInteger(c.lane),
  pass: () => true,
  strike: () => true,
  end: () => true,
}

/**
 * Replay a client transcript from the issued start. Returns the finished state
 * or a reason it is rejected. Pure, so tests and the server share it.
 */
export function replayClashTranscript(
  start: ClashState,
  commands: unknown,
): { state: ClashState } | { error: string } {
  if (
    !Array.isArray(commands) ||
    commands.length < 3 ||
    commands.length > CLASH_TRANSCRIPT_MAX
  )
    return { error: 'Incomplete or oversized battle transcript.' }
  let s = start
  for (const raw of commands) {
    if (!raw || typeof raw !== 'object') return { error: 'Bad battle command.' }
    const c = raw as Record<string, unknown>
    if (
      typeof c.t !== 'string' ||
      !SHAPES[c.t]?.(c) ||
      (c.side !== 'player' && c.side !== 'enemy')
    )
      return { error: 'Bad battle command.' }
    if (s.victor) return { error: 'Commands after the match ended.' }
    if (c.side !== s.active) return { error: 'Out-of-turn command.' }
    if (s.active === 'enemy') {
      const expected = chooseClashCpu(s, 'enemy')
      if (JSON.stringify(expected) !== JSON.stringify(c))
        return { error: 'CPU commands do not match the server CPU.' }
    }
    const next = applyClashCommand(s, c as unknown as ClashCommand)
    if (next === s) return { error: 'Illegal battle command.' }
    s = next
  }
  if (!s.victor) return { error: 'Match is incomplete.' }
  if (!s.commands.some((c) => c.t === 'play' && c.side === 'player'))
    return { error: 'Battle needs played cards and real turns.' }
  return { state: s }
}

/** Reward ledger entry for a verified Clash match. */
export function clashOutcome(
  matchId: string,
  s: ClashState,
  storedMode = '',
  setup?: ClashRewardSetup,
): BattleOutcome {
  const towerRun = storedMode === 'clash-tower' ? setup?.tower?.run : undefined
  const bout = CLASH_BOUT_KINDS.find((kind) => storedMode === 'clash-' + kind)
  return {
    victor: s.victor!,
    receipt: JSON.stringify(['clash', matchId]),
    mode: 'clash',
    format: s.allies?.player ? 'alliance' : 'solo',
    teamId: s.teams.player,
    foeId: s.teams.enemy,
    levelThreePlays: s.levelThreePlays?.player ?? 0,
    plays: s.commands
      .filter(
        (c): c is Extract<ClashCommand, { t: 'play' }> =>
          c.t === 'play' && c.side === 'player',
      )
      .map((c) => c.card),
    meat: reportMeat(clashMatchReport(s)),
    ...(bout ? { bout } : {}),
    ...(towerRun
      ? { towerRun: { seed: towerRun.seed, floor: towerRun.floor } }
      : {}),
    topLevel: Math.max(1, ...Object.values(s.levels?.player ?? {})),
  }
}
