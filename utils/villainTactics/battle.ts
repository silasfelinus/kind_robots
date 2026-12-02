// Villain Tactics battle rules (Silas, 2026-12-02 PT): a three-evolution card
// battler on Slime City's Clash shape. Five lanes, two plays a turn, fighters
// strike straight across, and every copy of a card evolves L1 -> L2 -> L3 each
// time one is played. Pure, seeded commands so CPU, replay and saves agree.
import { identityFor } from '../cometAcademy/identityArcs'
import { vtStageOf, vtStarterDeck } from './cards'
import { vtFighter } from './roster'
import type {
  VtBattle,
  VtBattleOptions,
  VtCard,
  VtEffect,
  VtLevel,
  VtScope,
  VtSide,
  VtSideState,
  VtTeam,
  VtUnit,
} from './types'

export const VT_LANES = 5
export const VT_HAND_SIZE = 5
export const VT_PLAYS = 2
export const VT_ROUND_LIMIT = 18
export const VT_MAX_LEVEL: VtLevel = 3
export const VT_MAX_GUARD = 6
export const VT_BASE_LIFE = 32
/** Life the second seat starts with to offset the first strike. */
export const VT_SECOND_SEAT_LIFE = 4

export const vtOther = (side: VtSide): VtSide =>
  side === 'player' ? 'rival' : 'player'

function nextRandom(state: VtBattle): number {
  state.rng = (state.rng + 0x6d2b79f5) | 0
  let t = state.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function shuffle<T>(state: VtBattle, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(state) * (i + 1))
    ;[items[i], items[j]] = [items[j]!, items[i]!]
  }
  return items
}

export function vtLeaderLife(team: VtTeam): number {
  return VT_BASE_LIFE + identityFor(team.lead).student.stats.grit
}

function sideState(team: VtTeam, deck: string[], bonus: number): VtSideState {
  const life = vtLeaderLife(team) + bonus
  return {
    lead: vtFighter(team.lead, team.allegiance),
    partner: vtFighter(team.partner, team.allegiance, true),
    bond: team.bond,
    life,
    maxLife: life,
    deck,
    hand: [],
    discard: [],
    lanes: Array.from({ length: VT_LANES }, () => null),
    levels: {},
  }
}

export function createVtBattle(
  player: VtTeam,
  rival: VtTeam,
  seed: number,
  options: VtBattleOptions = {},
): VtBattle {
  const mine = vtStarterDeck(player)
  const theirs = vtStarterDeck(rival)
  const cards: Record<string, VtCard> = {}
  for (const found of [
    ...mine.cards,
    ...theirs.cards,
    ...(options.extraCards ?? []),
  ])
    cards[found.id] = found
  const state: VtBattle = {
    version: 1,
    seed,
    rng: seed | 0,
    round: 1,
    turn: 'player',
    first: 'player',
    playsLeft: 1,
    sides: {
      player: sideState(
        player,
        [...(options.deckOverride?.player ?? mine.deck)],
        options.lifeBonus?.player ?? 0,
      ),
      rival: sideState(
        rival,
        [...(options.deckOverride?.rival ?? theirs.deck)],
        options.lifeBonus?.rival ?? 0,
      ),
    },
    cards,
    log: [],
    strikes: [],
    winner: null,
    nextUid: 1,
  }
  for (const side of ['player', 'rival'] as VtSide[]) {
    const own = state.sides[side]
    own.levels = { ...(options.startLevels?.[side] ?? {}) }
    shuffle(state, own.deck)
  }
  state.first = options.first ?? (nextRandom(state) < 0.5 ? 'player' : 'rival')
  state.turn = state.first
  const second = state.sides[vtOther(state.first)]
  second.life += VT_SECOND_SEAT_LIFE
  second.maxLife += VT_SECOND_SEAT_LIFE
  startTurn(state)
  state.playsLeft = 1
  return state
}

export function vtLevel(state: VtBattle, side: VtSide, cardId: string) {
  return (state.sides[side].levels[cardId] ?? 1) as VtLevel
}

function draw(state: VtBattle, side: VtSide, count: number) {
  const own = state.sides[side]
  for (let i = 0; i < count; i++) {
    if (!own.deck.length) {
      if (!own.discard.length) return
      own.deck = shuffle(state, own.discard.splice(0))
    }
    own.hand.push(own.deck.pop()!)
  }
}

function startTurn(state: VtBattle) {
  const own = state.sides[state.turn]
  for (const found of own.lanes) if (found) found.guard = 0
  draw(state, state.turn, Math.max(0, VT_HAND_SIZE - own.hand.length))
  state.playsLeft = VT_PLAYS
  state.strikes = []
}

function laneUnits(state: VtBattle, side: VtSide): VtUnit[] {
  return state.sides[side].lanes.filter((found): found is VtUnit => !!found)
}

