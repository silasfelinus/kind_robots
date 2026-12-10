import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  PARADE_ACTS,
  PARADE_ACT_WIDTH,
  PARADE_APPROACH_START,
  PARADE_APPROACH_LENGTH,
  PARADE_FLOATS,
  PARADE_LENGTH,
  PARADE_SCROLL,
  PARADE_START,
  PARADE_STREET_WIDTH,
  TILE,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { nodeReachable, stepFrom } from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { measureClearTime } from './reportSavePlumberClearTimes'

// Parade Street (GEN2-WORLDS.md 4-1, Gen-1 stage 4-1): "Introduce auto-scroll
// on conveyor floats." The last street before the goal valve is open: a
// parade of conveyor floats rolls down it under a forced scroll, slower than
// the scroll, so she hops forward float to float to keep up. Played with
// real input from the west reviewing stand.
const index = CAMPAIGN.findIndex((stage) => stage.code === '4-1')
const def = CAMPAIGN[index]!
assert.equal(def.name, 'Parade Street')
assert.equal(def.autoScroll, PARADE_SCROLL, '4-1 runs a forced scroll')
assert.equal(def.paradeFloats, PARADE_FLOATS, '4-1 has the parade')
assert.equal(
  CAMPAIGN.filter((stage) => stage.paradeFloats).length,
  1,
  'only Parade Street has parade floats',
)
const stage = parseStage(def)
const floor = PARADE_FLOATS.row
const westDock = PARADE_START + 5
const eastDock = westDock + PARADE_STREET_WIDTH
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]
for (let col = PARADE_START; col < westDock; col++)
  assert.ok(at(col, floor), `west stand at col ${col}`)
for (let col = westDock; col < eastDock; col++)
  for (let row = 0; row < stage.rows; row++)
    assert.equal(at(col, row), 0, `the street is open at ${col},${row}`)
for (let col = eastDock; col < PARADE_START + PARADE_LENGTH; col++)
  assert.ok(at(col, floor), `east stand at col ${col}`)
