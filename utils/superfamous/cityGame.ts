import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { SF_NPC_DECK } from './deck'
import {
  SF_DRAFT_STATS,
  SF_DRAFT_STAT_CAP,
  sfAdvanceDraftRound,
  sfChooseDraftEncounter,
  sfChooseDraftLastCall,
  sfChooseDraftNpc,
  sfChooseDraftTraining,
  sfClaimDraftGear,
  sfDraftTokens,
  sfDraftView,
  sfNewDraftMatch,
  sfRedeemDraftGear,
  sfUseDraftGadget,
  sfPassDraftGadgets,
  sfResolveDraftRound,
  sfSealDraftBid,
  sfSettleDraftReward,
  type SfDraftAllocation,
  type SfDraftMatch,
  type SfDraftStats,
  type SfDraftRules,
} from './draftMatch'
import type { SfDraftRole, SfRoleInvestment, SfRomanticPair } from './draftCast'
import { SF_ROMANTIC_PAIRS } from './romanticPairs'
import { sfEncounterCard, type SfContentEdition } from './draftContent'
import { sfLastCallCard } from './lastCall'
import {
  SF_ACTIVITY_BOARD,
  type SfDraftStat,
  type SfActivityId,
} from './locations'
import { sfStartingAttributes } from './starter'
import {
  sfChooseVillainReward,
  sfNewVillain,
  sfRecordVillainRound,
  sfSyncVillainOverlays,
  sfVillainFinale,
  sfVillainCounters,
  sfPrepareVillainIncident,
  sfVillainReserved,
  sfVillainView,
  type SfVillainChoice,
  type SfVillainFinale,
  type SfVillainState,
} from './draftVillain'

import {
  sfAdvancePowerFaces,
  sfApplyCityPower,
  sfCityPowerOptions,
  sfNewPowerUsage,
  type SfPowerUsage,
  type SfPowerCommand,
  type SfPowerPass,
} from './cityPowers'

import {
  sfChooseSignatureDiscovery,
  sfDiscoveryOptions,
} from './signatureDiscovery'
import type { SfPowerLevel } from './powers'
import {
  sfNewPsychicState,
  sfPsychicRequestValid,
  sfRecordPsychicRequest,
  sfPsychicCapstoneValid,
  sfRecordPsychicCapstone,
  sfStartPsychicWindow,
  sfPsychicRespond,
  sfApplyPsychicWindow,
  sfPsychicView,
  sfResetPsychicRound,
  type SfPsychicState,
  type SfReadMove,
  type SfPsychicCapstone,
} from './psychicRead'

import {
  sfNewRelationships,
  sfAdvanceRelationships,
  sfResolveRelationships,
  sfUseRelationship,
  sfRelationshipView,
  type SfRelationshipState,
  type SfRelationshipCommand,
} from './cityRelationships'

import { sfFinalDossier, sfNewsEdition, type SfNewsEdition } from './cityNews'
import {
  sfCityAwardView,
  sfDrawCityAwards,
  sfScoreCityAwards,
  type SfCityAwardId,
  type SfCityAwardResult,
} from './cityAwards'

export interface SfCityGame {
  ruleset: 'city-v2'
  match: SfDraftMatch
  villain: SfVillainState
  finale: SfVillainFinale | null
  powers: SfPowerUsage[]
  psychic: SfPsychicState
  relationships: SfRelationshipState
  news: SfNewsEdition[]
  awards: SfCityAwardId[]
  awardResults: SfCityAwardResult[]
  // Legacy-only allied identities are reserved alongside villain crew.
  legacyReserve?: SignaturePowerId[]
}

export type SfCityCommand =
  | SfPowerCommand
  | SfPowerPass
  | SfRelationshipCommand
  | {
      type: 'seal'
      allocations: SfDraftAllocation[]
      investment?: SfRoleInvestment
      readTarget?: number
      readPower?: SfPsychicCapstone
      readLane?: SfActivityId
    }
  | { type: 'read-adjust'; move: SfReadMove | null }
  | { type: 'training'; stat: SfDraftStat }
  | { type: 'encounter'; rewardId: string; option: 0 | 1 }
  | { type: 'gear'; rewardId: string }
  | { type: 'redeem'; card: string }
  | { type: 'gadget'; card: string }
  | { type: 'gadget-pass' }
  | {
      type: 'recruit'
      rewardId: string
      npc: SignaturePowerId | null
      role: SfDraftRole | null
    }
  | { type: 'last-call'; card: string; accepted: boolean }
  | { type: 'villain'; rewardId: string; choice: SfVillainChoice }
  | { type: 'signature-fallback'; rewardId: string }
  | {
      type: 'signature-borrow'
      rewardId: string
      identity: SignaturePowerId
      tier: SfPowerLevel
    }

