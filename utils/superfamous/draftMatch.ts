import {
  SF_ACTIVITY_BOARD,
  SF_OCCUPIED_AT,
  sfEmptyThreatBoard,
  sfResolveActivityBoard,
  type SfActivityEntry,
  type SfActivityId,
  type SfActivityOutcome,
  type SfActivityReward,
  type SfDraftStat,
  type SfThreatBoard,
  type SfThreatCounters,
  type SfBoardExperiment,
} from './locations'
import {
  sfLastCallCard,
  sfLastCallVisits,
  sfNewLastCall,
  sfResolveLastCall,
  type SfLastCallRequest,
  type SfLastCallState,
} from './lastCall'

import {
  SF_GADGET_DECK,
  sfEncounterCard,
  sfNewContentState,
  sfOfferContent,
  sfPeekContent,
  sfReleaseContent,
  sfShuffleContent,
  type SfContentEdition,
  type SfContentState,
  type SfGadgetEffect,
  type SfPreviewFamily,
} from './draftContent'

import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  SF_DRAFT_ROLES,
  sfApplyDraftInvestments,
  sfDraftInvestmentError,
  sfDraftOpenRoles,
  sfDraftRomanticPair,
  sfDraftRoleLabel,
  sfNewDraftCast,
  sfOfferDraftCast,
  sfReleaseDraftCast,
  sfSelectDraftCast,
  type SfDraftCast,
  type SfDraftCastOptions,
  type SfDraftRole,
  type SfRoleInvestment,
} from './draftCast'

import {
  sfBidPowerError,
  sfBidPowerOptions,
  sfResolveBidPower,
  type SfBidPowerId,
  type SfBidFace,
} from './bidPowers'

import {
  sfNewSignatureSlots,
  sfApplySignatureSlots,
  sfSignatureSlotView,
  type SfSignatureSlots,
} from './signatureSlots'

export const SF_DRAFT_VERSION = 2
export const SF_DRAFT_ROUND_TOKENS = [3, 3, 4, 4, 5, 5, 6, 6] as const
export const SF_DRAFT_MAX_LOCATIONS = 3
export const SF_DRAFT_STAT_CAP = 6
export const SF_DRAFT_STATS = [
  'strength',
  'agility',
  'guts',
  'mind',
  'occult',
  'rizz',
] as const satisfies readonly SfDraftStat[]

// Explicit headless comparison switches. The production defaults reproduce
// the current seven-location resolver, including existing command journals.
export interface SfDraftRules extends SfBoardExperiment {
  maxLocations: 2 | 3 | 4
  clashDie: boolean
  refundUncontestedArmor: boolean
  unusedTokensToCredits: boolean
  tieRule: 'villain' | 'seeded'
  grudges: boolean
  runnerUpCredit: boolean
  earnedGrowth?: boolean
  trainingFame?: boolean
  finaleTarget?: 4 | 6
  persistentDoom?: boolean
  finaleAccounting?: 'cap-six' | 'diminishing' | 'recent'
}

export const SF_DRAFT_RULES: Readonly<SfDraftRules> = {
  maxLocations: SF_DRAFT_MAX_LOCATIONS,
  clashDie: true,
  refundUncontestedArmor: true,
  unusedTokensToCredits: true,
  tieRule: 'villain',
  grudges: false,
  runnerUpCredit: false,
}

export type SfDraftStats = Record<SfDraftStat, number>
export type SfDraftAlignment = 'hero' | 'neutral' | 'villain'
export type SfDraftPhase = 'bid' | 'reward' | 'done'

export interface SfDraftSeat {
  stats: SfDraftStats
  armor: number
  credits: number
  renown: number
  morality: number
  alignment: SfDraftAlignment
  form: 1 | 2 | 3
  accessOverride: boolean
}

export interface SfDraftAllocation {
  id: SfActivityId
  tokens: number
  armor: number
  signature?: SfBidPowerId
}

export type SfDraftRewardKind =
  | Exclude<SfActivityReward, 'training' | 'last-call'>
  | SfLastCallRequest
  | 'signature'

export interface SfDraftReward {
  id: string
  seat: number
  kind: SfDraftRewardKind
  fallback?: 'armor' | 'credit'
}

export interface SfDraftShowing extends SfDraftAllocation {
  seat: number
  stat: number
  die: number | null
  total: number | null
  bonus?: number
  grudgeBonus?: number
}

