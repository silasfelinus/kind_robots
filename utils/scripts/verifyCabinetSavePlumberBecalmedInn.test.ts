// Real-input regression for Save the Plumber 5-h The Becalmed Inn (conductor
// save-the-plumber t-059, GEN2-WORLDS.md 5-h). A Hush House where no wind
// blows indoors: the Bellows Glider is dead weight anywhere but in an open window's
// draught, and the weathervanes over each room's doors point the true route
// only while one of its windows is open. Mid: the Dining Room checkpoint.
// Sub: the bell tower, by the Stair Hall trapdoor pipe. Gear: the linen loft
// on the far side of the corridor's high window draught. Normal exit only.
// Wildwater, Storm Indoors: the windows burst and the furniture flies as
// platforms up to the Pearl. Test: one cord opens the relay's four windows
// and their draughts carry her across four rooms on one glide. Every check
// below plays real input frames; set-up teleports are named as such.
import assert from 'node:assert/strict'
import {
  BECALMED_INN,
  BECALMED_INN_NODE_ID,
  CAMPAIGN,
  GEAR_COURSE_CODES,
  INN,
  INN_RELAY_TICKS,
  INN_ROOMS,
  INN_WINDOW_TICKS,
  TILE,
  WILDWATER_COURSE_CODES,
  enclosedPipeRooms,
  hushDoorOffset,
  hushRoomWidth,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  INN_DRAUGHT_SINK,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import { PLUMBER_ACTION_CUES } from '../arcade/games/savePlumberMusic'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const def = BECALMED_INN
const code = def.code
const stage = parseStage(def)
const rooms = INN_ROOMS
const { taproom, stairHall, bootRoom, corridor, dining, pantry, relay } =
  INN.rooms

// --- The map node and the course's shape ------------------------------------
assert.equal(code, BECALMED_INN_NODE_ID)
assert.equal(optionalCourseAtNode('5-h'), def, 'node 5-h plays the inn')
assert.equal(mapNode('5-h')?.kind, 'house')
assert.ok(nodeBuilt(mapNode('5-h')))
assert.equal(stageNode(code)?.id, '5-h')
assert.ok(GEAR_COURSE_CODES.includes(code))
assert.ok(WILDWATER_COURSE_CODES.includes(code))
assert.ok(!nodeReachable('5-3', { done: ['5-1', '5-2'] }), '5-3 waits on it')
assert.ok(nodeReachable('5-3', { done: ['5-1', '5-2', '5-h'] }))
assert.equal(def.secretExit, undefined, 'normal exit only')
assert.equal(stage.spawns.filter((s) => s.kind === 'goal').length, 0)
assert.deepEqual(
  rooms.map((room) => room.name),
  [
    'Taproom',
    'Stair Hall',
    'Boot Room',
    'Guest Corridor',
    'Dining Room',
    'Pantry',
    'Window Relay',
  ],
)
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'gear').map((s) => [s.col, s.row]),
  [[INN.loft.gear.col, INN.loft.gear.row]],
  'one Gear, on the linen loft',
)
const checkpoints = stage.spawns.filter((s) => s.kind === 'checkpoint')
assert.equal(checkpoints.length, 1)
const diningRoom = rooms[dining]!
assert.ok(
  checkpoints[0]!.col > diningRoom.col &&
    checkpoints[0]!.col < diningRoom.col + hushRoomWidth(diningRoom),
  'the only checkpoint is the Dining Room',
)
// The bell tower: a sealed room beside the inn, by the Stair Hall pipe.
assert.deepEqual(
  stage.doors.map((door) => [door.col, door.row]),
  [
    [INN.bellPipe, 21],
    [INN.tower.exit, INN.tower.floor],
  ],
)
const tower = enclosedPipeRooms(stage)
assert.equal(tower.length, 1)
assert.equal(tower[0]!.left, INN.tower.left * TILE)
// Every stairwell gap (and the relay stairwell) is a real drop.
for (const bay of [...INN.corridor.bays, ...INN.dining.bays])
  for (let col = bay; col < bay + INN.gap; col++)
    for (let row = 21; row < stage.rows; row++)
      assert.equal(stage.solid[row * stage.cols + col], 0, 'an open stairwell')
const { stairwell } = INN.dining
for (const pit of [...INN.relay.pits, stairwell])
  for (let col = pit.from; col <= pit.to; col++)
    assert.equal(stage.solid[23 * stage.cols + col], 0)