function nextRandom(match: SfDraftMatch) {
  match.rng = (Math.imul(match.rng, 1664525) + 1013904223) >>> 0
  return match.rng / 4294967296
}

export function sfCityStartingStats(id: SignaturePowerId): SfDraftStats {
  const old = sfStartingAttributes(id)
  const stats: SfDraftStats = {
    strength: old.strength,
    agility: old.agility,
    guts: 0,
    mind: old.psychic + old.intellect,
    occult: old.magic,
    rizz: old.rizz,
  }
  // Provisional compatibility mapping until the authored six-stat profiles
  // are available. Preserve the original three-point starting budget.
  if (stats.mind === 3) {
    stats.mind = 2
    stats.guts = 1
  }
  return stats
}

export function sfNewCityGame(
  seed: number,
  players: readonly SignaturePowerId[],
  romanticPairs: readonly SfRomanticPair[] | undefined = undefined,
  rules: Partial<SfDraftRules> = {},
  edition: SfContentEdition = 1,
): SfCityGame {
  const known = new Set(SF_NPC_DECK.map((npc) => npc.signature))
  if (
    !Number.isSafeInteger(seed) ||
    players.length < 2 ||
    players.length > 4 ||
    new Set(players).size !== players.length ||
    players.some((id) => !known.has(id))
  )
    throw new Error('Invalid city game setup')
  let rng = seed >>> 0
  const villain = sfNewVillain(
    players.length,
    players,
    () => {
      rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0
      return rng / 4294967296
    },
    edition >= 5,
    edition >= 6,
    edition >= 8,
  )
  const match = sfNewDraftMatch(
    seed,
    players.map(sfCityStartingStats),
    {
      players,
      reserved: [villain.boss],
      romanticPairs: romanticPairs ?? (edition >= 4 ? SF_ROMANTIC_PAIRS : []),
    },
    {
      runnerUpCredit: edition >= 3,
      ...(edition >= 9 ? { finaleAccounting: 'recent' as const } : {}),
      ...rules,
    },
    edition,
  )
  if (match.rules.finaleAccounting === 'recent')
    villain.recentContribution = players.map(() => 0)
  match.threats.villain.count = 1
  sfPrepareVillainIncident(villain, match.round, match.threats)
  return {
    ruleset: 'city-v2',
    match,
    villain,
    finale: null,
    powers: players.map(() => sfNewPowerUsage()),
    psychic: sfNewPsychicState(players.length),
    relationships: sfNewRelationships(players.length, edition >= 4),
    news: [],
    awards: edition >= 3 ? sfDrawCityAwards(seed) : [],
    awardResults: [],
  }
}

// Reconcile only at the round boundary, after all reserved reward draws
// have been selected or declined. Released crew return to the NPC deck.
function syncCrew(game: SfCityGame) {
  const { match, villain } = game
  const held = [
    ...(game.legacyReserve ?? []),
    ...match.cast.players.filter((id): id is SignaturePowerId => id !== null),
    ...match.cast.roles.flatMap((roles) =>
      Object.values(roles).map((role) => role.npc),
    ),
  ]
  const previous = match.cast.reserved
  sfSyncVillainOverlays(villain, match.threats, held, () => nextRandom(match))
  const reserved = [
    ...sfVillainReserved(villain),
    ...(game.legacyReserve ?? []),
  ]
  match.cast.reserved = reserved
  match.cast.deck = [
    ...match.cast.deck.filter((id) => !reserved.includes(id)),
    ...previous.filter((id) => !reserved.includes(id) && !held.includes(id)),
  ]
}

export function sfCityResolve(game: SfCityGame): boolean {
  const { match, villain, psychic } = game
  if (match.phase !== 'bid' || match.bids.some((bid) => bid === null))
    return false
  if (psychic.requests.length && !psychic.snapshot)
    return sfStartPsychicWindow(match, psychic)
  if (
    psychic.snapshot &&
    !psychic.applied &&
    !sfApplyPsychicWindow(match, psychic)
  )
    return false
  if (!sfResolveDraftRound(match, sfVillainCounters(villain))) return false
  sfResolveRelationships(match, game.relationships)
  game.news.push(sfNewsEdition(match))
  if (
    !sfRecordVillainRound(
      villain,
      match.round,
      match.outcomes,
      match.rules.persistentDoom,
      match.rules.finaleAccounting,
    )
  )
    throw new Error('Villain round out of sync')
  return true
}