export interface SfDraftMatch {
  version: typeof SF_DRAFT_VERSION
  rules: SfDraftRules
  grudges: boolean[][]
  seed: number
  rng: number
  round: number
  phase: SfDraftPhase
  seats: SfDraftSeat[]
  threats: SfThreatBoard
  bids: (SfDraftAllocation[] | null)[]
  bidFaces: SfBidFace[]
  roundBonus: number
  nextRoundBonus: number
  signatureSlots: SfSignatureSlots
  outcomes: SfActivityOutcome[]
  showings: SfDraftShowing[]
  training: number[]
  upgrades: Partial<Record<SfDraftStat, number>>[]
  rewards: SfDraftReward[]
  lastCall: SfLastCallState
  content: SfContentState
  cast: SfDraftCast
}

function random(match: SfDraftMatch): number {
  match.rng = (Math.imul(match.rng, 1664525) + 1013904223) >>> 0
  return match.rng / 4294967296
}

const whole = (n: number) => Number.isSafeInteger(n) && n >= 0

export function sfDraftAlignment(morality: number): SfDraftAlignment {
  return morality > 0 ? 'hero' : morality < 0 ? 'villain' : 'neutral'
}

export function sfDraftRoleLevel(points: number): 1 | 2 | 3 {
  return points >= 6 ? 3 : points >= 3 ? 2 : 1
}

function formFor(stats: SfDraftStats): 1 | 2 | 3 {
  const levels = Object.values(stats)
  if (
    levels.some((level) => level >= 5) ||
    levels.filter((level) => level >= 4).length >= 2
  )
    return 3
  return levels.some((level) => level >= 3) ? 2 : 1
}

export function sfNewDraftMatch(
  seed: number,
  profiles: readonly SfDraftStats[],
  castOptions: SfDraftCastOptions = {},
  overrides: Partial<SfDraftRules> = {},
  edition: SfContentEdition = 1,
): SfDraftMatch {
  const rules = { ...SF_DRAFT_RULES, ...overrides }
  if (
    ![2, 3, 4].includes(rules.maxLocations) ||
    (rules.capacityMode !== undefined &&
      !['single', 'double-four'].includes(rules.capacityMode)) ||
    (rules.neglectMode !== undefined &&
      !['per-seat', 'pool-two', 'pool-per-seat', 'pool-focus'].includes(
        rules.neglectMode,
      )) ||
    (rules.persistentDoom !== undefined &&
      typeof rules.persistentDoom !== 'boolean') ||
    !['villain', 'seeded'].includes(rules.tieRule) ||
    (rules.finaleAccounting !== undefined &&
      !['cap-six', 'diminishing', 'recent'].includes(rules.finaleAccounting)) ||
    (rules.finaleTarget !== undefined &&
      ![4, 6].includes(rules.finaleTarget)) ||
    (rules.earnedGrowth !== undefined &&
      typeof rules.earnedGrowth !== 'boolean') ||
    (rules.trainingFame !== undefined &&
      typeof rules.trainingFame !== 'boolean') ||
    [
      rules.clashDie,
      rules.refundUncontestedArmor,
      rules.unusedTokensToCredits,
      rules.grudges,
      rules.runnerUpCredit,
    ].some((flag) => typeof flag !== 'boolean')
  )
    throw new Error('Invalid draft rules')
  if (
    !Number.isSafeInteger(seed) ||
    profiles.length < 2 ||
    profiles.length > 4 ||
    profiles.some((stats) =>
      SF_DRAFT_STATS.some(
        (stat) => !whole(stats[stat]) || stats[stat] > SF_DRAFT_STAT_CAP,
      ),
    )
  )
    throw new Error('Invalid draft match configuration')
  const match: SfDraftMatch = {
    version: SF_DRAFT_VERSION,
    rules,
    grudges: profiles.map(() => profiles.map(() => false)),
    seed,
    rng: seed >>> 0,
    round: 1,
    phase: 'bid',
    seats: profiles.map((stats) => ({
      stats: Object.fromEntries(
        SF_DRAFT_STATS.map((stat) => [stat, stats[stat]]),
      ) as SfDraftStats,
      armor: 3,
      credits: 2,
      renown: 0,
      morality: 0,
      alignment: 'neutral',
      form: formFor(stats),
      accessOverride: false,
    })),
    threats: sfEmptyThreatBoard(),
    bids: profiles.map(() => null),
    bidFaces: profiles.map(() => 'hero'),
    roundBonus: 0,
    nextRoundBonus: 0,
    signatureSlots: sfNewSignatureSlots(profiles.length),
    outcomes: [],
    showings: [],
    training: profiles.map(() => 0),
    upgrades: profiles.map(() => ({})),
    rewards: [],
    lastCall: { deck: [], discard: [], pending: [], round: 0 },
    content: sfNewContentState(profiles.length, () => 0, edition),
    cast: sfNewDraftCast(profiles.length, castOptions, () => 0),
  }
  match.lastCall = sfNewLastCall(() => random(match))
  match.content = sfNewContentState(
    profiles.length,
    () => random(match),
    edition,
  )
  match.cast = sfNewDraftCast(profiles.length, castOptions, () => random(match))
  return match
}

