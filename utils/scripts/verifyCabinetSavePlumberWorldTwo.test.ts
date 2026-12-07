// t-106: one saved adventure, real map input and earned normal exits.
// The initial fixture represents a completed World 1, not World 2 progress.
import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { CAMPAIGN, TILE } from '../arcade/games/savePlumberLevels'
import {
  nodeReachable,
  startId,
  stepFrom,
  worldCompletion,
} from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'
import { driveKelpglassMainRoute } from './savePlumberVentSlalomRoute'
import { driveMoonpoolMainRoute } from './savePlumberMoonpoolRoute'
import { driveDrydockMainRoute } from './savePlumberDrydockRoute'
import { driveLighthouseMainRoute } from './savePlumberLighthouseRoute'
import { driveBulwarkMainRoute } from './savePlumberBulwarkRoute'
import { driveBoneyardMainRoute } from './savePlumberBoneyardRoute'

const options = (resume: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})
const worldOne = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
const worldTwo = ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle']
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

// The predictive pilot supplies buttons only; the live player physics remain
// enabled, including moving piers, enemies, water, lives and checkpoints.
function driveOpenCourse(run: PlumberRun) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < 36000; i++) {
    if (run.mode === 'clear' || run.mode === 'over') break
    run.update(run.mode === 'play' ? pilot.pilotInput() : emptyInput())
  }
}

let run = resumeAdventure({
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: CAMPAIGN.findIndex((course) => course.code === '2-1'),
      node: startId(2),
      done: worldOne,
      score: 12000,
      lives: 5,
      tokens: 0,
    },
    null,
    null,
  ],
})
const rows: { node: string; seconds: number; deaths: number }[] = []
assert.equal(run.mapNodeId, startId(2))
assert.equal(run.autopilot, false)
assert.equal(run.demo, false)
for (const [index, node] of worldTwo.entries()) {
  assert.ok(!run.done.has(node), node + ': first visit')
  assert.ok(nodeReachable(node, run.progress))
  const next = worldTwo[index + 1] ?? startId(3)
  assert.ok(!nodeReachable(next, run.progress), next + ': not unlocked early')
  walk(run, node)
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.mode, 'play')
  const start = run.tick
  const deaths = run.deaths
  if (node === '2-2') driveKelpglassMainRoute(run)
  else if (node === '2-3') driveBoneyardMainRoute(run)
  else if (node === '2-h') driveLighthouseMainRoute(run)
  else if (node === '2-4') driveMoonpoolMainRoute(run)
  else if (node === '2-f') driveBulwarkMainRoute(run)
  else if (node === '2-castle') {
    const result = driveDrydockMainRoute(run)
    assert.deepEqual([...result.phases], [1, 2, 3, 4])
    assert.ok(result.tidecoatInFlood)
  } else driveOpenCourse(run)
  assert.equal(
    run.mode,
    'clear',
    node + ': earned clear at column ' + Math.round(run.hero.x / TILE),
  )
  if (node === '2-f' || node === '2-castle') assert.equal(run.boss?.hp, 0)
  rows.push({
    node,
    seconds: (run.tick - start) / 60,
    deaths: run.deaths - deaths,
  })
  assert.ok(run.lives > 0)
  for (let i = 0; i < 1200 && String(run.mode) !== 'map'; i++)
    run.update(emptyInput())
  assert.equal(run.mode, 'map')
  settle(run)
  assert.ok(run.done.has(node))
  assert.ok(nodeReachable(next, run.progress))
  assert.ok(
    !run.secrets.has('2-h'),
    'normal road does not require the roof exit',
  )
  assert.ok(!run.done.has('2-s'), 'normal road does not require the shop')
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
assert.equal(worldCompletion(2, run.progress).stagesDone, worldTwo.length)
walk(run, startId(3))
assert.equal(run.mapNodeId, startId(3))
const final = resumeAdventure(JSON.parse(JSON.stringify(run.save)))
assert.equal(final.mapNodeId, startId(3))
assert.ok(worldTwo.every((node) => final.done.has(node)))
assert.ok(worldOne.every((node) => final.done.has(node)))
console.log(
  'World 2 integrated saved-adventure replay',
  JSON.stringify({
    courses: rows,
    seconds: rows.reduce((total, row) => total + row.seconds, 0),
    deaths: rows.reduce((total, row) => total + row.deaths, 0),
  }),
)
