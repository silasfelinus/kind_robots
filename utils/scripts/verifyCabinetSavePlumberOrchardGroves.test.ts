// Save the Plumber, Apricot Slope's orchard groves (conductor save-the-plumber
// t-039, GEN2-WORLDS.md 3-1 "3.5 min"). Six grove sectors are spliced into the
// hilltop plateau between the stump pipe and the hare cliff. Played through the
// real update loop with real input frames: the connected route from a cold
// start clears 3-1 in a World 2-sized expert time without a death and touches
// both grove checkpoints; a fall in the stepping-stone pits respawns her at the
// barn; a picker's ladder climbs to a canopy shelf a jump cannot reach; and the
// barn's springfruit bounces her to a heart a Springstep jump falls short of.
import assert from 'node:assert/strict'
import { TICK_MS } from '../arcade/loop'
import {
  HERO_TALL,
  PlumberRun,
  type PlumberPower,
} from '../arcade/games/savePlumberPreview'
import {
  APRICOT_CROWN,
  APRICOT_GROVE as GROVE,
  APRICOT_HARE_CLIFF,
  CAMPAIGN,
  SOLID_LADDER,
  TILE,
  apricotCol,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'
import { driveApricotSlope } from './savePlumberApricotRoute'

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}
const apricot = CAMPAIGN.find((stage) => stage.code === '3-1')!
const g = (col: number) => GROVE.start + col

function startRun(power: PlumberPower | null = null) {
  const run = new PlumberRun(options, { customLevel: apricot })
  run.heroineSeed = 2
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  run.power = power
  return run
}
function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of [...held, ...pressed]) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}
const feet = (run: PlumberRun) => run.hero.y + HERO_TALL
function place(run: PlumberRun, col: number, standRow: number) {
  run.hero.x = col * TILE + TILE / 2
  run.hero.y = (standRow + 1) * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 20; i++) frame(run)
  assert.ok(run.ground)
}
function walkTo(run: PlumberRun, col: number, frames = 600) {
  const centre = col * TILE + TILE / 2
  for (let i = 0; i < frames && Math.abs(run.hero.x - centre) >= 3; i++)
    frame(run, [run.hero.x < centre ? 'right' : 'left'])
  for (let i = 0; i < 10; i++) frame(run)
}
/** Her highest feet (smallest y) over one full held jump straight up. */
function jumpPeakFeet(run: PlumberRun) {
  let peak = feet(run)
  frame(run, [], ['a'])
  for (let i = 0; i < 120; i++) {
    frame(run, ['a'])
    peak = Math.min(peak, feet(run))
  }
  for (let i = 0; i < 30; i++) frame(run)
  return peak
}
/** The autopilot's own input frames, fed through the ordinary update loop. */
function pilotFrame(run: PlumberRun) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  run.update(pilot.pilotInput())
}

// 1. The splice: 960 columns of grove, every authored landmark past it moved
// by the same amount, the plateau floor on both seams, and both checkpoints
// standing on ground.
{
  const stage = parseStage(apricot)
  assert.equal(GROVE.length, 960)
  assert.equal(stage.cols, 369 + GROVE.length, 'the course grows by the grove')
  assert.equal(apricotCol(GROVE.start - 1), GROVE.start - 1)
  assert.equal(apricotCol(GROVE.start), GROVE.start + GROVE.length)
  assert.equal(APRICOT_HARE_CLIFF.step.from, apricotCol(235))
  assert.equal(APRICOT_CROWN.left, apricotCol(356))
  assert.equal(APRICOT_CROWN.entry.col, 150, 'the stump pipe stays west')
  for (const col of [GROVE.start - 1, GROVE.start, g(GROVE.length)]) {
    assert.equal(apricot.rows[GROVE.floor]![col], '#', `seam ${col} floor`)
  }
  for (const cp of GROVE.checkpoints) {
    assert.equal(apricot.rows[cp.row]![cp.col], 'K')
    assert.equal(apricot.rows[cp.row + 1]![cp.col], '#')
  }
  const kinds = (from: number, to: number) =>
    stage.spawns
      .filter((s) => s.col >= g(from) && s.col < g(to))
      .map((s) => s.kind)
  for (let sector = 0; sector < 6; sector++) {
    const seen = kinds(sector * 160, sector * 160 + 160)
    assert.ok(seen.includes('token'), `sector ${sector} has coins`)
    assert.ok(
      seen.some((k) => ['spring-hare', 'pumpbug', 'moss-lantern'].includes(k)),
      `sector ${sector} has a foe`,
    )
  }
  assert.equal(
    kinds(0, GROVE.length).filter((k) => k === 'springfruit').length,
    3,
  )
  assert.equal(kinds(0, GROVE.length).filter((k) => k === 'heart').length, 1)
}

// 2. Connected real-input clear from a cold start: the course now takes an
// expert about two minutes, like 2-1 Floating Wharves, with no deaths, and
// both grove checkpoints are reached on the way.
{
  const run = startRun()
  let deaths = 0
  let before = run.mode
  const enter: number[] = []
  const ticks = driveApricotSlope(run, (tick) => {
    if (run.mode === 'dying' && before !== 'dying') deaths++
    before = run.mode
    const col = run.hero.x / TILE
    const sector = Math.floor((col - GROVE.start) / 160)
    if (col >= GROVE.start && sector < 6 && enter[sector] === undefined)
      enter[sector] = tick
  })
  assert.deepEqual(run.cleared, ['3-1'])
  assert.equal(deaths, 0)
  const seconds = (ticks * TICK_MS) / 1000
  assert.ok(seconds > 110 && seconds < 170, `3-1 clear ${seconds.toFixed(1)} s`)
  assert.equal(enter.length, 6, 'she crosses every grove sector')
  for (const cp of GROVE.checkpoints)
    assert.ok(
      run.checkpoints.some(
        (c) => c.reached && Math.abs(c.x - (cp.col + 0.5) * TILE) < 9,
      ),
      `grove checkpoint ${cp.col} reached`,
    )
  const splits = enter
    .map((t, i) => `${i}:${((t * TICK_MS) / 1000).toFixed(1)}`)
    .join(' ')
  console.log(`3-1 real-input clear ${seconds.toFixed(1)} s; grove ${splits}`)
}

