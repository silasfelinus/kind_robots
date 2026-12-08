// Save the Plumber 3-f Pressroom Keep (conductor save-the-plumber t-044,
// GEN2-WORLDS.md 3-f: "Combine presses, a conveyor of springfruit and key
// doors"). Every replay starts on the world map at node 3-f with a real
// save and plays the fortress through run.update() with button frames
// only: no teleports, no fixtures, no injected clears.
//  - Main route: gatehouse keys, the rebound wall, the bottling line mid
//    and its checkpoint, the vat hall, the pressing floor, the pulp pit,
//    the crusher corridor Test and Old Pulpjaw, timed against the
//    2.5-3 minute expert target, back to the map with 3-4 opened.
//  - Gear: the press-bed Gear is out of plain reach (a plain springfruit
//    bounce tops out below it, and below the rebound wall) and is taken by
//    riding a pressed fruit's rebound up the chimney.
//  - Respawn: empty hands in the crusher corridor are crushed; she
//    respawns at the bottling checkpoint, takes the Juice Flood Pearl by
//    wading and wall-clinging, carries a fruit through the corridor, finds
//    a plain stomp useless on Pulpjaw and beats him through the
//    lure-press-rebound-valve loop.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  parseStage,
  PRESSROOM_ARENA,
  PRESSROOM_CHECKPOINT,
  PRESSROOM_CORRIDOR,
  PRESSROOM_GEAR,
  PRESSROOM_KEEP,
  PRESSROOM_PULP_PIT,
  PRESSROOM_REBOUND_WALL,
  SOLID_LOCK,
  TILE,
} from '../arcade/games/savePlumberLevels'
import {
  createSavePlumberPreview,
  HERO_TALL,
  JUICE_WALK,
  PRESS_CYCLE,
  PRESS_TELL,
  PULPJAW_TELL,
  pressPlate,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { nodeReachable } from '../arcade/games/savePlumberOverworld'
import { emptyInput } from '../arcade/types'
import * as route from './savePlumberPressroomRoute'

const PRIOR = ['3-1', '3-2', '3-h', '3-3']
const EXPERT_MIN = 150
const EXPERT_MAX = 180

/** A save standing on map node 3-f; Start, then A three times, enters it. */
function enterFromMap(): PlumberRun {
  const save = {
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: CAMPAIGN.findIndex((course) => course.code === '3-3'),
        node: '3-f',
        done: PRIOR,
        score: 0,
        lives: 3,
        tokens: 0,
      },
      null,
      null,
    ],
  }
  const run = createSavePlumberPreview({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: save,
  })
  for (const button of ['start', 'a', 'a', 'a'] as const) {
    const input = emptyInput()
    input.pressed[button] = true
    input.held[button] = true
    run.update(input)
  }
  assert.equal(run.stage.code, '3-f')
  assert.equal(run.mode, 'play')
  return run
}

/** The gatehouse and key hall, by the predictive pilot. */
function keyHall(run: PlumberRun) {
  route.pilotUntil(run, () => run.hero.x > 126 * TILE)
  assert.equal(run.mode, 'play')
  assert.equal(run.boltsOpened, 2, 'both gatehouse bolts open')
}

/** Old Pulpjaw, watched: each slam must follow a full drip tell. */
function watchPulpjaw(run: PlumberRun) {
  const boss = run.boss!
  const log = { tells: 0, slams: 0, untold: 0, plainHits: 0 }
  let state = boss.state
  let tellFrom = -1
  const update = run.update.bind(run)
  run.update = (input) => {
    const rebounding = run.rebounding
    const hp = boss.hp
    update(input)
    if (boss.hp < hp && !rebounding) log.plainHits++
    if (boss.state === state) return
    if (boss.state === 'tell') {
      log.tells++
      tellFrom = run.tick
    }
    if (boss.state === 'burst') {
      log.slams++
      if (tellFrom < 0 || run.tick - tellFrom < PULPJAW_TELL) log.untold++
      tellFrom = -1
    }
    state = boss.state
  }
  return log
}

/** Back to the map after the clear; returns the run's progress. */
function toMap(run: PlumberRun) {
  for (let i = 0; i < 3000 && (run.mode as string) !== 'map'; i++) {
    const input = emptyInput()
    if ((run.mode as string) === 'victory' && i % 30 === 0) {
      input.pressed.a = true
      input.held.a = true
    }
    run.update(input)
  }
  assert.equal(run.mode, 'map', 'the clear hands back to the map')
  return run.progress
}

