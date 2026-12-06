import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfCityGame } from './cityGame'
import {
  SF_ACTIVITY_BOARD,
  SF_OCCUPIED_AT,
  sfActivity,
  type SfActivityId,
} from './locations'
import { sfPowerLine, type SfPowerLevel } from './powers'

import { sfSlotOwner } from './signatureSlots'
import {
  SF_OUTCOME_POWERS,
  sfOutcomeFace,
  sfOutcomeEligible,
  sfApplyOutcomePower,
  sfOutcomePower,
  type SfOutcomePowerId,
} from './outcomePowers'

import {
  SF_BOARD_POWERS,
  sfBoardPower,
  sfBoardTargets,
  sfApplyBoardPower,
  type SfBoardPowerId,
} from './boardPowers'

export type SfPowerId =
  | SfBoardPowerId
  | SfOutcomePowerId
  | 'invisibility'
  | 'reality'
  | 'mind-control'
  | 'salamander'
export type SfPowerFace = 'hero' | 'villain'
export interface SfPowerCommand {
  type: 'power'
  power: SfPowerId
  target?: SfActivityId
  source?: SfActivityId
}
export interface SfPowerPass {
  type: 'power-pass'
}
export interface SfPowerUsage {
  face: SfPowerFace
  used: Partial<Record<SfPowerId, number>>
  passedRound: number
}
export interface SfPowerOption {
  title: string
  label: string
  command: SfPowerCommand
}
interface Definition {
  id: SfPowerId
  identity: SignaturePowerId
  level: SfPowerLevel
  phase: 'bid' | 'reward'
  limit: 'round' | 'game'
}

// Stable native slots, not four new independent powers. Public effects
// operate only on the next board, never on already resolved commitments.
export const SF_LIVE_POWERS: readonly Definition[] = [
  {
    id: 'invisibility',
    identity: 'alien-air',
    level: 2,
    phase: 'bid',
    limit: 'round',
  },
  {
    id: 'reality',
    identity: 'magic-social',
    level: 3,
    phase: 'reward',
    limit: 'game',
  },
  {
    id: 'mind-control',
    identity: 'psychic-social',
    level: 3,
    phase: 'reward',
    limit: 'game',
  },
  {
    id: 'salamander',
    identity: 'magic-fire',
    level: 1,
    phase: 'bid',
    limit: 'round',
  },
  ...SF_OUTCOME_POWERS,
  ...SF_BOARD_POWERS,
]

export function sfNewPowerUsage(): SfPowerUsage {
  return { face: 'hero', used: {}, passedRound: 0 }
}

function available(game: SfCityGame, seat: number, definition: Definition) {
  const { match } = game
  const player = match.seats[seat]
  const usage = game.powers[seat]
  if (
    !player ||
    !usage ||
    sfSlotOwner(match, seat, definition.level) !== definition.identity ||
    player.form < definition.level ||
    match.phase !== definition.phase
  )
    return false
  const used = usage.used[definition.id]
  if (
    used !== undefined &&
    (definition.limit === 'game' || used === match.round)
  )
    return false
  if (definition.phase === 'bid') return match.bids[seat] === null
  return (
    (match.round < 8 ||
      Boolean(sfOutcomePower(definition.id)) ||
      Boolean(sfBoardPower(definition.id))) &&
    usage.passedRound !== match.round &&
    !match.rewards.some((reward) => reward.seat === seat) &&
    !match.lastCall.pending.some((visit) => visit.seat === seat) &&
    !match.training[seat]
  )
}

