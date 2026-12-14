// Cloudrail Commons (conductor save-the-plumber t-064): one saved adventure,
// real map input and earned exits. The initial fixture represents completed
// Worlds 1-4, not World 5 progress. The normal road plays all seven courses
// with the shared campaign drivers and reloads the serialized save after
// each one; the alternate route forks the earned save at 5-2, takes the
// updraft secret to the sky-3 Bypass Valve, comes back for the normal exit,
// visits the Kitemaker's Loft, and completes every stage and secret.
import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { CAMPAIGN, TILE } from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeReachable,
  openPaths,
  startId,
  stepFrom,
  warpHeading,
  worldCompletion,
  worldMap,
} from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { PLUMBER_WORLDS } from '../arcade/games/savePlumberWorlds'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { NORMAL_ROAD, NORMAL_ROAD_DRIVERS } from './savePlumberCampaignRoutes'
import { driveWindmillSecret } from './savePlumberWindmillRoute'
import { flyKiteRound } from './savePlumberKitemakerRoute'

const options = (resume: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})
const earlier = [1, 2, 3, 4].flatMap((world) =>
  world === 1
    ? ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
    : [...NORMAL_ROAD[world as 2 | 3 | 4]],
)
const road = NORMAL_ROAD[5]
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
  assert.equal(next.kitemaker, run.kitemaker)
  assert.equal(next.mapNodeId, run.mapNodeId)
  return next
}
/** Play the course she stands on with its campaign driver, to its clear. */
function play(run: PlumberRun, node: string) {
  enter(run)
  const start = run.tick
  const deaths = run.deaths
  NORMAL_ROAD_DRIVERS[node]!(run)
  assert.equal(
    run.mode,
    'clear',
    node + ': earned clear at column ' + Math.round(run.hero.x / TILE),
  )
  assert.equal(run.clearedExit, 'normal', node + ': normal exit')
  return { node, seconds: (run.tick - start) / 60, deaths: run.deaths - deaths }
}

let run = resumeAdventure({
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: CAMPAIGN.findIndex((course) => course.code === '5-1'),
      node: startId(5),
      done: earlier,
      score: 18000,
      lives: 5,
      tokens: 0,
    },
    null,
    null,
  ],
})
const rows: { node: string; seconds: number; deaths: number }[] = []
const startDeaths = run.deaths
let alternateSave: unknown
let interlude: Set<string> | undefined
const feats = new Set<string>()
const victoryText: string[] = []
assert.equal(run.mapNodeId, startId(5))
assert.equal(run.demo, false)
assert.equal(worldCompletion(5, run.progress).stagesDone, 0)
for (const [index, node] of road.entries()) {
  assert.ok(!run.done.has(node), node + ': first visit')
  assert.ok(nodeReachable(node, run.progress), node + ': reachable')
  const next = road[index + 1] ?? startId(6)
  assert.ok(!nodeReachable(next, run.progress), next + ': not unlocked early')
  if (node === '5-2') alternateSave = JSON.parse(JSON.stringify(run.save))
  walk(run, node)
  rows.push(play(run, node))
  assert.ok(run.lives > 0)
  const modes = returnToMap(run, node === '5-castle' ? victoryText : [])
  for (const feat of run.drainFeats()) feats.add(feat)
  if (node === '5-castle') interlude = modes
  else assert.ok(!modes.has('victory'), node + ': no world-clear scene')
  assert.ok(run.done.has(node))
  assert.ok(nodeReachable(next, run.progress), next + ': unlocked')
  assert.ok(!run.secrets.has('5-2'), 'the normal road takes no secret exit')
  assert.ok(!run.done.has('5-b'), 'the normal road does not need the loft')
  if (node === '5-2') {
    // Windmill Platform hands out the Bellows Glider; it stays hers.
    assert.equal(run.power, 'bellows', 'she leaves 5-2 with the glider')
    assert.ok(nodeReachable('5-b', run.progress), "the Kitemaker's Loft opens")
  }
  const saved = readPlumberFile(run.save)
  assert.ok(saved.slots[saved.active]?.done?.includes(node))
  run = reload(run)
  assert.equal(run.mapNodeId, node)
  if (node === '5-2') assert.equal(run.power, 'bellows', 'glider reloads')
}
// The castle plays the World 5 clear interlude, pointing on to World 6.
assert.ok(interlude?.has('victory'), 'the world-clear interlude plays')
assert.ok(victoryText.includes('WORLD 5 CLEAR!'), victoryText.join(' | '))
const nextWorld = PLUMBER_WORLDS[5]!
assert.ok(
  victoryText.some((line) => line.includes(nextWorld.name)),
  `the interlude points on to ${nextWorld.name}`,
)
const commons = worldCompletion(5, run.progress)
assert.equal(commons.stagesDone, road.length)
assert.equal(commons.stages, road.length, 'the loft is a bonus, not a stage')
assert.equal(commons.secrets, 1, 'the sky-3 Bypass Valve')
assert.equal(commons.secretsFound, 0)
const hud = lettering(run).join(' | ')
assert.ok(hud.includes(`STAGES ${commons.stagesDone}/${commons.stages}`), hud)
assert.ok(nodeReachable('5-b', run.progress), 'the loft stays open')
// Warp: one press from the castle to the World 6 start, then reload.
const castleCleared = run.mapNodeId
walk(run, startId(6))
run = reload(run)
assert.equal(run.mapNodeId, startId(6))
assert.ok(nodeReachable('6-1', run.progress), 'World 6 opens on arrival')
for (const node of [...earlier, ...road])
  assert.ok(run.done.has(node), node + ' survives the warp')
