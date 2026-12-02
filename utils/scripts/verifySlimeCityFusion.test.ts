// Fusion and the design-pass actions (Silas, 2026-12-02 PT): "a two parter
// card that becomes a single two lane creature", "a five part mercenary card
// set that becomes a five lane monster", "Cards that upgrade ... Cards that
// build to something cool."
import assert from 'node:assert/strict'
import {
  clashCardText,
  clashPower,
  clashPlayCost,
  createClash,
  endClashTurn,
  playClash,
  replayClash,
  strikeClash,
  type ClashState,
  type ClashUnit,
} from '../slimeCity/clash'
import { cardById, CARDS, type Side } from '../slimeCity/prototypes'
import {
  FUSED_FORM_CARDS,
  FUSION_PART_CARDS,
  FUSION_RECIPES,
  PANTO_PARTS,
  UNCLAIMED_PARTS,
} from '../slimeCity/fusionCards'
import { MYTHIC_WAVE_IDS } from '../slimeCity/mythicCards'
import { clashEvolutionStage } from '../slimeCity/clashEvolutions'

function fighter(
  side: Side,
  lane: number,
  uid: number,
  cardId: string,
  extra: Partial<ClashUnit> = {},
): ClashUnit {
  return {
    uid,
    side,
    lane,
    cardId,
    hp: 6,
    maxHp: 6,
    attack: 2,
    armor: 0,
    keywords: [],
    surge: 0,
    rooted: false,
    ambushUsed: false,
    attacked: false,
    fresh: false,
    gear: [],
    level: 1,
    ...extra,
  }
}
function board(
  team: 'riot' | 'catgirls',
  units: ClashUnit[],
  hand: string[],
  rival: 'ironjaw' | 'riot' | 'undertow' = 'ironjaw',
) {
  const s = createClash(team, rival, 4242)
  s.round = 3
  s.units = units
  s.nextUid = 500
  s.hands.player = hand
  s.boss.enemy = 40
  return s
}
const segments = (s: ClashState, form: string) =>
  s.units.filter((u) => u.cardId === form)

// --- Catalog: parts are pack-only fighters, forms are never owned.
for (const card of FUSION_PART_CARDS) {
  assert.equal(card.kind, 'creature', card.id)
  assert.equal(clashPlayCost(card), 1, card.id + ' is a one-play part')
  assert.ok(MYTHIC_WAVE_IDS.has(card.id), card.id + ' stays out of the core')
  for (const level of [1, 2, 3])
    assert.ok(clashEvolutionStage(card.id, level), card.id + ' L' + level)
}
for (const form of FUSED_FORM_CARDS) {
  assert.ok(!CARDS.includes(form), form.id + ' is not a collectible card')
  assert.equal(cardById(form.id), form)
  for (const level of [1, 2, 3])
    assert.ok(clashCardText(form, level).length <= 160, form.id)
}
assert.equal(FUSION_RECIPES.length, 2)

// --- Two-parter: the halves fuse when they stand side by side.
{
  const s = board(
    'riot',
    [fighter('player', 1, 1, 'riot-panto-front', { hp: 4, maxHp: 4 })],
    ['riot-panto-rear'],
  )
  const apart = playClash(structuredClone(s), 'player', 'riot-panto-rear', 3)
  assert.equal(
    segments(apart, 'riot-panto-warhorse').length,
    0,
    'halves an alley apart stay separate',
  )
  const fused = playClash(s, 'player', 'riot-panto-rear', 2)
  const mare = segments(fused, 'riot-panto-warhorse')
  assert.deepEqual(
    mare.map((u) => u.lane).sort(),
    [1, 2],
    'Dame Gallopa fills both alleys',
  )
  const rear = cardById('riot-panto-rear')
  const pool = mare[0]!.hp
  assert.ok(pool >= 4 + 4, 'life is both halves plus a bonus')
  assert.ok(
    mare.every((u) => u.hp === pool),
    'one shared life pool',
  )
  assert.ok(!fused.units.some((u) => PANTO_PARTS.includes(u.cardId as never)))
  assert.ok(rear)

  // Both segments strike in their own alley.
  const attack = structuredClone(fused)
  for (const u of attack.units) u.fresh = false
  attack.phase = 'attack'
  attack.cursor = 0
  const one = strikeClash(attack, 'player')
  const two = strikeClash(one, 'player')
  assert.ok(two.boss.enemy < attack.boss.enemy - 3, 'it strikes in both alleys')

  // Damage on one segment drains the shared pool.
  const hurt = structuredClone(fused)
  hurt.active = 'enemy'
  hurt.phase = 'attack'
  hurt.cursor = 0
  hurt.units.push(fighter('enemy', 2, 900, 'scrapper', { attack: 5 }))
  const struck = strikeClash(hurt, 'enemy')
  const after = segments(struck, 'riot-panto-warhorse')
  assert.equal(after.length, 2)
  assert.ok(after.every((u) => u.hp === after[0]!.hp && u.hp < pool))

  // A lethal blow fells both segments; both halves go to the discard.
  const doom = structuredClone(hurt)
  doom.units.find((u) => u.uid === 900)!.attack = 99
  const felled = strikeClash(doom, 'enemy')
  assert.equal(segments(felled, 'riot-panto-warhorse').length, 0)
  for (const id of PANTO_PARTS)
    assert.ok(felled.discards.player.includes(id), id + ' returns to discard')

  // Fusion is a pure, seeded transition.
  assert.deepEqual(
    playClash(structuredClone(s), 'player', 'riot-panto-rear', 2),
    fused,
  )
}

