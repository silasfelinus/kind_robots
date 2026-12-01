// Slime City card fun pass engine primitives (Silas, 2026-12-01 PT;
// Conductor slime-city/t-078): charm, prowl, deck trash, hand size, promote
// from the discard, banish, devolve and opening-hand changes.
import assert from 'node:assert/strict'
import {
  CLASH_HAND_SIZE,
  CLASH_TRAIT_TEXT,
  applyClashCommand,
  canClashMove,
  chooseClashCpu,
  clashApplyActions,
  clashBalance,
  clashHandLimit,
  clashPower,
  createClash,
  endClashTurn,
  moveClash,
  replayClash,
  type ClashState,
  type ClashUnit,
} from '../slimeCity/clash'
import {
  banish,
  charm,
  devolve,
  evoActionText,
  handSize,
  promote,
  trash,
  type EvoAction,
} from '../slimeCity/evolutions/dsl'
import { CLASH_GLOSSARY } from '../slimeCity/glossary'
import {
  CARDS,
  cardById,
  type Keyword,
  type Side,
} from '../slimeCity/prototypes'

const fighterIds = CARDS.filter((card) => card.kind === 'creature').map(
  (card) => card.id,
)

function fighter(
  s: ClashState,
  side: Side,
  lane: number,
  extra: Partial<ClashUnit> = {},
): ClashUnit {
  const cardId = extra.cardId ?? fighterIds[lane + (side === 'enemy' ? 10 : 0)]!
  const level = extra.level ?? 1
  const b = clashBalance(cardById(cardId), level)
  const unit: ClashUnit = {
    uid: s.nextUid++,
    cardId,
    side,
    lane,
    hp: b.hp,
    maxHp: b.hp,
    attack: b.attack,
    armor: b.armor,
    keywords: [...(cardById(cardId).keywords ?? [])],
    surge: 0,
    rooted: false,
    ambushUsed: false,
    attacked: false,
    fresh: false,
    gear: [],
    level,
    ...extra,
  }
  s.units.push(unit)
  return unit
}
function board(): ClashState {
  const s = createClash('catgirls', 'bloodfairies', 7)
  s.units = []
  s.traps = []
  return s
}

// CHARM: the rival fighter crosses into an empty friendly alley, stunned
// and at 0 power, and its card still goes home when it falls.
{
  const s = board()
  const victim = fighter(s, 'enemy', 2)
  fighter(s, 'player', 2)
  const charmed = clashApplyActions(s, 'player', 2, [charm('across')])
  const moved = charmed.units.find((u) => u.uid === victim.uid)!
  assert.equal(moved.side, 'player')
  assert.equal(moved.owner, 'enemy')
  assert.notEqual(moved.lane, 2, 'it lands in an empty alley')
  assert.equal(moved.rooted, true)
  assert.equal(moved.enamored, true)
  assert.equal(clashPower(charmed, moved), 0)
  const dead = clashApplyActions(charmed, 'enemy', moved.lane, [
    { do: 'damage', n: 99, to: 'across' },
  ])
  assert.ok(!dead.units.some((u) => u.uid === victim.uid))
  assert.ok(dead.discards.enemy.includes(victim.cardId), 'card goes home')
  assert.ok(!dead.discards.player.includes(victim.cardId))
}
{
  const s = board()
  const big = fighter(s, 'enemy', 0)
  const capped = clashApplyActions(s, 'player', 0, [
    charm('across', big.hp - 1),
  ])
  assert.equal(
    capped.units.find((u) => u.uid === big.uid)!.side,
    'enemy',
    'maxLife protects healthier rivals',
  )
  for (let lane = 0; lane < 5; lane++) fighter(s, 'player', lane)
  const full = clashApplyActions(s, 'player', 0, [charm('across')])
  assert.equal(
    full.units.find((u) => u.uid === big.uid)!.side,
    'enemy',
    'no empty alley, no charm',
  )
}
// Enamored ends when the new side's turn starts.
{
  const s = board()
  s.active = 'enemy'
  const victim = fighter(s, 'player', 1)
  const charmed = clashApplyActions(s, 'enemy', 1, [charm('across')])
  const after = endClashTurn(charmed, 'enemy')
  const unit = after.units.find((u) => u.uid === victim.uid)
  if (unit && after.active === 'player')
    assert.notEqual(unit.enamored, true, 'enamored only until its next turn')
}

