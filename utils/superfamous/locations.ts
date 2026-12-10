export const SF_ACTIVITY_BOARD = [
  {
    id: 'networking',
    title: 'Social Networking',
    stat: 'rizz',
    reward: 'npc',
    fourSeatCapacity: 2,
  },
  {
    id: 'villain',
    title: 'Fight the Villain',
    stat: 'strength',
    reward: 'villain',
    fourSeatCapacity: 2,
  },
  {
    id: 'patrol',
    title: 'Night Patrol',
    stat: 'agility',
    reward: 'patrol',
    fourSeatCapacity: 2,
  },
  {
    id: 'training',
    title: 'Training Montage',
    stat: 'guts',
    reward: 'training',
    fourSeatCapacity: 2,
  },
  {
    id: 'research',
    title: 'Research & Development',
    stat: 'mind',
    reward: 'gear',
    fourSeatCapacity: 1,
  },
  {
    id: 'unknown',
    title: 'Explore the Unknown',
    stat: 'occult',
    reward: 'unknown',
    fourSeatCapacity: 1,
  },
  {
    id: 'last-call',
    title: 'The Last Call',
    stat: 'guts',
    reward: 'last-call',
    fourSeatCapacity: 2,
  },
] as const

export type SfActivity = (typeof SF_ACTIVITY_BOARD)[number]
export type SfActivityId = SfActivity['id']
export type SfDraftStat = SfActivity['stat']
export type SfActivityReward = SfActivity['reward']
export type SfThreatStatus =
  'safe' | 'threatened' | 'occupied' | 'warning' | 'destroyed'

export const SF_THREAT_CLEAR = 2
export const SF_THREAT_BOUNTY = 1
export const SF_OCCUPIED_AT = 3
export const SF_COLLAPSE_AT = 5
export const SF_LAST_CALL_ARMOR = 2

export interface SfLocationThreat {
  count: number
  warned: boolean
  destroyed: boolean
}

export type SfThreatBoard = Record<SfActivityId, SfLocationThreat>

export function sfEmptyThreatBoard(): SfThreatBoard {
  return Object.fromEntries(
    SF_ACTIVITY_BOARD.map(({ id }) => [
      id,
      { count: 0, warned: false, destroyed: false },
    ]),
  ) as SfThreatBoard
}

export function sfActivity(id: SfActivityId): SfActivity {
  return SF_ACTIVITY_BOARD.find((activity) => activity.id === id)!
}

export function sfActivityCapacity(id: SfActivityId, seats: number): number {
  return seats === 4 ? sfActivity(id).fourSeatCapacity : 1
}

export function sfThreatStatus(threat: SfLocationThreat): SfThreatStatus {
  if (threat.destroyed) return 'destroyed'
  if (threat.warned) return 'warning'
  if (threat.count >= SF_OCCUPIED_AT) return 'occupied'
  return threat.count > 0 ? 'threatened' : 'safe'
}

export interface SfActivityEntry {
  seat: number
  tokens: number
  armor: number
  stat: number
  priority: number
  bypass: boolean
}

export type SfThreatCounter =
  | 'commit'
  | 'armor'
  | 'attribute'
  | 'solo'
  | 'clash'
  | 'backup'
  | 'precision'
  | 'unarmored'

export type SfThreatCounters = Partial<Record<SfActivityId, SfThreatCounter>>

// Headless comparisons only; omitted options retain the live board rules.
export interface SfBoardExperiment {
  capacityMode?: 'single' | 'double-four'
  neglectMode?: 'per-seat' | 'pool-two' | 'pool-per-seat' | 'pool-focus'
}

export const SF_COUNTER_TEXT: Record<SfThreatCounter, string> = {
  commit: 'winning clearer commits at least 2 tokens',
  armor: 'winning clearer commits Plot Armor',
  attribute: 'winning clearer has at least 2 in the location attribute',
  solo: 'only one valid visitor attends',
  clash: 'the location is contested',
  backup: 'at least two valid visitors attend',
  precision: 'winning clearer commits exactly 1 token',
  unarmored: 'winning clearer commits no Plot Armor',
}

function counterMatches(
  counter: SfThreatCounter,
  clearer: SfActivityEntry,
  visitors: number,
  contested: boolean,
): boolean {
  switch (counter) {
    case 'commit':
      return clearer.tokens >= 2
    case 'armor':
      return clearer.armor > 0
    case 'attribute':
      return clearer.stat >= 2
    case 'solo':
      return visitors === 1
    case 'clash':
      return contested
    case 'backup':
      return visitors >= 2
    case 'precision':
      return clearer.tokens === 1
    case 'unarmored':
      return clearer.armor === 0
  }
}

