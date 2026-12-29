// The whole of Bog Witch, and nothing that can draw it. A match is plain JSON,
// a move is plain JSON, and what happened comes back as a list of events that a
// screen, a headset or a sound engine can act out in its own time.
import { CARDS, cardOf } from './cards'
import type { PayingWith } from './pouch'
import {
  emptyPouch,
  minus,
  payment,
  pouchSize,
  takeMostPlentiful,
} from './pouch'
import { nextRandom, shuffled } from './random'
import type {
  BasicIngredient,
  BogCard,
  BogCount,
  BogEvent,
  DraftCard,
  FamiliarEffect,
  Ingredient,
  Mark,
  MatchState,
  Move,
  RenownReason,
  Rules,
  Witch,
} from './types'
import { INGREDIENTS } from './types'

export const BOG: Readonly<BogCount> = {
  mushroom: 12,
  toad: 10,
  bogweed: 10,
  bone: 8,
  wisp: 5,
  curse: 15,
}

export const RULES: Readonly<Rules> = {
  nights: 6,
  marketExtra: 2,
  curseLimit: 3,
  stewSize: 2,
  hexRenown: 2,
  familiarLimit: 3,
  lantern: 'rotate',
  pityWisps: 1,
  sabbathTimes: 2,
  familiarRenown: 2,
}

export const BOG_KINDS: readonly BogCard[] = [...INGREDIENTS, 'curse']

export interface MatchSetup {
  seed: number
  names: string[]
  rules?: Partial<Rules>
}

function newWitch(seat: number, name: string): Witch {
  return {
    seat,
    name,
    renown: 0,
    familiars: [],
    hexes: [],
    potions: [],
    brewed: [],
    spentFamiliars: [],
    pouch: emptyPouch(),
    drawn: [],
    curses: 0,
    status: 'out',
    banked: 0,
    keptAt: 0,
    peeked: false,
    hasDrawnIngredient: false,
    doubled: [],
    marks: [],
    nextMarks: [],
    curseGoesTo: null,
    nextCurseGoesTo: null,
    hexedTonight: false,
    record: {
      bursts: 0,
      hexesPlayed: 0,
      hexNights: 0,
      twoCurseStreak: 0,
      bestTwoCurseStreak: 0,
      bestHarvest: 0,
      lastBeforeFinalNight: false,
    },
  }
}

export function createMatch(setup: MatchSetup): {
  state: MatchState
  events: BogEvent[]
} {
  if (setup.names.length < 2 || setup.names.length > 4)
    throw new Error('Bog Witch is for two to four witches')
  const deck = BOG_KINDS.flatMap((kind) =>
    Array.from({ length: BOG[kind] }, () => kind),
  )
  const bog = shuffled(deck, setup.seed | 0)
  const grimoire = shuffled(
    CARDS.map((card) => card.id),
    bog.memory,
  )
  const first = nextRandom(grimoire.memory)
  const count = setup.names.length
  const state: MatchState = {
    version: 1,
    seed: setup.seed | 0,
    random: first.memory,
    rules: { ...RULES, ...setup.rules },
    night: 0,
    phase: 'forage',
    turn: 0,
    lantern: Math.floor(first.value * count),
    witches: setup.names.map((name, seat) => newWitch(seat, name)),
    bog: bog.items,
    discard: [],
    market: [],
    grimoire: grimoire.items,
    sunk: [],
    keptOrder: [],
    draftOrder: [],
    passed: [],
    bewitchOrder: [],
    peek: null,
    winners: [],
    moves: 0,
  }
  const events: BogEvent[] = []
  beginNight(state, events)
  return { state, events }
}

export function witchAt(
  state: Pick<MatchState, 'witches'>,
  seat: number,
): Witch {
  const witch = state.witches[seat]
  if (!witch) throw new Error(`No witch in seat ${seat}`)
  return witch
}

type EffectOf<K extends FamiliarEffect['kind']> = Extract<
  FamiliarEffect,
  { kind: K }
>

export interface AwakeFamiliar<K extends FamiliarEffect['kind']> {
  id: string
  effect: EffectOf<K>
}

type HasFamiliars = Pick<Witch, 'familiars' | 'marks' | 'spentFamiliars'>

