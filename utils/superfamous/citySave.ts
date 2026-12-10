import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  sfCityAdvance,
  sfCityCommand,
  sfCityResolve,
  sfCityView,
  sfCityReadTimeout,
  sfNewCityGame,
  type SfCityCommand,
  type SfCityGame,
} from './cityGame'
import { sfHandCandidates, sfStarterDeal } from './starter'
import {
  SF_DRAFT_STATS,
  sfDraftBidError,
  type SfDraftAllocation,
} from './draftMatch'
import { SF_DRAFT_ROLES, type SfRoleInvestment } from './draftCast'
import { SF_NPC_DECK } from './deck'
import { SF_ACTIVITY_BOARD, type SfActivityId } from './locations'
import { SF_LIVE_POWERS } from './cityPowers'
import { SF_CONTENT_EDITION, type SfContentEdition } from './draftContent'
import { SF_CPU_DIFFICULTIES, type SfCpuDifficulty } from './cityCpu'

export const SF_CITY_SAVE_KEY = 'kr-superfamous-city-v2'
export const SF_CITY_SAVE_VERSION = SF_CONTENT_EDITION
const MAX_EVENTS = 1024

export type SfCityEvent =
  | { type: 'command'; seat: number; command: SfCityCommand }
  | { type: 'resolve' }
  | { type: 'read-timeout'; round: number; seat: number }
  | { type: 'advance' }

export interface SfCityDraft {
  round: number
  seat: number
  allocations: SfDraftAllocation[]
  investment: SfRoleInvestment
  selected: SfActivityId | null
  readMode: 'ordinary' | 'checkmate' | 'fateweaver' | null
  readTarget: number | null
  readLane: SfActivityId | null
}

export interface SfCitySave {
  version: SfContentEdition
  seed: number
  seats: number
  humans: number
  cpuDifficulty?: SfCpuDifficulty
  picks: SignaturePowerId[]
  events: SfCityEvent[]
  draft?: SfCityDraft
}