// The host supplies a deadline event, not an ordinary player command.
// Round binding rejects a late timeout from a previous read window.
export function sfCityReadTimeout(
  game: SfCityGame,
  round: number,
  seat: number,
): boolean {
  if (
    game.match.round !== round ||
    !Number.isInteger(seat) ||
    !game.match.seats[seat]
  )
    return false
  return sfPsychicRespond(game.match, game.psychic, seat, null)
}

export function sfCityAdvance(game: SfCityGame): boolean {
  if (!sfAdvanceDraftRound(game.match)) return false
  syncCrew(game)
  if (game.match.phase !== 'done')
    sfPrepareVillainIncident(game.villain, game.match.round, game.match.threats)
  sfAdvancePowerFaces(game)
  sfResetPsychicRound(game.psychic)
  sfAdvanceRelationships(game.match, game.relationships)
  if (game.match.phase === 'done') {
    const finale = sfVillainFinale(
      game.villain,
      game.match.rules.finaleTarget,
      game.match.rules.finaleAccounting,
    )
    if (!finale) throw new Error('Finale is missing')
    game.finale = finale
    for (const [seat, bonus] of finale.bonus.entries())
      game.match.seats[seat]!.renown += bonus
    game.awardResults = sfScoreCityAwards(game)
    for (const award of game.awardResults)
      if (award.seat !== null)
        game.match.seats[award.seat]!.renown += award.renown
  }
  return true
}

export function sfCityCommand(
  game: SfCityGame,
  seat: number,
  cmd: SfCityCommand,
): boolean {
  const { match, villain } = game
  if (!Number.isInteger(seat) || !match.seats[seat]) return false
  if (
    game.psychic.snapshot &&
    !game.psychic.applied &&
    cmd.type !== 'read-adjust'
  )
    return false
  switch (cmd.type) {
    case 'relationship':
    case 'relationship-pass':
      return sfUseRelationship(match, game.relationships, seat, cmd)
    case 'read-adjust':
      return sfPsychicRespond(match, game.psychic, seat, cmd.move)
    case 'power':
    case 'power-pass':
      return sfApplyCityPower(game, seat, cmd)
    case 'seal':
      if (cmd.readPower !== undefined) {
        if (
          !sfPsychicCapstoneValid(
            match,
            game.psychic,
            seat,
            cmd.readPower,
            cmd.readTarget,
            cmd.readLane,
            cmd.allocations,
          )
        )
          return false
      } else if (
        cmd.readLane !== undefined ||
        (cmd.readTarget !== undefined &&
          !sfPsychicRequestValid(
            match,
            game.psychic,
            seat,
            cmd.readTarget,
            cmd.allocations,
          ))
      )
        return false
      if (sfSealDraftBid(match, seat, cmd.allocations, cmd.investment) !== null)
        return false
      if (cmd.readPower !== undefined)
        sfRecordPsychicCapstone(
          match,
          game.psychic,
          seat,
          cmd.readPower,
          cmd.readTarget,
          cmd.readLane,
        )
      else if (cmd.readTarget !== undefined)
        sfRecordPsychicRequest(match, game.psychic, seat, cmd.readTarget)
      return true
    case 'training':
      return sfChooseDraftTraining(match, seat, cmd.stat)
    case 'encounter':
      return sfChooseDraftEncounter(match, seat, cmd.rewardId, cmd.option)
    case 'gear':
      return sfClaimDraftGear(match, seat, cmd.rewardId)
    case 'redeem':
      return sfRedeemDraftGear(match, seat, cmd.card)
    case 'gadget':
      return sfUseDraftGadget(match, seat, cmd.card)
    case 'gadget-pass':
      return sfPassDraftGadgets(match, seat)
    case 'recruit':
      return sfChooseDraftNpc(match, seat, cmd.rewardId, cmd.npc, cmd.role)
    case 'last-call':
      return sfChooseDraftLastCall(match, seat, cmd.card, cmd.accepted)
    case 'villain': {
      if (
        !match.rewards.some(
          (reward) =>
            reward.id === cmd.rewardId &&
            reward.seat === seat &&
            reward.kind === 'villain',
        )
      )
        return false
      return sfSettleDraftReward(match, cmd.rewardId, (_reward, staged) => {
        const result = sfChooseVillainReward(
          villain,
          seat,
          cmd.choice,
          match.rules.persistentDoom,
          match.rules.finaleAccounting,
        )
        if (!result) return false
        staged.renown += result.renown
        staged.morality = Math.max(
          -5,
          Math.min(5, staged.morality + result.morality),
        )
        return true
      })
    }
    case 'signature-borrow':
      return sfChooseSignatureDiscovery(
        match,
        seat,
        cmd.rewardId,
        cmd.identity,
        cmd.tier,
      )
    case 'signature-fallback': {
      // Declining or having no eligible signature still earns the printed fallback.
      if (
        !match.rewards.some(
          (reward) =>
            reward.id === cmd.rewardId &&
            reward.seat === seat &&
            reward.kind === 'signature',
        )
      )
        return false
      return sfSettleDraftReward(match, cmd.rewardId, (reward, staged) => {
        if (reward.fallback === 'credit') staged.credits += 1
        else staged.armor += 1
        return true
      })
    }
  }
}

