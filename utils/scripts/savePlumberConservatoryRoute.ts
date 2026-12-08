import {
  BARON_ARENA,
  CONSERVATORY_FERN_WING,
  CONSERVATORY_GREENHOUSE,
  CONSERVATORY_ORCHID_GALLERY,
  CONSERVATORY_PALM_HOUSE,
  CONSERVATORY_SLUICE,
  TILE,
} from '../arcade/games/savePlumberLevels'
import {
  BARON_SPROUT_TICKS,
  HERO_TALL,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'

type Platform = PlumberRun['platforms'][number]
type Ledge = { from: number; to: number; row: number }
type Foothold = Platform | Ledge

const isLedge = (hold: Foothold): hold is Ledge => 'row' in hold

function press(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of [...held, ...pressed]) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}

const feetOf = (run: PlumberRun) => run.hero.y + HERO_TALL

/**
 * The planter climbs in order, as footholds: ledges by their columns and
 * row, planters by their platform. Each run starts on a ledge.
 */
export function conservatoryClimbs(run: PlumberRun): Foothold[][] {
  const planterAt = (col: number) =>
    run.platforms.find(
      (p) => p.kind === 'planter' && Math.round(p.baseX / TILE) === col,
    )!
  const planters = (defs: readonly { col: number }[]) =>
    defs.map((def) => planterAt(def.col))
  const fern = CONSERVATORY_FERN_WING
  const palm = CONSERVATORY_PALM_HOUSE
  const orchid = CONSERVATORY_ORCHID_GALLERY
  const [p1, p2, p3, p4, p5, p6] = planters(palm.planters)
  const q = planters(orchid.planters)
  return [
    [
      fern.ledge,
      ...planters(fern.climb),
      fern.catwalk,
      ...planters(fern.span),
      fern.landing,
    ],
    [
      { from: palm.left, to: palm.bed.from - 1, row: palm.floor },
      p1!,
      p2!,
      palm.crowns[0],
      p3!,
      p4!,
      p5!,
      palm.crowns[1],
      p6!,
      { from: palm.dais.from, to: palm.dais.to, row: palm.dais.top },
    ],
    [
      orchid.sill,
      ...q.slice(0, 6),
      orchid.bench,
      ...q.slice(6, 12),
      orchid.perch,
      ...q.slice(12),
      { from: orchid.shore.from, to: orchid.shore.from + 6, row: 15 },
    ],
  ]
}

/**
 * Real-input planter climbing. Standing on one foothold, she waits at its
 * east end until the pilot's own jump prediction lands on the next one (the
 * planters swing, so that is a matter of timing), then jumps with A held for
 * that long and Right held until she lands. A wrench swing clears a foe in
 * her way on a ledge. Returns a step function: false when she is not on a
 * climb, so another controller can drive.
 */