for (let world = 1; world <= 5; world++)
  assert.equal(
    worldCompletion(world, run.progress).stagesDone,
    world === 5
      ? road.length
      : worldCompletion(world, { done: earlier }).stagesDone,
    `World ${world} stays complete after the warp`,
  )
const deaths = run.deaths - startDeaths
assert.equal(
  deaths,
  rows.reduce((total, row) => total + row.deaths, 0),
)
assert.equal(deaths, 0, 'no deaths on the connected normal route')
console.log(
  'World 5 integrated saved-adventure replay',
  JSON.stringify({
    courses: rows,
    seconds: rows.reduce((total, row) => total + row.seconds, 0),
    deaths,
    from: castleCleared,
    warpedTo: run.mapNodeId,
    gears: `${commons.gearsFound}/${commons.gears}`,
    feats: [...feats],
    score: run.score,
    lives: run.lives,
    tokens: run.tokens,
  }),
)

// Fork the genuinely earned Ropeway save at 5-2 and take the updraft secret
// to the sky-3 Bypass Valve. No teleport, injected clear, inventory edit or
// pre-unlocked branch.
assert.ok(alternateSave)
let alternate = resumeAdventure(alternateSave)
assert.equal(alternate.mapNodeId, '5-1')
walk(alternate, '5-2')
assert.ok(!nodeReachable('sky-3', alternate.progress))
enter(alternate)
assert.equal(alternate.stage.code, '5-windmill')
const secretStart = alternate.tick
const secretDeaths = alternate.deaths
driveWindmillSecret(alternate)
assert.equal(alternate.clearedExit, 'secret')
assert.equal(alternate.deaths, secretDeaths)
const secretSeconds = (alternate.tick - secretStart) / 60
returnToMap(alternate)
assert.ok(alternate.secrets.has('5-2'))
assert.ok(!alternate.done.has('5-2'))
assert.ok(!nodeReachable('5-h', alternate.progress), 'the road waits')
assert.ok(!nodeReachable('5-b', alternate.progress), 'the loft waits too')
assert.equal(worldCompletion(5, alternate.progress).secretsFound, 1)
// The map link: the warp path up into the Upstream Sky is open, one press.
const skyPath = openPaths(alternate.progress).find(
  (path) => path.from === '5-2' && path.to === 'sky-3',
)
assert.ok(skyPath, 'the sky-3 warp path is open')
assert.equal(warpHeading(skyPath, '5-2'), 'up')
assert.equal(stepFrom('5-2', 'up', alternate.progress)?.to.id, 'sky-3')
assert.equal(mapNode('sky-3')?.name, 'Cloudwell')
walk(alternate, 'sky-3')
alternate = reload(alternate)
assert.equal(alternate.mapNodeId, 'sky-3')
walk(alternate, '5-2')
alternate = reload(alternate)
assert.ok(alternate.secrets.has('5-2'))