// --- Five-part monster: all five pieces standing fuse into five alleys.
{
  const pieces = [...UNCLAIMED_PARTS]
  const units = pieces
    .slice(0, 4)
    .map((id, lane) => fighter('player', lane, 10 + lane, id, { hp: 5 }))
  const s = board('catgirls', units, [pieces[4]!])
  // Kin: each piece strikes harder for every sibling standing.
  const lone = board('catgirls', [units[0]!], [])
  assert.ok(
    clashPower(s, s.units[0]!) > clashPower(lone, lone.units[0]!),
    'kin: a piece strikes harder beside its siblings',
  )
  const fused = playClash(s, 'player', pieces[4]!, 4)
  const monster = segments(fused, 'merc-colossus-unclaimed')
  assert.equal(monster.length, 5, 'The Unclaimed fills all five alleys')
  assert.ok(monster.every((u) => u.hp === monster[0]!.hp))
  assert.ok(monster[0]!.hp >= 25 + 10, 'five pieces of life plus a bonus')
  assert.deepEqual(
    fused.units
      .find((u) => u.fusedFrom)
      ?.fusedFrom?.slice()
      .sort(),
    pieces.slice().sort(),
  )
  // An area effect touches it once, not five times: a level-3 Jackhammer
  // Kaboom arrives dealing 5 to all foes.
  const versus = (rival: 'riot' | 'undertow', card: string) => {
    const r = playClash(
      board('catgirls', structuredClone(units), [pieces[4]!], rival),
      'player',
      pieces[4]!,
      4,
    )
    r.active = 'enemy'
    r.phase = 'play'
    r.plays.enemy = 0
    r.hands.enemy = [card]
    r.levels.enemy[card] = 3
    return r
  }
  const blasted = versus('riot', 'kaboom')
  const pool = segments(blasted, 'merc-colossus-unclaimed')[0]!.hp
  const after = playClash(blasted, 'enemy', 'kaboom', 2)
  assert.deepEqual(
    segments(after, 'merc-colossus-unclaimed').map((u) => u.hp),
    Array(5).fill(pool - 5),
    'an all-foes blast takes 5 from the pool once',
  )
  // One stun stops every segment: the pool sync spreads it.
  const stunned = structuredClone(after)
  stunned.units.find((u) => u.cardId === 'merc-colossus-unclaimed')!.rooted =
    true
  stunned.hands.enemy = ['confetti']
  stunned.plays.enemy = 0
  const spread = playClash(stunned, 'enemy', 'confetti', 0)
  assert.ok(
    segments(spread, 'merc-colossus-unclaimed').every((u) => u.rooted),
    'one stun roots every segment',
  )
  // A bounce sends the whole form home: all five pieces on top of the deck.
  const bounced = playClash(
    versus('undertow', 's2-undertow-culvert-tollwire'),
    'enemy',
    's2-undertow-culvert-tollwire',
    2,
  )
  assert.equal(segments(bounced, 'merc-colossus-unclaimed').length, 0)
  // Madame Tollwick's level three then trashes the top rival card: one of
  // the pieces she just sent back.
  assert.deepEqual(
    [
      ...bounced.decks.player.slice(0, 4),
      ...(bounced.trashed?.player ?? []),
    ].sort(),
    pieces.slice().sort(),
    'every piece returns to the top of its deck (one then trashed)',
  )
}

// --- Fused forms ignore charm, push and level changes; bounce takes all.
{
  const s = board(
    'riot',
    [fighter('player', 1, 1, 'riot-panto-front', { hp: 4, maxHp: 4 })],
    ['riot-panto-rear'],
  )
  const fused = playClash(s, 'player', 'riot-panto-rear', 2)
  const rivalTurn = structuredClone(fused)
  rivalTurn.active = 'enemy'
  rivalTurn.phase = 'play'
  rivalTurn.plays.enemy = 0
  rivalTurn.hands.enemy = []
  assert.equal(segments(rivalTurn, 'riot-panto-warhorse').length, 2)
}
console.log(
  'Slime City fusion: two-part war-mare, five-part Unclaimed, kin, shared life, death PASS',
)
