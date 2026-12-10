import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  SF_NPC_DECK,
  sfNpc,
  sfSchemeExtraPressure,
  type SfSchemeId,
} from './deck'
import {
  SF_ACTIVITY_BOARD,
  SF_OCCUPIED_AT,
  type SfActivityId,
  type SfActivityOutcome,
  type SfThreatBoard,
  type SfThreatCounters,
} from './locations'
import { sfFormArt } from './starter'
import { sfBossTwist, sfBossTwistPressure } from './bossTwists'
import { sfHenchmanCounter, sfHenchmanCounterText } from './henchmen'
import {
  sfDoomEvent,
  sfResolveDoomEvent,
  type SfDoomEvent,
  type SfDoomReceipt,
} from './doomEvents'

export type SfVillainChoice = 'foil' | 'hijack'
export type SfFinaleAccounting = 'cap-six' | 'diminishing' | 'recent'
export type { SfSchemeId } from './deck'

export interface SfVillainOverlay {
  lane: SfActivityId
  npc: SignaturePowerId | null
  form: 2
  title: string
  art: string | null
  destroyed: boolean
}

const MINOR_THREATS: Record<SfActivityId, string> = {
  networking: 'Broadcast Lockout',
  villain: 'The Bodyguard',
  patrol: 'Street Lockdown',
  training: 'Endurance Trial',
  research: 'Laboratory Occupation',
  unknown: 'The Hungry Threshold',
  'last-call': 'Unwelcome Company',
}

export interface SfVillainOffer {
  seat: number
  round: number
  choice: SfVillainChoice | null
}

export interface SfVillainState {
  boss: SignaturePowerId
  personalSchemes: boolean
  crewCounters: boolean
  doomEvents: boolean
  incident: SfDoomEvent | null
  incidentResult: SfDoomReceipt | null
  scheme: SfSchemeId
  round: number
  pressure: number
  contribution: number[]
  recentContribution?: number[]
  crewPool: SignaturePowerId[]
  overlays: Partial<Record<SfActivityId, SfVillainOverlay>>
  offers: SfVillainOffer[]
}

export function sfNewVillain(
  seats: number,
  excluded: readonly SignaturePowerId[],
  random: () => number,
  personalSchemes = false,
  crewCounters = false,
  doomEvents = false,
): SfVillainState {
  if (!Number.isInteger(seats) || seats < 2 || seats > 4)
    throw new Error('Invalid table size')
  const pool = SF_NPC_DECK.filter((npc) => !excluded.includes(npc.signature))
  const boss = pool.splice(Math.floor(random() * pool.length), 1)[0]
  if (!boss) throw new Error('No eligible Grand Villain')
  return {
    boss: boss.signature,
    personalSchemes,
    crewCounters,
    doomEvents,
    incident: null,
    incidentResult: null,
    scheme: boss.scheme.id as SfSchemeId,
    round: 0,
    pressure: 0,
    contribution: Array.from({ length: seats }, () => 0),
    crewPool: pool.map((npc) => npc.signature),
    overlays: {},
    offers: [],
  }
}

// Identity reservation includes the boss and currently active crew only.
// Pass the actual live cast (players and recruits) on each reconciliation.
export function sfVillainReserved(state: SfVillainState): SignaturePowerId[] {
  return [
    state.boss,
    ...Object.values(state.overlays).flatMap((overlay) =>
      overlay.npc ? [overlay.npc] : [],
    ),
  ]
}

