// 4-s Prize Booth (GEN2-WORLDS.md World 4): tickets (her tokens) buy the
// Ballast vial, the Plumb Bob and a Spare Heart. After 4-castle the repaired
// Tick-Tock Duchess keeps the booth. Every step is a real map or shop press.
import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { CAMPAIGN } from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stepFrom,
  worldCompletion,
} from '../arcade/games/savePlumberOverworld'
import {
  TOOL_ROLL_CAPACITY,
  readPlumberFile,
} from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const options = (resume: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})
const earlier = [
  ...['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle'],
  ...['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle'],
  ...['3-1', '3-2', '3-h', '3-3', '3-f', '3-4', '3-castle'],
]
const directions = ['up', 'down', 'left', 'right'] as const
const file = (done: string[], extra: Record<string, unknown> = {}) => ({
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: CAMPAIGN.findIndex((course) => course.code === '4-1'),
      node: '4-2',
      done: [...earlier, ...done],
      score: 0,
      lives: 3,
      tokens: 60,
      ...extra,
    },
    null,
    null,
  ],
})

function press(run: PlumberRun, button: ArcadeButton) {
  const input = emptyInput()
  input.pressed[button] = true
  run.update(input)
}
function resume(save: unknown) {
  const run = new PlumberRun(options(save))
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mode, 'map')
  return run
}
function walk(run: PlumberRun, destination: string) {
  const direction = directions.find(
    (dir) => stepFrom(run.mapNodeId, dir, run.progress)?.to.id === destination,
  )
  assert.ok(direction, run.mapNodeId + ' -> ' + destination)
  press(run, direction)
  for (let i = 0; i < 240 && (run.mapWalk || run.mapRevealTimer); i++)
    run.update(emptyInput())
  assert.equal(run.mapNodeId, destination)
}
const reload = (run: PlumberRun) =>
  resume(JSON.parse(JSON.stringify(readPlumberFile(run.save))))

const booth = mapNode('4-s')!
assert.equal(booth.kind, 'shop')
assert.equal(booth.name, 'Prize Booth')
assert.ok(nodeBuilt(booth), 'the Prize Booth is playable')

// The booth opens with 4-2's normal clear, and never counts as a stage.
{
  const locked = resume(file(['4-1']))
  assert.ok(!nodeReachable('4-s', locked.progress), 'locked before 4-2')
  const open = resume(file(['4-1', '4-2']))
  assert.ok(nodeReachable('4-s', open.progress))
  const before = worldCompletion(4, open.progress)
  walk(open, '4-s')
  press(open, 'a')
  assert.equal(open.mode, 'shop')
  assert.equal(open.prizeBooth, true)
  assert.equal(open.shopkeeper, 'Ticket Barker')
  assert.equal(open.prizeHost, false, 'not hosted before the castle')
  assert.equal(open.prizeHostLine, '')
  assert.deepEqual(
    open.shopStock.map((offer) => offer.item),
    ['ballast', 'plumb-bob', 'spare-heart'],
  )
  press(open, 'a')
  press(open, 'down')
  press(open, 'a')
  press(open, 'down')
  press(open, 'a')
  assert.equal(open.tokens, 10)
  assert.deepEqual(open.toolRoll, ['ballast', 'plumb-bob', 'spare-heart'])
  press(open, 'a')
  assert.equal(open.tokens, 10, 'no sale without enough tickets')
  assert.equal(open.shopNotice, 'Not enough tickets.')
  press(open, 'b')
  assert.equal(open.mode, 'map')
  assert.equal(open.mapNodeId, '4-s')
  assert.ok(!open.done.has('4-s'), 'shopping is not a clear')
  assert.deepEqual(worldCompletion(4, open.progress), before)

  // The purchases survive a reload, then work from the map.
  const bought = reload(open)
  assert.equal(bought.mapNodeId, '4-s')
  assert.equal(bought.tokens, 10)
  assert.deepEqual(bought.toolRoll, ['ballast', 'plumb-bob', 'spare-heart'])
  press(bought, 'x')
  assert.equal(bought.power, 'ballast', 'the Ballast vial equips the boots')
  assert.equal(bought.plumbBob, false)
  assert.equal(bought.plumbBobHints.length, 0)
  press(bought, 'x')
  assert.equal(bought.plumbBob, true, 'the Plumb Bob is out')
  // 4-1's Golden Gear and Wildwater Pearl, 4-2's Gear and Pearl are unfound.
  const hints = new Map(
    bought.plumbBobHints.map((entry) => [entry.node, entry.hides]),
  )
  assert.deepEqual(hints.get('4-1'), ['gear', 'pearl'])
  assert.deepEqual(hints.get('4-2'), ['gear', 'pearl'])
  assert.ok(!hints.has('4-s'), 'the booth hides nothing')
  assert.ok(!hints.has('4-h'), 'unreached nodes stay secret')
  press(bought, 'x')
  assert.equal(bought.spareHeart, true)
  assert.deepEqual(bought.toolRoll, [])
  // The Plumb Bob lasts one map walk: it is out on the way, then put away.
  const direction = directions.find(
    (dir) => stepFrom('4-s', dir, bought.progress)?.to.id === '4-2',
  )!
  press(bought, direction)
  assert.ok(bought.mapWalk, 'walking')
  assert.equal(bought.plumbBob, true, 'shown during the walk')
  for (let i = 0; i < 240 && bought.mapWalk; i++) bought.update(emptyInput())
  assert.equal(bought.mapNodeId, '4-2')
  assert.equal(bought.plumbBob, false, 'one walk only')
  press(bought, 'a')
  for (let i = 0; i < 400 && String(bought.mode) !== 'play'; i++)
    bought.update(emptyInput())
  assert.equal(bought.mode, 'play')
  assert.equal(bought.hearts, 4, 'the Spare Heart is spent on the course')
}

