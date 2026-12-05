import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfDraftMatch, SfDraftAllocation } from './draftMatch'
import type { SfActivityId, SfDraftStat } from './locations'

export type SfBidPowerId = 'modular-suit' | 'rewrite-equation' | 'sigilcraft' | 'mindful-strike' | 'probability-model' | 'gravity-clamp' | 'groundbreaker' | 'total-recall' | 'portal-cut' | 'fault-line' | 'still-point' | 'crystal-lattice'
export type SfBidFace = 'hero' | 'villain'
type SfBidEffect = { lane: SfActivityId; cost: number; text: string } & (
  | { kind: 'stat'; value: SfDraftStat }
  | { kind: 'bonus' | 'floor' | 'rival' | 'reroll'; value: number }
)
interface SfBidPower {
  id: SfBidPowerId
  identity: SignaturePowerId
  tier: 1 | 2 | 3
  title: string
  hero: SfBidEffect
  villain: SfBidEffect
}
export const SF_BID_POWERS: readonly SfBidPower[] = [
  {
    "id": "modular-suit",
    "identity": "tech-birthright",
    "tier": 2,
    "title": "Modular Suit",
    "hero": {
      "lane": "patrol",
      "kind": "stat",
      "value": "mind",
      "cost": 0,
      "text": "Once per round, mark your Night Patrol bid. If contested, use mind instead of its printed attribute. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "last-call",
      "kind": "stat",
      "value": "mind",
      "cost": 0,
      "text": "Once per round, mark your The Last Call bid. If contested, use mind instead of its printed attribute. Uncontested bids cost nothing."
    }
  },
  {
    "id": "rewrite-equation",
    "identity": "magic-genius",
    "tier": 2,
    "title": "Rewrite Equation",
    "hero": {
      "lane": "villain",
      "kind": "stat",
      "value": "occult",
      "cost": 0,
      "text": "Once per round, mark your Fight the Villain bid. If contested, use occult instead of its printed attribute. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "research",
      "kind": "stat",
      "value": "occult",
      "cost": 0,
      "text": "Once per round, mark your Research & Development bid. If contested, use occult instead of its printed attribute. Uncontested bids cost nothing."
    }
  },
  {
    "id": "sigilcraft",
    "identity": "magic-genius",
    "tier": 1,
    "title": "Sigilcraft",
    "hero": {
      "lane": "unknown",
      "kind": "bonus",
      "value": 1,
      "cost": 1,
      "text": "Once per round, mark your Explore the Unknown bid. If contested, spend 1 Credit to add 1 to your total. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "research",
      "kind": "bonus",
      "value": 1,
      "cost": 1,
      "text": "Once per round, mark your Research & Development bid. If contested, spend 1 Credit to add 1 to your total. Uncontested bids cost nothing."
    }
  },
  {
    "id": "mindful-strike",
    "identity": "psychic-discipline",
    "tier": 1,
    "title": "Mindful Strike",
    "hero": {
      "lane": "patrol",
      "kind": "floor",
      "value": 1,
      "cost": 0,
      "text": "Once per round, mark your Night Patrol bid. If contested, raise your Clash die to 1 if lower. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "last-call",
      "kind": "floor",
      "value": 1,
      "cost": 0,
      "text": "Once per round, mark your The Last Call bid. If contested, raise your Clash die to 1 if lower. Uncontested bids cost nothing."
    }
  },
  {
    "id": "probability-model",
    "identity": "mutant-genius",
    "tier": 2,
    "title": "Probability Model",
    "hero": {
      "lane": "villain",
      "kind": "floor",
      "value": 1,
      "cost": 0,
      "text": "Once per round, mark your Fight the Villain bid. If contested, raise your Clash die to 1 if lower. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "training",
      "kind": "floor",
      "value": 1,
      "cost": 0,
      "text": "Once per round, mark your Training Montage bid. If contested, raise your Clash die to 1 if lower. Uncontested bids cost nothing."
    }
  },
  {
    "id": "gravity-clamp",
    "identity": "alien-genius",
    "tier": 2,
    "title": "Gravity Clamp",
    "hero": {
      "lane": "villain",
      "kind": "bonus",
      "value": 2,
      "cost": 1,
      "text": "Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to add 2 to your total. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "research",
      "kind": "bonus",
      "value": 2,
      "cost": 1,
      "text": "Once per round, mark your Research & Development bid. If contested, spend 1 Credit to add 2 to your total. Uncontested bids cost nothing."
    }
  },
  {
    "id": "groundbreaker",
    "identity": "tech-earth",
    "tier": 1,
    "title": "Groundbreaker Rig",
    "hero": {
      "lane": "training",
      "kind": "stat",
      "value": "strength",
      "cost": 0,
      "text": "Once per round, mark your Training Montage bid. If contested, use strength instead of its printed attribute. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "villain",
      "kind": "bonus",
      "value": 1,
      "cost": 1,
      "text": "Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to add 1 to your total. Uncontested bids cost nothing."
    }
  },
  {
    "id": "total-recall",
    "identity": "psychic-genius",
    "tier": 1,
    "title": "Total Recall",
    "hero": {
      "lane": "patrol",
      "kind": "rival",
      "value": 1,
      "cost": 0,
      "text": "Once per round, mark your Night Patrol bid. If contested, use the highest attribute of any rival, minus 1 (minimum 0). Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "unknown",
      "kind": "rival",
      "value": 1,
      "cost": 0,
      "text": "Once per round, mark your Explore the Unknown bid. If contested, use the highest attribute of any rival, minus 1 (minimum 0). Uncontested bids cost nothing."
    }
  },
  {
    "id": "portal-cut",
    "identity": "alien-discipline",
    "tier": 2,
    "title": "Portal Cut",
    "hero": {
      "lane": "villain",
      "kind": "stat",
      "value": "agility",
      "cost": 0,
      "text": "Once per round, mark your Fight the Villain bid. If contested, use agility instead of its printed attribute. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "research",
      "kind": "stat",
      "value": "agility",
      "cost": 0,
      "text": "Once per round, mark your Research & Development bid. If contested, use agility instead of its printed attribute. Uncontested bids cost nothing."
    }
  },
  {
    "id": "fault-line",
    "identity": "mutant-earth",
    "tier": 2,
    "title": "Fault Line",
    "hero": {
      "lane": "patrol",
      "kind": "stat",
      "value": "strength",
      "cost": 0,
      "text": "Once per round, mark your Night Patrol bid. If contested, use strength instead of its printed attribute. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "training",
      "kind": "stat",
      "value": "strength",
      "cost": 0,
      "text": "Once per round, mark your Training Montage bid. If contested, use strength instead of its printed attribute. Uncontested bids cost nothing."
    }
  },
  {
    "id": "still-point",
    "identity": "accident-discipline",
    "tier": 1,
    "title": "Still Point",
    "hero": {
      "lane": "training",
      "kind": "floor",
      "value": 2,
      "cost": 1,
      "text": "Once per round, mark your Training Montage bid. If contested, spend 1 Credit to raise your Clash die to 2 if lower. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "patrol",
      "kind": "reroll",
      "value": 1,
      "cost": 0,
      "text": "Once per round, mark your Night Patrol bid. If contested, reroll a zero Clash die once. Uncontested bids cost nothing."
    }
  },
  {
    "id": "crystal-lattice",
    "identity": "alien-earth",
    "tier": 1,
    "title": "Crystal Lattice",
    "hero": {
      "lane": "villain",
      "kind": "floor",
      "value": 2,
      "cost": 1,
      "text": "Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to raise your Clash die to 2 if lower. Uncontested bids cost nothing."
    },
    "villain": {
      "lane": "villain",
      "kind": "bonus",
      "value": 2,
      "cost": 1,
      "text": "Once per round, mark your Fight the Villain bid. If contested, spend 1 Credit to add 2 to your total. Uncontested bids cost nothing."
    }
  }
]

