// Save the Plumber World 3 bonus room, Beekeeper's Cottage (conductor
// save-the-plumber t-047, GEN2-WORLDS.md 3-b): hive vents drop honey lanterns
// for one short round and she catches them in the jar over her head. Every
// five caught is a 1-up (up to three); a strong round adds a Spare Heart to
// the Tool Roll. It pays once per stock, refilled by each new World 3 clear,
// the same replay rule as Tinker's Cottage, and never counts as a course.
// Every round below is driven by real button frames only.
import assert from 'node:assert/strict'
import {
  BEEKEEPERS_COTTAGE,
  BEEKEEPERS_COTTAGE_NODE_ID,
  HONEY_LIFE_CAP,
  HONEY_ROUND_FRAMES,
  HONEY_STRONG,
  HONEY_VENT_X,
  honeyLanterns,
  honeyLives,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stepFrom,
  worldCompletion,
} from '../arcade/games/savePlumberOverworld'
import { createSavePlumberPreview } from '../arcade/games/savePlumberPreview'
import {
  readPlumberFile,
  TOOL_ROLL_CAPACITY,
  validPlumberCloudSave,
} from '../arcade/games/savePlumberSave'
import { catchHoneyRound, frame, standStill } from './savePlumberBeekeeperRoute'

type Game = ReturnType<typeof createSavePlumberPreview>

const worldOne = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
const worldTwo = ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle']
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
        stage: 8,
        node: '3-1',
        done: [...worldOne, ...worldTwo, '3-1'],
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

/** Continue the slot onto the map, walk the real path to 3-b and enter. */
function enterBeekeeper(game: Game): string {
  frame(game, [], ['start'])
  frame(game, [], ['a'])
  assert.equal(game.mode, 'map')
  const from = game.mapNodeId
  if (game.mapNodeId !== BEEKEEPERS_COTTAGE_NODE_ID) {
    const dir = (['up', 'down', 'left', 'right'] as const).find(
      (d) =>
        stepFrom(game.mapNodeId, d, game.progress)?.to.id ===
        BEEKEEPERS_COTTAGE_NODE_ID,
    )
    assert.ok(dir, `a map path leads from ${game.mapNodeId} to 3-b`)
    frame(game, [dir], [dir])
    for (let i = 0; i < 120 && game.mapNodeId !== '3-b'; i++) frame(game)
    for (let i = 0; i < 120 && game.mode !== 'map'; i++) frame(game)
  }
  assert.equal(game.mode, 'map')
  assert.equal(game.mapNodeId, BEEKEEPERS_COTTAGE_NODE_ID)
  frame(game, [], ['a'])
  assert.equal(game.mode, 'intro')
  assert.equal(game.stage.name, "Beekeeper's Cottage")
  assert.ok(game.honeyRun)
  frame(game, [], ['a'])
  assert.equal(game.mode, 'play')
  return from
}