export function planterController(run: PlumberRun) {
  // A death reloads the stage and its platforms; rebuild the climbs then.
  let climbs = conservatoryClimbs(run)
  const stale = () => !run.platforms.includes(climbs[0]![1] as Platform)
  const pilot = run as unknown as {
    simulateJump(
      hold: number,
      right: boolean,
    ): { x: number; feet: number } | null
  }
  const stats = { jumps: 0, rides: new Set<Platform>(), waits: 0 }
  let airborne: { hold: number; tick: number } | null = null
  const span = (hold: Foothold) =>
    isLedge(hold)
      ? {
          left: hold.from * TILE,
          right: (hold.to + 1) * TILE,
          top: hold.row * TILE,
        }
      : { left: hold.x, right: hold.x + hold.w, top: hold.y }
  const standingOn = (hold: Foothold) => {
    if (!run.ground) return false
    if (!isLedge(hold)) return run.riding === hold
    const { left, right, top } = span(hold)
    return (
      !run.riding &&
      Math.abs(feetOf(run) - top) < 2 &&
      run.hero.x >= left - 8 &&
      run.hero.x <= right + 8
    )
  }
  const lands = (target: Foothold, land: { x: number; feet: number }) => {
    if (isLedge(target)) {
      const { left, right, top } = span(target)
      return land.feet === top && land.x > left + 4 && land.x < right - 4
    }
    return (
      Math.abs(land.feet - target.baseY) < 10 &&
      land.x > target.baseX - 30 &&
      land.x < target.baseX + target.w + 30
    )
  }
  function step(): boolean {
    if (run.mode !== 'play') return false
    if (stale()) {
      climbs = conservatoryClimbs(run)
      airborne = null
    }
    if (airborne) {
      const held: ArcadeButton[] = ['right']
      if (run.tick - airborne.tick < airborne.hold) held.push('a')
      press(run, held)
      // Passing up through a one-way planter can flag ground for a frame;
      // the jump is over once she stands, falling or still, after takeoff.
      if (run.ground && run.hero.vy >= 0 && run.tick - airborne.tick > 3)
        airborne = null
      if (run.mode !== 'play') airborne = null
      return true
    }
    for (const climb of climbs) {
      const index = climb.findIndex(standingOn)
      if (index < 0 || index === climb.length - 1) continue
      const here = climb[index]!
      const next = climb[index + 1]!
      if (!isLedge(here)) stats.rides.add(here)
      const { right } = span(here)
      const foe = run.foes.find(
        (f) =>
          f.state !== 'gone' &&
          !f.fade &&
          f.state !== 'flat' &&
          f.x > run.hero.x - 8 &&
          f.x - run.hero.x < 48 &&
          Math.abs(f.y - feetOf(run)) < 24,
      )
      if (foe && !run.cooldown) {
        if (run.facing < 0) press(run, ['right'])
        else press(run, [], ['x'])
        return true
      }
      for (const hold of [16, 12, 8, 4]) {
        const land = pilot.simulateJump(hold, true)
        if (land && lands(next, land)) {
          stats.jumps++
          airborne = { hold, tick: run.tick }
          press(run, ['right', 'a'], ['a'])
          return true
        }
      }
      // Not yet: wait at the east end of this foothold for a better swing.
      stats.waits++
      const spot = right - 14
      if (run.hero.x < spot - 3) press(run, ['right'])
      else if (run.hero.x > spot + 3) press(run, ['left'])
      else press(run)
      return true
    }
    return false
  }
  return Object.assign(step, { stats })
}

/**
 * The Overripe Baron, by real input. Phase one: keep clear of him, hop each
 * slam wave and swing the wrench while he recovers. Phase two: once the
 * sprouts stand, climb a low leaf and a high leaf and wait at its east end;
 * he slams down beneath her and the juice floods the floor, and when it
 * drains she steps off the leaf onto his head. Phase three: wait beside the
 * stem; when he lumbers close, jump on him and steer the bounce to the stem.
 */
