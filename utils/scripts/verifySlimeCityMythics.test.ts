// Slime City mythic wave (Conductor slime-city/t-080; Silas, 2026-12-01 PT):
// "Mythics should really feel like mythics." "Each faction should have some
// holy fuck cards. As well as ways to remove holy fuck cards."
import assert from 'node:assert/strict'
import {
  CLASH_MAX_LEVEL,
  clashApplyActions,
  clashBalance,
  clashDeck,
  createClash,
  replayClash,
  type ClashState,
  type ClashUnit,
} from '../slimeCity/clash'
import {
  CLASH_EVOLUTIONS,
  clashEvolutionStage,
} from '../slimeCity/clashEvolutions'
import { alleyDeck } from '../slimeCity/alleys'
import { BASE_CARD_SET } from '../slimeCity/baseCollection'
import {
  MYTHIC_ANSWER_RARE_IDS,
  MYTHIC_CARDS,
  MYTHIC_IDS,
  MYTHIC_WAVE_IDS,
} from '../slimeCity/mythicCards'
import { MYTHIC_PACK_ODDS, PACK_POOL, rarityOf } from '../slimeCity/progression'
import { CARDS, TEAMS, cardById, type Side } from '../slimeCity/prototypes'
import type { EvoAction } from '../slimeCity/evolutions/dsl'
import {
  mythicClashDeck,
  playClashCpuGame,
  sweepClash,
} from './slimeCityClashBalanceReport'

// Roster: two mythics per crew, three mercenary mythics (Zuzu, Koala
// Assassin joined 2026-12-07 PT), one rare answer per crew; all of them are
// pack unlocks.
assert.equal(MYTHIC_CARDS.length, 21)
assert.equal(MYTHIC_WAVE_IDS.size, 21)
for (const crew of TEAMS) {
  const wave = MYTHIC_CARDS.filter((card) => card.team === crew.id)
  assert.equal(
    wave.filter((card) => rarityOf(card) === 'mythic').length,
    2,
    crew.id + ' has two mythics',
  )
  assert.equal(
    wave.filter((card) => rarityOf(card) === 'rare').length,
    1,
    crew.id + ' has one rare answer',
  )
}
assert.equal(
  MYTHIC_CARDS.filter(
    (card) => card.team === 'mercenary' && rarityOf(card) === 'mythic',
  ).length,
  3,
)
for (const card of MYTHIC_CARDS) {
  assert.ok(CARDS.includes(card), card.id + ' joins the catalog')
  assert.ok(!BASE_CARD_SET.has(card.id), card.id + ' is never a base card')
  assert.ok(
    PACK_POOL.some((c) => c.id === card.id),
    card.id + ' is in the pack pool',
  )
  assert.ok(CLASH_EVOLUTIONS[card.id], card.id + ' has a crafted evolution')
  assert.ok(card.text.length >= 65, card.id + ' has real flavor')
  for (const team of TEAMS) {
    assert.ok(!clashDeck(team.id).includes(card.id), 'not in default decks')
    assert.ok(!alleyDeck(team.id).includes(card.id), 'not in alley decks')
  }
}
assert.ok(MYTHIC_PACK_ODDS > 0.1 && MYTHIC_PACK_ODDS < 0.15)

// Every mythic level three does something on the board: it arrives with an
// effect or keeps acting each turn.
for (const id of MYTHIC_IDS) {
  const l3 = clashEvolutionStage(id, CLASH_MAX_LEVEL)!
  assert.ok(
    l3.abilities.some((ab) => ab.when === 'enter' || ab.when === 'turnStart'),
    id + ' level three changes the board',
  )
}

// Every crew can remove a mythic: its answer banishes, devolves, charms or
// knocks out at every level.
const REMOVAL = new Set(['banish', 'devolve', 'charm', 'execute'])
const removes = (actions: readonly EvoAction[]): boolean =>
  actions.some(
    (a) =>
      REMOVAL.has(a.do) ||
      ((a.do === 'if' || a.do === 'chance') && removes(a.then)),
  )
for (const id of MYTHIC_ANSWER_RARE_IDS)
  for (let level = 1; level <= CLASH_MAX_LEVEL; level++)
    assert.ok(
      clashEvolutionStage(id, level)!.abilities.some((ab) => removes(ab.do)),
      id + ' L' + level + ' removes or shrinks a threat',
    )

// ---------------------------------------------------------------- engine
function fighter(
  s: ClashState,
  side: Side,
  lane: number,
  cardId: string,
  level = 1,
  extra: Partial<ClashUnit> = {},
): ClashUnit {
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
  const s = createClash('riot', 'ironjaw', 5)
  s.units = []
  s.traps = []
  return s
}

// Cold Clutch Egg: the 0-power dud that becomes the apex.
{
  const egg = cardById('m1-ironjaw-cold-clutch-egg')
  const [l1, l2, l3] = [1, 2, 3].map((level) => clashBalance(egg, level))
  assert.equal(l1!.attack, 0, 'the egg never strikes')
  assert.equal(l1!.plays, 1, 'a cheap egg, like the Scorch dud')
  assert.ok(l1!.hp >= 8 && l1!.armor === 1, 'the egg is all shell')
  assert.ok(l2!.attack >= 3 && l3!.attack > l2!.attack, 'it hatches and grows')
}

