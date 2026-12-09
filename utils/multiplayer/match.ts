export type MatchSeat =
  { id: string; kind: 'human'; userId: number } | { id: string; kind: 'cpu' }

export interface MatchConfig {
  id: string
  game: string
  seed: number
  rulesVersion: string
  contentVersion: string
  seats: MatchSeat[]
  checkmateDecks?: { 1: readonly string[]; [-1]: readonly string[] }
}

export interface MatchCommand<C> {
  matchId: string
  game: string
  expectedRevision: number
  requestId: string
  command: C
}

export interface MatchEvent<C> {
  revision: number
  seatId: string
  requestId: string
  command: C
}

/** Server-only snapshot. Never serialize this to a player. */
export interface MatchRecord<S, C> {
  config: MatchConfig
  state: S
  revision: number
  events: MatchEvent<C>[]
}

/** Public, game-authored outcome only. Never include raw commands or private draws. */
export interface PublicActionRecap {
  kind: string
  cardId?: string
  success?: boolean
  revealedCardId?: string
  renown?: number
}

export interface MatchRules<S, C, V, R> {
  game: string
  rulesVersion: string
  contentVersion: string
  create(config: MatchConfig): S
  activeSeats(state: S): readonly string[]
  legalActions(state: S, seatId: string): readonly C[]
  commandKey(command: unknown): string | null
  apply(state: S, seatId: string, command: C): S
  playerView(state: S, seatId: string): V
  terminalResult(state: S): R | null
  cpuChoice(view: V, legal: readonly C[]): C
  publicActionRecap?(after: S, event?: MatchEvent<C>): PublicActionRecap | null
}

export type MatchError =
  | 'wrong-match'
  | 'wrong-game'
  | 'not-a-player'
  | 'invalid-command'
  | 'request-conflict'
  | 'stale-revision'
  | 'finished'
  | 'out-of-turn'
  | 'illegal-action'

export type MatchTransition<S, C> =
  | {
      ok: true
      duplicate: boolean
      record: MatchRecord<S, C>
    }
  | { ok: false; error: MatchError }

function compatible<S, C, V, R>(
  config: MatchConfig,
  rules: MatchRules<S, C, V, R>,
): boolean {
  return (
    config.game === rules.game &&
    config.rulesVersion === rules.rulesVersion &&
    config.contentVersion === rules.contentVersion
  )
}

function validId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id)
}

function validSeats(seats: MatchSeat[]): boolean {
  if (seats.length < 2 || seats.length > 4) return false
  const ids = new Set<string>()
  const users = new Set<number>()
  for (const seat of seats) {
    if (!validId(seat.id) || ids.has(seat.id)) return false
    ids.add(seat.id)
    if (seat.kind === 'human') {
      if (
        !Number.isSafeInteger(seat.userId) ||
        seat.userId <= 0 ||
        users.has(seat.userId)
      )
        return false
      users.add(seat.userId)
    } else if (seat.kind !== 'cpu') return false
  }
  return users.size > 0
}

export function createMatch<S, C, V, R>(
  config: MatchConfig,
  rules: MatchRules<S, C, V, R>,
): MatchRecord<S, C> {
  if (
    !validId(config.id) ||
    !Number.isSafeInteger(config.seed) ||
    !compatible(config, rules) ||
    !validSeats(config.seats)
  )
    throw new Error('Invalid match configuration.')
  const ownedConfig = structuredClone(config)
  return {
    config: ownedConfig,
    state: structuredClone(rules.create(structuredClone(ownedConfig))),
    revision: 0,
    events: [],
  }
}

function humanSeat(config: MatchConfig, userId: number): string | null {
  return (
    config.seats.find((seat) => seat.kind === 'human' && seat.userId === userId)
      ?.id ?? null
  )
}