export function awake<K extends FamiliarEffect['kind']>(
  witch: HasFamiliars,
  kind: K,
): AwakeFamiliar<K>[] {
  if (witch.marks.includes('familiarsRest')) return []
  const found: AwakeFamiliar<K>[] = []
  for (const id of witch.familiars) {
    const card = cardOf(id)
    if (card.category === 'familiar' && card.effect.kind === kind)
      found.push({ id, effect: card.effect as EffectOf<K> })
  }
  return found
}

export function payingWith(witch: HasFamiliars, card: DraftCard): PayingWith {
  return {
    toadsAreWild: awake(witch, 'toadsAreWild').length > 0,
    less:
      card.category === 'potion'
        ? awake(witch, 'cheapPotions').reduce(
            (sum, familiar) => sum + familiar.effect.less,
            0,
          )
        : 0,
  }
}

function gain(
  state: MatchState,
  events: BogEvent[],
  seat: number,
  amount: number,
  reason: RenownReason,
  card?: string,
): number {
  const witch = witchAt(state, seat)
  const before = witch.renown
  witch.renown = Math.max(0, before + amount)
  const changed = witch.renown - before
  if (changed !== 0)
    events.push({
      type: 'renown',
      seat,
      amount: changed,
      total: witch.renown,
      reason,
      ...(card ? { card } : {}),
    })
  return changed
}

function seatsFrom(state: MatchState, start: number): number[] {
  const count = state.witches.length
  return Array.from({ length: count }, (_, step) => (start + step) % count)
}

function beginNight(state: MatchState, events: BogEvent[]): void {
  state.sunk.push(...state.market)
  state.night += 1
  if (state.night > 1) {
    const next = (state.lantern + 1) % state.witches.length
    state.lantern = next
    if (state.rules.lantern === 'trailing')
      for (const seat of seatsFrom(state, next))
        if (witchAt(state, seat).renown < witchAt(state, state.lantern).renown)
          state.lantern = seat
  }
  const lowest = Math.min(...state.witches.map((witch) => witch.renown))
  for (const witch of state.witches) {
    state.discard.push(...witch.drawn)
    witch.drawn = []
    witch.pouch = emptyPouch()
    witch.marks = witch.nextMarks
    witch.nextMarks = []
    witch.curseGoesTo = witch.nextCurseGoesTo
    witch.nextCurseGoesTo = null
    witch.curses = witch.marks.includes('startCursed') ? 1 : 0
    witch.status = 'foraging'
    witch.banked = 0
    witch.keptAt = 0
    witch.peeked = false
    witch.hasDrawnIngredient = false
    witch.doubled = []
    witch.hexedTonight = false
    if (state.night === state.rules.nights)
      witch.record.lastBeforeFinalNight = witch.renown === lowest
  }
  const size = state.witches.length + state.rules.marketExtra
  state.market = state.grimoire.splice(0, size)
  state.phase = 'forage'
  state.turn = state.lantern
  state.keptOrder = []
  state.draftOrder = []
  state.passed = []
  state.bewitchOrder = []
  state.peek = null
  events.push({
    type: 'night',
    night: state.night,
    market: [...state.market],
    lantern: state.lantern,
  })
  if (state.night > 1 && state.rules.pityWisps > 0)
    for (const witch of state.witches)
      if (witch.renown === lowest) {
        witch.pouch.wisp += state.rules.pityWisps
        events.push({
          type: 'pity',
          seat: witch.seat,
          count: state.rules.pityWisps,
        })
      }
  for (const witch of state.witches)
    for (const familiar of awake(witch, 'startWith')) {
      witch.pouch[familiar.effect.ingredient] += familiar.effect.count
      events.push({
        type: 'extra',
        seat: witch.seat,
        card: familiar.effect.ingredient,
        familiar: familiar.id,
      })
    }
}

function refillBog(state: MatchState, events: BogEvent[]): void {
  if (state.bog.length > 0 || state.discard.length === 0) return
  const mixed = shuffled(state.discard, state.random)
  state.bog = mixed.items
  state.random = mixed.memory
  state.discard = []
  events.push({ type: 'reshuffle' })
}

function takeMark(witch: Witch, mark: Mark): boolean {
  const index = witch.marks.indexOf(mark)
  if (index < 0) return false
  witch.marks.splice(index, 1)
  return true
}

