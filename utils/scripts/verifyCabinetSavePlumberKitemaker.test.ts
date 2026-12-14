// Save the Plumber World 5 bonus room, Kitemaker's Loft (conductor
// save-the-plumber t-064, GEN2-WORLDS.md 5-b): she holds a paper kite's
// ribbon for one short round and reels it up and down to thread the rings the
// breeze carries in. Eight rings add a Bellows Glider vial to the Tool Roll,
// sixteen a Spare Heart as well. It pays once per stock, refilled by each new
// World 5 clear (the Tinker's and Beekeeper's Cottage rule), never counts as a
// course, and after the castle the repaired Admiral Gust keeps it with his
// established storm-cloud still and a gentler breeze. Every round below is
// driven by real button frames only.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  KITEMAKERS_LOFT,
  KITEMAKERS_LOFT_NODE_ID,
  KITE_GOOD,
  KITE_HOST_SPEED,
  KITE_REEL,
  KITE_RING_END_X,
  KITE_RING_SPEED,
  KITE_RING_START_X,
  KITE_RING_Y,
  KITE_ROUND_FRAMES,
  KITE_STRONG,
  kiteRings,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stepFrom,
  worldCompletion,
} from '../arcade/games/savePlumberOverworld'
import { bossAnimation } from '../arcade/games/savePlumberAnimations'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  readPlumberFile,
  TOOL_ROLL_CAPACITY,
  validPlumberCloudSave,
} from '../arcade/games/savePlumberSave'
import { flyKiteRound, frame, holdStill } from './savePlumberKitemakerRoute'

const earlier = [
  ...['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle'],
  ...['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle'],
  ...['3-1', '3-2', '3-h', '3-3', '3-f', '3-4', '3-castle'],
  ...['4-1', '4-2', '4-3', '4-h', '4-f', '4-4', '4-castle'],
]
const commons = ['5-1', '5-2', '5-h', '5-3', '5-f', '5-4', '5-castle']
const START_LIVES = 3

const options = (resume: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})

function file(slot: Record<string, unknown>) {
  return {
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: CAMPAIGN.findIndex((course) => course.code === '5-2'),
        node: '5-2',
        done: [...earlier, '5-1', '5-2'],
        score: 0,
        lives: START_LIVES,
        tokens: 0,
        ...slot,
      },
      null,
      null,
    ],
  }
}
const resume = (save: unknown) => new PlumberRun(options(save))
const reload = (run: PlumberRun) =>
  resume(JSON.parse(JSON.stringify(readPlumberFile(run.save))))

/** Continue the slot onto the map, walk the real path to 5-b and enter. */
function enterLoft(game: PlumberRun): string {
  frame(game, [], ['start'])
  frame(game, [], ['a'])
  assert.equal(game.mode, 'map')
  const from = game.mapNodeId
  if (game.mapNodeId !== KITEMAKERS_LOFT_NODE_ID) {
    const dir = (['up', 'down', 'left', 'right'] as const).find(
      (d) =>
        stepFrom(game.mapNodeId, d, game.progress)?.to.id ===
        KITEMAKERS_LOFT_NODE_ID,
    )
    assert.ok(dir, `one press leads from ${game.mapNodeId} to 5-b`)
    frame(game, [dir], [dir])
    for (let i = 0; i < 120 && game.mapNodeId !== '5-b'; i++) frame(game)
    for (let i = 0; i < 120 && game.mode !== 'map'; i++) frame(game)
  }
  assert.equal(game.mode, 'map')
  assert.equal(game.mapNodeId, KITEMAKERS_LOFT_NODE_ID)
  frame(game, [], ['a'])
  assert.equal(game.mode, 'intro')
  assert.equal(game.stage.name, "Kitemaker's Loft")
  assert.ok(game.kiteRun)
  frame(game, [], ['a'])
  assert.equal(game.mode, 'play')
  return from
}

