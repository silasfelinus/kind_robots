import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  BONEYARD_WRECK_LENGTH,
  WINDFALL_RIDGE,
  SOLID_WATER,
  TILE,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { measureClearTime } from './reportSavePlumberClearTimes'

// Glassboat Boneyard's test (GEN2-WORLDS.md 2-3, Gen-1 stage 2-2): the last
// stretch to the goal is open water crossed on a drifting raft while glass
// gulls dive-bomb her. Played with real input from the west dock.
const def = CAMPAIGN.find((stage) => stage.code === '2-2')!
assert.equal(def.name, 'Glassboat Boneyard')
const ride = def.raftRide!
assert.ok(ride, '2-2 ends on a raft ride')
assert.equal(
  CAMPAIGN.filter((stage) => stage.raftRide).length,
  1,
  'only the boneyard ends on a raft ride',
)
const stage = parseStage(def)
assert.equal(stage.cols, 357 + BONEYARD_WRECK_LENGTH)
assert.equal(ride.from, 274 + BONEYARD_WRECK_LENGTH)
assert.equal(ride.to, 339 + BONEYARD_WRECK_LENGTH)
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]
for (let col = ride.from; col <= ride.to; col++) {
  assert.equal(at(col, ride.row), SOLID_WATER, `open water at col ${col}`)
  for (let row = 0; row < ride.row; row++)
    assert.equal(at(col, row), 0, `nothing but the raft to stand on (${col})`)
}
assert.ok(at(ride.from - 1, ride.row), 'a west dock')
assert.ok(at(ride.to + 1, ride.row), 'an east dock')
const gulls = stage.spawns.filter(
  (spawn) =>
    spawn.kind === 'glass-gull' &&
    spawn.col >= ride.from &&
    spawn.col <= ride.to,
)
assert.ok(gulls.length >= 4, 'glass gulls patrol above the channel')
const goal = stage.spawns.find((spawn) => spawn.kind === 'goal')
assert.ok(goal && goal.col > ride.to, 'the goal valve is past the far dock')

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}
function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}
/** Stand on the west dock above the moored raft, the gulls still aloft. */
function onDock(mounted = false) {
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
  const run = mounted
    ? new PlumberRun({ ...options, resume })
    : new PlumberRun(options, { customLevel: def })
  if (mounted) {
    run.loadStage(index)
    run.mode = 'play'
    assert.equal(run.gurgle?.state, 'mounted')
  }
  frame(run)
  run.foes = run.foes.filter((foe) => foe.x > (ride.from - 4) * TILE)
  run.hero = {
    x: (ride.from - 4) * TILE,
    y: 18 * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  for (let i = 0; i < 20; i++) frame(run)
  assert.equal(run.mode, 'play')
  assert.equal(run.ground, true)
  return run
}
/** A canvas that records every fill colour the frame uses. */
function paint(run: PlumberRun): Set<string> {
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
  run.render(g)
  return styles
}
/**
 * Ride the raft to the far dock and walk on to the goal. `defend` jumps
 * once at the moment each gull starts its dive, so she comes down on it.
 */
function cross(run: PlumberRun, defend: boolean) {
  const state = run.raftRide!
  const raft = state.raft
  const seen = new Set<object>()
  let hold = 0
  let boarded = -1
  let docked = -1
  let tick = 0
  const caught = () => run.foes.filter((foe) => foe.state === 'gone').length
  const before = caught()
  for (; tick < 1600 && !run.cleared.length; tick++) {
    assert.equal(run.mode, 'play', `still riding at tick ${tick}`)
    const mid = raft.x + raft.w / 2
    const ashore = state.launched && raft.x >= state.endX
    if (state.launched && boarded < 0) boarded = tick
    if (ashore && docked < 0) docked = tick
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    if (ashore || run.hero.x < mid - 4) held.push('right')
    else if (run.hero.x > mid + 4 && run.riding === raft) held.push('left')
    const diver = run.foes.find(
      (foe) => foe.state === 'swoop' && !seen.has(foe),
    )
    if (defend && diver && run.riding === raft && !ashore) {
      seen.add(diver)
      pressed.push('a')
      hold = 14
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
  }
  return { boarded, docked, tick, caught: caught() - before }
}

// The raft waits at its mooring until she steps aboard.
{
  const run = onDock()
  const state = run.raftRide!
  for (let i = 0; i < 120; i++) frame(run)
  assert.equal(state.launched, false, 'the raft stays moored without her')
  assert.equal(state.raft.x, state.raft.baseX)
  const styles = paint(run)
  assert.ok(styles.has('#8a6544'), 'driftwood logs are drawn')
  assert.ok(styles.has('rgba(126, 214, 186, 0.8)'), 'a sea-glass sail')
}

// Stepping aboard casts off; mid-ride the wake foams behind the raft.
{
  const run = onDock()
  for (let i = 0; i < 200; i++)
    frame(run, run.riding || run.raftRide!.launched ? [] : ['right'])
  assert.equal(run.mode, 'play')
  assert.equal(run.raftRide!.launched, true, 'boarding casts off')
  assert.ok(run.raftRide!.raft.x > run.raftRide!.raft.baseX, 'it drifts east')
  assert.ok(
    paint(run).has('rgba(232, 248, 255, 0.75)'),
    'a moving raft trails a wake',
  )
}

// Ridden without a fight, the gulls lead their dives onto the moving deck:
// they rob her of tokens first and take hearts once her pockets are empty.
{
  const run = onDock()
  const result = cross(run, false)
  assert.ok(result.boarded >= 0, 'stepping aboard casts off')
  assert.ok(result.docked > result.boarded, 'the raft reaches the far dock')
  assert.ok(
    run.foes.some((foe) => foe.carry > 0),
    'a glass gull flies off with stolen tokens',
  )
  assert.ok(run.hearts < 3, 'dives land on an idle rider')
}

// Jumping as each gull dives brings her down on top of it: every gull is
// caught, she keeps her hearts and tokens, and the ride ends at the goal.
{
  const run = onDock()
  const score = run.score
  const state = run.raftRide!
  const result = cross(run, true)
  assert.equal(result.caught, gulls.length, 'every diving gull is stomped')
  assert.equal(run.hearts, 3, 'no gull lands a hit')
  assert.equal(run.deaths, 0, 'no deaths on the ride')
  assert.ok(run.tokens > 0, 'tokens collected over the channel are kept')
  assert.ok(run.score > score)
  assert.deepEqual(run.cleared, ['2-2'], 'the goal is beyond the far dock')
  const ticks = result.docked - result.boarded
  const span = state.endX - state.raft.baseX
  assert.ok(
    Math.abs(ticks - span / ride.speed) < 3,
    `the raft drifts at its set speed (${ticks} ticks)`,
  )
  assert.ok(ticks > 60 * 15, 'a ride of more than fifteen seconds')
  console.log(
    `  raft ride: ${ticks} ticks (${(ticks / 60).toFixed(1)} s) dock to dock`,
  )
}

// Leaping off the stern into the sea drowns her; the respawn finds the raft
// moored at the west dock again.
{
  const run = onDock()
  const state = run.raftRide!
  for (let i = 0; i < 300 && !state.launched; i++)
    frame(run, run.riding ? [] : ['right'])
  assert.ok(state.launched)
  for (let i = 0; i < 60; i++) frame(run)
  assert.equal(run.riding, state.raft, 'she is aboard mid-channel')
  const deaths = run.deaths
  for (let i = 0; i < 200 && run.mode === 'play'; i++)
    frame(run, ['left'], i === 0 ? ['a'] : [])
  assert.equal(run.mode, 'dying', 'the sea is fatal without the Tidecoat')
  const respawned = () => (run.mode as string) === 'play'
  for (let i = 0; i < 300 && !respawned(); i++) frame(run)
  assert.ok(respawned(), 'she respawns')
  assert.equal(run.deaths, deaths + 1)
  assert.equal(run.raftRide!.launched, false, 'the raft is moored again')
  assert.equal(run.raftRide!.raft.x, run.raftRide!.raft.baseX)
}

// A mounted heroine must stay supported by the moving deck through every
// bob cycle. Only leaving the deck should engage Gurgle's surface swim.
{
  const run = onDock(true)
  run.foes.length = 0
  const state = run.raftRide!
  const raft = state.raft
  // Board fully rather than stopping as soon as her hitbox grazes the edge.
  for (let i = 0; i < 300; i++) {
    const error = raft.x + raft.w / 2 - run.hero.x - run.hero.vx * 3
    if (state.launched && run.riding === raft && Math.abs(error) < 2) break
    frame(run, [error > 0 ? 'right' : 'left'])
  }
  assert.ok(state.launched, 'Gurgle boards the raft')
  assert.equal(run.riding, raft)
  assert.ok(Math.abs(raft.x + raft.w / 2 - run.hero.x) < 12)
  const charged = run.gurgle?.water
  for (let i = 0; i < 450; i++) {
    frame(run)
    assert.equal(run.riding, raft, 'wake does not dismount the rider')
    assert.equal(run.gurgle?.state, 'mounted')
    assert.equal(run.gurgle?.water, charged, 'deck is not swimming')
  }
  assert.ok(raft.x > raft.baseX)
  assert.equal(run.deaths, 0)
  for (let i = 0; i < 120 && run.riding; i++) frame(run, ['left'])
  for (let i = 0; i < 60 && !run.gurgle?.water; i++) frame(run, ['left'])
  assert.equal(run.gurgle?.water, true, 'leaving the deck permits swimming')
  assert.equal(run.riding, null)
  assert.equal(run.deaths, 0)
}

// The autopilot and attract demo hop a line of fixed piers instead.
{
  const run = new PlumberRun(options, { customLevel: def, autopilot: true })
  frame(run)
  assert.equal(run.raftRide, null)
  const piers = run.platforms.filter(
    (p) => p.kind === 'pier' && p.x >= ride.from * TILE,
  )
  assert.ok(piers.length >= 10, 'stepping piers for the pilot')
}

// Cold predictive input route times the entire longer course, separate from
// the real-input raft ride above (the pilot uses fixed piers instead).
{
  const time = measureClearTime(CAMPAIGN.indexOf(def))
  console.log(
    `Glassboat Boneyard expert pilot: ${time.seconds}s, ${time.deaths} deaths`,
  )
  assert.ok(time.cleared, 'the expanded course is reachable end to end')
  assert.ok(time.seconds >= 120, 'the wrecks are a substantial expedition')
}

console.log('Save the Plumber Glassboat Boneyard raft ride: OK')

/** Windfall's cart waits, carries her downhill and leaves her at the depot. */
{
  const cartRun = new PlumberRun(options, { customLevel: WINDFALL_RIDGE })
  frame(cartRun)
  const state = cartRun.raftRide!
  const cart = state.raft
  const startY = cart.y
  assert.equal(state.cartEndY, 21 * TILE - 4)
  for (let i = 0; i < 60; i++) frame(cartRun)
  assert.equal(state.launched, false)
  assert.equal(cart.x, cart.baseX)
  const dock = 10 * TILE + TILE / 2
  for (let i = 0; i < 200 && Math.abs(cartRun.hero.x - dock) > 3; i++)
    frame(cartRun, [cartRun.hero.x < dock ? 'right' : 'left'])
  for (let i = 0; i < 8; i++) frame(cartRun)
  for (let i = 0; i < 150 && !state.launched; i++) {
    const error = cart.x + cart.w / 2 - cartRun.hero.x - cartRun.hero.vx * 5
    const held: ArcadeButton[] = ['a']
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    frame(cartRun, held, i === 0 ? ['a'] : [])
  }
  assert.ok(state.launched, 'the heroine boards the cart by jumping')
  for (let i = 0; i < 1000 && cart.x < state.endX; i++) {
    frame(cartRun)
    assert.equal(cartRun.mode, 'play')
    assert.equal(cartRun.riding, cart, 'the descending cart carries its rider')
  }
  assert.equal(cart.x, state.endX)
  assert.equal(cart.y, state.cartEndY)
  assert.ok(cart.y > startY + 80, 'the cart descends six tile rows')
  for (let i = 0; i < 200 && !cartRun.checkpoints[0]?.reached; i++)
    frame(cartRun, ['right'])
  assert.ok(cartRun.checkpoints[0]?.reached, 'the cart arrives at the depot')
  assert.equal(cartRun.deaths, 0)
  assert.ok(cartRun.darknessActive)
}