export function sfDraftTokens(match: SfDraftMatch): number {
  return (SF_DRAFT_ROUND_TOKENS[match.round - 1] ?? 0) + match.roundBonus
}

function bypasses(match: SfDraftMatch, seat: number, id: SfActivityId) {
  const threat = match.threats[id]
  return (
    match.seats[seat]!.accessOverride &&
    (threat.destroyed || threat.count >= SF_OCCUPIED_AT)
  )
}

export function sfDraftBidError(
  match: SfDraftMatch,
  seatIndex: number,
  allocations: readonly SfDraftAllocation[],
  investment: SfRoleInvestment = {},
): string | null {
  const seat = match.seats[seatIndex]
  if (match.phase !== 'bid' || !seat || match.bids[seatIndex])
    return 'This seat cannot seal another bid.'
  if (
    !Array.isArray(allocations) ||
    allocations.length > match.rules.maxLocations
  )
    return `Choose at most ${match.rules.maxLocations} locations.`
  const used = new Set<SfActivityId>()
  let tokens = 0
  let armor = 0
  for (const allocation of allocations as readonly SfDraftAllocation[]) {
    if (
      !allocation ||
      !SF_ACTIVITY_BOARD.some(({ id }) => id === allocation.id) ||
      used.has(allocation.id) ||
      !whole(allocation.tokens) ||
      allocation.tokens === 0 ||
      !whole(allocation.armor)
    )
      return 'Invalid or duplicate location allocation.'
    if (
      match.threats[allocation.id].destroyed &&
      !bypasses(match, seatIndex, allocation.id)
    )
      return 'That location is temporarily destroyed.'
    used.add(allocation.id)
    tokens += allocation.tokens
    armor += allocation.armor
  }
  if (tokens > sfDraftTokens(match)) return 'Not enough Action Tokens.'
  if (armor > seat.armor) return 'Not enough Plot Armor.'
  const powerError = sfBidPowerError(match, seatIndex, allocations)
  if (powerError) return powerError
  return sfDraftInvestmentError(
    match.cast,
    seatIndex,
    seat.stats.rizz,
    investment,
  )
}

export function sfSealDraftBid(
  match: SfDraftMatch,
  seat: number,
  allocations: readonly SfDraftAllocation[],
  investment: SfRoleInvestment = {},
): string | null {
  const error = sfDraftBidError(match, seat, allocations, investment)
  if (error) return error
  match.bids[seat] = SF_ACTIVITY_BOARD.flatMap(({ id }) =>
    allocations
      .filter((allocation) => allocation.id === id)
      .map(({ tokens, armor, signature }) => ({
        id,
        tokens,
        armor,
        ...(signature === undefined ? {} : { signature }),
      })),
  )
  match.cast.investments[seat] = { ...investment }
  return null
}

function queueReward(
  match: SfDraftMatch,
  seat: number,
  kind: SfDraftRewardKind,
  source: string,
  fallback?: 'armor' | 'credit',
) {
  const id = `${match.round}:${seat}:${source}:${kind}`
  if (kind === 'npc' || kind === 'recruit') {
    if (!sfOfferDraftCast(match.cast, seat, id, kind === 'npc' ? 3 : 1)) {
      if (kind === 'npc') match.seats[seat]!.renown += 1
      return
    }
  }
  if (kind === 'gear' || kind === 'unknown' || kind === 'patrol') {
    if (!sfOfferContent(match.content, id, kind, () => random(match))) {
      // All copies are held or reserved. Do not block the round.
      match.seats[seat]!.armor += 1
      return
    }
  }
  if (
    kind === 'lastCallPreview' ||
    kind === 'unknownPreview' ||
    kind === 'patrolPreview'
  ) {
    const family: SfPreviewFamily =
      kind === 'lastCallPreview'
        ? 'lastCall'
        : kind === 'unknownPreview'
          ? 'unknown'
          : 'patrol'
    if (
      family === 'lastCall' &&
      !match.lastCall.deck.length &&
      match.lastCall.discard.length
    ) {
      match.lastCall.deck = sfShuffleContent(match.lastCall.discard, () =>
        random(match),
      )
      match.lastCall.discard = []
    }
    const card =
      family === 'lastCall'
        ? match.lastCall.deck[0]
        : sfPeekContent(match.content.piles[family], () => random(match))
    if (card) match.content.previews[seat]![family] = card
    return
  }
  match.rewards.push({ id, seat, kind, ...(fallback ? { fallback } : {}) })
}

