// Crystal Underworks: one earned saved adventure from the World 6 trailhead.
import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { CAMPAIGN, GEODE_FILTER, TILE } from '../arcade/games/savePlumberLevels'
import {
  nodeReachable,
  openPaths,
  startId,
  stepFrom,
  worldCompletion,
  worldMap,
} from '../arcade/games/savePlumberOverworld'
import {
  readPlumberFile,
  validPlumberCloudSave,
} from '../arcade/games/savePlumberSave'
import { PLUMBER_WORLDS } from '../arcade/games/savePlumberWorlds'
import { CHIME_KEYS } from '../arcade/games/savePlumberChimes'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { NORMAL_ROAD, driveOpenCourse } from './savePlumberCampaignRoutes'
import {
  driveGlowpipeSecret,
  driveHallOfHums,
  driveHallSecret,
  driveLongDrop,
  driveRoseChapel,
} from './savePlumberCrystalRoute'
import {
  feetRow,
  frame,
  jumpTo,
  pilotUntil,
  walkTo,
} from './savePlumberCanopiesRoute'

const options = (resume: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})
const earlier = [1, 2, 3, 4, 5].flatMap((world) =>
  world === 1
    ? ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
    : [...NORMAL_ROAD[world as 2 | 3 | 4 | 5]],
)
const road = ['6-1', '6-2', '6-h', '6-3', '6-f', '6-4', '6-castle']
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
const enter = (run: PlumberRun) => {
  press(run, 'a')
  press(run, 'a')
  assert.equal(modeOf(run), 'play')
  assert.equal(run.autopilot, false)
}
/** Every line of text a frame draws, through a recording canvas. */
function lettering(run: PlumberRun): string[] {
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
      set: () => true,
    },
  ) as unknown as CanvasRenderingContext2D
  run.render(g)
  return lines
}
const returnToMap = (run: PlumberRun, shown: string[] = []) => {
  assert.equal(modeOf(run), 'clear')
  const modes = new Set<string>()
  for (let i = 0; i < 3000 && modeOf(run) !== 'map'; i++) {
    run.update(emptyInput())
    modes.add(run.mode)
    if (modeOf(run) === 'victory' && !shown.length)
      shown.push(...lettering(run))
  }
  assert.equal(modeOf(run), 'map')
  settle(run)
  return modes
}
/** Reload the adventure from its serialized file, as the cabinet would. */
function reload(run: PlumberRun) {
  const file = JSON.parse(JSON.stringify(readPlumberFile(run.save)))
  const next = resumeAdventure(file)
  assert.deepEqual(next.progress, run.progress)
  assert.equal(next.score, run.score)
  assert.equal(next.lives, run.lives)
  assert.equal(next.tokens, run.tokens)
  assert.equal(next.power, run.power)
  assert.equal(next.reserve, run.reserve)
  assert.deepEqual(next.toolRoll, run.toolRoll)
  assert.deepEqual([...next.gears], [...run.gears])
  assert.deepEqual([...next.pearls], [...run.pearls])
  assert.equal(next.deaths, run.deaths)
  assert.equal(next.prospector, run.prospector)
  assert.equal(next.roseRailsPowered, run.roseRailsPowered)
  assert.equal(next.mapNodeId, run.mapNodeId)
  return next
}
/** Play the course she stands on with its campaign driver, to its clear. */
function play(run: PlumberRun, node: string) {
  enter(run)
  const start = run.tick
  const deaths = run.deaths
  if (node === '6-h') driveHallOfHums(run)
  else if (node === '6-4') driveLongDrop(run)
  else if (node === '6-castle') driveCastle(run)
  else driveOpenCourse(run)
  assert.equal(
    run.mode,
    'clear',
    node + ': earned clear at column ' + Math.round(run.hero.x / TILE),
  )
  assert.equal(run.clearedExit, 'normal', node + ': normal exit')
  return { node, seconds: (run.tick - start) / 60, deaths: run.deaths - deaths }
}

function driveCastle(run: PlumberRun) {
  const { alcove } = GEODE_FILTER
  pilotUntil(run, () => run.ground && run.hero.x >= (alcove.door - 5) * TILE)
  assert.equal(modeOf(run), 'play')
  assert.ok(jumpTo(run, alcove.door - 2 + 0.5, 18))
  assert.ok(jumpTo(run, alcove.door + 0.5, 19))
  frame(run, [], ['down'])
  assert.equal(feetRow(run), alcove.floor - 2)
  walkTo(run, alcove.gear + 0.5)
  assert.ok(run.gears.has('6-4'))
  walkTo(run, alcove.exit + 2.5)
  assert.ok(jumpTo(run, alcove.exit + 0.5, alcove.floor - 2))
  frame(run, [], ['down'])
  pilotUntil(run, () => modeOf(run) !== 'play', 60 * 360)
  assert.equal(run.boss?.hp, 0)
}
function playCabin(run: PlumberRun, host: boolean) {
  press(run, 'a')
  assert.equal(modeOf(run), 'chimes')
  assert.equal(run.chimeHost, host)
  for (let i = 0; i < 3; i++) {
    const round = run.chimeRound!
    for (let tick = 0; tick < 400 && round.phase === 'listen'; tick++)
      run.update(emptyInput())
    assert.equal(round.phase, 'echo')
    for (const note of round.pattern) press(run, CHIME_KEYS[note]!)
  }
  assert.equal(run.chimeRound?.solved, 3)
  const outcome = run.chimeRound?.result
  press(run, 'b')
  assert.equal(modeOf(run), 'map')
  assert.ok(!run.done.has('6-b'))
  return outcome
}

