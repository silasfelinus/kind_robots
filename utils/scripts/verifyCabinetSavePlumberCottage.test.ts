// Save the Plumber World 1 bonus room, Tinker's Cottage (conductor
// save-the-plumber t-021, GEN2-WORLDS.md 1-b): three humming pipes on Teo's
// workshop floor, one running uphill. Down on the uphill pipe wins a Tool Roll
// vial; one pick per stock, refilled each time a new World 1 course is cleared.
// The cottage is a bonus room and never counts toward a world's completion.
import assert from 'node:assert/strict'
import {
  COTTAGE_PIPE_COLS,
  COTTAGE_PIPE_TOP,
  cottageRuns,
  TILE,
  TINKERS_COTTAGE,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  worldCompletion,
} from '../arcade/games/savePlumberOverworld'
import { createSavePlumberPreview } from '../arcade/games/savePlumberPreview'
import {
  readPlumberFile,
  validPlumberCloudSave,
} from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

type Game = ReturnType<typeof createSavePlumberPreview>

const options = (resume: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})

function frame(
  game: Game,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const b of held) input.held[b] = true
  for (const b of pressed) input.pressed[b] = true
  game.update(input)
}

function file(slot: Record<string, unknown>) {
  return {
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: 2,
        node: '1-b',
        score: 0,
        lives: 3,
        tokens: 0,
        ...slot,
      },
      null,
      null,
    ],
  }
}

/** Continue the slot, enter the cottage from the map and skip its intro. */
function enterCottage(game: Game) {
  frame(game, [], ['start'])
  frame(game, [], ['a'])
  assert.equal(game.mode, 'map')
  assert.equal(game.mapNodeId, '1-b')
  frame(game, [], ['a'])
  assert.equal(game.stage.name, "Tinker's Cottage")
  assert.equal(game.mode, 'intro')
  frame(game, [], ['a'])
  assert.equal(game.mode, 'play')
}

/** Walk, hop onto pipe `pick`'s mouth and press Down on it, with real input. */
function pickPipe(game: Game, pick: number) {
  const center = COTTAGE_PIPE_COLS[pick]! * TILE + TILE / 2
  const top = COTTAGE_PIPE_TOP * TILE
  const floor = (COTTAGE_PIPE_TOP + 2) * TILE
  for (let i = 0; i < 900 && game.mode === 'play'; i++) {
    const hero = game.hero
    const feet = Math.round(hero.y + 20)
    const dx = center - hero.x
    const onTarget = Math.abs(feet - top) <= 1 && Math.abs(dx) <= 8
    if (onTarget && Math.abs(hero.vx) < 0.2 && Math.abs(dx) <= 6) {
      frame(game, ['down'], ['down'])
      continue
    }
    const held: ArcadeButton[] = []
    const dir = dx > 0 ? 1 : -1
    if (onTarget) {
      if (Math.abs(hero.vx) >= 0.2) {
        if (Math.abs(dx) > 6) held.push(hero.vx > 0 ? 'left' : 'right')
      } else held.push(dir > 0 ? 'right' : 'left')
      frame(game, held)
      continue
    }
    held.push(dir > 0 ? 'right' : 'left')
    const pipeAhead = COTTAGE_PIPE_COLS.some((col) => {
      const ahead = (col * TILE + TILE / 2 - hero.x) * dir
      return ahead > 0 && ahead < 2.5 * TILE
    })
    const grounded = feet === floor && Math.abs(hero.vy) < 0.01
    if (hero.vy < 0 || (pipeAhead && grounded)) held.push('a')
    frame(game, held, pipeAhead && grounded ? ['a'] : [])
  }
  assert.equal(
    game.mode,
    'clear',
    `picked pipe ${pick} at ${game.hero.x},${game.hero.y} vx ${game.hero.vx}`,
  )
}