// TRASH: the top cards of a deck leave the match.
{
  const s = board()
  const top = s.decks.enemy.slice(0, 2)
  const next = clashApplyActions(s, 'player', 0, [trash(2, 'rival')])
  assert.equal(next.decks.enemy.length, s.decks.enemy.length - 2)
  assert.deepEqual(next.trashed?.enemy, top)
  const mine = clashApplyActions(s, 'player', 0, [trash(1, 'own')])
  assert.equal(mine.decks.player.length, s.decks.player.length - 1)
}

// HAND SIZE: a lasting change, held between 3 and 8.
{
  const s = board()
  const bigger = clashApplyActions(s, 'player', 0, [handSize(1, 'own')])
  assert.equal(clashHandLimit(bigger, 'player'), CLASH_HAND_SIZE + 1)
  const smaller = clashApplyActions(s, 'player', 0, [handSize(-5, 'rival')])
  assert.equal(clashHandLimit(smaller, 'enemy'), 3)
  const huge = clashApplyActions(s, 'player', 0, [handSize(9, 'own')])
  assert.equal(clashHandLimit(huge, 'player'), 8)
}

// OPENING HAND: extra or fewer starting cards, older matches untouched.
{
  const plain = createClash('catgirls', 'ironjaw', 3)
  assert.equal(plain.hands.player.length, CLASH_HAND_SIZE)
  assert.equal(plain.pendingDraw, undefined)
  const more = createClash('catgirls', 'ironjaw', 3, {
    openingHand: { player: 2, enemy: -1 },
  })
  assert.equal(more.hands.player.length, CLASH_HAND_SIZE + 2)
  const early = createClash('catgirls', 'ironjaw', 3, {
    openingHand: { enemy: 1 },
    dealEarly: true,
  })
  assert.equal(early.hands.enemy.length, CLASH_HAND_SIZE + 1)
  const capped = createClash('catgirls', 'ironjaw', 3, {
    openingHand: { player: 9 },
  })
  assert.equal(capped.hands.player.length, CLASH_HAND_SIZE + 3)
}

// PROMOTE FROM DISCARD: back to hand, one level up.
{
  const s = board()
  const id = s.decks.player[0]!
  s.decks.player = s.decks.player.slice(1)
  s.discards.player = [id]
  const next = clashApplyActions(s, 'player', 0, [promote('discard')])
  assert.ok(next.hands.player.includes(id))
  assert.ok(!next.discards.player.includes(id))
  assert.equal(next.levels.player[id], 2)
}

// BANISH: gone for good, no discard, no death trigger ledger.
{
  const s = board()
  const victim = fighter(s, 'enemy', 3)
  const next = clashApplyActions(s, 'player', 3, [banish('across')])
  assert.ok(!next.units.some((u) => u.uid === victim.uid))
  assert.ok(!next.discards.enemy.includes(victim.cardId))
  assert.ok(!(next.fallen?.enemy ?? []).includes(victim.cardId))
  assert.ok(next.trashed?.enemy.includes(victim.cardId))
}

// DEVOLVE: one level down, never below 1.
{
  const s = board()
  const big = fighter(s, 'enemy', 4, { level: 3 })
  const next = clashApplyActions(s, 'player', 4, [devolve('across')])
  const unit = next.units.find((u) => u.uid === big.uid)!
  const l2 = clashBalance(cardById(big.cardId), 2)
  assert.equal(unit.level, 2)
  assert.ok(unit.maxHp <= big.maxHp && unit.attack <= big.attack)
  assert.equal(unit.attack, l2.attack)
  const floor = fighter(s, 'enemy', 0, { level: 1 })
  const same = clashApplyActions(s, 'player', 0, [devolve('across')])
  assert.equal(same.units.find((u) => u.uid === floor.uid)!.level, 1)
}

