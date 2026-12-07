export type Skill = 'science' | 'diplomacy' | 'engineering' | 'nerve'
export type DestinationKind = 'planet' | 'casino' | 'other'
interface Card {
  id: string
  skill: Skill
}
export interface Captain extends Card {
  credits: number
}
export interface Recruit extends Card {
  cost: number
  strength: number
}
export interface Destination extends Card {
  kind: DestinationKind
  difficulty: number
  credits: number
  prestige: number
  hazardous?: boolean
}
export interface Attachment extends Card {
  cost: number
  bonus: number
}
export interface Alien {
  id: string
  clue: string
  trigger: DestinationKind
  prestige: number
}
export interface ExpeditionCatalog {
  captains: Captain[]
  crew: Recruit[]
  redshirts: Recruit[]
  planets: Destination[]
  casinos: Destination[]
  encounters: Destination[]
  aliens: Alien[]
  modules: Attachment[]
}
export interface ExpeditionConfig {
  seed: number
  seats: readonly { id: string }[]
}
export const ROUNDS = 6
export const MAX_SEATS = 5
export const MAX_MODULES = 2
export interface Couch {
  id: string
  captain: string | null
  capacity: number
  crew: { id: string; fatigue: number }[]
  modules: string[]
  credits: number
  prestige: number
  discoveries: number
  alien: string
  revealed: boolean
}
type DeckKey =
  'crew' | 'redshirts' | 'planets' | 'casinos' | 'encounters' | 'modules'
type Phase = 'draft' | 'encounter' | 'outfit' | 'finished'
interface Deck {
  row: string[]
  draw: string[]
}
export type ExpeditionCommand =
  | { type: 'captain' | 'recruit' | 'module'; card: string }
  | {
      type: 'encounter'
      card: string
      crew: string | null
      mode: 'normal' | 'safe' | 'wager'
    }
  | { type: 'expand' | 'rest' | 'pass' }
