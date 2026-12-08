import type { SignaturePowerId } from '../../utils/cometAcademy/specialPowers'
import {
  sfCityCpuCommand,
  sfCityView,
  type SfCityGame,
} from '../../utils/superfamous/cityGame'
import {
  sfApplyCityEvent,
  sfNewCitySave,
  sfParseCitySave,
  type SfCityEvent,
  type SfCitySave,
} from '../../utils/superfamous/citySave'

export const SF_ASYNC_TURN_MS = 24 * 60 * 60 * 1000

// Server storage only. Never return this record or its journal to a client.
// Persist transitions with a compare-and-swap on revision before returning a
// fresh account-scoped view. Identity and clock must come from the server.
export interface SfAsyncMatch {
  accounts: number[]
  save: SfCitySave
  revision: number
  deadline: number
  ready: boolean[]
}

function phase(game: SfCityGame) {
  return sfCityView(game, null).psychic.reading
    ? 'read'
    : game.match.phase
}

function restore(match: SfAsyncMatch) {
  const parsed = sfParseCitySave(JSON.stringify(match.save))
  return parsed?.game ? { save: parsed.save, game: parsed.game } : null
}

function seatFor(match: SfAsyncMatch, account: number) {
  return match.accounts.indexOf(account)
}

export function sfNewAsyncMatch(
  accounts: readonly number[],
  seed: number,
  picks: readonly SignaturePowerId[],
  now: number,
): SfAsyncMatch | null {
  if (
    accounts.length < 2 ||
    accounts.length > 4 ||
    new Set(accounts).size !== accounts.length ||
    accounts.some((id) => !Number.isSafeInteger(id) || id <= 0) ||
    picks.length !== accounts.length ||
    !Number.isSafeInteger(now) ||
    now < 0
  )
    return null
  const save = sfNewCitySave(seed, accounts.length, accounts.length)
  save.picks = [...picks]
  const parsed = sfParseCitySave(JSON.stringify(save))
  if (!parsed?.game) return null
  return {
    accounts: [...accounts],
    save: parsed.save,
    revision: 0,
    deadline: now + SF_ASYNC_TURN_MS,
    ready: accounts.map(() => false),
  }
}

export function sfAsyncView(match: SfAsyncMatch, account: number) {
  const seat = seatFor(match, account)
  if (seat < 0) return null
  const restored = restore(match)
  if (!restored) return null
  const { game } = restored
  const view = sfCityView(game, seat)
  // The read cost is charged at seal time. Hide that side channel until the
  // bids reveal; only the reader sees their actual credit balance meanwhile.
  if (game.match.phase === 'bid') {
    for (const request of game.psychic.requests) {
      if (request.seat === seat) continue
      view.seats[request.seat]!.credits +=
        game.match.bidFaces[request.seat] === 'villain' ? 2 : 1
    }
  }
  return {
    seat,
    revision: match.revision,
    deadline: match.deadline,
    ready: [...match.ready],
    game: view,
  }
}

function append(game: SfCityGame, save: SfCitySave, event: SfCityEvent) {
  if (!sfApplyCityEvent(game, event)) return false
  save.events.push(event)
  return true
}

function complete(
  match: SfAsyncMatch,
  game: SfCityGame,
  save: SfCitySave,
  ready: boolean[],
  before: string,
  now: number,
): SfAsyncMatch | null {
  const after = phase(game)
  const parsed = sfParseCitySave(JSON.stringify(save))
  if (!parsed?.game) return null
  return {
    accounts: [...match.accounts],
    save: parsed.save,
    revision: match.revision + 1,
    deadline: after === before ? match.deadline : now + SF_ASYNC_TURN_MS,
    ready: after === before ? ready : ready.map(() => false),
  }
}

function clearRewards(game: SfCityGame, seat: number) {
  const view = sfCityView(game, seat)
  return !view.rewards.length && !view.lastCall.length && !view.training
}

// A client supplies a command, never a seat, journal, resolve event or timeout.
// Replay validates untrusted JSON before it can enter the authoritative save.
export function sfAsyncSubmit(
  match: SfAsyncMatch,
  account: number,
  revision: number,
  command: unknown,
  now: number,
): SfAsyncMatch | null {
  const seat = seatFor(match, account)
  if (
    seat < 0 ||
    revision !== match.revision ||
    !Number.isSafeInteger(now) ||
    now >= match.deadline ||
    match.ready[seat]
  )
    return null
  const current = restore(match)
  if (!current) return null
  const before = phase(current.game)
  if (before === 'done') return null
  const ready = [...match.ready]
  if (
    typeof command === 'object' &&
    command !== null &&
    'type' in command &&
    command.type === 'finish-rewards'
  ) {
    if (before !== 'reward' || !clearRewards(current.game, seat)) return null
    ready[seat] = true
    if (
      ready.every(Boolean) &&
      !append(current.game, current.save, { type: 'advance' })
    )
      return null
    return complete(match, current.game, current.save, ready, before, now)
  }
  let next
  try {
    if (JSON.stringify(command).length > 4096) return null
    next = sfParseCitySave(
      JSON.stringify({
        ...current.save,
        events: [
          ...current.save.events,
          { type: 'command', seat, command },
        ],
      }),
    )
  } catch {
    return null
  }
  if (!next?.game) return null
  if (next.game.match.phase === 'bid')
    append(next.game, next.save, { type: 'resolve' })
  return complete(match, next.game, next.save, ready, before, now)
}

// Host-only deadline event. A missed bid abstains, a missed read keeps the
// sealed bid, and unclaimed rewards use the existing seat-view CPU policy.
export function sfAsyncExpire(
  match: SfAsyncMatch,
  revision: number,
  now: number,
): SfAsyncMatch | null {
  if (
    revision !== match.revision ||
    !Number.isSafeInteger(now) ||
    now < match.deadline
  )
    return null
  const current = restore(match)
  if (!current) return null
  const { game, save } = current
  const before = phase(game)
  if (before === 'done') return null
  for (let seat = 0; seat < match.accounts.length; seat++) {
    if (before === 'bid' && !game.match.bids[seat]) {
      if (
        !append(game, save, {
          type: 'command',
          seat,
          command: { type: 'seal', allocations: [] },
        })
      )
        return null
    } else if (before === 'read' && sfCityView(game, seat).psychic.read) {
      if (
        !append(game, save, {
          type: 'read-timeout',
          round: game.match.round,
          seat,
        })
      )
        return null
    } else if (before === 'reward' && !match.ready[seat]) {
      for (let step = 0; step < 40 && !clearRewards(game, seat); step++) {
        const command = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (!command || !append(game, save, { type: 'command', seat, command }))
          return null
      }
      if (!clearRewards(game, seat)) return null
    }
  }
  if (
    !append(game, save, {
      type: before === 'reward' ? 'advance' : 'resolve',
    })
  )
    return null
  return complete(match, game, save, [...match.ready], before, now)
}