function pickUnits(
  state: VtBattle,
  side: VtSide,
  lane: number,
  scope: VtScope,
): VtUnit[] {
  const foe = vtOther(side)
  const foes = state.sides[foe].lanes
  const allies = state.sides[side].lanes
  const near = (lanes: (VtUnit | null)[]) =>
    [lanes[lane - 1], lanes[lane + 1]].filter(
      (found): found is VtUnit => !!found,
    )
  const living = laneUnits(state, foe)
  switch (scope) {
    case 'target':
      return foes[lane] ? [foes[lane]!] : []
    case 'lane':
      return allies[lane] ? [allies[lane]!] : []
    case 'adjacentFoes':
      return near(foes)
    case 'adjacentAllies':
      return near(allies)
    case 'allFoes':
      return living
    case 'allies':
      return laneUnits(state, side)
    case 'weakestFoe':
      return living.length
        ? [[...living].sort((a, b) => a.hp - b.hp || a.uid - b.uid)[0]!]
        : []
    case 'strongestFoe':
      return living.length
        ? [
            [...living].sort(
              (a, b) => b.attack + b.hp - (a.attack + a.hp) || a.uid - b.uid,
            )[0]!,
          ]
        : []
    case 'randomFoe':
      return living.length
        ? [living[Math.floor(nextRandom(state) * living.length)]!]
        : []
    case 'woundedAlly': {
      const hurt = laneUnits(state, side).filter(
        (found) => found.hp < found.maxHp,
      )
      return hurt.length
        ? [hurt.sort((a, b) => a.hp - a.maxHp - (b.hp - b.maxHp))[0]!]
        : []
    }
  }
}

function hurtUnit(state: VtBattle, side: VtSide, target: VtUnit, n: number) {
  const blocked = Math.min(target.guard, n)
  target.guard -= blocked
  target.hp -= n - blocked
  if (target.hp <= 0) {
    const lanes = state.sides[side].lanes
    const lane = lanes.indexOf(target)
    if (lane >= 0) lanes[lane] = null
    state.log.push(`${target.name} is knocked out.`)
    return true
  }
  return false
}

function hurtLeader(state: VtBattle, side: VtSide, n: number) {
  const own = state.sides[side]
  own.life = Math.max(0, own.life - n)
  if (own.life <= 0 && !state.winner) state.winner = vtOther(side)
}

function summonUnit(
  state: VtBattle,
  side: VtSide,
  lane: number,
  name: string,
  attack: number,
  hp: number,
) {
  const lanes = state.sides[side].lanes
  const order = Array.from({ length: VT_LANES }, (_, i) => i).sort(
    (a, b) => Math.abs(a - lane) - Math.abs(b - lane) || a - b,
  )
  const open = order.find((i) => !lanes[i])
  if (open === undefined) return
  lanes[open] = {
    uid: state.nextUid++,
    cardId: `token-${name}`,
    name,
    level: 1,
    attack,
    hp,
    maxHp: hp,
    guard: 0,
    stunned: false,
    art: null,
    token: true,
  }
}

function promoteHand(state: VtBattle, side: VtSide, n: number, except: string) {
  const own = state.sides[side]
  let left = n
  for (const id of own.hand) {
    if (left <= 0) return
    if (id === except) continue
    const level = vtLevel(state, side, id)
    if (level < VT_MAX_LEVEL) {
      own.levels[id] = (level + 1) as VtLevel
      left--
    }
  }
}

function applyEffect(
  state: VtBattle,
  side: VtSide,
  lane: number,
  effect: VtEffect,
  source: VtUnit | null,
  cardId: string,
) {
  const foe = vtOther(side)
  const own = state.sides[side]
  switch (effect.do) {
    case 'damage': {
      const targets = pickUnits(state, side, lane, effect.to)
      if (!targets.length && effect.to === 'target' && !source)
        hurtLeader(state, foe, effect.n)
      for (const target of targets) hurtUnit(state, foe, target, effect.n)
      return
    }
    case 'heal':
      for (const target of pickUnits(state, side, lane, effect.to))
        target.hp = Math.min(target.maxHp, target.hp + effect.n)
      return
    case 'guard':
      for (const target of pickUnits(state, side, lane, effect.to))
        target.guard = Math.min(VT_MAX_GUARD, target.guard + effect.n)
      return
    case 'power':
      for (const target of pickUnits(state, side, lane, effect.to))
        target.attack += effect.n
      return
    case 'stun':
      for (const target of pickUnits(state, side, lane, effect.to))
        target.stunned = true
      return
    case 'leader':
      hurtLeader(state, foe, effect.n)
      return
    case 'mend':
      own.life = Math.min(own.maxLife, own.life + effect.n)
      return
    case 'draw':
      draw(state, side, effect.n)
      return
    case 'promote':
      promoteHand(state, side, effect.n, cardId)
      return
    case 'summon':
      summonUnit(state, side, lane, effect.name, effect.attack, effect.hp)
  }
}

export interface VtPlayCheck {
  ok: boolean
  reason?: string
}