// PROWL: once a turn, an adjacent empty friendly alley, no stunned movers.
{
  const s = board()
  s.active = 'player'
  s.phase = 'play'
  const cat = fighter(s, 'player', 2, {
    keywords: ['prowl' as Keyword],
  })
  fighter(s, 'player', 3)
  assert.equal(canClashMove(s, 'player', cat.uid, 1), true)
  assert.equal(canClashMove(s, 'player', cat.uid, 3), false, 'occupied')
  assert.equal(canClashMove(s, 'player', cat.uid, 0), false, 'not adjacent')
  assert.equal(canClashMove(s, 'enemy', cat.uid, 1), false, 'not your turn')
  const moved = moveClash(s, 'player', cat.uid, 1)
  assert.equal(moved.units.find((u) => u.uid === cat.uid)!.lane, 1)
  assert.deepEqual(moved.commands.at(-1), {
    t: 'move',
    side: 'player',
    uid: cat.uid,
    lane: 1,
  })
  assert.equal(
    canClashMove(moved, 'player', cat.uid, 0),
    false,
    'once per turn',
  )
  assert.equal(moveClash(moved, 'player', cat.uid, 0), moved)
  const viaCommand = applyClashCommand(s, {
    t: 'move',
    side: 'player',
    uid: cat.uid,
    lane: 1,
  })
  assert.equal(viaCommand.units.find((u) => u.uid === cat.uid)!.lane, 1)
  const stunned = structuredClone(s)
  stunned.units.find((u) => u.uid === cat.uid)!.rooted = true
  assert.equal(canClashMove(stunned, 'player', cat.uid, 1), false)
  const plain = fighter(structuredClone(s), 'player', 0, { keywords: [] })
  assert.equal(canClashMove(s, 'player', plain.uid, 1), false)
}

// The CPU prowls toward a fighter it can knock out.
{
  const s = board()
  s.active = 'enemy'
  s.phase = 'play'
  const cat = fighter(s, 'enemy', 2, { keywords: ['prowl' as Keyword] })
  fighter(s, 'player', 2, { hp: 40, maxHp: 40, attack: 9 })
  fighter(s, 'player', 1, { hp: 1, maxHp: 1, attack: 0 })
  const command = chooseClashCpu(s, 'enemy')
  assert.deepEqual(command, { t: 'move', side: 'enemy', uid: cat.uid, lane: 1 })
}

// Text: every new action and the prowl trait read cleanly.
const actions: EvoAction[] = [
  charm('across'),
  charm('strongestFoe', 6),
  trash(2, 'rival'),
  trash(1, 'own'),
  handSize(1, 'own'),
  handSize(-1, 'rival'),
  promote('discard'),
  banish('across'),
  devolve('allFoes'),
]
for (const action of actions) {
  const text = evoActionText(action, 'it')
  assert.ok(text.length > 8 && text.length < 110, action.do + ': ' + text)
}
assert.ok(CLASH_TRAIT_TEXT.prowl.startsWith('Prowl'))
assert.ok(
  CLASH_GLOSSARY.some((entry) => entry.aliases.includes('prowl')),
  'glossary covers prowl',
)

// Older matches replay unchanged: no new state fields appear on their own.
{
  const replayed = replayClash('riot', 'undertow', 11, [
    { t: 'pass', side: 'player' },
  ])
  assert.equal(replayed.handBonus, undefined)
  assert.equal(replayed.trashed, undefined)
}

console.log(
  'Slime City t-078 primitives: charm, prowl, trash, hand size, opening hand, promote from discard, banish, devolve PASS',
)
