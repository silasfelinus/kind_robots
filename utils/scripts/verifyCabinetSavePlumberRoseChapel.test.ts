// Real-input acceptance for Save the Plumber 6-c Rose Chapel (conductor
// save-the-plumber t-067, GEN2-WORLDS.md 6-c). One saved adventure earns the
// Glowpipe Caverns (6-2) secret the real way: the glowstone carried to the
// dead glowpipe shows the Bypass Valve, which opens 6-c on the map. From that
// save she walks the map to the chapel, clears its six timed crystal spans,
// and the valve's saved clear powers the pink Rose rails; the post-clear
// cache pays once and she returns to the map. The rails are then witnessed in
// 6-2 (its first crystal bridge stays solid while unlit), 7-2 and 8-3 (pink
// rails across the chase pits), each against the same save without the
// chapel, whose ordinary route still clears. Every check plays input frames.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  GLOW_FLOOR,
  GLOW_LAMP,
  GLOW_MINE,
  GLOW_SPUR,
  ROSE_CHAPEL_CACHE,
  ROSE_CHAPEL_CODE,
  ROSE_RAIL_NODES,
  SOLID_BLOCK,
  SOLID_BRIDGE,
  TILE,
  chapelCourse,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
  roseRailsPowered,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
  stepFrom,
} from '../arcade/games/savePlumberOverworld'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

type Input = ReturnType<typeof emptyInput>
type SaveFile = ReturnType<typeof readPlumberFile>
const modeOf = (run: PlumberRun): string => run.mode
const pilotOf = (run: PlumberRun) => run as unknown as { pilotInput(): Input }
const directions = ['up', 'down', 'left', 'right'] as const
const chapel = chapelCourse(ROSE_CHAPEL_CODE)!
const railsIn = (code: string) =>
  (optionalCourse(code) ??
    CAMPAIGN.find((course) => course.code === code))!.switchBlocks!.filter(
    (block) => block.chapel === ROSE_CHAPEL_CODE,
  )

const serialize = (run: PlumberRun): SaveFile =>
  readPlumberFile(JSON.parse(JSON.stringify(readPlumberFile(run.save))))

/** Resume a serialized adventure as the cabinet would: START, A, the map. */
function resume(file: unknown): PlumberRun {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: file,
  })
  frame(run, [], ['start'])
  frame(run, [], ['a'])
  settle(run)
  assert.equal(modeOf(run), 'map')
  return run
}

function settle(run: PlumberRun) {
  for (let i = 0; i < 400 && (run.mapWalk || run.mapRevealTimer); i++)
    frame(run)
}

/** Walk the map with direction presses along the open roads to `to`. */
function walkMap(run: PlumberRun, to: string) {
  const seen = new Map<string, ArcadeButton[]>([[run.mapNodeId, []]])
  const queue = [run.mapNodeId]
  while (queue.length && !seen.has(to)) {
    const at = queue.shift()!
    for (const dir of directions) {
      const step = stepFrom(at, dir, run.progress)
      if (!step || seen.has(step.to.id)) continue
      seen.set(step.to.id, [...seen.get(at)!, dir])
      queue.push(step.to.id)
    }
  }
  const presses = seen.get(to)
  assert.ok(presses, `an open road from ${run.mapNodeId} to ${to}`)
  for (const dir of presses) {
    frame(run, [], [dir])
    settle(run)
  }
  assert.equal(run.mapNodeId, to)
}

/** A on the current map node, then wait out its title card. */
function enter(run: PlumberRun) {
  frame(run, [], ['a'])
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) frame(run)
  assert.equal(modeOf(run), 'play')
}

function backToMap(run: PlumberRun) {
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map')
}

function pilot(run: PlumberRun, done: () => boolean, limit = 60 * 400) {
  for (let i = 0; i < limit && modeOf(run) === 'play' && !done(); i++)
    run.update(pilotOf(run).pilotInput())
}

