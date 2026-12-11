// Lantern Orchard: one saved adventure, real map input and earned exits.
// The initial fixture represents completed Worlds 1 and 2, not World 3 progress.
import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  CAMPAIGN,
  SOLID_SLUICE,
  FALSE_SWARM_CROSSING,
  TILE,
} from '../arcade/games/savePlumberLevels'
import {
  nodeReachable,
  startId,
  stepFrom,
  worldCompletion,
} from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'
import { driveApricotSlope } from './savePlumberApricotRoute'
import {
  driveRootcellarMainRoute,
  frame as rootFrame,
  liftFrom,
  setOn,
  walkTo,
} from './savePlumberRootcellarRoute'
import { ciderPilot } from './savePlumberCiderHouseRoute'
import {
  followBlueFirefly,
  followSwarms,
  pilotUntil,
} from './savePlumberCanopiesRoute'
import * as pressroom from './savePlumberPressroomRoute'
import { driveWindfallRoute } from './savePlumberWindfallRoute'
import { driveConservatoryMainRoute } from './savePlumberConservatoryRoute'

const options = (resume: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})
const worldOne = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
const worldTwo = ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle']
const worldThree = ['3-1', '3-2', '3-h', '3-3', '3-f', '3-4', '3-castle']
const directions = ['up', 'down', 'left', 'right'] as const

function press(run: PlumberRun, button: ArcadeButton) {
  const input = emptyInput()
  input.pressed[button] = true
  run.update(input)
}
function settle(run: PlumberRun) {
  for (let i = 0; i < 240 && (run.mapWalk || run.mapRevealTimer); i++)
    run.update(emptyInput())
}
function resumeAdventure(save: unknown) {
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
  settle(run)
  assert.equal(run.mapNodeId, destination)
}

const modeOf = (run: PlumberRun): string => run.mode

// The existing course drivers supply real button frames, not injected clears.
function driveCanopies(run: PlumberRun) {
  pilotUntil(
    run,
    () =>
      run.ground &&
      run.hero.x > (FALSE_SWARM_CROSSING.from - 1) * TILE &&
      run.hero.x < FALSE_SWARM_CROSSING.from * TILE,
    40000,
  )
  assert.equal(run.mode, 'play')
  const crossing = followSwarms(run, 3)
  assert.ok(!crossing.fell)
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < 40000; i++) {
    // Read through modeOf so the earlier 'play' assertion does not narrow it.
    const mode = modeOf(run)
    if (mode === 'clear' || mode === 'over') break
    run.update(mode === 'play' ? pilot.pilotInput() : emptyInput())
  }
}

function drivePressroom(run: PlumberRun) {
  pressroom.pilotUntil(run, () => run.hero.x > 126 * TILE)
  assert.equal(run.boltsOpened, 2)
  assert.ok(pressroom.climbReboundWall(run).rebounded)
  pressroom.crossHighRoad(run)
  pressroom.toCheckpoint(run)
  assert.ok(pressroom.runBottlingLine(run).rebounded)
  assert.ok(pressroom.crossVatHall(run).onVat)
  const floor = pressroom.climbPressingFloor(run)
  assert.ok(floor.onShelf && floor.rebounded)
  const pit = pressroom.crossPulpPit(run)
  assert.ok(pit.onBed && pit.bounced)
  assert.ok(pressroom.runCrusherCorridor(run).carried)
  pressroom.enterArena(run)
  assert.equal(run.boss?.name, 'Old Pulpjaw')
  assert.equal(pressroom.fightPulpjaw(run).valveHits, 3)
  for (let i = 0; i < 400 && run.mode === 'play'; i++) pressroom.frame(run)
}