// A cutoff tie earns no consolation. Only the unique best unsuccessful
// scored bidder can earn the runner-up Credit, even at a capacity-two lane.
export function sfRunnerUpSeat(
  match: SfDraftMatch,
  outcome: SfActivityOutcome,
): number | null {
  if (!outcome.contested || !outcome.winners.length) return null
  const ranked = match.showings
    .filter(
      (showing) =>
        showing.id === outcome.id &&
        showing.total !== null &&
        !outcome.winners.includes(showing.seat),
    )
    .sort((a, b) => b.total! - a.total!)
  const runner = ranked[0]
  return runner &&
    !outcome.tied.includes(runner.seat) &&
    (ranked.length === 1 || ranked[1]!.total !== runner.total)
    ? runner.seat
    : null
}

const clash = [0, 0, 1, 1, 2, 3] as const

export function sfResolveDraftRound(
  match: SfDraftMatch,
  counters: SfThreatCounters = {},
): boolean {
  if (match.phase !== 'bid' || match.bids.some((bid) => bid === null))
    return false
  const entries: Partial<Record<SfActivityId, SfActivityEntry[]>> = {}
  for (const [seat, bid] of match.bids.entries()) {
    for (const allocation of bid!) {
      const activity = SF_ACTIVITY_BOARD.find(({ id }) => id === allocation.id)!
      const entry = {
        seat,
        tokens: allocation.tokens,
        armor: allocation.armor,
        stat: match.seats[seat]!.stats[activity.stat],
        priority:
          match.rules.tieRule === 'seeded'
            ? (seat + match.round + (match.seed >>> 0)) % match.seats.length
            : 0,
        bypass: bypasses(match, seat, activity.id),
      }
      ;(entries[activity.id] ??= []).push(entry)
      match.showings.push({
        ...allocation,
        seat,
        stat: entry.stat,
        die: null,
        total: null,
      })
    }
  }
  const resolution = sfResolveActivityBoard(
    match.threats,
    match.seats.length,
    entries,
    (activity, entry) => {
      const showing = match.showings.find(
        (item) => item.id === activity.id && item.seat === entry.seat,
      )!
      const roll = () =>
        match.rules.clashDie
          ? clash[Math.floor(random(match) * clash.length)]!
          : 0
      const initialDie = roll()
      const resolved = showing.signature
        ? sfResolveBidPower(
            match,
            entry.seat,
            showing,
            entry.stat,
            initialDie,
            roll,
          )
        : { stat: entry.stat, die: initialDie, bonus: 0 }
      let grudgeBonus = 0
      if (match.rules.grudges) {
        for (const rival of entries[activity.id] ?? []) {
          if (match.grudges[entry.seat]?.[rival.seat]) {
            grudgeBonus = 1
            match.grudges[entry.seat]![rival.seat] = false
          }
        }
        showing.grudgeBonus = grudgeBonus
      }
      // In the no-die comparison, die-only signature effects cannot
      // reintroduce a random or minimum die result.
      const die = match.rules.clashDie ? resolved.die : 0
      const total =
        resolved.stat +
        entry.tokens +
        2 * entry.armor +
        die +
        resolved.bonus +
        grudgeBonus
      showing.stat = resolved.stat
      showing.die = die
      if (showing.signature) showing.bonus = resolved.bonus
      showing.total = total
      match.seats[entry.seat]!.armor -= entry.armor
      return total
    },
    (seats) => seats[Math.floor(random(match) * seats.length)]!,
    counters,
    match.rules,
    match.round,
  )
  match.outcomes = resolution.outcomes
  match.threats = resolution.next
  for (const outcome of match.outcomes) {
    const participants = entries[outcome.id] ?? []
    if (!outcome.contested && !match.rules.refundUncontestedArmor)
      for (const entry of participants)
        match.seats[entry.seat]!.armor -= entry.armor
    if (outcome.contested) {
      const losers = participants.filter(
        (entry) => !outcome.winners.includes(entry.seat),
      )
      if (match.rules.grudges)
        for (const loser of losers)
          for (const winner of outcome.winners)
            match.grudges[loser.seat]![winner] = true
      if (match.rules.runnerUpCredit) {
        const runner = sfRunnerUpSeat(match, outcome)
        if (runner !== null) match.seats[runner]!.credits += 1
      }
    }
    for (const grant of outcome.grants) {
      const seat = match.seats[grant.seat]!
      seat.renown += grant.renown
      if (grant.draw === 'training') {
        if (
          SF_DRAFT_STATS.some((stat) => seat.stats[stat] < SF_DRAFT_STAT_CAP)
        ) {
          match.training[grant.seat]! += 1
          if (match.rules.trainingFame) seat.renown += 1
        } else seat.renown += 1
      } else if (grant.draw && grant.draw !== 'last-call')
        queueReward(match, grant.seat, grant.draw, outcome.id)
    }
    if (outcome.id === 'last-call') {
      const previousTop = match.lastCall.deck[0]
      sfLastCallVisits(match.lastCall, match.round, outcome, match.seats, () =>
        random(match),
      )
      if (previousTop !== match.lastCall.deck[0])
        for (const preview of match.content.previews) delete preview.lastCall
    }
  }
  // Experimental earned growth: at most one discretionary advancement on
  // rounds 2, 4 and 6, earned through an actual ordinary reward. A Training
  // winner already has an upgrade; no double credit or automatic free stat.
  if (match.rules.earnedGrowth && [2, 4, 6].includes(match.round)) {
    for (const [index, seat] of match.seats.entries()) {
      if (
        seat.form < 3 &&
        !match.training[index] &&
        !match.outcomes.some(
          (outcome) =>
            outcome.id === 'training' &&
            outcome.grants.some(
              (grant) => grant.seat === index && grant.ordinary,
            ),
        ) &&
        match.outcomes.some((outcome) =>
          outcome.grants.some(
            (grant) => grant.seat === index && grant.ordinary,
          ),
        ) &&
        SF_DRAFT_STATS.some((stat) => seat.stats[stat] < SF_DRAFT_STAT_CAP)
      )
        match.training[index] = 1
    }
  }
  for (const [index, bid] of match.bids.entries()) {
    const spent = bid!.reduce((sum, item) => sum + item.tokens, 0)
    if (match.rules.unusedTokensToCredits)
      match.seats[index]!.credits += sfDraftTokens(match) - spent
  }
  match.phase = 'reward'
  for (const visit of [...match.lastCall.pending])
    if (!sfLastCallCard(visit.card).optional)
      sfChooseDraftLastCall(match, visit.seat, visit.card, true)
  return true
}