// Wiring: every built Rose-rail course carries rails at its walking surface,
// across an open pit; the one still to build is listed for its task.
{
  assert.equal(chapel.name, 'Rose Chapel')
  assert.ok(nodeBuilt(mapNode('6-c')))
  const built = ROSE_RAIL_NODES.filter((id) => nodeBuilt(mapNode(id)))
  assert.deepEqual(built, ['6-2', '6-4', '7-2', '7-4', '8-3'])
  assert.deepEqual(
    ROSE_RAIL_NODES.filter((id) => !nodeBuilt(mapNode(id))),
    ['sky-4'],
    'unbuilt: its course must add Rose rails when it is built',
  )
  for (const id of built) {
    const def =
      optionalCourseAtNode(id) ??
      CAMPAIGN.find((course) => course.code === mapNode(id)!.stage)!
    const code = def.code
    assert.equal(stageNode(code)?.id, id)
    const stage = parseStage(def)
    const rails = railsIn(code)
    assert.ok(rails.length > 0, `${code} has Rose rails`)
    const solid = (col: number, row: number) =>
      stage.solid[row * stage.cols + col]!
    const first = rails[0]!
    assert.ok(solid(first.from - 1, first.row), `${code}: from a bank`)
    assert.equal(solid(first.from - 1, first.row - 1), 0, `${code}: bank top`)
    for (const rail of rails)
      for (let col = rail.from; col <= rail.to; col++) {
        assert.ok(
          [0, SOLID_BRIDGE].includes(solid(col, rail.row)),
          `${code} ${col}: a gap or a crystal bridge until powered`,
        )
        for (let row = rail.row + 1; row < stage.rows; row++)
          assert.equal(solid(col, row), 0, `${code} ${col}: over an open pit`)
      }
  }
  assert.equal(roseRailsPowered(['6-2', ROSE_CHAPEL_CODE]), true)
  assert.equal(roseRailsPowered(new Set(['6-2'])), false)
  assert.equal(roseRailsPowered([]), false)
}

// 1. The 6-2 glowstone secret from the map, as in the Glowpipe Caverns
// acceptance: lamp room, Pocket Lift, the lower mine and back, the glowstone
// off the shelf, carried into the spur to the dead glowpipe, Bypass Valve.
const index62 = CAMPAIGN.findIndex((course) => course.code === '6-2')
const glowpipeStart = readPlumberFile({
  v: 3,
  active: 0,
  slots: [
    { heroine: 3, stage: index62, node: '6-2', score: 0, lives: 3, tokens: 0 },
  ],
})
const secretSave: SaveFile = (() => {
  const run = resume(glowpipeStart)
  enter(run)
  assert.equal(run.stage.code, '6-2')
  const lampFlag = () =>
    run.checkpoints.find(
      (flag) => flag.x === (GLOW_LAMP.checkpoint + 0.5) * TILE,
    )!
  pilot(run, () => lampFlag().reached)
  assert.ok(lampFlag().reached, 'the lamp room')
  walkTo(run, GLOW_LAMP.lift.col + 0.5)
  assert.equal(run.power, 'pocket-lift')
  walkTo(run, GLOW_LAMP.pipe + 0.5)
  frame(run, [], ['down'])
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), GLOW_MINE.floor, 'the lower mine')
  walkTo(run, GLOW_MINE.carts[0]! - 1.5)
  assert.ok(jumpTo(run, GLOW_MINE.carts.at(-1)! + 4, GLOW_MINE.floor))
  for (let i = 0; i < 600 && run.hero.x < (GLOW_MINE.heart + 0.5) * TILE; i++) {
    const foe = run.foes.find(
      (each) =>
        each.state !== 'gone' &&
        each.state !== 'idle' &&
        !each.fade &&
        Math.abs(each.x - run.hero.x) < 44 &&
        Math.abs(each.y - (run.hero.y + HERO_TALL)) < 20,
    )
    frame(run, foe ? [] : ['right'], foe && i % 8 === 0 ? ['x'] : [])
  }
  walkTo(run, GLOW_MINE.carts.at(-1)! + 1.5)
  assert.ok(jumpTo(run, GLOW_MINE.carts[0]! - 3, GLOW_MINE.floor))
  walkTo(run, GLOW_MINE.exit + 0.5)
  frame(run, [], ['down'])
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), GLOW_FLOOR, 'back up in the lamp room')
  assert.ok(jumpTo(run, GLOW_LAMP.shelf.from + 0.5, GLOW_LAMP.shelf.row))
  walkTo(run, GLOW_LAMP.glowstone.col - 0.6)
  frame(run, ['right'])
  frame(run, [], ['x'])
  const stone = run.fruits.find((fruit) => fruit.lantern)!
  assert.equal(stone.state, 'held', 'Pocket Lift lifts the glowstone')
  walkTo(run, GLOW_SPUR.mouth - 3)
  assert.ok(jumpTo(run, GLOW_SPUR.mouth + 1.5, GLOW_SPUR.floor))
  for (let i = 0; i < 300 && !run.bypassValveSeen; i++) frame(run, ['right'])
  assert.ok(run.secretExitShown, 'the dead glowpipe shows the Bypass Valve')
  walkTo(run, GLOW_SPUR.valve.col + 0.5)
  frame(run, [], ['down'])
  assert.equal(modeOf(run), 'clear')
  backToMap(run)
  assert.ok(run.secrets.has('6-2'))
  assert.ok(!run.done.has(ROSE_CHAPEL_CODE))
  assert.ok(nodeReachable('6-c', run.progress), 'the valve opens 6-c')
  assert.equal(run.deaths, 0)
  return serialize(run)
})()
console.log('Rose route: 6-2 glowstone secret earned from the map, 6-c open')