const initial = {
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: CAMPAIGN.findIndex((course) => course.code === '6-1'),
      node: startId(6),
      done: earlier,
      score: 18000,
      lives: 5,
      tokens: 0,
    },
    null,
    null,
  ],
}
const snapshot = (run: PlumberRun) => JSON.parse(JSON.stringify(run.save))

function normalAdventure() {
  let run = resumeAdventure(initial)
  let fork: unknown
  const rows: { node: string; seconds: number; deaths: number }[] = []
  const text: string[] = []
  assert.equal(worldCompletion(6, run.progress).stagesDone, 0)
  for (const [index, node] of road.entries()) {
    const next = road[index + 1] ?? startId(7)
    assert.ok(nodeReachable(node!, run.progress))
    assert.ok(!nodeReachable(next, run.progress), next + ' waits for clear')
    walk(run, node!)
    rows.push(play(run, node!))
    if (node === '6-f') assert.equal(run.echoBackfires, 3)
    const modes = returnToMap(run, node === '6-castle' ? text : [])
    assert.equal(modes.has('victory'), node === '6-castle')
    assert.ok(run.done.has(node!))
    assert.ok(!run.roseRailsPowered)
    assert.ok(!run.secrets.has('6-2') && !run.secrets.has('6-h'))
    assert.ok(nodeReachable(next, run.progress))
    run = reload(run)
    if (node === '6-1') fork = snapshot(run)
  }
  assert.ok(text.includes('WORLD 6 CLEAR!'), text.join(' | '))
  assert.ok(text.some((line) => line.includes(PLUMBER_WORLDS[6]!.name)))
  assert.equal(worldCompletion(6, run.progress).stagesDone, road.length)
  assert.ok(run.gears.has('6-4'))
  assert.equal(run.deaths, 0)
  walk(run, startId(7))
  run = reload(run)
  assert.ok(nodeReachable('7-1', run.progress))
  assert.ok(validPlumberCloudSave(readPlumberFile(run.save)))
  const result = {
    rows,
    seconds: rows.reduce((total, row) => total + row.seconds, 0),
    progress: run.progress,
    gears: [...run.gears],
    pearls: [...run.pearls],
    score: run.score,
    lives: run.lives,
    tokens: run.tokens,
    node: run.mapNodeId,
  }
  console.log('World 6 integrated normal road', JSON.stringify(result))
  return { fork, result }
}
const normal = normalAdventure()
const again = normalAdventure()
assert.deepEqual(again.result, normal.result, 'deterministic normal replay')
assert.ok(normal.fork)
let alt = resumeAdventure(normal.fork)
walk(alt, '6-b')
assert.equal(playCabin(alt, false), 'paid')
alt = reload(alt)
assert.equal(alt.prospector, 1)
const prize = [...alt.toolRoll]
assert.equal(playCabin(alt, false), 'quiet')
alt = reload(alt)
assert.deepEqual(alt.toolRoll, prize)
walk(alt, '6-1')
walk(alt, '6-2')
enter(alt)
driveGlowpipeSecret(alt)
assert.equal(alt.clearedExit, 'secret')
returnToMap(alt)
alt = reload(alt)
assert.ok(alt.secrets.has('6-2'))
assert.ok(!alt.done.has('6-2'))
assert.ok(!nodeReachable('6-h', alt.progress))
walk(alt, '6-c')
enter(alt)
driveRoseChapel(alt)
returnToMap(alt)
alt = reload(alt)
assert.ok(alt.roseRailsPowered)
walk(alt, '6-2')
play(alt, '6-2')
returnToMap(alt)
alt = reload(alt)
walk(alt, '6-h')
enter(alt)
driveHallSecret(alt)
assert.equal(alt.clearedExit, 'secret')
returnToMap(alt)
alt = reload(alt)
assert.ok(alt.secrets.has('6-h'))
assert.ok(!alt.done.has('6-h'))
walk(alt, 'sky-4')
alt = reload(alt)
walk(alt, '6-h')
play(alt, '6-h')
returnToMap(alt)
alt = reload(alt)
for (const node of road.slice(3)) {
  walk(alt, node)
  play(alt, node)
  returnToMap(alt)
  alt = reload(alt)
}
const completed = worldCompletion(6, alt.progress)
assert.equal(completed.stagesDone, completed.stages)
assert.equal(completed.secretsFound, completed.secrets)
assert.ok(alt.roseRailsPowered)
for (const path of worldMap(6).paths) {
  assert.ok(openPaths(alt.progress).includes(path))
  for (const [from, to] of [
    [path.from, path.to],
    [path.to, path.from],
  ] as const)
    if (from !== startId(7))
      assert.ok(
        directions.some(
          (dir) => stepFrom(from!, dir, alt.progress)?.to.id === to,
        ),
        `${from} -> ${to}`,
      )
}
for (const node of [...road.slice(0, -1)].reverse()) walk(alt, node)
walk(alt, '6-b')
assert.equal(playCabin(alt, true), 'paid')
alt = reload(alt)
assert.equal(alt.prospector, 8)
assert.equal(playCabin(alt, true), 'quiet')
alt = reload(alt)
walk(alt, '6-1')
for (const node of road.slice(1)) walk(alt, node)
walk(alt, startId(7))
alt = reload(alt)
assert.ok(alt.gears.has('6-4'))
assert.equal(alt.deaths, 0)
assert.ok(validPlumberCloudSave(readPlumberFile(alt.save)))
console.log(
  'World 6 integrated alternate road',
  JSON.stringify({
    completion: completed,
    secrets: [...alt.secrets],
    rewards: alt.toolRoll,
    stock: alt.prospector,
    node: alt.mapNodeId,
    deaths: alt.deaths,
  }),
)