// The relay: one cord opens four windows, one breath for all four rooms.
const windows = def.innWindows!
const relayWindows = windows.filter((w) => w.latch === INN.relay.latch)
assert.equal(relayWindows.length, 4)
assert.ok(relayWindows.every((w) => w.ticks === INN_RELAY_TICKS))
assert.ok(relayWindows.every((w) => w.draught.push === 1))
// Each draught over a stairwell spans the whole gap.
for (const bay of INN.corridor.bays)
  assert.ok(
    windows.some(
      (w) =>
        w.draught.push === 1 &&
        w.draught.from < bay &&
        w.draught.to >= bay + INN.gap,
    ),
  )
for (const bay of INN.dining.bays)
  assert.ok(
    windows.some(
      (w) =>
        w.draught.push === -1 &&
        w.draught.from < bay &&
        w.draught.to >= bay + INN.gap,
    ),
  )
// The Dining Room's long stairwell: one cord, two windows, the whole drop.
const stairwellWindows = windows.filter((w) => w.latch === stairwell.latch)
assert.equal(stairwellWindows.length, 2)
for (let col = stairwell.from - 1; col <= stairwell.to + 1; col++)
  assert.ok(
    stairwellWindows.some((w) => w.draught.from <= col && w.draught.to >= col),
    'the long stairwell draught has no gap',
  )
assert.notDeepEqual(
  PLUMBER_ACTION_CUES.innWindowOpen.notes,
  PLUMBER_ACTION_CUES.innWindowSlam.notes,
)

// --- Real-input helpers ---------------------------------------------------
type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void
type Driver = { run: PlumberRun; step: Step }

function freshRun(sounds: string[] = []): Driver {
  const run = new PlumberRun(
    {
      rng: () => 0.5,
      sound: {
        play: (name: string) => sounds.push(name),
        playNotes: (notes) => {
          for (const [cue, effect] of Object.entries(PLUMBER_ACTION_CUES))
            if (effect.notes === notes) sounds.push(cue)
        },
      },
      demo: false,
      hiScore: 0,
    },
    { customLevel: def },
  )
  const step: Step = (held = [], pressed = []) => {
    const input = emptyInput()
    for (const key of [...held, ...pressed]) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    run.update(input)
  }
  for (let i = 0; i < 70; i++) step()
  assert.equal(run.mode, 'play')
  return { run, step }
}

const feetRow = (run: PlumberRun) => Math.round((run.hero.y + HERO_TALL) / TILE)
const roomOf = (run: PlumberRun) =>
  rooms.findIndex(
    (room) =>
      run.hero.x >= room.col * TILE &&
      run.hero.x < (room.col + hushRoomWidth(room)) * TILE,
  )
const doorCol = (index: number, side: 'left' | 'right') =>
  rooms[index]!.col + hushDoorOffset(rooms[index]!, side)
const HOPS: readonly number[] = [...INN.corridor.hops, ...INN.dining.hops]

/** Set-up only: stand her at a column on the floor of a room. */
function place({ run, step }: Driver, col: number, row = 21) {
  run.hero.x = (col + 0.5) * TILE
  run.hero.y = row * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  for (let i = 0; i < 8; i++) step()
  assert.equal(feetRow(run), row)
}

/** Walk to a column, hopping the trunks and chairs along the way. */
function walk({ run, step }: Driver, col: number) {
  const x = (col + 0.5) * TILE
  let hold = 0
  for (let i = 0; i < 6000 && run.mode === 'play'; i++) {
    const error = x - run.hero.x - run.hero.vx * 4
    if (Math.abs(error) < 2 && run.ground) break
    const dir = error > 0 ? 1 : -1
    const held: ArcadeButton[] = []
    if (Math.abs(error) > 3) held.push(dir > 0 ? 'right' : 'left')
    const hop = HOPS.some((h) => {
      const ahead = ((h + 0.5) * TILE - run.hero.x) * dir
      return ahead > 0 && ahead < 42 && Math.abs((h + 0.5) * TILE - x) > 20
    })
    const jump = hold === 0 && run.ground && hop
    if (jump) hold = 24
    if (hold > 0) {
      held.push('a')
      hold--
    }
    step(held, jump ? ['a'] : [])
  }
  for (let i = 0; i < 10 && run.mode === 'play'; i++) step()
  assert.ok(Math.abs(run.hero.x - x) < 8, `reaches column ${col}`)
}