export function sfChooseDraftTraining(
  match: SfDraftMatch,
  seat: number,
  stat: SfDraftStat,
): boolean {
  if (
    match.phase !== 'reward' ||
    !match.seats[seat] ||
    !match.training[seat] ||
    !SF_DRAFT_STATS.includes(stat)
  )
    return false
  const upgrades = match.upgrades[seat]!
  if (
    match.seats[seat]!.stats[stat] + (upgrades[stat] ?? 0) >=
    SF_DRAFT_STAT_CAP
  )
    return false
  upgrades[stat] = (upgrades[stat] ?? 0) + 1
  match.training[seat]! -= 1
  return true
}

export function sfChooseDraftLastCall(
  match: SfDraftMatch,
  seat: number,
  card: string,
  accepted: boolean,
): boolean {
  if (match.phase !== 'reward') return false
  const resolved = sfResolveLastCall(
    match.lastCall,
    match.seats,
    seat,
    card,
    accepted,
  )
  if (!resolved) return false
  if (resolved.request) queueReward(match, seat, resolved.request, card)
  return true
}

// Only a trusted reward resolver may acknowledge a queued grant. No client
// command can supply a balance, stat delta, or an arbitrary reward kind.
export function sfSettleDraftReward(
  match: SfDraftMatch,
  rewardId: string,
  apply: (reward: Readonly<SfDraftReward>, seat: SfDraftSeat) => boolean,
): boolean {
  if (match.phase !== 'reward') return false
  const index = match.rewards.findIndex(({ id }) => id === rewardId)
  if (index < 0) return false
  const reward = match.rewards[index]!
  const original = match.seats[reward.seat]!
  const staged = { ...original, stats: { ...original.stats } }
  if (!apply({ ...reward }, staged)) return false
  match.seats[reward.seat] = staged
  match.rewards.splice(index, 1)
  sfReleaseContent(match.content, rewardId)
  sfReleaseDraftCast(match.cast, rewardId)
  return true
}

