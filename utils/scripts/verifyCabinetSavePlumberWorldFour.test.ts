// Clockwork Fair: one saved adventure, real map input and earned exits.
// The initial fixture represents completed Worlds 1-3, not World 4 progress.
import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { CAMPAIGN, TILE } from '../arcade/games/savePlumberLevels'
import {
  nodeReachable,
  startId,
  stepFrom,
  worldCompletion,
  worldMap,
} from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import {
  breakMirrorCrack,
  driveBigTopRigging,
  driveCalliopeKeep,
  driveClocktop,
  driveCottongear,
  driveMirrorHall,
  driveParadeStreet,
  driveStrongmanAlley,
  swimCobaltChapel,
} from './savePlumberClockworkFairRoute'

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
const worldFour = ['4-1', '4-2', '4-3', '4-h', '4-f', '4-4', '4-castle']
const directions = ['up', 'down', 'left', 'right'] as const
const drivers: Record<string, (run: PlumberRun) => void> = {
  '4-1': driveParadeStreet,
  '4-2': driveStrongmanAlley,
  '4-3': driveCottongear,
  '4-h': driveMirrorHall,
  '4-f': driveCalliopeKeep,
  '4-4': driveBigTopRigging,
  '4-castle': driveClocktop,
}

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
const reload = (run: PlumberRun) =>
  resumeAdventure(JSON.parse(JSON.stringify(readPlumberFile(run.save))))

let run = resumeAdventure({
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: CAMPAIGN.findIndex((course) => course.code === '4-1'),
      node: startId(4),
      done: [...worldOne, ...worldTwo, ...worldThree],
      score: 15000,
      lives: 5,
      tokens: 0,
    },
    null,
    null,
  ],
})
const rows: { node: string; seconds: number; deaths: number }[] = []
let alternateSave: unknown
let interlude: Set<string> | undefined
let feats: string[] = []
const victoryText: string[] = []
assert.equal(run.mapNodeId, startId(4))
assert.equal(run.demo, false)
for (const [index, node] of worldFour.entries()) {
  assert.ok(!run.done.has(node), node + ': first visit')
  assert.ok(nodeReachable(node, run.progress))
  const next = worldFour[index + 1] ?? startId(5)
  assert.ok(!nodeReachable(next, run.progress), next + ': not unlocked early')
  if (node === '4-h') alternateSave = JSON.parse(JSON.stringify(run.save))
  walk(run, node)
  enter(run)
  const start = run.tick
  const deaths = run.deaths
  drivers[node]!(run)
  assert.equal(
    run.mode,
    'clear',
    node + ': earned clear at column ' + Math.round(run.hero.x / TILE),
  )
  assert.equal(run.clearedExit, 'normal', node + ': normal exit')
  rows.push({
    node,
    seconds: (run.tick - start) / 60,
    deaths: run.deaths - deaths,
  })
  assert.ok(run.lives > 0)
  const modes = returnToMap(run, node === '4-castle' ? victoryText : [])
  if (node === '4-castle') {
    interlude = modes
    feats = run.drainFeats()
  }
  assert.ok(run.done.has(node))
  assert.ok(nodeReachable(next, run.progress))
  assert.ok(!run.secrets.has('4-h'), 'normal road does not need the chapel')
  assert.ok(!run.done.has('4-c'), 'normal road does not require the chapel')
  assert.ok(!run.done.has('4-s'), 'normal road does not require the booth')
  const saved = readPlumberFile(run.save)
  assert.ok(saved.slots[saved.active]?.done?.includes(node))
  // Preserve the actual earned progress and inventory on reload.
  const reloaded = reload(run)
  assert.deepEqual(reloaded.progress, run.progress)
  assert.equal(reloaded.tokens, run.tokens)
  assert.equal(reloaded.power, run.power)
  assert.equal(reloaded.reserve, run.reserve)
  assert.deepEqual(reloaded.toolRoll, run.toolRoll)
  assert.equal(reloaded.deaths, run.deaths)
  assert.equal(reloaded.mapNodeId, node)
  run = reloaded
}
// The castle plays the World 4 clear interlude and earns its boss feat.
assert.ok(interlude?.has('victory'), 'the world-clear interlude plays')
assert.ok(victoryText.includes('WORLD 4 CLEAR!'), victoryText.join(' | '))
assert.ok(
  victoryText.some((line) => line.includes('Cloudrail Commons')),
  'the interlude points on to World 5',
)
assert.ok(feats.includes('halfway'), 'Halfway There is earned at the castle')
const fair = worldCompletion(4, run.progress)
assert.equal(fair.stagesDone, worldFour.length)
assert.equal(fair.stages, worldFour.length + 1, 'only the chapel remains')
assert.equal(fair.secretsFound, 0)
assert.ok(nodeReachable('4-s', run.progress), 'the Prize Booth stays open')
walk(run, startId(5))
assert.equal(run.mapNodeId, startId(5))
const final = resumeAdventure(JSON.parse(JSON.stringify(run.save)))
assert.equal(final.mapNodeId, startId(5))
assert.ok(nodeReachable('5-1', final.progress), 'World 5 opens on arrival')
for (const node of [...worldOne, ...worldTwo, ...worldThree, ...worldFour])
  assert.ok(final.done.has(node), node + ' survives the warp')
