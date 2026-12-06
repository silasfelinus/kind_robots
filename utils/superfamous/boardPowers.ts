import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfCityGame } from './cityGame'
import { SF_DRAFT_STAT_CAP } from './draftMatch'
import {
  SF_ACTIVITY_BOARD,
  SF_COLLAPSE_AT,
  sfActivity,
  type SfActivityId,
} from './locations'
import type { SfPowerLevel } from './powers'

export type SfBoardPowerId =
  | 'jet-wash'
  | 'foundation'
  | 'time-out'
  | 'science-fair'
  | 'second-life'
  | 'thousand-wings'
  | 'air-traffic'
  | 'urban-renewal'
  | 'pressure-lock'
  | 'mad-science'
  | 'corporate-takeover'
  | 'wildfire-covenant'
  | 'stormfront'
  | 'grandmothers-house'
  | 'weather-body'
  | 'crystal-city'
  | 'zero-gravity'
  | 'undertow-feeling'
  | 'oathbreaker'
  | 'impossible-machine'
  | 'royal-decree'
  | 'city-remembers'
type Kind =
  | 'extra-token'
  | 'pressure-down'
  | 'pressure-up'
  | 'clear'
  | 'clear-all'
  | 'raise'
  | 'restore'
  | 'armor-all'
  | 'recover'
  | 'training'
type Face = {
  kind: Kind
  amount: number
  cost: 'credits' | 'armor'
  price: number
  renown: number
}
type Definition = {
  id: SfBoardPowerId
  identity: SignaturePowerId
  level: SfPowerLevel
  phase: 'reward'
  limit: 'game'
  hero: Face
  villain: Face
}

export const SF_BOARD_POWERS: readonly Definition[] = [
  {
    id: 'jet-wash',
    identity: 'accident-air',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'extra-token',
      amount: 1,
      cost: 'credits',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'raise',
      amount: 2,
      cost: 'credits',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'foundation',
    identity: 'accident-earth',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'pressure-down',
      amount: 2,
      cost: 'armor',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'clear',
      amount: 3,
      cost: 'credits',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'time-out',
    identity: 'accident-discipline',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'clear-all',
      amount: 1,
      cost: 'credits',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'raise',
      amount: 2,
      cost: 'armor',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'science-fair',
    identity: 'accident-genius',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'training',
      amount: 1,
      cost: 'credits',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'training',
      amount: 1,
      cost: 'armor',
      price: 2,
      renown: 1,
    },
  },
  {
    id: 'second-life',
    identity: 'mutant-fire',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'recover',
      amount: 3,
      cost: 'credits',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'recover',
      amount: 2,
      cost: 'credits',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'thousand-wings',
    identity: 'mutant-air',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'clear',
      amount: 3,
      cost: 'credits',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'raise',
      amount: 2,
      cost: 'armor',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'air-traffic',
    identity: 'tech-air',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'restore',
      amount: 0,
      cost: 'credits',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'raise',
      amount: 2,
      cost: 'credits',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'urban-renewal',
    identity: 'tech-earth',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'restore',
      amount: 0,
      cost: 'armor',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'restore',
      amount: 2,
      cost: 'credits',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'pressure-lock',
    identity: 'tech-water',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'pressure-down',
      amount: 2,
      cost: 'credits',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'clear',
      amount: 2,
      cost: 'armor',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'mad-science',
    identity: 'tech-genius',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'training',
      amount: 1,
      cost: 'armor',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'training',
      amount: 1,
      cost: 'credits',
      price: 2,
      renown: 1,
    },
  },
  {
    id: 'corporate-takeover',
    identity: 'tech-birthright',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'armor-all',
      amount: 1,
      cost: 'credits',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'pressure-up',
      amount: 2,
      cost: 'credits',
      price: 2,
      renown: 3,
    },
  },
  {
    id: 'wildfire-covenant',
    identity: 'magic-fire',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'armor-all',
      amount: 1,
      cost: 'armor',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'raise',
      amount: 2,
      cost: 'credits',
      price: 1,
      renown: 2,
    },
  },
  {
    id: 'stormfront',
    identity: 'magic-air',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'clear-all',
      amount: 1,
      cost: 'armor',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'raise',
      amount: 3,
      cost: 'credits',
      price: 2,
      renown: 1,
    },
  },
  {
    id: 'grandmothers-house',
    identity: 'magic-earth',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'restore',
      amount: 0,
      cost: 'credits',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'restore',
      amount: 2,
      cost: 'armor',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'weather-body',
    identity: 'alien-air',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'armor-all',
      amount: 1,
      cost: 'credits',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'extra-token',
      amount: 1,
      cost: 'armor',
      price: 2,
      renown: 1,
    },
  },
  {
    id: 'crystal-city',
    identity: 'alien-earth',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'clear-all',
      amount: 1,
      cost: 'credits',
      price: 2,
      renown: 0,
    },
    villain: {
      kind: 'pressure-up',
      amount: 1,
      cost: 'armor',
      price: 1,
      renown: 2,
    },
  },
  {
    id: 'zero-gravity',
    identity: 'psychic-air',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'extra-token',
      amount: 1,
      cost: 'armor',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'raise',
      amount: 2,
      cost: 'credits',
      price: 1,
      renown: 1,
    },
  },
  {
    id: 'undertow-feeling',
    identity: 'psychic-water',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'armor-all',
      amount: 1,
      cost: 'credits',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'pressure-up',
      amount: 2,
      cost: 'armor',
      price: 1,
      renown: 2,
    },
  },
  {
    id: 'oathbreaker',
    identity: 'alien-discipline',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'recover',
      amount: 3,
      cost: 'credits',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'clear',
      amount: 2,
      cost: 'armor',
      price: 1,
      renown: 2,
    },
  },
  {
    id: 'impossible-machine',
    identity: 'alien-genius',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'training',
      amount: 1,
      cost: 'credits',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'extra-token',
      amount: 1,
      cost: 'credits',
      price: 2,
      renown: 2,
    },
  },
  {
    id: 'royal-decree',
    identity: 'alien-birthright',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'armor-all',
      amount: 1,
      cost: 'credits',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'pressure-up',
      amount: 2,
      cost: 'credits',
      price: 1,
      renown: 2,
    },
  },
  {
    id: 'city-remembers',
    identity: 'psychic-earth',
    level: 3,
    phase: 'reward',
    limit: 'game',
    hero: {
      kind: 'restore',
      amount: 0,
      cost: 'armor',
      price: 1,
      renown: 0,
    },
    villain: {
      kind: 'restore',
      amount: 2,
      cost: 'credits',
      price: 1,
      renown: 1,
    },
  },
]

