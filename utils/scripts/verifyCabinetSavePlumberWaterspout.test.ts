import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  parseStage,
  SOLID_CRATE,
  SOLID_LEDGE,
  SOLID_WATER,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

// Glassboat Boneyard 2-3 (Gen-1 stage 2-2): the secret Golden Gear sits in a
// wreck's crow's nest high over the lagoon. A plain jump falls far short; she
// lifts the driftwood log ashore, throws it into the waterspout and rides it
// up to the nest. Played with real input from the lagoon shore.
const def = CAMPAIGN.find((stage) => stage.code === '2-2')!
const spout = def.waterspout!
assert.ok(spout, '2-2 has a lagoon waterspout')
assert.equal(
  CAMPAIGN.filter((stage) => stage.waterspout).length,
  1,
  'only the boneyard has a waterspout',
)
const stage = parseStage(def)
const gearSpawn = stage.spawns.find((spawn) => spawn.kind === 'gear')!
assert.deepEqual([gearSpawn.col, gearSpawn.row], [114, 6], 'Gear in the nest')
for (let col = spout.nest.from; col <= spout.nest.to; col++)
  assert.equal(stage.solid[spout.nest.row * stage.cols + col], SOLID_LEDGE)
for (let col = spout.from; col <= spout.to; col++)
  assert.equal(
    stage.solid[spout.surface * stage.cols + col],
    SOLID_WATER,
    'the spout rises from open water',
  )

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}
let run = new PlumberRun(options, { customLevel: def })

function frame(held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
  assert.equal(run.mode, 'play')
}
function rest(frames: number) {
  for (let i = 0; i < frames; i++) frame()
}
function walkTo(col: number) {
  const x = col * TILE + TILE / 2
  for (let i = 0; i < 400 && Math.abs(run.hero.x - x) > 3; i++)
    frame([run.hero.x < x ? 'right' : 'left'])
  assert.ok(Math.abs(run.hero.x - x) <= 3, `reaches col ${col}`)
  rest(20)
  assert.equal(run.ground, true)
}
function face(dir: 'left' | 'right') {
  frame([dir])
  rest(20)
}
/** A full-height jump with A held; returns her highest head position. */
function jump(steer: ArcadeButton[] = []) {
  let top = run.hero.y
  frame(['a', ...steer], ['a'])
  for (let i = 1; i < 60; i++) {
    frame(['a', ...steer])
    top = Math.min(top, run.hero.y)
  }
  return top
}
/** Stand on the shore beside the resting log, foes cleared. */
function atShore(mounted = false) {
  if (mounted) {
    const index = CAMPAIGN.findIndex((stage) => stage.code === def.code)
    const resume = readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: index,
          node: '2-3',
          score: 0,
          lives: 3,
          tokens: 0,
          gurgle: true,
        },
      ],
    })
    run = new PlumberRun({ ...options, resume })
    run.loadStage(index)
    run.mode = 'play'
    assert.equal(run.gurgle?.state, 'mounted')
  } else run = new PlumberRun(options, { customLevel: def })
  frame()
  run.foes.length = 0
  run.hero.x = 100 * TILE + TILE / 2
  run.hero.y = 19 * TILE - HERO_TALL
  run.ground = true
  rest(10)
}
const log = () => run.waterspout!.log
const nestFeet = spout.nest.row * TILE

// A plain jump from the shore below the nest falls far short.
atShore()
walkTo(106)
const shoreTop = jump()
assert.ok(shoreTop + HERO_TALL > nestFeet + 6 * TILE, 'shore jump is short')
assert.equal(run.gear!.taken, false)

// The log rests ashore; X with free hands lifts it.
atShore()
assert.equal(log().state, 'rest')
walkTo(spout.log.col)
const pickupScore = run.score
frame([], ['x'])
assert.equal(log().state, 'carried', 'X lifts the driftwood log')
assert.equal(run.score, pickupScore, 'a reusable log is not a score pickup')
assert.equal(run.carrying, true)

// Thrown short onto the shore it washes back to its resting place.
face('left')
frame([], ['x'])
assert.equal(log().state, 'flying')
rest(60)
assert.equal(log().state, 'rest', 'a log thrown off the spout washes ashore')
assert.equal(run.waterspout!.deck, null)
for (let col = 90; col <= 107; col++)
  for (let row = 15; row <= 21; row++)
    assert.notEqual(run.solidAt(col, row), SOLID_CRATE, 'no crate tile is left')