const deaths = rows.reduce((total, row) => total + row.deaths, 0)
assert.equal(deaths, 0, 'no deaths on the connected normal route')
console.log(
  'World 4 integrated saved-adventure replay',
  JSON.stringify({
    courses: rows,
    seconds: rows.reduce((total, row) => total + row.seconds, 0),
    deaths,
    warpedTo: final.mapNodeId,
    feats,
  }),
)

// Fork the genuinely earned Cottongear save at 4-h, take the cracked
// floor-mirror secret, clear the Cobalt Chapel and return. No teleport,
// injected clear, inventory edit or pre-unlocked branch.
assert.ok(alternateSave)
let alternate = resumeAdventure(alternateSave)
assert.equal(alternate.mapNodeId, '4-3')
walk(alternate, '4-h')
assert.ok(!nodeReachable('4-c', alternate.progress))
enter(alternate)
assert.equal(alternate.stage.code, '4-3')
const secretStart = alternate.tick
const secretDeaths = alternate.deaths
breakMirrorCrack(alternate)
assert.equal(alternate.clearedExit, 'secret')
assert.equal(alternate.deaths, secretDeaths)
const secretSeconds = (alternate.tick - secretStart) / 60
returnToMap(alternate)
assert.ok(alternate.secrets.has('4-h'))
assert.ok(!alternate.done.has('4-h'))
assert.ok(nodeReachable('4-c', alternate.progress))
assert.ok(!nodeReachable('4-f', alternate.progress))
assert.equal(worldCompletion(4, alternate.progress).secretsFound, 1)

alternate = reload(alternate)
walk(alternate, '4-c')
enter(alternate)
assert.equal(alternate.stage.code, '4-c')
const chapelStart = alternate.tick
const chapelDeaths = alternate.deaths
assert.equal(swimCobaltChapel(alternate), 4, 'all four basins in the oilskin')
assert.equal(modeOf(alternate), 'clear', 'swam the entire Cobalt Chapel')
assert.equal(alternate.deaths, chapelDeaths)
const chapelSeconds = (alternate.tick - chapelStart) / 60
returnToMap(alternate)
assert.ok(alternate.done.has('4-c'))
alternate = reload(alternate)
assert.equal(alternate.mapNodeId, '4-c')
assert.ok(alternate.done.has('4-c'))
assert.ok(alternate.secrets.has('4-h'))
walk(alternate, '4-h')
enter(alternate)
driveMirrorHall(alternate)
assert.equal(alternate.clearedExit, 'normal')
returnToMap(alternate)
assert.ok(alternate.done.has('4-h'))
assert.ok(nodeReachable('4-f', alternate.progress))
const returnedTo = alternate.mapNodeId
alternate = reload(alternate)
assert.ok(alternate.done.has('4-c'))
assert.ok(alternate.secrets.has('4-h'))
// The rest of the world from the same save: the chapel and the secret
// stay recorded, and the castle completes every World 4 stage and secret.
for (const node of ['4-f', '4-4', '4-castle']) {
  walk(alternate, node)
  enter(alternate)
  drivers[node]!(alternate)
  assert.equal(alternate.clearedExit, 'normal', node)
  returnToMap(alternate)
  alternate = reload(alternate)
}
assert.ok(alternate.done.has('4-c'))
assert.ok(alternate.secrets.has('4-h'))
const alternateFair = worldCompletion(4, alternate.progress)
assert.equal(alternateFair.secretsFound, alternateFair.secrets)
assert.equal(alternateFair.stagesDone, alternateFair.stages, 'World 4 complete')
// Every authored World 4 path, both ways, is one arrow press on the
// completed map (the booth branch, the chapel branch and the main road).
for (const path of worldMap(4).paths) {
  for (const [from, to] of [
    [path.from, path.to] as const,
    [path.to, path.from] as const,
  ]) {
    if (from === startId(5)) continue
    assert.ok(
      directions.some(
        (dir) => stepFrom(from, dir, alternate.progress)?.to.id === to,
      ),
      `one press walks ${from} -> ${to}`,
    )
  }
}
walk(alternate, startId(5))
console.log(
  'World 4 integrated alternate-route replay',
  JSON.stringify({
    mirrorSecretSeconds: secretSeconds,
    cobaltChapelSeconds: chapelSeconds,
    secrets: [...alternate.secrets],
    returnedTo,
    warpedTo: alternate.mapNodeId,
    stages: `${alternateFair.stagesDone}/${alternateFair.stages}`,
    deaths: alternate.deaths,
  }),
)
