// Five witches who play the same game as everybody else. They are handed a
// seat's view, so they know what a person sitting there would know. What makes
// them different is taste and nerve; what makes them better is how carefully
// they think. Nothing here touches the bog.
import { cardOf } from './cards'
import {
  awake,
  BOG,
  BOG_KINDS,
  hexTargets,
  legalMoves,
  payingWith,
  witchAt,
} from './engine'
import { minus, payment, pouchSize } from './pouch'
import type { BogCard, Category, DraftCard, Move, Pouch, Witch } from './types'
import { INGREDIENTS } from './types'
import type { MatchView } from './view'
import { leftInBog } from './view'

export type Skill = 'damp' | 'murky' | 'drowned'

export interface Temperament {
  id: string
  name: string
  line: string
  /** Over 1 she draws when the odds say stop, under 1 she stops early. */
  nerve: number
  taste: Record<Category, number>
  /** Extra liking for a familiar once she already has some. */
  collects: number
  /** Counts the cards that are left, whatever the difficulty. */
  counts: boolean
  /** Gets bolder when behind and calmer when ahead. */
  adapts: boolean
}

export const CPU_WITCHES: readonly Temperament[] = [
  {
    id: 'granny-rot',
    name: 'Granny Rot',
    line: 'Cautious. Takes the sure thing and tells you so.',
    nerve: 0.86,
    taste: { familiar: 0.85, potion: 1.25, hex: 0.7 },
    collects: 0,
    counts: false,
    adapts: false,
  },
  {
    id: 'mad-mabel',
    name: 'Mad Mabel',
    line: 'Reckless. Has met the third curse and liked it.',
    nerve: 1.15,
    taste: { familiar: 1, potion: 1.05, hex: 1 },
    collects: 0,
    counts: false,
    adapts: false,
  },
  {
    id: 'auntie-newt',
    name: 'Auntie Newt',
    line: 'Never met a familiar she would not feed.',
    nerve: 1,
    taste: { familiar: 1.45, potion: 0.95, hex: 0.75 },
    collects: 0.12,
    counts: false,
    adapts: false,
  },
  {
    id: 'petunia-the-petty',
    name: 'Petunia the Petty',
    line: 'Would rather you lost than she won.',
    nerve: 1,
    taste: { familiar: 0.95, potion: 0.95, hex: 1.7 },
    collects: 0,
    counts: false,
    adapts: false,
  },
  {
    id: 'mother-mire',
    name: 'Mother Mire',
    line: 'Counts every card. Watches every witch.',
    nerve: 1,
    taste: { familiar: 1, potion: 1, hex: 1 },
    collects: 0,
    counts: true,
    adapts: true,
  },
]

interface Mind {
  depth: number
  wobble: number
  counts: boolean
  foresees: boolean
}

const MINDS: Record<Skill, Mind> = {
  damp: { depth: 1, wobble: 0.45, counts: false, foresees: false },
  murky: { depth: 2, wobble: 0.15, counts: false, foresees: true },
  drowned: { depth: 2, wobble: 0, counts: true, foresees: true },
}

export interface CpuBrain {
  witch: Temperament
  skill: Skill
  roll: () => number
}

interface Harvest {
  pouch: Pouch
  curses: number
}

function nightlyWorth(view: MatchView, me: Witch, card: DraftCard): number {
  if (card.category !== 'familiar') return 0
  const rivals = view.witches.length - 1
  const effect = card.effect
  switch (effect.kind) {
    case 'firstCountsTwice':
      return effect.ingredient === 'mushroom' ? 1 : 0.95
    case 'nineLives':
      return 0.55
    case 'peek':
      return 1.1
    case 'toadsAreWild':
      return 0.9
    case 'toadChoir':
      return 1.35
    case 'gloat':
      return 0.2 * rivals * effect.renown
    case 'hexProof':
      return 0.7
    case 'startWith':
      return 0.95 * effect.count
    case 'richStew':
      return 0.8
    case 'daring':
      return 0.55 * effect.renown
    case 'cheapPotions':
      return 0.95 * effect.less
    case 'petAndPetty':
      return 0.4 * effect.renown + me.hexes.length * 0.5
  }
}

