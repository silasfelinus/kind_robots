import {
  sfCityCpuCommand,
  type SfCityCommand,
  type SfCityView,
} from './cityGame'
import {
  SF_DRAFT_STATS,
  SF_DRAFT_STAT_CAP,
  type SfDraftAllocation,
} from './draftMatch'
import { sfEncounterCard } from './draftContent'
import { SF_ACTIVITY_BOARD, type SfActivity } from './locations'

export const SF_CPU_DIFFICULTIES = ['easy', 'normal', 'hard'] as const
export type SfCpuDifficulty = (typeof SF_CPU_DIFFICULTIES)[number]
export const SF_CPU_PERSONALITIES = [
  {
    id: 'specialist',
    name: 'Specialist',
    description: 'Leans into their strongest attribute.',
  },
  {
    id: 'generalist',
    name: 'Generalist',
    description: 'Spreads bids and develops weak attributes.',
  },
  {
    id: 'engine-builder',
    name: 'Engine Builder',
    description: 'Prioritizes training, gadgets and connections.',
  },
  {
    id: 'fame-rusher',
    name: 'Fame Rusher',
    description: 'Chases immediate headlines and ruthless choices.',
  },
  {
    id: 'villain-hunter',
    name: 'Villain Hunter',
    description: 'Prioritizes threats and foils schemes.',
  },
] as const
export type SfCpuPersonality = (typeof SF_CPU_PERSONALITIES)[number]['id']

// Configuration uses the match's public setup only; no deck order or RNG.
export function sfCpuPersonality(seed: number, seat: number, humans: number) {
  const index =
    ((seed % SF_CPU_PERSONALITIES.length) +
      seat -
      humans +
      SF_CPU_PERSONALITIES.length) %
    SF_CPU_PERSONALITIES.length
  return SF_CPU_PERSONALITIES[index]!
}