// Back to Windmill Platform for its normal exit; the secret stays recorded,
// the glider comes home with her, and the Kitemaker's Loft opens.
enter(alternate)
NORMAL_ROAD_DRIVERS['5-2']!(alternate)
assert.equal(alternate.clearedExit, 'normal')
returnToMap(alternate)
alternate = reload(alternate)
assert.ok(alternate.done.has('5-2') && alternate.secrets.has('5-2'))
assert.equal(alternate.power, 'bellows', 'the glider survives the reload')
walk(alternate, '5-b')
enter(alternate)
assert.ok(alternate.kiteRun)
const loft = flyKiteRound(alternate)
assert.equal(alternate.kiteOutcome?.result, 'paid')
returnToMap(alternate)
assert.ok(!alternate.done.has('5-b'), 'the loft is never a clear')
alternate = reload(alternate)
assert.equal(alternate.kitemaker, 2)
const loftPrize = [...alternate.toolRoll]
walk(alternate, '5-2')
// The rest of the world from the same save.
const alternateRows: { node: string; seconds: number; deaths: number }[] = []
for (const node of road.slice(2)) {
  walk(alternate, node)
  alternateRows.push(play(alternate, node))
  returnToMap(alternate)
  alternate = reload(alternate)
}
assert.ok(alternate.secrets.has('5-2'))
assert.deepEqual(alternate.toolRoll, loftPrize, 'the loft prize is kept')
const alternateCommons = worldCompletion(5, alternate.progress)
assert.equal(alternateCommons.secretsFound, alternateCommons.secrets)
assert.equal(
  alternateCommons.stagesDone,
  alternateCommons.stages,
  'World 5 complete',
)
// Every authored World 5 path, both ways, is one arrow press on the
// completed map (the loft branch, the sky-3 warp and the main road).
for (const path of worldMap(5).paths) {
  for (const [from, to] of [
    [path.from, path.to] as const,
    [path.to, path.from] as const,
  ]) {
    if (from === startId(6) || from === 'sky-3') continue
    assert.ok(
      directions.some(
        (dir) => stepFrom(from, dir, alternate.progress)?.to.id === to,
      ),
      `one press walks ${from} -> ${to}`,
    )
  }
}
// After the castle, the repaired Admiral Gust keeps the loft; the stock
// was spent at 5-2 and refilled by five more clears, so it pays once more.
walk(alternate, '5-4')
walk(alternate, '5-f')
walk(alternate, '5-3')
walk(alternate, '5-h')
walk(alternate, '5-2')
walk(alternate, '5-b')
enter(alternate)
assert.ok(alternate.kiteHost)
assert.ok(alternate.kiteHostLine.length > 0)
assert.ok(lettering(alternate).includes('ADMIRAL'))
flyKiteRound(alternate)
assert.equal(alternate.kiteOutcome?.result, 'paid')
returnToMap(alternate)
alternate = reload(alternate)
assert.equal(alternate.kitemaker, 7)
const hostedPrize = [...alternate.toolRoll]
enter(alternate)
flyKiteRound(alternate)
assert.equal(alternate.kiteOutcome?.result, 'quiet', 'no second payout')
returnToMap(alternate)
alternate = reload(alternate)
assert.deepEqual(alternate.toolRoll, hostedPrize, 'no duplicate on reload')
walk(alternate, '5-2')
for (const node of road.slice(2)) walk(alternate, node)
walk(alternate, startId(6))
console.log(
  'World 5 integrated alternate-route replay',
  JSON.stringify({
    windmillSecretSeconds: secretSeconds,
    loftRoundSeconds: loft.frames / 60,
    loftPrize,
    courses: alternateRows,
    secrets: [...alternate.secrets],
    stages: `${alternateCommons.stagesDone}/${alternateCommons.stages}`,
    warpedTo: alternate.mapNodeId,
    deaths: alternate.deaths,
  }),
)