/** Press Down on a pipe when Madame Pressure keeps her in the room. */
function pickPipeStaying(game: Game, pick: number) {
  const center = COTTAGE_PIPE_COLS[pick]! * TILE + TILE / 2
  const top = COTTAGE_PIPE_TOP * TILE
  const floor = (COTTAGE_PIPE_TOP + 2) * TILE
  for (let i = 0; i < 900; i++) {
    const hero = game.hero
    const feet = Math.round(hero.y + 20)
    const dx = center - hero.x
    const onTarget = Math.abs(feet - top) <= 1 && Math.abs(dx) <= 8
    if (onTarget && Math.abs(hero.vx) < 0.2 && Math.abs(dx) <= 6) {
      frame(game, ['down'], ['down'])
      frame(game)
      return
    }
    const held: ArcadeButton[] = []
    const dir = dx > 0 ? 1 : -1
    if (onTarget) {
      if (Math.abs(hero.vx) >= 0.2) {
        if (Math.abs(dx) > 6) held.push(hero.vx > 0 ? 'left' : 'right')
      } else held.push(dir > 0 ? 'right' : 'left')
      frame(game, held)
      continue
    }
    held.push(dir > 0 ? 'right' : 'left')
    const pipeAhead = COTTAGE_PIPE_COLS.some((col) => {
      const ahead = (col * TILE + TILE / 2 - hero.x) * dir
      return ahead > 0 && ahead < 2.5 * TILE
    })
    const grounded = feet === floor && Math.abs(hero.vy) < 0.01
    if (hero.vy < 0 || (pipeAhead && grounded)) held.push('a')
    frame(game, held, pipeAhead && grounded ? ['a'] : [])
  }
  assert.fail(`never reached pipe ${pick}`)
}

function back(game: Game) {
  for (let i = 0; i < 300 && game.mode === 'clear'; i++) frame(game)
  assert.equal(game.mode, 'map')
  assert.equal(game.mapNodeId, '1-b')
}

// The cottage is on the map and enterable, but never a counted stage.
const cottageNode = mapNode('1-b')!
assert.equal(cottageNode.kind, 'bonus')
assert.ok(nodeBuilt(cottageNode))
const counted = worldCompletion(1, { done: ['1-b'], secrets: ['1-h'] })
assert.equal(counted.stagesDone, 1, 'only the house counts, not the cottage')
assert.equal(
  worldCompletion(1, { done: ['1-b'] }).stages,
  worldCompletion(1, { done: [] }).stages,
)
assert.equal(worldCompletion(1, { done: ['1-b'] }).stagesDone, 0)
assert.equal(TINKERS_COTTAGE.code, '1-b')

// Each stock lays the pipes out with exactly one uphill run, and it moves.
for (let stock = 0; stock < 6; stock++)
  assert.equal(cottageRuns(stock).filter((run) => run === 'uphill').length, 1)
assert.notEqual(
  cottageRuns(3).indexOf('uphill'),
  cottageRuns(4).indexOf('uphill'),
  'a restock moves the uphill pipe',
)

// Three World 1 courses cleared: the cottage is stocked. The uphill pipe wins.
const cleared = { done: ['1-1', '1-2'], secrets: ['1-h'] }
const winner = createSavePlumberPreview(options(file(cleared)))
enterCottage(winner)
assert.equal(winner.worldOneClears, 3)
assert.ok(winner.cottageStocked)
const prize = winner.cottagePrize()
const uphill = cottageRuns(3).indexOf('uphill')
pickPipe(winner, uphill)
assert.equal(winner.cottageOutcome, 'won')
assert.deepEqual(winner.toolRoll, [prize])
back(winner)
const wonSave = readPlumberFile(winner.save)
assert.equal(wonSave.slots[0]?.cottage, 3)
assert.deepEqual(wonSave.slots[0]?.toolRoll, [prize])
assert.ok(validPlumberCloudSave(wonSave))
assert.ok(!wonSave.slots[0]?.done?.includes('1-b'), 'never marked a course')

// Back again with no new clear: the pipes are quiet and nothing is won.
const quiet = createSavePlumberPreview(options(wonSave))
enterCottage(quiet)
assert.ok(!quiet.cottageStocked)
pickPipe(quiet, uphill)
assert.equal(quiet.cottageOutcome, 'quiet')
assert.deepEqual(quiet.toolRoll, [prize])
back(quiet)

// A wrong pipe spends the stock without a prize.
const loser = createSavePlumberPreview(options(file(cleared)))
enterCottage(loser)
const wrong = cottageRuns(3).findIndex((run) => run !== 'uphill')
pickPipe(loser, wrong)
assert.equal(loser.cottageOutcome, 'missed')
assert.deepEqual(loser.toolRoll, [])
back(loser)
assert.equal(readPlumberFile(loser.save).slots[0]?.cottage, 3)

// Clearing a new World 1 course restocks it, with the uphill pipe moved.
const restocked = createSavePlumberPreview(
  options(
    file({
      ...cleared,
      done: ['1-1', '1-2', '1-3'],
      cottage: 3,
      toolRoll: [prize],
    }),
  ),
)
enterCottage(restocked)
assert.equal(restocked.worldOneClears, 4)
assert.ok(restocked.cottageStocked)
pickPipe(restocked, cottageRuns(4).indexOf('uphill'))
assert.equal(restocked.cottageOutcome, 'won')
assert.equal(restocked.toolRoll.length, 2)
back(restocked)
assert.equal(readPlumberFile(restocked.save).slots[0]?.cottage, 4)

