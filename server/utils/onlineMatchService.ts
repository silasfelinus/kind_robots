import { STARTER_DECKS } from '../../utils/checkmateChaos/cards'
import type { DeckSelection } from './onlineMatchRequest'
import {
  applyHumanCommand,
  applyNextCpuCommand,
  createMatch,
  matchPlayerView,
  type MatchConfig,
  type MatchRecord,
  type MatchRules,
  type MatchSeat,
  type PublicActionRecap,
} from '../../utils/multiplayer/match'

type RecordData = MatchRecord<unknown, unknown>
type Rules = MatchRules<unknown, unknown, unknown, unknown>
export type OnlineStatus = 'lobby' | 'playing' | 'finished' | 'resigned'
export interface OnlineMatch {
  version: 1
  id: string
  game: string
  owner: number
  config: MatchConfig
  accepted: number[]
  status: OnlineStatus
  record: RecordData | null
  resignedSeat: string | null
  deckSelections?: Record<string, DeckSelection>
  drawOffer?: { seatId: string; revision: number }
  agreedDraw?: { revision: number; offeredBy: string; acceptedBy: string }
}
export interface StoredOnlineMatch {
  revision: number
  match: OnlineMatch
}
export interface OnlineMatchStore {
  create(match: OnlineMatch): Promise<void>
  get(id: string): Promise<StoredOnlineMatch | null>
  compareAndSwap(
    id: string,
    revision: number,
    match: OnlineMatch,
  ): Promise<boolean>
  list(userId: number): Promise<StoredOnlineMatch[]>
}
export type ResolveRules = (
  game: string,
  config?: Pick<MatchConfig, 'rulesVersion' | 'contentVersion'>,
) => Rules | null
export class OnlineMatchError extends Error {
  constructor(
    readonly code:
      | 'not-found'
      | 'forbidden'
      | 'invalid'
      | 'conflict'
      | 'not-ready'
      | 'incompatible'
      | 'rate-limit'
      | 'illegal-action',
  ) {
    super(code)
  }
}
const fail = (code: OnlineMatchError['code']): never => {
  throw new OnlineMatchError(code)
}
const validUser = (id: number) => Number.isSafeInteger(id) && id > 0
const member = (match: OnlineMatch, user: number) =>
  match.config.seats.find(
    (seat) => seat.kind === 'human' && seat.userId === user,
  )
function requireRules(resolve: ResolveRules, match: OnlineMatch): Rules {
  const rules = resolve(match.game, match.config)
  if (
    !rules ||
    rules.rulesVersion !== match.config.rulesVersion ||
    rules.contentVersion !== match.config.contentVersion
  )
    return fail('incompatible')
  return rules
}
const RECAP_LIMIT = 12
const REPLAY_LIMIT = 256

export type ChessMatchNotice = {
  userId: number
  actorId: number
  matchId: string
  kind: 'invite' | 'accepted' | 'turn' | 'finished' | 'draw-offer'
}

type RecapEntry = {
  revision: number
  seatId: string
  outcome: PublicActionRecap | null
}

/** Bounded public catch-up. Generic adapters expose only public seat and revision.
 * An opted-in adapter supplies a curated outcome from the resulting state,
 * never the event command, hidden draw order, seed or private board.
 */
function publicRecap(record: RecordData, rules: Rules, since: number) {
  const recent = record.events
    .filter((event) => event.revision > since)
    .slice(-RECAP_LIMIT)
  const entries: RecapEntry[] = recent.map(({ revision, seatId }) => ({
    revision,
    seatId,
    outcome: null,
  }))
  if (
    !recent.length ||
    !rules.publicActionRecap ||
    record.events.length >
      (record.config.game === 'deepheart' ? 1500 : REPLAY_LIMIT)
  )
    return entries

  // Reconstruct the public result at each accepted revision, rather than
  // infer the outcome from a command that may contain secret information.
  try {
    let state = rules.create(structuredClone(record.config))
    const outcomes = new Map<number, PublicActionRecap | null>()
    const wanted = new Set(recent.map((event) => event.revision))
    for (const [index, event] of record.events.entries()) {
      if (event.revision !== index + 1) return entries
      state = rules.apply(state, event.seatId, event.command)
      if (wanted.has(event.revision)) {
        outcomes.set(event.revision, rules.publicActionRecap(state, event))
      }
    }
    return entries.map((entry) => ({
      ...entry,
      outcome: outcomes.get(entry.revision) ?? null,
    }))
  } catch {
    // A failed historical replay must not prevent reconnect or expose raw
    // events. The seat-only recap remains usable.
    return entries
  }
}