// --- Structure -------------------------------------------------------------
{
  const stage = parseStage(PRESSROOM_KEEP)
  assert.equal(stage.cols, 532)
  assert.equal(stage.gate, PRESSROOM_ARENA.gate)
  assert.equal(stage.spawns.filter((s) => s.kind === 'boss').length, 1)
  const checkpoints = stage.spawns.filter((s) => s.kind === 'checkpoint')
  assert.deepEqual(
    checkpoints.map((s) => s.col),
    [PRESSROOM_CHECKPOINT.col],
    'one checkpoint, at the bottling line',
  )
  assert.ok((PRESSROOM_KEEP.presses?.length ?? 0) >= 20)
  assert.equal(PRESSROOM_KEEP.wildwater?.name, 'Juice Flood')
  assert.ok(PRESSROOM_KEEP.wildwater?.juiceFlood)
  assert.ok(PRESSROOM_KEEP.pulpjaw)
  // Every press: up, then the drip tell, then the slam onto its bed.
  for (const press of PRESSROOM_KEEP.presses ?? []) {
    const tell = press.period - PRESS_CYCLE - (press.phase ?? 0)
    assert.ok(press.period > PRESS_CYCLE)
    assert.equal(pressPlate(press, tell - 1).state, 'up')
    assert.equal(pressPlate(press, tell).state, 'tell')
    assert.equal(pressPlate(press, tell + PRESS_TELL).state, 'slam')
  }
  assert.ok(PRESSROOM_PULP_PIT.press.bed === PRESSROOM_PULP_PIT.bed.top)
}

// --- Main route: the expert clear from the map -----------------------------
{
  const run = enterFromMap()
  const start = run.tick
  assert.equal(run.keys.length, 4, 'two gatehouse keys, gantry and shelf')
  assert.equal(run.solidAt(48, 20), SOLID_LOCK)
  assert.equal(run.solidAt(124, 20), SOLID_LOCK)
  keyHall(run)

  const wall = route.climbReboundWall(run)
  assert.ok(wall.rebounded, 'a pressed fruit launches her over the wall')
  assert.ok(wall.peak < PRESSROOM_REBOUND_WALL.top * TILE)
  assert.equal(
    Math.round((run.hero.y + HERO_TALL) / TILE),
    PRESSROOM_REBOUND_WALL.top,
  )
  route.crossHighRoad(run)
  route.toCheckpoint(run)
  assert.ok(run.checkpoints[0]?.reached, 'the bottling checkpoint')

  const line = route.runBottlingLine(run)
  assert.ok(line.rebounded, 'the capping press rebound reaches the gantry')
  assert.equal(run.boltsOpened, 3, 'the gantry key opens the bottling bolt')

  const hall = route.crossVatHall(run)
  assert.ok(hall.onVat, 'the feeder fruit bounces her onto the tall vat')

  const floor = route.climbPressingFloor(run)
  assert.ok(floor.rebounded && floor.onLoft && floor.carried)
  assert.ok(floor.onShelf, 'the carried spare bounces her to the key shelf')
  assert.equal(run.boltsOpened, 4)

  const pit = route.crossPulpPit(run)
  assert.ok(pit.onBed && pit.bounced, 'the tossed fruit bridges the pulp pit')

  const corridor = route.runCrusherCorridor(run)
  assert.ok(corridor.carried)
  assert.ok(corridor.propped >= 4, 'the carried fruit props the slams')

  route.enterArena(run)
  assert.ok(run.locked)
  assert.equal(run.boss?.name, 'Old Pulpjaw')
  assert.equal(run.boss?.hp, 3)
  const watch = watchPulpjaw(run)
  const fight = route.fightPulpjaw(run)
  for (let i = 0; i < 400 && run.mode === 'play'; i++) route.frame(run)
  assert.equal(run.boss?.hp, 0)
  assert.equal(fight.valveHits, 3, 'three rebounds onto the release valve')
  assert.ok(watch.slams >= 3 && watch.untold === 0, 'every slam is told')
  assert.equal(watch.plainHits, 0)
  assert.notEqual(run.mode, 'play')

  const seconds = (run.tick - start) / 60
  console.log(
    `3-f expert route: ${seconds.toFixed(1)} s, ${run.deaths} deaths, ` +
      `${run.pressRebounds} rebounds, ${run.fruitsPressed} fruits pressed, ` +
      `${run.pressProps} props, Pulpjaw ${fight.lures} lures`,
  )
  assert.equal(run.deaths, 0)
  assert.ok(
    seconds >= EXPERT_MIN && seconds <= EXPERT_MAX,
    `expert route ${seconds.toFixed(1)} s within ${EXPERT_MIN}-${EXPERT_MAX}`,
  )
  assert.ok(run.pressRebounds >= 6, 'the rebound counter counts launches')
  assert.ok(run.fruitsPressed >= run.pressRebounds)
  const progress = toMap(run)
  assert.ok(progress.done.includes('3-f'))
  assert.ok(nodeReachable('3-4', progress), 'the castle road opens')
}