export function baronController(run: PlumberRun) {
  const arena = BARON_ARENA
  const floor = arena.floorRow * TILE
  const stemX = (arena.stem.col + 0.5) * TILE
  const westWall = (arena.gate + 2) * TILE
  const stats = {
    phases: new Set<number>(),
    wrenchHits: 0,
    leafStomps: 0,
    bounces: 0,
    juiceTicks: 0,
    juiceOnLeaf: 0,
    juiceOnFloor: 0,
    seedsHopped: 0,
    plucked: false,
    bounceApex: Infinity,
  }
  let jumpHold = 0
  let wasJuice = false
  let burstTarget: number | null = null
  const lowLeaf = (spot: number) => ({
    left: (arena.sprouts[spot]! - 3) * TILE,
    right: (arena.sprouts[spot]! - 1) * TILE,
    top: arena.lowLeaf * TILE,
  })
  const highLeaf = (spot: number) => ({
    left: (arena.sprouts[spot]! - 1) * TILE,
    right: (arena.sprouts[spot]! + 2) * TILE,
    top: arena.highLeaf * TILE,
  })
  const away = (boss: { x: number }, gap: number) =>
    boss.x - gap < westWall ? boss.x + gap : boss.x - gap
  function step(): boolean {
    const boss = run.boss
    if (run.mode !== 'play' || !boss || !run.locked) return false
    const hero = run.hero
    const input = emptyInput()
    const feet = feetOf(run)
    const phase = run.baronPhase
    if (phase >= 1) stats.phases.add(phase)
    if (run.baronJuice > 0) {
      stats.juiceTicks++
      if (!wasJuice) wasJuice = true
      if (run.ground && feet < floor - 4) stats.juiceOnLeaf++
      else if (run.ground) stats.juiceOnFloor++
    } else wasJuice = false
    let target: number
    let jump = false
    const swing = (dx: number) => {
      // Face him, then swing: the wrench reaches about 46 px.
      const face = dx > 0 ? 'right' : 'left'
      if (run.facing > 0 === (face === 'right')) {
        input.pressed.x = true
        stats.wrenchHits++
      } else input.held[face] = true
    }
    const waveAhead = run.waves.some(
      (w) => Math.abs(w.x - hero.x) < 48 && Math.sign(hero.x - w.x) === w.dir,
    )
    const seedAhead = run.baronSeeds.some(
      (s) => Math.abs(s.x - hero.x) < 40 && s.vy > 0 && s.y > hero.y - 40,
    )
    if (boss.hp <= 0 || boss.state === 'hurt') {
      // Reeling: stand clear of him and of where seeds land (the sprout
      // spots), between two spots if she can.
      const spots = arena.sprouts.map((c) => (c + 0.5) * TILE)
      const gaps = [
        spots[0]! - 3 * TILE,
        (spots[0]! + spots[1]!) / 2,
        (spots[1]! + spots[2]!) / 2,
        spots[2]! + 3 * TILE,
      ].filter((x) => Math.abs(x - boss.x) >= 64 && x > westWall)
      target = gaps.length
        ? gaps.reduce((a, b) =>
            Math.abs(a - hero.x) <= Math.abs(b - hero.x) ? a : b,
          )
        : away(boss, 90)
    } else if (phase <= 1) {
      const dx = boss.x - hero.x
      if (boss.state === 'recover') {
        target = boss.x - Math.sign(dx || 1) * 40
        if (
          Math.abs(dx) >= 24 &&
          Math.abs(dx) <= 44 &&
          !run.cooldown &&
          run.ground
        ) {
          swing(dx)
          run.update(input)
          return true
        }
      } else target = away(boss, 130)
      if (waveAhead && run.ground) jump = true
    } else if (phase === 2) {
      const ready = run.baronSprouts
        .map((ticks, spot) => ({ ticks, spot }))
        .filter((g) => g.ticks > BARON_SPROUT_TICKS)
      const dx = boss.x - hero.x
      const onHigh = ready.find((g) => {
        const leaf = highLeaf(g.spot)
        return (
          run.ground &&
          Math.abs(feet - leaf.top) < 2 &&
          hero.x + 9 > leaf.left &&
          hero.x - 9 < leaf.right
        )
      })
      const onLow = ready.find((g) => {
        const leaf = lowLeaf(g.spot)
        return (
          run.ground &&
          Math.abs(feet - leaf.top) < 2 &&
          hero.x + 9 > leaf.left &&
          hero.x - 9 < leaf.right
        )
      })
      if (onHigh) {
        const leaf = highLeaf(onHigh.spot)
        target = leaf.right - 3
        // The juice has drained and he sits stunned beneath her: step off.
        if (
          boss.state === 'recover' &&
          run.baronJuice === 0 &&
          boss.x > leaf.right - 30 &&
          boss.x < leaf.right + 20
        )
          target = leaf.right + 16
      } else if (
        !run.ground &&
        feet < floor - 20 &&
        boss.state === 'recover' &&
        run.baronJuice === 0
      )
        target = boss.x
      else if (
        run.ground &&
        feet > floor - 2 &&
        boss.state === 'recover' &&
        run.baronJuice === 0 &&
        Math.abs(dx) <= 44 &&
        Math.abs(dx) >= 24 &&
        !run.cooldown
      ) {
        swing(dx)
        run.update(input)
        return true
      } else if (onLow) {
        const leaf = highLeaf(onLow.spot)
        target = leaf.left + 4
        if (hero.x > leaf.left - 4) jump = true
      } else if (ready.length) {
        const best = [...ready].sort(
          (a, b) =>
            Math.abs(lowLeaf(a.spot).left - hero.x) -
            Math.abs(lowLeaf(b.spot).left - hero.x),
        )[0]!
        const leaf = lowLeaf(best.spot)
        const high = highLeaf(best.spot)
        if (!run.ground && feet < leaf.top - 8) target = high.left + 12
        else if (!run.ground && feet < leaf.top)
          target = (leaf.left + leaf.right) / 2
        else {
          target = leaf.left + 8
          if (Math.abs(hero.x - target) < 6) jump = true
        }
      } else target = away(boss, 120)
      if ((seedAhead || waveAhead) && run.ground && feet > floor - 2) {
        jump = true
        stats.seedsHopped++
      }
    } else {
      // Phase three: he is too soft to squash, and the bounce off him only
      // reaches the stem if he lies under it. Wait by the stem so his slam
      // aims there; when he leaps, run clear of where he will land (or, if he
      // stands between her and the stem, run under him while he is high);
      // then jump on him while he recovers and steer the bounce to the stem.
      const dx = boss.x - hero.x
      const side = hero.x < boss.x ? -1 : 1
      const stemSide = stemX < boss.x ? -1 : 1
      const eastWall = (run.stage.cols - 3) * TILE
      if (boss.state !== 'burst') burstTarget = null
      const crown = boss.y - 66
      if (run.sprung || hero.vy < -9) target = stemX
      else if (!run.ground) {
        // Up past his crown first, then come down on it; but if he lies far
        // from the stem, come down by the stem instead and draw him over.
        const near = Math.abs(boss.x - stemX) <= 72
        if (hero.vy < 0 && feet > crown - 4 && !stats.bounces) target = hero.x
        else target = near || !stats.bounces ? boss.x : stemX
      } else if (boss.state !== 'burst' && Math.abs(dx) < 56) {
        // Close enough: bounce off him (a stomp only bounces her now).
        target = hero.x
        if (!waveAhead) jump = true
      } else if (boss.state === 'recover') target = boss.x
      else if (boss.state === 'burst') {
        if (burstTarget === null) {
          const crossing = side !== stemSide && Math.abs(stemX - boss.x) > 30
          const room = side > 0 ? eastWall - hero.x : hero.x - westWall
          burstTarget =
            crossing || room < 96 ? boss.x - side * 100 : hero.x + side * 88
        }
        target = burstTarget
      } else if (side !== stemSide && Math.abs(stemX - boss.x) > 30)
        target = boss.x + side * 90
      else {
        target = stemX
        if (Math.abs(target - boss.x) < 64) target = boss.x + side * 64
      }
      if (waveAhead && run.ground) jump = true
    }
    if (hero.x < target - 2) input.held.right = true
    else if (hero.x > target + 2) input.held.left = true
    if (jump && run.ground && jumpHold === 0) {
      input.pressed.a = true
      jumpHold = 16
    }
    if (jumpHold > 0) {
      input.held.a = true
      jumpHold--
    }
    if (run.ground && !input.pressed.a) jumpHold = 0
    const beforeVy = hero.vy
    const hpBefore = boss.hp
    run.update(input)
    if (phase === 3 && beforeVy > 0 && hero.vy < -10) stats.bounces++
    if (phase === 3 && stats.bounces)
      stats.bounceApex = Math.min(stats.bounceApex, hero.y)
    if (boss.hp < hpBefore) {
      if (phase === 2 && !input.pressed.x) stats.leafStomps++
      if (phase === 3) stats.plucked = true
    }
    return true
  }
  return Object.assign(step, { stats })
}