// 2. The chapel the real way: from the secret save, walk the map to 6-c and
// clear its six timed spans. She waits on each near bank for a lit window
// with time to cross, as a player reading the pulse does.
let chapelTicks = 0
const roseSave: SaveFile = (() => {
  const run = resume(secretSave)
  walkMap(run, '6-c')
  enter(run)
  assert.equal(run.stage.name, 'Rose Chapel')
  assert.ok(!run.roseRailsPowered)
  const spans = chapel.switchBlocks!
  for (const span of spans)
    assert.equal(run.solidAt(span.from, span.row) === SOLID_BLOCK, false)
  const crossed = new Set<number>()
  let waits = 0
  while (modeOf(run) === 'play' && chapelTicks < 60 * 120) {
    const input = emptyInput()
    const upcoming = spans.find(
      (span) =>
        run.hero.x >= (span.from - 3) * TILE &&
        run.hero.x < span.from * TILE - 22,
    )
    if (upcoming && run.tick % 270 > 100) waits++
    else input.held.right = true
    run.update(input)
    for (const span of spans)
      if (run.hero.x > (span.to + 1) * TILE) crossed.add(span.from)
    chapelTicks++
  }
  assert.equal(modeOf(run), 'clear', 'the chapel clears')
  assert.equal(crossed.size, 6, 'all six timed crystal spans crossed')
  assert.ok(waits > 0, 'she waits for the bridge light')
  assert.equal(run.deaths, 0, 'no deaths')
  assert.ok(
    chapelTicks >= 60 * 60 && chapelTicks <= 60 * 90,
    `a 60-90 s clear (${(chapelTicks / 60).toFixed(1)} s)`,
  )
  for (const span of spans)
    for (let col = span.from; col <= span.to; col++)
      assert.equal(run.solidAt(col, span.row), SOLID_BLOCK, 'valve-powered')
  backToMap(run)
  assert.equal(run.mapNodeId, '6-c')
  assert.ok(run.roseRailsPowered)
  const file = serialize(run)
  assert.ok(file.slots[0]?.done?.includes(ROSE_CHAPEL_CODE), 'saved')
  assert.ok(!file.slots[0]?.chapelCaches?.includes(ROSE_CHAPEL_CODE))
  return file
})()
console.log(
  `Rose Chapel connected clear: ${(chapelTicks / 60).toFixed(1)} s, 0 deaths, switch saved`,
)