function harvestIngredient(
  witch: Witch,
  card: Ingredient,
  events: BogEvent[],
): void {
  if (takeMark(witch, 'loseFirst')) {
    events.push({
      type: 'lost',
      seat: witch.seat,
      cards: [card],
      hex: 'the-inconvenient-boot',
    })
    return
  }
  witch.pouch[card] += 1
  if (card === 'wisp') return
  const basic: BasicIngredient = card
  if (witch.doubled.includes(basic)) return
  for (const familiar of awake(witch, 'firstCountsTwice'))
    if (familiar.effect.ingredient === basic) {
      witch.doubled.push(basic)
      witch.pouch[basic] += 1
      events.push({
        type: 'extra',
        seat: witch.seat,
        card: basic,
        familiar: familiar.id,
      })
    }
}

function drawFor(state: MatchState, events: BogEvent[], witch: Witch): void {
  refillBog(state, events)
  const card = state.bog.pop()
  if (!card) return
  state.peek = null
  witch.drawn.push(card)
  events.push({
    type: 'draw',
    seat: witch.seat,
    card,
    count: witch.drawn.length,
  })
  if (card !== 'curse') {
    harvestIngredient(witch, card, events)
    refillBog(state, events)
    return
  }
  if (witch.curseGoesTo !== null) {
    const target = witchAt(state, witch.curseGoesTo)
    witch.curseGoesTo = null
    const landed =
      target.status === 'foraging' && target.curses + 1 < state.rules.curseLimit
    if (landed) target.curses += 1
    events.push({
      type: 'cursePassed',
      seat: witch.seat,
      target: target.seat,
      landed,
    })
    refillBog(state, events)
    return
  }
  witch.curses += 1
  events.push({ type: 'curse', seat: witch.seat, curses: witch.curses })
  if (witch.curses >= state.rules.curseLimit) bogburst(state, events, witch)
  refillBog(state, events)
}

function bogburst(state: MatchState, events: BogEvent[], witch: Witch): void {
  const haul = pouchSize(witch.pouch)
  const savior = awake(witch, 'nineLives').find(
    (familiar) => !witch.spentFamiliars.includes(familiar.id),
  )
  if (savior) {
    witch.spentFamiliars.push(savior.id)
    const lost = Math.floor(haul / 2)
    witch.pouch = minus(witch.pouch, takeMostPlentiful(witch.pouch, lost))
    events.push({
      type: 'burst',
      seat: witch.seat,
      lost,
      saved: haul - lost,
    })
    gain(state, events, witch.seat, savior.effect.renown, 'familiar', savior.id)
    settleHarvest(state, events, witch)
  } else {
    witch.pouch = emptyPouch()
    witch.status = 'burst'
    witch.record.twoCurseStreak = 0
    events.push({ type: 'burst', seat: witch.seat, lost: haul, saved: 0 })
  }
  witch.record.bursts += 1
  for (const rival of state.witches)
    if (rival.seat !== witch.seat)
      for (const familiar of awake(rival, 'gloat'))
        gain(
          state,
          events,
          rival.seat,
          familiar.effect.renown,
          'familiar',
          familiar.id,
        )
}

function settleHarvest(
  state: MatchState,
  events: BogEvent[],
  witch: Witch,
): void {
  if (takeMark(witch, 'spill')) {
    const spilled = takeMostPlentiful(witch.pouch, hexSize('butterfingers'))
    witch.pouch = minus(witch.pouch, spilled)
    events.push({
      type: 'lost',
      seat: witch.seat,
      cards: INGREDIENTS.flatMap((kind) =>
        Array.from({ length: spilled[kind] }, () => kind),
      ),
      hex: 'butterfingers',
    })
  }
  witch.status = 'kept'
  witch.banked = pouchSize(witch.pouch)
  witch.keptAt = witch.drawn.length
  state.keptOrder.push(witch.seat)
  const record = witch.record
  record.bestHarvest = Math.max(record.bestHarvest, witch.banked)
  record.twoCurseStreak = witch.curses === 2 ? record.twoCurseStreak + 1 : 0
  record.bestTwoCurseStreak = Math.max(
    record.bestTwoCurseStreak,
    record.twoCurseStreak,
  )
  events.push({
    type: 'keep',
    seat: witch.seat,
    harvest: witch.banked,
    curses: witch.curses,
  })
  for (const familiar of awake(witch, 'toadChoir')) {
    const singing = Math.min(
      witch.pouch.toad * familiar.effect.each,
      familiar.effect.most,
    )
    gain(state, events, witch.seat, singing, 'familiar', familiar.id)
  }
  if (witch.curses === 2)
    for (const familiar of awake(witch, 'daring'))
      gain(
        state,
        events,
        witch.seat,
        familiar.effect.renown,
        'familiar',
        familiar.id,
      )
}