export function sfSyncVillainOverlays(
  state: SfVillainState,
  threats: Readonly<SfThreatBoard>,
  held: readonly SignaturePowerId[],
  random: () => number,
) {
  for (const { id } of SF_ACTIVITY_BOARD) {
    if (threats[id].count < SF_OCCUPIED_AT)
      Reflect.deleteProperty(state.overlays, id)
  }
  for (const { id } of SF_ACTIVITY_BOARD) {
    const threat = threats[id]
    if (threat.count < SF_OCCUPIED_AT) continue
    const existing = state.overlays[id]
    if (existing) {
      if (existing.npc && held.includes(existing.npc))
        throw new Error('Incompatible villain crew assignment')
      existing.destroyed = threat.destroyed
      continue
    }
    const unavailable = new Set([...held, ...sfVillainReserved(state)])
    const pool = state.crewPool.filter((npc) => !unavailable.has(npc))
    // Minor incidents are independent of the Grand Villain's identity.
    const npc =
      pool.length && random() >= 0.35
        ? pool[Math.floor(random() * pool.length)]!
        : null
    state.overlays[id] = {
      lane: id,
      npc,
      form: 2,
      title: npc ? sfNpc(npc).villainAlias : MINOR_THREATS[id],
      art: npc ? sfFormArt(npc, 2, 'villain').url : null,
      destroyed: threat.destroyed,
    }
  }
}

export function sfVillainCounters(state: SfVillainState): SfThreatCounters {
  if (!state.crewCounters) return {}
  const counters: SfThreatCounters = {}
  for (const overlay of Object.values(state.overlays))
    if (!overlay.destroyed)
      counters[overlay.lane] = sfHenchmanCounter(overlay.npc, overlay.lane)
  return counters
}

export function sfPrepareVillainIncident(
  state: SfVillainState,
  round: number,
  threats: Readonly<SfThreatBoard>,
) {
  if (!state.doomEvents || round !== state.round + 1 || round > 8) return
  state.incident = sfDoomEvent(state.scheme, state.pressure, round, threats)
}

// The fixed lane resolver owns actual threat clearance and bounty awards.
// This layer consumes its authoritative outcomes once per round, without
// awarding a second bounty or changing commitments after bids are sealed.
export function sfRecordVillainRound(
  state: SfVillainState,
  round: number,
  outcomes: readonly SfActivityOutcome[],
  persistentDoom = false,
  accounting?: SfFinaleAccounting,
): boolean {
  if (
    round !== state.round + 1 ||
    round > 8 ||
    state.offers.some((offer) => offer.choice === null) ||
    outcomes.length !== SF_ACTIVITY_BOARD.length ||
    new Set(outcomes.map((outcome) => outcome.id)).size !== outcomes.length ||
    outcomes.some((outcome) =>
      outcome.grants.some(
        (grant) =>
          !Number.isInteger(grant.seat) ||
          grant.seat < 0 ||
          grant.seat >= state.contribution.length,
      ),
    )
  )
    return false
  state.round = round
  state.offers = []
  if (accounting === 'recent')
    state.recentContribution = (
      state.recentContribution ?? state.contribution.map(() => 0)
    ).map((points) => Math.max(0, points - 1))
  let cleared = 0
  for (const outcome of outcomes) {
    for (const grant of outcome.grants) {
      cleared += grant.cleared
      state.contribution[grant.seat]! += grant.cleared
      if (
        accounting === 'recent' &&
        state.recentContribution &&
        grant.cleared > 0
      )
        state.recentContribution[grant.seat]! += 1
      if (outcome.id === 'villain' && grant.draw === 'villain')
        state.offers.push({ round, seat: grant.seat, choice: null })
    }
  }
  const occupied = outcomes.filter(
    (outcome) => outcome.threat.count >= SF_OCCUPIED_AT,
  ).length
  const unattended = outcomes.filter((outcome) => !outcome.visited).length
  const destroyed = outcomes.filter(
    (outcome) => outcome.threat.destroyed,
  ).length
  // Provisional, bounded pressure differences. Never create extra blocked
  // lanes here: the location resolver alone owns destruction and restoration.
  const extraPressure = sfSchemeExtraPressure(state.scheme, {
    round,
    occupied,
    unattended,
    destroyed,
    contested: outcomes.filter((outcome) => outcome.contested).length,
    cleared,
  })
  const twistPressure = state.personalSchemes
    ? sfBossTwistPressure(state.boss, outcomes)
    : 0
  state.incidentResult =
    state.incident?.round === round
      ? sfResolveDoomEvent(state.incident, outcomes)
      : null
  state.incident = null
  state.pressure = Math.max(
    0,
    Math.min(
      8,
      state.pressure +
        (persistentDoom
          ? Math.min(3, occupied + Math.floor(unattended / 2))
          : occupied > 0
            ? 1
            : 0) +
        extraPressure +
        twistPressure +
        (state.incidentResult?.pressureDelta ?? 0) -
        Math.min(persistentDoom ? 1 : 2, cleared),
    ),
  )
  return true
}