// 3. Revisit: the saved clear opens the cache across two powered pink spans;
// it pays once, she returns to the map, and the next visit is the chapel.
const cachedSave: SaveFile = (() => {
  const run = resume(roseSave)
  assert.equal(run.mapNodeId, '6-c')
  const tokens = run.tokens
  const lives = run.lives
  enter(run)
  assert.equal(run.stage.name, 'Rose Chapel Cache')
  for (const span of ROSE_CHAPEL_CACHE.switchBlocks!)
    for (let col = span.from; col <= span.to; col++)
      assert.equal(run.solidAt(col, span.row), SOLID_BLOCK, 'powered span')
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) frame(run, ['right'])
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.tokens, tokens + 20)
  assert.equal(run.lives, Math.min(99, lives + 1))
  assert.deepEqual(run.toolRoll, ['sailwing'])
  backToMap(run)
  assert.equal(run.mapNodeId, '6-c')
  const file = serialize(run)
  assert.deepEqual(file.slots[0]?.chapelCaches, [ROSE_CHAPEL_CODE])
  const again = resume(file)
  enter(again)
  assert.equal(again.stage.name, 'Rose Chapel', 'the cache pays only once')
  return file
})()
console.log('Rose Chapel cache: two powered spans, paid once, back to the map')

// 4. The 6-2 crossing, from the saved files. Both walk the map to 6-2 and go
// to the first crystal bridge's near bank; there she waits for the dark and
// walks on. Without the chapel the unlit bridge drops her; with it the pink
// rail holds. Either way the ordinary route then clears the course.
const [glowRail] = railsIn('6-2')
for (const [label, file] of [
  ['without Rose', secretSave],
  ['with Rose', cachedSave],
] as const) {
  const run = resume(file)
  walkMap(run, '6-2')
  enter(run)
  assert.equal(run.stage.code, '6-2')
  const powered = label === 'with Rose'
  assert.equal(run.roseRailsPowered, powered)
  pilot(
    run,
    () =>
      run.ground &&
      feetRow(run) === glowRail!.row &&
      run.hero.x >= (glowRail!.from - 5) * TILE,
  )
  walkTo(run, glowRail!.from - 1.5)
  assert.equal(feetRow(run), glowRail!.row)
  assert.equal(run.deaths, 0, 'the near bank, the ordinary way')
  for (let i = 0; i < 300 && run.bridgeLit(run.tick); i++) frame(run)
  assert.ok(!run.bridgeLit(run.tick), 'the glowpipes are dark')
  assert.equal(
    run.solidAt(glowRail!.from, glowRail!.row),
    powered ? SOLID_BLOCK : 0,
  )
  const deaths = run.deaths
  for (
    let i = 0;
    i < 120 &&
    modeOf(run) === 'play' &&
    run.hero.x < (glowRail!.to + 2.5) * TILE;
    i++
  )
    frame(run, ['right'])
  if (powered) {
    assert.equal(modeOf(run), 'play')
    assert.ok(!run.bridgeLit(run.tick), 'still dark as she crosses')
    assert.ok(run.hero.x >= (glowRail!.to + 2.5) * TILE, 'across the rail')
    assert.equal(feetRow(run), glowRail!.row)
  } else {
    for (let i = 0; i < 120 && modeOf(run) === 'play'; i++) frame(run)
    assert.equal(modeOf(run), 'dying', 'the unlit bridge drops her')
    for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) frame(run)
    assert.equal(run.deaths, deaths + 1)
  }
  let ticks = 0
  pilot(run, () => (ticks++, false))
  assert.equal(modeOf(run), 'clear', `6-2 clears ${label}`)
  backToMap(run)
  assert.ok(run.done.has('6-2'))
  console.log(
    `6-2 Rose crossing ${label}: ${powered ? 'crossed the unlit pink rail' : 'fell through the unlit bridge'}; ordinary route cleared (${(ticks / 60).toFixed(1)} s more)`,
  )
}

