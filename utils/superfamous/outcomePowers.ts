import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfCityGame } from './cityGame'
import type { SfActivityId } from './locations'
import type { SfPowerLevel } from './powers'
import { sfDraftTokens } from './draftMatch'

export type SfOutcomePowerId = 'pilot-light' | 'bedrock' | 'overclock' | 'rekindle' | 'seismic' | 'depth-charge' | 'pressure-suit' | 'jetstream' | 'iron-palm' | 'hivelink' | 'stormsong' | 'solar-core' | 'reckless-leap' | 'blade-oath' | 'many-hands' | 'call-response' | 'flashover' | 'abyssal-form' | 'supernova' | 'continental-drift'
type Trigger = 'armor-loss' | 'loss' | 'cleared' | 'contest-win' | 'ordinary' | 'villain-choice' | 'uncontested' | 'armor-win' | 'two-wins' | 'unused' | 'two-ordinary' | 'mixed-wins' | 'shared-villain'
type Resource = 'armor' | 'credits' | 'renown' | 'contribution'
interface Face {
  trigger: Trigger
  target: SfActivityId | 'any' | 'foil' | 'hijack'
  gain: Resource
  amount: number
  cost?: 'armor' | 'credits'
  price?: number
}
interface OutcomeDefinition {
  id: SfOutcomePowerId
  identity: SignaturePowerId
  level: SfPowerLevel
  phase: 'reward'
  limit: 'round' | 'game'
  hero: Face
  villain: Face
}

export const SF_OUTCOME_POWERS: readonly OutcomeDefinition[] = [
  {
    "id": "pilot-light",
    "identity": "accident-fire",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "armor-loss",
      "target": "patrol",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "loss",
      "target": "patrol",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "bedrock",
    "identity": "accident-earth",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "cleared",
      "target": "villain",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "contest-win",
      "target": "villain",
      "gain": "armor",
      "amount": 1
    }
  },
  {
    "id": "overclock",
    "identity": "accident-genius",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "ordinary",
      "target": "training",
      "gain": "credits",
      "amount": 1
    },
    "villain": {
      "trigger": "ordinary",
      "target": "research",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "rekindle",
    "identity": "mutant-fire",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "armor-loss",
      "target": "any",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "loss",
      "target": "any",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "seismic",
    "identity": "mutant-earth",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "armor-loss",
      "target": "villain",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "contest-win",
      "target": "villain",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "depth-charge",
    "identity": "mutant-water",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "villain-choice",
      "target": "foil",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "villain-choice",
      "target": "hijack",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "pressure-suit",
    "identity": "tech-water",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "armor-loss",
      "target": "patrol",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "armor-loss",
      "target": "unknown",
      "gain": "armor",
      "amount": 1
    }
  },
  {
    "id": "jetstream",
    "identity": "tech-air",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "uncontested",
      "target": "patrol",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "uncontested",
      "target": "research",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "iron-palm",
    "identity": "magic-discipline",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "armor-loss",
      "target": "patrol",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "armor-win",
      "target": "patrol",
      "gain": "armor",
      "amount": 1
    }
  },
  {
    "id": "hivelink",
    "identity": "alien-social",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "two-wins",
      "target": "any",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "two-wins",
      "target": "any",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "stormsong",
    "identity": "magic-air",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "ordinary",
      "target": "villain",
      "gain": "credits",
      "amount": 1
    },
    "villain": {
      "trigger": "loss",
      "target": "villain",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "solar-core",
    "identity": "alien-fire",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "unused",
      "target": "any",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "unused",
      "target": "any",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "reckless-leap",
    "identity": "magic-earth",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "armor-loss",
      "target": "any",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "contest-win",
      "target": "any",
      "gain": "renown",
      "amount": 1,
      "cost": "credits",
      "price": 1
    }
  },
  {
    "id": "blade-oath",
    "identity": "alien-discipline",
    "level": 1,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "armor-loss",
      "target": "patrol",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "contest-win",
      "target": "networking",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "many-hands",
    "identity": "mutant-discipline",
    "level": 2,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "two-ordinary",
      "target": "any",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "mixed-wins",
      "target": "any",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "call-response",
    "identity": "accident-social",
    "level": 2,
    "phase": "reward",
    "limit": "round",
    "hero": {
      "trigger": "shared-villain",
      "target": "any",
      "gain": "armor",
      "amount": 1
    },
    "villain": {
      "trigger": "contest-win",
      "target": "any",
      "gain": "credits",
      "amount": 1
    }
  },
  {
    "id": "flashover",
    "identity": "accident-fire",
    "level": 3,
    "phase": "reward",
    "limit": "game",
    "hero": {
      "trigger": "ordinary",
      "target": "villain",
      "gain": "contribution",
      "amount": 2,
      "cost": "armor",
      "price": 1
    },
    "villain": {
      "trigger": "contest-win",
      "target": "patrol",
      "gain": "renown",
      "amount": 3,
      "cost": "credits",
      "price": 2
    }
  },
  {
    "id": "abyssal-form",
    "identity": "mutant-water",
    "level": 3,
    "phase": "reward",
    "limit": "game",
    "hero": {
      "trigger": "ordinary",
      "target": "villain",
      "gain": "contribution",
      "amount": 3,
      "cost": "armor",
      "price": 2
    },
    "villain": {
      "trigger": "armor-win",
      "target": "any",
      "gain": "renown",
      "amount": 2,
      "cost": "credits",
      "price": 1
    }
  },
  {
    "id": "supernova",
    "identity": "alien-fire",
    "level": 3,
    "phase": "reward",
    "limit": "game",
    "hero": {
      "trigger": "ordinary",
      "target": "villain",
      "gain": "contribution",
      "amount": 3,
      "cost": "credits",
      "price": 2
    },
    "villain": {
      "trigger": "armor-win",
      "target": "any",
      "gain": "renown",
      "amount": 3,
      "cost": "armor",
      "price": 2
    }
  },
  {
    "id": "continental-drift",
    "identity": "mutant-earth",
    "level": 3,
    "phase": "reward",
    "limit": "game",
    "hero": {
      "trigger": "cleared",
      "target": "villain",
      "gain": "contribution",
      "amount": 2
    },
    "villain": {
      "trigger": "contest-win",
      "target": "villain",
      "gain": "renown",
      "amount": 2,
      "cost": "credits",
      "price": 1
    }
  }
]