function keepFor(state: MatchState, events: BogEvent[], witch: Witch): void {
  if (takeMark(witch, 'oneMore') && state.bog.length > 0) {
    events.push({ type: 'insist', seat: witch.seat })
    drawFor(state, events, witch)
    if (witch.status !== 'foraging') return
  }
  settleHarvest(state, events, witch)
}

function afterForage(state: MatchState, events: BogEvent[]): void {
  const next = seatsFrom(state, state.turn + 1).find(
    (seat) => witchAt(state, seat).status === 'foraging',
  )
  if (next !== undefined) {
    state.turn = next
    return
  }
  const isLate = (seat: number) =>
    witchAt(state, seat).marks.includes('draftLast')
  state.draftOrder = [
    ...state.keptOrder.filter((seat) => !isLate(seat)),
    ...state.keptOrder.filter(isLate),
  ]
  state.phase = 'draft'
  state.peek = null
  events.push({ type: 'phase', phase: 'draft' })
  settleDraft(state, events, 0)
}

/** The part of a match that everybody at the table can see. */
export type OpenTable = Pick<
  MatchState,
  'phase' | 'turn' | 'market' | 'witches' | 'rules'
> & { bogSize: number }

export function claimable(
  state: Pick<MatchState, 'market' | 'witches'>,
  seat: number,
): string[] {
  const witch = witchAt(state, seat)
  return state.market.filter((id) => {
    const card = cardOf(id)
    return payment(witch.pouch, card.cost, payingWith(witch, card)) !== null
  })
}

function settleDraft(
  state: MatchState,
  events: BogEvent[],
  from: number,
): void {
  const order = state.draftOrder
  for (let step = 0; step < order.length; step += 1) {
    const seat = order[(from + step) % order.length] as number
    if (state.passed.includes(seat)) continue
    if (claimable(state, seat).length > 0) {
      state.turn = seat
      return
    }
    state.passed.push(seat)
  }
  beginBewitching(state, events)
}

function claim(
  state: MatchState,
  events: BogEvent[],
  witch: Witch,
  move: Extract<Move, { type: 'claim' }>,
): void {
  const card = cardOf(move.card)
  const paid = payment(witch.pouch, card.cost, payingWith(witch, card))
  if (!paid) throw new Error('That card costs more than this harvest')
  witch.pouch = minus(witch.pouch, paid)
  state.market.splice(state.market.indexOf(card.id), 1)
  if (card.category === 'familiar') {
    if (move.release)
      witch.familiars = witch.familiars.filter((id) => id !== move.release)
    witch.familiars.push(card.id)
  } else if (card.category === 'potion') witch.potions.push(card.id)
  else witch.hexes.push(card.id)
  events.push({
    type: 'claim',
    seat: witch.seat,
    card: card.id,
    paid,
    ...(move.release ? { release: move.release } : {}),
  })
  settleDraft(state, events, state.draftOrder.indexOf(witch.seat) + 1)
}

function beginBewitching(state: MatchState, events: BogEvent[]): void {
  state.phase = 'bewitch'
  events.push({ type: 'phase', phase: 'bewitch' })
  state.bewitchOrder = [
    ...state.draftOrder,
    ...seatsFrom(state, state.lantern).filter(
      (seat) => !state.draftOrder.includes(seat),
    ),
  ]
  for (const seat of state.bewitchOrder)
    brew(state, events, witchAt(state, seat))
  nextBewitcher(state, events)
}

