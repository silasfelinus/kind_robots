// Scratch only (not committed): World 7 connected saved-adventure acceptance,
// modelled on the World 6 acceptance (KR #7444, deleted in #7616).
import assert from 'node:assert/strict'
import { PlumberRun } from '../../arcade/games/savePlumberPreview'
import { CAMPAIGN, TILE } from '../../arcade/games/savePlumberLevels'
import {
  nodeReachable,
  openPaths,
  startId,
  stepFrom,
  worldCompletion,
  worldMap,
} from '../../arcade/games/savePlumberOverworld'
import {
  readPlumberFile,
  validPlumberCloudSave,
} from '../../arcade/games/savePlumberSave'
import { PLUMBER_WORLDS } from '../../arcade/games/savePlumberWorlds'
import { emptyInput, type ArcadeButton } from '../../arcade/types'
import {
  driveBazaar,
  driveBazaarRefusal,
  driveClockSpire,
  driveLaundry,
  drivePagoda,
  drivePilot,
  driveTeahouse,
} from './w7Drivers'
const NORMAL_ROAD: Record<2 | 3 | 4 | 5, readonly string[]> = {
  2: ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle'],
  3: ['3-1', '3-2', '3-h', '3-3', '3-f', '3-4', '3-castle'],
  4: ['4-1', '4-2', '4-3', '4-h', '4-f', '4-4', '4-castle'],
  5: ['5-1', '5-2', '5-h', '5-3', '5-f', '5-4', '5-castle'],
}

const options = (resume: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})
const earlier = [1, 2, 3, 4, 5, 6].flatMap((world) =>
  world === 1
    ? ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
    : world === 6
      ? ['6-1', '6-2', '6-h', '6-3', '6-f', '6-4', '6-castle']
      : [...NORMAL_ROAD[world as 2 | 3 | 4 | 5]],
)
const road = ['7-1', '7-2', '7-3', '7-h', '7-f', '7-4', '7-castle']
const directions = ['up', 'down', 'left', 'right'] as const
const modeOf = (run: PlumberRun): string => run.mode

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
const enter = (run: PlumberRun) => {
  press(run, 'a')
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    press(run, 'a')
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++)
      run.update(emptyInput())
  }
  assert.equal(modeOf(run), 'play')
  assert.equal(run.autopilot, false)
}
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
  assert.deepEqual([...next.secrets], [...run.secrets])
  assert.equal(next.deaths, run.deaths)
  assert.equal(next.mapNodeId, run.mapNodeId)
  return next
}
function play(run: PlumberRun, node: string) {
  enter(run)
  assert.equal(
    run.stage.code,
    ({ '7-castle': '7-4', '7-4': '7-laundry' } as Record<string, string>)[
      node
    ] ?? node,
  )
  const start = run.tick
  const deaths = run.deaths
  if (node === '7-h') driveTeahouse(run)
  else if (node === '7-f') drivePagoda(run)
  else if (node === '7-4') driveLaundry(run)
  else if (node === '7-castle') driveClockSpire(run)
  else if (node === '7-3') driveBazaar(run)
  else drivePilot(run)
  assert.equal(
    run.mode,
    'clear',
    node + ': earned clear at column ' + Math.round(run.hero.x / TILE),
  )
  assert.equal(run.clearedExit, 'normal', node + ': normal exit')
  return {
    node,
    seconds: +((run.tick - start) / 60).toFixed(2),
    deaths: run.deaths - deaths,
  }
}
const shopText = (run: PlumberRun) => lettering(run).join(' | ')
function stall(run: PlumberRun, host: boolean) {
  press(run, 'a')
  assert.equal(modeOf(run), 'shop')
  assert.equal(run.lanternStall, true)
  assert.equal(run.stallHost, host)
  const text = shopText(run)
  assert.ok(text.includes('LANTERN STALL'), text)
  assert.ok(
    text.includes(host ? 'The Umbrella Dragon' : 'Lantern Keeper'),
    text,
  )
  assert.equal(text.includes('DRAGON:'), host, text)
  return text
}

const initial = {
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: CAMPAIGN.findIndex((course) => course.code === '7-1'),
      node: startId(7),
      done: earlier,
      score: 21000,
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
  assert.equal(worldCompletion(7, run.progress).stagesDone, 0)
  for (const [index, node] of road.entries()) {
    const next = road[index + 1] ?? startId(8)
    assert.ok(nodeReachable(node!, run.progress), node + ' reachable')
    assert.ok(!nodeReachable(next, run.progress), next + ' waits for clear')
    walk(run, node!)
    rows.push(play(run, node!))
    const modes = returnToMap(run, node === '7-castle' ? text : [])
    assert.equal(modes.has('victory'), node === '7-castle')
    assert.ok(run.done.has(node!))
    assert.ok(!run.secrets.has('7-3'))
    assert.ok(nodeReachable(next, run.progress), next + ' opens')
    run = reload(run)
    if (node === '7-2') fork = snapshot(run)
  }
  assert.ok(text.includes('WORLD 7 CLEAR!'), text.join(' | '))
  assert.ok(text.some((line) => line.includes(PLUMBER_WORLDS[7]!.name)))
  const completion = worldCompletion(7, run.progress)
  assert.equal(completion.stagesDone, completion.stages)
  assert.equal(run.deaths, 0)
  walk(run, startId(8))
  run = reload(run)
  assert.ok(nodeReachable('8-1', run.progress), '8-1 open on World 8')
  assert.ok(validPlumberCloudSave(readPlumberFile(run.save)))
  const result = {
    rows,
    seconds: +rows.reduce((total, row) => total + row.seconds, 0).toFixed(2),
    completion,
    gears: [...run.gears].filter((g) => g.startsWith('7-')),
    pearls: [...run.pearls].filter((g) => g.startsWith('7-')),
    score: run.score,
    lives: run.lives,
    tokens: run.tokens,
    deaths: run.deaths,
    node: run.mapNodeId,
    victory: text.filter((line) => /WORLD|CLEAR|Night|Market/i.test(line)),
  }
  console.log('World 7 integrated normal road', JSON.stringify(result))
  return { fork, result, end: snapshot(run) }
}

