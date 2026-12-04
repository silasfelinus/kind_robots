import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import {
  SF_ATTRIBUTES,
  SF_NPC_DECK,
  SF_REINFORCE_COST,
  sfAttributeFor,
  sfNpc,
  sfPortrait,
  type SfAttributeId,
} from './deck'
import {
  SF_PLAY_ROLE_NAMES,
  SF_PLAY_ROLES,
  sfAttributeLabel,
  sfPowerDice,
  sfRoleEffect,
  type SfEffect,
  type SfPlayRoleId,
} from './effects'
import { SF_EVENT_DECK, sfEvent } from './events'
import { SF_QUEST_DECK, sfQuest } from './quests'
import {
  SF_MAX_SEATS,
  sfHandCandidates,
  sfStarterDeal,
  sfStartingAttributes,
  type SfFormId,
} from './starter'

export const SF_MATCH_VERSION = 1
export const SF_ROUNDS = 8
export const SF_ROUND_TOKENS = [3, 3, 4, 4, 5, 5, 6, 6]
export const SF_CLASH_DIE = [0, 0, 1, 1, 2, 3]
export const SF_ARMOR_VALUE = 2
export const SF_ARMOR_PRICE = 2
export const SF_QUESTS_PER_ROUND = 2
export const SF_EVENTS_EXTRA = 0
export const SF_MAX_GRUDGES = 3
export const SF_MIN_SEATS = 2
export const SF_MAX_LEVEL = 5
export const SF_START_ARMOR = 3
export const SF_START_CREDITS = 2
export const SF_FORM_RENOWN: Record<SfFormId, number> = { 1: 0, 2: 2, 3: 4 }

export type SfSeatKind = 'human' | 'cpu'
export type SfPhase = 'pick' | 'bid' | 'reveal' | 'done'
export type SfTier = 'villain' | 'antihero' | 'hero'
export type SfCardKind =
  'quest' | 'training' | 'recruit' | 'media' | 'market' | 'scheme' | 'finale'
export type SfResolution = 'heroic' | 'ruthless'

export interface SfCard {
  id: string
  kind: SfCardKind
  title: string
  text: string
  art: string | null
  attribute: SfAttributeId | null
  min: number
  renown: number
  role: SfPlayRoleId | null
  reward: string
  runnerUp: string
}

export interface SfBid {
  tokens: Record<string, number>
  armor: Record<string, number>
  buyArmor: number
  reinforce: SfPlayRoleId | null
  rolePoints: Partial<Record<SfPlayRoleId, number>>
}

export interface SfSeat {
  kind: SfSeatKind
  name: string
  signature: SignaturePowerId | null
  hand: SignaturePowerId[]
  attributes: Record<SfAttributeId, number>
  armor: number
  credits: number
  morality: number
  renown: number
  grudges: number
  refund: number
  form: SfFormId
  roles: Record<SfPlayRoleId, SignaturePowerId | null>
  reinforced: SfPlayRoleId[]
  rolePoints: Partial<Record<SfPlayRoleId, number>>
  headlines: number
  awards: string[]
  bid: SfBid | null
}

export interface SfShowing {
  seat: number
  tokens: number
  armor: number
  level: number
  bonus: number
  dice: number[]
  total: number
  out: boolean
}

export interface SfCardResult {
  card: string
  showings: SfShowing[]
  winner: number | null
  runnersUp: number[]
  tie: boolean
  contested: boolean
  need: number | null
  total: number | null
  success: boolean | null
  notes: string[]
}

export type SfPending =
  | { kind: 'resolution'; seat: number; card: string }
  | { kind: 'training'; seat: number; card: string; options: SfAttributeId[] }
  | {
      kind: 'recruit'
      seat: number
      card: string
      role: SfPlayRoleId
      options: SignaturePowerId[]
    }

export interface SfMatchStats {
  cards: number
  claimed: number
  contested: number
  ties: number
  ignored: number
  reinforced: number
  schemes: number
  thwarted: number
}

export interface SfMatch {
  version: number
  seed: number
  rng: number
  phase: SfPhase
  round: number
  seats: SfSeat[]
  villain: SignaturePowerId | null
  doom: number
  board: string[]
  questDeck: string[]
  eventDeck: string[]
  eventDiscard: string[]
  npcDeck: SignaturePowerId[]
  results: SfCardResult[]
  pending: SfPending[]
  news: string[]
  stopped: boolean | null
  stats: SfMatchStats
}