/**
 * The irrigation sluice, by real input: up onto the potting shelf from its
 * west end, X to lift the springfruit, off the shelf and east along the walk,
 * then Down+X to set the fruit on the scale plate so the gate lifts. Returns
 * false when the sluice is open or she is not at it.
 */
export function sluiceController(run: PlumberRun) {
  const sluice = CONSERVATORY_SLUICE
  const shelf = {
    left: sluice.shelf.from * TILE,
    right: (sluice.shelf.to + 1) * TILE,
    top: sluice.shelf.row * TILE,
  }
  const plateX = (sluice.plate.col + 0.5) * TILE
  const gateX = sluice.gate.col * TILE
  const walkFeet = (sluice.plate.row + 1) * TILE
  const stats = { lifted: false, setOnPlate: false, opened: false }
  let jumpHold = 0
  function step(): boolean {
    // A death reloads the stage and its fruit, so find it afresh each frame.
    const fruit =
      run.heldFruit ??
      run.fruits.find(
        (f) => f.x > shelf.left - 6 * TILE && f.x < gateX && f.y > 6 * TILE,
      )
    if (run.mode !== 'play' || !fruit || run.sluiceOpen) {
      if (run.sluiceOpen) stats.opened = true
      return false
    }
    const hero = run.hero
    if (hero.x < shelf.left - 6 * TILE || hero.x > gateX) return false
    const input = emptyInput()
    const feet = feetOf(run)
    let target = hero.x
    let jump = false
    if (run.heldFruit === fruit) {
      // Carry it east and set it down just short of the plate.
      target = plateX - 12
      if (
        run.ground &&
        Math.abs(feet - walkFeet) < 2 &&
        Math.abs(hero.x - target) < 3
      ) {
        if (run.facing < 0) input.held.right = true
        else {
          input.held.down = true
          input.pressed.x = true
          stats.setOnPlate = true
        }
        run.update(input)
        return true
      }
    } else if (fruit.state === 'resting' && Math.abs(fruit.y - shelf.top) < 4) {
      const onShelf = run.ground && Math.abs(feet - shelf.top) < 2
      if (onShelf) {
        // Face the fruit from the shelf's west end and lift it.
        target = fruit.x - 14
        if (Math.abs(hero.x - target) < 3) {
          if (run.facing < 0) input.held.right = true
          else {
            input.pressed.x = true
            stats.lifted = true
          }
          run.update(input)
          return true
        }
      } else if (!run.ground) target = shelf.left + 10
      else {
        target = shelf.left - 2 * TILE
        if (Math.abs(hero.x - target) < 4) jump = true
      }
    } else if (fruit.state === 'resting') {
      // Knocked to the walk: lift it where it lies.
      target = fruit.x - 14
      if (run.ground && Math.abs(hero.x - target) < 3) {
        if (run.facing < 0) input.held.right = true
        else input.pressed.x = true
        run.update(input)
        return true
      }
    }
    if (hero.x < target - 2) input.held.right = true
    else if (hero.x > target + 2) input.held.left = true
    if (jump && run.ground && jumpHold === 0) {
      input.pressed.a = true
      jumpHold = 12
    }
    if (jumpHold > 0) {
      input.held.a = true
      jumpHold--
    }
    run.update(input)
    return true
  }
  return Object.assign(step, { stats })
}

