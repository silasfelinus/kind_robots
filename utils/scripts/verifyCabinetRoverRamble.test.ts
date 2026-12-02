// Rover Ramble depth pass, slice 1 (conductor kr-arcade/t-098, depth-pass CABINETS.md section 15):
// the course engine and Moon 1. The A-to-Z course is authored data that always lays out whole, a
// moon's outpost prints a time report with stamps, and clearing Z ends the run. Each new threat is
// pinned on a staged track: landmines, tanks and their shells, bomber and zig saucers, moon
// creepers, dust devils, pursuers from behind, ramps with the big-air bonus, and the boulder
// stomp. A pilot probe shows that attract runs are deterministic, score nothing and still end.
//
//   npx tsx utils/scripts/verifyCabinetRoverRamble.test.ts
import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import roverRamble from '../arcade/games/roverRamble'
import {
  COURSE,
  COURSE_LENGTH,
  LEAD_IN,
  LEAD_OUT,
  MOONS,
  OUTPOSTS,
  RAMP_GAP_W,
  RAMP_W,
  SECTION_COUNT,
  checkpointReport,
  championshipSection,
  courseProblems,
  isOutpost,
  layoutSection,
  moonRange,
  moonPar,
  routePar,
  parseBeats,
  sectionStart,
} from '../arcade/roverRamble/course'
import {
  podPosition,
  readRallySave,
  recordTrail,
  resetTrail,
  type Pod,
  type RallySave,
} from '../arcade/roverRamble/train'
import {
  guardianForSection,
  hitGuardian,
  newGuardian,
  terrainFor,
  thermalPhase,
  throttleGrip,
  type Guardian,
} from '../arcade/roverRamble/terrain'
import { emptyInput } from '../arcade/types'
import type { InputFrame } from '../arcade/types'

type Ob = {
  kind: string
  x: number
  w: number
  hp: number
  passed: boolean
  gone: boolean
  t: number
  dir: number
}
type Inner = {
  score: number
  level: number
  lives: number
  over: boolean
  wx: number
  speed: number
  alt: number
  vy: number
  crash: number
  roverX: number
  camera: number
  sectionStart: number
  sectionLen: number
  sectionTicks: number
  moonTicks: number
  moonCrashes: number
  obstacles: Ob[]
  cues: { kind: string; x: number; done: boolean }[]
  sprites: {
    kind: string
    x: number
    y: number
    baseY: number
    vx: number
    phase: number
    targetWx: number
    dropped: boolean
  }[]
  pebbles: { x: number; y: number; vx: number }[]
  shells: { x: number }[]
  bombs: { wx: number; y: number }[]
  pursuers: { x: number; passed: boolean; gone: boolean }[]
  fwd: { x: number; y: number; ox: number; dir?: -1 | 1 } | null
  ups: { x: number; y: number; ox?: number }[]
  airBonus: boolean
  report: { data: { moon: number; bonus: number } } | null
  won: boolean
  banner: { text: string } | null
  pods: Pod[]
  goodwill: number
  crateX: number | null
  garage: boolean
  garageChoice: number
  route?: 'ridge' | 'canyon'
  gems: Set<number>
  gemX: number | null
  gemAlt: number
  save: RallySave | null | undefined
  airSpring: boolean
  tyres: boolean
  guardian: Guardian | null
  guardianCleared: boolean
  scoreBoard: string | null
  runMode: 'rally' | 'championship' | 'time' | 'endless'
  moonPicker: number | null
  endlessLap: number
  splitTicks: number
  trueEnding: boolean
  checkpoint(): void
  setPlayers(count: number): void
  damageGuardian(): void
  update(input: InputFrame, players?: InputFrame[]): void
  startSection(section: number, rewind?: boolean): void
}

function make(seed = 7, demo = false): Inner {
  return roverRamble.create({
    rng: mulberry32(seed),
    sound: { play: () => {} },
    demo,
    hiScore: 0,
  }) as unknown as Inner
}

const idle = () => emptyInput()
function press(
  ...buttons: ('up' | 'down' | 'a' | 'b' | 'left' | 'right')[]
): InputFrame {
  const f = emptyInput()
  for (const b of buttons) {
    f.held[b] = true
    f.pressed[b] = true
  }
  return f
}
const ob = (kind: string, x: number, w = 0): Ob => ({
  kind,
  x,
  w,
  hp: kind === 'big' || kind === 'tank' ? 2 : 1,
  passed: false,
  gone: false,
  t: kind === 'tank' ? 90 : 0,
  dir: 0,
})

/** A clean section A track: nothing on it, nothing scripted. */
function bare(seed = 7): Inner {
  const g = make(seed)
  g.obstacles = []
  g.cues = []
  g.banner = null
  return g
}
function run(g: Inner, ticks: number, input: () => InputFrame = idle) {
  for (let i = 0; i < ticks && !g.over; i++) g.update(input())
}

// --- the course is data, and it is sound ------------------------------------------------------