// A full Tool Roll never burns the stock.
const full = createSavePlumberPreview(
  options(file({ ...cleared, toolRoll: Array(6).fill('sailwing') })),
)
enterCottage(full)
pickPipe(full, uphill)
assert.equal(full.cottageOutcome, 'full')
assert.equal(full.toolRoll.length, 6)
back(full)
assert.equal(readPlumberFile(full.save).slots[0]?.cottage, undefined)

// A tampered stock is dropped, not trusted.
assert.equal(
  readPlumberFile(file({ ...cleared, cottage: -2 })).slots[0]?.cottage,
  undefined,
)

// Before 1-castle there is no keeper: a miss spends the stock (above).
assert.ok(!loser.cottageKeeper)

// After 1-castle, Madame Pressure runs the cottage. Once per stock she
// re-pressurizes a miss: she stays in the room, the runs reroute and the
// uphill pipe moves, so the next Down on the new uphill pipe still wins.
const castled = { done: ['1-1', '1-2', '1-castle'], secrets: ['1-h'] }
const kept = createSavePlumberPreview(options(file(castled)))
enterCottage(kept)
assert.ok(kept.cottageKeeper)
assert.equal(kept.worldOneClears, 4)
const before = kept.cottageLayout()
assert.deepEqual(before, cottageRuns(4))
const keptWrong = before.findIndex((run) => run !== 'uphill')
pickPipeStaying(kept, keptWrong)
assert.equal(kept.cottageOutcome, 'repressurized')
assert.equal(kept.mode, 'play', 'she picks again without leaving')
assert.equal(kept.cottageRetry, 4)
assert.ok(kept.cottageStocked, 'the stock is not spent')
const rerouted = kept.cottageLayout()
assert.notEqual(rerouted.indexOf('uphill'), before.indexOf('uphill'))
assert.equal(rerouted.filter((run) => run === 'uphill').length, 1)
const keptPrize = kept.cottagePrize()
pickPipe(kept, rerouted.indexOf('uphill'))
assert.equal(kept.cottageOutcome, 'won')
assert.deepEqual(kept.toolRoll, [keptPrize])
back(kept)
const keptSave = readPlumberFile(kept.save)
assert.equal(keptSave.slots[0]?.cottage, 4)
assert.equal(keptSave.slots[0]?.cottageRetry, 4)
assert.ok(validPlumberCloudSave(keptSave))

// Only once per stock: a second miss on the rerouted pipes spends it, and
// reloading after the re-pressurize keeps the rerouted layout (no reroll).
const twice = createSavePlumberPreview(options(file(castled)))
enterCottage(twice)
pickPipeStaying(
  twice,
  cottageRuns(4).findIndex((run) => run !== 'uphill'),
)
assert.equal(twice.cottageOutcome, 'repressurized')
const reloaded = createSavePlumberPreview(
  options(file({ ...castled, cottageRetry: 4 })),
)
enterCottage(reloaded)
assert.deepEqual(reloaded.cottageLayout(), twice.cottageLayout())
const second = twice.cottageLayout().findIndex((run) => run !== 'uphill')
pickPipe(twice, second)
assert.equal(twice.cottageOutcome, 'missed')
assert.deepEqual(twice.toolRoll, [])
back(twice)
assert.equal(readPlumberFile(twice.save).slots[0]?.cottage, 4)

// A new clear restocks it, and she will re-pressurize once again.
const fresh = createSavePlumberPreview(
  options(
    file({
      ...castled,
      done: [...castled.done, '1-3'],
      cottage: 4,
      cottageRetry: 4,
    }),
  ),
)
enterCottage(fresh)
assert.equal(fresh.worldOneClears, 5)
assert.deepEqual(fresh.cottageLayout(), cottageRuns(5))
pickPipeStaying(
  fresh,
  cottageRuns(5).findIndex((run) => run !== 'uphill'),
)
assert.equal(fresh.cottageOutcome, 'repressurized')
assert.equal(
  readPlumberFile(file({ ...castled, cottageRetry: 'x' })).slots[0]
    ?.cottageRetry,
  undefined,
)

console.log(
  "Save the Plumber Tinker's Cottage: three humming pipes, the uphill one wins a Tool Roll vial, one pick per stock, restocked by each new World 1 clear, full rolls never burn a stock, never counted as a course; after 1-castle Madame Pressure runs it and re-pressurizes one miss per stock",
)