export function sfOutcomePower(id: string) {
  return SF_OUTCOME_POWERS.find((power) => power.id === id)
}

export function sfOutcomeFace(game: SfCityGame, seat: number, id: string) {
  const def = sfOutcomePower(id)
  return def && game.powers[seat] ? def[game.powers[seat]!.face] : undefined
}

export function sfOutcomeEligible(game: SfCityGame, seat: number, face: Face): boolean {
  const { match, villain } = game
  const player = match.seats[seat]
  if (!player || (face.cost && player[face.cost] < (face.price ?? 0))) return false
  const outcomes = match.outcomes
  const bids = match.bids[seat] ?? []
  const won = outcomes.filter((lane) => lane.winners.includes(seat))
  const hasOrdinary = (lane: typeof outcomes[number]) =>
    lane.grants.some((grant) => grant.seat === seat && grant.ordinary)
  const targeted = outcomes.filter((lane) => face.target === 'any' || lane.id === face.target)
  const participated = (lane: typeof outcomes[number]) => bids.some((bid) => bid.id === lane.id)
  const spent = (lane: typeof outcomes[number]) =>
    lane.contested && bids.some((bid) => bid.id === lane.id && bid.armor > 0)
  switch (face.trigger) {
    case 'armor-loss': return targeted.some((lane) => spent(lane) && !lane.winners.includes(seat))
    case 'loss': return targeted.some((lane) => lane.contested && participated(lane) && !lane.winners.includes(seat))
    case 'cleared': return targeted.some((lane) => lane.grants.some((grant) => grant.seat === seat && grant.cleared > 0))
    case 'contest-win': return targeted.some((lane) => lane.contested && lane.winners.includes(seat))
    case 'ordinary': return targeted.some(hasOrdinary)
    case 'villain-choice': return villain.offers.some((offer) => offer.seat === seat && offer.choice === face.target)
    case 'uncontested': return targeted.some((lane) => !lane.contested && lane.winners.includes(seat))
    case 'armor-win': return targeted.some((lane) => spent(lane) && lane.winners.includes(seat))
    case 'two-wins': return won.length >= 2
    case 'unused': return match.bids[seat] !== null && bids.reduce((sum, bid) => sum + bid.tokens, 0) < sfDraftTokens(match)
    case 'two-ordinary': return outcomes.filter(hasOrdinary).length >= 2
    case 'mixed-wins': return won.length >= 2 && won.some((lane) => lane.id === 'patrol')
    case 'shared-villain': {
      const lane = outcomes.find((entry) => entry.id === 'villain')
      return Boolean(lane && hasOrdinary(lane) && lane.grants.filter((grant) => grant.ordinary || grant.cleared > 0).length >= 2)
    }
  }
}

export function sfApplyOutcomePower(game: SfCityGame, seat: number, face: Face): boolean {
  if (!sfOutcomeEligible(game, seat, face)) return false
  const player = game.match.seats[seat]!
  if (face.cost) player[face.cost] -= face.price ?? 0
  if (face.gain === 'contribution') game.villain.contribution[seat]! += face.amount
  else player[face.gain] += face.amount
  return true
}