export interface ExpeditionState {
  rng: number
  round: number
  turn: number
  order: number[]
  phase: Phase
  couches: Couch[]
  captains: string[]
  decks: Record<DeckKey, Deck>
  last: {
    actor: string
    action: string
    card?: string
    roll?: number
    success?: boolean
    revealed?: string
  } | null
}
const widths: Record<DeckKey, number> = {
  crew: 3,
  redshirts: 2,
  planets: 2,
  casinos: 1,
  encounters: 2,
  modules: 3,
}
const keys = Object.keys(widths) as DeckKey[]
function random(state: ExpeditionState, limit: number): number {
  let n = state.rng
  n ^= n << 13
  n ^= n >>> 17
  n ^= n << 5
  state.rng = n >>> 0
  return state.rng % limit
}
function shuffle(state: ExpeditionState, ids: string[]): string[] {
  const result = [...ids]
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(state, i + 1)
    const value = result[i]!
    result[i] = result[j]!
    result[j] = value
  }
  return result
}
function find<T extends { id: string }>(cards: readonly T[], id: string): T {
  const item = cards.find((card) => card.id === id)
  if (!item) throw new Error('Unknown expedition card: ' + id)
  return item
}
function current(state: ExpeditionState) {
  return state.couches[state.order[state.turn] ?? -1]
}
function fill(state: ExpeditionState, key: DeckKey) {
  const deck = state.decks[key]
  while (deck.row.length < widths[key] && deck.draw.length)
    deck.row.push(deck.draw.shift()!)
}
function take(state: ExpeditionState, key: DeckKey, id: string) {
  state.decks[key].row = state.decks[key].row.filter((card) => card !== id)
  fill(state, key)
}
function commandKey(command: unknown): string | null {
  if (!command || typeof command !== 'object') return null
  const value = command as Record<string, unknown>
  const size = Object.keys(value).length
  if (
    value.type === 'captain' ||
    value.type === 'recruit' ||
    value.type === 'module'
  )
    return size === 2 && typeof value.card === 'string'
      ? JSON.stringify([value.type, value.card])
      : null
  if (value.type === 'encounter')
    return size === 4 &&
      typeof value.card === 'string' &&
      (value.crew === null || typeof value.crew === 'string') &&
      (value.mode === 'normal' ||
        value.mode === 'safe' ||
        value.mode === 'wager')
      ? JSON.stringify([value.type, value.card, value.crew, value.mode])
      : null
  if (value.type === 'expand' || value.type === 'rest' || value.type === 'pass')
    return size === 1 ? String(value.type) : null
  return null
}
function terminalResult(state: ExpeditionState) {
  if (state.phase !== 'finished') return null
  const scores = state.couches.map(({ id, prestige, discoveries }) => ({
    id,
    prestige,
    discoveries,
  }))
  scores.sort(
    (a, b) => b.prestige - a.prestige || b.discoveries - a.discoveries,
  )
  const best = scores[0]!
  return {
    scores,
    winners: scores
      .filter(
        (s) =>
          s.prestige === best.prestige && s.discoveries === best.discoveries,
      )
      .map((s) => s.id),
  }
}
export function expeditionRules(catalog: ExpeditionCatalog, expanded = false) {
  const expansionCost = (capacity: number) =>
    expanded ? 2 * capacity + 1 : 3 + capacity
  const data = structuredClone(catalog)
  const recruits = [...data.crew, ...data.redshirts]
  const destinations = [...data.planets, ...data.casinos, ...data.encounters]
  const ids = Object.values(data)
    .flat()
    .map((card) => card.id)
  const nonnegative = (n: number) => Number.isSafeInteger(n) && n >= 0
  if (
    new Set(ids).size !== ids.length ||
    ids.some((id) => !/^[a-z0-9-]+$/.test(id)) ||
    Object.values(data).some((cards) => !cards.length) ||
    data.captains.some((card) => !nonnegative(card.credits)) ||
    recruits.some(
      (card) => !nonnegative(card.cost) || !nonnegative(card.strength),
    ) ||
    destinations.some(
      (card) =>
        !nonnegative(card.credits) ||
        !nonnegative(card.prestige) ||
        !Number.isSafeInteger(card.difficulty) ||
        card.difficulty < 1,
    ) ||
    data.aliens.some((card) => !nonnegative(card.prestige)) ||
    data.modules.some(
      (card) => !nonnegative(card.cost) || !nonnegative(card.bonus),
    ) ||
    data.planets.some((card) => card.kind !== 'planet') ||
    data.casinos.some((card) => card.kind !== 'casino') ||
    data.encounters.some((card) => card.kind !== 'other')
  )
    throw new Error('Invalid expedition catalog.')

  function create(config: ExpeditionConfig): ExpeditionState {
    const seats = config.seats.map((seat) => seat.id)
    if (
      seats.length < 2 ||
      seats.length > 4 ||
      new Set(seats).size !== seats.length ||
      seats.some((id) => !id) ||
      !Number.isSafeInteger(config.seed) ||
      data.captains.length < seats.length ||
      data.aliens.length < seats.length
    )
      throw new Error('Invalid expedition configuration.')
    const state: ExpeditionState = {
      rng: config.seed >>> 0 || 0x6d2b79f5,
      round: 0,
      turn: 0,
      order: seats.map((_, i) => i),
      phase: 'draft',
      couches: [],
      captains: [],
      decks: {
        crew: { row: [], draw: [] },
        redshirts: { row: [], draw: [] },
        planets: { row: [], draw: [] },
        casinos: { row: [], draw: [] },
        encounters: { row: [], draw: [] },
        modules: { row: [], draw: [] },
      },
      last: null,
    }
    state.captains = shuffle(
      state,
      data.captains.map((card) => card.id),
    )
    const aliens = shuffle(
      state,
      data.aliens.map((card) => card.id),
    )
    state.couches = seats.map((id, i) => ({
      id,
      captain: null,
      capacity: 2,
      crew: [],
      modules: [],
      credits: 0,
      prestige: 0,
      discoveries: 0,
      alien: aliens[i]!,
      revealed: false,
    }))
    for (const key of keys) {
      state.decks[key].draw = shuffle(
        state,
        data[key].map((card) => card.id),
      )
      fill(state, key)
    }
    return state
  }
  function activeSeats(state: ExpeditionState): string[] {
    const couch = current(state)
    return state.phase !== 'finished' && couch ? [couch.id] : []
  }
  function legalActions(
    state: ExpeditionState,
    actor: string,
  ): ExpeditionCommand[] {
    const couch = current(state)
    if (!couch || couch.id !== actor || state.phase === 'finished') return []
    if (state.phase === 'draft')
      return state.captains.map((card) => ({ type: 'captain', card }))
    const actions: ExpeditionCommand[] = [{ type: 'pass' }]
    if (state.phase === 'encounter') {
      for (const card of [
        ...state.decks.planets.row,
        ...state.decks.casinos.row,
        ...state.decks.encounters.row,
      ]) {
        if (find(destinations, card).kind === 'casino') {
          actions.push({ type: 'encounter', card, crew: null, mode: 'safe' })
          if (couch.credits >= 2)
            actions.push({ type: 'encounter', card, crew: null, mode: 'wager' })
        } else {
          actions.push({ type: 'encounter', card, crew: null, mode: 'normal' })
          for (const member of couch.crew)
            if (member.fatigue < 2)
              actions.push({
                type: 'encounter',
                card,
                crew: member.id,
                mode: 'normal',
              })
        }
      }
      return actions
    }
    if (couch.crew.length < couch.capacity)
      for (const card of [
        ...state.decks.crew.row,
        ...state.decks.redshirts.row,
      ])
        if (find(recruits, card).cost <= couch.credits)
          actions.push({ type: 'recruit', card })
    if (
      couch.capacity < MAX_SEATS &&
      couch.credits >= expansionCost(couch.capacity)
    )
      actions.push({ type: 'expand' })
    if (couch.modules.length < MAX_MODULES)
      for (const card of state.decks.modules.row)
        if (find(data.modules, card).cost <= couch.credits)
          actions.push({ type: 'module', card })
    if (couch.crew.some((member) => member.fatigue > 0))
      actions.push({ type: 'rest' })
    return actions
  }
  function bonus(
    couch: Pick<Couch, 'captain' | 'modules'>,
    skill: Skill,
    crew: string | null,
  ) {
    let n =
      couch.captain && find(data.captains, couch.captain).skill === skill
        ? 1
        : 0
    if (crew && find(recruits, crew).skill === skill)
      n += find(recruits, crew).strength
    for (const id of couch.modules) {
      const module = find(data.modules, id)
      if (module.skill === skill) n += module.bonus
    }
    return n
  }
  function apply(
    previous: ExpeditionState,
    actor: string,
    command: ExpeditionCommand,
  ): ExpeditionState {
    const selected = legalActions(previous, actor).find(
      (action) => commandKey(action) === commandKey(command),
    )
    if (!selected) throw new Error('Illegal expedition command.')
    const state = structuredClone(previous)
    const couch = current(state)!
    const last: NonNullable<ExpeditionState['last']> = {
      actor,
      action: selected.type,
    }
    state.last = last
    if (selected.type === 'captain') {
      couch.captain = selected.card
      couch.credits = find(data.captains, selected.card).credits
      state.captains = state.captains.filter((id) => id !== selected.card)
      last.card = selected.card
      if (++state.turn === state.couches.length) {
        state.turn = 0
        state.round = 1
        state.phase = 'encounter'
      }
      return state
    }
    if (state.phase === 'encounter') {
      if (selected.type === 'encounter') {
        const target = find(destinations, selected.card)
        const roll = selected.mode === 'safe' ? 0 : random(state, 6) + 1
        const success =
          selected.mode === 'safe' ||
          (selected.mode === 'wager'
            ? roll >= 4
            : roll + bonus(couch, target.skill, selected.crew) >=
              target.difficulty)
        if (selected.mode === 'wager') couch.credits -= 2
        const member = couch.crew.find((entry) => entry.id === selected.crew)
        if (member)
          member.fatigue = Math.min(
            2,
            member.fatigue + (target.hazardous && !success ? 2 : 1),
          )
        last.card = target.id
        last.roll = roll
        last.success = success
        if (success) {
          couch.credits += selected.mode === 'wager' ? 4 : target.credits
          if (selected.mode !== 'safe') {
            couch.prestige += target.prestige
            couch.discoveries++
            const alien = find(data.aliens, couch.alien)
            if (!couch.revealed && alien.trigger === target.kind) {
              couch.revealed = true
              couch.prestige += alien.prestige
              last.revealed = alien.id
            }
          }
        }
        take(
          state,
          target.kind === 'planet'
            ? 'planets'
            : target.kind === 'casino'
              ? 'casinos'
              : 'encounters',
          target.id,
        )
      }
      state.phase = 'outfit'
      return state
    }
    if (selected.type === 'recruit') {
      const member = find(recruits, selected.card)
      couch.credits -= member.cost
      couch.crew.push({ id: member.id, fatigue: 0 })
      take(
        state,
        data.crew.some((card) => card.id === member.id) ? 'crew' : 'redshirts',
        member.id,
      )
      last.card = member.id
    } else if (selected.type === 'module') {
      const module = find(data.modules, selected.card)
      couch.credits -= module.cost
      couch.modules.push(module.id)
      take(state, 'modules', module.id)
      last.card = module.id
    } else if (selected.type === 'expand') {
      couch.credits -= expansionCost(couch.capacity)
      couch.capacity++
    } else if (selected.type === 'rest') {
      for (const member of couch.crew) member.fatigue = 0
    }
    if (++state.turn === state.couches.length) {
      state.turn = 0
      if (state.round === ROUNDS) {
        state.phase = 'finished'
        return state
      }
      state.round++
      state.order.push(state.order.shift()!)
    }
    state.phase = 'encounter'
    return state
  }
  function playerView(state: ExpeditionState, actor: string) {
    const viewer = state.couches.find((entry) => entry.id === actor)
    if (!viewer) throw new Error('Unknown expedition viewer.')
    return {
      viewer: actor,
      round: state.round,
      phase: state.phase,
      active: activeSeats(state)[0] ?? null,
      couches: state.couches.map((entry) => ({
        id: entry.id,
        captain: entry.captain,
        capacity: entry.capacity,
        crew: entry.crew.map((member) => ({ ...member })),
        modules: [...entry.modules],
        credits: entry.credits,
        prestige: entry.prestige,
        discoveries: entry.discoveries,
        revealedAlien: entry.revealed ? entry.alien : null,
      })),
      alienClue: viewer.revealed ? null : find(data.aliens, viewer.alien).clue,
      captains: [...state.captains],
      rows: Object.fromEntries(
        keys.map((key) => [key, [...state.decks[key].row]]),
      ),
      last: state.last ? { ...state.last } : null,
      result: terminalResult(state),
    }
  }
  function cpuChoice(
    view: ReturnType<typeof playerView>,
    legal: readonly ExpeditionCommand[],
    strategy: 'crew' | 'modules' | 'balanced' = 'balanced',
  ): ExpeditionCommand {
    const couch = view.couches.find((entry) => entry.id === view.viewer)!
    const estimate = (action: ExpeditionCommand): number => {
      if (action.type === 'captain')
        return find(data.captains, action.card).credits
      if (action.type === 'encounter') {
        const target = find(destinations, action.card)
        if (action.mode === 'safe') return target.credits * 0.6
        if (action.mode === 'wager') return target.prestige * 0.5
        const odds =
          Math.max(
            0,
            Math.min(
              6,
              7 + bonus(couch, target.skill, action.crew) - target.difficulty,
            ),
          ) / 6
        return (
          odds * (target.prestige + target.credits * 0.6) -
          (action.crew ? 0.15 : 0)
        )
      }
      if (action.type === 'recruit')
        return (
          (strategy === 'crew' ? 6 : 3) + find(recruits, action.card).strength
        )
      if (action.type === 'module')
        return (
          (strategy === 'modules' ? 6 : 3) +
          find(data.modules, action.card).bonus
        )
      if (action.type === 'expand')
        return couch.crew.length === couch.capacity &&
          view.round < (expanded ? ROUNDS - 1 : ROUNDS)
          ? strategy === 'crew'
            ? 9
            : 3
          : -1
      if (action.type === 'rest')
        return couch.crew.filter((entry) => entry.fatigue === 2).length * 3
      return 0
    }
    if (!legal.length) throw new Error('No legal CPU action.')
    return [...legal].sort((a, b) => estimate(b) - estimate(a))[0]!
  }
  return {
    game: 'game-of-captains',
    rulesVersion: expanded ? 'expedition-2' : 'expedition-1',
    contentVersion: 'prototype-1',
    create,
    activeSeats,
    legalActions,
    commandKey,
    apply,
    playerView,
    terminalResult,
    cpuChoice,
  }
}