/**
 * The pilot's buttons, plus a wrench swing at a spring hare that hops into
 * reach ahead of her: the pilot plans jumps, not hare fights.
 */
export function guardedPilotInput(run: PlumberRun): InputFrame {
  const input = (run as unknown as { pilotInput(): InputFrame }).pilotInput()
  const hero = run.hero
  const hare = run.foes.find(
    (foe) =>
      foe.kind === 'spring-hare' &&
      foe.state !== 'gone' &&
      foe.state !== 'stunned' &&
      !foe.fade &&
      foe.x - hero.x > 4 &&
      foe.x - hero.x < 44 &&
      foe.y > hero.y - 4 &&
      foe.y < hero.y + HERO_TALL + 20,
  )
  if (hare && !run.cooldown && run.facing > 0 && !run.heldFruit)
    input.pressed.x = true
  return input
}

/**
 * The whole course from wherever she stands: the predictive pilot supplies
 * buttons on the Gen-1 spine, the planter controller climbs the three
 * glasshouse runs, and the Baron controller fights the boss. Live physics,
 * foes, deaths and checkpoints all stay on.
 */
export function driveConservatoryMainRoute(run: PlumberRun, limit = 60 * 600) {
  const planters = planterController(run)
  const sluice = sluiceController(run)
  const baron = baronController(run)
  for (let i = 0; i < limit; i++) {
    if (run.mode === 'clear' || run.mode === 'over' || run.mode === 'victory')
      break
    if (run.mode !== 'play') {
      run.update(emptyInput())
      continue
    }
    if (baron()) continue
    if (sluice()) continue
    if (planters()) continue
    run.update(guardedPilotInput(run))
  }
  return { planters: planters.stats, sluice: sluice.stats, baron: baron.stats }
}

/** Buttons for one frame. */
export function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  press(run, held, pressed)
}

/** A live spring hare in wrench reach on the side she faces. */
function hareInReach(run: PlumberRun) {
  const hero = run.hero
  return run.foes.some(
    (foe) =>
      foe.kind === 'spring-hare' &&
      foe.state !== 'gone' &&
      foe.state !== 'stunned' &&
      !foe.fade &&
      (foe.x - hero.x) * run.facing > 4 &&
      (foe.x - hero.x) * run.facing < 44 &&
      foe.y > hero.y - 4 &&
      foe.y < hero.y + HERO_TALL + 20,
  )
}