function advance<S, C, V, R>(
  record: MatchRecord<S, C>,
  rules: MatchRules<S, C, V, R>,
  seatId: string,
  request: MatchCommand<unknown>,
): MatchTransition<S, C> {
  if (request.matchId !== record.config.id)
    return { ok: false, error: 'wrong-match' }
  if (request.game !== record.config.game || !compatible(record.config, rules))
    return { ok: false, error: 'wrong-game' }
  if (
    !validId(request.requestId) ||
    !Number.isSafeInteger(request.expectedRevision) ||
    request.expectedRevision < 0
  )
    return { ok: false, error: 'invalid-command' }
  const key = rules.commandKey(request.command)
  if (key === null) return { ok: false, error: 'invalid-command' }
  const previous = record.events.find(
    (event) => event.seatId === seatId && event.requestId === request.requestId,
  )
  if (previous) {
    if (
      rules.commandKey(previous.command) !== key ||
      previous.revision !== request.expectedRevision + 1
    )
      return { ok: false, error: 'request-conflict' }
    return { ok: true, duplicate: true, record }
  }
  if (record.revision !== request.expectedRevision)
    return { ok: false, error: 'stale-revision' }
  if (rules.terminalResult(record.state) !== null)
    return { ok: false, error: 'finished' }
  if (!rules.activeSeats(record.state).includes(seatId))
    return { ok: false, error: 'out-of-turn' }
  // Apply the canonical legal command, never the untrusted request object.
  const legal = rules.legalActions(record.state, seatId)
  const action = legal.find((item) => rules.commandKey(item) === key)
  if (action === undefined) return { ok: false, error: 'illegal-action' }
  const revision = record.revision + 1
  const command = structuredClone(action)
  const state = rules.apply(
    structuredClone(record.state),
    seatId,
    structuredClone(command),
  )
  return {
    ok: true,
    duplicate: false,
    record: {
      config: record.config,
      state,
      revision,
      events: [
        ...record.events,
        { revision, seatId, requestId: request.requestId, command },
      ],
    },
  }
}

/** The authenticated user ID comes from the server, never the request body. */
export function applyHumanCommand<S, C, V, R>(
  record: MatchRecord<S, C>,
  rules: MatchRules<S, C, V, R>,
  userId: number,
  request: MatchCommand<unknown>,
): MatchTransition<S, C> {
  const seat = humanSeat(record.config, userId)
  if (seat === null) return { ok: false, error: 'not-a-player' }
  return advance(record, rules, seat, request)
}

/** Execute one CPU action. Persist each result before calling again. */
export function applyNextCpuCommand<S, C, V, R>(
  record: MatchRecord<S, C>,
  rules: MatchRules<S, C, V, R>,
): MatchTransition<S, C> | null {
  if (!compatible(record.config, rules))
    return { ok: false, error: 'wrong-game' }
  if (rules.terminalResult(record.state) !== null) return null
  const active = rules.activeSeats(record.state)
  const seat = record.config.seats.find(
    (entry) => entry.kind === 'cpu' && active.includes(entry.id),
  )
  if (!seat) return null
  const legal = rules.legalActions(record.state, seat.id)
  if (!legal.length) return { ok: false, error: 'illegal-action' }
  const command = rules.cpuChoice(
    structuredClone(rules.playerView(record.state, seat.id)),
    structuredClone(legal),
  )
  return advance(record, rules, seat.id, {
    matchId: record.config.id,
    game: record.config.game,
    expectedRevision: record.revision,
    requestId: `cpu-${record.revision}`,
    command,
  })
}

/** Only this projection should reach a human client. */
export function matchPlayerView<S, C, V, R>(
  record: MatchRecord<S, C>,
  rules: MatchRules<S, C, V, R>,
  userId: number,
) {
  const seatId = humanSeat(record.config, userId)
  if (seatId === null || !compatible(record.config, rules)) return null
  const result = rules.terminalResult(record.state)
  const yourTurn =
    result === null && rules.activeSeats(record.state).includes(seatId)
  return {
    matchId: record.config.id,
    game: record.config.game,
    rulesVersion: record.config.rulesVersion,
    contentVersion: record.config.contentVersion,
    revision: record.revision,
    seatId,
    seats: record.config.seats.map(({ id, kind }) => ({ id, kind })),
    status: result !== null ? 'finished' : yourTurn ? 'your-turn' : 'waiting',
    board: structuredClone(rules.playerView(record.state, seatId)),
    legalActions: yourTurn
      ? structuredClone(rules.legalActions(record.state, seatId))
      : [],
    result: structuredClone(result),
  }
}

/** Replay stored canonical events; use only on trusted server records. */
export function replayMatch<S, C, V, R>(
  config: MatchConfig,
  rules: MatchRules<S, C, V, R>,
  events: readonly MatchEvent<C>[],
): MatchRecord<S, C> {
  let record = createMatch(config, rules)
  for (const event of events) {
    if (
      event.revision !== record.revision + 1 ||
      !config.seats.some((seat) => seat.id === event.seatId)
    )
      throw new Error('Invalid match history.')
    const next = advance(record, rules, event.seatId, {
      matchId: config.id,
      game: config.game,
      expectedRevision: record.revision,
      requestId: event.requestId,
      command: event.command,
    })
    if (!next.ok || next.duplicate) throw new Error('Invalid match history.')
    record = next.record
  }
  return record
}
