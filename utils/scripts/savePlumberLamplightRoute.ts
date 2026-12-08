import {
  LAMPLIGHT_FLUME,
  LAMPLIGHT_FREEZE,
  LAMPLIGHT_GEAR,
  LAMPLIGHT_GOAL,
  LAMPLIGHT_GURGLE_RAPIDS,
  LAMPLIGHT_UPPER,
  LAMPLIGHT_WEIR_STAIR,
  SOLID_ICE,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, type PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'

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

function pilotUntil(run: PlumberRun, done: () => boolean, limit = 20000) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  for (let i = 0; i < limit && run.mode === 'play' && !done(); i++)
    run.update(pilot.pilotInput())
}

function walkTo(run: PlumberRun, col: number) {
  const x = col * TILE
  for (let i = 0; i < 400 && Math.abs(run.hero.x - x) > 2; i++)
    frame(run, [run.hero.x < x ? 'right' : 'left'])
  for (let i = 0; i < 20; i++) frame(run)
}

/** A full-height jump; returns the row her feet land on. */
function jump(run: PlumberRun, toward: ArcadeButton[] = []) {
  frame(run, toward, ['a'])
  for (let i = 0; i < 16; i++) frame(run, [...toward, 'a'])
  for (let i = 0; i < 80 && !run.ground; i++) frame(run, toward)
  for (let i = 0; i < 10; i++) frame(run)
  return Math.round((run.hero.y + HERO_TALL) / TILE)
}

/**
 * The summit Gear: the pilot climbs the cascades, then real jumps scale the
 * two one-way ledges above the top terrace and leap for the Gear. Returns the
 * feet row of each landing.
 */
export function climbLamplightGear(run: PlumberRun) {
  const [low] = LAMPLIGHT_GEAR.ledges
  pilotUntil(run, () => run.hero.x > (low.from + 1) * TILE && run.ground)
  walkTo(run, low.from + 0.9)
  const first = jump(run)
  walkTo(run, low.to + 0.6)
  const second = jump(run, ['right'])
  walkTo(run, LAMPLIGHT_GEAR.gear.col + 0.5)
  const top = jump(run)
  return { first, second, top }
}

/**
 * Rapids Freeze: the pilot reaches the west raft dock, X turns the tap, then
 * she runs the frozen reach on foot, hopping each gull as it starts its dive,
 * to the Pearl on the top dock.
 */