export function sfNewCitySave(
  seed: number,
  seats: number,
  humans: number,
  cpuDifficulty: SfCpuDifficulty = 'normal',
): SfCitySave {
  return {
    version: SF_CITY_SAVE_VERSION,
    seed,
    seats,
    humans,
    cpuDifficulty,
    picks: [],
    events: [],
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' &&
  Number.isSafeInteger(value) &&
  value >= min &&
  value <= max
const id = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length < 512

function validCommand(value: unknown): value is SfCityCommand {
  if (!record(value)) return false
  switch (value.type) {
    case 'relationship-pass':
    case 'gadget-pass':
      return true
    case 'relationship':
      return SF_DRAFT_ROLES.some((role) => role === value.role)
    case 'power-pass':
      return true
    case 'power':
      return (
        SF_LIVE_POWERS.some((power) => power.id === value.power) &&
        (value.target === undefined ||
          SF_ACTIVITY_BOARD.some((lane) => lane.id === value.target)) &&
        (value.source === undefined ||
          SF_ACTIVITY_BOARD.some((lane) => lane.id === value.source))
      )
    case 'read-adjust':
      return (
        value.move === null ||
        (record(value.move) &&
          SF_ACTIVITY_BOARD.some(
            (lane) => lane.id === (value.move as Record<string, unknown>).from,
          ) &&
          SF_ACTIVITY_BOARD.some(
            (lane) => lane.id === (value.move as Record<string, unknown>).to,
          ) &&
          integer(value.move.tokens, 1, 2))
      )
    case 'seal':
      return (
        (value.readTarget === undefined || integer(value.readTarget, 0, 3)) &&
        (value.readPower === undefined ||
          value.readPower === 'checkmate' ||
          value.readPower === 'fateweaver') &&
        (value.readLane === undefined ||
          SF_ACTIVITY_BOARD.some((lane) => lane.id === value.readLane)) &&
        Array.isArray(value.allocations) &&
        value.allocations.length <= 3 &&
        value.allocations.every(
          (entry: unknown) =>
            record(entry) &&
            SF_ACTIVITY_BOARD.some((location) => location.id === entry.id) &&
            integer(entry.tokens, 1, 7) &&
            integer(entry.armor, 0, 1000),
        ) &&
        (value.investment === undefined ||
          (record(value.investment) &&
            Object.entries(value.investment).every(
              ([role, points]) =>
                SF_DRAFT_ROLES.some((known) => known === role) &&
                integer(points, 0, 6),
            )))
      )
    case 'training':
      return SF_DRAFT_STATS.some((stat) => stat === value.stat)
    case 'encounter':
      return id(value.rewardId) && (value.option === 0 || value.option === 1)
    case 'signature-borrow':
      return (
        id(value.rewardId) &&
        SF_NPC_DECK.some((npc) => npc.signature === value.identity) &&
        integer(value.tier, 1, 3)
      )
    case 'gear':
    case 'signature-fallback':
      return id(value.rewardId)
    case 'redeem':
    case 'gadget':
      return id(value.card)
    case 'recruit':
      return (
        id(value.rewardId) &&
        ((value.npc === null && value.role === null) ||
          (id(value.npc) && SF_DRAFT_ROLES.some((role) => role === value.role)))
      )
    case 'last-call':
      return id(value.card) && typeof value.accepted === 'boolean'
    case 'villain':
      return (
        id(value.rewardId) &&
        (value.choice === 'foil' || value.choice === 'hijack')
      )
    default:
      return false
  }
}

// Shared validation for Standard and Legacy journals; never trust imported
// state, seat indices, or unchecked command payloads.
export function sfParseCityEvent(
  event: unknown,
  seats: number,
): SfCityEvent | null {
  if (!record(event)) return null
  if (event.type === 'command') {
    if (!integer(event.seat, 0, seats - 1) || !validCommand(event.command))
      return null
    return { type: 'command', seat: event.seat, command: event.command }
  }
  if (event.type === 'read-timeout') {
    if (!integer(event.round, 1, 8) || !integer(event.seat, 0, seats - 1))
      return null
    return { type: 'read-timeout', round: event.round, seat: event.seat }
  }
  if (event.type === 'resolve' || event.type === 'advance')
    return { type: event.type }
  return null
}

export function sfCityFromPicks(save: SfCitySave): SfCityGame | null {
  if (save.picks.length !== save.humans) return null
  const hands = sfStarterDeal(save.seed, save.seats)
  const players = [...save.picks]
  for (let seat = save.humans; seat < save.seats; seat += 1)
    players.push(sfHandCandidates(hands[seat]!)[0]!)
  return sfNewCityGame(save.seed, players, undefined, {}, save.version)
}

export function sfApplyCityEvent(
  game: SfCityGame,
  event: SfCityEvent,
): boolean {
  switch (event.type) {
    case 'command':
      return sfCityCommand(game, event.seat, event.command)
    case 'resolve':
      return sfCityResolve(game)
    case 'advance':
      return sfCityAdvance(game)
    case 'read-timeout':
      return sfCityReadTimeout(game, event.round, event.seat)
  }
}

// Drafts are optional, unexecuted local UI state. Only the next unsealed
// human seat can restore one. Invalid or stale drafts never invalidate the
// authoritative journal or expose another player's allocations.
export function sfValidateCityDraft(
  value: unknown,
  game: SfCityGame | null,
  humans: number,
): SfCityDraft | undefined {
  if (
    !game ||
    !record(value) ||
    game.match.phase !== 'bid' ||
    sfCityView(game, null).psychic.reading ||
    value.round !== game.match.round ||
    !integer(value.seat, 0, humans - 1) ||
    game.match.bids.findIndex((bid, seat) => seat < humans && bid === null) !==
      value.seat
  )
    return undefined
  const command = {
    type: 'seal',
    allocations: value.allocations,
    investment: value.investment,
  }
  if (
    !validCommand(command) ||
    command.type !== 'seal' ||
    !record(value.investment) ||
    sfDraftBidError(
      game.match,
      value.seat,
      command.allocations,
      command.investment,
    )
  )
    return undefined
  const view = sfCityView(game, value.seat)
  const lane = (input: unknown): SfActivityId | null =>
    SF_ACTIVITY_BOARD.find((item) => item.id === input)?.id ?? null
  const selected = lane(value.selected)
  const readLane = lane(value.readLane)
  if (
    (value.selected !== null && selected === null) ||
    (value.readLane !== null && readLane === null)
  )
    return undefined
  const readMode = value.readMode
  if (
    readMode !== null &&
    readMode !== 'ordinary' &&
    readMode !== 'checkmate' &&
    readMode !== 'fateweaver'
  )
    return undefined
  if (readMode === 'ordinary' && !view.psychic.option) return undefined
  if (
    (readMode === 'checkmate' || readMode === 'fateweaver') &&
    view.psychic.capstone?.id !== readMode
  )
    return undefined
  if (
    value.readTarget !== null &&
    (!integer(value.readTarget, 0, game.match.seats.length - 1) ||
      value.readTarget === value.seat)
  )
    return undefined
  if (
    readMode === 'fateweaver' &&
    readLane &&
    !view.psychic.capstone?.lanes.includes(readLane)
  )
    return undefined
  return {
    round: game.match.round,
    seat: value.seat,
    allocations: command.allocations.map(
      ({ id, tokens, armor, signature }) => ({
        id,
        tokens,
        armor,
        ...(signature === undefined ? {} : { signature }),
      }),
    ),
    investment: { ...command.investment },
    selected,
    readMode,
    readTarget: value.readTarget,
    readLane,
  }
}

// Replay bounded, validated commands rather than trusting imported balances,
// hidden deck order or arbitrary game-state objects. No legacy keys are read.
export function sfParseCitySave(
  raw: string | null,
): { save: SfCitySave; game: SfCityGame | null } | null {
  if (!raw || raw.length > 256 * 1024) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (
      !record(value) ||
      (value.version !== 1 &&
        value.version !== 2 &&
        value.version !== 3 &&
        value.version !== 4 &&
        value.version !== 5 &&
        value.version !== 6 &&
        value.version !== 7 &&
        value.version !== 8 &&
        value.version !== SF_CITY_SAVE_VERSION) ||
      !integer(value.seed, 0, 2147483647) ||
      !integer(value.seats, 2, 4) ||
      !integer(value.humans, 1, value.seats) ||
      (value.cpuDifficulty !== undefined &&
        !SF_CPU_DIFFICULTIES.some(
          (difficulty) => difficulty === value.cpuDifficulty,
        )) ||
      !Array.isArray(value.picks) ||
      value.picks.length > value.humans ||
      !Array.isArray(value.events) ||
      value.events.length > MAX_EVENTS
    )
      return null
    const hands = sfStarterDeal(value.seed, value.seats)
    if (
      !value.picks.every((pick: unknown, seat: number) =>
        sfHandCandidates(hands[seat]!).some((candidate) => candidate === pick),
      )
    )
      return null
    const save: SfCitySave = {
      version: value.version,
      seed: value.seed,
      seats: value.seats,
      humans: value.humans,
      ...(value.cpuDifficulty === undefined
        ? {}
        : { cpuDifficulty: value.cpuDifficulty as SfCpuDifficulty }),
      picks: [...value.picks] as SignaturePowerId[],
      events: [],
    }
    const game = sfCityFromPicks(save)
    for (const event of value.events) {
      const checked = sfParseCityEvent(event, save.seats)
      if (!game || !checked) return null
      if (!sfApplyCityEvent(game, checked)) return null
      save.events.push(checked)
    }
    const draft = sfValidateCityDraft(value.draft, game, save.humans)
    if (draft) save.draft = draft
    return { save, game }
  } catch {
    return null
  }
}