function projection(
  stored: StoredOnlineMatch,
  user: number,
  resolve: ResolveRules,
  since = 0,
) {
  const match = stored.match
  const seat = member(match, user)
  if (!seat) return fail('not-found')
  const rules = match.record ? requireRules(resolve, match) : null
  const game =
    match.record && rules ? matchPlayerView(match.record, rules, user) : null
  const revision = match.record?.revision ?? 0
  const missedActions = Math.max(
    0,
    revision - Math.min(revision, Math.max(0, since)),
  )
  const recap =
    match.record && rules ? publicRecap(match.record, rules, since) : []
  return {
    id: match.id,
    game: match.game,
    storageRevision: stored.revision,
    revision,
    status: match.status,
    seatId: seat.id,
    owner: match.owner === user,
    accepted: match.accepted.includes(user),
    ...(match.game === 'checkmate-chaos-constructed'
      ? {
          deckSelection: match.deckSelections?.[seat.id] ?? null,
          decksReady: match.config.seats.every(
            (entry) =>
              entry.kind === 'cpu' || Boolean(match.deckSelections?.[entry.id]),
          ),
        }
      : {}),
    seats: match.config.seats.map((entry) => ({
      id: entry.id,
      kind: entry.kind,
      accepted: entry.kind === 'cpu' || match.accepted.includes(entry.userId),
    })),
    missedActions,
    recap,
    recapOmitted: Math.max(0, missedActions - recap.length),
    turn:
      match.status === 'lobby'
        ? 'invited'
        : match.status !== 'playing'
          ? 'finished'
          : (game?.status ?? 'waiting'),
    board: game?.board ?? null,
    legalActions: match.status === 'playing' ? (game?.legalActions ?? []) : [],
    result: match.agreedDraw
      ? { kind: 'draw', reason: 'agreement' }
      : (game?.result ?? null),
    ...(match.game.startsWith('checkmate-chaos-')
      ? { drawOffer: match.drawOffer ?? null }
      : {}),
    resignedSeat: match.resignedSeat,
  }
}

/** Authenticated caller IDs and server-generated match IDs/seeds are mandatory.
 * Store methods must be server-only. Every accepted move (including each CPU
 * move) commits via CAS before the next one can be attempted.
 */