assert.deepEqual(courseProblems(), [], 'every section is sound')
assert.equal(SECTION_COUNT, 26)
assert.equal(COURSE.map((s) => s.letter).join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')
assert.deepEqual(
  OUTPOSTS,
  [4, 9, 14, 19, 25],
  'the outposts are E, J, O, T and Z',
)
assert.deepEqual(OUTPOSTS.map((i) => COURSE[i]!.letter).join(''), 'EJOTZ')
assert.deepEqual(moonRange(0), [0, 4])
assert.deepEqual(moonRange(4), [20, 25])
assert.equal(MOONS.length, 5)
assert.ok(isOutpost(9) && !isOutpost(8))
for (const s of COURSE)
  assert.equal(OUTPOSTS[s.moon]! >= COURSE.indexOf(s), true)
assert.ok(new Set(COURSE.map((s) => s.len)).size > 12, 'section lengths vary')
assert.equal(sectionStart(0), 0)
assert.equal(sectionStart(26), COURSE_LENGTH)
assert.equal(sectionStart(3), COURSE[0]!.len + COURSE[1]!.len + COURSE[2]!.len)
assert.throws(() => parseBeats('c r ?'), /unknown beat token/)

const kinds = new Set(COURSE.flatMap((s) => s.beats))
for (const k of [
  'crater',
  'twin',
  'rock',
  'big',
  'roller',
  'mine',
  'tank',
  'ramp',
  'creeper',
  'devil',
  'sprites',
  'zig',
  'bomber',
  'pursuer',
])
  assert.ok(kinds.has(k as never), `the course uses ${k}`)
const moon1 = new Set(COURSE.slice(0, 5).flatMap((s) => s.beats))
for (const k of ['mine', 'tank', 'bomber', 'devil', 'pursuer', 'ramp'])
  assert.ok(moon1.has(k as never), `Moon 1 introduces ${k}`)

// Every layout fits its section whatever the dice say, and craters keep their width range.
for (let seed = 1; seed <= 30; seed++) {
  COURSE.forEach((def, i) => {
    const start = sectionStart(i)
    const { places, cues } = layoutSection(def, start, mulberry32(seed))
    const solids = def.beats.filter(
      (b) => !['sprites', 'zig', 'bomber', 'pursuer', 'rest'].includes(b),
    )
    assert.ok(places.length >= solids.length, `${def.letter} places every beat`)
    assert.equal(
      cues.length,
      def.beats.filter((b) =>
        ['sprites', 'zig', 'bomber', 'pursuer'].includes(b),
      ).length,
    )
    for (const p of places) {
      assert.ok(
        p.x >= start + LEAD_IN - 1,
        `${def.letter} starts after the lead-in`,
      )
      assert.ok(
        p.x + p.w <= start + def.len - LEAD_OUT + 20,
        `${def.letter} seed ${seed}: ${p.kind} at ${p.x} runs past the end`,
      )
      if (p.kind === 'crater') assert.ok(p.w >= 16 && p.w <= RAMP_GAP_W + 1)
    }
    const sorted = [...places].sort((a, b) => a.x - b.x)
    for (let k = 1; k < sorted.length; k++)
      assert.ok(
        sorted[k - 1]!.kind === 'ramp' ||
          sorted[k]!.x - (sorted[k - 1]!.x + sorted[k - 1]!.w) >= 20,
        `${def.letter} seed ${seed}: beats overlap`,
      )
    for (const c of cues) assert.ok(c.x >= start + 120)
  })
}
const again = layoutSection(COURSE[3]!, sectionStart(3), mulberry32(9))
assert.deepEqual(
  again,
  layoutSection(COURSE[3]!, sectionStart(3), mulberry32(9)),
  'same seed, same layout',
)
assert.notDeepEqual(
  again,
  layoutSection(COURSE[3]!, sectionStart(3), mulberry32(10)),
  'a new seed varies it',
)
// A ramp always throws the rover at a crater wide enough to need it.
const ramped = layoutSection(COURSE[0]!, 0, mulberry32(3))
const rampAt = ramped.places.find((p) => p.kind === 'ramp')!
assert.equal(rampAt.w, RAMP_W)
const gapAt = ramped.places.find(
  (p) => p.kind === 'crater' && p.x === rampAt.x + RAMP_W + 8,
)
assert.equal(gapAt?.w, RAMP_GAP_W, 'a ramp is followed by its gap')

// --- the outpost report -----------------------------------------------------------------------

const parOne = COURSE.slice(0, 5).reduce((n, s) => n + s.par, 0)
const clean = checkpointReport(0, { ticks: (parOne - 5) * 60, crashes: 0 })
assert.equal(clean.par, parOne)
assert.ok(clean.underPar && clean.noScrape)
assert.equal(clean.bonus, 2000, 'two stamps on Moon 1 pay 1,000 each')
const slow = checkpointReport(0, { ticks: (parOne + 20) * 60, crashes: 2 })
assert.ok(!slow.underPar && !slow.noScrape)
assert.equal(slow.bonus, 0)
assert.equal(
  checkpointReport(2, { ticks: 1, crashes: 0 }).bonus,
  6000,
  'later moons pay more',
)
assert.equal(checkpointReport(4, { ticks: 1, crashes: 1 }).name, 'THE FAR SIDE')

// --- the track: crater, mine, rock -------------------------------------------------------------

{
  const g = bare()
  assert.equal(g.level, 1)
  g.obstacles = [ob('crater', g.wx + 80, 30)]
  run(g, 120)
  assert.equal(g.lives, 2, 'driving into a crater costs a rover')
  assert.equal(g.moonCrashes, 1)
}
{
  const g = bare()
  g.obstacles = [ob('mine', g.wx + 60)]
  run(g, 80)
  assert.equal(g.lives, 2, 'a landmine blows the rover up')
}
{
  const g = bare()
  g.obstacles = [ob('mine', g.wx + 60)]
  let jumped = false
  for (let i = 0; i < 100; i++) {
    const near = g.obstacles[0]!.x - g.wx < 30 && !jumped && g.alt === 0
    if (near) jumped = true
    g.update(near ? press('up') : idle())
  }
  assert.equal(g.lives, 3, 'a mine can be jumped')
  assert.ok(g.score >= 100, 'and it pays')
}
{
  const g = bare()
  g.obstacles = [ob('mine', g.wx + 90)]
  for (let i = 0; i < 40; i++) g.update(press('a'))
  assert.equal(g.obstacles[0]!.gone, false, 'a zap cannot clear a mine')
}

// --- stomping a boulder -------------------------------------------------------------------------

{
  const g = bare()
  g.obstacles = [ob('rock', g.wx + 4)]
  g.alt = 15.5
  g.vy = -1
  const before = g.score
  g.update(idle())
  g.update(idle())
  assert.equal(
    g.obstacles.length === 0 || g.obstacles[0]!.gone,
    true,
    'landing on a boulder breaks it',
  )
  assert.equal(g.lives, 3, 'without costing a rover')
  assert.ok(g.vy > 0, 'the rover bounces')
  assert.equal(g.score - before, 200, 'a stomp is a stunt worth 200')
}
{
  const g = bare()
  g.obstacles = [ob('rock', g.wx + 6)]
  g.alt = 6
  g.vy = 0.5
  g.update(idle())
  assert.equal(g.lives, 2, 'a rising rover that is still low bumps the boulder')
}

// --- ramps and big air --------------------------------------------------------------------------

{
  const g = bare()
  const rampX = g.wx + 40
  g.obstacles = [
    ob('ramp', rampX, RAMP_W),
    ob('crater', rampX + RAMP_W + 8, RAMP_GAP_W),
  ]
  g.speed = 2.6
  const before = g.score
  let peak = 0
  for (let i = 0; i < 90; i++) {
    g.update(press('right'))
    peak = Math.max(peak, g.alt)
  }
  assert.equal(g.lives, 3, 'a ramp at full speed clears its gap')
  assert.ok(peak > 40, `the launch is high (${peak.toFixed(0)})`)
  assert.equal(
    g.score - before >= 300,
    true,
    'full speed earns the big-air bonus',
  )
}
{
  const g = bare()
  const rampX = g.wx + 40
  g.obstacles = [
    ob('ramp', rampX, RAMP_W),
    ob('crater', rampX + RAMP_W + 8, RAMP_GAP_W),
  ]
  g.speed = 1
  run(g, 120, () => press('left'))
  assert.equal(g.lives, 2, 'crawling up a ramp falls short of its gap')
}

// --- tanks --------------------------------------------------------------------------------------

{
  const g = bare()
  g.obstacles = [ob('tank', g.wx + 200)]
  run(g, 140, () => press('left'))
  assert.ok(g.shells.length > 0 || g.lives < 3, 'a tank in range fires a shell')
  assert.equal(g.obstacles[0]!.t < 170, true)
}
{
  const g = bare()
  g.shells = [{ x: g.wx + 30 }]
  run(g, 30)
  assert.equal(g.lives, 2, 'a shell along the ground hits the rover')
}
{
  const g = bare()
  g.shells = [{ x: g.wx + 30 }]
  let hopped = false
  for (let i = 0; i < 40; i++) {
    const go =
      !hopped && g.shells[0] !== undefined && g.shells[0]!.x - g.wx < 40
    if (go) hopped = true
    g.update(go ? press('up') : idle())
  }
  assert.equal(g.lives, 3, 'a jumped shell passes underneath')
}
{
  const g = bare()
  g.obstacles = [ob('tank', g.wx + 110)]
  const before = g.score
  let shots = 0
  for (let i = 0; i < 60 && !g.obstacles[0]!.gone; i++) {
    g.update(i % 6 === 0 ? press('a') : idle())
    shots++
  }
  assert.equal(
    g.obstacles.length === 0 || g.obstacles[0]!.gone,
    true,
    'two zaps destroy a tank',
  )
  assert.equal(g.score - before, 300)
  assert.ok(shots > 6)
}

// --- creepers and dust devils ------------------------------------------------------------------

{
  const g = bare()
  const vine = ob('creeper', g.wx + 160)
  g.obstacles = [vine]
  run(g, 10, () => press('left'))
  assert.ok(vine.t > 0 && vine.t < 110, 'the bud swells as the rover nears')
  vine.x = g.wx + 70
  g.update(press('a'))
  for (let i = 0; i < 40; i++) g.update(idle())
  assert.equal(vine.gone, true, 'a bud can be zapped')
  assert.equal(g.lives, 3)
}
{
  const g = bare()
  const vine = ob('creeper', g.wx + 60)
  vine.t = 110
  g.obstacles = [vine]
  run(g, 60)
  assert.equal(g.lives, 2, 'a full vine blocks the road')
}
{
  const g = bare()
  const vine = ob('creeper', g.wx + 60)
  vine.t = 110
  g.obstacles = [vine]
  g.update(press('a'))
  for (let i = 0; i < 20; i++) g.update(idle())
  assert.equal(vine.gone, false, 'a full vine shrugs off a zap')
}
{
  const g = bare()
  const devil = ob('devil', g.wx + 10)
  devil.dir = 1
  g.obstacles = [devil]
  const before = g.speed
  g.update(idle())
  assert.ok(g.speed > before, 'a dust devil shoves the throttle')
  const push = ob('devil', g.wx + 10)
  push.dir = -1
  g.obstacles = [push]
  const mid = g.speed
  g.update(idle())
  assert.ok(g.speed < mid, 'and can shove it the other way')
  assert.equal(g.lives, 3, 'it never costs a rover')
}

// --- saucers and bombs --------------------------------------------------------------------------

{
  const g = bare()
  g.cues = [{ kind: 'bomber', x: g.wx + 1, done: false }]
  run(g, 3, () => press('right'))
  const b = g.sprites.find((s) => s.kind === 'bomber')
  assert.ok(b, 'the cue sends a bomber')
  assert.ok(b!.targetWx > g.wx + 100, 'its ring is on the track ahead')
  b!.targetWx = g.wx + 400
  const ahead = b!.targetWx
  for (let i = 0; i < 240 && !g.over; i++) {
    g.update(press('left'))
    if (g.obstacles.some((o) => o.kind === 'crater') && g.bombs.length === 0)
      break
  }
  const hole = g.obstacles.find((o) => o.kind === 'crater')
  assert.ok(hole, 'the bomb blasts a crater')
  assert.ok(Math.abs(hole!.x + hole!.w / 2 - ahead) < 3, 'right at its ring')
}
{
  const g = bare()
  g.cues = [{ kind: 'bomber', x: g.wx + 1, done: false }]
  g.update(idle())
  const bomber = g.sprites.find((s) => s.kind === 'bomber')!
  bomber.targetWx = g.wx - 100_000
  const before = g.score
  for (let i = 0; i < 20; i++) {
    bomber.x = (g.ups[0]?.x ?? g.wx - 4) - g.camera - g.speed
    bomber.y = 150
    g.update(i === 0 ? press('a') : idle())
  }
  assert.equal(
    g.score - before,
    150,
    'an up-shot pops a bomber before its bomb drops',
  )
  assert.equal(g.bombs.length, 0)
}
{
  const g = bare()
  g.cues = [{ kind: 'zig', x: g.wx + 1, done: false }]
  g.update(idle())
  assert.ok(
    g.sprites.some((s) => s.kind === 'zig'),
    'the cue sends a zig saucer',
  )
}
{
  const g = bare()
  g.cues = [{ kind: 'zig', x: g.wx + 1, done: false }]
  g.update(idle())
  const zig = g.sprites.find((s) => s.kind === 'zig')!
  zig.x = g.roverX + 4
  zig.y = 190
  zig.vx = 0
  g.update(idle())
  assert.equal(g.lives, 2, 'a low zig saucer sideswipes a grounded rover')
}
{
  const g = bare()
  g.cues = [{ kind: 'zig', x: g.wx + 1, done: false }]
  g.update(idle())
  const zig = g.sprites.find((s) => s.kind === 'zig')!
  zig.x = g.roverX + 4
  zig.y = 150
  zig.vx = 0
  g.alt = 0
  g.update(idle())
  assert.equal(
    g.lives,
    3,
    'a zig saucer at its high zig passes over a grounded rover',
  )
}

// --- pursuers from behind -----------------------------------------------------------------------

{
  const g = bare()
  g.cues = [{ kind: 'pursuer', x: g.wx + 1, done: false }]
  g.update(idle())
  assert.equal(g.pursuers.length, 1, 'a horn and a pursuer behind')
  assert.ok(g.pursuers[0]!.x < g.wx, 'it starts behind the rover')
  run(g, 300)
  assert.equal(g.lives, 2, 'a pursuer runs down a rover that never jumps')
  assert.equal(g.moonCrashes, 1)
}
{
  const g = bare()
  g.cues = [{ kind: 'pursuer', x: g.wx + 1, done: false }]
  g.update(idle())
  let hopped = false
  let ahead = false
  const before = g.score
  for (let i = 0; i < 300 && g.lives === 3 && !ahead; i++) {
    const chaser = g.pursuers[0]!
    ahead = chaser.passed
    const gap = g.wx - chaser.x
    const go = !hopped && gap > 24 && gap < 36
    if (go) hopped = true
    g.update(go ? press('up') : idle())
  }
  assert.ok(hopped, 'the pursuer arrived')
  assert.equal(g.lives, 3, 'jumping as it arrives lets it pass underneath')
  assert.ok(ahead, 'and it is now ahead')
  assert.ok(g.score - before >= 100, 'a close shave pays')
}

// --- the course ends at Z ------------------------------------------------------------------------

{
  const g = bare()
  g.startSection(SECTION_COUNT)
  g.obstacles = []
  g.cues = []
  g.banner = null
  g.wx = g.sectionStart + g.sectionLen - 3
  const before = g.score
  run(g, 5)
  assert.equal(g.guardian?.kind, 'mischief', 'Z requires the finale')
  assert.equal(g.won, false)
  for (let i = 0; i < 9; i++) g.damageGuardian()
  assert.ok(g.over && g.won, 'finishing Z wins the rally')
  assert.ok(g.lives >= 3, 'with no rover lost')
  assert.ok(g.score - before >= 5000, 'and pays the finish bonus')
  assert.ok(g.report, 'Z is an outpost, so it prints a report')
  assert.equal(g.report!.data.moon, 4)
}
{
  const g = bare()
  g.startSection(5)
  g.obstacles = []
  g.cues = []
  g.moonTicks = 100
  g.wx = g.sectionStart + g.sectionLen - 3
  run(g, 5)
  assert.equal(g.guardian?.kind, 'tumble')
  for (let i = 0; i < 9; i++) g.damageGuardian()
  assert.equal(g.level, 6, 'clearing E rolls on to F')
  assert.ok(g.report && g.report.data.moon === 0, 'E is the Moon 1 outpost')
  assert.ok(g.moonTicks < 10, 'a new moon starts a fresh split')
}
{
  const g = bare()
  g.startSection(2)
  g.obstacles = []
  g.cues = []
  g.wx = g.sectionStart + g.sectionLen - 3
  run(g, 5)
  assert.equal(g.level, 3)
  assert.equal(g.report, null, 'a plain checkpoint prints no report')
}

// --- determinism and the pilot ------------------------------------------------------------------

function pilot(seed: number, limit: number) {
  const g = make(seed, true)
  let ticks = 0
  while (!g.over && ticks < limit) {
    g.update(idle())
    ticks++
  }
  return {
    score: g.score,
    level: g.level,
    over: g.over,
    won: g.won,
    ticks,
    lives: g.lives,
  }
}
const a = pilot(11, 1_200_000)
const b = pilot(11, 1_200_000)
assert.deepEqual(a, b, 'the attract pilot is deterministic')
assert.equal(a.score, 0, 'the attract demo scores nothing')
assert.ok(a.over, `a pilot run ends (reached ${a.level} in ${a.ticks} ticks)`)
for (const seed of [1, 2, 3])
  assert.ok(pilot(seed, 1_200_000).over, `pilot seed ${seed} ends`)

function idleRun(seed: number) {
  const g = make(seed)
  run(g, 100_000)
  return g
}
const lost = idleRun(5)
assert.ok(lost.over && !lost.won, 'an idle player runs out of rovers')
assert.ok(lost.level <= 2, 'an idle player does not get far')

// Tow train: delayed altitude, finite trail, cargo, garage and checkpoint.
{
  const g = bare()
  g.pods = [
    { kind: 'shield', cargo: true },
    { kind: 'spring', cargo: false },
  ]
  g.obstacles = [ob('crater', g.wx - 25, 16)]
  g.update(idle())
  assert.equal(g.pods.length, 0, 'a fallen pod disconnects the trailing train')
  assert.equal(g.lives, 3, 'losing a trailer does not cost the rover')
}
{
  const trail = resetTrail(0)
  for (let x = 1; x <= 100; x++)
    recordTrail(trail, { x, alt: x >= 60 && x <= 90 ? 20 : 0 })
  assert.equal(podPosition(trail, 100, 0).alt, 20)
  assert.equal(podPosition(trail, 100, 2).alt, 0)
  assert.ok(trail.length < 70)
}
{
  const g = bare()
  g.pods = [{ kind: 'shield', cargo: false }]
  g.crateX = g.wx + 3
  g.update(idle())
  assert.equal(g.pods[0]!.cargo, true)
  g.crateX = null
  g.pebbles = [{ x: g.roverX, y: 194, vx: 0 }]
  g.update(idle())
  assert.equal(g.pods.length, 0)
  assert.equal(g.lives, 3, 'shield catches a pebble')
}
{
  const g = bare()
  g.pods = [{ kind: 'spring', cargo: false }]
  g.update(press('up'))
  run(g, 15)
  g.update(press('b'))
  assert.ok(g.airSpring && g.vy > 0)
  g.update(press('b'))
  assert.ok(g.vy < 3.4, 'spring cannot be chained before landing')
}
{
  const g = roverRamble.create({
    rng: mulberry32(3),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    selectScreen: true,
  }) as unknown as Inner
  g.update(press('a'))
  g.startSection(5)
  g.obstacles = []
  g.cues = []
  g.wx = g.sectionStart + g.sectionLen - 3
  run(g, 5)
  assert.equal(g.guardian?.kind, 'tumble')
  for (let i = 0; i < 9; i++) g.damageGuardian()
  assert.equal(g.level, 6)
  assert.equal(g.garage, true)
  assert.equal(g.goodwill, 3)
  const parked = roverRamble.create({
    rng: mulberry32(3),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    selectScreen: true,
    resume: g.save,
  }) as unknown as Inner
  assert.equal(
    parked.garage,
    true,
    'resume preserves an unfinished garage visit',
  )
  const stopped = g.wx
  run(g, 30)
  assert.equal(g.wx, stopped, 'garage pauses the race')
  g.update(press('a'))
  assert.equal(g.pods[0]?.kind, 'turret')
  assert.equal(g.goodwill, 0)
  g.update(press('a'))
  assert.equal(g.pods.length, 1, 'cannot buy with insufficient goodwill')
  g.update(press('b'))
  assert.equal(g.garage, false)
  const save = readRallySave(g.save)!
  assert.equal(save.section, 6)
  assert.equal(save.garage, false)
  assert.deepEqual(save.pods, g.pods)
  assert.equal(readRallySave({ ...save, section: 7 }), null)
  assert.equal(readRallySave({ ...save, goodwill: -1 }), null)
  const resumed = roverRamble.create({
    rng: mulberry32(3),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    resume: save,
  }) as unknown as Inner
  assert.equal(resumed.level, 6)
  assert.deepEqual(resumed.pods, save.pods)
  assert.equal(resumed.score, save.score)
}
// Moon-specific terrain and mandatory Guardian progression.
{
  const rime = COURSE.slice(5, 10).flatMap((s, i) =>
    terrainFor(1, layoutSection(s, sectionStart(i + 5), mulberry32(11)).places),
  )
  const cinder = COURSE.slice(10, 15).flatMap((s, i) =>
    terrainFor(
      2,
      layoutSection(s, sectionStart(i + 10), mulberry32(11)).places,
    ),
  )
  assert.ok(rime.some((p) => p.kind === 'bridge'))
  assert.ok(rime.some((p) => p.kind === 'icicle'))
  for (const kind of ['geyser', 'vent', 'lava'])
    assert.ok(cinder.some((p) => p.kind === kind))
  assert.equal(throttleGrip(1, false), 0.32)
  assert.ok(throttleGrip(1, true) > throttleGrip(1, false))
  assert.equal(thermalPhase(74), 'quiet')
  assert.equal(thermalPhase(85), 'warning')
  assert.equal(thermalPhase(110), 'active')
  assert.equal(thermalPhase(150), 'quiet')
}
{
  const g = bare()
  g.startSection(6)
  g.obstacles = []
  g.cues = []
  g.speed = 1.6
  g.update(press('right'))
  const icy = g.speed
  g.tyres = true
  g.speed = 1.6
  g.update(press('right'))
  assert.ok(g.speed > icy)
  g.tyres = false
  g.speed = 1
  g.obstacles = [ob('bridge', g.wx - 5, 30)]
  run(g, 8, () => press('left'))
  assert.equal(g.obstacles[0]!.kind, 'crater', 'slow speed cracks the bridge')
}
{
  const g = bare()
  g.startSection(11)
  g.cues = []
  g.obstacles = [ob('geyser', g.wx + 5, 18)]
  run(g, 25)
  assert.ok(g.alt > 20, 'geyser throws the rover upward')
}
for (const section of [10, 15]) {
  const g = bare()
  g.startSection(section)
  g.obstacles = []
  g.cues = []
  g.wx = g.sectionStart + g.sectionLen - 2
  run(g, 5)
  assert.equal(g.level, section, 'outpost cannot be passed before its guardian')
  assert.equal(g.guardian?.kind, guardianForSection(section))
  const initial = g.guardian!
  g.ups = [{ x: g.camera + initial.x + 2, y: initial.y + 5, ox: 0 }]
  g.update(idle())
  assert.equal(g.guardian?.health, 2, 'a real up-shot hits the opening phase')
  for (let i = 0; i < 12 && g.guardian; i++) g.damageGuardian()
  assert.equal(g.guardian, null)
  assert.equal(g.level, section + 1)
  assert.equal(g.save?.section, section + 1)
  assert.ok(g.wx < g.sectionStart + 60, 'next moon begins at its checkpoint')
}
{
  const b = newGuardian('kiln')
  for (let i = 0; i < 3; i++) assert.equal(hitGuardian(b), false)
  assert.equal(b.phase, 2)
  assert.equal(b.health, 4)
}
{
  const p = COURSE.slice(15, 20).flatMap((section, i) =>
    terrainFor(
      3,
      layoutSection(section, sectionStart(i + 15), mulberry32(3)).places,
    ),
  )
  for (const kind of ['crystal', 'floating', 'well'])
    assert.ok(p.some((o) => o.kind === kind))
  assert.equal(guardianForSection(5), 'tumble')
  assert.equal(guardianForSection(20), 'geode')
  assert.equal(guardianForSection(26), 'mischief')
  const low = bare()
  low.startSection(16)
  low.obstacles = []
  low.cues = []
  const normal = bare()
  low.update(press('up'))
  normal.update(press('up'))
  run(low, 25)
  run(normal, 25)
  assert.ok(low.alt > normal.alt, 'Prism has lower gravity')
}
// Both fork selections are real garage inputs and share the exact displayed,
// section-award and outpost-report par calculation. Old saves remain valid.
{
  const makeFork = () =>
    roverRamble.create({
      rng: mulberry32(7),
      sound: { play: () => {} },
      demo: false,
      hiScore: 0,
      selectScreen: true,
      resume: {
        v: 1,
        section: 16,
        score: 0,
        lives: 3,
        goodwill: 3,
        garage: true,
        tyres: false,
        paint: 0,
        scout: true,
        pods: [{ kind: 'magnet', cargo: false }],
      },
    }) as unknown as Inner
  const ridge = makeFork()
  const canyon = makeFork()
  ridge.garageChoice = 10
  canyon.garageChoice = 11
  ridge.update(press('a'))
  canyon.update(press('a'))
  assert.equal(ridge.route, 'ridge')
  assert.equal(canyon.route, 'canyon')
  assert.equal(readRallySave(ridge.save)?.route, 'ridge')
  assert.equal(readRallySave(canyon.save)?.route, 'canyon')
  assert.ok(ridge.gemAlt > canyon.gemAlt)
  assert.ok(ridge.cues.length > canyon.cues.length)
  const section = COURSE[15]!
  assert.ok(routePar(section, 'canyon') < section.par)
  assert.ok(routePar(section, 'ridge') > section.par)
  for (const route of ['ridge', 'canyon'] as const) {
    const par = moonPar(3, route)
    assert.equal(
      checkpointReport(3, { ticks: par * 60, crashes: 0 }, route).par,
      par,
    )
    assert.equal(
      checkpointReport(3, { ticks: par * 60, crashes: 0 }, route).underPar,
      true,
    )
    assert.equal(
      checkpointReport(3, { ticks: (par + 1) * 60, crashes: 0 }, route)
        .underPar,
      false,
    )
  }
  canyon.update(press('b'))
  run(canyon, 130)
  assert.ok(
    canyon.gems.has(16),
    'magnet collects the low fork gem in ordinary play',
  )
  assert.equal(canyon.gemX, null)
  canyon.startSection(16)
  assert.equal(canyon.gemX, null, 'collected gem does not respawn on retry')
}
// Tandem: seat one drives; seat two chooses shot direction and operates the turret.
{
  const g = roverRamble.create({
    rng: mulberry32(17),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    players: 2,
  }) as unknown as Inner
  g.obstacles = []
  g.cues = []
  g.update(press('right', 'a'), [press('right', 'a'), idle()])
  assert.ok(g.speed > 1.6)
  assert.equal(g.fwd, null, 'the driver cannot fire the gunner weapon')
  assert.equal(g.ups.length, 0)
  const speed = g.speed
  g.update(idle(), [idle(), press('up', 'a')])
  assert.equal(g.alt, 0, 'gunner aim does not jump the rover')
  assert.equal(g.fwd, null)
  assert.equal(g.ups.length, 1)
  assert.ok(g.speed < speed, 'gunner does not steer the throttle')
  g.update(idle(), [idle(), press('left', 'a')])
  const shot = () => g.fwd
  assert.equal(shot()?.dir, -1)
  const x = shot()!.x
  g.update(idle(), [idle(), idle()])
  assert.ok(shot()!.x < x, 'rear zap travels backward')
  g.fwd = null
  g.update(idle(), [idle(), press('a')])
  assert.equal(shot()?.dir, 1)
  assert.equal(g.scoreBoard, null, 'Tandem is not ranked as a solo run')
  g.setPlayers(1)
  assert.equal(g.scoreBoard, null, 'dropping a seat cannot restore ranking')
  assert.equal(readRallySave(g.save)?.usedTandem, true)
  const resumed = roverRamble.create({
    rng: mulberry32(17),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    resume: g.save,
  }) as unknown as Inner
  assert.equal(
    resumed.scoreBoard,
    null,
    'resuming cannot launder a co-op score',
  )
}
{
  const g = bare()
  g.setPlayers(2)
  g.pods = [{ kind: 'turret', cargo: false }]
  run(g, 50)
  g.pursuers = [{ x: g.wx - 65, passed: false, gone: false }]
  g.update(idle(), [idle(), idle()])
  assert.equal(g.pursuers[0]?.gone, false, 'Tandem turret waits for its gunner')
  g.update(idle(), [idle(), press('b')])
  assert.ok(
    g.pursuers.length === 0 || g.pursuers[0]?.gone,
    'gunner activates the turret against a pursuer',
  )
}

console.log(
  'Rover Ramble course, Tow Train, Rime, Cinder, Prism, Far Side and Tandem: ok',
)

const modes = (cleared = false) =>
  roverRamble.create({
    rng: mulberry32(7),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    selectScreen: true,
    resume: {
      v: 1,
      section: 1,
      score: 123,
      lives: 3,
      goodwill: 3,
      garage: false,
      tyres: false,
      paint: 0,
      scout: false,
      pods: [],
      rallyCleared: cleared,
      gems: cleared ? Array.from({ length: 25 }, (_, i) => i + 1) : [],
    },
  }) as unknown as Inner
{
  const g = modes()
  g.update(press('down'))
  g.update(press('down'))
  g.update(press('a'))
  assert.equal(g.runMode, 'rally', 'Championship stays locked')
  g.update(press('down'))
  g.update(press('a'))
  assert.equal(g.moonPicker, 0)
  g.update(press('down'))
  g.update(press('a'))
  assert.equal(g.level, 6)
  assert.equal(g.runMode, 'time')
  assert.equal(g.scoreBoard, null)
  g.splitTicks = 300
  g.checkpoint()
  assert.equal(g.save?.splits?.['time:6'], 300)
  assert.equal(g.save?.score, 123)
  g.startSection(10)
  g.guardianCleared = true
  g.splitTicks = 400
  g.checkpoint()
  assert.equal(g.over, true)
}
{
  const g = modes(true)
  g.update(press('down'))
  g.update(press('down'))
  g.update(press('a'))
  assert.equal(g.runMode, 'championship')
  assert.equal(g.save?.championship, true)
  assert.ok(championshipSection(COURSE[0]!).gap < COURSE[0]!.gap)
  g.startSection(26)
  g.guardianCleared = true
  g.checkpoint()
  assert.ok(g.trueEnding)
  assert.equal(readRallySave(g.save)?.trueEnding, true)
}
{
  const g = modes()
  for (let i = 0; i < 4; i++) g.update(press('down'))
  g.update(press('a'))
  assert.equal(g.runMode, 'endless')
  assert.equal(g.scoreBoard, 'rover-ramble')
  g.startSection(26)
  g.guardianCleared = true
  g.checkpoint()
  assert.equal(g.level, 1)
  assert.equal(g.endlessLap, 1)
  assert.equal(g.over, false)
  assert.equal(g.save?.score, 123)
  g.setPlayers(2)
  assert.equal(g.scoreBoard, null)
}
console.log(
  'Rover Ramble Championship, Time Attack, Endless and medal persistence: ok',
)

{
  const g = modes()
  g.update(press('down'))
  g.update(press('down'))
  g.update(press('down'))
  g.update(press('a'))
  g.update(press('a'))
  g.splitTicks = 420
  assert.equal(
    g.pods.length,
    3,
    'full train stamp is attainable in Time Attack',
  )
  g.checkpoint()
  assert.equal(g.save?.stamps?.['time:1'], 7)
  assert.equal(readRallySave(g.save)?.splits?.['time:1'], 420)
  g.setPlayers(2)
  g.splitTicks = 100
  g.checkpoint()
  assert.equal(g.save?.splits?.['time:2'], undefined)
}

{
  const g = bare()
  g.startSection(5)
  g.obstacles = []
  g.cues = []
  g.wx = g.sectionStart + g.sectionLen
  g.checkpoint()
  assert.equal(g.guardian?.kind, 'tumble')
  const b = g.guardian!
  for (let hit = 0; hit < 3; hit++) {
    b.ticks = 45
    g.fwd = { x: g.camera + g.roverX + 50 - 5, y: 190, ox: g.wx }
    g.update(idle())
    // Forward collision uses world coordinates and the actual muzzle height.
    if (b.phase === 1 && b.health === 3 - hit) {
      g.fwd = { x: g.camera + g.roverX + 50, y: 190, ox: g.wx }
      g.update(idle())
    }
  }
  assert.equal(b.phase, 2, 'Tumble knees take real forward shots')
  g.update(idle())
  assert.equal(g.obstacles.filter((o) => o.kind === 'roller').length, 3)
  assert.deepEqual(
    g.obstacles.map((o) => o.dir),
    [0.35, 0.6, 0.9],
  )
  for (let wave = 0; wave < 3; wave++) {
    for (const o of g.obstacles) o.gone = true
    g.update(idle())
    if (wave < 2) g.update(idle())
  }
  assert.equal(b.phase, 3)
  run(g, 350)
  assert.equal(g.guardian, null, 'staying low clears the three bounce arcs')
  assert.equal(g.level, 6)
}