export function vtCanPlay(
  state: VtBattle,
  side: VtSide,
  handIndex: number,
  lane: number,
): VtPlayCheck {
  if (state.winner) return { ok: false, reason: 'The fight is over.' }
  if (state.turn !== side) return { ok: false, reason: 'Not your turn.' }
  if (state.playsLeft <= 0) return { ok: false, reason: 'No plays left.' }
  const id = state.sides[side].hand[handIndex]
  if (!id) return { ok: false, reason: 'No such card.' }
  if (lane < 0 || lane >= VT_LANES)
    return { ok: false, reason: 'No such lane.' }
  const found = state.cards[id]
  if (!found) return { ok: false, reason: 'Unknown card.' }
  if (found.kind === 'fighter' && state.sides[side].lanes[lane])
    return { ok: false, reason: 'That lane is already held.' }
  return { ok: true }
}

function cloneBattle(state: VtBattle): VtBattle {
  return JSON.parse(JSON.stringify(state)) as VtBattle
}

export function vtPlay(
  input: VtBattle,
  side: VtSide,
  handIndex: number,
  lane: number,
): VtBattle {
  const check = vtCanPlay(input, side, handIndex, lane)
  if (!check.ok) throw new Error(check.reason)
  const state = cloneBattle(input)
  const own = state.sides[side]
  const id = own.hand.splice(handIndex, 1)[0]!
  const found = state.cards[id]!
  const level = vtLevel(state, side, id)
  const stage = vtStageOf(found, level)
  let source: VtUnit | null = null
  if (found.kind === 'fighter') {
    source = {
      uid: state.nextUid++,
      cardId: id,
      name: found.name,
      level,
      attack: stage.attack ?? 0,
      hp: stage.hp ?? 1,
      maxHp: stage.hp ?? 1,
      guard: 0,
      stunned: false,
      art: found.art,
      token: false,
    }
    own.lanes[lane] = source
  }
  state.log.push(
    `${side === 'player' ? 'You' : own.lead.alias} played ${found.name} (L${level}).`,
  )
  for (const effect of stage.effects) {
    applyEffect(state, side, lane, effect, source, id)
    if (state.winner) break
  }
  own.discard.push(id)
  if (level < VT_MAX_LEVEL) {
    own.levels[id] = (level + 1) as VtLevel
    state.log.push(`${found.name} evolves to L${level + 1}.`)
  }
  state.playsLeft -= 1
  return state
}

function strike(state: VtBattle, side: VtSide) {
  const foe = vtOther(side)
  const lanes = state.sides[side].lanes
  for (let lane = 0; lane < VT_LANES; lane++) {
    const attacker = lanes[lane]
    if (!attacker || state.winner) continue
    if (attacker.stunned) {
      attacker.stunned = false
      continue
    }
    if (attacker.attack <= 0) continue
    const defender = state.sides[foe].lanes[lane]
    if (defender) {
      const defeated = hurtUnit(state, foe, defender, attacker.attack)
      state.strikes.push({
        side,
        lane,
        attacker: attacker.name,
        target: defender.name,
        damage: attacker.attack,
        defeated,
      })
    } else {
      hurtLeader(state, foe, attacker.attack)
      state.strikes.push({
        side,
        lane,
        attacker: attacker.name,
        target: state.sides[foe].lead.alias,
        damage: attacker.attack,
        defeated: state.sides[foe].life <= 0,
      })
    }
  }
}

function settleRoundLimit(state: VtBattle) {
  if (state.winner || state.round <= VT_ROUND_LIMIT) return
  const share = (side: VtSide) =>
    state.sides[side].life / state.sides[side].maxLife
  const diff = share('player') - share('rival')
  state.winner = diff > 0 ? 'player' : diff < 0 ? 'rival' : 'draw'
  state.log.push('The bell rings: the fight goes to the judges.')
}

/** Strike, discard the hand, and hand the turn to the other side. */
export function vtEndTurn(input: VtBattle): VtBattle {
  if (input.winner) return input
  const state = cloneBattle(input)
  const side = state.turn
  state.strikes = []
  strike(state, side)
  const own = state.sides[side]
  own.discard.push(...own.hand.splice(0))
  if (state.winner) return state
  state.turn = vtOther(side)
  if (state.turn === state.first) state.round += 1
  settleRoundLimit(state)
  if (state.winner) return state
  const strikes = state.strikes
  startTurn(state)
  state.strikes = strikes
  return state
}

export function vtLegalPlays(
  state: VtBattle,
  side: VtSide,
): { handIndex: number; lane: number }[] {
  const plays: { handIndex: number; lane: number }[] = []
  const hand = state.sides[side].hand
  hand.forEach((_, handIndex) => {
    for (let lane = 0; lane < VT_LANES; lane++)
      if (vtCanPlay(state, side, handIndex, lane).ok)
        plays.push({ handIndex, lane })
  })
  return plays
}