let run = resumeAdventure({
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: CAMPAIGN.findIndex((course) => course.code === '3-1'),
      node: startId(3),
      done: [...worldOne, ...worldTwo],
      score: 12000,
      lives: 5,
      tokens: 0,
    },
    null,
    null,
  ],
})
const rows: { node: string; seconds: number; deaths: number }[] = []
let alternateSave: unknown
assert.equal(run.mapNodeId, startId(3))
assert.equal(run.autopilot, false)
assert.equal(run.demo, false)
for (const [index, node] of worldThree.entries()) {
  assert.ok(!run.done.has(node), node + ': first visit')
  assert.ok(nodeReachable(node, run.progress))
  const next = worldThree[index + 1] ?? startId(4)
  assert.ok(!nodeReachable(next, run.progress), next + ': not unlocked early')
  if (node === '3-2') alternateSave = JSON.parse(JSON.stringify(run.save))
  walk(run, node)
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.mode, 'play')
  const start = run.tick
  const deaths = run.deaths
  if (node === '3-1') driveApricotSlope(run)
  else if (node === '3-2') driveRootcellarMainRoute(run)
  else if (node === '3-h') ciderPilot(run).toExit()
  else if (node === '3-3') driveCanopies(run)
  else if (node === '3-f') drivePressroom(run)
  else if (node === '3-4') driveWindfallRoute(run)
  else if (node === '3-castle') {
    const result = driveConservatoryMainRoute(run)
    assert.deepEqual([...result.baron.phases], [1, 2, 3, 4])
    assert.ok(result.sluice.opened)
  }
  assert.equal(
    run.mode,
    'clear',
    node + ': earned clear at column ' + Math.round(run.hero.x / TILE),
  )
  if (node === '3-f' || node === '3-castle') assert.equal(run.boss?.hp, 0)
  rows.push({
    node,
    seconds: (run.tick - start) / 60,
    deaths: run.deaths - deaths,
  })
  assert.ok(run.lives > 0)
  const modes = new Set<string>()
  for (let i = 0; i < 3000 && String(run.mode) !== 'map'; i++) {
    run.update(emptyInput())
    modes.add(run.mode)
  }
  if (node === '3-castle') assert.ok(modes.has('victory'))
  assert.equal(run.mode, 'map')
  settle(run)
  assert.ok(run.done.has(node))
  assert.ok(nodeReachable(next, run.progress))
  assert.ok(!run.secrets.has('3-2'), 'normal road does not need the chapel')
  assert.ok(!run.secrets.has('3-3'), 'normal road does not need the sky exit')
  assert.ok(!run.done.has('3-b'), 'normal road does not require the cottage')
  assert.ok(!run.done.has('3-c'), 'normal road does not require the chapel')
  const saved = readPlumberFile(run.save)
  assert.ok(saved.slots[saved.active]?.done?.includes(node))
  // Preserve the actual earned progress, inventory and companion on reload.
  const reloaded = resumeAdventure(JSON.parse(JSON.stringify(saved)))
  assert.deepEqual(reloaded.progress, run.progress)
  assert.equal(reloaded.tokens, run.tokens)
  assert.equal(reloaded.power, run.power)
  assert.equal(reloaded.reserve, run.reserve)
  assert.deepEqual(reloaded.toolRoll, run.toolRoll)
  assert.equal(
    readPlumberFile(reloaded.save).slots[0]?.gurgle,
    saved.slots[saved.active]?.gurgle,
  )
  assert.equal(reloaded.deaths, run.deaths)
  assert.equal(reloaded.mapNodeId, node)
  run = reloaded
}
assert.equal(worldCompletion(3, run.progress).stagesDone, worldThree.length)
walk(run, startId(4))
assert.equal(run.mapNodeId, startId(4))
const final = resumeAdventure(JSON.parse(JSON.stringify(run.save)))
assert.equal(final.mapNodeId, startId(4))
assert.ok(worldThree.every((node) => final.done.has(node)))
assert.ok(worldTwo.every((node) => final.done.has(node)))
assert.ok(worldOne.every((node) => final.done.has(node)))
console.log(
  'World 3 integrated saved-adventure replay',
  JSON.stringify({
    courses: rows,
    seconds: rows.reduce((total, row) => total + row.seconds, 0),
    deaths: rows.reduce((total, row) => total + row.deaths, 0),
  }),
)

// Fork the genuinely earned Apricot Slope save, then take both secret exits.
// No teleport, injected clear, inventory edit or pre-unlocked branch.
assert.ok(alternateSave)
let alternate = resumeAdventure(alternateSave)
const enter = (game: PlumberRun) => {
  press(game, 'a')
  press(game, 'a')
  assert.equal(modeOf(game), 'play')
}
const returnToMap = (game: PlumberRun) => {
  assert.equal(modeOf(game), 'clear')
  for (let i = 0; i < 3000 && modeOf(game) !== 'map'; i++)
    game.update(emptyInput())
  assert.equal(modeOf(game), 'map')
  settle(game)
}
assert.equal(alternate.mapNodeId, '3-1')
walk(alternate, '3-2')
assert.ok(!nodeReachable('3-c', alternate.progress))
enter(alternate)
assert.equal(alternate.stage.code, '3-2')
const secretStart = alternate.tick
const secretDeaths = alternate.deaths
assert.ok(!alternate.bypassValveSeen)
assert.ok(liftFrom(alternate, 6)?.lantern, 'lift the entrance moss lantern')
walkTo(alternate, 9)
rootFrame(alternate, [], ['down'])
assert.equal(Math.floor(alternate.hero.x / TILE), 65)
assert.ok(alternate.activePipeRoom)
assert.equal(alternate.solidAt(78, 7), SOLID_SLUICE)

