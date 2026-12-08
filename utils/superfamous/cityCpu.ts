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
import { SF_GADGET_DECK, sfEncounterCard } from './draftContent'
import { SF_ACTIVITY_BOARD, type SfActivity } from './locations'
import { sfLastCallCard } from './lastCall'
import { SF_RELATIONSHIPS } from './cityRelationships'

export const SF_CPU_DIFFICULTIES = ['easy', 'normal', 'hard'] as const
export type SfCpuDifficulty = (typeof SF_CPU_DIFFICULTIES)[number]
export type SfCpuRevision = 'original' | 'tuned' | 'competitive' | 'balanced'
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
  revision: SfCpuRevision = 'balanced',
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
      if (revision !== 'original' && difficulty !== 'easy') {
        // Investment is only useful if it can unlock a power or earn fame.
        if (lane.id === 'training' && player.form < 2) score += 2
        if (
          personality === 'engine-builder' &&
          player.form === 3 &&
          (lane.id === 'patrol' || lane.id === 'unknown')
        )
          score += 4
        if (
          personality === 'specialist' &&
          (lane.id === 'patrol' || lane.id === 'villain')
        )
          score += 2
        if (lane.id === 'research' && view.gear.length >= 2) score -= 3
      }
      if (
        revision !== 'original' &&
        lane.id === 'patrol' &&
        view.previews.patrol
      ) {
        const preview = sfEncounterCard(
          'patrol',
          view.previews.patrol,
          view.edition,
        )
        if (preview)
          score += Math.max(
            ...preview.choices.map(
              (choice) =>
                (choice.effect.renown ?? 0) + (choice.effect.stat ? 2 : 0),
            ),
          )
      }
      if (lane.id === 'last-call' && player.armor < 2) score += 4
      if (
        (revision === 'competitive' || revision === 'balanced') &&
        difficulty !== 'easy' &&
        personality === 'engine-builder'
      ) {
        const roles = view.cast[seat]?.roles ?? []
        // Convert the engine into ordinary rewards and headlines instead of
        // hoarding more gear or training beyond a usable power.
        if (revision === 'balanced') {
          // Develop a real engine before cashing in. Keep the path to form
          // three open, but make late training compete with earning fame.
          if (lane.id === 'training' && player.form === 2 && view.round >= 5)
            score -= 3
        } else if (
          lane.id === 'training' &&
          (player.form >= 2 || view.round >= 5)
        )
          score -= 5
        if (
          lane.id === 'research' &&
          (view.round >= 5 || view.gear.length >= 2)
        )
          score -= 4
        if (lane.id === 'networking' && roles.length >= 3) score -= 5
        if (
          lane.id === 'villain' ||
          lane.id === 'patrol' ||
          lane.id === 'unknown'
        )
          score +=
            revision === 'balanced'
              ? player.form >= 2 && view.round >= 5
                ? 4
                : 1
              : view.round >= 4
                ? 5
                : 2
        if (lane.id === 'last-call' && player.armor < 3) score += 4
        if (lane.id === 'networking' && roles.length < 2 && view.round <= 4)
          score += 2
        score += view.bidPowers.some((power) => power.lane === lane.id) ? 1 : 0
      }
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
          ? revision === 'original'
            ? 2
            : view.rules.maxLocations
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
          ? revision !== 'original' && player.armor >= 5
            ? 2
            : 1
          : 0
    const engine =
      (revision === 'competitive' || revision === 'balanced') &&
      difficulty !== 'easy' &&
      personality === 'engine-builder'
    const spendArmor = engine
      ? Math.min(player.armor, revision === 'balanced' ? 3 : 4)
      : armor
    const allocations: SfDraftAllocation[] = selected.map((lane, index) => ({
      id: lane.id,
      tokens:
        personality === 'generalist' || engine
          ? Math.floor(spend / selected.length) +
            (index < spend % selected.length ? 1 : 0)
          : index === 0
            ? spend - selected.length + 1
            : 1,
      armor: engine
        ? Math.floor(spendArmor / selected.length) +
          (index < spendArmor % selected.length ? 1 : 0)
        : index === 0
          ? armor
          : 0,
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
    if (engine) {
      // Evaluate the actual allocations, not the classic policy's different bid.
      // All power options are already authorized by the seat-scoped view.
      const value = (power: SfCityView['bidPowers'][number]) => {
        const bid = allocations.find((item) => item.id === power.lane)
        if (!bid) return -Infinity
        const stat =
          player.stats[
            SF_ACTIVITY_BOARD.find((lane) => lane.id === bid.id)!.stat
          ]
        let gain: number
        switch (power.kind) {
          case 'stat':
            gain = player.stats[power.value] - stat
            break
          case 'best':
            gain = best - power.value - stat
            break
          case 'rival': {
            const penalty = power.value
            gain =
              Math.max(
                0,
                ...view.seats
                  .filter((_, index) => index !== seat)
                  .flatMap((rival) =>
                    Object.values(rival.stats).map((value) => value - penalty),
                  ),
              ) - stat
            break
          }
          case 'lean':
            gain = bid.tokens === 1 ? power.value : 0
            break
          case 'high-stakes':
            gain = bid.tokens >= 2 ? power.value : 0
            break
          case 'armor-boost':
            gain = Math.min(bid.armor, power.value)
            break
          case 'unarmored':
            gain = bid.armor === 0 ? power.value : 0
            break
          case 'split':
            gain = allocations.length >= 2 ? power.value : 0
            break
          case 'sidekick':
          case 'nemesis':
            gain = view.cast[seat]?.roles.some(
              (role) => role.role === power.kind,
            )
              ? power.value
              : 0
            break
          case 'threat':
            gain = Math.min(power.value, view.threats[power.lane]?.count ?? 0)
            break
          case 'floor':
            gain = power.value / 2
            break
          case 'reroll':
          case 'double-roll':
            gain = 0.75
            break
          case 'crowd':
            gain = Math.min(1, power.value)
            break
          default:
            gain = power.value
        }
        return gain - (player.credits < 3 ? power.cost * 0.5 : 0)
      }
      const power = [...view.bidPowers].sort((a, b) => value(b) - value(a))[0]
      if (power && value(power) > 0) {
        for (const bid of allocations) delete bid.signature
        allocations.find((bid) => bid.id === power.lane)!.signature = power.id
      }
    }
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
  if (
    (revision === 'competitive' || revision === 'balanced') &&
    difficulty !== 'easy' &&
    personality === 'engine-builder'
  ) {
    if (base.type === 'training' && player.form >= 2) {
      const rizz = player.stats.rizz + (view.upgrades.rizz ?? 0)
      if (
        rizz < 3 &&
        (view.cast[seat]?.roles.length ?? 0) > 0 &&
        (revision !== 'balanced' || player.form === 3)
      )
        return { type: 'training', stat: 'rizz' }
      const stat = [...SF_DRAFT_STATS]
        .filter(
          (id) =>
            player.stats[id] + (view.upgrades[id] ?? 0) < SF_DRAFT_STAT_CAP,
        )
        .sort((a, b) => {
          const value = (id: (typeof SF_DRAFT_STATS)[number]) =>
            player.stats[id] +
            (view.upgrades[id] ?? 0) +
            (id === 'strength' || id === 'agility' || id === 'occult'
              ? revision === 'balanced' && player.form < 3
                ? 0
                : 2
              : 0)
          return value(b) - value(a)
        })[0]
      if (stat) return { type: 'training', stat }
    }
    if (base.type === 'recruit') {
      const offer = view.recruitment.find(
        (item) => item.rewardId === base.rewardId,
      )
      const options =
        offer?.cards.flatMap((card) =>
          card.roles.map((role) => {
            const profile = SF_RELATIONSHIPS.find(
              (item) => item.npc === card.npc,
            )
            const support =
              role === 'sidekick' || role === 'love'
                ? profile?.[role]
                : undefined
            const value = support
              ? (support.gain === 'renown'
                  ? 5
                  : support.gain === 'armor'
                    ? 2
                    : 1) + (support.lane === 'any' ? 2 : 0)
              : 1
            return { npc: card.npc, role, value }
          }),
        ) ?? []
      const pick = options.sort((a, b) => b.value - a.value)[0]
      if (pick) return { ...base, npc: pick.npc, role: pick.role }
    }
  }
  if (
    (revision === 'competitive' || revision === 'balanced') &&
    difficulty !== 'easy' &&
    base.type === 'last-call' &&
    (personality === 'generalist' || personality === 'engine-builder')
  ) {
    const card = sfLastCallCard(base.card)
    if (card.effect === 'morality' || card.effect === 'donate')
      return { ...base, accepted: base.accepted && player.morality < 0 }
  }
  if (base.type === 'training' && personality === 'generalist') {
    const effective = (id: (typeof SF_DRAFT_STATS)[number]) =>
      player.stats[id] + (view.upgrades[id] ?? 0)
    // Generalists diversify only after building a viable signature engine.
    // Pending upgrades count so multiple choices in one round aren't wasted.
    const evolving =
      revision !== 'original' &&
      difficulty !== 'easy' &&
      player.form < 3 &&
      !SF_DRAFT_STATS.some((id) => effective(id) >= 5) &&
      SF_DRAFT_STATS.filter((id) => effective(id) >= 4).length < 2
    const stat = [...SF_DRAFT_STATS]
      .filter((id) => effective(id) < SF_DRAFT_STAT_CAP)
      .sort((a, b) =>
        revision === 'original'
          ? player.stats[a] - player.stats[b]
          : evolving
            ? effective(b) - effective(a)
            : effective(a) - effective(b),
      )[0]
    if (stat) return { type: 'training', stat }
  }
  if (base.type === 'villain')
    return {
      ...base,
      choice:
        personality === 'fame-rusher'
          ? 'hijack'
          : revision !== 'original' &&
              (personality === 'generalist' || personality === 'engine-builder')
            ? player.morality > 0
              ? 'hijack'
              : 'foil'
            : personality === 'villain-hunter'
              ? 'foil'
              : base.choice,
    }
  if (
    revision !== 'original' &&
    base.type === 'encounter' &&
    (personality === 'generalist' || personality === 'engine-builder')
  ) {
    const offer = view.offers.find((item) => item.rewardId === base.rewardId)
    if (offer && offer.family !== 'gear') {
      const card = sfEncounterCard(offer.family, offer.card, view.edition)
      if (card) {
        const value = (option: 0 | 1) => {
          const effect = card.choices[option].effect
          if (player.credits + (effect.credits ?? 0) < 0) return -Infinity
          const morality = Math.max(
            -5,
            Math.min(5, player.morality + (effect.morality ?? 0)),
          )
          return (
            (effect.renown ?? 0) * 2 +
            (effect.armor ?? 0) * (player.armor < 3 ? 1.5 : 0.5) +
            (effect.credits ?? 0) * 0.5 +
            (effect.stat ? 2 : 0) +
            (effect.followup ? 1 : 0) -
            Math.abs(morality) * (view.round >= 7 ? 4 : 1.5)
          )
        }
        return { ...base, option: value(1) > value(0) ? 1 : 0 }
      }
    }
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
  revision: SfCpuRevision = 'balanced',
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
  if (
    revision !== 'original' &&
    player &&
    view.phase === 'bid' &&
    !view.sealed[seat] &&
    !view.psychic.reading &&
    difficulty !== 'easy'
  ) {
    // A visor is useful only to a bot actually interested in Night Patrol.
    // Otherwise liquidate it, or another low-utility held gadget, for armor.
    const visor = view.gadgetOptions.find(
      (option) => option.id === 'gadget-telemetry-visor',
    )
    if (
      visor &&
      player.armor >= 3 &&
      (personality === 'fame-rusher' || personality === 'specialist')
    )
      return visor.command
    const gear = view.gear
      .map((id) => SF_GADGET_DECK.find((card) => card.id === id))
      .filter((card) => card !== undefined)
    const redeem = gear.find(
      (card) =>
        (player.armor < 3 || (view.round >= 7 && player.armor < 6)) &&
        (card.effect.trigger === 'patrol-preview' ||
          card.effect.trigger === 'signature-win' ||
          card.effect.trigger === 'armor-spent' ||
          card.effect.trigger === 'armor-loss' ||
          card.effect.trigger === 'patrol-loss'),
    )
    if (redeem) return { type: 'redeem', card: redeem.id }
  }
  return sfOpponentCommand(view, seat, personality, difficulty, revision)
}