export interface SfActivityGrant {
  seat: number
  ordinary: boolean
  renown: number
  cleared: number
  armor: number
  draw: SfActivityReward | null
}

export interface SfActivityOutcome {
  id: SfActivityId
  capacity: number
  visited: boolean
  contested: boolean
  winners: number[]
  tied: number[]
  grants: SfActivityGrant[]
  threat: SfLocationThreat
}

// Scores and bypass permissions come from the authoritative match resolver,
// not from a client bid. The callback may use a seeded clash die and power
// modifiers. It is never invoked when everyone fits the activity's capacity.
export function sfResolveActivity(
  id: SfActivityId,
  threat: Readonly<SfLocationThreat>,
  seats: number,
  entries: readonly SfActivityEntry[],
  showdown: (entry: Readonly<SfActivityEntry>) => number,
  chooseBountyTie: (seats: readonly number[]) => number,
  counter?: SfThreatCounter,
  experiment: SfBoardExperiment = {},
  allocatedNeglect?: number,
): SfActivityOutcome {
  if (!Number.isInteger(seats) || seats < 2 || seats > 4)
    throw new Error('Invalid player count')
  const unique = new Set<number>()
  for (const entry of entries) {
    if (
      !Number.isInteger(entry.seat) ||
      entry.seat < 0 ||
      entry.seat >= seats ||
      unique.has(entry.seat) ||
      !Number.isInteger(entry.tokens) ||
      entry.tokens <= 0 ||
      !Number.isInteger(entry.armor) ||
      entry.armor < 0 ||
      !Number.isFinite(entry.stat) ||
      !Number.isFinite(entry.priority)
    )
      throw new Error('Invalid or duplicate activity entry')
    unique.add(entry.seat)
  }
  const capacity =
    experiment.capacityMode === 'single'
      ? 1
      : experiment.capacityMode === 'double-four' && seats === 4
        ? 2
        : sfActivityCapacity(id, seats)
  const valid = entries.filter((entry) => !threat.destroyed || entry.bypass)
  const contested = valid.length > capacity
  const scored = valid.map((entry) => ({
    entry,
    score: contested ? showdown(entry) : 0,
  }))
  if (scored.some(({ score }) => !Number.isFinite(score)))
    throw new Error('Invalid showdown score')
  scored.sort(
    (a, b) => b.score - a.score || b.entry.priority - a.entry.priority,
  )
  const winners: number[] = []
  const tied: number[] = []
  if (!contested) winners.push(...valid.map(({ seat }) => seat))
  else {
    for (let at = 0; at < scored.length && winners.length < capacity;) {
      const first = scored[at]!
      let end = at + 1
      while (
        end < scored.length &&
        scored[end]!.score === first.score &&
        scored[end]!.entry.priority === first.entry.priority
      )
        end += 1
      const group = scored.slice(at, end).map(({ entry }) => entry.seat)
      if (group.length > capacity - winners.length) {
        tied.push(...group)
        break
      }
      winners.push(...group)
      at = end
    }
  }

  // Only the top successful non-bypassing visitor can clear the shared
  // threat. If two visitors fit without a duel, committed tokens then stat
  // decide the bounty, with a seeded fair tie-break for identical bids.
  const clearers = valid.filter(
    (entry) => winners.includes(entry.seat) && !entry.bypass,
  )
  let clearer: number | null = null
  if (!threat.destroyed && threat.count > 0 && clearers.length) {
    const first = contested ? scored[0]?.entry : undefined
    if (first && clearers.some((entry) => entry.seat === first.seat)) {
      const top = scored
        .filter(
          (item) =>
            item.score === scored[0]!.score &&
            item.entry.priority === first.priority &&
            clearers.some((entry) => entry.seat === item.entry.seat),
        )
        .map(({ entry }) => entry.seat)
      clearer =
        top.length === 1
          ? top[0]!
          : chooseBountyTie([...top].sort((a, b) => a - b))
      if (!top.includes(clearer)) throw new Error('Invalid bounty tie-break')
    } else {
      const ordered = [...clearers].sort(
        (a, b) => b.tokens - a.tokens || b.stat - a.stat,
      )
      const top = ordered
        .filter(
          (entry) =>
            entry.tokens === ordered[0]!.tokens &&
            entry.stat === ordered[0]!.stat,
        )
        .map(({ seat }) => seat)
        .sort((a, b) => a - b)
      clearer = top.length === 1 ? top[0]! : chooseBountyTie(top)
      if (!top.includes(clearer)) throw new Error('Invalid bounty tie-break')
    }
  }
  const winner = clearers.find((entry) => entry.seat === clearer)
  const bonus =
    counter &&
    winner &&
    counterMatches(counter, winner, valid.length, contested)
      ? 1
      : 0
  const cleared =
    clearer === null ? 0 : Math.min(SF_THREAT_CLEAR + bonus, threat.count)
  const remaining = threat.count - cleared
  const grants = winners.map((seat): SfActivityGrant => {
    const entry = valid.find((candidate) => candidate.seat === seat)!
    const ordinary =
      entry.bypass || (!threat.destroyed && remaining < SF_OCCUPIED_AT)
    const bounty = seat === clearer && cleared > 0
    return {
      seat,
      ordinary,
      renown: bounty ? SF_THREAT_BOUNTY : 0,
      cleared: bounty ? cleared : 0,
      armor: ordinary && id === 'last-call' ? SF_LAST_CALL_ARMOR : 0,
      draw: ordinary ? sfActivity(id).reward : null,
    }
  })

  // All public state changes occur at the boundary. A destroyed lane
  // recovers after its one unavailable round, and never accumulates more.
  let next: SfLocationThreat
  if (threat.destroyed) {
    next = { count: SF_OCCUPIED_AT - 1, warned: false, destroyed: false }
  } else {
    const count = Math.min(
      SF_COLLAPSE_AT,
      remaining +
        (allocatedNeglect ??
          (experiment.neglectMode === 'per-seat'
            ? seats - valid.length
            : valid.length === 0
              ? 1
              : 0)),
    )
    const collapse =
      id !== 'villain' && count >= SF_COLLAPSE_AT && threat.warned
    next = {
      count,
      warned: count >= SF_COLLAPSE_AT && !collapse,
      destroyed: collapse,
    }
  }
  return {
    id,
    capacity,
    visited: valid.length > 0,
    contested,
    winners,
    tied,
    grants,
    threat: next,
  }
}