function hexHarm(view: MatchView, card: DraftCard): number {
  if (card.category !== 'hex') return 0
  const effect = card.effect
  const share = 1 / (view.witches.length - 1)
  const later = view.night < view.rules.nights ? 1 : 0
  switch (effect.kind) {
    case 'steal':
      return effect.renown * (1 + share)
    case 'humble':
      return effect.renown * share
    case 'startCursed':
      return 2.4 * share * later
    case 'handOverCurse':
      return (1.4 + 1.2 * share) * later
    case 'oneMore':
      return 2 * share * later
    case 'spill':
      return 2 * share * later
    case 'weakPotion':
      return 3 * share * later
    case 'loseFirst':
    case 'draftLast':
      return 1.2 * share * later
    case 'familiarsRest':
      return 1.6 * share * later
  }
}

function cardWorth(
  view: MatchView,
  brain: CpuBrain,
  me: Witch,
  card: DraftCard,
  harvest: Harvest,
): number {
  const nightsLeft = view.rules.nights - view.night
  const taste = brain.witch.taste[card.category]
  if (card.category === 'familiar') {
    let worth =
      view.rules.familiarRenown +
      nightlyWorth(view, me, card) * nightsLeft +
      (card.effect.kind === 'richStew' ? 0.5 : 0)
    if (me.familiars.length >= view.rules.familiarLimit)
      worth -=
        view.rules.familiarRenown +
        Math.min(
          ...me.familiars.map(
            (id) => nightlyWorth(view, me, cardOf(id)) * nightsLeft,
          ),
        )
    return worth * taste * (1 + brain.witch.collects * me.familiars.length)
  }
  if (card.category === 'hex') {
    const spare = nightsLeft + 1 - me.hexes.length
    if (spare <= 0) return 0
    const grudge = awake(me, 'petAndPetty').reduce(
      (sum, cat) => sum + cat.effect.renown,
      0,
    )
    return (view.rules.hexRenown + grudge + hexHarm(view, card)) * taste
  }
  const effect = card.effect
  const banked = pouchSize(harvest.pouch)
  switch (effect.kind) {
    case 'plain':
      return effect.renown * taste
    case 'withTwoCurses':
      return (effect.renown + (harvest.curses === 2 ? effect.bonus : 0)) * taste
    case 'ifTrailing':
      return (
        (effect.renown +
          (view.witches.every((rival) => rival.renown >= me.renown)
            ? effect.bonus
            : 0)) *
        taste
      )
    case 'perNight':
      return (effect.renown + view.night) * taste
    case 'perFamiliar':
      return (effect.renown + effect.each * me.familiars.length) * taste
    case 'ifStoppedFirst':
      return (
        (effect.renown +
          (view.keptOrder.length === 0 || view.keptOrder[0] === me.seat
            ? effect.bonus
            : 0)) *
        taste
      )
    case 'perBanked':
      return Math.min(effect.most, effect.renown * banked) * taste
    case 'fromEachRival':
      return (
        (effect.renown + effect.each * (view.witches.length - 1) * 1.2) * taste
      )
  }
}

interface Basket {
  worth: number
  cards: string[]
}

function bestBasket(
  market: readonly DraftCard[],
  me: Witch,
  worthOf: (card: DraftCard) => number,
  pouch: Pouch,
  stew: number,
  room: number,
): Basket {
  let best: Basket = { worth: pouchSize(pouch) * stew, cards: [] }
  const choose = (
    index: number,
    left: Pouch,
    sum: number,
    cards: string[],
    familiars: number,
  ) => {
    const total = sum + pouchSize(left) * stew
    if (total > best.worth) best = { worth: total, cards }
    for (let next = index; next < market.length; next += 1) {
      const card = market[next] as DraftCard
      if (card.category === 'familiar' && familiars >= room) continue
      const worth = worthOf(card)
      if (worth <= 0) continue
      const paid = payment(left, card.cost, payingWith(me, card))
      if (!paid) continue
      choose(
        next + 1,
        minus(left, paid),
        sum + worth,
        [...cards, card.id],
        familiars + (card.category === 'familiar' ? 1 : 0),
      )
    }
  }
  choose(0, pouch, 0, [], 0)
  return best
}