export interface SfSeatConfig {
  kind: SfSeatKind
  name: string
}

export function sfRandom(match: SfMatch): number {
  match.rng = (match.rng + 0x6d2b79f5) | 0
  let t = match.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const randomInt = (match: SfMatch, size: number) =>
  Math.floor(sfRandom(match) * size)

function shuffle<T>(match: SfMatch, items: readonly T[]): T[] {
  const out = [...items]
  for (let last = out.length - 1; last > 0; last -= 1) {
    const other = randomInt(match, last + 1)
    const held = out[last]!
    out[last] = out[other]!
    out[other] = held
  }
  return out
}

const rollDie = (match: SfMatch) =>
  SF_CLASH_DIE[randomInt(match, SF_CLASH_DIE.length)]!

export function sfTier(morality: number): SfTier {
  if (morality >= 3) return 'hero'
  if (morality <= -3) return 'villain'
  return 'antihero'
}

export function sfFormFor(attributes: Record<SfAttributeId, number>): SfFormId {
  const levels = Object.values(attributes)
  if (
    levels.some((level) => level >= 5) ||
    levels.filter((level) => level >= 4).length >= 2
  )
    return 3
  return levels.some((level) => level >= 3) ? 2 : 1
}

export function sfSchemeThreshold(match: SfMatch): number {
  return (
    Math.ceil(match.seats.length / 2) +
    Math.floor((Math.max(1, match.round) - 1) / 3)
  )
}

export function sfFinaleThreshold(match: SfMatch): number {
  return Math.ceil(match.seats.length * (2 + match.doom / 2))
}

export function sfTokensFor(match: SfMatch, seat: number): number {
  const base = SF_ROUND_TOKENS[match.round - 1] ?? 0
  return base + (match.seats[seat]?.refund ?? 0)
}

export function sfCard(match: SfMatch, id: string): SfCard {
  if (id === 'scheme' || id === 'finale') {
    const villain = match.villain ? sfNpc(match.villain) : null
    const name = villain?.villainAlias ?? 'The villain'
    const finale = id === 'finale'
    const need = finale ? sfFinaleThreshold(match) : sfSchemeThreshold(match)
    return {
      id,
      kind: finale ? 'finale' : 'scheme',
      title: finale
        ? 'Final Confrontation'
        : (villain?.scheme.name ?? 'The Scheme'),
      text: finale
        ? `Everyone's tokens here count together. Reach ${need} to stop ${name}. Plot Armor counts double.`
        : `${name} is at work. Together, put ${need} here or Doom rises.`,
      art: match.villain ? sfPortrait(match.villain, 'villain') : null,
      attribute: null,
      min: 1,
      renown: 0,
      role: null,
      reward: finale
        ? '2 Renown for helping and 3 more for the biggest share.'
        : '1 Renown for helping and 1 more for the biggest share.',
      runnerUp: '',
    }
  }
  const [deck, ref = ''] = id.split(':')
  if (deck === 'quest') {
    const quest = sfQuest(ref)
    if (!quest) throw new Error(`Unknown Superfamous card ${id}`)
    return {
      id,
      kind: 'quest',
      title: quest.title,
      text: quest.text,
      art: quest.art,
      attribute: quest.attribute,
      min: quest.renown - 1,
      renown: quest.renown,
      role: null,
      reward: `${quest.renown} Renown and a heroic or ruthless ending.`,
      runnerUp: '1 Renown',
    }
  }
  const event = sfEvent(ref)
  if (deck !== 'event' || !event)
    throw new Error(`Unknown Superfamous card ${id}`)
  const rewards: Record<typeof event.kind, [string, string]> = {
    training: [
      `Raise ${sfAttributeLabel(event.attribute)} or your own power's attribute by a level.`,
      '1 Credit',
    ],
    recruit: [
      `Draw three people and keep one as your ${event.role ? SF_PLAY_ROLE_NAMES[event.role] : 'friend'}.`,
      '1 Credit',
    ],
    media: ['2 Renown', '1 Renown'],
    market: ['3 Credits and a Plot Armor', '1 Credit'],
  }
  return {
    id,
    kind: event.kind,
    title: event.title,
    text: event.text,
    art: event.art,
    attribute: event.attribute,
    min: event.kind === 'recruit' ? 2 : 1,
    renown: event.kind === 'media' ? 2 : 0,
    role: event.role,
    reward: rewards[event.kind][0],
    runnerUp: rewards[event.kind][1],
  }
}

function emptyAttributes(): Record<SfAttributeId, number> {
  return Object.fromEntries(
    SF_ATTRIBUTES.map((entry) => [entry.id, 0]),
  ) as Record<SfAttributeId, number>
}

export function sfEmptyBid(): SfBid {
  return { tokens: {}, armor: {}, buyArmor: 0, reinforce: null, rolePoints: {} }
}

function deal(match: SfMatch) {
  const board = [match.round === SF_ROUNDS ? 'finale' : 'scheme']
  for (let n = 0; n < SF_QUESTS_PER_ROUND; n += 1) {
    const id = match.questDeck.shift()
    if (id) board.push(`quest:${id}`)
  }
  for (let n = 0; n < match.seats.length + SF_EVENTS_EXTRA; n += 1) {
    if (!match.eventDeck.length) {
      match.eventDeck = shuffle(match, match.eventDiscard)
      match.eventDiscard = []
    }
    const id = match.eventDeck.shift()
    if (id) board.push(`event:${id}`)
  }
  match.board = board
  match.results = []
  match.pending = []
  match.news = []
  for (const seat of match.seats) seat.bid = null
}

function begin(match: SfMatch) {
  const taken = match.seats.map((seat) => seat.signature)
  const pool = shuffle(
    match,
    SF_NPC_DECK.map((npc) => npc.signature).filter(
      (signature) => !taken.includes(signature),
    ),
  )
  match.villain = pool.shift() ?? null
  match.npcDeck = pool
  match.questDeck = shuffle(
    match,
    SF_QUEST_DECK.map((quest) => quest.id),
  )
  match.eventDeck = shuffle(
    match,
    SF_EVENT_DECK.map((event) => event.id),
  )
  match.round = 1
  deal(match)
  match.phase = 'bid'
}

function seatPick(seat: SfSeat, signature: SignaturePowerId) {
  seat.signature = signature
  seat.attributes = sfStartingAttributes(signature)
  seat.name = sfNpc(signature).alias
}

export function sfNewMatch(seed: number, config: SfSeatConfig[]): SfMatch {
  const seats = config.slice(0, SF_MAX_SEATS)
  while (seats.length < SF_MIN_SEATS) seats.push({ kind: 'cpu', name: 'Rival' })
  const start = Math.abs(Math.trunc(seed)) || 1
  const hands = sfStarterDeal(start, seats.length)
  const match: SfMatch = {
    version: SF_MATCH_VERSION,
    seed: start,
    rng: start | 0,
    phase: 'pick',
    round: 0,
    seats: seats.map((entry, index) => ({
      kind: entry.kind,
      name: entry.name,
      signature: null,
      hand: sfHandCandidates(hands[index]!),
      attributes: emptyAttributes(),
      armor: SF_START_ARMOR,
      credits: SF_START_CREDITS,
      morality: 0,
      renown: 0,
      grudges: 0,
      refund: 0,
      form: 1,
      roles: { sidekick: null, love: null, nemesis: null },
      reinforced: [],
      rolePoints: {},
      headlines: 0,
      awards: [],
      bid: null,
    })),
    villain: null,
    doom: 0,
    board: [],
    questDeck: [],
    eventDeck: [],
    eventDiscard: [],
    npcDeck: [],
    results: [],
    pending: [],
    news: [],
    stopped: null,
    stats: {
      cards: 0,
      claimed: 0,
      contested: 0,
      ties: 0,
      ignored: 0,
      reinforced: 0,
      schemes: 0,
      thwarted: 0,
    },
  }
  for (const seat of match.seats)
    if (seat.kind === 'cpu')
      seatPick(seat, seat.hand[randomInt(match, seat.hand.length)]!)
  if (match.seats.every((seat) => seat.signature)) begin(match)
  return match
}

export function sfPickStarter(
  match: SfMatch,
  index: number,
  signature: SignaturePowerId,
): boolean {
  const seat = match.seats[index]
  if (match.phase !== 'pick' || !seat || seat.signature) return false
  if (!seat.hand.includes(signature)) return false
  seatPick(seat, signature)
  if (match.seats.every((entry) => entry.signature)) begin(match)
  return true
}

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0)