// Player commands resolve only the card reserved for their own reward.
export function sfChooseDraftEncounter(
  match: SfDraftMatch,
  seat: number,
  rewardId: string,
  option: number,
): boolean {
  if (match.phase !== 'reward' || (option !== 0 && option !== 1)) return false
  const reward = match.rewards.find(
    (item) => item.id === rewardId && item.seat === seat,
  )
  const offer = match.content.offers[rewardId]
  if (!reward || !offer || offer.family === 'gear') return false
  const card = sfEncounterCard(offer.family, offer.card, match.content.edition)
  if (!card) return false
  const effect = card.choices[option].effect
  const settled = sfSettleDraftReward(match, rewardId, (_grant, staged) => {
    if (staged.credits + (effect.credits ?? 0) < 0) return false
    staged.credits += effect.credits ?? 0
    staged.armor += effect.armor ?? 0
    staged.renown += effect.renown ?? 0
    staged.morality = Math.min(
      5,
      Math.max(-5, staged.morality + (effect.morality ?? 0)),
    )
    return true
  })
  if (!settled) return false
  if (effect.stat) {
    const upgrades = match.upgrades[seat]!
    const stats = match.seats[seat]!.stats
    if (stats[effect.stat] + (upgrades[effect.stat] ?? 0) < SF_DRAFT_STAT_CAP)
      upgrades[effect.stat] = (upgrades[effect.stat] ?? 0) + 1
    else match.seats[seat]!.renown += 1
    if (
      SF_DRAFT_STATS.every(
        (stat) => stats[stat] + (upgrades[stat] ?? 0) >= SF_DRAFT_STAT_CAP,
      )
    ) {
      match.seats[seat]!.renown += match.training[seat]!
      match.training[seat] = 0
    }
  }
  if (effect.followup)
    queueReward(match, seat, effect.followup, rewardId, effect.fallback)
  return true
}

export function sfClaimDraftGear(
  match: SfDraftMatch,
  seat: number,
  rewardId: string,
): boolean {
  if (match.phase !== 'reward') return false
  const index = match.rewards.findIndex(
    (item) =>
      item.id === rewardId && item.seat === seat && item.kind === 'gear',
  )
  if (index < 0 || match.content.offers[rewardId]?.family !== 'gear')
    return false
  sfReleaseContent(match.content, rewardId, seat)
  match.rewards.splice(index, 1)
  return true
}

type RewardGadgetEffect = Exclude<SfGadgetEffect, { trigger: 'patrol-preview' }>

function sfRewardGadgetAvailable(
  match: SfDraftMatch,
  seat: number,
  effect: RewardGadgetEffect,
): boolean {
  if (match.phase !== 'reward' || match.content.gearPassed[seat]) return false
  const showing = (lane: SfActivityId) =>
    match.showings.find((entry) => entry.id === lane && entry.seat === seat)
  const ordinary = (lane?: SfActivityId) =>
    match.outcomes.some(
      (outcome) =>
        (!lane || outcome.id === lane) &&
        outcome.grants.some((grant) => grant.seat === seat && grant.ordinary),
    )
  const contest = (won: boolean, predicate: (lane: SfActivityId) => boolean) =>
    match.outcomes.some(
      (outcome) =>
        outcome.contested &&
        showing(outcome.id) &&
        outcome.winners.includes(seat) === won &&
        predicate(outcome.id),
    )
  switch (effect.trigger) {
    case 'patrol-win':
      return ordinary('patrol')
    case 'contested-win':
      return contest(true, () => true)
    case 'contest-loss':
      return contest(false, () => true)
    case 'armor-loss':
      return contest(false, (lane) => (showing(lane)?.armor ?? 0) > 0)
    case 'ordinary':
      return ordinary()
    case 'villain-clear':
      return match.outcomes.some(
        (outcome) =>
          outcome.id === 'villain' &&
          outcome.grants.some(
            (grant) => grant.seat === seat && grant.cleared > 0,
          ),
      )
    case 'patrol-loss':
      return contest(false, (lane) => lane === 'patrol')
    case 'networking-win':
      return ordinary('networking')
    case 'signature-win':
      return contest(true, (lane) => Boolean(showing(lane)?.signature))
    case 'research-win':
      return ordinary('research')
    case 'armor-spent':
      return (
        match.outcomes.reduce(
          (sum, outcome) =>
            sum + (outcome.contested ? (showing(outcome.id)?.armor ?? 0) : 0),
          0,
        ) >= 2
      )
  }
}

