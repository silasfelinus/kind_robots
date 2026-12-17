// Save the Plumber's Golden Gears: one per leg, each one (and every power and
// heart) reachable with plain moves (buoy-chain, waterspout, rust-valve, valve-lock, canopy and roof-lantern gears: provably out of reach) (walk, run, jump, pipe doors; no specials
// or powers), higher each world, counted once and kept across runs in the
// cabinet save.
import assert from 'node:assert/strict'
import {
  HERO_HALF,
  HERO_TALL,
  createSavePlumberPreview,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { CAMPAIGN, TILE, parseStage } from '../arcade/games/savePlumberLevels'
import { readPlumberSave } from '../arcade/games/savePlumberSave'
import { emptyInput } from '../arcade/types'

const TALL = HERO_TALL
const HALF = HERO_HALF
const options = (extra = {}) => ({
  rng: () => 0.37,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  ...extra,
})

for (const def of CAMPAIGN) {
  const gears = parseStage(def).spawns.filter((s) => s.kind === 'gear')
  assert.equal(gears.length, 1, `${def.code} hides exactly one Golden Gear`)
}

/**
 * Every cell a heroine can touch: seeded with the autopilot's standing spots
 * along the main route, then flooded with simulated walk-offs and jumps (both
 * ways, walking and running, several holds) and pipe doors.
 */
function touchable(index: number): {
  touched: Uint8Array
  cols: number
  secretStand: boolean
} {
  const pilot = createSavePlumberPreview(options(), {
    stage: index,
    autopilot: true,
  })
  const seeds = new Map<string, { x: number; feet: number }>()
  // 7-2's district and 7-3's Lantern Row approach outlast two minutes.
  const seedSeconds = ['7-2', '7-3'].includes(CAMPAIGN[index]?.code ?? '')
    ? 300
    : 120
  for (let t = 0; t < 60 * seedSeconds && !pilot.cleared.length; t++) {
    pilot.update(emptyInput())
    if (pilot.ground && pilot.mode === 'play' && !pilot.riding) {
      const feet = Math.round(pilot.hero.y + TALL)
      const key = `${Math.floor(pilot.hero.x / TILE)},${feet}`
      if (!seeds.has(key)) seeds.set(key, { x: pilot.hero.x, feet })
    }
  }
  const def = CAMPAIGN[index]!
  const g: PlumberRun = createSavePlumberPreview(options())
  g.loadStage(index)
  const { cols, rows, doors } = g.stage
  const touched = new Uint8Array(cols * rows)
  const seen = new Set(seeds.keys())
  const queue = [...seeds.values()]
  const secret = g.secretGoal
  const atSecret = (x: number, feet: number) =>
    secret !== null &&
    Math.abs(secret.x - x) < 12 &&
    Math.abs(secret.y - feet) < 4
  let secretStand = queue.some((spot) => atSecret(spot.x, spot.feet))
  const plans: { dir: number; run: boolean; hold: number; vx: number }[] = []
  for (const dir of [-1, 1])
    for (const run of [false, true])
      for (const hold of [-1, 0, 5, 10, 16])
        for (const start of [0, 1]) {
          if (hold < 0 && !start && run) continue
          plans.push({
            dir,
            run,
            hold,
            vx: start ? dir * (run ? 4.2 : 2.85) : 0,
          })
        }
  const visit = (spot: { x: number; feet: number }) => {
    const key = `${Math.floor(spot.x / TILE)},${spot.feet}`
    if (seen.has(key)) return
    seen.add(key)
    queue.push(spot)
  }
  while (queue.length) {
    const from = queue.shift()!
    for (const door of doors)
      if (
        from.feet === door.row * TILE &&
        Math.abs(from.x - (door.col * TILE + TILE / 2)) <= 10
      ) {
        const to = doors[door.to]!
        visit({ x: to.col * TILE + TILE / 2, feet: to.row * TILE })
      }
    for (const plan of plans) {
      g.loadStage(index)
      // 4-3's secret pocket sits under a sealed mirror that only a Ballast
      // Boots slam breaks (verifySavePlumberOverworld.test.ts plays that
      // slam); once broken, the exit must still be reachable with plain moves.
      if (def.mirrorHall && def.code === '4-3') g.openMirrorCrack()
      // 6-3's noise gates lift to any loud landing, gust or pound
      // (verifyCabinetSavePlumberEchoSluice.test.ts rings them); count them
      // open. The hush gate stays shut: it guards the Gear.
      for (const gate of g.echoGates) if (!gate.hush) gate.open = Infinity
      g.foes.length = 0
      g.platforms.length = 0
      g.mode = 'play'
      g.hero = { x: from.x, y: from.feet - TALL, vx: plan.vx, vy: 0 }
      g.ground = true
      for (let f = 0; f < 110; f++) {
        const input = emptyInput()
        input.held.left = plan.dir < 0
        input.held.right = plan.dir > 0
        input.held.b = plan.run
        if (plan.hold >= 0) {
          input.pressed.a = f === 0
          input.held.a = f <= plan.hold
        }
        g.immune = 1e9
        g.update(input)
        const h = g.hero
        if (g.mode !== 'play' || h.y > rows * TILE) break
        for (
          let r = Math.max(0, Math.floor(h.y / TILE));
          r <= Math.min(rows - 1, Math.floor((h.y + TALL - 1) / TILE));
          r++
        )
          for (
            let c = Math.max(0, Math.floor((h.x - HALF) / TILE));
            c <= Math.min(cols - 1, Math.floor((h.x + HALF) / TILE));
            c++
          )
            touched[r * cols + c] = 1
        if (g.ground && atSecret(h.x, h.y + TALL)) secretStand = true
        if (f > 2 && g.ground) {
          visit({ x: h.x, feet: Math.round(h.y + TALL) })
          break
        }
      }
    }
  }
  return { touched, cols, secretStand }
}

const secretExitsOnly = process.argv.includes('--secret-exits-only')
if (secretExitsOnly)
  assert.ok(
    CAMPAIGN.some((def) => def.secretExit),
    'secret exits are authored',
  )

CAMPAIGN.forEach((def, index) => {
  if (secretExitsOnly && !def.secretExit) return
  const spawns = parseStage(def).spawns
  const gear = spawns.find((s) => s.kind === 'gear')!
  const { touched, cols, secretStand } = touchable(index)
  // A buoy-chain or waterspout Gear is the stage's secret: plain moves must
  // fall short. verifyCabinetSavePlumberBuoyGear.test.ts reaches the buoy
  // chain with a spout hop; verifyCabinetSavePlumberWaterspout.test.ts rides
  // a thrown driftwood log up the waterspout to the crow's nest.
  // A rust-valve Gear (1-1's gutter) waits on ledges a kicked rivet roller
  // raises; verifyCabinetSavePlumberRustValve.test.ts plays that throw.
  // A valve-lock Gear (2-3 Moonpool Locks) sits in a sealed, flooded tank
  // that drains only when its wheels turn in moon order;
  // verifyCabinetSavePlumberValveLock.test.ts plays that order.
  // A canopy Gear (3-1 Apricot Slope) tops a sealed crown of branches, each
  // above plain reach; verifyCabinetSavePlumberSpringfruit.test.ts climbs it
  // with a chain of three springfruit. A roof-lantern Gear (3-4 Hanging
  // Conservatory) crowns a lantern seven rows above the roof walk;
  // verifyCabinetSavePlumberConservatory.test.ts carries the nook's
  // springfruit to the lantern and bounces up to it.
  // A hush-gate Gear (6-3 Echo Sluice) waits behind a gate that only a
  // dropped crate's soft thud lifts;
  // verifyCabinetSavePlumberEchoSluice.test.ts carries the crate to it.
  const hushGear = def.echoGates?.some((gate) => gate.hush)
  // The Bazaar Gear is behind the middle vendor's companion toll.
  // The dedicated Bazaar real-input witness pays and collects it.
  if (def.code === '7-3')
    assert.ok(
      !touched[gear.row * cols + gear.col],
      '7-3 Golden Gear is not reachable without the middle-road purchase',
    )
  else if (
    hushGear ||
    def.buoyGear ||
    def.waterspout ||
    def.rustValve ||
    def.valveLock ||
    def.canopyGear ||
    def.roofLanternGear
  )
    assert.ok(
      !touched[gear.row * cols + gear.col],
      `${def.code}'s ${hushGear ? 'hush-gate' : def.buoyGear ? 'buoy-chain' : def.waterspout ? 'waterspout' : def.rustValve ? 'rust-valve' : def.valveLock ? 'valve-lock' : def.roofLanternGear ? 'roof-lantern' : 'canopy'} Golden Gear is out of plain reach`,
    )
  else
    assert.ok(
      touched[gear.row * cols + gear.col],
      `${def.code}'s Golden Gear is reachable with plain moves`,
    )
  if (def.secretExit) {
    const { col, row } = def.secretExit
    assert.ok(
      touched[row * cols + col],
      `${def.code}'s secret exit is reachable`,
    )
    assert.ok(secretStand, `${def.code}'s secret exit has reachable footing`)
  }
  // A heart sunk in a flooded room (water above and to both sides) is a
  // Tidecoat swim's reward, not a plain-move pickup; 6-3's flooded gallery
  // heart is swum to in verifyCabinetSavePlumberEchoSluice.test.ts.
  const sunk = (col: number, row: number) =>
    [
      def.rows[row - 1]?.[col],
      def.rows[row]?.[col - 1],
      def.rows[row]?.[col + 1],
    ].every((cell) => cell === 'w')
  for (const power of spawns.filter(
    (s) =>
      (s.kind === 'heart' && !sunk(s.col, s.row)) || s.kind.startsWith('power'),
  ))
    assert.ok(
      touched[power.row * cols + power.col],
      `${def.code}'s ${power.kind} is reachable with plain moves`,
    )
})

// Harder each world: the late gears sit well above the ground.
const height = (index: number) => {
  const stage = parseStage(CAMPAIGN[index]!)
  const gear = stage.spawns.find((s) => s.kind === 'gear')!
  return stage.rows - 3 - gear.row
}
const average = (from: number, to: number) => {
  let sum = 0
  for (let i = from; i < to; i++) sum += height(i)
  return sum / (to - from)
}
assert.ok(
  average(24, 32) > average(0, 8) + 2,
  'late gears sit far higher than early ones',
)

// Collecting one: counted, saved, and still found when the stage reloads.
const run = createSavePlumberPreview(options())
run.loadStage(4)
run.mode = 'play'
run.foes.length = 0
const gear = run.gear!
run.hero.x = gear.x
run.hero.y = gear.y - 14
run.hero.vy = 0
run.update(emptyInput())
assert.equal(gear.taken, true, 'touching the gear takes it')
assert.ok(run.gears.has('2-1'))
assert.deepEqual(readPlumberSave(run.save)!.gears, ['2-1'], 'the save keeps it')
run.loadStage(4)
assert.equal(run.gear!.taken, true, 'a found gear stays found')
const resumed = createSavePlumberPreview(
  options({ resume: readPlumberSave(run.save) }),
)
assert.ok(resumed.gears.has('2-1'), 'and survives into the next session')
assert.deepEqual(
  readPlumberSave({
    ...readPlumberSave(run.save),
    gears: ['2-1', 'nope', 7, '2-1'],
  })!.gears,
  ['2-1'],
  'a save keeps only real stage codes, once',
)

console.log(
  secretExitsOnly
    ? 'Save the Plumber: all authored secret exits have reachable footing'
    : 'Save the Plumber Golden Gears: one per leg, all reachable with every power, rising difficulty, saved across runs',
)