export function sfBidSpent(bid: SfBid): number {
  return (
    sum(Object.values(bid.tokens)) + (bid.reinforce ? SF_REINFORCE_COST : 0)
  )
}

export function sfRolePoints(seat: SfSeat, role: SfPlayRoleId): number {
  return seat.rolePoints?.[role] ?? (seat.reinforced.includes(role) ? 1 : 0)
}

export function sfRelationshipLevel(points: number): 1 | 2 | 3 {
  return points >= 3 ? 3 : points >= 1 ? 2 : 1
}

export function sfRizzLeft(seat: SfSeat, bid?: SfBid): number {
  const invested = SF_PLAY_ROLES.reduce(
    (total, role) => total + sfRolePoints(seat, role),
    0,
  )
  return (
    Math.max(0, seat.attributes.rizz - invested) -
    sum(Object.values(bid?.rolePoints ?? {}))
  )
}

export function sfCanReinforceRole(seat: SfSeat, role: SfPlayRoleId): boolean {
  return Boolean(seat.roles[role]) && sfRolePoints(seat, role) < 3
}

export function sfBidError(
  match: SfMatch,
  index: number,
  bid: SfBid,
): string | null {
  const seat = match.seats[index]
  if (match.phase !== 'bid' || !seat) return 'There is no bid to make now.'
  const whole = (value: number) => Number.isInteger(value) && value >= 0
  for (const [id, tokens] of Object.entries(bid.tokens)) {
    if (!match.board.includes(id)) return 'That card is not on the board.'
    if (!whole(tokens)) return 'Tokens are whole numbers.'
    const card = sfCard(match, id)
    if (tokens > 0 && tokens < card.min)
      return `${card.title} needs at least ${card.min} tokens.`
  }
  for (const [id, armor] of Object.entries(bid.armor)) {
    if (!whole(armor)) return 'Plot Armor is a whole number.'
    if (armor > 0 && !(bid.tokens[id]! > 0))
      return 'Plot Armor goes only on a card you put tokens on.'
  }
  if (!whole(bid.buyArmor)) return 'Plot Armor is a whole number.'
  if (bid.buyArmor * SF_ARMOR_PRICE > seat.credits)
    return 'You cannot afford that much Plot Armor.'
  if (sum(Object.values(bid.armor)) > seat.armor + bid.buyArmor)
    return 'You do not have that much Plot Armor.'
  if (bid.reinforce) return 'Action tokens cannot be used to reinforce roles.'
  for (const [role, points] of Object.entries(bid.rolePoints ?? {})) {
    if (!SF_PLAY_ROLES.includes(role as SfPlayRoleId) || !whole(points))
      return 'Relationship points must be whole numbers on a valid role.'
    const key = role as SfPlayRoleId
    if (
      points > 0 &&
      (!seat.roles[key] || sfRolePoints(seat, key) + points > 3)
    )
      return 'That role cannot receive those relationship points.'
  }
  if (sfRizzLeft(seat, bid) < 0) return 'Not enough unspent Rizz points.'
  if (sfBidSpent(bid) > sfTokensFor(match, index))
    return 'That is more tokens than you have.'
  return null
}