// 3. Respawn: after the barn checkpoint, a fall into the first stepping-stone
// pit brings her back at the barn, not at the hilltop.
{
  const run = startRun()
  const barn = GROVE.checkpoints[0]
  for (let i = 0; i < 60 * 120 && run.hero.x < (barn.col + 2) * TILE; i++)
    pilotFrame(run)
  assert.ok(
    run.checkpoints.some(
      (c) => c.reached && Math.abs(c.x - (barn.col + 0.5) * TILE) < 9,
    ),
  )
  place(run, g(498), GROVE.floor - 1)
  let died = false
  for (let i = 0; i < 400; i++) {
    frame(run, ['right'])
    if (run.mode === 'dying') {
      died = true
      break
    }
  }
  assert.ok(died, 'the pit is bottomless')
  for (let i = 0; i < 600 && run.mode !== 'play'; i++) frame(run)
  assert.equal(run.mode, 'play')
  assert.ok(
    Math.abs(run.hero.x - (barn.col + 0.5) * TILE) < TILE * 2,
    'she respawns at the barn checkpoint',
  )
}

// 4. The ladder grove: a jump at the ladder's foot never reaches the canopy
// shelf; climbing it does, and the shelf coins are collected.
{
  const LADDER = g(212)
  const SHELF = 8
  for (let row = SHELF; row <= 16; row++)
    assert.equal(apricot.rows[row]![LADDER], '|', `rung ${row}`)
  const run = startRun('springstep')
  assert.equal(run.solidAt(LADDER, 12), SOLID_LADDER)
  place(run, LADDER, GROVE.floor - 1)
  const before = run.tokens
  assert.ok(jumpPeakFeet(run) > SHELF * TILE + 4, 'the shelf is out of reach')
  walkTo(run, LADDER)
  frame(run, ['up'])
  assert.ok(run.climbing, 'up grabs the ladder')
  for (let i = 0; i < 300 && run.climbing; i++) frame(run, ['up'])
  assert.ok(run.ground)
  assert.equal(feet(run), SHELF * TILE, 'she tops the ladder')
  walkTo(run, g(225))
  walkTo(run, g(205))
  assert.equal(run.tokens, before + 19, 'the canopy shelf holds its coins')
  assert.equal(run.hearts, 3)
}

// 5. The barn weathervane: a Springstep jump from the plateau falls short of
// the heart's ledge; the barn's springfruit bounces her onto it.
{
  const LEDGE = 4
  const FRUIT = g(395)
  const PLATEAU = 13
  const reach = (bounce: boolean) => {
    const run = startRun('springstep')
    // The barn's hares are elsewhere for a clean test of height alone.
    run.foes = run.foes.filter(
      (foe) => Math.abs(foe.x - FRUIT * TILE) > TILE * 40,
    )
    const fruit = run.fruits.find(
      (f) => Math.abs(f.x - (FRUIT + 0.5) * TILE) < TILE,
    )
    assert.ok(fruit, 'the barn springfruit grows on the plateau')
    if (!bounce) {
      run.fruits = run.fruits.filter((f) => f !== fruit)
      place(run, FRUIT + 1, PLATEAU - 1)
      frame(run, [], ['a'])
      for (let i = 0; i < 18; i++) frame(run, ['a'])
      for (let i = 0; i < 200 && !run.ground; i++) frame(run, ['a', 'right'])
    } else {
      // From the plateau beside it, jump, drift onto the fruit on the way
      // down, and hold A up the bounce while steering under the heart.
      place(run, FRUIT - 2, PLATEAU - 1)
      frame(run, [], ['a'])
      let sprung = false
      for (let i = 0; i < 300; i++) {
        const x = run.hero.x / TILE
        let target = x
        if (!sprung && run.hero.vy > 0) target = FRUIT + 0.5
        if (sprung) target = FRUIT + 4.5
        const held: ArcadeButton[] = ['a']
        if (Math.abs(target - x) > 0.2) held.push(target > x ? 'right' : 'left')
        const vy = run.hero.vy
        frame(run, held)
        if (run.hero.vy < -10 && vy >= 0) sprung = true
        if (sprung && run.ground) break
      }
      assert.ok(sprung, 'she bounces off the barn springfruit')
    }
    for (let i = 0; i < 30; i++) frame(run)
    const heart = run.pickups.find((p) => p.kind === 'heart')
    return { feet: feet(run) / TILE, heart: heart?.taken === true, run }
  }
  const plain = reach(false)
  assert.ok(plain.feet > LEDGE, 'a Springstep jump falls short of the ledge')
  assert.ok(!plain.heart)
  const bounced = reach(true)
  assert.ok(bounced.heart, 'the fruit bounce reaches the weathervane heart')
  assert.equal(bounced.run.deaths, 0)
}

console.log('save-the-plumber orchard groves ok')