export function sfCityView(game: SfCityGame, viewer: number | null) {
  const standings = game.match.seats
    .map((seat, index) => ({
      seat: index,
      renown: seat.renown,
    }))
    .sort((a, b) => b.renown - a.renown || a.seat - b.seat)
  return {
    ...sfDraftView(game.match, viewer),
    villain: sfVillainView(game.villain),
    finale: game.finale
      ? { ...game.finale, bonus: [...game.finale.bonus] }
      : null,
    standings,
    awards: sfCityAwardView(game),
    news: game.news.map((edition) => ({
      round: edition.round,
      results: edition.results.map((result) => ({ ...result })),
      destroyed: [...edition.destroyed],
    })),
    dossier: sfFinalDossier(game),
    tokens: sfDraftTokens(game.match),
    discoveries:
      viewer === null
        ? []
        : game.match.rewards
            .filter(
              (reward) => reward.kind === 'signature' && reward.seat === viewer,
            )
            .map((reward) => ({
              rewardId: reward.id,
              choices: sfDiscoveryOptions(game.match, viewer, reward.id),
            })),
    psychic: sfPsychicView(game.match, game.psychic, viewer),
    relationships: sfRelationshipView(game.match, game.relationships, viewer),
    powerOptions: viewer === null ? [] : sfCityPowerOptions(game, viewer),
    powerFace: viewer === null ? null : (game.powers[viewer]?.face ?? null),
  }
}

export type SfCityView = ReturnType<typeof sfCityView>