export function sfSubmitBid(
  match: SfMatch,
  index: number,
  bid: SfBid,
): string | null {
  const error = sfBidError(match, index, bid)
  if (error) return error
  const keep = (source: Record<string, number>) =>
    Object.fromEntries(Object.entries(source).filter(([, value]) => value > 0))
  match.seats[index]!.bid = {
    tokens: keep(bid.tokens),
    armor: keep(bid.armor),
    buyArmor: bid.buyArmor,
    reinforce: null,
    rolePoints: { ...bid.rolePoints },
  }
  return null
}

export function sfReadyToResolve(match: SfMatch): boolean {
  return match.phase === 'bid' && match.seats.every((seat) => seat.bid)
}

function roleEffect(
  seat: SfSeat,
  role: SfPlayRoleId,
  attribute: SfAttributeId | null,
): SfEffect | null {
  const signature = seat.roles[role]
  if (!signature) return null
  const own = sfAttributeFor(signature)
  if (role !== 'sidekick' && own !== attribute) return null
  return sfRoleEffect(own, role, sfRelationshipLevel(sfRolePoints(seat, role)))
}

const sidekick = (seat: SfSeat) => roleEffect(seat, 'sidekick', null)

function tiePriority(seat: SfSeat, attribute: SfAttributeId | null): number {
  const effect = sidekick(seat)
  if (effect?.kind !== 'tie') return 0
  if (
    effect.scope === 'any' ||
    sfAttributeFor(seat.roles.sidekick!) === attribute
  )
    return effect.priority ?? 1
  return 0
}

export interface SfEdge {
  level: number
  bonus: number
  dice: number
  rival: boolean
}