// Ringmistress: allied Volatile bursts deal double while she stands.
{
  const s = board()
  fighter(s, 'player', 0, 'm1-riot-ringmistress', 3)
  fighter(s, 'player', 2, 's3-riot-bottle-rocket', 1, { hp: 1 })
  const foe = fighter(s, 'enemy', 2, 'scrapper', 1, {
    hp: 20,
    maxHp: 20,
    armor: 0,
  })
  const after = clashApplyActions(s, 'enemy', 2, [
    { do: 'damage', n: 9, to: 'across' },
  ])
  assert.equal(after.units.find((u) => u.uid === foe.uid)!.hp, 18)
  const alone = board()
  fighter(alone, 'player', 2, 's3-riot-bottle-rocket', 1, { hp: 1 })
  const lone = fighter(alone, 'enemy', 2, 'scrapper', 1, {
    hp: 20,
    maxHp: 20,
    armor: 0,
  })
  const plain = clashApplyActions(alone, 'enemy', 2, [
    { do: 'damage', n: 9, to: 'across' },
  ])
  assert.equal(plain.units.find((u) => u.uid === lone.uid)!.hp, 19)
}

// Answers really answer: banish skips Mother of Nine's spare lives, devolve
// strips a level-three mythic, charm takes one across.
{
  const s = board()
  const mother = fighter(s, 'enemy', 1, 'm1-catgirls-mother-of-nine', 3, {
    lastChance: 'm1-catgirls-mother-of-nine',
  })
  const gone = clashApplyActions(
    s,
    'player',
    1,
    clashEvolutionStage('m1-riot-vanishing-cabinet', 3)!.abilities[0]!.do,
    { targetUid: mother.uid },
  )
  assert.ok(!gone.units.some((u) => u.uid === mother.uid), 'banished')
  assert.ok(!gone.discards.enemy.includes(mother.cardId), 'no return')
}
{
  const s = board()
  const apex = fighter(s, 'enemy', 3, 'm1-ironjaw-cold-clutch-egg', 3)
  const warden = clashEvolutionStage('m1-ironjaw-containment-warden', 1)!
  const after = clashApplyActions(s, 'player', 3, warden.abilities[0]!.do)
  assert.equal(after.units.find((u) => u.uid === apex.uid)!.level, 2)
}
{
  const s = board()
  const big = fighter(s, 'enemy', 4, 'm1-ironjaw-sewer-leviathan', 3)
  const ballad = clashEvolutionStage('m1-bloodfairies-heartbreak-ballad', 3)!
  const after = clashApplyActions(s, 'player', 4, ballad.abilities[0]!.do, {
    targetUid: big.uid,
  })
  assert.equal(after.units.find((u) => u.uid === big.uid)!.side, 'player')
}

// Mythic decks are legal 20-card decks that play and replay exactly.
for (const team of TEAMS) {
  const deck = mythicClashDeck(team.id)
  assert.equal(deck.length, 20)
  assert.equal(new Set(deck).size, 20)
  assert.equal(
    deck.filter((id) => MYTHIC_WAVE_IDS.has(id)).length,
    4,
    team.id + ' carries its wave and a mercenary mythic',
  )
}
{
  const s = playClashCpuGame('bloodfairies', 'exchange', 31, mythicClashDeck)
  assert.ok(s.victor, 'a mythic game finishes')
  const decks = {
    player: mythicClashDeck('bloodfairies'),
    enemy: mythicClashDeck('exchange'),
  }
  assert.deepEqual(
    replayClash('bloodfairies', 'exchange', 31, s.commands, { decks }),
    s,
    'a mythic game replays exactly',
  )
}

// Balance with mythics on both sides: the acceptance band of the main Clash
// sweep. The 150-seed sweep is `npm run balance:slime-city-clash-mythics`.
const sweep = sweepClash(16, 4200, mythicClashDeck)
const rates = Object.fromEntries(
  Object.entries(sweep.crews).map(([crew, r]) => [crew, r.wins / r.games]),
)
console.log(
  'Mythic-deck crew win rates (16 seeds):',
  Object.fromEntries(
    Object.entries(rates).map(([crew, r]) => [
      crew,
      (r * 100).toFixed(1) + '%',
    ]),
  ),
)
for (const [crew, rate] of Object.entries(rates))
  assert.ok(rate > 0.4 && rate < 0.6, crew + ' stays in band with mythics')
assert.ok(sweep.roundLimit / sweep.games < 0.1, 'mythic games still end')
const unplayed = MYTHIC_CARDS.filter((card) => !sweep.cards[card.id]?.played)
assert.deepEqual(
  unplayed.map((card) => card.id),
  [],
  'the CPU plays every mythic and every answer',
)

console.log(
  'Slime City mythic wave: 14 mythics, 6 rare answers, pack-only, board-changing level threes, working answers, replays and in-band sweep PASS',
)