export function sfBidPowerOptions(match: SfDraftMatch, seat: number) {
  const player = match.seats[seat]
  if (!player || match.phase !== 'bid' || match.bids[seat] !== null) return []
  const face = match.bidFaces[seat] ?? 'hero'
  return SF_BID_POWERS.filter((power) =>
    power.identity === match.cast.players[seat] &&
    power.tier <= player.form &&
    power[face].cost <= player.credits,
  ).map((power) => ({
    id: power.id,
    title: power.title,
    ...power[face],
  }))
}

// A sealed allocation carries only a stable identity, never client supplied
// stats, modifiers, prices or dice. At most one powered bid per seat/round.
export function sfBidPowerError(match: SfDraftMatch, seat: number, allocations: readonly SfDraftAllocation[]): string | null {
  const marked = allocations.filter((bid) => bid.signature !== undefined)
  if (marked.length > 1) return 'Mark at most one bid with a signature power.'
  const bid = marked[0]
  if (!bid) return null
  const option = sfBidPowerOptions(match, seat).find((power) => power.id === bid.signature && power.lane === bid.id)
  return option ? null : 'That signature power is unavailable for this bid.'
}

export function sfResolveBidPower(match: SfDraftMatch, seat: number, bid: SfDraftAllocation, stat: number, die: number, reroll: () => number) {
  const player = match.seats[seat]!
  const power = SF_BID_POWERS.find((entry) => entry.id === bid.signature && entry.identity === match.cast.players[seat])
  const effect = power?.[match.bidFaces[seat] ?? 'hero']
  if (!effect || !power || power.tier > player.form || effect.lane !== bid.id || player.credits < effect.cost)
    return { stat, die, bonus: 0 }
  player.credits -= effect.cost
  let bonus = 0
  switch (effect.kind) {
    case 'stat':
      stat = player.stats[effect.value]
      break
    case 'bonus':
      bonus = effect.value
      break
    case 'floor':
      die = Math.max(die, effect.value)
      break
    case 'rival':
      stat = Math.max(0, ...match.seats.flatMap((other, index) =>
        index === seat ? [] : Object.values(other.stats).map((value) => value - effect.value),
      ))
      break
    case 'reroll':
      if (die === 0) die = reroll()
      break
  }
  return { stat, die, bonus }
}