export function sfEdge(match: SfMatch, index: number, id: string): SfEdge {
  const seat = match.seats[index]!
  const card = sfCard(match, id)
  const love = card.attribute ? roleEffect(seat, 'love', card.attribute) : null
  const own = seat.signature
    ? sfAttributeFor(seat.signature) === card.attribute
    : false
  return {
    level: card.attribute ? seat.attributes[card.attribute] : 0,
    bonus: love?.kind === 'bonus' ? love.amount : 0,
    dice: card.attribute ? sfPowerDice(seat.form, own) : 0,
    rival: Boolean(
      card.attribute && roleEffect(seat, 'nemesis', card.attribute),
    ),
  }
}

interface RoundUse {
  reroll: number
  armorBack: number
  refund: number
  rival: boolean
}

function emptyResult(id: string): SfCardResult {
  return {
    card: id,
    showings: [],
    winner: null,
    runnersUp: [],
    tie: false,
    contested: false,
    need: null,
    total: null,
    success: null,
    notes: [],
  }
}

function resolveScheme(match: SfMatch, card: SfCard): SfCardResult {
  const result = emptyResult(card.id)
  const finale = card.kind === 'finale'
  const worth = finale ? SF_ARMOR_VALUE * 2 : SF_ARMOR_VALUE
  const need = finale ? sfFinaleThreshold(match) : sfSchemeThreshold(match)
  const villain = match.villain
    ? sfNpc(match.villain).villainAlias
    : 'The villain'
  match.seats.forEach((seat, index) => {
    const tokens = seat.bid?.tokens[card.id] ?? 0
    const armor = seat.bid?.armor[card.id] ?? 0
    if (tokens <= 0) return
    seat.armor -= armor
    result.showings.push({
      seat: index,
      tokens,
      armor,
      level: 0,
      bonus: 0,
      dice: [],
      total: tokens + armor * worth,
      out: false,
    })
  })
  const total = sum(result.showings.map((showing) => showing.total))
  const top = Math.max(0, ...result.showings.map((showing) => showing.total))
  const leaders = result.showings
    .filter((showing) => showing.total === top)
    .map((showing) => showing.seat)
  result.contested = true
  result.need = need
  result.total = total
  result.success = total >= need
  match.stats.schemes += 1
  if (result.success) {
    match.stats.thwarted += 1
    result.runnersUp = leaders
    for (const showing of result.showings) {
      const seat = match.seats[showing.seat]!
      const lead = leaders.includes(showing.seat)
      if (finale) {
        seat.renown += 2 + (lead ? 3 : 0)
        if (sfTier(seat.morality) === 'hero') seat.renown += 2
      } else seat.renown += 1 + (lead ? 1 : 0)
    }
    if (finale) match.stopped = true
    result.notes.push(
      finale
        ? `${villain} is stopped, ${total} to ${need}.`
        : `The scheme is thwarted, ${total} to ${need}.`,
    )
    return result
  }
  if (finale) {
    match.stopped = false
    for (const seat of match.seats)
      if (sfTier(seat.morality) === 'villain') seat.renown += 4
    result.notes.push(`${villain} wins the city, ${need} to ${total}.`)
  } else {
    match.doom += 1
    result.notes.push(`The scheme goes ahead, ${need} to ${total}. Doom rises.`)
  }
  return result
}

function award(
  match: SfMatch,
  card: SfCard,
  index: number,
  result: SfCardResult,
) {
  const seat = match.seats[index]!
  if (card.kind === 'quest') {
    seat.renown += card.renown
    seat.headlines += 1
    match.pending.push({ kind: 'resolution', seat: index, card: card.id })
    return
  }
  if (card.kind === 'training' && card.attribute) {
    const lead = seat.signature
      ? sfAttributeFor(seat.signature)
      : card.attribute
    const options = [...new Set([card.attribute, lead])].filter(
      (attribute) => seat.attributes[attribute] < SF_MAX_LEVEL,
    )
    if (options.length > 1)
      match.pending.push({
        kind: 'training',
        seat: index,
        card: card.id,
        options,
      })
    else if (options[0]) seat.attributes[options[0]] += 1
    else seat.renown += 1
    return
  }
  if (card.kind === 'recruit' && card.role) {
    const options = seat.roles[card.role] ? [] : match.npcDeck.splice(0, 3)
    if (options.length)
      match.pending.push({
        kind: 'recruit',
        seat: index,
        card: card.id,
        role: card.role,
        options,
      })
    else {
      seat.renown += 1
      result.notes.push(`${seat.name} has that role filled: 1 Renown instead.`)
    }
    return
  }
  if (card.kind === 'media') {
    const effect = sidekick(seat)
    seat.renown += 2 + (effect?.kind === 'media' ? effect.extra : 0)
    return
  }
  if (card.kind === 'market') {
    seat.credits += 3
    seat.armor += 1
  }
}