// Lift it again and throw it east into the spout.
walkTo(spout.log.col)
frame([], ['x'])
assert.equal(log().state, 'carried')
walkTo(101)
face('right')
frame([], ['x'])
let launched = false
for (let i = 0; i < 60 && !launched; i++) {
  frame()
  launched = log().state === 'spout'
}
assert.ok(launched, 'the thrown log splashes into the spout')
const deck = run.waterspout!.deck!
assert.ok(deck, 'it becomes a deck in the spout')
rest(120)
assert.equal(run.waterspout!.phase, 'wait', 'it bobs in the churn, waiting')
assert.ok(Math.abs(deck.y - deck.baseY) <= 2)

// Step off the shore onto the log; boarding sends it up the spout.
walkTo(107)
let boarded = false
for (let i = 0; i < 60 && !boarded; i++) {
  frame(run.hero.x < deck.x + deck.w / 2 ? ['right'] : [])
  boarded = run.riding === deck
}
assert.ok(boarded, 'she lands on the floating log')
rest(2)
assert.equal(run.waterspout!.phase, 'rise', 'boarding launches the spout')
let frames = 0
while (run.waterspout!.phase === 'rise' && frames++ < 400) frame()
assert.equal(run.waterspout!.phase, 'hold', 'the spout holds at its crest')
assert.equal(run.riding, deck, 'she rode it all the way up')
assert.equal(run.hero.y + HERO_TALL, spout.top * TILE)

// Step up into the crow's nest and take the Gear.
for (let i = 0; i < 40; i++) frame(['a', 'right'], i === 0 ? ['a'] : [])
walkTo(114)
assert.equal(run.hero.y + HERO_TALL, nestFeet, 'she stands in the crow’s nest')
assert.equal(run.gear!.taken, true, 'the crow’s-nest Golden Gear is taken')
assert.ok(run.gears.has('2-2'))
assert.equal(run.deaths, 0)

// Left behind, the deck sinks and the log washes ashore for another try.
frames = 0
while (run.waterspout!.deck && frames++ < 1200) frame()
assert.equal(run.waterspout!.deck, null, 'the spout settles')
assert.equal(log().state, 'rest')
assert.equal(run.platforms.includes(deck), false)

// A hit drops a carried log, which washes ashore.
atShore()
walkTo(spout.log.col)
frame([], ['x'])
assert.equal(log().state, 'carried')
run.carrying = false
frame()
assert.equal(log().state, 'rest', 'a dropped log washes ashore')

// With Gurgle from the previous course, the same driftwood puzzle is
// playable without dismounting or sacrificing the saved companion.
atShore(true)
walkTo(spout.log.col)
frame([], ['x'])
assert.equal(log().state, 'carried', 'Gurgle can carry the log')
walkTo(101)
face('right')
frame([], ['x'])
for (let i = 0; i < 60 && log().state !== 'spout'; i++) frame()
assert.equal(log().state, 'spout', 'mounted throw reaches the spout')
const mountedDeck = run.waterspout!.deck!
walkTo(107)
for (let i = 0; i < 90 && run.riding !== mountedDeck; i++)
  frame(run.hero.x < mountedDeck.x + mountedDeck.w / 2 ? ['right'] : [])
assert.equal(run.riding, mountedDeck, 'Gurgle boards the log')
rest(2)
for (let i = 0; i < 400 && run.waterspout!.phase !== 'hold'; i++) {
  frame()
  assert.equal(run.riding, mountedDeck, 'Gurgle stays on the rising deck')
}
assert.equal(run.waterspout!.phase, 'hold')
for (let i = 0; i < 40; i++) frame(['a', 'right'], i === 0 ? ['a'] : [])
walkTo(114)
assert.equal(run.gear!.taken, true, 'Gurgle reaches the nest Gear')
assert.equal(run.gurgle?.state, 'mounted')
assert.equal(run.deaths, 0)
assert.ok(run.save?.slots[0]?.gurgle, 'the companion remains in the save')

// The autopilot route is unaffected: the spout and log never trip it.
const pilot = new PlumberRun(
  { ...options, demo: true },
  { customLevel: def, autopilot: true },
)
for (let t = 0; t < 60 * 150 && pilot.mode !== 'clear'; t++)
  pilot.update(emptyInput())
assert.equal(pilot.waterspout!.log.state, 'rest')

console.log(
  'Save the Plumber Glassboat Boneyard waterspout crow’s-nest Gear: OK',
)