export function sfResolveActivityBoard(
  board: Readonly<SfThreatBoard>,
  seats: number,
  entries: Readonly<Partial<Record<SfActivityId, readonly SfActivityEntry[]>>>,
  showdown: (activity: SfActivity, entry: Readonly<SfActivityEntry>) => number,
  chooseBountyTie: (seats: readonly number[]) => number,
  counters: SfThreatCounters = {},
  experiment: SfBoardExperiment = {},
  round = 1,
): { outcomes: SfActivityOutcome[]; next: SfThreatBoard } {
  // Allocate a fixed pool only to unvisited, available lanes. Rotate ties
  // by round so the board order does not confer a permanent preference.
  const poolMode = experiment.neglectMode
  const pool =
    poolMode === 'pool-two'
      ? 2
      : poolMode === 'pool-per-seat' || poolMode === 'pool-focus'
        ? seats
        : null
  const allocation: Partial<Record<SfActivityId, number>> = {}
  if (pool !== null) {
    const neglected = SF_ACTIVITY_BOARD.filter(
      ({ id }) => !board[id].destroyed && !entries[id]?.length,
    ).map(({ id }) => id)
    const order = SF_ACTIVITY_BOARD.map(({ id }) => id)
    const rotation = (id: SfActivityId) =>
      (order.indexOf(id) + order.length - ((round - 1) % order.length)) %
      order.length
    for (let token = 0; token < pool; token++) {
      const eligible = neglected.filter(
        (id) => board[id].count + (allocation[id] ?? 0) < SF_COLLAPSE_AT,
      )
      if (!eligible.length) break
      eligible.sort((a, b) => {
        const difference =
          board[a].count +
          (allocation[a] ?? 0) -
          board[b].count -
          (allocation[b] ?? 0)
        return (
          (poolMode === 'pool-focus' ? -difference : difference) ||
          rotation(a) - rotation(b)
        )
      })
      const target = eligible[0]!
      allocation[target] = (allocation[target] ?? 0) + 1
    }
  }
  const outcomes = SF_ACTIVITY_BOARD.map((activity) =>
    sfResolveActivity(
      activity.id,
      board[activity.id],
      seats,
      entries[activity.id] ?? [],
      (entry) => showdown(activity, entry),
      chooseBountyTie,
      counters[activity.id],
      experiment,
      pool === null ? undefined : (allocation[activity.id] ?? 0),
    ),
  )
  const next = Object.fromEntries(
    outcomes.map((outcome) => [outcome.id, outcome.threat]),
  ) as SfThreatBoard
  return { outcomes, next }
}