function runnerUp(match: SfMatch, card: SfCard, index: number) {
  const seat = match.seats[index]!
  if (card.kind === 'quest' || card.kind === 'media') seat.renown += 1
  else seat.credits += 1
}

function resolveCard(
  match: SfMatch,
  id: string,
  used: RoundUse[],
  refunds: number[],
): SfCardResult {
  const card = sfCard(match, id)
  if (card.kind === 'scheme' || card.kind === 'finale')
    return resolveScheme(match, card)
  const result = emptyResult(id)
  const entries = match.seats
    .map((seat, index) => ({
      seat,
      index,
      tokens: seat.bid?.tokens[id] ?? 0,
      armor: seat.bid?.armor[id] ?? 0,
    }))
    .filter((entry) => entry.tokens > 0)
  match.stats.cards += 1
  if (!entries.length) {
    if (card.kind === 'quest') {
      match.doom += 1
      match.stats.ignored += 1
      result.notes.push('Nobody came. Doom rises.')
    }
    return result
  }
  const crowd = entries.length > 1
  match.stats.claimed += 1
  if (crowd) match.stats.contested += 1
  const fought: boolean[] = []
  for (const { seat, index, tokens, armor } of entries) {
    const use = used[index]!
    const love = roleEffect(seat, 'love', card.attribute)
    const rival = use.rival ? null : roleEffect(seat, 'nemesis', card.attribute)
    const fights = crowd || rival?.kind === 'rival'
    fought[index] = fights
    let bonus = love?.kind === 'bonus' ? love.amount : 0
    const dice: number[] = []
    if (fights) {
      if (seat.grudges > 0) {
        seat.grudges -= 1
        bonus += 1
      }
      const own = seat.signature
        ? sfAttributeFor(seat.signature) === card.attribute
        : false
      for (let n = 0; n < sfPowerDice(seat.form, own); n += 1)
        dice.push(rollDie(match))
      const helper = sidekick(seat)
      if (
        helper?.kind === 'reroll' &&
        use.reroll < helper.uses &&
        Math.max(...dice) <= 1
      ) {
        use.reroll += 1
        dice.push(rollDie(match))
        result.notes.push(`${seat.name}'s Sidekick calls for a reroll.`)
      }
    }
    const level = card.attribute ? seat.attributes[card.attribute] : 0
    const showing: SfShowing = {
      seat: index,
      tokens,
      armor,
      level,
      bonus,
      dice,
      total:
        level +
        tokens +
        armor * SF_ARMOR_VALUE +
        bonus +
        (dice.length ? Math.max(...dice) : 0),
      out: false,
    }
    if (rival?.kind === 'rival') {
      use.rival = true
      const strength = 2 + Math.ceil(match.round / 2) + rollDie(match)
      const name = sfNpc(seat.roles.nemesis!).villainAlias
      if (showing.total >= strength) {
        seat.renown += rival.renown
        seat.armor += rival.armor
        result.notes.push(
          `${seat.name} beats ${name}, ${showing.total} to ${strength}, for ${rival.renown} Renown.`,
        )
      } else {
        showing.out = true
        result.notes.push(
          `${name} stops ${seat.name}, ${strength} to ${showing.total}.`,
        )
      }
    }
    result.showings.push(showing)
  }
  result.contested = fought.some(Boolean)
  const live = result.showings
    .filter((showing) => !showing.out)
    .sort((a, b) => b.total - a.total)
  let winner: SfShowing | null = null
  if (live.length === 1) winner = live[0]!
  else if (live.length > 1) {
    const tied = live.filter((showing) => showing.total === live[0]!.total)
    const priority = Math.max(
      ...tied.map((showing) =>
        tiePriority(match.seats[showing.seat]!, card.attribute),
      ),
    )
    const breakers = tied.filter(
      (showing) =>
        priority > 0 &&
        tiePriority(match.seats[showing.seat]!, card.attribute) === priority,
    )
    if (tied.length === 1) winner = tied[0]!
    else if (breakers.length === 1) {
      winner = breakers[0]!
      result.notes.push(
        `${match.seats[winner.seat]!.name}'s Sidekick breaks the tie.`,
      )
    } else {
      result.tie = true
      match.doom += 1
      match.stats.ties += 1
      result.notes.push('A tie. The villain takes it and Doom rises.')
    }
  }
  if (winner) {
    result.winner = winner.seat
    const rest = live.filter((showing) => showing !== winner)
    result.runnersUp = rest
      .filter((showing) => showing.total === rest[0]!.total)
      .map((showing) => showing.seat)
  }
  for (const showing of result.showings) {
    const seat = match.seats[showing.seat]!
    const use = used[showing.seat]!
    const won = result.winner === showing.seat
    if (!fought[showing.seat]) continue
    const helper = sidekick(seat)
    if (showing.armor > 0) {
      if (
        helper?.kind === 'armor-back' &&
        use.armorBack < (helper.uses ?? 1) &&
        (helper.when === 'always' || !won)
      ) {
        use.armorBack += 1
        result.notes.push(`${seat.name}'s Plot Armor comes back.`)
      } else seat.armor -= showing.armor
    }
    if (won) continue
    seat.grudges = Math.min(SF_MAX_GRUDGES, seat.grudges + 1)
    if (helper?.kind === 'refund') {
      const back = Math.min(helper.tokens - use.refund, showing.tokens)
      if (back > 0) {
        use.refund += back
        refunds[showing.seat] = (refunds[showing.seat] ?? 0) + back
      }
    }
  }
  if (winner) award(match, card, winner.seat, result)
  for (const index of result.runnersUp) runnerUp(match, card, index)
  return result
}