// The policy receives only a seat-scoped view, not the game or journal.
// No hidden rival bids, unrevealed card order or RNG. A psychic adjustment
// can use only the snapshot the rules explicitly disclose to this seat.
export function sfOpponentCommand(
  view: SfCityView,
  seat: number,
  personality: SfCpuPersonality,
  difficulty: SfCpuDifficulty,
): SfCityCommand | null {
  const base = sfCityCpuCommand(view, seat)
  const player = view.seats[seat]
  if (!base || !player) return base
  if (view.psychic.reading)
    return difficulty === 'easy' && base.type === 'read-adjust'
      ? { type: 'read-adjust', move: null }
      : base
  if (base.type === 'seal') {
    const best = Math.max(...Object.values(player.stats))
    const value = (lane: SfActivity) => {
      const threat = view.threats[lane.id]?.count ?? 0
      let score = player.stats[lane.stat] + Math.min(3, threat)
      if (lane.id === 'training' && player.form < 3)
        score +=
          personality === 'engine-builder' ? 7 : difficulty === 'hard' ? 5 : 2
      if (lane.id === 'last-call' && player.armor < 2) score += 4
      if (personality === 'specialist' && player.stats[lane.stat] === best)
        score += 4
      if (personality === 'generalist')
        score += (best - player.stats[lane.stat]) / 2
      if (
        personality === 'engine-builder' &&
        (lane.id === 'research' || lane.id === 'networking')
      )
        score += 3
      if (
        personality === 'fame-rusher' &&
        (lane.id === 'patrol' || lane.id === 'unknown')
      )
        score += 5
      if (personality === 'villain-hunter')
        score +=
          threat + (lane.id === 'villain' ? 5 + view.villain.pressure : 0)
      if (difficulty === 'hard') {
        // Estimate relative competition from visible attributes, not sealed bids.
        const rivals = view.seats.filter((_, index) => index !== seat)
        const superior = rivals.filter(
          (rival) => rival.stats[lane.stat] > player.stats[lane.stat],
        ).length
        score -= superior * 1.25
        if (view.villain.incident?.lane === lane.id) score += 2
        if (view.villain.pressure >= 6 && lane.id === 'villain') score += 3
        score += view.relationships.challenges
          .filter((challenge) => challenge.lane === lane.id)
          .reduce((sum, challenge) => sum + challenge.level, 0)
      }
      return (
        score + ((SF_ACTIVITY_BOARD.indexOf(lane) + seat + view.round) % 7) / 10
      )
    }
    const ranked = SF_ACTIVITY_BOARD.filter(
      (lane) => !view.threats[lane.id]?.destroyed || player.accessOverride,
    ).sort((a, b) => value(b) - value(a))
    const width =
      difficulty === 'easy'
        ? 2
        : personality === 'specialist' && difficulty !== 'hard'
          ? 2
          : view.rules.maxLocations
    const selected = ranked.slice(
      0,
      Math.min(width, view.rules.maxLocations, view.tokens),
    )
    if (!selected.length) return base
    const spend =
      difficulty === 'easy'
        ? Math.max(selected.length, view.tokens - 1)
        : view.tokens
    const armor =
      difficulty === 'hard'
        ? Math.min(player.armor, 2)
        : difficulty === 'normal' && player.armor >= 3
          ? 1
          : 0
    const allocations: SfDraftAllocation[] = selected.map((lane, index) => ({
      id: lane.id,
      tokens:
        personality === 'generalist'
          ? Math.floor(spend / selected.length) +
            (index < spend % selected.length ? 1 : 0)
          : index === 0
            ? spend - selected.length + 1
            : 1,
      armor: index === 0 ? armor : 0,
    }))
    // Preserve a verified signature selection only when its allocation and
    // split context are unchanged. Other powers remain available on later rounds.
    const signature = base.allocations.find((bid) => bid.signature)
    const same =
      signature &&
      allocations.find(
        (bid) =>
          bid.id === signature.id &&
          bid.tokens === signature.tokens &&
          bid.armor === signature.armor,
      )
    if (
      difficulty !== 'easy' &&
      signature &&
      same &&
      allocations.length === base.allocations.length
    )
      same.signature = signature.signature
    const result: Extract<SfCityCommand, { type: 'seal' }> = {
      type: 'seal',
      allocations,
      investment: base.investment,
    }
    if (difficulty === 'hard' && !allocations.some((bid) => bid.signature)) {
      if (base.readPower) {
        return {
          ...result,
          readPower: base.readPower,
          ...(base.readTarget === undefined
            ? {}
            : { readTarget: base.readTarget }),
          ...(base.readLane === undefined ? {} : { readLane: base.readLane }),
        }
      }
      if (view.psychic.option && player.credits >= view.psychic.option.cost + 1)
        return { ...result, readTarget: (seat + 1) % view.seats.length }
    }
    return result
  }
  if (base.type === 'training' && personality === 'generalist') {
    const stat = [...SF_DRAFT_STATS]
      .filter(
        (id) => player.stats[id] + (view.upgrades[id] ?? 0) < SF_DRAFT_STAT_CAP,
      )
      .sort((a, b) => player.stats[a] - player.stats[b])[0]
    if (stat) return { type: 'training', stat }
  }
  if (base.type === 'villain')
    return {
      ...base,
      choice:
        personality === 'fame-rusher'
          ? 'hijack'
          : personality === 'villain-hunter'
            ? 'foil'
            : base.choice,
    }
  if (
    base.type === 'encounter' &&
    (personality === 'fame-rusher' || personality === 'villain-hunter')
  ) {
    const offer = view.offers.find((entry) => entry.rewardId === base.rewardId)
    const option = personality === 'fame-rusher' ? 1 : 0
    if (offer && offer.family !== 'gear') {
      const effect = sfEncounterCard(offer.family, offer.card, view.edition)
        ?.choices[option].effect
      if (effect && player.credits + (effect.credits ?? 0) >= 0)
        return { ...base, option }
    }
  }
  return base
}

// Shared entry point for the local table and full-content simulations.
// The optional pre-bid action is selected from the same private seat view.
export function sfLiveOpponentCommand(
  view: SfCityView,
  seat: number,
  personality: SfCpuPersonality,
  difficulty: SfCpuDifficulty,
): SfCityCommand | null {
  const player = view.seats[seat]
  if (
    player &&
    view.phase === 'bid' &&
    !view.sealed[seat] &&
    !view.psychic.reading &&
    difficulty !== 'easy' &&
    (player.armor < 3 || player.credits > 2)
  ) {
    const optional = view.powerOptions.find(
      (option) =>
        option.command.power === 'invisibility' ||
        (option.command.power === 'salamander' && view.powerFace === 'hero'),
    )?.command
    if (optional) return optional
  }
  return sfOpponentCommand(view, seat, personality, difficulty)
}