// CPU receives exactly the same seat-scoped view as a human player.
// It never reads the hidden deck, RNG, or a rival's unsealed allocation.
export function sfCityCpuCommand(
  view: SfCityView,
  seat: number,
): SfCityCommand | null {
  const player = view.seats[seat]
  if (!player || view.phase === 'done') return null
  if (view.psychic.reading) {
    const read = view.psychic.read
    if (!read) return null
    const enemyTokens = (id: SfReadMove['to']) =>
      read.snapshot.find((bid) => bid.id === id)?.tokens ?? 0
    const move =
      read.moves.find(
        (move) =>
          enemyTokens(move.from) > enemyTokens(move.to) && move.tokens === 2,
      ) ??
      read.moves.find(
        (move) => enemyTokens(move.from) > enemyTokens(move.to),
      ) ??
      null
    return { type: 'read-adjust', move }
  }
  if (view.phase === 'bid') {
    if (view.sealed[seat]) return null
    const accessible = SF_ACTIVITY_BOARD.filter(
      ({ id }) => !view.threats[id]?.destroyed || player.accessOverride,
    )
    const score = (id: (typeof accessible)[number]) => {
      const threat = view.threats[id.id]?.count ?? 0
      const urgency = id.id === 'villain' ? 3 + view.villain.pressure : 0
      const recovery = id.id === 'last-call' && player.armor < 2 ? 5 : 0
      const training =
        id.id === 'training' &&
        Object.values(player.stats).some((stat) => stat < 3)
          ? 3
          : 0
      const variety =
        (SF_ACTIVITY_BOARD.indexOf(id) + view.round + seat * 2) % 7
      return (
        player.stats[id.stat] +
        threat +
        urgency +
        recovery +
        view.relationships.challenges
          .filter((challenge) => challenge.lane === id.id)
          .reduce((sum, challenge) => sum + challenge.level, 0) +
        training +
        variety / 7
      )
    }
    const ranked = [...accessible].sort((a, b) => score(b) - score(a))
    const selected = ranked.slice(
      0,
      Math.min(view.rules.maxLocations, view.tokens, ranked.length),
    )
    const allocations = selected.map((activity, index) => ({
      id: activity.id,
      tokens: index === 0 ? view.tokens - selected.length + 1 : 1,
      armor: index === 0 && player.armor > 2 ? 1 : 0,
    }))
    const preferredPower = view.bidPowers.find((power) => {
      const allocation = allocations.find((bid) => bid.id === power.lane)
      if (!allocation) return false
      if (power.kind === 'stat')
        return (
          player.stats[power.value] >
          player.stats[
            SF_ACTIVITY_BOARD.find((lane) => lane.id === power.lane)!.stat
          ]
        )
      if (power.cost > 0 && player.credits < 3) return false
      if (power.kind === 'lean') return allocation.tokens === 1
      if (power.kind === 'high-stakes') return allocation.tokens >= 2
      if (power.kind === 'armor-boost') return allocation.armor > 0
      if (power.kind === 'unarmored') return allocation.armor === 0
      if (power.kind === 'split') return allocations.length >= 2
      if (power.kind === 'sidekick' || power.kind === 'nemesis')
        return Boolean(
          view.cast[seat]?.roles.some((role) => role.role === power.kind),
        )
      if (power.kind === 'threat')
        return (view.threats[power.lane]?.count ?? 0) > 0
      if (power.kind === 'best')
        return (
          Math.max(...Object.values(player.stats)) - power.value >
          player.stats[
            SF_ACTIVITY_BOARD.find((lane) => lane.id === power.lane)!.stat
          ]
        )
      return true
    })
    const powered = allocations.map((bid) =>
      preferredPower?.lane === bid.id
        ? { ...bid, signature: preferredPower.id }
        : bid,
    )
    const investment: SfRoleInvestment = {}
    const roles = view.cast[seat]?.roles ?? []
    const available = Math.max(
      0,
      player.stats.rizz - roles.reduce((sum, role) => sum + role.points, 0),
    )
    const role = roles.find((entry) => entry.points < 6)
    if (role && available)
      investment[role.role] = Math.min(available, 6 - role.points)
    const capstone = view.psychic.capstone
    if (capstone && !preferredPower && player.credits >= capstone.cost + 1) {
      return {
        type: 'seal',
        allocations: powered,
        investment,
        readPower: capstone.id,
        ...(capstone.id === 'checkmate'
          ? { readTarget: (seat + 1) % view.seats.length }
          : { readLane: capstone.lanes[0]! }),
      }
    }
    return { type: 'seal', allocations: powered, investment }
  }
  const visit = view.lastCall[0]
  if (visit) {
    const card = sfLastCallCard(visit.card)
    const affordable =
      !['buyArmor', 'donate'].includes(card.effect) || player.credits > 0
    return { type: 'last-call', card: visit.card, accepted: affordable }
  }
  if (view.training) {
    const stat = [...SF_DRAFT_STATS]
      .filter(
        (id) => player.stats[id] + (view.upgrades[id] ?? 0) < SF_DRAFT_STAT_CAP,
      )
      .sort((a, b) => player.stats[b] - player.stats[a])[0]
    if (stat) return { type: 'training', stat }
  }
  const reward = view.rewards[0]
  if (!reward)
    return (
      view.powerOptions[0]?.command ??
      view.relationships.options[0]?.command ??
      view.gadgetOptions[0]?.command ??
      null
    )
  if (reward.kind === 'gear') return { type: 'gear', rewardId: reward.id }
  if (reward.kind === 'villain')
    return {
      type: 'villain',
      rewardId: reward.id,
      choice: player.morality < 0 ? 'hijack' : 'foil',
    }
  if (reward.kind === 'signature') {
    const choice = view.discoveries.find(
      (entry) => entry.rewardId === reward.id,
    )?.choices[0]
    return choice
      ? {
          type: 'signature-borrow',
          rewardId: reward.id,
          identity: choice.identity,
          tier: choice.tier,
        }
      : { type: 'signature-fallback', rewardId: reward.id }
  }
  if (reward.kind === 'npc' || reward.kind === 'recruit') {
    const offer = view.recruitment.find((item) => item.rewardId === reward.id)
    const card = offer?.cards.find((item) => item.roles.length)
    return {
      type: 'recruit',
      rewardId: reward.id,
      npc: card?.npc ?? null,
      role: card?.roles[0] ?? null,
    }
  }
  const offer = view.offers.find((item) => item.rewardId === reward.id)
  if (offer && offer.family !== 'gear') {
    const card = sfEncounterCard(offer.family, offer.card, view.edition)
    if (!card) return null
    const preferred = player.morality < 0 ? 1 : 0
    const effect = card.choices[preferred].effect
    return {
      type: 'encounter',
      rewardId: reward.id,
      option:
        player.credits + (effect.credits ?? 0) >= 0
          ? preferred
          : ((1 - preferred) as 0 | 1),
    }
  }
  return null
}