/** A canvas that records every fill and stroke colour and text a frame uses. */
function paint(game: PlumberRun) {
  const styles = new Set<string>()
  const lines: string[] = []
  const g = new Proxy(
    {},
    {
      get(_target, key) {
        if (key === 'measureText') return () => ({ width: 10 })
        if (key === 'fillText') return (text: string) => lines.push(text)
        if (key === 'createLinearGradient' || key === 'createRadialGradient')
          return () => ({ addColorStop() {} })
        return () => {}
      },
      set(_target, key, value) {
        if (key === 'fillStyle' || key === 'strokeStyle')
          styles.add(String(value))
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  game.render(g)
  return { styles, lines }
}

/** Let the results banner run out and land back on the map at 5-b. */
function backToMap(game: PlumberRun) {
  assert.equal(game.mode, 'clear')
  for (let i = 0; i < 400 && game.mode === 'clear'; i++) frame(game)
  assert.equal(game.mode, 'map')
  assert.equal(game.mapNodeId, KITEMAKERS_LOFT_NODE_ID)
}

// The node is a built bonus room, opened by 5-2's normal clear, never counted.
const node = mapNode(KITEMAKERS_LOFT_NODE_ID)!
assert.equal(node.kind, 'bonus')
assert.equal(node.world, 5)
assert.equal(node.name, "Kitemaker's Loft")
assert.ok(nodeBuilt(node))
assert.equal(KITEMAKERS_LOFT.code, '5-b')
assert.ok(!nodeReachable('5-b', { done: [...earlier, '5-1'] }))
assert.ok(
  !nodeReachable('5-b', { done: [...earlier, '5-1'], secrets: ['5-2'] }),
  'the secret exit does not open the loft',
)
assert.ok(nodeReachable('5-b', { done: [...earlier, '5-1', '5-2'] }))
assert.equal(
  worldCompletion(5, { done: ['5-1', '5-2', '5-b'] }).stagesDone,
  2,
  'only the courses count, not the loft',
)
assert.equal(
  worldCompletion(5, { done: ['5-b'] }).stages,
  worldCompletion(5, { done: [] }).stages,
)
// One press each way between Windmill Platform and the loft, with or
// without the sky-3 Bypass Valve found.
for (const secrets of [[], ['5-2']]) {
  const progress = { done: [...earlier, ...commons], secrets }
  const there = (['up', 'down', 'left', 'right'] as const).filter(
    (d) => stepFrom('5-2', d, progress)?.to.id === '5-b',
  )
  const back = (['up', 'down', 'left', 'right'] as const).filter(
    (d) => stepFrom('5-b', d, progress)?.to.id === '5-2',
  )
  assert.equal(there.length, 1, `5-2 -> 5-b (secrets ${secrets})`)
  assert.equal(back.length, 1, `5-b -> 5-2 (secrets ${secrets})`)
}

// The ring beat is seeded by the stock: identical for a replay, different
// after a restock, about twenty rings that all clear the loft inside the
// round, and a two-height hop only after a long beat, so a steady reel can
// meet every one.
const travel = (KITE_RING_START_X - KITE_RING_END_X) / KITE_RING_SPEED
for (let stock = 0; stock < 12; stock++) {
  const rings = kiteRings(stock)
  assert.deepEqual(rings, kiteRings(stock))
  assert.ok(rings.length >= 18 && rings.length <= 24, `${rings.length}`)
  assert.ok(rings.at(-1)!.at + travel < KITE_ROUND_FRAMES)
  rings.forEach((ring, i) => {
    assert.ok(ring.lane >= 0 && ring.lane < KITE_RING_Y.length)
    const prev = rings[i - 1]
    if (!prev) return
    const gap = ring.at - prev.at
    const hop = Math.abs(ring.lane - prev.lane)
    const reel =
      Math.abs(KITE_RING_Y[ring.lane]! - KITE_RING_Y[prev.lane]!) / KITE_REEL
    assert.ok(gap >= 44 && hop >= 1 && hop <= (gap >= 54 ? 2 : 1))
    assert.ok(reel < gap, 'the reel can meet the next ring in time')
  })
}
assert.notDeepEqual(kiteRings(2), kiteRings(3))

// From a save with 5-2 cleared, standing on 5-2, one map press reaches 5-b
// and A enters the loft. An Up/Down reeler threads every ring for the
// Bellows Glider vial and a Spare Heart, and the round hands her back.
const expert = resume(file({}))
assert.equal(enterLoft(expert), '5-2', 'walked the map from Windmill Platform')
assert.equal(expert.worldFiveClears, 2)
assert.ok(expert.kiteStocked)
assert.equal(expert.kiteHost, false, 'not repaired before the castle')
assert.equal(expert.kiteHostLine, '')
assert.equal(expert.kiteRound!.speed, KITE_RING_SPEED)
const rings = expert.kiteRound!.schedule.length
const flight = flyKiteRound(expert)
assert.deepEqual(
  flight.buttons.filter((b) => b !== 'up' && b !== 'down'),
  [],
  'Up and Down only',
)
assert.ok(flight.frames >= KITE_ROUND_FRAMES, 'a full round, 25 seconds')
assert.ok(flight.frames < KITE_ROUND_FRAMES + 120, `${flight.frames} frames`)
const expertThreaded = expert.kiteOutcome!.threaded
assert.equal(expertThreaded, rings, `threaded ${expertThreaded}/${rings}`)
assert.equal(expert.kiteRound!.threaded + expert.kiteRound!.missed, rings)
assert.deepEqual(expert.kiteOutcome, {
  threaded: expertThreaded,
  items: ['bellows', 'spare-heart'],
  result: 'paid',
})
assert.equal(expert.lives, START_LIVES)
assert.deepEqual(expert.toolRoll, ['bellows', 'spare-heart'])
const banner = paint(expert).lines.join(' | ')
assert.ok(banner.includes(`${expertThreaded} RINGS!`), banner)
backToMap(expert)
const paidSave = readPlumberFile(expert.save)
assert.equal(paidSave.slots[0]?.kitemaker, 2)
assert.deepEqual(paidSave.slots[0]?.toolRoll, ['bellows', 'spare-heart'])
assert.equal(paidSave.slots[0]?.node, '5-b')
assert.ok(!paidSave.slots[0]?.done?.includes('5-b'), 'never marked a course')
assert.ok(validPlumberCloudSave(paidSave))

// The vial survives a reload, and on the map it fits the Bellows Glider.
{
  const after = reload(expert)
  frame(after, [], ['start'])
  frame(after, [], ['a'])
  assert.equal(after.mode, 'map')
  assert.deepEqual(after.toolRoll, ['bellows', 'spare-heart'])
  frame(after, [], ['x'])
  assert.equal(after.power, 'bellows', 'the vial fits the Bellows Glider')
  assert.deepEqual(after.toolRoll, ['spare-heart'])
  const again = reload(after)
  assert.equal(again.power, 'bellows', 'the glider is still on after reload')
  assert.deepEqual(again.toolRoll, ['spare-heart'])
}

// The room draws its code-drawn fallbacks: the sky wash, a ring riding in,
// the kite on its ribbon, and the ring count in the HUD.
const look = resume(file({}))
enterLoft(look)
for (let i = 0; i < 90; i++) frame(look)
assert.ok(look.kiteRound!.rings.length > 0)
const painted = paint(look)
for (const style of ['rgba(150, 206, 236, 0.38)', '#e94f6a', '#4fb0c6'])
  assert.ok(painted.styles.has(style), style)
assert.ok(
  painted.lines.some((line) => line.startsWith('RINGS 0')),
  painted.lines.join(' | '),
)

// A replay of the same stock is the same round, frame for frame.
const replay = resume(file({}))
enterLoft(replay)
assert.deepEqual(flyKiteRound(replay).frames, flight.frames)
assert.equal(replay.kiteOutcome!.threaded, expertThreaded)

// Never reeling threads only the rings at the kite's starting height: a
// handful, no prize, and the stock is spent.
const still = resume(file({}))
enterLoft(still)
const middle = still.kiteRound!.schedule.filter((r) => r.lane === 2).length
holdStill(still)
const stillThreaded = still.kiteOutcome!.threaded
assert.equal(stillThreaded, middle)
assert.ok(stillThreaded < KITE_GOOD, `still threaded ${stillThreaded}`)
assert.deepEqual(still.kiteOutcome!.items, [])
assert.equal(still.kiteOutcome!.result, 'paid')
assert.deepEqual(still.toolRoll, [])
backToMap(still)
assert.equal(readPlumberFile(still.save).slots[0]?.kitemaker, 2)

// One paid round per stock: revisited after a reload with no new World 5
// clear, the kites rest and an expert round pays nothing twice.
const quiet = resume(paidSave)
enterLoft(quiet)
assert.ok(!quiet.kiteStocked)
flyKiteRound(quiet)
assert.ok(quiet.kiteOutcome!.threaded >= KITE_STRONG)
assert.equal(quiet.kiteOutcome!.result, 'quiet')
assert.deepEqual(quiet.toolRoll, ['bellows', 'spare-heart'])
backToMap(quiet)
assert.equal(readPlumberFile(quiet.save).slots[0]?.kitemaker, 2)
assert.deepEqual(readPlumberFile(quiet.save).slots[0]?.toolRoll, [
  'bellows',
  'spare-heart',
])

// Clearing a new World 5 course restrings the loft with a new ring beat.
const restocked = resume(
  file({
    done: [...earlier, '5-1', '5-2', '5-h'],
    kitemaker: 2,
    toolRoll: ['bellows'],
  }),
)
enterLoft(restocked)
assert.equal(restocked.worldFiveClears, 3)
assert.ok(restocked.kiteStocked)
assert.deepEqual(restocked.kiteRound!.schedule, kiteRings(3))
flyKiteRound(restocked)
assert.equal(restocked.kiteOutcome!.result, 'paid')
assert.deepEqual(restocked.toolRoll, ['bellows', 'bellows', 'spare-heart'])
backToMap(restocked)
assert.equal(readPlumberFile(restocked.save).slots[0]?.kitemaker, 3)

// A full Tool Roll never burns the stock: a practice round that pays nothing.
const full = resume(
  file({ toolRoll: Array(TOOL_ROLL_CAPACITY).fill('sailwing') }),
)
enterLoft(full)
flyKiteRound(full)
assert.equal(full.kiteOutcome!.result, 'full')
assert.equal(full.toolRoll.length, TOOL_ROLL_CAPACITY)
backToMap(full)
assert.equal(readPlumberFile(full.save).slots[0]?.kitemaker, undefined)

// After the castle the repaired Admiral Gust keeps the loft: his established
// storm-cloud still at the open doors, a stable joke and a gentler breeze.
// The stock and payout rules are unchanged, and a reloaded revisit pays
// nothing twice.
{
  assert.equal(
    bossAnimation('Admiral Gust').still,
    '/images/arcade/save-the-plumber/bosses/admiral-gust-idle.webp',
    'the host is his established idle still',
  )
  const hosted = resume(file({ done: [...earlier, ...commons] }))
  enterLoft(hosted)
  assert.equal(hosted.kiteHost, true)
  assert.ok(hosted.kiteStocked)
  const joke = hosted.kiteHostLine
  assert.ok(joke.length > 0)
  assert.equal(hosted.kiteRound!.speed, KITE_HOST_SPEED)
  assert.ok(KITE_HOST_SPEED < KITE_RING_SPEED, 'his breeze is gentler')
  for (let i = 0; i < 60; i++) frame(hosted)
  assert.equal(hosted.kiteHostLine, joke, 'the joke stays readable')
  const shown = paint(hosted).lines
  assert.ok(shown.includes('ADMIRAL'), 'he stands at the loft doors')
  flyKiteRound(hosted)
  assert.equal(hosted.kiteOutcome?.result, 'paid')
  assert.deepEqual(hosted.kiteOutcome?.items, ['bellows', 'spare-heart'])
  backToMap(hosted)
  const saved = readPlumberFile(hosted.save)
  assert.equal(saved.slots[0]?.kitemaker, 7)
  assert.ok(saved.slots[0]?.done?.includes('5-castle'))
  const revisit = reload(hosted)
  enterLoft(revisit)
  assert.equal(revisit.kiteHost, true)
  assert.equal(revisit.kiteHostLine, joke)
  assert.equal(revisit.kiteStocked, false)
  flyKiteRound(revisit)
  assert.equal(revisit.kiteOutcome?.result, 'quiet')
  backToMap(revisit)
  assert.equal(revisit.lives, hosted.lives)
  assert.deepEqual(revisit.toolRoll, hosted.toolRoll)
  assert.deepEqual(
    readPlumberFile(revisit.save).slots[0]?.toolRoll,
    hosted.toolRoll,
    'no duplicate prize on reload',
  )
}

// A tampered stock is dropped, not trusted.
assert.equal(
  readPlumberFile(file({ kitemaker: -3 })).slots[0]?.kitemaker,
  undefined,
)
assert.equal(
  readPlumberFile(file({ kitemaker: 'x' })).slots[0]?.kitemaker,
  undefined,
)

console.log(
  `Save the Plumber Kitemaker's Loft: entered from 5-2 on the map; an Up/Down reeler threaded ${expertThreaded}/${rings} rings in ${(flight.frames / 60).toFixed(1)} s for a Bellows Glider vial and a Spare Heart; never reeling threaded ${stillThreaded}; one paid round per World 5 stock; full rolls never burn a stock; after the castle Admiral Gust hosts with a gentler breeze; never counted as a course`,
)