/**
 * Walk (left or right) until her center is over `col`, then settle; a
 * spring hare that hops into reach ahead gets the wrench.
 */
export function walkTo(run: PlumberRun, col: number, limit = 600) {
  const x = (col + 0.5) * TILE
  for (let i = 0; i < limit && Math.abs(run.hero.x - x) > 3; i++) {
    const swing = !run.cooldown && !run.heldFruit && hareInReach(run)
    press(run, [run.hero.x < x ? 'right' : 'left'], swing ? ['x'] : [])
  }
  for (let i = 0; i < 6; i++) press(run)
  return Math.abs(run.hero.x - x) <= 3
}

/**
 * One jump: A held for `hold` frames, steering by `steer` each frame (its
 * buttons are added to A), until she stands again. Returns the frames used.
 */
export function jump(
  run: PlumberRun,
  hold: number,
  steer: (frame: number) => ArcadeButton[] = () => [],
  limit = 150,
) {
  for (let i = 0; i < limit; i++) {
    const held = steer(i)
    if (i < hold) held.push('a')
    press(run, held, i === 0 ? ['a'] : [])
    if (i > 1 && (run.ground || run.climbing || run.mode !== 'play'))
      return i + 1
  }
  return limit
}

/** Steer toward the center of `col` (a little lead for her speed). */
export const toward =
  (run: PlumberRun, col: number, after = 0) =>
  (frame: number): ArcadeButton[] => {
    if (frame < after) return []
    const error = (col + 0.5) * TILE - run.hero.x - run.hero.vx * 5
    return error > 3 ? ['right'] : error < -3 ? ['left'] : []
  }

/**
 * Run the main route by its input drivers until `until` holds (or the
 * frame budget runs out). Returns whether it held.
 */
export function driveUntil(
  run: PlumberRun,
  until: () => boolean,
  limit = 60 * 300,
) {
  const planters = planterController(run)
  const sluice = sluiceController(run)
  for (let i = 0; i < limit && !until(); i++) {
    if (run.mode !== 'play') {
      press(run)
      continue
    }
    if (sluice()) continue
    if (planters()) continue
    run.update(guardedPilotInput(run))
  }
  return until()
}

/**
 * The Greenhouse Spin, by real input from the stage start: down the pipe at
 * the start into the square glass room, X at the tap; the room turns a
 * quarter (she is held still for the turn) and its three planters hang still
 * as a stair from the floor. She climbs them to the trellis, now a shelf, and
 * takes the Pearl, which turns the room back; then out by the pipe.
 */
export function driveGreenhouseSpin(run: PlumberRun) {
  const room = CONSERVATORY_GREENHOUSE
  const stats = {
    swungBefore: false,
    turnFrames: 0,
    stairs: [] as { x: number; y: number }[],
    ridden: new Set<Platform>(),
    shelfFeet: Infinity,
    pearl: false,
    returnTurnFrames: 0,
    out: false,
  }
  const planters = run.platforms.filter(
    (p) =>
      p.kind === 'planter' &&
      p.baseX >= room.left * TILE &&
      p.baseX < (room.right + 1) * TILE,
  )
  stats.swungBefore = planters.some(
    (p) => run.platformAt(p, 0).x !== run.platformAt(p, 45).x,
  )
  walkTo(run, room.entry.col)
  press(run, [], ['down'])
  for (let i = 0; i < 10; i++) press(run)
  walkTo(run, room.tap.col)
  press(run, [], ['x'])
  while (run.greenhouseTurn && stats.turnFrames < 120) {
    press(run, ['right'])
    stats.turnFrames++
  }
  stats.stairs = planters.map((p) => ({ x: p.baseX / TILE, y: p.baseY / TILE }))
  for (let i = 0; i < 90 && !run.ground; i++) press(run)
  const ride = () => {
    if (run.riding && planters.includes(run.riding))
      stats.ridden.add(run.riding)
  }
  // Up the stair: a short hop to the low planter, then the next two.
  const [low, mid, high] = room.stairs
  walkTo(run, low.col - 1)
  jump(run, 3, toward(run, low.col + 1))
  ride()
  walkTo(run, low.col + 1)
  jump(run, 6, toward(run, mid.col + 1))
  ride()
  jump(run, 6, toward(run, high.col + 1))
  ride()
  // From the high planter's west end, rise clear of the shelf, then over.
  walkTo(run, high.col)
  const shelfTop = room.shelf.row * TILE
  jump(run, 16, () =>
    feetOf(run) < shelfTop && run.wildwaterActive ? ['right'] : [],
  )
  stats.shelfFeet = Math.min(stats.shelfFeet, feetOf(run))
  // Along the shelf to the Pearl.
  const pearlX = (room.pearl.col + 0.5) * TILE
  for (let i = 0; i < 120 && !run.pearls.has('3-4'); i++)
    press(run, [run.hero.x < pearlX ? 'right' : 'left'])
  stats.pearl = run.pearls.has('3-4')
  while (run.greenhouseTurn && stats.returnTurnFrames < 120) {
    press(run)
    stats.returnTurnFrames++
  }
  // The room turns back with her inside, so she may come to rest on a
  // planter swinging again; step off its west end down to the floor.
  const floorFeet = room.floor * TILE
  for (let i = 0; i < 300 && !(run.ground && feetOf(run) === floorFeet); i++)
    press(run, run.ground ? ['left'] : [])
  walkTo(run, room.exit.col)
  press(run, [], ['down'])
  for (let i = 0; i < 10; i++) press(run)
  stats.out = !run.activePipeRoom
  return stats
}