// A full Tool Roll refuses a sale and keeps the tickets.
{
  const full = resume(
    file(['4-1', '4-2'], {
      node: '4-s',
      toolRoll: Array(TOOL_ROLL_CAPACITY).fill('tidecoat'),
    }),
  )
  press(full, 'a')
  assert.equal(full.mode, 'shop')
  press(full, 'a')
  assert.equal(full.tokens, 60)
  assert.equal(full.toolRoll.length, TOOL_ROLL_CAPACITY)
}

// After the castle the repaired Duchess keeps the booth: same stock and
// prices, a stable joke, and a revisit after reload pays out nothing twice.
{
  const fair = ['4-1', '4-2', '4-3', '4-h', '4-f', '4-4', '4-castle']
  const hosted = resume(file(fair, { node: '4-s', tokens: 35 }))
  press(hosted, 'a')
  assert.equal(hosted.mode, 'shop')
  assert.equal(hosted.prizeHost, true)
  assert.equal(hosted.shopkeeper, 'The Tick-Tock Duchess')
  const joke = hosted.prizeHostLine
  assert.ok(joke.length > 0)
  for (let i = 0; i < 60; i++) hosted.update(emptyInput())
  assert.equal(hosted.prizeHostLine, joke, 'the joke stays readable')
  assert.deepEqual(
    hosted.shopStock.map((offer) => [offer.item, offer.price]),
    [
      ['ballast', 20],
      ['plumb-bob', 15],
      ['spare-heart', 15],
    ],
  )
  press(hosted, 'down')
  press(hosted, 'a')
  assert.equal(hosted.tokens, 20)
  assert.deepEqual(hosted.toolRoll, ['plumb-bob'])
  press(hosted, 'b')
  const revisit = reload(hosted)
  assert.equal(revisit.tokens, 20, 'no refund or extra tickets on reload')
  assert.deepEqual(revisit.toolRoll, ['plumb-bob'], 'no duplicate prize')
  press(revisit, 'a')
  assert.equal(revisit.prizeHost, true)
  assert.equal(revisit.prizeHostLine, joke)
  press(revisit, 'b')
  assert.equal(revisit.tokens, 20)
  assert.deepEqual(revisit.toolRoll, ['plumb-bob'])
  assert.equal(revisit.lives, hosted.lives)
  // The Chandler's Shop keeps its own keeper and stock.
  assert.ok(!revisit.done.has('4-s'))
}

console.log('Save the Plumber Prize Booth, Plumb Bob and Duchess host: OK')