const normal = normalAdventure()
const again = normalAdventure()
assert.deepEqual(again.result, normal.result, 'deterministic normal replay')

// Alternate road from the 7-2 save: Lantern Stall before the castle, the
// Bazaar refusal secret exit, then the normal road to the castle.
let alt = resumeAdventure(normal.fork)
assert.ok(alt.tokens > 0, 'tokens earned on the road')
walk(alt, '7-s')
const before = stall(alt, false)
const tokens = alt.tokens
press(alt, 'down')
press(alt, 'a')
assert.equal(alt.tokens, tokens - 20, 'paid tokens for the Sailwing vial')
assert.deepEqual(alt.toolRoll.at(-1), 'sailwing')
press(alt, 'up')
const rollBefore = [...alt.toolRoll]
press(alt, 'x')
assert.equal(alt.tokens, tokens - 20, 'barter costs no tokens')
assert.equal(
  alt.toolRoll[0],
  rollBefore[0] === 'bellows' ? rollBefore[0] : 'bellows',
)
assert.equal(alt.toolRoll.length, rollBefore.length)
const bartered = [...alt.toolRoll]
press(alt, 'b')
assert.equal(modeOf(alt), 'map')
assert.ok(!alt.done.has('7-s'))
alt = reload(alt)
assert.deepEqual(alt.toolRoll, bartered, 'stall trades persist across reload')
walk(alt, '7-2')
walk(alt, '7-3')
enter(alt)
driveBazaarRefusal(alt)
returnToMap(alt)
alt = reload(alt)
assert.ok(alt.secrets.has('7-3'), 'Bazaar secret exit recorded')
assert.ok(
  !alt.done.has('7-3'),
  'secret exit does not count as the normal clear',
)
assert.ok(
  openPaths(alt.progress).some((p) => p.from === '7-3' && p.to === 'sky-5'),
  'refusal opens the warp up toward sky-5',
)
assert.ok(!nodeReachable('7-h', alt.progress), 'normal road still waits')
play(alt, '7-3')
returnToMap(alt)
alt = reload(alt)
console.log(
  'after 7-3 normal',
  alt.mapNodeId,
  alt.done.has('7-3'),
  [...alt.secrets],
  openPaths(alt.progress)
    .filter((p) => p.from === '7-3' || p.to === '7-3')
    .map((p) => p.from + '>' + p.to),
  directions.map(
    (d) => d + ':' + stepFrom(alt.mapNodeId, d, alt.progress)?.to.id,
  ),
)
for (const node of road.slice(3)) {
  walk(alt, node)
  play(alt, node)
  returnToMap(alt)
  alt = reload(alt)
}
const completed = worldCompletion(7, alt.progress)
assert.equal(completed.stagesDone, completed.stages)
assert.equal(completed.secretsFound, completed.secrets)
for (const path of worldMap(7).paths) {
  assert.ok(openPaths(alt.progress).includes(path), `${path.from}->${path.to}`)
  for (const [from, to] of [
    [path.from, path.to],
    [path.to, path.from],
  ] as const)
    if (from !== startId(8) && from !== 'sky-5' && to !== 'sky-5')
      assert.ok(
        directions.some(
          (dir) => stepFrom(from!, dir, alt.progress)?.to.id === to,
        ),
        `${from} -> ${to}`,
      )
}
// After the castle: walk back to the Lantern Stall, where the repaired
// Umbrella Dragon keeps shop, then walk the whole road out to World 8.
for (const node of ['7-4', '7-f', '7-h', '7-3', '7-2']) walk(alt, node)
walk(alt, '7-s')
const after = stall(alt, true)
press(alt, 'b')
alt = reload(alt)
walk(alt, '7-2')
for (const node of road.slice(2)) walk(alt, node)
walk(alt, startId(8))
alt = reload(alt)
assert.equal(alt.deaths, 0)
assert.ok(validPlumberCloudSave(readPlumberFile(alt.save)))
console.log(
  'World 7 integrated alternate road',
  JSON.stringify({
    completion: completed,
    secrets: [...alt.secrets].filter((s) => s.startsWith('7-')),
    gears: [...alt.gears].filter((g) => g.startsWith('7-')),
    pearls: [...alt.pearls].filter((g) => g.startsWith('7-')),
    toolRoll: alt.toolRoll,
    node: alt.mapNodeId,
    deaths: alt.deaths,
    stallBefore: before.split(' | ').slice(0, 4),
    stallAfter: after
      .split(' | ')
      .filter((l) => /DRAGON|Umbrella|STALL/.test(l)),
  }),
)