/**
 * The roof-lantern Gear, by real input once she reaches the palm house
 * floor: up the roof ladder, east along the roof and under the lantern to
 * the potting nook, X to lift the springfruit, back west under the lantern,
 * Down+X to set it beside the lantern, then a jump onto it: the bounce
 * carries her past the lantern's cap, where she steers onto the Gear.
 */
export function driveRoofLanternGear(run: PlumberRun) {
  const palm = CONSERVATORY_PALM_HOUSE
  const roofFeet = palm.roof * TILE
  const stats = {
    plainApexFeet: Infinity,
    climbed: false,
    lifted: false,
    setDown: false,
    sprung: false,
    apexFeet: Infinity,
    gear: false,
  }
  walkTo(run, palm.ladder.col)
  for (let i = 0; i < 400 && !(run.ground && feetOf(run) <= roofFeet); i++)
    press(run, ['up'])
  stats.climbed = run.ground && Math.abs(feetOf(run) - roofFeet) < 1
  // Plain reach first: the best jump from the roof under the lantern.
  walkTo(run, palm.lantern.from - 2)
  jump(run, 16, (frame) => {
    stats.plainApexFeet = Math.min(stats.plainApexFeet, feetOf(run))
    return frame > 8 ? ['right'] : []
  })
  stats.gear ||= run.gears.has('3-4')
  // Fetch the fruit from the nook, under the lantern both ways.
  walkTo(run, palm.fruit.col - 1)
  if (run.facing < 0) press(run, ['right'])
  press(run, [], ['x'])
  stats.lifted = !!run.heldFruit
  walkTo(run, palm.lantern.from - 3)
  if (run.facing < 0) press(run, ['right'])
  press(run, ['down'], ['x'])
  stats.setDown = !run.heldFruit
  for (let i = 0; i < 20; i++) press(run)
  // Back off west, then hop onto the fruit; steer onto the Gear once clear.
  const fruit = run.fruits.find(
    (f) => f.state === 'resting' && Math.abs(f.y - roofFeet) < 4,
  )
  if (!fruit) return stats
  walkTo(run, Math.floor(fruit.x / TILE) - 3)
  const lanternTop = palm.lantern.top * TILE
  jump(
    run,
    16,
    () => {
      stats.sprung ||= run.sprung
      stats.apexFeet = Math.min(stats.apexFeet, feetOf(run))
      if (!run.sprung) {
        const error = fruit.x - run.hero.x - run.hero.vx * 4
        return error > 2 ? ['right'] : error < -2 ? ['left'] : []
      }
      return feetOf(run) < lanternTop ? toward(run, palm.gear.col)(0) : []
    },
    240,
  )
  for (let i = 0; i < 20; i++) press(run)
  stats.gear = run.gears.has('3-4')
  return stats
}