function sfDraftGadgetAvailable(
  match: SfDraftMatch,
  seat: number,
  cardId: string,
) {
  const card = SF_GADGET_DECK.find((entry) => entry.id === cardId)
  if (!card || !match.content.inventory[seat]?.includes(cardId)) return false
  if (card.effect.trigger !== 'patrol-preview')
    return sfRewardGadgetAvailable(match, seat, card.effect)
  const pile = match.content.piles.patrol
  return (
    match.phase === 'bid' &&
    match.bids[seat] === null &&
    !match.content.previews[seat]?.patrol &&
    Boolean(pile.draw.length || pile.discard.length)
  )
}

export function sfDraftGadgetOptions(
  match: SfDraftMatch,
  viewer: number | null,
) {
  if (viewer === null || !match.seats[viewer]) return []
  return SF_GADGET_DECK.filter((card) =>
    sfDraftGadgetAvailable(match, viewer, card.id),
  ).map((card) => ({
    id: card.id,
    title: card.title,
    ability: card.ability,
    redemption: card.redemption,
    command: { type: 'gadget' as const, card: card.id },
  }))
}

export function sfUseDraftGadget(
  match: SfDraftMatch,
  seat: number,
  cardId: string,
) {
  if (!sfDraftGadgetAvailable(match, seat, cardId)) return false
  const card = SF_GADGET_DECK.find((entry) => entry.id === cardId)!
  if (card.effect.trigger === 'patrol-preview') {
    const id = sfPeekContent(match.content.piles.patrol, () => random(match))
    if (!id) return false
    match.content.previews[seat]!.patrol = id
  } else {
    match.seats[seat]![card.effect.resource] += card.effect.amount
  }
  const inventory = match.content.inventory[seat]!
  inventory.splice(inventory.indexOf(cardId), 1)
  match.content.piles.gear.discard.push(cardId)
  return true
}

export function sfPassDraftGadgets(match: SfDraftMatch, seat: number) {
  if (match.phase !== 'reward' || !sfDraftGadgetOptions(match, seat).length)
    return false
  match.content.gearPassed[seat] = true
  return true
}

export function sfRedeemDraftGear(
  match: SfDraftMatch,
  seat: number,
  cardId: string,
): boolean {
  if (match.phase !== 'bid' || !match.seats[seat] || match.bids[seat])
    return false
  const inventory = match.content.inventory[seat]!
  const index = inventory.indexOf(cardId)
  const card = SF_GADGET_DECK.find((entry) => entry.id === cardId)
  if (index < 0 || !card) return false
  inventory.splice(index, 1)
  match.content.piles.gear.discard.push(cardId)
  match.seats[seat]!.armor += card.redemption
  return true
}

export function sfChooseDraftNpc(
  match: SfDraftMatch,
  seat: number,
  rewardId: string,
  npc: SignaturePowerId | null,
  role: SfDraftRole | null,
): boolean {
  if (match.phase !== 'reward') return false
  const index = match.rewards.findIndex(
    (item) =>
      item.id === rewardId &&
      item.seat === seat &&
      (item.kind === 'npc' || item.kind === 'recruit'),
  )
  if (index < 0 || !sfSelectDraftCast(match.cast, seat, rewardId, npc, role))
    return false
  match.rewards.splice(index, 1)
  return true
}