// Park the light behind her, weigh the plate with the room's springfruit,
// then retrieve the lantern. The stage's other locks must remain closed.
setOn(alternate, 64, -1)
assert.equal(alternate.heldFruit, null)
const weight = liftFrom(alternate, 68)
assert.ok(weight && !weight.lantern, 'lift the springfruit, not the lantern')
setOn(alternate, 70)
assert.equal(alternate.solidAt(78, 7), 0, 'the secret sluice is lifted')
assert.deepEqual(alternate.plateLockOpen, [false, false])
assert.ok(liftFrom(alternate, 64, -1)?.lantern, 'retrieve the moss lantern')
walkTo(alternate, 85)
assert.ok(alternate.bypassValveSeen, 'the carried light reveals the valve')
assert.equal(alternate.deaths, secretDeaths)
rootFrame(alternate, [], ['down'])
assert.equal(alternate.clearedExit, 'secret')
const secretSeconds = (alternate.tick - secretStart) / 60
returnToMap(alternate)
assert.ok(alternate.secrets.has('3-2'))
assert.ok(!alternate.done.has('3-2'))
assert.ok(nodeReachable('3-c', alternate.progress))
assert.ok(!nodeReachable('3-h', alternate.progress))
assert.equal(worldCompletion(3, alternate.progress).secretsFound, 1)

alternate = resumeAdventure(JSON.parse(JSON.stringify(alternate.save)))
walk(alternate, '3-c')
enter(alternate)
assert.equal(alternate.stage.code, '3-c')
const chapelStart = alternate.tick
const chapelDeaths = alternate.deaths
for (let i = 0; i < 5400 && modeOf(alternate) === 'play'; i++) {
  const input = emptyInput()
  input.held.right = true
  alternate.update(input)
}
assert.equal(modeOf(alternate), 'clear', 'walked the entire Brass Chapel')
assert.equal(alternate.boltsOpened, 3)
assert.equal(alternate.deaths, chapelDeaths)
const chapelSeconds = (alternate.tick - chapelStart) / 60
returnToMap(alternate)
assert.ok(alternate.done.has('3-c'))
alternate = resumeAdventure(JSON.parse(JSON.stringify(alternate.save)))
assert.equal(alternate.mapNodeId, '3-c')
assert.ok(alternate.done.has('3-c'))
assert.ok(alternate.secrets.has('3-2'))
walk(alternate, '3-2')
enter(alternate)
driveRootcellarMainRoute(alternate)
assert.equal(alternate.clearedExit, 'normal')
returnToMap(alternate)
assert.ok(alternate.done.has('3-2'))
assert.ok(alternate.secrets.has('3-2'))
walk(alternate, '3-h')
enter(alternate)
ciderPilot(alternate).toExit()
returnToMap(alternate)
walk(alternate, '3-3')
assert.ok(!nodeReachable('sky-2', alternate.progress))
enter(alternate)
const led = followBlueFirefly(alternate)
assert.ok(led.landings.every(Boolean))
assert.equal(alternate.clearedExit, 'secret')
returnToMap(alternate)
assert.ok(alternate.secrets.has('3-3'))
assert.ok(!alternate.done.has('3-3'))
assert.ok(!nodeReachable('3-f', alternate.progress))
assert.equal(worldCompletion(3, alternate.progress).secretsFound, 2)
walk(alternate, 'sky-2')
alternate = resumeAdventure(JSON.parse(JSON.stringify(alternate.save)))
assert.equal(alternate.mapNodeId, 'sky-2')
walk(alternate, '3-3')
assert.ok(alternate.done.has('3-c'))
assert.ok(alternate.done.has('3-2'))
assert.ok(alternate.secrets.has('3-2'))
assert.ok(alternate.secrets.has('3-3'))
console.log(
  'World 3 integrated alternate-route replay',
  JSON.stringify({
    rootcellarSecretSeconds: secretSeconds,
    brassChapelSeconds: chapelSeconds,
    secrets: [...alternate.secrets],
    returnedFromSky: alternate.mapNodeId,
  }),
)