export function sfChooseVillainReward(
  state: SfVillainState,
  seat: number,
  choice: SfVillainChoice,
  persistentDoom = false,
  accounting?: SfFinaleAccounting,
): { renown: number; morality: number } | null {
  if (choice !== 'foil' && choice !== 'hijack') return null
  const offer = state.offers.find(
    (item) => item.seat === seat && item.choice === null,
  )
  if (!offer) return null
  offer.choice = choice
  state.contribution[seat]! += 2
  if (accounting === 'recent' && state.recentContribution && choice === 'foil')
    state.recentContribution[seat]! += 2
  state.pressure = Math.max(
    0,
    state.pressure - (persistentDoom && choice === 'hijack' ? 0 : 1),
  )
  return { renown: 1, morality: choice === 'foil' ? 1 : -1 }
}

export interface SfVillainFinale {
  stopped: boolean
  threshold: number
  total: number
  bonus: number[]
  villainFirst: boolean
}

// Provisional cooperative finale from actual contributions over eight rounds.
// No additional allocation phase or hidden bid access.
export function sfVillainFinale(
  state: SfVillainState,
  baseTarget = 2,
  accounting?: SfFinaleAccounting,
): SfVillainFinale | null {
  if (state.round !== 8 || state.offers.some((offer) => offer.choice === null))
    return null
  const threshold =
    state.contribution.length * (baseTarget + Math.floor(state.pressure / 2))
  // Keep career/achievement contribution intact; only finale credit changes.
  const credit =
    accounting === 'recent'
      ? (state.recentContribution ?? state.contribution.map(() => 0))
      : state.contribution.map((points) =>
          accounting === 'cap-six'
            ? Math.min(6, points)
            : accounting === 'diminishing'
              ? Math.floor(2 * Math.sqrt(points))
              : points,
        )
  const total = credit.reduce((sum, points) => sum + points, 0)
  const stopped = total >= threshold
  return {
    stopped,
    threshold,
    total,
    bonus: credit.map((points) =>
      stopped && points > 0 ? Math.min(5, 1 + Math.floor(points / 2)) : 0,
    ),
    villainFirst: !stopped,
  }
}

export function sfVillainView(state: SfVillainState) {
  const npc = sfNpc(state.boss)
  return {
    boss: state.boss,
    title: npc.villainAlias,
    form: 3 as const,
    art: sfFormArt(state.boss, 3, 'villain').url,
    scheme: npc.scheme.name,
    schemePlan: state.personalSchemes
      ? `${npc.scheme.plan} ${sfBossTwist(state.boss).plan}`
      : npc.scheme.plan,
    pressure: state.pressure,
    contribution: [...state.contribution],
    ...(state.recentContribution
      ? {
          recentContribution: [...state.recentContribution],
          recentTarget:
            state.contribution.length * (2 + Math.floor(state.pressure / 2)),
        }
      : {}),
    incident: state.incident ? { ...state.incident } : null,
    incidentResult: state.incidentResult
      ? { ...state.incidentResult, event: { ...state.incidentResult.event } }
      : null,
    overlays: Object.values(state.overlays).map((overlay) => ({
      ...overlay,
      effect:
        state.crewCounters && !overlay.destroyed
          ? sfHenchmanCounterText(sfHenchmanCounter(overlay.npc, overlay.lane))
          : null,
    })),
  }
}