export function potionWorth(
  state: Pick<MatchState, 'witches' | 'night' | 'keptOrder'>,
  seat: number,
  id: string,
): number {
  const card = cardOf(id)
  const witch = state.witches[seat]
  if (card.category !== 'potion' || !witch) return 0
  const effect = card.effect
  switch (effect.kind) {
    case 'plain':
    case 'fromEachRival':
      return effect.renown
    case 'withTwoCurses':
      return effect.renown + (witch.curses === 2 ? effect.bonus : 0)
    case 'ifTrailing':
      return (
        effect.renown +
        (state.witches.every((rival) => rival.renown >= witch.renown)
          ? effect.bonus
          : 0)
      )
    case 'perNight':
      return effect.renown + state.night
    case 'perFamiliar':
      return effect.renown + effect.each * witch.familiars.length
    case 'ifStoppedFirst':
      return effect.renown + (state.keptOrder[0] === seat ? effect.bonus : 0)
    case 'perBanked':
      return Math.min(effect.most, effect.renown * witch.banked)
  }
}

function brew(state: MatchState, events: BogEvent[], witch: Witch): void {
  const times =
    state.night === state.rules.nights ? state.rules.sabbathTimes : 1
  for (const id of witch.potions.splice(0)) {
    const card = cardOf(id)
    const spoiled = takeMark(witch, 'weakPotion')
      ? hexSize('something-in-the-pot')
      : 0
    const worth = Math.max(0, potionWorth(state, witch.seat, id) - spoiled)
    witch.brewed.push(id)
    gain(state, events, witch.seat, worth * times, 'potion', id)
    if (card.category === 'potion' && card.effect.kind === 'fromEachRival')
      for (const rival of state.witches)
        if (rival.seat !== witch.seat) {
          const taken = -gain(
            state,
            events,
            rival.seat,
            -card.effect.each,
            'argument',
            id,
          )
          gain(state, events, witch.seat, taken, 'argument', id)
        }
  }
  const leftovers = pouchSize(witch.pouch)
  const richer = awake(witch, 'richStew').reduce(
    (sum, newt) => sum + newt.effect.renown,
    0,
  )
  const stew =
    leftovers > 0 ? Math.floor(leftovers / state.rules.stewSize) + richer : 0
  witch.pouch = emptyPouch()
  gain(state, events, witch.seat, stew * times, 'stew')
}

function hexSize(id: string): number {
  const effect = cardOf(id).effect
  if (effect.kind === 'weakPotion') return effect.less
  return effect.kind === 'spill' ? effect.count : 0
}

export function hexTargets(
  state: Pick<MatchState, 'witches'>,
  seat: number,
  id: string,
): number[] {
  const card = cardOf(id)
  const witch = state.witches[seat]
  if (!witch || card.category !== 'hex') return []
  return state.witches
    .filter(
      (rival) =>
        rival.seat !== seat &&
        !rival.hexedTonight &&
        (card.effect.kind !== 'humble' || rival.renown > witch.renown),
    )
    .map((rival) => rival.seat)
}

function nextBewitcher(state: MatchState, events: BogEvent[]): void {
  while (state.bewitchOrder.length > 0) {
    const seat = state.bewitchOrder.shift() as number
    const witch = witchAt(state, seat)
    if (witch.hexes.some((id) => hexTargets(state, seat, id).length > 0)) {
      state.turn = seat
      return
    }
  }
  if (state.night >= state.rules.nights) finish(state, events)
  else beginNight(state, events)
}

function playHex(
  state: MatchState,
  events: BogEvent[],
  witch: Witch,
  move: Extract<Move, { type: 'hex' }>,
): void {
  const card = cardOf(move.card)
  if (card.category !== 'hex') throw new Error('That is not a hex')
  const target = witchAt(state, move.target)
  const armor = awake(target, 'hexProof')[0]
  witch.hexes.splice(witch.hexes.indexOf(card.id), 1)
  witch.record.hexesPlayed += 1
  witch.record.hexNights += 1
  target.hexedTonight = true
  events.push({
    type: 'hex',
    seat: witch.seat,
    card: card.id,
    target: target.seat,
    blocked: Boolean(armor),
  })
  gain(state, events, witch.seat, state.rules.hexRenown, 'hex', card.id)
  for (const cat of awake(witch, 'petAndPetty'))
    gain(state, events, witch.seat, cat.effect.renown, 'familiar', cat.id)
  if (armor) {
    gain(state, events, target.seat, armor.effect.renown, 'familiar', armor.id)
    return
  }
  const effect = card.effect
  if (effect.kind === 'steal') {
    const taken = -gain(
      state,
      events,
      target.seat,
      -effect.renown,
      'stolen',
      card.id,
    )
    gain(state, events, witch.seat, taken, 'hex', card.id)
  } else if (effect.kind === 'humble')
    gain(state, events, target.seat, -effect.renown, 'stolen', card.id)
  else if (effect.kind === 'handOverCurse') witch.nextCurseGoesTo = target.seat
  else target.nextMarks.push(effect.kind)
}