function promote(match: SfMatch) {
  for (const seat of match.seats) {
    const form = sfFormFor(seat.attributes)
    while (seat.form < form) {
      seat.form = (seat.form + 1) as SfFormId
      seat.renown += SF_FORM_RENOWN[seat.form]
      match.news.push(
        `${seat.name} becomes ${seat.form === 2 ? 'a Rising Star' : 'Superfamous'}: ${SF_FORM_RENOWN[seat.form]} Renown and a level ${seat.form} power.`,
      )
    }
  }
}

export function sfResolveRound(match: SfMatch): boolean {
  if (!sfReadyToResolve(match)) return false
  const used: RoundUse[] = match.seats.map(() => ({
    reroll: 0,
    armorBack: 0,
    refund: 0,
    rival: false,
  }))
  const refunds = match.seats.map(() => 0)
  for (const seat of match.seats) {
    for (const role of SF_PLAY_ROLES) {
      const points = seat.bid!.rolePoints?.[role] ?? 0
      if (!points) continue
      const before = sfRelationshipLevel(sfRolePoints(seat, role))
      const total = sfRolePoints(seat, role) + points
      seat.rolePoints[role] = total
      const after = sfRelationshipLevel(total)
      if (after > before) {
        if (!seat.reinforced.includes(role)) seat.reinforced.push(role)
        match.stats.reinforced += after - before
        match.news.push(
          `${seat.name}'s ${SF_PLAY_ROLE_NAMES[role]} reaches level ${after}.`,
        )
      }
    }
    const buy = seat.bid!.buyArmor
    seat.credits -= buy * SF_ARMOR_PRICE
    seat.armor += buy
  }
  match.results = match.board.map((id) => resolveCard(match, id, used, refunds))
  match.seats.forEach((seat, index) => {
    const bid = seat.bid!
    const left = sfTokensFor(match, index) - sfBidSpent(bid)
    if (bid.reinforce) {
      if (!seat.reinforced.includes(bid.reinforce))
        seat.reinforced.push(bid.reinforce)
      seat.rolePoints[bid.reinforce] = Math.max(
        1,
        sfRolePoints(seat, bid.reinforce),
      )
      match.stats.reinforced += 1
      match.news.push(
        `${seat.name} reinforces their ${SF_PLAY_ROLE_NAMES[bid.reinforce]}.`,
      )
    }
    if (left > 0) {
      const helper = sidekick(seat)
      const pay = left + (helper?.kind === 'day-job' ? helper.extra : 0)
      seat.credits += pay
      match.news.push(`${seat.name} works the Day Job for ${pay} Credits.`)
    }
  })
  match.seats.forEach((seat, index) => {
    seat.refund = refunds[index] ?? 0
  })
  promote(match)
  match.phase = 'reveal'
  return true
}