/** A canvas that records every fill colour a frame uses. */
function paint(game: Game): Set<string> {
  const styles = new Set<string>()
  const g = new Proxy(
    {},
    {
      get(_target, key) {
        if (key === 'measureText') return () => ({ width: 10 })
        if (key === 'createLinearGradient' || key === 'createRadialGradient')
          return () => ({ addColorStop() {} })
        return () => {}
      },
      set(_target, key, value) {
        if (key === 'fillStyle') styles.add(String(value))
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  game.render(g)
  return styles
}

/** Let the results banner run out and land back on the map at 3-b. */
function backToMap(game: Game) {
  assert.equal(game.mode, 'clear')
  for (let i = 0; i < 400 && game.mode === 'clear'; i++) frame(game)
  assert.equal(game.mode, 'map')
  assert.equal(game.mapNodeId, BEEKEEPERS_COTTAGE_NODE_ID)
}

// The node is a built bonus room, opened by clearing 3-1, and never counted.
const node = mapNode(BEEKEEPERS_COTTAGE_NODE_ID)!
assert.equal(node.kind, 'bonus')
assert.equal(node.world, 3)
assert.ok(nodeBuilt(node))
assert.equal(BEEKEEPERS_COTTAGE.code, '3-b')
assert.ok(!nodeReachable('3-b', { done: [...worldOne, ...worldTwo] }))
assert.ok(nodeReachable('3-b', { done: [...worldOne, ...worldTwo, '3-1'] }))
assert.equal(
  worldCompletion(3, { done: ['3-1', '3-b'] }).stagesDone,
  1,
  'only Apricot Slope counts, not the cottage',
)
assert.equal(
  worldCompletion(3, { done: ['3-b'] }).stages,
  worldCompletion(3, { done: [] }).stages,
)

// The lantern beat is seeded by the stock: identical for a replay, different
// after a restock, about two dozen lanterns that all land inside the round,
// and a two-vent hop only after a long beat.
for (let stock = 0; stock < 12; stock++) {
  const drops = honeyLanterns(stock)
  assert.deepEqual(drops, honeyLanterns(stock))
  assert.ok(drops.length >= 20 && drops.length <= 26, `${drops.length}`)
  assert.ok(drops.at(-1)!.at < HONEY_ROUND_FRAMES)
  drops.forEach((drop, i) => {
    assert.ok(drop.vent >= 0 && drop.vent < HONEY_VENT_X.length)
    const prev = drops[i - 1]
    if (!prev) return
    const gap = drop.at - prev.at
    const hop = Math.abs(drop.vent - prev.vent)
    assert.ok(gap >= 48 && hop >= 1 && hop <= (gap >= 60 ? 2 : 1))
  })
}
assert.notDeepEqual(honeyLanterns(1), honeyLanterns(2))
assert.equal(honeyLives(4), 0)
assert.equal(honeyLives(5), 1)
assert.equal(honeyLives(14), 2)
assert.equal(honeyLives(99), HONEY_LIFE_CAP)

// 1-4. From a save with 3-1 cleared, standing on 3-1, the map path reaches
// 3-b and A enters the cottage. A left/right catcher fills the jar, earns the
// capped 1-ups and a Spare Heart, and the round hands her back to the map.
const expert = createSavePlumberPreview(options(file({})))
assert.equal(enterBeekeeper(expert), '3-1', 'walked the map from Apricot Slope')
assert.equal(expert.worldThreeClears, 1)
assert.ok(expert.honeyStocked)
assert.equal(expert.honeyKeeper, false, 'not repaired before the castle')
assert.equal(expert.honeyKeeperLine, '')
const lanterns = expert.honeyRound!.schedule.length
const run = catchHoneyRound(expert)
assert.deepEqual(
  run.buttons.filter((b) => b !== 'left' && b !== 'right'),
  [],
  'left and right only',
)
assert.ok(run.frames >= HONEY_ROUND_FRAMES, 'a full round, about 25 seconds')
assert.ok(run.frames < HONEY_ROUND_FRAMES + 120, `${run.frames} frames`)
const expertCaught = expert.honeyOutcome!.caught
assert.ok(expertCaught >= HONEY_STRONG, `caught ${expertCaught}/${lanterns}`)
assert.equal(expert.honeyRound!.caught + expert.honeyRound!.missed, lanterns)
assert.deepEqual(expert.honeyOutcome, {
  caught: expertCaught,
  lives: HONEY_LIFE_CAP,
  item: 'spare-heart',
  result: 'paid',
})
assert.equal(expert.lives, START_LIVES + HONEY_LIFE_CAP)
assert.deepEqual(expert.toolRoll, ['spare-heart'])
backToMap(expert)
const paidSave = readPlumberFile(expert.save)
assert.equal(paidSave.slots[0]?.beekeeper, 1)
assert.equal(paidSave.slots[0]?.lives, START_LIVES + HONEY_LIFE_CAP)
assert.deepEqual(paidSave.slots[0]?.toolRoll, ['spare-heart'])
assert.equal(paidSave.slots[0]?.node, '3-b')
assert.ok(!paidSave.slots[0]?.done?.includes('3-b'), 'never marked a course')
assert.ok(validPlumberCloudSave(paidSave))

// The room draws its code-drawn fallbacks: the cottage's honey wash, the hive
// vents, a falling honey lantern and the jar over her head.
const look = createSavePlumberPreview(options(file({})))
enterBeekeeper(look)
for (let i = 0; i < 90; i++) frame(look)
assert.ok(look.honeyRound!.falling.length > 0)
const painted = paint(look)
for (const style of ['rgba(122, 74, 22, 0.42)', '#5a3a16', '#f2a93b'])
  assert.ok(painted.has(style), style)
assert.ok(painted.has('rgba(214, 240, 248, 0.45)'), 'the jar')

// A replay of the same stock is the same round, frame for frame.
const replay = createSavePlumberPreview(options(file({})))
enterBeekeeper(replay)
assert.deepEqual(catchHoneyRound(replay).frames, run.frames)
assert.equal(replay.honeyOutcome!.caught, expertCaught)

// 3. Standing still under the middle vent catches only that vent's lanterns:
// a handful, no Spare Heart, at most one 1-up, and the stock is spent.
const still = createSavePlumberPreview(options(file({})))
enterBeekeeper(still)
const middle = still.honeyRound!.schedule.filter((d) => d.vent === 2).length
standStill(still)
const stillCaught = still.honeyOutcome!.caught
assert.equal(stillCaught, middle)
assert.ok(stillCaught < HONEY_STRONG / 2, `still caught ${stillCaught}`)
assert.ok(stillCaught < expertCaught)
assert.equal(still.honeyOutcome!.item, null)
assert.ok(still.honeyOutcome!.lives <= 1)
assert.equal(still.lives, START_LIVES + honeyLives(stillCaught))
assert.deepEqual(still.toolRoll, [])
paint(still)
backToMap(still)
assert.equal(readPlumberFile(still.save).slots[0]?.beekeeper, 1)

// 5. The Tinker's Cottage rule: one paid round per stock. Back with no new
// World 3 clear, the hives rest: an expert round pays nothing.
const quiet = createSavePlumberPreview(options(paidSave))
enterBeekeeper(quiet)
assert.ok(!quiet.honeyStocked)
catchHoneyRound(quiet)
assert.ok(quiet.honeyOutcome!.caught >= HONEY_STRONG)
assert.equal(quiet.honeyOutcome!.result, 'quiet')
assert.equal(quiet.lives, START_LIVES + HONEY_LIFE_CAP)
assert.deepEqual(quiet.toolRoll, ['spare-heart'])
backToMap(quiet)
assert.equal(readPlumberFile(quiet.save).slots[0]?.beekeeper, 1)

// Clearing a new World 3 course refills the hives with a new lantern beat.
const restocked = createSavePlumberPreview(
  options(
    file({
      done: [...worldOne, ...worldTwo, '3-1', '3-2'],
      beekeeper: 1,
      toolRoll: ['spare-heart'],
    }),
  ),
)
enterBeekeeper(restocked)
assert.equal(restocked.worldThreeClears, 2)
assert.ok(restocked.honeyStocked)
assert.deepEqual(restocked.honeyRound!.schedule, honeyLanterns(2))
catchHoneyRound(restocked)
assert.equal(restocked.honeyOutcome!.result, 'paid')
assert.equal(restocked.honeyOutcome!.lives, HONEY_LIFE_CAP)
assert.deepEqual(restocked.toolRoll, ['spare-heart', 'spare-heart'])
backToMap(restocked)
assert.equal(readPlumberFile(restocked.save).slots[0]?.beekeeper, 2)

// A full Tool Roll never burns the stock: a practice round that pays nothing.
const full = createSavePlumberPreview(
  options(file({ toolRoll: Array(TOOL_ROLL_CAPACITY).fill('sailwing') })),
)
enterBeekeeper(full)
catchHoneyRound(full)
assert.equal(full.honeyOutcome!.result, 'full')
assert.equal(full.lives, START_LIVES)
assert.equal(full.toolRoll.length, TOOL_ROLL_CAPACITY)
backToMap(full)
assert.equal(readPlumberFile(full.save).slots[0]?.beekeeper, undefined)

// After the castle clear, the repaired Baron hosts the cottage on a
// revisited account file without changing the existing stock or payout rules.
{
  const cleared = [
    ...worldOne,
    ...worldTwo,
    '3-1',
    '3-2',
    '3-h',
    '3-3',
    '3-f',
    '3-4',
    '3-castle',
  ]
  const hosted = createSavePlumberPreview(options(file({ done: cleared })))
  enterBeekeeper(hosted)
  assert.equal(hosted.honeyKeeper, true)
  assert.ok(hosted.honeyKeeperLine.length > 0)
  assert.ok(hosted.honeyStocked)
  const joke = hosted.honeyKeeperLine
  for (let i = 0; i < 60; i++) frame(hosted)
  assert.equal(hosted.honeyKeeperLine, joke, 'the joke stays readable')
  catchHoneyRound(hosted)
  assert.equal(hosted.honeyOutcome?.result, 'paid')
  backToMap(hosted)
  const saved = readPlumberFile(hosted.save)
  assert.equal(saved.slots[0]?.beekeeper, 7)
  assert.ok(saved.slots[0]?.done?.includes('3-castle'))
  const revisit = createSavePlumberPreview(options(saved))
  enterBeekeeper(revisit)
  assert.equal(revisit.honeyKeeper, true)
  assert.equal(revisit.honeyKeeperLine, joke)
  assert.equal(revisit.honeyStocked, false)
  catchHoneyRound(revisit)
  assert.equal(revisit.honeyOutcome?.result, 'quiet')
  backToMap(revisit)
  assert.equal(revisit.lives, hosted.lives)
  assert.deepEqual(revisit.toolRoll, hosted.toolRoll)
}

// A tampered stock is dropped, not trusted.
assert.equal(
  readPlumberFile(file({ beekeeper: -3 })).slots[0]?.beekeeper,
  undefined,
)
assert.equal(
  readPlumberFile(file({ beekeeper: 'x' })).slots[0]?.beekeeper,
  undefined,
)

console.log(
  `Save the Plumber Beekeeper's Cottage: entered from 3-1 on the map; a left/right catcher caught ${expertCaught}/${lanterns} honey lanterns in ${(run.frames / 60).toFixed(1)} s for ${HONEY_LIFE_CAP} 1-ups and a Spare Heart; standing still caught ${stillCaught}; one paid round per World 3 stock, like Tinker's Cottage; full rolls never burn a stock; never counted as a course`,
)