assert.ok(PARADE_SCROLL.from > PARADE_START && PARADE_SCROLL.from < westDock)
assert.ok(PARADE_SCROLL.to >= eastDock, 'the scroll runs the whole street')
assert.ok(
  PARADE_FLOATS.speed < PARADE_SCROLL.speed,
  'the parade is slower than the scroll',
)
// The fairground approach is substantial, with six authored acts, each
// returning to floor level before the next act (and the original parade).
assert.equal(PARADE_ACTS.length, 6)
assert.equal(PARADE_START, PARADE_APPROACH_START + PARADE_APPROACH_LENGTH)
assert.equal(PARADE_APPROACH_LENGTH, PARADE_ACTS.length * PARADE_ACT_WIDTH)
for (const [i, act] of PARADE_ACTS.entries()) {
  const start = PARADE_APPROACH_START + i * PARADE_ACT_WIDTH
  for (const [step, height] of act.floors.entries()) {
    const col = start + step * 28 + 26
    assert.ok(at(col, height), act.name + ': floor tier')
  }
  assert.ok(at(start, floor), act.name + ': level entrance')
  assert.ok(at(start + PARADE_ACT_WIDTH - 1, floor), act.name + ': level exit')
  assert.ok(
    stage.spawns.some(
      (s) =>
        s.col >= start &&
        s.col < start + PARADE_ACT_WIDTH &&
        [
          'gasket-golem',
          'paper-kite',
          'umbrella-mite',
          'rivet-roller',
        ].includes(s.kind),
    ),
    act.name + ': enemy encounter',
  )
}
const decks = PARADE_FLOATS.decks
assert.equal(decks[0]!.col, westDock, 'the first float waits at the stand')
for (let k = 1; k < decks.length; k++) {
  const gap = decks[k]!.col - (decks[k - 1]!.col + decks[k - 1]!.w)
  assert.ok(gap >= 2 && gap <= 3, `a hop between floats ${k - 1} and ${k}`)
}
const last = decks[decks.length - 1]!
assert.equal(
  last.col + last.w + PARADE_FLOATS.travel,
  eastDock,
  'the lead float pulls up flush against the east stand',
)
const goal = stage.spawns.find((spawn) => spawn.kind === 'goal')
assert.ok(goal && goal.col > eastDock, 'the goal valve is past the parade')

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}
function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}
/** Stand on the west reviewing stand, the parade still waiting. */
function onStand(withGolems = false) {
  const run = new PlumberRun(options, { customLevel: def })
  frame(run)
  run.foes = run.foes.filter(
    (foe) => foe.x > eastDock * TILE || (withGolems && foe.paradeGolem),
  )
  run.hero = {
    x: (PARADE_START + 1) * TILE,
    y: floor * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  for (let i = 0; i < 20; i++) frame(run)
  assert.equal(run.mode, 'play')
  assert.equal(run.ground, true)
  assert.equal(run.scrollRail, null, 'no scroll before the street')
  return run
}
/** A canvas that records every fill colour the frame uses. */
function paint(run: PlumberRun): Set<string> {
  const styles = new Set<string>()
  const g = new Proxy(
    {},
    {
      get(_target, key) {
        if (key === 'measureText') return () => ({ width: 10 })
        if (key === 'createLinearGradient' || key === 'createRadialGradient')
          return () => ({ addColorStop() {} })
        return () => {}
      },
      set(_target, key, value) {
        if (key === 'fillStyle') styles.add(String(value))
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  run.render(g)
  return styles
}

/**
 * Hop the parade with real input: keep to the middle of the float she is
 * on, jump for the next float once it is ahead, and walk off the lead float
 * onto the east stand once it has pulled up. Returns each float she landed on.
 */
function ride(
  run: PlumberRun,
  stopAtBandstand = false,
  stopAtFloat = -1,
  stopAtEastStand = false,
  fightGolems = false,
) {
  const floats = run.paradeFloats
  const landed: number[] = []
  let hold = 0
  let tick = 0
  for (; tick < 3000 && !run.cleared.length; tick++) {
    assert.equal(run.mode, 'play', `still on parade at tick ${tick}`)
    const on = run.riding ? floats.indexOf(run.riding) : -1
    if (on >= 0 && landed[landed.length - 1] !== on) landed.push(on)
    if (stopAtBandstand && run.paradeCheckpoint !== null) break
    if (
      stopAtEastStand &&
      run.hero.x >= PARADE_SCROLL.to * TILE &&
      run.ground &&
      run.scrollRail === null
    )
      break
    if (on === stopAtFloat && on >= 0) break
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    const arrived = run.paradeRolled >= PARADE_FLOATS.travel * TILE
    const next = on >= 0 ? floats[on + 1] : undefined
    if (on < 0) held.push('right')
    else if (next) {
      held.push('right')
      const deck = floats[on]!
      if (run.ground && run.hero.x > deck.x + deck.w - 10) {
        pressed.push('a')
        hold = 10
      }
    } else if (arrived) held.push('right')
    else {
      const deck = floats[on]!
      const mid = deck.x + deck.w / 2
      if (run.hero.x < mid - 4) held.push('right')
      else if (run.hero.x > mid + 4) held.push('left')
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    if (
      fightGolems &&
      run.foes.some(
        (foe) =>
          foe.paradeGolem &&
          !foe.fade &&
          foe.state === 'walk' &&
          foe.x >= run.hero.x &&
          foe.x - run.hero.x < 46 &&
          Math.abs(foe.y - run.hero.y - HERO_TALL) < 20,
      )
    )
      pressed.push('x')
    frame(run, held, pressed)
  }
  return { landed, tick }
}

// The parade waits at the stand until the street's forced scroll begins.
{
  const run = onStand()
  for (let i = 0; i < 120; i++) frame(run)
  assert.equal(run.paradeRolling, false, 'the parade waits for her')
  assert.equal(run.paradeFloats.length, decks.length)
  assert.equal(run.paradeFloats[0]!.x, decks[0]!.col * TILE)
  const styles = paint(run)
  assert.ok(styles.has('#e0566b'), 'float bunting is drawn')
  assert.ok(styles.has('#3d3a4a'), 'a conveyor deck is drawn')
}

// Stepping toward the street starts the scroll; the parade rolls east,
// slower than the scroll, and carries a rider along with it.
{
  const run = onStand()
  for (let i = 0; i < 400 && run.riding !== run.paradeFloats[0]; i++)
    frame(run, ['right'])
  assert.notEqual(run.scrollRail, null, 'the forced scroll is running')
  assert.equal(run.paradeRolling, true, 'the parade rolls with the scroll')
  assert.equal(run.riding, run.paradeFloats[0], 'she steps onto a float')
  // Let her running stride settle before measuring the ride.
  for (let i = 0; i < 30; i++) frame(run)
  const x = run.hero.x
  const rail = run.scrollRail!
  for (let i = 0; i < 60; i++) frame(run)
  assert.equal(run.riding, run.paradeFloats[0], 'she stays aboard')
  assert.ok(
    Math.abs(run.hero.x - x - 60 * PARADE_FLOATS.speed) < 1,
    'the float carries her',
  )
  assert.ok(
    Math.abs(run.scrollRail! - rail - 60 * PARADE_SCROLL.speed) < 1,
    'the screen scrolls faster than the parade',
  )
}

// Riding one float and never hopping forward, the scroll's trailing edge
// catches her: the parade alone is too slow.
{
  const run = onStand()
  for (let i = 0; i < 400 && run.riding !== run.paradeFloats[0]; i++)
    frame(run, ['right'])
  const deaths = run.deaths
  for (let i = 0; i < 2400 && run.mode === 'play'; i++) {
    const deck = run.paradeFloats[0]!
    const mid = deck.x + deck.w / 2
    frame(
      run,
      run.hero.x < mid ? ['right'] : run.hero.x > mid + 8 ? ['left'] : [],
    )
  }
  assert.equal(run.mode, 'dying', 'left behind by the scroll')
  const respawned = () => (run.mode as string) === 'play'
  for (let i = 0; i < 400 && !respawned(); i++) frame(run)
  assert.ok(respawned(), 'she respawns')
  assert.equal(run.deaths, deaths + 1)
  assert.equal(run.paradeRolling, false, 'the parade is back at the stand')
  assert.equal(run.paradeFloats[0]!.x, run.paradeFloats[0]!.baseX)
}

// Hopping float to float with real input she keeps ahead of the scroll,
// steps off the lead float at the east stand, and reaches the goal valve.
{
  const run = onStand()
  const result = ride(run)
  assert.deepEqual(
    result.landed,
    decks.map((_, k) => k),
    'she rides every float in turn',
  )
  assert.equal(run.deaths, 0, 'no deaths on the parade')
  assert.deepEqual(run.cleared, ['4-1'], 'the goal is beyond the east stand')
  assert.ok(
    run.paradeRolled >= PARADE_FLOATS.travel * TILE,
    'the lead float pulled up at the east stand',
  )
  assert.ok(result.tick > 60 * 15, 'a parade of more than fifteen seconds')
  console.log(
    `  parade: stand to goal in ${result.tick} ticks (${(result.tick / 60).toFixed(1)} s)`,
  )
}

// The moving bandstand is a checkpoint, including after a fall.
{
  const run = onStand()
  ride(run, true)
  const index = PARADE_FLOATS.bandstand!
  const saved = run.paradeCheckpoint
  assert.notEqual(saved, null, 'boarding the bandstand saves the parade')
  assert.equal(run.riding, run.paradeFloats[index])
  assert.ok(saved! > 0, 'the checkpoint moves with the parade')
  const deaths = run.deaths
  for (let i = 0; i < 2400 && run.mode === 'play'; i++) {
    frame(run, ['left'])
  }
  assert.equal(run.mode, 'dying', 'walking off the bandstand is fatal')
  const respawned = () => (run.mode as string) === 'play'
  for (let i = 0; i < 400 && !respawned(); i++) frame(run)
  assert.ok(respawned(), 'she respawns at the bandstand')
  assert.equal(run.deaths, deaths + 1)
  assert.equal(run.paradeCheckpoint, saved)
  assert.equal(run.paradeRolled, saved)
  assert.equal(run.riding, run.paradeFloats[index])
  for (const deck of run.paradeFloats) {
    assert.equal(deck.x, deck.baseX + saved!)
  }
  assert.equal(run.hero.x, run.riding!.x + run.riding!.w / 2)
  ride(run)
  assert.deepEqual(run.cleared, ['4-1'], 'respawn can reach the goal')
  assert.equal(run.deaths, deaths + 1)
}

// Two optional compartments move with their floats and the forced scroll.
{
  const run = onStand()
  assert.deepEqual(PARADE_FLOATS.interiors, [1, 3])
  for (const index of PARADE_FLOATS.interiors!) {
    ride(run, false, index)
    const deck = run.paradeFloats[index]!
    assert.equal(run.riding, deck)
    // The leading deck can be ahead of the forced-scroll movement cap.
    // Walk toward its hatch until the camera actually permits entry.
    for (let i = 0; i < 240 && !run.paradeInterior; i++) {
      assert.equal(run.mode, 'play', 'alive while approaching the hatch')
      assert.equal(run.riding, deck, 'stay aboard while approaching the hatch')
      const delta = deck.x + deck.w / 2 - run.hero.x
      if (Math.abs(delta) <= 8 && run.ground) frame(run, [], ['down'])
      else frame(run, delta > 0 ? ['right'] : ['left'])
    }
    assert.equal(run.paradeInterior?.index, index, 'enter the moving hatch')
    assert.equal(run.riding, null)
    const start = run.paradeRolled
    const rail = run.scrollRail!
    const score = run.score
    for (let i = 0; i < 16; i++) frame(run, ['left'])
    for (let i = 0; i < 32; i++) frame(run, ['right'])
    assert.equal(run.score, score + 100, 'both compartment tokens collected')
    assert.ok(run.paradeRolled > start, 'the room rides along')
    assert.ok(run.scrollRail! > rail, 'the scroll does not pause inside')
    assert.equal(run.hero.x, deck.x + run.paradeInterior!.offset)
    assert.ok(paint(run).has('#38283d'), 'the cutaway is drawn')
    for (let i = 0; i < 13; i++) frame(run, ['left'])
    frame(run, [], ['up'])
    assert.equal(run.paradeInterior, null)
    assert.equal(run.riding, deck, 'the hatch returns to the same moving deck')
  }
  ride(run)
  assert.deepEqual(run.cleared, ['4-1'])
  assert.equal(run.deaths, 0)
}

// The balloon Gear travels with the lead float; reach it via brass steps.
{
  const run = onStand()
  const balloon = PARADE_FLOATS.balloon!
  ride(run, false, balloon.float)
  const deck = run.paradeFloats[balloon.float]!
  const gear = run.gear!
  assert.equal(gear.x, deck.x + balloon.gear.x)
  assert.equal(gear.y, deck.y - balloon.gear.rise)
  assert.equal(gear.taken, false, 'the deck alone cannot reach the Gear')
  assert.equal(run.paradeBrass.length, 2)

  for (const step of run.paradeBrass) {
    const center = () => step.x + step.w / 2
    // First align beneath the step as the camera catches up with the float.
    // A jump pressed before the target is in the scroll window falls short.
    for (let i = 0; i < 240 && run.riding !== step; i++) {
      assert.equal(run.mode, 'play', 'alive on the balloon route')
      const delta = center() - run.hero.x
      const held: ArcadeButton[] = []
      if (delta > 5) held.push('right')
      else if (delta < -5) held.push('left')
      const ready = run.ground && Math.abs(delta) <= 8
      if (!run.ground || ready) held.push('a')
      frame(run, held, ready ? ['a'] : [])
    }
    assert.equal(run.riding, step, 'each brass step is reachable')
    assert.equal(step.x, step.baseX + run.paradeRolled)
  }
  assert.ok(gear.taken, 'the balloon Gear is collected on the upper route')
  assert.ok(paint(run).has('#ec8bb1'), 'the balloon is drawn')
  assert.equal(run.deaths, 0)
}

// The alternate route: a well-timed hop off the stilt-walker's bobbing head,
// from the float behind the balloon, reaches the Gear without the brass.
{
  const run = onStand()
  const stilt = PARADE_FLOATS.stiltWalker!
  assert.equal(stilt.float, PARADE_FLOATS.balloon!.float)
  const behind = stilt.float - 1
  ride(run, false, behind)
  const head = run.paradeStilt!
  const deck = run.paradeFloats[behind]!
  const balloon = run.paradeFloats[stilt.float]!
  assert.ok(head, 'the stilt-walker strides with the parade')
  assert.equal(head.x, head.baseX + run.paradeRolled)
  assert.ok(head.x >= deck.x + deck.w - 8, 'it walks in the hop')
  assert.ok(head.x + head.w <= balloon.x, 'behind the balloon float')
  const gear = run.gear!
  assert.equal(gear.taken, false)

  const bobs = new Set<number>()
  // Up onto the head from the float behind.
  for (let i = 0; i < 240 && run.riding !== head; i++) {
    assert.equal(run.mode, 'play', 'alive climbing the stilt-walker')
    bobs.add(head.baseY - head.y)
    const delta = head.x + head.w / 2 - run.hero.x
    const held: ArcadeButton[] = []
    if (delta > 5) held.push('right')
    else if (delta < -5) held.push('left')
    const edge = run.riding === deck && run.hero.x >= deck.x + deck.w - 12
    const ready = run.ground && (Math.abs(delta) <= 8 || edge)
    if (!run.ground || ready) held.push('a')
    frame(run, held, ready ? ['a'] : [])
  }
  assert.equal(run.riding, head, 'she lands on the stilt-walker')
  assert.equal(run.deaths, 0)
  // Ride the head a stride and then hop east for the Gear.
  const touched = new Set<object>()
  for (let i = 0; i < 240 && !gear.taken; i++) {
    assert.equal(run.mode, 'play', 'alive on the stilt hop')
    bobs.add(head.baseY - head.y)
    if (run.riding) touched.add(run.riding)
    const delta = gear.x - run.hero.x
    const held: ArcadeButton[] = []
    if (delta > 3) held.push('right')
    const hop = run.riding === head && run.ground && i > 20
    if (!run.ground || hop) held.push('a')
    frame(run, i > 20 || !run.ground ? held : [], hop ? ['a'] : [])
  }
  assert.ok(gear.taken, 'the stilt hop collects the balloon Gear')
  for (const step of run.paradeBrass)
    assert.ok(!touched.has(step), 'no brass step was used')
  assert.ok(bobs.size > 1, 'the head bobs with each stride')
  assert.ok(paint(run).has('#5b7fd6'), 'the stilt-walker is drawn')
  // Step back down to the balloon float's deck west of the brass, then
  // finish the parade.
  for (let i = 0; i < 120 && run.riding !== balloon; i++) {
    const delta = balloon.x + 8 - run.hero.x
    frame(run, delta > 5 ? ['right'] : delta < -5 ? ['left'] : [])
  }
  assert.equal(run.riding, balloon, 'she lands on the balloon float')
  ride(run)
  assert.deepEqual(run.cleared, ['4-1'], 'the goal is still reachable')
  assert.equal(run.deaths, 0)
}

// Gasket golems patrol two moving decks without falling through them. The
// usual hop route with a timed wrench swing can get past their armour.
{
  const run = onStand(true)
  const golems = run.foes.filter((foe) => foe.paradeGolem)
  assert.equal(golems.length, 2)
  const offsets = golems.map((foe) => foe.paradeGolem!.offset)
  for (let i = 0; i < 30; i++) frame(run)
  for (const [index, foe] of golems.entries()) {
    const rider = foe.paradeGolem!
    const deck = run.paradeFloats[rider.float]!
    assert.notEqual(rider.offset, offsets[index], 'patrols the deck')
    assert.equal(foe.x, deck.x + rider.offset)
    assert.equal(foe.y, deck.y)
  }
  const result = ride(run, false, -1, false, true)
  assert.ok(result.landed.length >= 3, 'hops between moving decks')
  assert.deepEqual(run.cleared, ['4-1'], 'clear past gasket golems')
  assert.equal(run.deaths, 0)
  for (const foe of golems) {
    const rider = foe.paradeGolem!
    const deck = run.paradeFloats[rider.float]!
    if (foe.state === 'gone') continue
    assert.ok(rider.offset >= 12 && rider.offset <= deck.w - 12)
    assert.equal(foe.x, deck.x + rider.offset)
    assert.equal(foe.y, deck.y)
  }
}

// The optional Wild Tap on the east stand reverses both the parade and the
// forced camera. Earn the Pearl on the west stand, then clear normally.
{
  const run = onStand()
  const wild = def.wildwater!
  assert.equal(wild.name, 'Parade Reversal')
  ride(run, false, -1, true)
  const tap = (wild.tap.col + 0.5) * TILE
  for (let i = 0; i < 120 && !run.wildwaterActive; i++) {
    assert.equal(run.mode, 'play')
    const delta = tap - run.hero.x
    if (Math.abs(delta) < 6 && run.ground) frame(run, [], ['x'])
    else frame(run, delta > 0 ? ['right'] : ['left'])
  }
  assert.ok(run.wildwaterActive, 'turn the east-stand Wild Tap')
  const start = run.paradeRolled
  const rail = run.scrollRail!
  for (let i = 0; i < 20; i++) frame(run)
  assert.ok(run.paradeRolled < start, 'floats reverse west')
  assert.ok(run.scrollRail! < rail, 'the camera also reverses west')
  const landed: number[] = []
  let hold = 0
  const pearl = (wild.pearl.col + 0.5) * TILE
  for (let i = 0; i < 3000 && run.wildwaterActive; i++) {
    assert.equal(run.mode, 'play', `reverse parade tick ${i}`)
    const on = run.riding ? run.paradeFloats.indexOf(run.riding) : -1
    if (on >= 0 && landed.at(-1) !== on) landed.push(on)
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    if (on < 0) {
      if (run.hero.x > pearl + 4) held.push('left')
      else if (run.hero.x < pearl - 4) held.push('right')
      // The floats pull away west from the east stand as soon as the Tap
      // turns, so hop the widening gap onto the last float.
      const last = run.paradeFloats.at(-1)!
      const gap = run.hero.x - (last.x + last.w)
      if (!landed.length && run.ground && gap > 0 && gap < 24) {
        pressed.push('a')
        hold = 10
      }
    } else if (on > 0) {
      held.push('left')
      if (run.ground && run.hero.x < run.paradeFloats[on]!.x + 10) {
        pressed.push('a')
        hold = 10
      }
    } else if (run.paradeRolled === 0) held.push('left')
    else {
      const deck = run.paradeFloats[0]!
      const mid = deck.x + deck.w / 2
      if (run.hero.x > mid + 4) held.push('left')
      else if (run.hero.x < mid - 4) held.push('right')
    }
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(run, held, pressed)
  }
  assert.deepEqual(landed, decks.map((_, k) => k).reverse())
  assert.ok(run.pearls.has('4-1'), 'collect the west-stand Pearl')
  assert.equal(run.wildwaterActive, false)
  assert.equal(run.paradeRolled, 0, 'floats return to their original positions')
  ride(run)
  assert.deepEqual(run.cleared, ['4-1'], 'normal exit remains reachable')
  assert.equal(run.deaths, 0)
}

// Connected adventure acceptance: enter through the actual world map,
// traverse the whole original spine and expanded midway with live foes, then
// hop the actual moving floats. No teleports, foe filtering, or fixed pilot
// platforms; the pilot only supplies ordinary input frames on the approach.
{
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: index,
        node: 'w4-start',
        done: [
          '1-1',
          '1-2',
          '1-h',
          '1-3',
          '1-f',
          '1-4',
          '1-castle',
          '2-1',
          '2-3',
          '2-2',
          '2-h',
          '2-4',
          '2-f',
          '2-castle',
          '3-1',
          '3-2',
          '3-h',
          '3-3',
          '3-f',
          '3-4',
          '3-castle',
        ],
        score: 0,
        lives: 5,
        tokens: 0,
      },
      null,
      null,
    ],
  })
  const run = new PlumberRun({ ...options, resume: file })
  frame(run, [], ['start'])
  frame(run, [], ['a'])
  assert.equal(run.mode, 'map')
  assert.equal(run.mapNodeId, 'w4-start')
  assert.ok(!nodeReachable('4-2', run.progress))
  const dir = (['up', 'down', 'left', 'right'] as const).find(
    (dir) => stepFrom(run.mapNodeId, dir, run.progress)?.to.id === '4-1',
  )
  assert.ok(dir, 'Parade Street is reachable from the World 4 trailhead')
  frame(run, [], [dir])
  for (let i = 0; i < 240 && (run.mapWalk || run.mapRevealTimer); i++)
    frame(run)
  assert.equal(run.mapNodeId, '4-1')
  frame(run, [], ['a'])
  frame(run, [], ['a'])
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, '4-1')
  assert.equal(run.autopilot, false)
  const start = run.tick
  const pilot = run as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  for (let i = 0; i < 60 * 300 && String(run.mode) === 'play'; i++) {
    if (run.ground && run.hero.x >= (PARADE_START + 0.5) * TILE) break
    run.update(pilot.pilotInput())
  }
  assert.equal(run.mode, 'play')
  assert.ok(run.hero.x >= PARADE_START * TILE, 'reached west stand from spawn')
  assert.ok(run.hero.x < PARADE_SCROLL.from * TILE, 'before forced scroll')
  assert.equal(run.paradeRolling, false)
  assert.equal(
    run.foes.filter((foe) => foe.paradeGolem && foe.state !== 'gone').length,
    2,
  )
  const approachCheckpoint = PARADE_APPROACH_START + 3 * PARADE_ACT_WIDTH + 137
  assert.ok(Math.abs(run.checkpoint.x / TILE - approachCheckpoint) < 2)
  const result = ride(run, false, -1, false, true)
  assert.deepEqual(
    result.landed,
    decks.map((_, i) => i),
  )
  assert.equal(run.mode, 'clear')
  assert.equal(run.deaths, 0)
  const seconds = (run.tick - start) / 60
  assert.ok(
    seconds >= 115 && seconds <= 205,
    `connected expert route: ${seconds}s`,
  )
  for (let i = 0; i < 3000 && String(run.mode) !== 'map'; i++) frame(run)
  for (let i = 0; i < 240 && (run.mapWalk || run.mapRevealTimer); i++)
    frame(run)
  assert.equal(run.mode, 'map')
  assert.ok(run.done.has('4-1'))
  assert.ok(nodeReachable('4-2', run.progress))
  const reloaded = new PlumberRun({
    ...options,
    resume: readPlumberFile(JSON.parse(JSON.stringify(run.save))),
  })
  frame(reloaded, [], ['start'])
  frame(reloaded, [], ['a'])
  assert.equal(reloaded.mode, 'map')
  assert.ok(reloaded.done.has('4-1'))
  assert.ok(nodeReachable('4-2', reloaded.progress))
  console.log(
    `4-1 connected real-input clear: ${seconds.toFixed(2)} s; ${run.deaths} deaths`,
  )
}

// The autopilot and attract demo hop a fixed line of floats down the whole
// street, and the full course still clears.
{
  const time = measureClearTime(index)
  assert.ok(time.cleared, `4-1 autopilot clears (${JSON.stringify(time)})`)
  assert.ok(
    time.seconds >= 115 && time.seconds <= 205,
    `4-1 medium expert-route pacing: ${JSON.stringify(time)}`,
  )
  console.log(
    `  4-1 autopilot clear: ${time.seconds.toFixed(1)} s; ${time.deaths} deaths; ${time.cols} columns`,
  )
}

console.log('Save the Plumber Parade Street floats: ok')