export function sfChoose(
  match: SfMatch,
  index: number,
  option: string,
): boolean {
  const pending = match.pending[index]
  if (match.phase !== 'reveal' || !pending) return false
  const seat = match.seats[pending.seat]!
  if (pending.kind === 'resolution') {
    if (option !== 'heroic' && option !== 'ruthless') return false
    const quest = sfQuest(pending.card.slice('quest:'.length))
    if (option === 'heroic') seat.morality = Math.min(5, seat.morality + 1)
    else {
      seat.morality = Math.max(-5, seat.morality - 1)
      seat.credits += 2
    }
    if (quest) match.news.push(`${seat.name}: ${quest[option]}`)
  } else if (pending.kind === 'training') {
    const choice = pending.options.find((entry) => entry === option)
    if (!choice) return false
    seat.attributes[choice] = Math.min(
      SF_MAX_LEVEL,
      seat.attributes[choice] + 1,
    )
    promote(match)
  } else {
    const choice = pending.options.find((entry) => entry === option)
    if (!choice) return false
    if (seat.roles[pending.role]) {
      seat.renown += 1
      match.npcDeck.push(...pending.options)
    } else {
      seat.roles[pending.role] = choice
      match.npcDeck.push(...pending.options.filter((entry) => entry !== choice))
      const npc = sfNpc(choice)
      match.news.push(
        `${pending.role === 'nemesis' ? npc.villainAlias : npc.alias} is now ${seat.name}'s ${SF_PLAY_ROLE_NAMES[pending.role]}.`,
      )
    }
  }
  match.pending.splice(index, 1)
  return true
}

export const SF_AWARDS = {
  headlines: { name: 'Front Page', renown: 3, text: 'Most quests won' },
  paragon: { name: 'Paragon', renown: 2, text: 'Highest morality' },
  notorious: { name: 'Notorious', renown: 2, text: 'Lowest morality' },
}

function finish(match: SfMatch) {
  const give = (
    award: { name: string; renown: number },
    pick: (seat: SfSeat) => number,
    best: number,
    earned: boolean,
  ) => {
    if (!earned) return
    for (const seat of match.seats)
      if (pick(seat) === best) {
        seat.renown += award.renown
        seat.awards.push(award.name)
      }
  }
  const headlines = Math.max(...match.seats.map((seat) => seat.headlines))
  const high = Math.max(...match.seats.map((seat) => seat.morality))
  const low = Math.min(...match.seats.map((seat) => seat.morality))
  give(SF_AWARDS.headlines, (seat) => seat.headlines, headlines, headlines > 0)
  give(SF_AWARDS.paragon, (seat) => seat.morality, high, high >= 1)
  give(SF_AWARDS.notorious, (seat) => seat.morality, low, low <= -1)
  match.phase = 'done'
}

export function sfNextRound(match: SfMatch): boolean {
  if (match.phase !== 'reveal' || match.pending.length) return false
  for (const id of match.board)
    if (id.startsWith('event:'))
      match.eventDiscard.push(id.slice('event:'.length))
  if (match.round >= SF_ROUNDS) {
    finish(match)
    return true
  }
  match.round += 1
  deal(match)
  match.phase = 'bid'
  return true
}

export interface SfStanding {
  seat: number
  place: number
  renown: number
}

export function sfStandings(match: SfMatch): SfStanding[] {
  return match.seats
    .map((seat, index) => ({
      seat: index,
      renown: seat.renown,
      tie: seat.credits,
    }))
    .sort((a, b) => b.renown - a.renown || b.tie - a.tie || a.seat - b.seat)
    .map((entry, index) => ({
      seat: entry.seat,
      place: index + 1,
      renown: entry.renown,
    }))
}

export function parseSfMatch(raw: string | null): SfMatch | null {
  if (!raw) return null
  try {
    const data = JSON.parse(raw) as SfMatch
    if (data?.version !== SF_MATCH_VERSION) return null
    if (!Array.isArray(data.seats) || !Array.isArray(data.board)) return null
    if (data.seats.length < SF_MIN_SEATS || data.seats.length > SF_MAX_SEATS)
      return null
    if (!['pick', 'bid', 'reveal', 'done'].includes(data.phase)) return null
    for (const id of data.board) sfCard(data, id)
    for (const seat of data.seats) {
      seat.rolePoints ??= Object.fromEntries(
        seat.reinforced.map((role) => [role, 1]),
      )
      if (seat.bid) seat.bid.rolePoints ??= {}
    }
    return data
  } catch {
    return null
  }
}