export function sfCityPowerOptions(
  game: SfCityGame,
  seat: number,
): SfPowerOption[] {
  const player = game.match.seats[seat]
  const usage = game.powers[seat]
  if (!player || !usage) return []
  const face = usage.face
  const options: SfPowerOption[] = []
  const board = game.match.threats
  for (const definition of SF_LIVE_POWERS) {
    if (!available(game, seat, definition)) continue
    const title = sfPowerLine(definition.identity)[definition.level - 1]!.name
    const add = (label: string, target?: SfActivityId, source?: SfActivityId) =>
      options.push({
        title,
        label,
        command: {
          type: 'power',
          power: definition.id,
          ...(target ? { target } : {}),
          ...(source ? { source } : {}),
        },
      })
    const outcomeFace = sfOutcomeFace(game, seat, definition.id)
    if (outcomeFace) {
      if (sfOutcomeEligible(game, seat, outcomeFace))
        add(sfPowerLine(definition.identity)[definition.level - 1]![face])
      continue
    }
    const boardPower = sfBoardPower(definition.id)
    if (boardPower) {
      const effect = boardPower[face]
      const description = sfPowerLine(definition.identity)[
        definition.level - 1
      ]![face]
      for (const target of sfBoardTargets(game, seat, effect))
        add(
          description +
            (target
              ? ' · ' +
                (effect.kind === 'training'
                  ? sfActivity(target).stat
                  : sfActivity(target).title)
              : ''),
          target,
        )
      continue
    }
    switch (definition.id) {
      case 'salamander':
        if (face === 'hero' ? player.credits >= 1 : player.armor >= 1)
          add(
            face === 'hero'
              ? 'Trade 1 Credit for 1 Plot Armor'
              : 'Trade 1 Plot Armor for 1 Credit',
          )
        break
      case 'invisibility':
        if (
          Object.values(board).some(
            (threat) => threat.count >= SF_OCCUPIED_AT || threat.destroyed,
          ) &&
          (face === 'hero' ? player.credits >= 1 : player.armor >= 1)
        )
          add(
            face === 'hero'
              ? 'Spend 1 Credit: bypass blocked locations this round'
              : 'Spend 1 Plot Armor: bypass blocked locations this round',
          )
        break
      case 'reality':
        if (face === 'hero' ? player.credits >= 2 : player.armor >= 1)
          for (const { id } of SF_ACTIVITY_BOARD)
            if (board[id].destroyed)
              add(
                'Restore ' +
                  sfActivity(id).title +
                  (face === 'hero'
                    ? ' for 2 Credits (safe)'
                    : ' for 1 Armor (2 threats remain)'),
                id,
              )
        break
      case 'mind-control':
        if (face === 'hero' ? player.credits >= 1 : player.armor >= 1)
          for (const { id: source } of SF_ACTIVITY_BOARD) {
            if (
              source === 'villain' ||
              !game.villain.overlays[source]?.npc ||
              board[source].destroyed ||
              board[source].count < SF_OCCUPIED_AT
            )
              continue
            for (const { id: target } of SF_ACTIVITY_BOARD) {
              if (
                target === 'villain' ||
                target === source ||
                board[target].destroyed ||
                board[target].count >= SF_OCCUPIED_AT ||
                game.villain.overlays[target]
              )
                continue
              add(
                'Redirect ' +
                  sfActivity(source).title +
                  ' → ' +
                  sfActivity(target).title +
                  (face === 'hero' ? ' (1 Credit)' : ' (1 Armor, +1 Renown)'),
                target,
                source,
              )
            }
          }
        break
    }
  }
  return options
}

export function sfApplyCityPower(
  game: SfCityGame,
  seat: number,
  command: SfPowerCommand | SfPowerPass,
): boolean {
  const options = sfCityPowerOptions(game, seat)
  const usage = game.powers[seat]
  const player = game.match.seats[seat]
  if (!usage || !player) return false
  if (command.type === 'power-pass') {
    if (game.match.phase !== 'reward' || !options.length) return false
    usage.passedRound = game.match.round
    return true
  }
  const choice = options.find(
    ({ command: legal }) =>
      legal.power === command.power &&
      legal.target === command.target &&
      legal.source === command.source,
  )
  if (!choice) return false
  const hero = usage.face === 'hero'
  const board = game.match.threats
  const outcomeFace = sfOutcomeFace(game, seat, command.power)
  if (outcomeFace) {
    if (!sfApplyOutcomePower(game, seat, outcomeFace)) return false
    usage.used[command.power] = game.match.round
    return true
  }
  const boardPower = sfBoardPower(command.power)
  if (boardPower) {
    if (!sfApplyBoardPower(game, seat, boardPower[usage.face], command.target))
      return false
    usage.used[command.power] = game.match.round
    return true
  }
  switch (command.power) {
    case 'salamander':
      player.credits += hero ? -1 : 1
      player.armor += hero ? 1 : -1
      break
    case 'invisibility':
      if (hero) player.credits -= 1
      else player.armor -= 1
      player.accessOverride = true
      break
    case 'reality':
      if (hero) player.credits -= 2
      else player.armor -= 1
      board[command.target!] = {
        count: hero ? 0 : 2,
        warned: false,
        destroyed: false,
      }
      // Keep existing reservations until syncCrew releases them atomically.
      break
    case 'mind-control': {
      if (hero) player.credits -= 1
      else {
        player.armor -= 1
        player.renown += 1
      }
      const source = command.source!
      const target = command.target!
      board[source] = {
        count: board[source].count - 3,
        warned: false,
        destroyed: false,
      }
      board[target] = {
        count: board[target].count + 3,
        warned: board[target].count + 3 >= 5,
        destroyed: false,
      }
      game.villain.overlays[target] = {
        ...game.villain.overlays[source]!,
        lane: target,
        destroyed: false,
      }
      Reflect.deleteProperty(game.villain.overlays, source)
      break
    }
  }
  usage.used[command.power] = game.match.round
  return true
}

export function sfAdvancePowerFaces(game: SfCityGame) {
  for (const [seat, usage] of game.powers.entries()) {
    const player = game.match.seats[seat]!
    if (player.alignment !== 'neutral') usage.face = player.alignment
    // Temporary private access ends with the round. A face switch never
    // resets once/game use. Neutral retains the previous face.
    player.accessOverride = false
  }
}