/**
 * A full jump steered to a column, letting go of A at the top so she never
 * glides; true once she stands on `row`.
 */
function jumpTo({ run, step }: Driver, col: number, row: number): boolean {
  const x = (col + 0.5) * TILE
  for (let i = 0; i < 160 && run.mode === 'play'; i++) {
    const held: ArcadeButton[] = i === 0 || run.hero.vy < 0 ? ['a'] : []
    const error = x - run.hero.x - run.hero.vx * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    step(held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 6; k++) step()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** X at a latch cord: the window (or the relay's four) opens. */
function pull(driver: Driver, latch: number) {
  walk(driver, latch)
  const before = driver.run.innPulls
  driver.step([], ['x'])
  assert.equal(driver.run.innPulls, before + 1, `the cord at ${latch} pulls`)
}

/** Down at a Hush House door. */
function door(driver: Driver, index: number, side: 'left' | 'right') {
  walk(driver, doorCol(index, side))
  driver.step(['down'], ['down'])
  for (let i = 0; i < 12 && driver.run.mode === 'play'; i++) driver.step()
}

/**
 * One breath of the glider: a jump held all the way down, steered `dir`,
 * until she lands (or falls out of the inn). Returns the ticks aloft and
 * whether she ever touched down before landing at the end.
 */
function glide({ run, step }: Driver, dir: 1 | -1, release?: () => boolean) {
  const key: ArcadeButton = dir > 0 ? 'right' : 'left'
  const deaths = run.deaths
  let ticks = 0
  let floating = 0
  let maxFall = 0
  for (let i = 0; i < 900 && run.mode === 'play'; i++) {
    const free = release?.() ?? false
    step(free ? [] : ['a', key], i === 0 ? ['a'] : [])
    ticks++
    if (!run.ground && run.hero.vy > 0) {
      maxFall = Math.max(maxFall, run.hero.vy)
      if (Math.abs(run.hero.vy - INN_DRAUGHT_SINK) < 1e-9) floating++
    }
    if (i > 3 && run.ground) break
    if (run.deaths > deaths) break
  }
  for (let i = 0; i < 6 && run.mode === 'play'; i++) step()
  return { ticks, floating, maxFall }
}

/**
 * Jump, glide until she falls, then tap jump once to try a bellows pump.
 * Returns the gauge just after the tap (1 means the pump was refused).
 */
function pumpTry({ run, step }: Driver, dir: 1 | -1) {
  const key: ArcadeButton = dir > 0 ? 'right' : 'left'
  step(['a', key], ['a'])
  for (let i = 0; i < 90 && !(i > 3 && run.hero.vy > 0 && !run.ground); i++)
    step(['a', key])
  step([key])
  step(['a', key], ['a'])
  const pressure = run.bellowsPressure
  for (let i = 0; i < 300 && !run.ground; i++) step(['a', key])
  for (let i = 0; i < 6; i++) step()
  return pressure
}

/** Respawn after a death, back in play. */
function respawn({ run, step }: Driver) {
  for (let i = 0; i < 400 && run.mode !== 'play'; i++) step()
  assert.equal(run.mode, 'play')
}

/** A stand-in canvas that records the fill colours a frame uses. */
const styles = new Set<string>()
const canvas = new Proxy(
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
const VANE_LIT = '#f2c14e'
const VANE_SLACK = '#8c8478'

// --- Taproom: the glider, a cord, the vanes and the slam ------------------
{
  const sounds: string[] = []
  const driver = freshRun(sounds)
  const { run, step } = driver
  assert.equal(run.power, null)
  walk(driver, INN.gliders[0])
  assert.equal(run.power, 'bellows', 'the Taproom Bellows Glider')
  assert.equal(run.innVaneNow(taproom), null, 'becalmed: the vanes hang slack')
  styles.clear()
  run.render(canvas)
  assert.ok(styles.has(VANE_SLACK) && !styles.has(VANE_LIT))
  // Dead weight: a held jump indoors falls at full weight, no glide.
  const shut = glide(driver, 1)
  assert.equal(shut.floating, 0, 'the glider is dead weight indoors')
  assert.ok(shut.maxFall > 4, 'she falls at full weight')
  // No wind indoors: a tap of jump mid-fall cannot pump the bellows.
  assert.equal(pumpTry(driver, 1), 1, 'no pump in still air')
  const latch = windows.find((w) => w.col < 24)!.latch
  pull(driver, latch)
  assert.ok(sounds.includes('innWindowOpen'))
  assert.equal(run.innVaneNow(taproom), rooms[taproom]!.drip, 'vanes point')
  styles.clear()
  run.render(canvas)
  assert.ok(styles.has(VANE_LIT), 'lit vanes drawn while the window is open')
  // In the draught the same held jump floats.
  walk(driver, latch - 4)
  const open = glide(driver, 1)
  assert.ok(open.floating > 20, 'the draught holds the glider')
  // In the draught the canvas bites, so a tap pumps and drains the gauge.
  walk(driver, latch - 4)
  assert.ok(pumpTry(driver, 1) < 1, 'the draught lets the bellows pump')
  assert.ok(
    open.ticks > shut.ticks + 15,
    `and she stays aloft longer (${open.ticks} vs ${shut.ticks})`,
  )
  for (let i = 0; i < INN_WINDOW_TICKS && run.innVaneNow(taproom); i++) step()
  assert.equal(run.innVaneNow(taproom), null, 'the window slams shut')
  assert.ok(sounds.includes('innWindowSlam'))
  assert.equal(run.deaths, 0)
}

// --- True route: a wrong door does not progress -----------------------------
{
  const driver = freshRun()
  const { run } = driver
  walk(driver, INN.gliders[0])
  // Taproom's back door just loops the Taproom.
  door(driver, taproom, 'left')
  assert.equal(roomOf(run), taproom, 'the Taproom back door goes nowhere')
  door(driver, taproom, 'right')
  assert.equal(roomOf(run), stairHall)
  // Read the Stair Hall vanes, then take the other door on purpose.
  pull(driver, windows.find((w) => w.col >= 24 && w.col < 48)!.latch)
  const forward = run.innVaneNow(stairHall)!
  assert.equal(forward, rooms[stairHall]!.drip)
  door(driver, stairHall, forward === 'left' ? 'right' : 'left')
  assert.equal(roomOf(run), taproom, 'the wrong door sends her back a room')
  door(driver, taproom, 'right')
  assert.equal(roomOf(run), stairHall)
  door(driver, stairHall, forward)
  assert.equal(roomOf(run), bootRoom, 'the door the vanes point leads on')
  assert.equal(run.deaths, 0)
}

// --- Sub: the bell tower and back ------------------------------------------
{
  const driver = freshRun()
  const { run, step } = driver
  walk(driver, INN.gliders[0])
  door(driver, taproom, 'right')
  walk(driver, INN.bellPipe)
  step(['down'], ['down'])
  for (let i = 0; i < 12; i++) step()
  assert.equal(run.hero.x, (INN.tower.exit + 0.5) * TILE, 'up into the tower')
  assert.equal(run.activePipeRoom?.left, INN.tower.left * TILE)
  const tokens = run.tokens
  walk(driver, INN.tower.ladder.col)
  step(['up'])
  assert.ok(run.climbing, 'she takes the bell-tower ladder')
  for (let i = 0; i < 400 && !(run.ground && !run.climbing); i++) step(['up'])
  assert.equal(feetRow(run), INN.tower.ladder.top, 'up the bell-tower ladder')
  walk(driver, INN.tower.ledges[2].from + 1)
  assert.equal(feetRow(run), INN.tower.ledges[2].row, 'up to the bell loft')
  assert.ok(run.tokens > tokens, 'bell-loft tokens')
  walk(driver, INN.tower.left + 1)
  walk(driver, INN.tower.exit)
  step(['down'], ['down'])
  for (let i = 0; i < 12; i++) step()
  assert.equal(run.hero.x, (INN.bellPipe + 0.5) * TILE, 'back down the pipe')
  assert.equal(roomOf(run), stairHall)
  assert.equal(run.deaths, 0)
}

// --- Gear: the far side of the high window's draught -------------------------
{
  const driver = freshRun()
  const { run } = driver
  walk(driver, INN.gliders[0])
  place(driver, INN.loft.dresser.from - 3)
  const { dresser, wardrobe, shelf } = INN.loft
  assert.ok(jumpTo(driver, dresser.from + 0.5, dresser.top), 'onto the dresser')
  assert.ok(jumpTo(driver, wardrobe.from + 0.5, wardrobe.top), 'the wardrobe')
  // Shut: the best held jump falls short of the loft.
  walk(driver, wardrobe.to)
  glide(driver, 1)
  assert.equal(feetRow(run), 21, 'no draught: she drops to the floor')
  assert.ok(!run.gears.has(code))
  // The chest on the far side lets her climb straight back up.
  const { chest } = INN.loft
  walk(driver, chest.to + 3)
  assert.ok(jumpTo(driver, chest.to - 0.5, chest.top), 'onto the chest')
  assert.ok(jumpTo(driver, wardrobe.to - 0.5, wardrobe.top), 'and back up')
  pull(driver, wardrobe.from)
  walk(driver, wardrobe.to)
  glide(
    driver,
    1,
    () => run.hero.x > (shelf.from + 1) * TILE && run.hero.x < shelf.to * TILE,
  )
  assert.equal(feetRow(run), shelf.row, 'the draught carries her to the loft')
  walk(driver, INN.loft.gear.col)
  assert.ok(run.gears.has(code), 'the loft Gear')
  assert.equal(run.deaths, 0)
}

// --- Mid: the Dining Room checkpoint respawn ---------------------------------
{
  const driver = freshRun()
  const { run } = driver
  place(driver, diningRoom.col + (diningRoom.entry ?? 12))
  walk(driver, INN.gliders[1] - 1)
  assert.ok(run.checkpoints[0]?.reached, 'the Dining Room checkpoint')
  assert.equal(run.power, 'bellows', 'the checkpoint Bellows Glider')
  const bay = INN.dining.bays[0]!
  walk(driver, bay + INN.gap)
  glide(driver, -1)
  respawn(driver)
  assert.equal(run.deaths, 1, 'a shut window: she drops down the stairwell')
  assert.ok(
    Math.abs(run.hero.x - (INN.dining.checkpoint + 0.5) * TILE) < TILE,
    'back at the Dining Room checkpoint',
  )
  assert.equal(roomOf(run), dining)
  assert.ok(
    windows.every((_, i) => !run.innWindowOpen(i)),
    'windows shut',
  )
  walk(driver, INN.gliders[1])
  assert.equal(run.power, 'bellows')
  const latch = windows.find(
    (w) => w.draught.from < bay && w.draught.to >= bay + INN.gap,
  )!.latch
  pull(driver, latch)
  walk(driver, bay + INN.gap)
  glide(driver, -1)
  assert.equal(run.deaths, 1, 'open: the draught carries her over')
  assert.ok(run.hero.x < bay * TILE)
}

// --- Wildwater: Storm Indoors to the Pearl -----------------------------------
{
  const driver = freshRun()
  const { run, step } = driver
  place(driver, INN.dining.tap)
  step([], ['x'])
  assert.ok(run.wildwaterActive && run.innStorm, 'Storm Indoors')
  assert.ok(
    windows.every((_, i) => run.innWindowOpen(i)),
    'every window bursts open',
  )
  assert.ok(rooms.every((_, i) => run.innVaneNow(i) !== null))
  const furniture = run.platforms.filter((p) => p.kind === 'furniture')
  assert.equal(furniture.length, 3, 'chair, table and dresser take flight')
  /** Hop onto a flying piece while it rests at either end of its flight. */
  const board = (deck: (typeof furniture)[number]) => {
    for (let tries = 0; tries < 6; tries++) {
      for (let i = 0; i < 300; i++) {
        const resting = deck.dx === 0 && deck.dy === 0
        if (resting && deck.y < run.hero.y + HERO_TALL + 2) break
        step()
      }
      // Step to the near end of the piece she rides before the hop.
      const from = run.riding
      if (from)
        for (let i = 0; i < 40 && run.hero.x > from.x + 10; i++) step(['left'])
      const col = (deck.x + deck.w / 2) / TILE - 0.5
      jumpTo(driver, col, Math.round(deck.y / TILE))
      if (run.riding === deck) return
    }
    assert.fail('boards the flying furniture')
  }
  for (const deck of furniture) board(deck)
  // From the dresser, a hop up to the Pearl under the ceiling.
  for (let i = 0; i < 300 && !run.pearls.has(code); i++)
    step(['a'], i % 40 === 0 ? ['a'] : [])
  assert.ok(run.pearls.has(code), 'the Storm Indoors Pearl')
  assert.ok(!run.wildwaterActive, 'the storm drops on the Pearl')
  assert.equal(run.platforms.filter((p) => p.kind === 'furniture').length, 0)
  assert.ok(
    windows.every((_, i) => !run.innWindowOpen(i)),
    'windows shut',
  )
  assert.equal(run.deaths, 0)
}

// --- Test: the four-room window relay on one breath --------------------------
/** From the relay entry: the cord (unless `pullAt` says otherwise), the stair, the ledge. */
function climbToLedge(driver: Driver, pullCord: boolean) {
  if (pullCord) pull(driver, INN.relay.latch)
  const { step: stair, ledge } = INN.relay
  walk(driver, stair.from - 1)
  assert.ok(jumpTo(driver, stair.from + 1, stair.row), 'up the step')
  assert.ok(jumpTo(driver, ledge.from + 2, ledge.row), 'onto the ledge')
  walk(driver, ledge.to)
}
const relayRoom = rooms[relay]!
const landing = {
  from: INN.relay.partitions[2] + 1,
  to: relayRoom.col + hushRoomWidth(relayRoom) - 2,
}
{
  // Shut: the glider falls into the stairwell.
  const driver = freshRun()
  const { run } = driver
  walk(driver, INN.gliders[0])
  place(driver, relayRoom.col + 12)
  climbToLedge(driver, false)
  glide(driver, 1)
  respawn(driver)
  assert.equal(run.deaths, 1, 'no draught: down the stairwell')
}
{
  // A stale breath: the four windows shut before she launches.
  const driver = freshRun()
  const { run, step } = driver
  walk(driver, INN.gliders[0])
  place(driver, relayRoom.col + 12)
  pull(driver, INN.relay.latch)
  for (let i = 0; i < INN_RELAY_TICKS; i++) step()
  assert.equal(run.innVaneNow(relay), null)
  climbToLedge(driver, false)
  glide(driver, 1)
  respawn(driver)
  assert.equal(run.deaths, 1, 'the breath ran out: down the stairwell')
}
{
  const driver = freshRun()
  const { run, step } = driver
  walk(driver, INN.gliders[0])
  place(driver, relayRoom.col + 12)
  climbToLedge(driver, true)
  assert.equal(run.innVaneNow(relay), 'right')
  const crossed = new Set<number>()
  let touched = false
  const key: ArcadeButton = 'right'
  for (let i = 0; i < 600 && run.mode === 'play'; i++) {
    step(['a', key], i === 0 ? ['a'] : [])
    for (const [k, wall] of INN.relay.partitions.entries())
      if (run.hero.x > (wall + 1) * TILE) crossed.add(k)
    if (i > 3 && run.ground) {
      touched = run.hero.x < landing.from * TILE
      break
    }
  }
  assert.equal(crossed.size, 3, 'through all three partition windows')
  assert.ok(!touched, 'one breath: she never touches down on the way')
  assert.equal(run.deaths, 0)
  assert.ok(run.hero.x >= landing.from * TILE && feetRow(run) === 21)
  door(driver, relay, 'right')
  assert.equal(run.mode, 'clear', 'the normal exit')
  assert.ok(run.cleared.includes(code))
}

// --- The connected clear, from the map ---------------------------------------
{
  const index = CAMPAIGN.findIndex((s) => s.code === '5-2')
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: index,
        node: '5-h',
        score: 0,
        lives: 3,
        tokens: 0,
      },
    ],
  })
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: file,
  })
  const modeOf = () => run.mode as string
  let ticks = 0
  const step: Step = (held = [], pressed = []) => {
    const input = emptyInput()
    for (const key of [...held, ...pressed]) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    run.update(input)
    if (modeOf() === 'play') ticks++
  }
  step([], ['start'])
  for (let i = 0; i < 6 && modeOf() !== 'play'; i++) {
    step([], ['a'])
    for (let t = 0; t < 240 && modeOf() !== 'play'; t++) step()
  }
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, code, 'node 5-h plays The Becalmed Inn')
  const driver: Driver = { run, step }
  /** Pull a room's cord, read its vanes, take that door. */
  const readAndGo = (room: number, latch: number) => {
    pull(driver, latch)
    const side = run.innVaneNow(room)
    assert.ok(side, `the ${rooms[room]!.name} vanes point`)
    door(driver, room, side)
    return side
  }
  const roomLatch = (room: number, near: number) =>
    windows
      .filter((w) => {
        const r = rooms[room]!
        return (
          w.col >= r.col &&
          w.col < r.col + hushRoomWidth(r) &&
          w.latchRow === 21 &&
          w.draught.bottom === 17
        )
      })
      .sort((a, b) => Math.abs(a.latch - near) - Math.abs(b.latch - near))[0]!
      .latch
  walk(driver, INN.gliders[0])
  readAndGo(taproom, roomLatch(taproom, 12))
  assert.equal(roomOf(run), stairHall)
  readAndGo(stairHall, roomLatch(stairHall, 36))
  assert.equal(roomOf(run), bootRoom)
  readAndGo(bootRoom, roomLatch(bootRoom, rooms[bootRoom]!.col + 12))
  assert.equal(roomOf(run), corridor)
  // The Guest Corridor: read at the entry, then cross it bay by bay.
  const entry = rooms[corridor]!.col + 12
  pull(driver, roomLatch(corridor, entry))
  const corridorWay = run.innVaneNow(corridor)!
  assert.equal(corridorWay, 'right')
  const bayLatch = (bay: number) =>
    windows.find((w) => w.draught.from < bay && w.draught.to >= bay + INN.gap)!
      .latch
  const cross = (from: number, to: number, latch: number, dir: 1 | -1) => {
    pull(driver, latch)
    walk(driver, dir > 0 ? from - 1 : to + 1)
    glide(driver, dir)
    assert.ok(dir > 0 ? run.hero.x > (to + 1) * TILE : run.hero.x < from * TILE)
    assert.equal(run.deaths, 0, 'over the stairwell on the draught')
  }
  const crossBay = (bay: number, dir: 1 | -1) =>
    cross(bay, bay + INN.gap - 1, bayLatch(bay), dir)
  for (const bay of INN.corridor.bays) {
    if (
      bay > INN.loft.dresser.from &&
      run.hero.x < INN.loft.dresser.from * TILE
    ) {
      walk(driver, INN.loft.dresser.from - 3)
      assert.ok(
        jumpTo(driver, INN.loft.dresser.from + 0.5, INN.loft.dresser.top),
      )
      assert.ok(
        jumpTo(driver, INN.loft.wardrobe.from + 0.5, INN.loft.wardrobe.top),
      )
      walk(driver, INN.loft.wardrobe.to + 3)
    }
    crossBay(bay, 1)
  }
  door(driver, corridor, corridorWay)
  assert.equal(roomOf(run), dining)
  // The Dining Room: read at the entry, the checkpoint, then the bays west,
  // the long stairwell among them.
  pull(driver, roomLatch(dining, diningRoom.col + (diningRoom.entry ?? 12)))
  const diningWay = run.innVaneNow(dining)!
  assert.equal(diningWay, 'left')
  walk(driver, INN.dining.checkpoint - 2)
  assert.ok(run.checkpoints[0]?.reached)
  for (const bay of INN.dining.bays) {
    if (bay < stairwell.from && run.hero.x > stairwell.to * TILE)
      cross(stairwell.from, stairwell.to, stairwell.latch, -1)
    crossBay(bay, -1)
  }
  door(driver, dining, diningWay)
  assert.equal(roomOf(run), pantry)
  readAndGo(pantry, roomLatch(pantry, rooms[pantry]!.col + 12))
  assert.equal(roomOf(run), relay)
  // The Test.
  climbToLedge(driver, true)
  assert.equal(run.innVaneNow(relay), 'right')
  glide(driver, 1)
  assert.ok(run.hero.x >= landing.from * TILE, 'across the four rooms')
  door(driver, relay, 'right')
  assert.equal(run.mode, 'clear', 'The Becalmed Inn cleared from the map')
  assert.equal(run.clearedExit, 'normal')
  assert.equal(run.deaths, 0, 'the connected route clears without a death')
  assert.ok(
    ticks >= 60 * 115 && ticks <= 60 * 205,
    `the full course plays at medium expert pacing, 115-205 s (${ticks} ticks)`,
  )
  console.log(
    `The Becalmed Inn connected route: ${(ticks / 60).toFixed(2)} s, ${stage.cols} columns, ${run.innPulls} cords pulled`,
  )
}
console.log('Save the Plumber The Becalmed Inn: ok')