export function onlineMatchService(
  store: OnlineMatchStore,
  resolve: ResolveRules,
  resolveDeck?: (user: number, selection: DeckSelection) => Promise<string[]>,
  notify?: (notice: ChessMatchNotice) => Promise<void>,
  now: () => number = Date.now,
) {
  // Ephemeral, process-local presence is deliberately separate from the
  // durable match/CAS revision. Missing evidence means "not seen recently",
  // not proof that a player is offline (restart, background tab or other node).
  const leases = new Map<string, number>()
  const leaseMs = 15000
  const maxLeases = 8192
  function livePresence(match: OnlineMatch, user: number) {
    const seat = member(match, user)!
    const time = now()
    for (const [key, expires] of leases) if (expires <= time) leases.delete(key)
    const ownKey = match.id + ':' + seat.id
    leases.delete(ownKey)
    if (leases.size >= maxLeases) {
      const oldest = leases.keys().next().value
      if (oldest !== undefined) leases.delete(oldest)
    }
    leases.set(ownKey, time + leaseMs)
    return match.config.seats
      .filter((other) => other.id !== seat.id && other.kind === 'human')
      .map((other) => ({
        seatId: other.id,
        recent: (leases.get(match.id + ':' + other.id) ?? 0) > time,
      }))
  }
  async function notice(
    match: OnlineMatch,
    actor: number,
    kind: ChessMatchNotice['kind'],
    recipients?: readonly number[],
  ) {
    if (!notify || !match.game.startsWith('checkmate-chaos-')) return
    for (const seat of match.config.seats) {
      if (
        seat.kind !== 'human' ||
        seat.userId === actor ||
        (recipients && !recipients.includes(seat.userId))
      )
        continue
      try {
        await notify({
          userId: seat.userId,
          actorId: actor,
          matchId: match.id,
          kind,
        })
      } catch {
        // A committed match transition must not be retried for a failed alert.
      }
    }
  }
  async function load(id: string, user: number) {
    const row = await store.get(id)
    if (!row || !member(row.match, user)) return fail('not-found')
    return row
  }
  async function commit(row: StoredOnlineMatch, next: OnlineMatch) {
    if (!(await store.compareAndSwap(next.id, row.revision, next)))
      return fail('conflict')
    return { revision: row.revision + 1, match: next }
  }
  async function create(
    id: string,
    game: string,
    owner: number,
    opponents: readonly (number | 'cpu')[],
    seed: number,
  ) {
    const rules = resolve(game)
    if (
      !rules ||
      !validUser(owner) ||
      (game === 'checkmate-chaos-constructed' && !resolveDeck) ||
      (game === 'bog-witch' && (owner === 10 || opponents.includes(10))) ||
      (game.startsWith('checkmate-chaos-') &&
        (owner === 10 || opponents.length !== 1 || opponents.includes(10))) ||
      opponents.length < 1 ||
      opponents.length > 3 ||
      opponents.some((user) => user !== 'cpu' && !validUser(user)) ||
      new Set([owner, ...opponents.filter((user) => user !== 'cpu')]).size !==
        1 + opponents.filter((user) => user !== 'cpu').length ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(id) ||
      !Number.isSafeInteger(seed)
    )
      return fail('invalid')
    const seats: MatchSeat[] = [
      { id: 'seat-0', kind: 'human', userId: owner },
      ...opponents.map((user, index): MatchSeat =>
        user === 'cpu'
          ? { id: 'seat-' + (index + 1), kind: 'cpu' }
          : { id: 'seat-' + (index + 1), kind: 'human', userId: user },
      ),
    ]
    const config = {
      id,
      game,
      seed,
      seats,
      rulesVersion: rules.rulesVersion,
      contentVersion: rules.contentVersion,
    }
    const match: OnlineMatch = {
      version: 1,
      id,
      game,
      owner,
      config,
      accepted: [owner],
      status: 'lobby',
      record: null,
      resignedSeat: null,
    }
    await store.create(match)
    await notice(match, owner, 'invite')
    return projection({ revision: 0, match }, owner, resolve)
  }
  async function get(id: string, user: number, since = 0, live = false) {
    if (!Number.isSafeInteger(since) || since < 0) return fail('invalid')
    const row = await load(id, user)
    const view = projection(row, user, resolve, since)
    if (
      live &&
      row.match.game.startsWith('checkmate-chaos-') &&
      (row.match.status === 'lobby' || row.match.status === 'playing')
    )
      return { ...view, presence: livePresence(row.match, user) }
    return view
  }
  async function list(user: number) {
    return (await store.list(user))
      .filter((row) => member(row.match, user))
      .map((row) =>
        projection(row, user, resolve, row.match.record?.revision ?? 0),
      )
  }
  async function accept(id: string, user: number) {
    const row = await load(id, user)
    if (row.match.accepted.includes(user)) return projection(row, user, resolve)
    if (row.match.status !== 'lobby') return fail('not-ready')
    const next = structuredClone(row.match)
    next.accepted.push(user)
    const committed = await commit(row, next)
    await notice(next, user, 'accepted', [next.owner])
    return projection(committed, user, resolve)
  }
  async function selectDeck(
    id: string,
    user: number,
    selection: DeckSelection,
  ) {
    const row = await load(id, user)
    const match = row.match
    const seat = member(match, user)!
    if (
      !resolveDeck ||
      match.game !== 'checkmate-chaos-constructed' ||
      match.status !== 'lobby' ||
      !match.accepted.includes(user)
    )
      return fail('not-ready')
    await resolveDeck(user, selection)
    const next = structuredClone(match)
    next.deckSelections = {
      ...next.deckSelections,
      [seat.id]: { kind: selection.kind, id: selection.id },
    }
    return projection(await commit(row, next), user, resolve)
  }
  async function start(id: string, user: number) {
    const row = await load(id, user)
    const match = row.match
    if (match.owner !== user) return fail('forbidden')
    if (match.status !== 'lobby') return projection(row, user, resolve)
    if (
      match.config.seats.some(
        (seat) =>
          seat.kind === 'human' && !match.accepted.includes(seat.userId),
      )
    )
      return fail('not-ready')
    const next = structuredClone(match)
    if (next.game === 'checkmate-chaos-constructed') {
      if (!resolveDeck || next.config.seats.length !== 2)
        return fail('not-ready')
      const decks = await Promise.all(
        next.config.seats.map(async (seat) => {
          if (seat.kind === 'cpu') return [...STARTER_DECKS[1].cards]
          const selection = next.deckSelections?.[seat.id]
          if (!selection) return fail('not-ready')
          return resolveDeck(seat.userId, selection)
        }),
      )
      next.config.checkmateDecks = { 1: decks[0]!, [-1]: decks[1]! }
    }
    next.record = createMatch(next.config, requireRules(resolve, next))
    next.status = 'playing'
    await commit(row, next)
    await drainCpu(id)
    await notifyActive(id, user)
    return get(id, user)
  }
  function afterMove(match: OnlineMatch, record: RecordData, rules: Rules) {
    return {
      ...match,
      record,
      drawOffer: undefined,
      status:
        rules.terminalResult(record.state) === null
          ? ('playing' as const)
          : ('finished' as const),
    }
  }
  async function notifyActive(id: string, actor: number) {
    if (!notify) return
    const row = await store.get(id)
    if (!row?.match.record || !row.match.game.startsWith('checkmate-chaos-'))
      return
    const match = row.match
    if (match.status === 'finished') {
      await notice(match, actor, 'finished')
      return
    }
    if (match.status !== 'playing') return
    const active = requireRules(resolve, match).activeSeats(match.record!.state)
    await notice(
      match,
      actor,
      'turn',
      match.config.seats.flatMap((seat) =>
        seat.kind === 'human' && active.includes(seat.id) ? [seat.userId] : [],
      ),
    )
  }
  async function command(
    id: string,
    user: number,
    input: { expectedRevision: number; requestId: string; command: unknown },
  ) {
    // Retry the CAS when a simultaneous CPU or human action wins. The shared
    // engine checks the original request ID before the revision check.
    for (let attempt = 0; attempt < 4; attempt++) {
      const row = await load(id, user)
      const match = row.match
      if (
        !match.record ||
        match.agreedDraw ||
        (match.status !== 'playing' && match.status !== 'finished')
      )
        return fail('not-ready')
      const rules = requireRules(resolve, match)
      const result = applyHumanCommand(match.record, rules, user, {
        ...input,
        matchId: id,
        game: match.game,
      })
      if (!result.ok)
        return fail(
          result.error === 'stale-revision' ||
            result.error === 'request-conflict'
            ? 'conflict'
            : 'illegal-action',
        )
      if (result.duplicate) {
        await drainCpu(id)
        return get(id, user, input.expectedRevision)
      }
      if (
        await store.compareAndSwap(
          id,
          row.revision,
          afterMove(match, result.record, rules),
        )
      ) {
        await drainCpu(id)
        await notifyActive(id, user)
        return get(id, user, input.expectedRevision)
      }
    }
    return fail('conflict')
  }
  /** Server-owned job/command continuation. A process crash leaves the next
   * CPU action runnable, not an uncommitted chain of moves.
   */
  async function drainCpu(id: string, budget = 64) {
    if (!Number.isSafeInteger(budget) || budget < 1 || budget > 256)
      return fail('invalid')
    for (let i = 0; i < budget; i++) {
      const row = await store.get(id)
      if (!row || row.match.status !== 'playing' || !row.match.record) return
      const rules = requireRules(resolve, row.match)
      const result = applyNextCpuCommand(row.match.record, rules)
      if (!result) return
      if (!result.ok) return fail('illegal-action')
      await store.compareAndSwap(
        id,
        row.revision,
        afterMove(row.match, result.record, rules),
      )
    }
  }
  async function draw(
    id: string,
    user: number,
    action: 'offer-draw' | 'accept-draw' | 'decline-draw',
    expectedStorageRevision: number,
  ) {
    const row = await load(id, user)
    const match = row.match
    const seat = member(match, user)!
    if (
      !match.game.startsWith('checkmate-chaos-') ||
      match.config.seats.length !== 2 ||
      match.config.seats.some((entry) => entry.kind !== 'human') ||
      !match.record
    )
      return fail('not-ready')
    if (action === 'accept-draw' && match.agreedDraw?.acceptedBy === seat.id)
      return projection(row, user, resolve)
    if (match.status !== 'playing') return fail('not-ready')
    if (row.revision !== expectedStorageRevision) return fail('conflict')
    // A draft is not a battle. Only permit a draw after setup is complete.
    const rules = requireRules(resolve, match)
    const view = rules.playerView(match.record.state, seat.id) as {
      phase?: string
    }
    if (view.phase !== 'battle') return fail('not-ready')
    const next = structuredClone(match)
    const offer = match.drawOffer
    if (action === 'offer-draw') {
      if (offer) return fail('not-ready')
      next.drawOffer = { seatId: seat.id, revision: match.record.revision }
    } else {
      if (
        !offer ||
        offer.seatId === seat.id ||
        offer.revision !== match.record.revision
      )
        return fail('not-ready')
      delete next.drawOffer
      if (action === 'accept-draw') {
        next.agreedDraw = {
          revision: match.record.revision,
          offeredBy: offer.seatId,
          acceptedBy: seat.id,
        }
        next.status = 'finished'
      }
    }
    const committed = await commit(row, next)
    if (action === 'offer-draw') await notice(next, user, 'draw-offer')
    if (action === 'accept-draw') await notice(next, user, 'finished')
    return projection(committed, user, resolve)
  }
  async function resign(id: string, user: number) {
    const row = await load(id, user)
    if (row.match.status === 'resigned') return projection(row, user, resolve)
    if (row.match.status !== 'playing' && row.match.status !== 'lobby')
      return fail('not-ready')
    const next: OnlineMatch = {
      ...row.match,
      status: 'resigned',
      resignedSeat: member(row.match, user)!.id,
      drawOffer: undefined,
    }
    const committed = await commit(row, next)
    await notice(next, user, 'finished')
    return projection(committed, user, resolve)
  }
  async function rematch(
    id: string,
    user: number,
    newId: string,
    seed: number,
  ) {
    const row = await load(id, user)
    if (row.match.status !== 'finished' && row.match.status !== 'resigned')
      return fail('not-ready')
    const opponents = row.match.config.seats.flatMap(
      (seat): (number | 'cpu')[] =>
        seat.kind === 'cpu'
          ? ['cpu']
          : seat.userId === user
            ? []
            : [seat.userId],
    )
    return create(newId, row.match.game, user, opponents, seed)
  }
  return {
    create,
    get,
    list,
    accept,
    selectDeck,
    start,
    command,
    drainCpu,
    draw,
    resign,
    rematch,
  }
}