// --- Gear: out of plain reach, taken on a pressed fruit's rebound ----------
{
  const run = enterFromMap()
  keyHall(run)
  const plainWall = route.plainBounceAtWall(run)
  assert.ok(!plainWall.rebounded && !plainWall.over)
  assert.ok(
    plainWall.peak > PRESSROOM_REBOUND_WALL.top * TILE,
    'a plain bounce stays below the rebound wall top',
  )
  const wall = route.climbReboundWall(run)
  assert.ok(wall.rebounded)
  route.crossHighRoad(run)

  const plain = route.plainBounceInChimney(run)
  const gearY = (PRESSROOM_GEAR.gear.row + 1) * TILE
  assert.ok(!plain.rebounded)
  assert.ok(plain.peak > gearY + 2 * TILE, 'a plain bounce falls short')
  assert.ok(!run.gears.has('3-f'))

  const ride = route.takePressroomGear(run)
  assert.ok(ride.rebounded, 'the pressed fruit launches her up the chimney')
  assert.ok(ride.peak < gearY)
  assert.ok(run.gears.has('3-f'), 'the press-bed Gear')
  assert.ok(run.gear?.taken)
  route.toCheckpoint(run)
  assert.ok(run.checkpoints[0]?.reached)
  assert.equal(run.deaths, 0)
}

// --- Respawn, Juice Flood Pearl, the corridor Test, Pulpjaw's rules --------
{
  const run = enterFromMap()
  keyHall(run)
  route.climbReboundWall(run)
  route.crossHighRoad(run)
  route.toCheckpoint(run)
  route.runBottlingLine(run)
  route.crossVatHall(run)
  route.climbPressingFloor(run)
  route.crossPulpPit(run)
  assert.equal(run.deaths, 0)

  // The Test: empty hands under the crusher plates die.
  const at = route.enterCorridorEmptyHanded(run)
  assert.equal(run.deaths, 1, 'the corridor crushes her without a fruit')
  const corridor = PRESSROOM_CORRIDOR
  assert.ok(at.x >= corridor.from * TILE, 'she died inside the corridor')
  assert.ok(at.x < corridor.pits[0]!.from * TILE, 'crushed, not fallen')
  assert.ok(at.feet <= 21 * TILE + 1)
  route.awaitRespawn(run)
  assert.equal(run.mode, 'play')
  assert.ok(
    Math.abs(run.hero.x - (PRESSROOM_CHECKPOINT.col * TILE + TILE / 2)) < TILE,
    'she respawns at the bottling checkpoint',
  )

  route.runBottlingLine(run)
  assert.equal(run.boltsOpened, 1, 'the gantry key reopens the bottling bolt')
  const juice = route.takeJuicePearl(run)
  assert.ok(juice.flooded, 'X at the tap floods the vat hall')
  assert.ok(juice.dry > JUICE_WALK + 0.5, 'dry floor: her full walk')
  assert.ok(
    juice.wade > 0 && juice.wade <= JUICE_WALK + 0.01,
    'juice slows her',
  )
  assert.ok(juice.clung > 20, 'she clings to the faces in the juice')
  assert.ok(juice.pearl && run.pearls.has('3-f'), 'the Juice Flood Pearl')
  route.leaveVatHallWall(run)

  route.climbPressingFloor(run)
  route.crossPulpPit(run)
  const carry = route.runCrusherCorridor(run)
  assert.ok(carry.carried && carry.propped >= 4)
  assert.equal(run.deaths, 1, 'carrying a fruit, the corridor is safe')

  route.enterArena(run)
  const watch = watchPulpjaw(run)
  const stomp = route.stompPulpjaw(run)
  assert.ok(stomp.told, 'drips gather under his plate before the slam')
  assert.ok(stomp.crown, 'she lands a plain stomp on his crown')
  assert.equal(stomp.hpAfter, stomp.hpBefore, 'a plain stomp does nothing')
  const fight = route.fightPulpjaw(run)
  for (let i = 0; i < 400 && run.mode === 'play'; i++) route.frame(run)
  assert.equal(run.boss?.hp, 0)
  assert.equal(fight.valveHits, 3)
  assert.equal(watch.plainHits, 0, 'only rebounds hurt him')
  assert.equal(watch.untold, 0)
  assert.equal(run.deaths, 1)
  const progress = toMap(run)
  assert.ok(progress.done.includes('3-f'))
  assert.ok(run.pearls.has('3-f'), 'the Pearl is kept through the clear')
}

console.log('verifyCabinetSavePlumberPressroomKeep: ok')