export function sfBoardPower(id: string) {
  return SF_BOARD_POWERS.find((entry) => entry.id === id)
}
export function sfBoardTargets(
  game: SfCityGame,
  seat: number,
  effect: Face,
): (SfActivityId | undefined)[] {
  const { match, villain } = game
  const player = match.seats[seat]
  if (!player || player[effect.cost] < effect.price) return []
  const board = match.threats
  const later = match.round < 8
  switch (effect.kind) {
    case 'extra-token':
      return later && match.nextRoundBonus === 0 ? [undefined] : []
    case 'pressure-down':
      return villain.pressure > 0 ? [undefined] : []
    case 'pressure-up':
      return villain.pressure < 8 ? [undefined] : []
    case 'clear':
      return later
        ? SF_ACTIVITY_BOARD.filter(
            ({ id }) => !board[id].destroyed && board[id].count > 0,
          ).map(({ id }) => id)
        : []
    case 'clear-all':
      return later &&
        Object.values(board).some(
          (threat) => !threat.destroyed && threat.count > 0,
        )
        ? [undefined]
        : []
    case 'raise':
      return later
        ? SF_ACTIVITY_BOARD.filter(
            ({ id }) =>
              id !== 'villain' &&
              !board[id].destroyed &&
              board[id].count < SF_COLLAPSE_AT,
          ).map(({ id }) => id)
        : []
    case 'restore':
      return later
        ? SF_ACTIVITY_BOARD.filter(({ id }) => board[id].destroyed).map(
            ({ id }) => id,
          )
        : []
    case 'armor-all':
      return later ? [undefined] : []
    case 'recover':
      return match.outcomes.some(
        (outcome) =>
          outcome.contested &&
          !outcome.winners.includes(seat) &&
          match.bids[seat]?.some(
            (bid) => bid.id === outcome.id && bid.armor > 0,
          ),
      )
        ? [undefined]
        : []
    case 'training':
      return later
        ? SF_ACTIVITY_BOARD.filter(
            ({ stat }, index) =>
              SF_ACTIVITY_BOARD.findIndex((lane) => lane.stat === stat) ===
                index &&
              player.stats[stat] + (match.upgrades[seat]![stat] ?? 0) <
                SF_DRAFT_STAT_CAP,
          ).map(({ id }) => id)
        : []
  }
}
export function sfApplyBoardPower(
  game: SfCityGame,
  seat: number,
  effect: Face,
  target?: SfActivityId,
) {
  if (!sfBoardTargets(game, seat, effect).includes(target)) return false
  const { match, villain } = game
  const player = match.seats[seat]!
  const board = match.threats
  player[effect.cost] -= effect.price
  player.renown += effect.renown
  // Replace lane objects, never mutate the historical outcome's threat object.
  const clear = (id: SfActivityId) => {
    const count = Math.max(0, board[id].count - effect.amount)
    board[id] = { count, warned: count >= SF_COLLAPSE_AT, destroyed: false }
  }
  switch (effect.kind) {
    case 'extra-token':
      match.nextRoundBonus = 1
      break
    case 'pressure-down':
      villain.pressure = Math.max(0, villain.pressure - effect.amount)
      break
    case 'pressure-up':
      villain.pressure = Math.min(8, villain.pressure + effect.amount)
      break
    case 'clear':
      clear(target!)
      break
    case 'clear-all':
      for (const { id } of SF_ACTIVITY_BOARD)
        if (!board[id].destroyed && board[id].count > 0) clear(id)
      break
    case 'raise': {
      const id = target!
      const count = Math.min(SF_COLLAPSE_AT, board[id].count + effect.amount)
      board[id] = { count, warned: count >= SF_COLLAPSE_AT, destroyed: false }
      break
    }
    case 'restore':
      board[target!] = { count: effect.amount, warned: false, destroyed: false }
      break
    case 'armor-all':
      for (const seat of match.seats) seat.armor += effect.amount
      break
    case 'recover':
      player.armor += effect.amount
      break
    case 'training': {
      const stat = sfActivity(target!).stat
      const upgrades = match.upgrades[seat]!
      upgrades[stat] = (upgrades[stat] ?? 0) + 1
      break
    }
  }
  return true
}