function stewPerIngredient(view: MatchView): number {
  return 0.9 / view.rules.stewSize
}

/** The cards these witches will probably take before she gets to choose. */
function spokenFor(view: MatchView, seats: readonly number[]): Set<string> {
  const gone = new Set<string>()
  for (const seat of seats) {
    const rival = witchAt(view, seat)
    let wanted = ''
    let most = 0
    for (const id of view.market) {
      if (gone.has(id)) continue
      const card = cardOf(id)
      if (!payment(rival.pouch, card.cost, payingWith(rival, card))) continue
      const nightsLeft = view.rules.nights - view.night
      const worth =
        card.category === 'familiar'
          ? nightlyWorth(view, rival, card) * nightsLeft
          : card.category === 'hex'
            ? view.rules.hexRenown + 1
            : 'renown' in card.effect
              ? card.effect.renown + 1
              : 0
      if (worth > most) {
        most = worth
        wanted = id
      }
    }
    if (wanted) gone.add(wanted)
  }
  return gone
}

function wobbly(brain: CpuBrain, amount: number): number {
  return amount === 0 ? 1 : 1 + amount * (brain.roll() * 2 - 1)
}

function chooseForage(view: MatchView, brain: CpuBrain, me: Witch): Move {
  const mind = MINDS[brain.skill]
  const moves = legalMoves(view, me.seat)
  const can = (type: Move['type']) => moves.some((move) => move.type === type)
  if (!can('keep')) return { type: 'draw' }
  if (!can('draw')) return { type: 'keep' }
  if (view.peek)
    return view.peek.card === 'curse' && me.curses >= 1
      ? { type: 'keep' }
      : { type: 'draw' }
  const rushing = view.witches
    .filter(
      (rival) =>
        rival.seat !== me.seat &&
        rival.status === 'foraging' &&
        rival.curses >= view.rules.curseLimit - 1,
    )
    .map((rival) => rival.seat)
  const without = (gone: Set<string>) =>
    view.market.filter((id) => !gone.has(id)).map((id) => cardOf(id))
  const market = without(
    mind.foresees ? spokenFor(view, view.keptOrder) : new Set(),
  )
  const later =
    mind.foresees && rushing.length > 0
      ? without(spokenFor(view, [...view.keptOrder, ...rushing]))
      : market
  const stew = stewPerIngredient(view)
  const fuzz = new Map(
    market.map((card) => [card.id, wobbly(brain, mind.wobble)]),
  )
  const known = new Map<string, number>()
  const worthNow = (harvest: Harvest, offered = later): number => {
    const key = `${offered === market ? 'n' : 'l'}${INGREDIENTS.map((kind) => harvest.pouch[kind]).join()}|${harvest.curses}`
    const found = known.get(key)
    if (found !== undefined) return found
    const basket = bestBasket(
      offered,
      me,
      (card) =>
        cardWorth(view, brain, me, card, harvest) * (fuzz.get(card.id) ?? 1),
      harvest.pouch,
      stew,
      view.rules.familiarLimit,
    )
    let worth = basket.worth
    if (harvest.curses === 2)
      for (const eel of awake(me, 'daring')) worth += eel.effect.renown
    for (const choir of awake(me, 'toadChoir'))
      worth += Math.min(
        choir.effect.most,
        harvest.pouch.toad * choir.effect.each,
      )
    known.set(key, worth)
    return worth
  }
  const left = mind.counts || brain.witch.counts ? leftInBog(view) : BOG
  const total = BOG_KINDS.reduce((sum, kind) => sum + left[kind], 0)
  const spared = awake(me, 'nineLives').some(
    (familiar) => !me.spentFamiliars.includes(familiar.id),
  )
  const drawing = (harvest: Harvest, depth: number): number => {
    let sum = 0
    for (const kind of BOG_KINDS) {
      const odds = left[kind] / total
      if (odds > 0) sum += odds * after(harvest, kind, depth)
    }
    return sum
  }
  const after = (harvest: Harvest, card: BogCard, depth: number): number => {
    if (card === 'curse') {
      if (harvest.curses + 1 >= view.rules.curseLimit)
        return spared ? worthNow(harvest) * 0.45 + 2 : 0
      return onward({ pouch: harvest.pouch, curses: harvest.curses + 1 }, depth)
    }
    const pouch = { ...harvest.pouch, [card]: harvest.pouch[card] + 1 }
    return onward({ pouch, curses: harvest.curses }, depth)
  }
  const onward = (harvest: Harvest, depth: number): number => {
    const now = worthNow(harvest)
    return depth <= 1 ? now : Math.max(now, drawing(harvest, depth - 1))
  }
  const harvest: Harvest = { pouch: me.pouch, curses: me.curses }
  const stopping = worthNow(harvest, market)
  const risky = me.curses >= view.rules.curseLimit - 1
  let nerve = brain.witch.nerve
  if (brain.witch.adapts) {
    const best = Math.max(
      ...view.witches
        .filter((rival) => rival.seat !== me.seat)
        .map((rival) => rival.renown),
    )
    const behind = best - me.renown
    const late = view.night / view.rules.nights
    nerve += Math.max(-0.12, Math.min(0.2, behind * 0.02 * late))
  }
  const going = drawing(harvest, mind.depth) * (risky ? nerve : 1)
  const draws = going * wobbly(brain, mind.wobble / 3) > stopping
  if (can('peek') && (risky || !draws)) return { type: 'peek' }
  return { type: draws ? 'draw' : 'keep' }
}

