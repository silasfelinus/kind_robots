// t-022: Worlds 2-4 as one campaign segment. One saved adventure starts at
// the World 2 start with World 1 cleared, walks the map with real presses,
// clears all 21 normal-road courses with the existing course drivers, and
// crosses each castle, world-clear interlude and warp into the World 5
// start. The serialized save file is reloaded after every course and at
// every world start, so each world plays on the save the last one earned.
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
import { PLUMBER_WORLDS } from '../arcade/games/savePlumberWorlds'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { NORMAL_ROAD, NORMAL_ROAD_DRIVERS } from './savePlumberCampaignRoutes'

const options = (resume: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})
const worldOne = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
const offRoad = ['2-s', '3-b', '3-c', '4-c', '4-s']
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
  assert.deepEqual([...next.pearls], [...run.pearls])
  assert.equal(next.deaths, run.deaths)
  assert.equal(next.mapNodeId, run.mapNodeId)
  assert.equal(
    readPlumberFile(next.save).slots[0]?.gurgle,
    file.slots[file.active]?.gurgle,
  )
  return next
}
/** What the save has collected so far, to check nothing is ever lost. */
const holdings = (run: PlumberRun) => {
  const file = readPlumberFile(run.save)
  return {
    done: [...run.done],
    gears: [...run.gears],
    pearls: [...run.pearls],
    albumDone: file.album.done,
    albumGears: file.album.gears,
    score: run.score,
  }
}
function assertKept(before: ReturnType<typeof holdings>, run: PlumberRun) {
  const after = holdings(run)
  for (const key of [
    'done',
    'gears',
    'pearls',
    'albumDone',
    'albumGears',
  ] as const)
    for (const item of before[key])
      assert.ok(after[key].includes(item), `${key} keeps ${item}`)
  assert.ok(after.score >= before.score, 'score never falls')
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
assert.equal(run.autopilot, false)
assert.equal(run.demo, false)
type Row = { node: string; seconds: number; deaths: number }
const worlds: {
  world: number
  courses: Row[]
  seconds: number
  deaths: number
  gears: string
}[] = []
// The cabinet records each achievement once; a reloaded run re-queues them.
const feats = new Set<string>()
const startDeaths = run.deaths
for (const world of [2, 3, 4] as const) {
  const road = NORMAL_ROAD[world]
  assert.equal(run.mapNodeId, startId(world), `World ${world} begins at start`)
  assert.equal(worldCompletion(world, run.progress).stagesDone, 0)
  const rows: Row[] = []
  let victoryText: string[] = []
  let interlude = new Set<string>()
  for (const [index, node] of road.entries()) {
    assert.ok(!run.done.has(node), node + ': first visit')
    assert.ok(nodeReachable(node, run.progress), node + ': reachable')
    const next = road[index + 1] ?? startId(world + 1)
    assert.ok(!nodeReachable(next, run.progress), next + ': not unlocked early')
    const before = holdings(run)
    walk(run, node)
    press(run, 'a')
    press(run, 'a')
    assert.equal(modeOf(run), 'play')
    assert.equal(run.autopilot, false)
    const start = run.tick
    const deaths = run.deaths
    NORMAL_ROAD_DRIVERS[node]!(run)
    assert.equal(
      run.mode,
      'clear',
      node + ': earned clear at column ' + Math.round(run.hero.x / TILE),
    )
    assert.equal(run.clearedExit, 'normal', node + ': normal exit')
    // The Calliope's organ drops its boss once beaten (its driver counts the
    // three returned volleys); every other fortress and castle boss stays.
    if (node.endsWith('-f') || node.endsWith('-castle'))
      assert.ok((run.boss?.hp ?? 0) === 0, node + ': boss beaten')
    rows.push({
      node,
      seconds: (run.tick - start) / 60,
      deaths: run.deaths - deaths,
    })
    assert.ok(run.lives > 0)
    const modes = new Set<string>()
    const shown: string[] = []
    for (let i = 0; i < 3000 && modeOf(run) !== 'map'; i++) {
      run.update(emptyInput())
      modes.add(run.mode)
      if (modeOf(run) === 'victory' && !shown.length)
        shown.push(...lettering(run))
    }
    assert.equal(modeOf(run), 'map')
    settle(run)
    for (const feat of run.drainFeats()) feats.add(feat)
    if (node.endsWith('-castle')) {
      interlude = modes
      victoryText = shown
    } else assert.ok(!modes.has('victory'), node + ': no world-clear scene')
    assert.ok(run.done.has(node))
    assert.ok(nodeReachable(next, run.progress), next + ': unlocked')
    assert.equal(run.secrets.size, 0, 'the normal road takes no secret exit')
    for (const side of offRoad)
      assert.ok(!run.done.has(side), `the normal road does not need ${side}`)
    assertKept(before, run)
    const saved = readPlumberFile(run.save)
    assert.ok(saved.slots[saved.active]?.done?.includes(node))
    run = reload(run)
    assert.equal(run.mapNodeId, node)
  }
  // The castle plays this world's clear interlude, pointing on to the next.
  assert.ok(interlude.has('victory'), `World ${world} clear interlude plays`)
  assert.ok(
    victoryText.includes(`WORLD ${world} CLEAR!`),
    victoryText.join(' | '),
  )
  const nextWorld = PLUMBER_WORLDS[world]!
  assert.ok(
    victoryText.some((line) => line.includes(nextWorld.name)),
    `the World ${world} interlude points on to ${nextWorld.name}`,
  )
  const completion = worldCompletion(world, run.progress)
  assert.equal(completion.stagesDone, road.length)
  assert.equal(completion.secretsFound, 0)
  const hud = lettering(run).join(' | ')
  assert.ok(
    hud.includes(`STAGES ${completion.stagesDone}/${completion.stages}`),
    hud,
  )
  // Warp: one press from the castle to the next world's start, then reload.
  const before = holdings(run)
  walk(run, startId(world + 1))
  run = reload(run)
  assert.equal(run.mapNodeId, startId(world + 1))
  assertKept(before, run)
  assert.ok(
    nodeReachable(
      NORMAL_ROAD[(world + 1) as 3 | 4]?.[0] ?? '5-1',
      run.progress,
    ),
    `World ${world + 1} opens on arrival`,
  )
  for (let earlier = 2; earlier <= world; earlier++)
    assert.equal(
      worldCompletion(earlier, run.progress).stagesDone,
      NORMAL_ROAD[earlier as 2 | 3 | 4].length,
      `World ${earlier} stays complete after the warp into World ${world + 1}`,
    )
  worlds.push({
    world,
    courses: rows,
    seconds: rows.reduce((total, row) => total + row.seconds, 0),
    deaths: rows.reduce((total, row) => total + row.deaths, 0),
    gears: `${completion.gearsFound}/${completion.gears}`,
  })
}
assert.equal(run.mapNodeId, startId(5))
for (const node of [
  worldOne,
  ...[2, 3, 4].map((w) => NORMAL_ROAD[w as 2 | 3 | 4]),
].flat())
  assert.ok(run.done.has(node), node + ' survives the segment')
assert.ok(feats.has('halfway'), 'Halfway There is earned at 4-castle')
const deaths = run.deaths - startDeaths
assert.equal(
  deaths,
  worlds.reduce((total, world) => total + world.deaths, 0),
)
assert.equal(deaths, 0, 'no deaths on the connected three-world road')
console.log(
  'Worlds 2-4 connected campaign segment',
  JSON.stringify({
    worlds: worlds.map(({ world, seconds, deaths, gears }) => ({
      world,
      seconds,
      deaths,
      gears,
    })),
    courses: worlds.flatMap((world) => world.courses),
    seconds: worlds.reduce((total, world) => total + world.seconds, 0),
    deaths,
    feats: [...feats],
    score: run.score,
    lives: run.lives,
    tokens: run.tokens,
    power: run.power,
    warpedTo: run.mapNodeId,
  }),
)