// 5. 7-2 and 8-3: the saved clears with and without Rose, moved to the node.
// From the near bank she walks straight on, jumping only when blocked: the
// pink rail carries her over the chase pit, the bare pit drops her. The
// ordinary route clears either way, and the rails never trap her.
for (const code of ['7-2', '8-3']) {
  const rails = railsIn(code)
  const first = rails[0]!
  const last = rails.at(-1)!
  const index = CAMPAIGN.findIndex((course) => course.code === code)
  for (const powered of [false, true]) {
    const slot = cachedSave.slots[0]!
    const done = (slot.done ?? []).filter(
      (id) => powered || id !== ROSE_CHAPEL_CODE,
    )
    const run = resume({
      ...cachedSave,
      slots: [{ ...slot, done, node: code, stage: index }, null, null],
    })
    enter(run)
    assert.equal(run.stage.code, code)
    assert.equal(run.roseRailsPowered, powered)
    pilot(run, () => run.ground && run.hero.x >= (first.from - 4) * TILE)
    walkTo(run, first.from - 1.5)
    assert.equal(feetRow(run), first.row, `${code}: on the near bank`)
    const deaths = run.deaths
    let x = run.hero.x
    for (
      let i = 0;
      i < 400 && modeOf(run) === 'play' && run.hero.x < (last.to + 2.5) * TILE;
      i++
    ) {
      const held: ArcadeButton[] = ['right']
      const blocked = run.ground && run.hero.x - x < 0.05 && i > 2
      if (blocked) held.push('a')
      x = run.hero.x
      frame(run, held, blocked ? ['a'] : [])
    }
    if (powered) {
      assert.equal(modeOf(run), 'play')
      assert.ok(run.hero.x >= (last.to + 2.5) * TILE, `${code}: across`)
      assert.equal(feetRow(run), first.row, `${code}: on the far bank`)
      assert.equal(run.deaths, deaths)
    } else {
      for (let i = 0; i < 120 && modeOf(run) === 'play'; i++) frame(run)
      assert.equal(modeOf(run), 'dying', `${code}: the bare pit`)
      for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) frame(run)
    }
    pilot(run, () => false)
    assert.equal(modeOf(run), 'clear', `${code} clears`)
    backToMap(run)
    assert.ok(run.done.has(code))
    console.log(
      `${code} Rose rails ${powered ? 'powered: walked across the pit' : 'unpowered: fell into the pit'}; ordinary route cleared`,
    )
  }
}

// The Sky Siphon's halfway tower has its own recovery point.
// Start on the dry approach, then climb with ordinary jump inputs.
{
  const def = CAMPAIGN.find((course) => course.code === '8-3')!
  const run = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: def },
  )
  const flagX = 242.5 * TILE
  const flag = run.checkpoints.find((checkpoint) => checkpoint.x === flagX)
  assert.ok(flag, 'halfway tower checkpoint exists')
  assert.equal(flag.y, 9 * TILE)
  assert.equal(flag.reached, false)
  run.hero = {
    x: 234.5 * TILE,
    y: 17 * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  run.ground = true
  assert.ok(jumpTo(run, 236.5, 14), 'first tower ledge')
  assert.ok(jumpTo(run, 238.5, 11), 'second tower ledge')
  assert.ok(jumpTo(run, 242.5, 9), 'halfway tower summit')
  assert.ok(flag.reached, 'checkpoint reached by climbing')
  assert.equal(run.deaths, 0)
  ;(run as unknown as { die(): void }).die()
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) frame(run)
  assert.equal(modeOf(run), 'play')
  assert.equal(run.deaths, 1)
  assert.ok(Math.abs(run.hero.x - flagX) <= TILE)
  assert.equal(feetRow(run), 9)
  assert.ok(
    run.checkpoints.find((checkpoint) => checkpoint.x === flagX)?.reached,
  )
  console.log('Sky Siphon halfway tower: climb and checkpoint respawn')
}

console.log('Save the Plumber Rose Chapel route acceptance: ok')