function finish(state: MatchState, events: BogEvent[]): void {
  state.phase = 'over'
  for (const witch of state.witches)
    gain(
      state,
      events,
      witch.seat,
      witch.familiars.length * state.rules.familiarRenown,
      'company',
    )
  const best = Math.max(...state.witches.map((witch) => witch.renown))
  const leaders = state.witches.filter((witch) => witch.renown === best)
  const company = Math.max(...leaders.map((witch) => witch.familiars.length))
  state.winners = leaders
    .filter((witch) => witch.familiars.length === company)
    .map((witch) => witch.seat)
  events.push({ type: 'phase', phase: 'over' })
  events.push({ type: 'over', winners: [...state.winners] })
}

export function openTable(state: MatchState): OpenTable {
  const { phase, turn, market, witches, rules, bog } = state
  return { phase, turn, market, witches, rules, bogSize: bog.length }
}

export function legalMoves(state: OpenTable, seat: number): Move[] {
  if (state.phase === 'over' || state.turn !== seat) return []
  const witch = witchAt(state, seat)
  if (state.phase === 'forage') {
    const moves: Move[] = []
    if (state.bogSize > 0) moves.push({ type: 'draw' })
    if (witch.drawn.length > 0 || state.bogSize === 0)
      moves.push({ type: 'keep' })
    if (!witch.peeked && state.bogSize > 0 && awake(witch, 'peek').length > 0)
      moves.push({ type: 'peek' })
    return moves
  }
  if (state.phase === 'draft') {
    const full = witch.familiars.length >= state.rules.familiarLimit
    const claims = claimable(state, seat).flatMap((card): Move[] =>
      full && cardOf(card).category === 'familiar'
        ? witch.familiars.map((release) => ({ type: 'claim', card, release }))
        : [{ type: 'claim', card }],
    )
    return [...claims, { type: 'pass' }]
  }
  return [
    ...witch.hexes.flatMap((card): Move[] =>
      hexTargets(state, seat, card).map((target) => ({
        type: 'hex',
        card,
        target,
      })),
    ),
    { type: 'rest' },
  ]
}

function sameMove(a: Move, b: Move): boolean {
  if (a.type !== b.type) return false
  if (a.type === 'claim' && b.type === 'claim')
    return a.card === b.card && a.release === b.release
  if (a.type === 'hex' && b.type === 'hex')
    return a.card === b.card && a.target === b.target
  return true
}

/** Changes the state it is given. Pages and servers want `applyMove`. */
export function playMove(
  state: MatchState,
  seat: number,
  move: Move,
): BogEvent[] {
  if (
    !legalMoves(openTable(state), seat).some((legal) => sameMove(legal, move))
  )
    throw new Error(`Seat ${seat} can't do that now`)
  const events: BogEvent[] = []
  const witch = witchAt(state, seat)
  state.moves += 1
  switch (move.type) {
    case 'draw':
      drawFor(state, events, witch)
      afterForage(state, events)
      break
    case 'keep':
      keepFor(state, events, witch)
      afterForage(state, events)
      break
    case 'peek':
      witch.peeked = true
      state.peek = { seat, card: state.bog[state.bog.length - 1] as BogCard }
      events.push({ type: 'peek', seat })
      break
    case 'claim':
      claim(state, events, witch, move)
      break
    case 'pass':
      state.passed.push(seat)
      events.push({ type: 'pass', seat })
      settleDraft(state, events, state.draftOrder.indexOf(seat) + 1)
      break
    case 'hex':
      playHex(state, events, witch, move)
      nextBewitcher(state, events)
      break
    case 'rest':
      nextBewitcher(state, events)
      break
  }
  return events
}

export function applyMove(
  state: MatchState,
  seat: number,
  move: Move,
): { state: MatchState; events: BogEvent[] } {
  const next = JSON.parse(JSON.stringify(state)) as MatchState
  const events = playMove(next, seat, move)
  return { state: next, events }
}