export function crossRapidsFreeze(run: PlumberRun) {
  const { tap, pearl } = LAMPLIGHT_FREEZE
  pilotUntil(run, () => run.hero.x > (tap.col - 2) * TILE && run.ground)
  walkTo(run, tap.col + 0.5)
  frame(run, [], ['x'])
  const seen = new Set<object>()
  let hold = 0
  let iceTicks = 0
  for (let i = 0; i < 3000 && run.mode === 'play'; i++) {
    if (run.hero.x > (pearl.col + 1) * TILE) break
    const held: ArcadeButton[] = ['right']
    const pressed: ArcadeButton[] = []
    const diver = run.foes.find(
      (foe) => foe.state === 'swoop' && !seen.has(foe),
    )
    if (diver) {
      seen.add(diver)
      pressed.push('a')
      hold = 14
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
    const feetRow = Math.floor((run.hero.y + HERO_TALL + 2) / TILE)
    const col = Math.floor(run.hero.x / TILE)
    if (run.ground && run.solidAt(col, feetRow) === SOLID_ICE) iceTicks++
  }
  return { iceTicks }
}

/**
 * Real Gurgle controls for the rapids: from the top dock she walks to Gurgle
 * (in his barrel, or waiting at the checkpoint after a death), mounts with
 * Down+X, swims each pool against the current, launches from the waterline
 * at the weir and spout-hops over it, and on the spillway slurps each cork
 * crab ahead with X. Returns false until she reaches the top dock.
 */
export function gurgleRapidsController(run: PlumberRun) {
  const { barrel } = LAMPLIGHT_GURGLE_RAPIDS
  const pools = [
    ...LAMPLIGHT_GURGLE_RAPIDS.pools,
    ...LAMPLIGHT_WEIR_STAIR.pools,
  ]
  const weirs = [
    ...LAMPLIGHT_GURGLE_RAPIDS.weirs,
    ...LAMPLIGHT_WEIR_STAIR.weirs,
  ]
  const stats = {
    caughtUp: false,
    hatched: false,
    launches: 0,
    spoutHops: 0,
    slurped: 0,
    swamTicks: 0,
  }
  let airborne = false
  let tall = true
  let leftBehind = false
  function step(): boolean {
    const gurgle = run.gurgle
    if (!gurgle || run.hero.x < (barrel.col - 3) * TILE) return false
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    const feet = run.hero.y + HERO_TALL
    if (gurgle.state !== 'mounted') {
      // Walk to him, then mount; a puddled Gurgle re-forms while she waits.
      // One left far behind catches up at the dock checkpoint.
      const behind = gurgle.x < (barrel.col - 3) * TILE
      const target = behind
        ? (LAMPLIGHT_GURGLE_RAPIDS.checkpoint.col + 0.5) * TILE
        : gurgle.x
      if (behind) leftBehind = true
      else if (leftBehind) stats.caughtUp = true
      if (Math.abs(run.hero.x - target) > 2)
        held.push(run.hero.x < target ? 'right' : 'left')
      else if (gurgle.state === 'parked' && run.ground) {
        held.push('down')
        pressed.push('x')
        if (run.rainBarrel && !run.rainBarrel.hatched) stats.hatched = true
      }
      frame(run, held, pressed)
      return true
    }
    held.push('right')
    const col = run.hero.x / TILE
    const pool = pools.find(
      (water) => col >= water.from - 0.5 && col <= water.to + 1,
    )
    const afloat = pool && Math.abs(feet - pool.surface * TILE) <= 3
    if (afloat) stats.swamTicks++
    if (pool && afloat && col > pool.to - 1.5) {
      pressed.push('a')
      airborne = true
      // A low weir (two rows) takes a launch alone; a tall one a spout hop.
      const weir = weirs.find((step) => step.from === pool.to + 1)
      tall = !weir || pool.surface - weir.floor > 2
      stats.launches++
    } else if (
      airborne &&
      tall &&
      !run.ground &&
      run.hero.vy > -0.5 &&
      gurgle.water &&
      !gurgle.hopped
    ) {
      pressed.push('a')
    }
    if (airborne) held.push('a')
    // Landing on a crest or splashing into the next pool ends the leap.
    if (run.ground || (afloat && !pressed.length)) airborne = false
    const crab = run.foes.find(
      (foe) =>
        foe.kind === 'cork-crab' &&
        !foe.fade &&
        foe.state !== 'gone' &&
        foe.x > run.hero.x &&
        foe.x - run.hero.x <= 40 &&
        Math.abs(foe.y - feet) <= 20,
    )
    if (crab && run.ground && !pressed.length) {
      held.length = 0
      pressed.push('x')
      stats.slurped++
    }
    const hopped = gurgle.hopped
    frame(run, held, pressed)
    if (!hopped && gurgle.hopped) stats.spoutHops++
    return true
  }
  return Object.assign(step, { stats })
}

/** The lamp gantries over whichever raft leg a raft waits at, if any. */
function gantriesFor(raftX: number): readonly number[] {
  const leg = LAMPLIGHT_UPPER.legs.find((reach) => reach.from * TILE === raftX)
  return leg?.spans ?? []
}

/**
 * Real raft controls for every driftwood reach: she boards, keeps to the
 * middle of the deck, hops each glass gull as it starts its dive, and at each
 * lamp gantry jumps up onto it, waits while the raft slides beneath and drops
 * back aboard once it is clear. Ashore at the far dock she walks off and
 * hands back to the pilot. Returns false while no raft is in play.
 */
export function lamplightRaftController(run: PlumberRun) {
  const seen = new Set<object>()
  let hold = 0
  const stats = { gantries: 0, gullHops: 0 }
  let perch: number | null = null
  const landed = new Set<number>()
  function step(): boolean {
    const state = run.raftRide
    if (!state || run.hero.x < state.raft.baseX - 4 * TILE) return false
    const raft = state.raft
    const docked = state.endX + raft.w
    if (run.hero.x > docked + TILE) return false
    const mid = raft.x + raft.w / 2
    const ashore = state.launched && raft.x >= state.endX
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    const aboard = run.riding === raft
    const feet = run.hero.y + HERO_TALL
    // The next gantry ahead of her on this leg.
    const gantry = gantriesFor(raft.baseX).find(
      (col) => (col + 2) * TILE > run.hero.x - 2,
    )
    const left = gantry === undefined ? Infinity : gantry * TILE
    const right = left + 2 * TILE
    const onGantry =
      gantry !== undefined &&
      run.ground &&
      !aboard &&
      run.hero.x > left - 8 &&
      run.hero.x < right + 8 &&
      feet < raft.y - 8
    if (onGantry && !landed.has(left)) {
      perch = gantry
      landed.add(left)
      stats.gantries++
    }
    if (perch !== null && perch !== gantry) perch = null
    if (ashore) held.push('right')
    else if (perch !== null && onGantry) {
      // Wait on the gantry until the raft is out from under it, then drop.
      const target = mid > right + 4 ? right + TILE : (left + right) / 2
      if (Math.abs(run.hero.x - target) > 3)
        held.push(run.hero.x < target ? 'right' : 'left')
    } else if (aboard && left - (run.hero.x + 9) < 12 && run.hero.x < left) {
      // The gantry is at her face: jump up onto it.
      pressed.push('a')
      hold = 7
      perch = gantry ?? null
    } else if (perch !== null && !run.ground) {
      // In the air between deck and gantry, steer for whichever comes next.
      const target =
        feet < raft.y - 20 && mid < right ? (left + right) / 2 : mid
      if (Math.abs(run.hero.x - target) > 3)
        held.push(run.hero.x < target ? 'right' : 'left')
    } else if (run.hero.x < mid - 4) held.push('right')
    else if (run.hero.x > mid + 4 && (aboard || !run.ground)) held.push('left')
    const diver = run.foes.find(
      (foe) => foe.state === 'swoop' && !seen.has(foe),
    )
    if (diver && !ashore && !pressed.length && run.ground) {
      seen.add(diver)
      pressed.push('a')
      hold = 14
      stats.gullHops++
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
    return true
  }
  return Object.assign(step, { stats })
}

/** The flume's posts and exit walls in order: what she launches over. */
const FLUME_WALLS = [
  ...[...LAMPLIGHT_FLUME.turning, ...LAMPLIGHT_FLUME.slalom]
    .filter((segment) => segment.kind === 'post')
    .map((post) => ({ from: post.from, top: post.top })),
  { from: LAMPLIGHT_FLUME.bank.from, top: LAMPLIGHT_FLUME.bank.floor },
  { from: LAMPLIGHT_GOAL.bank.from, top: LAMPLIGHT_GOAL.bank.floor },
].sort((a, b) => a.from - b.from)
/** Gurgle's stroke plus the downstream current, in pixels per tick. */
const FLUME_SPEED = 3.2 + LAMPLIGHT_FLUME.downstream

/**
 * Real Gurgle controls for the Lamplight Flume. She reads the switching
 * current's clock from its streaks: from shelter (the bank, or a post's east
 * face) she sets off only when the current has just turned downstream with
 * time to reach the next post, swims under each culvert, launches over each
 * low post and adds a spout hop over each tall one, then waits out the
 * upstream sweep in the lee of the post. After a death she walks back to
 * Gurgle at the checkpoint and mounts him again.
 */
export function flumeController(run: PlumberRun) {
  const stats = { launches: 0, spoutHops: 0, waits: 0 }
  let committed = false
  let airborne = false
  let waiting = false
  let tall = false
  function step(): boolean {
    const gurgle = run.gurgle
    const start = LAMPLIGHT_FLUME.turning[0]!.from
    if (!gurgle || run.hero.x < (start - 4) * TILE) return false
    if (run.hero.x > (LAMPLIGHT_GOAL.bank.from + 1) * TILE && run.ground) {
      frame(run, ['right'])
      return true
    }
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    if (gurgle.state !== 'mounted') {
      committed = false
      airborne = false
      if (Math.abs(run.hero.x - gurgle.x) > 2)
        held.push(run.hero.x < gurgle.x ? 'right' : 'left')
      else if (gurgle.state === 'parked' && run.ground) {
        held.push('down')
        pressed.push('x')
      }
      frame(run, held, pressed)
      return true
    }
    const col = run.hero.x / TILE
    const wall = FLUME_WALLS.find((post) => post.from > col - 0.4)
    const feet = run.hero.y + HERO_TALL
    const waterline = LAMPLIGHT_FLUME.surface * TILE
    const afloat = !run.ground && Math.abs(feet - waterline) <= 3
    // From the bank she reads the water just ahead of her.
    const probe = afloat ? run.hero.x : run.hero.x + 4 * TILE
    const probeY = waterline - HERO_TALL / 2
    const nextPush = run.seaCurrentAt(probe, probeY)
    const switchIn = run.seaCurrentSwitchIn(probe, probeY)
    const falls = LAMPLIGHT_FLUME.falls
    const atFalls = run.ground && col > falls.from - 1.6 && col < falls.from
    if (airborne) {
      held.push('right', 'a')
      if (
        !run.ground &&
        run.hero.vy > -0.5 &&
        gurgle.water &&
        !gurgle.hopped &&
        tall
      ) {
        pressed.push('a')
        stats.spoutHops++
      }
      frame(run, held, pressed)
      if (run.ground || (!run.ground && run.hero.vy >= 0 && afloatNow()))
        airborne = false
      return true
    }
    if (wall && afloat && col > wall.from - 1.3) {
      // At the post: launch from the waterline.
      held.push('right', 'a')
      pressed.push('a')
      airborne = true
      committed = false
      tall = wall.top < LAMPLIGHT_FLUME.surface - 2
      stats.launches++
      frame(run, held, pressed)
      return true
    }
    const sheltered = afloat || atFalls || run.ground
    if (!committed && wall && sheltered && nextPush !== 0) {
      const distance = (wall.from - col) * TILE
      const need = distance / FLUME_SPEED + (atFalls ? 40 : 24)
      if (nextPush > 0 && switchIn >= need) committed = true
      else {
        if (!waiting) stats.waits++
        waiting = true
        frame(run, [], [])
        return true
      }
    }
    waiting = false
    held.push('right')
    if (atFalls && committed) {
      pressed.push('a')
      held.push('a')
      airborne = true
    }
    frame(run, held, pressed)
    return true
  }
  function afloatNow() {
    const feet = run.hero.y + HERO_TALL
    return Math.abs(feet - LAMPLIGHT_FLUME.surface * TILE) <= 3
  }
  return Object.assign(step, { stats })
}

/** Pilot and raft controls up to the barrel dock, a few tiles short of Gurgle. */
export function driveToTopDock(run: PlumberRun, limit = 60000) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  const raft = lamplightRaftController(run)
  const dock = (LAMPLIGHT_GURGLE_RAPIDS.barrel.col - 4) * TILE
  for (let i = 0; i < limit && run.mode === 'play'; i++) {
    if (run.hero.x >= dock) break
    if (!raft()) run.update(pilot.pilotInput())
  }
}

/** Where each section of the main route starts, for the split report. */
export const LAMPLIGHT_SECTIONS: readonly [string, number][] = [
  ['cascades', 0],
  ['pier room', 70],
  ['raft reach', 141],
  ['wharf', LAMPLIGHT_UPPER.checkpoint.col],
  ['gantry leg', LAMPLIGHT_UPPER.legs[0].dock - 4],
  ['eddy room', LAMPLIGHT_UPPER.legs[0].to + 1],
  ['rookery leg', LAMPLIGHT_UPPER.legs[1].dock - 4],
  ['Lantern Terraces', LAMPLIGHT_UPPER.legs[1].to + 1],
  ['barrel dock', LAMPLIGHT_GURGLE_RAPIDS.barrel.col - 8],
  ['Gurgle rapids', LAMPLIGHT_GURGLE_RAPIDS.pools[0].from],
  ['spillway', LAMPLIGHT_GURGLE_RAPIDS.weirs[2].to + 1],
  ['Weir Stair', LAMPLIGHT_WEIR_STAIR.pools[0]!.from],
  ['Turning Pool', LAMPLIGHT_FLUME.turning[0]!.from - 4],
  ['slalom Test', LAMPLIGHT_FLUME.bank.from],
  ['goal bank', LAMPLIGHT_GOAL.bank.from],
]

// Upstream Sky sky-1 Lamplight Rapids: the predictive pilot climbs the
// cascades and crosses the pier rooms with live physics (currents, sinking
// decks, minnows), real raft controls ride every driftwood reach under the
// diving gulls and over the lamp gantries, real Gurgle controls climb the
// rapids, and real flume controls read the switching current through the
// Turning Pool and the slalom Test to the goal. Returns per-section splits
// (seconds from the start to each section's first column). With `until`, it
// hands back control as soon as that holds.
export function driveLamplightMainRoute(
  run: PlumberRun,
  { limit = 60000, until }: { limit?: number; until?: () => boolean } = {},
) {
  const pilot = run as unknown as { pilotInput(): InputFrame }
  const raft = lamplightRaftController(run)
  const rapids = gurgleRapidsController(run)
  const flume = flumeController(run)
  const start = run.tick
  const reached = new Map<string, number>()
  let rodeRaft = false
  let sankPier = false
  const rafts = new Set<object>()
  for (let i = 0; i < limit; i++) {
    if (run.mode === 'clear' || run.mode === 'over') break
    if (run.mode !== 'play') {
      run.update(emptyInput())
      continue
    }
    if (until?.()) break
    const col = run.hero.x / TILE
    for (const [name, from] of LAMPLIGHT_SECTIONS)
      if (col >= from && !reached.has(name)) reached.set(name, run.tick - start)
    const deck = run.riding
    if (deck?.kind === 'pier' && deck.y > deck.baseY) sankPier = true
    if (deck && deck === run.raftRide?.raft && run.raftRide.launched) {
      rodeRaft = true
      rafts.add(deck)
    }
    if (!flume() && !rapids() && !raft()) run.update(pilot.pilotInput())
  }
  reached.set('clear', run.tick - start)
  const splits = [...reached].map(([name, ticks]) => ({
    name,
    seconds: Math.round(ticks / 6) / 10,
  }))
  return {
    rodeRaft,
    rafts: rafts.size,
    sankPier,
    splits,
    ...raft.stats,
    ...rapids.stats,
    flume: flume.stats,
  }
}