export function sfAdvanceDraftRound(match: SfDraftMatch): boolean {
  if (
    match.phase !== 'reward' ||
    match.rewards.length ||
    match.lastCall.pending.length ||
    match.training.some((points) => points > 0)
  )
    return false
  for (const [index, seat] of match.seats.entries()) {
    for (const stat of SF_DRAFT_STATS)
      seat.stats[stat] += match.upgrades[index]![stat] ?? 0
    seat.form = formFor(seat.stats)
    seat.alignment = sfDraftAlignment(seat.morality)
    if (seat.alignment !== 'neutral') match.bidFaces[index] = seat.alignment
  }
  sfApplyDraftInvestments(match.cast)
  sfApplySignatureSlots(match)
  if (match.round === SF_DRAFT_ROUND_TOKENS.length) {
    match.phase = 'done'
    return true
  }
  match.round += 1
  match.roundBonus = match.nextRoundBonus
  match.nextRoundBonus = 0
  match.phase = 'bid'
  match.content.gearPassed = match.seats.map(() => false)
  match.bids = match.seats.map(() => null)
  match.outcomes = []
  match.showings = []
  match.training = match.seats.map(() => 0)
  match.upgrades = match.seats.map(() => ({}))
  return true
}

// Pass a server-authenticated seat index, or null for a spectator. The
// private draw order and RNG state never appear in the returned view.
export function sfDraftView(match: SfDraftMatch, viewer: number | null) {
  return {
    version: match.version,
    edition: match.content.edition ?? 1,
    rules: { ...match.rules },
    grudges: match.grudges.map((row) => [...row]),
    round: match.round,
    roundBonus: match.roundBonus,
    nextRoundBonus: match.nextRoundBonus,
    phase: match.phase,
    seats: match.seats.map((seat) => ({ ...seat, stats: { ...seat.stats } })),
    threats: Object.fromEntries(
      Object.entries(match.threats).map(([id, threat]) => [id, { ...threat }]),
    ),
    bidPowers: viewer === null ? [] : sfBidPowerOptions(match, viewer),
    signatures: match.seats.map((_, seat) =>
      sfSignatureSlotView(match, seat, viewer),
    ),
    sealed: match.bids.map((bid) => bid !== null),
    bids: match.bids.map((bid, index) =>
      match.phase !== 'bid' || viewer === index
        ? (bid?.map((item) => ({ ...item })) ?? null)
        : null,
    ),
    outcomes: match.outcomes.map((outcome) => ({
      ...outcome,
      winners: [...outcome.winners],
      tied: [...outcome.tied],
      grants: outcome.grants.map((grant) => ({ ...grant })),
      threat: { ...outcome.threat },
    })),
    showings: match.showings.map((showing) => ({ ...showing })),
    training: viewer === null ? 0 : (match.training[viewer] ?? 0),
    upgrades: viewer === null ? {} : { ...match.upgrades[viewer] },
    rewards: match.rewards
      .filter((reward) => reward.seat === viewer)
      .map((reward) => ({ ...reward })),
    lastCall: match.lastCall.pending
      .filter((visit) => visit.seat === viewer)
      .map((visit) => ({ ...visit })),
    offers: match.rewards
      .filter(
        (reward) => reward.seat === viewer && match.content.offers[reward.id],
      )
      .map((reward) => ({
        rewardId: reward.id,
        ...match.content.offers[reward.id]!,
      })),
    gear: viewer === null ? [] : [...(match.content.inventory[viewer] ?? [])],
    gadgetOptions: sfDraftGadgetOptions(match, viewer),
    previews: viewer === null ? {} : { ...match.content.previews[viewer] },
    cast: match.cast.roles.map((row, seat) => ({
      player: match.cast.players[seat],
      roles: SF_DRAFT_ROLES.flatMap((role) => {
        const relationship = row[role]
        return relationship
          ? [
              {
                role,
                label: sfDraftRoleLabel(
                  role,
                  match.seats[seat]!.alignment === 'villain',
                ),
                ...relationship,
                level: sfDraftRoleLevel(relationship.points),
              },
            ]
          : []
      }),
    })),
    recruitment: match.rewards
      .filter(
        (reward) => reward.seat === viewer && match.cast.offers[reward.id],
      )
      .map((reward) => ({
        rewardId: reward.id,
        cards: match.cast.offers[reward.id]!.cards.map((npc) => {
          const roles = sfDraftOpenRoles(match.cast, reward.seat, npc)
          const pair = roles.includes('love')
            ? sfDraftRomanticPair(match.cast, reward.seat, npc)
            : undefined
          return {
            npc,
            roles,
            ...(pair?.reason ? { romance: pair.reason } : {}),
          }
        }),
      })),
    investments: viewer === null ? {} : { ...match.cast.investments[viewer] },
  }
}