function chooseDraft(view: MatchView, brain: CpuBrain, me: Witch): Move {
  const mind = MINDS[brain.skill]
  const moves = legalMoves(view, me.seat)
  const harvest: Harvest = { pouch: me.pouch, curses: me.curses }
  const worths = new Map(
    view.market.map((id) => [
      id,
      cardWorth(view, brain, me, cardOf(id), harvest) *
        wobbly(brain, mind.wobble),
    ]),
  )
  const worthOf = (card: DraftCard) => worths.get(card.id) ?? 0
  const basket = bestBasket(
    view.market.map((id) => cardOf(id)),
    me,
    worthOf,
    me.pouch,
    stewPerIngredient(view),
    view.rules.familiarLimit,
  )
  const first = [...basket.cards].sort(
    (a, b) => (worths.get(b) ?? 0) - (worths.get(a) ?? 0),
  )[0]
  if (!first) return { type: 'pass' }
  const claims = moves.filter(
    (move): move is Extract<Move, { type: 'claim' }> =>
      move.type === 'claim' && move.card === first,
  )
  const nightly = (id: string | undefined) =>
    id ? nightlyWorth(view, me, cardOf(id)) : 0
  return (
    claims.sort((a, b) => nightly(a.release) - nightly(b.release))[0] ?? {
      type: 'pass',
    }
  )
}

function chooseHex(view: MatchView, brain: CpuBrain, me: Witch): Move {
  let best: Move = { type: 'rest' }
  let most = 0
  for (const id of me.hexes)
    for (const target of hexTargets(view, me.seat, id)) {
      const rival = witchAt(view, target)
      const shielded = awake(rival, 'hexProof').length > 0
      const lead = 1 + Math.max(-0.5, (rival.renown - me.renown) * 0.05)
      const harm = shielded ? -2 : hexHarm(view, cardOf(id)) * lead
      const worth =
        (view.rules.hexRenown + harm) * wobbly(brain, MINDS[brain.skill].wobble)
      if (worth > most) {
        most = worth
        best = { type: 'hex', card: id, target }
      }
    }
  return best
}

export function chooseMove(view: MatchView, brain: CpuBrain): Move {
  const me = witchAt(view, view.seat)
  if (view.phase === 'forage') return chooseForage(view, brain, me)
  if (view.phase === 'draft') return chooseDraft(view, brain, me)
  return chooseHex(view, brain, me)
}

export function temperament(id: string): Temperament {
  const found = CPU_WITCHES.find((witch) => witch.id === id)
  if (!found) throw new Error(`No CPU witch called ${id}`)
  return found
}
