import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  chanceFrom,
  gridDistance,
  resolveAttack,
  resolveOverwatch,
  tileAt,
} from '../everyVillainTactics/combat'
import { henchmanForVillain } from '../cometAcademy/villainHenchmen'
import {
  psychicCrewKind,
  psychicCrewWarningAt,
  psychicShotMap,
  psychicDecoyFor,
} from '../everyVillainTactics/psychicCrews'
import {
  alienCrewKind,
  alienCrewWarningAt,
  alienMovementSurcharge,
} from '../everyVillainTactics/alienCrews'
import { createStory } from '../everyVillainTactics/firstBellStory'
import { powerBlocker } from '../everyVillainTactics/powers'
import {
  createSave,
  loadSave,
  saveChecksum,
  serializeSave,
} from '../everyVillainTactics/saves'
import {
  STAGE_ENCOUNTERS,
  clonePreset,
  stageProblems,
} from '../everyVillainTactics/studio'
import {
  applyCrewDefections,
  psychicCrewPlan,
  psychicOnMove,
  alienCrewPlan,
  availableMove,
  magicCrewKind,
  techCrewKind,
  techCrewPlan,
  techCrewWarningAt,
  techCrewObstacleAt,
  magicCrewPlan,
  magicCrewWarningAt,
  magicCrewCells,
  henchmanTell,
  cinderPlan,
  jingleReachBonus,
  jingleRelayAt,
  silenceJingleRelay,
  mistakePlan,
  errorBurstContains,
  eraseErrorCalculation,
  countdownPlan,
  interruptCountdownBell,
  drytapPlan,
  drytapSlickAt,
  closeDrytapValve,
  movementCost,
  hushLaneContains,
  hushPlan,
  endTurn,
  fireSelected,
  selectedPowerTargets,
  trainingState,
  type TrainingState,
} from '../everyVillainTactics/training'

assert.deepEqual(
  STAGE_ENCOUNTERS.map((entry) => entry.id),
  [
    null,
    'warren-wreckers',
    'wombat-ronin',
    'licensed-legends',
    'claim-cinders',
    'hushwings',
    'drytap-octopi',
    'ninety-seconders',
    'mistake-makers',
    'jinglejacks',
    'quarry-lieutenant',
  ],
)
const unknown = clonePreset('college-quad')
;(unknown as { encounter?: string }).encounter = 'dragons'
assert.ok(stageProblems(unknown).includes('Unknown rival encounter.'))

// Teleporting Clockwork Wombat Ronin: canonical one-hit SPECIES crew.
const quad = clonePreset('quad-portal-watch')
assert.deepEqual(stageProblems(quad), [])
const portal = trainingState(31, quad)
const ronin = portal.units.filter((u) => u.team === 'rival')
assert.equal(ronin.length, 3)
assert.ok(
  ronin.every(
    (u) =>
      u.identity === 'alien-discipline' &&
      u.henchmanType === 'phase' &&
      u.hp === 1 &&
      u.maxHp === 1 &&
      !u.power &&
      !u.role,
  ),
)
assert.equal(ronin[0]!.henchmanName, 'Lieutenant Teakettle')
endTurn(portal)
const exits = ronin.filter((u) => u.phaseTarget)
assert.equal(exits.length, 3, 'every ronin telegraphs an exit')
assert.equal(
  new Set(exits.map((u) => u.phaseTarget!.x + ',' + u.phaseTarget!.y)).size,
  3,
  'exits never overlap',
)
for (const unit of exits) {
  const victim = portal.units.find((u) => u.id === unit.phaseVictim)!
  assert.equal(victim.team, 'squad')
  assert.equal(gridDistance(unit.phaseTarget!, victim), 1)
  assert.ok(!tileAt(portal.map, unit.phaseTarget!).wall)
  assert.equal(
    chanceFrom(portal.map, unit.phaseTarget!, victim).cover,
    0,
    'exit is on the side the victim’s cover does not protect',
  )
}
// Save/load mid-telegraph keeps the exact exits; forging a victim fails.
const portalSave = createSave({
  slot: 'slot-1',
  perspective: 'hero',
  leadSignature: 'accident-fire',
  stage: quad,
  state: portal,
  story: { ...createStory(), current: null },
})
const reload = loadSave(serializeSave(portalSave))
assert.ok(reload.ok, reload.ok ? '' : reload.reason)
assert.deepEqual(reload.save.state.units, portal.units)
const forged = structuredClone(portalSave)
forged.state.units.find((u) => u.phaseVictim)!.phaseVictim = 'remy'
const { checksum: _c, ...forgedPayload } = forged
forged.checksum = saveChecksum(forgedPayload)
assert.equal(loadSave(serializeSave(forged)).ok, false)

// Next turn: unjammed ronin phase onto their exits; a jammed one fizzles.
const jammed = structuredClone(portal) as TrainingState
const plan = jammed.units.filter((u) => u.phaseTarget)
const blocker = jammed.units.find(
  (u) => u.team === 'squad' && u.hp > 0 && u.id !== plan[0]!.phaseVictim,
)!
blocker.x = plan[0]!.phaseTarget!.x
blocker.y = plan[0]!.phaseTarget!.y
const blockedRonin = plan[0]!
const homeBefore = { x: blockedRonin.x, y: blockedRonin.y }
const targets = new Map(plan.slice(1).map((u) => [u.id, { ...u.phaseTarget! }]))
endTurn(jammed)
assert.deepEqual(
  { x: blockedRonin.x, y: blockedRonin.y },
  homeBefore,
  'a jammed portal leaves the ronin in place',
)
for (const [id, exit] of targets) {
  const unit = jammed.units.find((u) => u.id === id)!
  if (unit.hp > 0 && !unit.phaseTarget)
    assert.ok(
      (unit.x === exit.x && unit.y === exit.y) || unit.phaseTarget === null,
    )
}
assert.ok(
  [...targets].some(([id, exit]) => {
    const unit = jammed.units.find((u) => u.id === id)!
    return unit.x === exit.x && unit.y === exit.y
  }),
  'an open exit is used exactly as shown',
)
const again = structuredClone(portal) as TrainingState
const again2 = structuredClone(portal) as TrainingState
endTurn(again)
endTurn(again2)
assert.deepEqual(again.units, again2.units, 'phase AI is seed-stable')
// One hit removes a ronin.
const duel = trainingState(31, quad)
duel.units[3]!.x = 2
duel.units[3]!.y = 4
duel.selected = 'backdraft'
let downed = false
for (let seed = 1; seed < 60 && !downed; seed++) {
  const trial = structuredClone(duel) as TrainingState
  trial.seed = seed
  fireSelected(trial, trial.units[3]!)
  downed = trial.units[3]!.hp === 0
}
assert.ok(downed, 'a single hit knocks out a one-hit ronin')

// Licensed Legends: wind-up toys swarm, never shoot, and seal powers.
const lab = clonePreset('lab-mascot-recall')
assert.deepEqual(stageProblems(lab), [])
const toys = trainingState(12, lab)
const mascots = toys.units.filter((u) => u.team === 'rival')
assert.ok(
  mascots.every(
    (u) =>
      u.identity === 'accident-birthright' &&
      u.henchmanType === 'windup' &&
      u.maxHp === 1,
  ),
)
assert.equal(mascots[0]!.henchmanName, 'Sir Cap-Permission')
const squadHp = () =>
  toys.units.filter((u) => u.team === 'squad').reduce((n, u) => n + u.hp, 0)
const startHp = squadHp()
const distance = () =>
  Math.min(
    ...mascots.map((m) =>
      Math.min(
        ...toys.units
          .filter((u) => u.team === 'squad')
          .map((h) => gridDistance(m, h)),
      ),
    ),
  )
const before = distance()
endTurn(toys)
assert.ok(distance() < before, 'mascots swarm toward the squad')
// Put a hero right beside a mascot that is ready to stamp.
const stamper = mascots.find((m) => !m.windupRewinding)!
const hattie = toys.units.find((u) => u.id === 'hattie')!
const spot = [
  { x: stamper.x - 1, y: stamper.y },
  { x: stamper.x + 1, y: stamper.y },
  { x: stamper.x, y: stamper.y - 1 },
  { x: stamper.x, y: stamper.y + 1 },
].find(
  (p) =>
    p.x >= 0 &&
    p.y >= 0 &&
    p.x < toys.map.width &&
    p.y < toys.map.height &&
    !tileAt(toys.map, p).wall &&
    !toys.units.some((u) => u.hp > 0 && u.x === p.x && u.y === p.y),
)!
hattie.x = spot.x
hattie.y = spot.y
for (const other of mascots) other.windupRewinding = other !== stamper
endTurn(toys)
assert.ok(hattie.statuses.includes('sealed'), 'adjacent mascot stamps a seal')
assert.equal(stamper.windupRewinding, true)
toys.selected = 'hattie'
assert.match(powerBlocker(hattie)!, /Sealed/)
assert.deepEqual(selectedPowerTargets(toys), [])
endTurn(toys)
assert.ok(!hattie.statuses.includes('sealed'), 'a seal lasts one turn')
assert.equal(
  stamper.windupRewinding,
  false,
  'the stamper spent a turn rewinding',
)
assert.equal(squadHp(), startHp, 'wind-up toys never deal damage')

// Claim Cinders field their canonical one-hit captain and a fixed warning.
// The same saved tile is resolved after the intervening player phase.
const claims = clonePreset('college-quad')
claims.encounter = 'claim-cinders'
assert.deepEqual(stageProblems(claims), [])
function claimBattle() {
  const state = trainingState(31, claims, { lead: 'magic-fire' })
  const clerk = state.units.find((u) => u.team === 'rival')!
  const hero = state.units.find((u) => u.id === 'backdraft')!
  clerk.x = 3
  clerk.y = 1
  hero.x = 2
  hero.y = 1
  for (const u of state.units)
    if (u.team === 'rival' && u.id !== clerk.id) u.hp = 0
  return { state, clerk, hero }
}
const insured = claimBattle()
assert.equal(insured.clerk.henchmanName, 'Ash Invoice')
assert.equal(insured.clerk.identity, 'accident-fire')
assert.equal(insured.clerk.hp, 1)
assert.equal(insured.clerk.power, undefined)
assert.ok(insured.state.events.some((line) => line.includes('receipts')))
assert.match(insured.state.log, /receipts/)
const hpBefore = insured.hero.hp
endTurn(insured.state)
assert.deepEqual(insured.clerk.cinderTarget, { x: 2, y: 1 })
assert.equal(insured.hero.hp, hpBefore, 'warning does not deal damage')
const stampSave = createSave({
  slot: 'slot-1',
  perspective: 'hero',
  leadSignature: 'magic-fire',
  stage: claims,
  state: insured.state,
  story: { ...createStory(), current: null },
})
const stampLoad = loadSave(serializeSave(stampSave))
assert.ok(stampLoad.ok, stampLoad.ok ? '' : stampLoad.reason)
assert.deepEqual(
  stampLoad.save.state.units.find((u) => u.id === insured.clerk.id)
    ?.cinderTarget,
  { x: 2, y: 1 },
)
endTurn(insured.state)
assert.equal(insured.hero.hp, hpBefore - 1)
assert.equal(insured.clerk.cinderTarget, null)
const dodge = claimBattle()
endTurn(dodge.state)
dodge.hero.y = 0
const dodgeHp = dodge.hero.hp
endTurn(dodge.state)
assert.equal(dodge.hero.hp, dodgeHp, 'the warning does not follow its victim')
const wet = claimBattle()
wet.clerk.cinderTarget = { x: 2, y: 1 }
wet.state.rules = {
  props: [],
  hazards: [{ id: 'wet', kind: 'water', x: 2, y: 1 }],
  waves: [],
  victory: { kind: 'defeat-all' },
}
const wetHp = wet.hero.hp
assert.equal(cinderPlan(wet.state, wet.clerk), true)
assert.equal(wet.hero.hp, wetHp, 'water douses a stamped tile')
const disarmed = claimBattle()
endTurn(disarmed.state)
disarmed.clerk.hp = 0
const safeHp = disarmed.hero.hp
assert.equal(cinderPlan(disarmed.state, disarmed.clerk), true)
assert.equal(disarmed.hero.hp, safeHp)
const falseStamp = structuredClone(stampSave)
falseStamp.state.units.find((u) => u.id === 'backdraft')!.cinderTarget = {
  x: 2,
  y: 1,
}
const { checksum: _stamp, ...falseStampPayload } = falseStamp
falseStamp.checksum = saveChecksum(falseStampPayload)
assert.equal(loadSave(serializeSave(falseStamp)).ok, false)

const hushStage = clonePreset('college-quad')
hushStage.encounter = 'hushwings'
assert.deepEqual(stageProblems(hushStage), [])
function hushBattle() {
  const state = trainingState(31, hushStage, { lead: 'magic-fire' })
  const moth = state.units.find((u) => u.team === 'rival')!
  const hero = state.units.find((u) => u.id === 'backdraft')!
  moth.x = 3
  moth.y = 1
  hero.x = 2
  hero.y = 1
  for (const unit of state.units)
    if (unit.team === 'rival' && unit.id !== moth.id) unit.hp = 0
  return { state, moth, hero }
}
const vacuum = hushBattle()
assert.equal(vacuum.moth.henchmanName, 'Nell No-Air')
assert.equal(vacuum.moth.identity, 'accident-air')
assert.equal(vacuum.moth.hp, 1)
assert.equal(vacuum.moth.power, undefined)
assert.match(vacuum.state.log, /Vacuum/)
const beforeVacuum = vacuum.hero.hp
endTurn(vacuum.state)
assert.deepEqual(vacuum.moth.hushTarget, { x: 2, y: 1 })
assert.ok(!vacuum.hero.statuses.includes('suppressed'))
assert.ok(hushLaneContains(vacuum.state, vacuum.moth.hushTarget!, vacuum.hero))
assert.ok(
  !hushLaneContains(vacuum.state, vacuum.moth.hushTarget!, { x: 2, y: 0 }),
)
const vacuumSave = createSave({
  slot: 'slot-1',
  perspective: 'hero',
  leadSignature: 'magic-fire',
  stage: hushStage,
  state: vacuum.state,
  story: { ...createStory(), current: null },
})
const vacuumLoad = loadSave(serializeSave(vacuumSave))
assert.ok(vacuumLoad.ok, vacuumLoad.ok ? '' : vacuumLoad.reason)
assert.deepEqual(
  vacuumLoad.save.state.units.find((u) => u.id === vacuum.moth.id)?.hushTarget,
  { x: 2, y: 1 },
)
endTurn(vacuum.state)
assert.ok(vacuum.hero.statuses.includes('suppressed'))
assert.equal(vacuum.hero.hp, beforeVacuum)
assert.equal(vacuum.moth.hushTarget, null)
const changedLane = hushBattle()
endTurn(changedLane.state)
changedLane.hero.y = 0
endTurn(changedLane.state)
assert.ok(!changedLane.hero.statuses.includes('suppressed'))
const hushedDisarm = hushBattle()
endTurn(hushedDisarm.state)
hushedDisarm.moth.hp = 0
assert.equal(hushPlan(hushedDisarm.state, hushedDisarm.moth), true)
assert.ok(!hushedDisarm.hero.statuses.includes('suppressed'))
const forgedVacuum = structuredClone(vacuumSave)
forgedVacuum.state.units.find((u) => u.id === 'backdraft')!.hushTarget = {
  x: 2,
  y: 1,
}
const { checksum: _vacuum, ...forgedVacuumPayload } = forgedVacuum
forgedVacuum.checksum = saveChecksum(forgedVacuumPayload)
assert.equal(loadSave(serializeSave(forgedVacuum)).ok, false)

const dryStage = clonePreset('college-quad')
dryStage.encounter = 'drytap-octopi'
assert.ok(
  stageProblems(dryStage).some((issue) => issue.includes('water hazard')),
)
dryStage.activeHazards = [{ id: 'wet-valve', kind: 'water', x: 2, y: 1 }]
assert.deepEqual(stageProblems(dryStage), [])
function dryBattle() {
  const state = trainingState(31, dryStage, { lead: 'magic-fire' })
  const octopus = state.units.find((u) => u.team === 'rival')!
  const hero = state.units.find((u) => u.id === 'backdraft')!
  octopus.x = 3
  octopus.y = 1
  hero.x = 2
  hero.y = 0
  state.selected = hero.id
  for (const unit of state.units)
    if (unit.team === 'rival' && unit.id !== octopus.id) unit.hp = 0
  return { state, octopus, hero }
}
const siphon = dryBattle()
assert.equal(siphon.octopus.henchmanName, 'Deputy Plink')
assert.equal(siphon.octopus.identity, 'accident-water')
assert.equal(siphon.octopus.hp, 1)
endTurn(siphon.state)
assert.deepEqual(siphon.octopus.drytapTarget, { x: 2, y: 1 })
assert.equal(drytapSlickAt(siphon.state, { x: 2, y: 1 }), false)
const beforeSlick = movementCost(siphon.state, siphon.hero, { x: 2, y: 1 })
endTurn(siphon.state)
assert.equal(siphon.octopus.drytapTarget, null)
assert.ok(drytapSlickAt(siphon.state, { x: 2, y: 1 }))
assert.equal(
  movementCost(siphon.state, siphon.hero, { x: 2, y: 1 }),
  beforeSlick + 1,
)
const drySave = createSave({
  slot: 'slot-1',
  perspective: 'hero',
  leadSignature: 'magic-fire',
  stage: dryStage,
  state: siphon.state,
  story: { ...createStory(), current: null },
})
const dryLoad = loadSave(serializeSave(drySave))
assert.ok(dryLoad.ok, dryLoad.ok ? '' : dryLoad.reason)
assert.ok(drytapSlickAt(dryLoad.save.state, { x: 2, y: 1 }))
const valve = dryBattle()
endTurn(valve.state)
const valveAp = valve.hero.ap
assert.ok(closeDrytapValve(valve.state))
assert.equal(valve.hero.ap, valveAp - 1)
assert.equal(valve.octopus.drytapTarget, null)
assert.equal(closeDrytapValve(valve.state), false)
const farValve = dryBattle()
endTurn(farValve.state)
farValve.hero.x = 0
assert.equal(closeDrytapValve(farValve.state), false)
farValve.octopus.hp = 0
assert.ok(drytapPlan(farValve.state, farValve.octopus))
assert.equal(drytapSlickAt(farValve.state, { x: 2, y: 1 }), false)
const falseDry = structuredClone(drySave)
falseDry.state.units.find((u) => u.id === 'backdraft')!.drytapSlick = {
  x: 2,
  y: 1,
}
const { checksum: _dry, ...falseDryPayload } = falseDry
falseDry.checksum = saveChecksum(falseDryPayload)
assert.equal(loadSave(serializeSave(falseDry)).ok, false)

const countdownStage = clonePreset('college-quad')
countdownStage.encounter = 'ninety-seconders'
assert.deepEqual(stageProblems(countdownStage), [])
function countdownBattle() {
  const state = trainingState(31, countdownStage, { lead: 'magic-fire' })
  const skater = state.units.find((u) => u.team === 'rival')!
  const hero = state.units.find((u) => u.id === 'backdraft')!
  skater.x = 3
  skater.y = 1
  hero.x = 2
  hero.y = 0
  state.selected = hero.id
  for (const unit of state.units)
    if (unit.team === 'rival' && unit.id !== skater.id) unit.hp = 0
  return { state, skater, hero }
}
const clock = countdownBattle()
assert.equal(clock.skater.henchmanName, 'Ticky Tuesday')
assert.equal(clock.skater.identity, 'accident-discipline')
assert.equal(clock.skater.hp, 1)
const origin = { x: clock.skater.x, y: clock.skater.y }
endTurn(clock.state)
assert.ok(clock.skater.countdownMid)
assert.ok(clock.skater.countdownFinish)
assert.deepEqual({ x: clock.skater.x, y: clock.skater.y }, origin)
const finish = { ...clock.skater.countdownFinish }
const clockSave = createSave({
  slot: 'slot-1',
  perspective: 'hero',
  leadSignature: 'magic-fire',
  stage: countdownStage,
  state: clock.state,
  story: { ...createStory(), current: null },
})
const clockLoad = loadSave(serializeSave(clockSave))
assert.ok(clockLoad.ok, clockLoad.ok ? '' : clockLoad.reason)
assert.deepEqual(
  clockLoad.save.state.units.find((u) => u.id === clock.skater.id)
    ?.countdownFinish,
  finish,
)
endTurn(clock.state)
assert.deepEqual({ x: clock.skater.x, y: clock.skater.y }, finish)
assert.equal(clock.skater.ap, 0)
assert.equal(clock.skater.countdownFinish, null)
const blockedClock = countdownBattle()
endTurn(blockedClock.state)
assert.ok(blockedClock.skater.countdownFinish)
blockedClock.hero.x = blockedClock.skater.countdownFinish.x
blockedClock.hero.y = blockedClock.skater.countdownFinish.y
endTurn(blockedClock.state)
assert.deepEqual({ x: blockedClock.skater.x, y: blockedClock.skater.y }, origin)
assert.equal(blockedClock.skater.countdownFinish, null)
const bellClock = countdownBattle()
endTurn(bellClock.state)
bellClock.hero.x = 2
bellClock.hero.y = 1
const bellAp = bellClock.hero.ap
assert.ok(interruptCountdownBell(bellClock.state))
assert.equal(bellClock.hero.ap, bellAp - 1)
assert.equal(interruptCountdownBell(bellClock.state), false)
assert.equal(bellClock.skater.countdownFinish, null)
const deadClock = countdownBattle()
endTurn(deadClock.state)
deadClock.skater.hp = 0
assert.ok(countdownPlan(deadClock.state, deadClock.skater))
assert.deepEqual({ x: deadClock.skater.x, y: deadClock.skater.y }, origin)
const forgedClock = structuredClone(clockSave)
forgedClock.state.units.find((u) => u.id === 'backdraft')!.countdownFinish =
  finish
const { checksum: _clock, ...forgedClockPayload } = forgedClock
forgedClock.checksum = saveChecksum(forgedClockPayload)
assert.equal(loadSave(serializeSave(forgedClock)).ok, false)

const mistakeStage = clonePreset('college-quad')
mistakeStage.encounter = 'mistake-makers'
assert.deepEqual(stageProblems(mistakeStage), [])
function mistakeBattle() {
  const state = trainingState(31, mistakeStage, { lead: 'magic-fire' })
  const drone = state.units.find((u) => u.team === 'rival')!
  const hero = state.units.find((u) => u.id === 'backdraft')!
  drone.x = 3
  drone.y = 1
  hero.x = 2
  hero.y = 1
  state.selected = hero.id
  for (const unit of state.units)
    if (unit.team === 'rival' && unit.id !== drone.id) unit.hp = 0
  return { state, drone, hero }
}
const calculation = mistakeBattle()
assert.equal(calculation.drone.henchmanName, 'Dot Matrix')
assert.equal(calculation.drone.identity, 'accident-genius')
assert.equal(calculation.drone.hp, 1)
const beforeError = calculation.hero.hp
endTurn(calculation.state)
assert.deepEqual(calculation.drone.errorTarget, { x: 2, y: 1 })
assert.equal(calculation.hero.hp, beforeError)
assert.ok(errorBurstContains(calculation.state, { x: 2, y: 1 }, { x: 2, y: 0 }))
assert.ok(
  !errorBurstContains(calculation.state, { x: 2, y: 1 }, { x: 1, y: 0 }),
)
assert.ok(
  !errorBurstContains(calculation.state, { x: 0, y: 0 }, { x: -1, y: 0 }),
)
const errorSave = createSave({
  slot: 'slot-1',
  perspective: 'hero',
  leadSignature: 'magic-fire',
  stage: mistakeStage,
  state: calculation.state,
  story: { ...createStory(), current: null },
})
const errorLoad = loadSave(serializeSave(errorSave))
assert.ok(errorLoad.ok, errorLoad.ok ? '' : errorLoad.reason)
assert.deepEqual(
  errorLoad.save.state.units.find((u) => u.id === calculation.drone.id)
    ?.errorTarget,
  { x: 2, y: 1 },
)
endTurn(calculation.state)
assert.equal(calculation.hero.hp, beforeError - 1)
assert.equal(calculation.drone.errorTarget, null)
const erased = mistakeBattle()
endTurn(erased.state)
const eraseAp = erased.hero.ap
assert.ok(eraseErrorCalculation(erased.state))
assert.equal(erased.hero.ap, eraseAp - 1)
assert.equal(eraseErrorCalculation(erased.state), false)
assert.equal(erased.drone.errorTarget, null)
const dodged = mistakeBattle()
endTurn(dodged.state)
dodged.hero.x = 1
dodged.hero.y = 0
assert.equal(eraseErrorCalculation(dodged.state), false)
const dodgeBefore = dodged.hero.hp
endTurn(dodged.state)
assert.equal(dodged.hero.hp, dodgeBefore)
const deadDrone = mistakeBattle()
endTurn(deadDrone.state)
deadDrone.drone.hp = 0
assert.ok(mistakePlan(deadDrone.state, deadDrone.drone))
assert.equal(deadDrone.hero.hp, beforeError)
const forgedError = structuredClone(errorSave)
forgedError.state.units.find((u) => u.id === 'backdraft')!.errorTarget = {
  x: 2,
  y: 1,
}
const { checksum: _error, ...forgedErrorPayload } = forgedError
forgedError.checksum = saveChecksum(forgedErrorPayload)
assert.equal(loadSave(serializeSave(forgedError)).ok, false)

const jingleStage = clonePreset('college-quad')
jingleStage.encounter = 'jinglejacks'
assert.deepEqual(stageProblems(jingleStage), [])
const jingle = trainingState(33, jingleStage, { lead: 'magic-fire' })
const chorus = jingle.units.find((u) => u.team === 'rival' && !u.henchmanType)!
const singers = jingle.units.filter((u) => u.henchmanType === 'jingle')
assert.equal(chorus.identity, 'accident-social')
assert.equal(singers.length, 2)
assert.equal(singers[0]!.henchmanName, 'Sponsor Moth')
assert.ok(singers.every((u) => u.hp === 1 && u.maxHp === 1))
Object.assign(chorus, { x: 2, y: 0 })
Object.assign(singers[0]!, { x: 3, y: 0 })
Object.assign(singers[1]!, { x: 4, y: 0 })
assert.equal(jingleReachBonus(jingle, chorus), 2)
assert.ok(jingleRelayAt(jingle, singers[1]!))
const rangeMap = { width: 9, height: 6, tiles: {} }
const relayShooter = {
  ...chorus,
  x: 0,
  y: 0,
  weapon: 'short' as const,
  reach: 0,
  ap: 2,
  fired: false,
  overwatch: true,
  statuses: [],
}
const distantHero = {
  ...jingle.units.find((u) => u.id === 'backdraft')!,
  x: 5,
  y: 0,
  statuses: [],
}
const bonus = jingleReachBonus(jingle, chorus)
assert.equal(chanceFrom(rangeMap, relayShooter, distantHero).clear, false)
assert.equal(
  chanceFrom(rangeMap, relayShooter, distantHero, { reachBonus: bonus }).clear,
  true,
)
assert.equal(
  resolveAttack({ seed: 1 }, rangeMap, relayShooter, distantHero),
  null,
)
assert.ok(
  resolveAttack(
    { seed: 1 },
    rangeMap,
    { ...relayShooter },
    { ...distantHero, statuses: [] },
    2,
    { reachBonus: bonus },
  ),
)
assert.equal(
  resolveOverwatch({ seed: 1 }, rangeMap, relayShooter, distantHero),
  null,
)
assert.ok(
  resolveOverwatch(
    { seed: 1 },
    rangeMap,
    { ...relayShooter },
    { ...distantHero, statuses: [] },
    { reachBonus: bonus },
  ),
)
assert.equal(
  chanceFrom(
    rangeMap,
    relayShooter,
    { ...distantHero, x: 7 },
    { reachBonus: bonus },
  ).clear,
  false,
)

singers[1]!.x = 5
assert.equal(jingleReachBonus(jingle, chorus), 0)
singers[1]!.x = 4
singers[1]!.hp = 0
assert.equal(jingleReachBonus(jingle, chorus), 0)
singers[1]!.hp = 1
const jingleHero = jingle.units.find((u) => u.id === 'backdraft')!
Object.assign(jingleHero, { x: 3, y: 1 })
jingle.selected = jingleHero.id
const jingleAp = jingleHero.ap
assert.ok(silenceJingleRelay(jingle))
assert.equal(jingleHero.ap, jingleAp - 1)
assert.equal(jingleReachBonus(jingle, chorus), 0)
assert.equal(silenceJingleRelay(jingle), false)
jingle.turn++
assert.equal(jingleReachBonus(jingle, chorus), 2)
const page = readFileSync(
  new URL('../../pages/admin/every-villain-tactics.vue', import.meta.url),
  'utf8',
)
assert.match(page, /data-testid="tactics-phase-warning"/)
assert.match(page, /data-testid="tactics-cinder-warning"/)
assert.match(page, /data-testid="tactics-hush-warning"/)
assert.match(page, /data-testid="tactics-drytap-warning"/)
assert.match(page, /data-testid="tactics-drytap-valve"/)
assert.match(page, /data-testid="tactics-countdown-warning"/)
assert.match(page, /data-testid="tactics-countdown-counter"/)
assert.match(page, /data-testid="tactics-error-warning"/)
assert.match(page, /data-testid="tactics-error-counter"/)
assert.match(page, /data-testid="tactics-jingle-relay"/)
assert.match(page, /data-testid="tactics-jingle-counter"/)
assert.match(page, /data-testid="studio-encounter-select"/)
// Loyalty/defection beats: routing an Accident crew's named captain makes
// the lowest-ranked surviving member stand down once, with authored lines.
const ACCIDENT_CREWS = [
  ['claim-cinders', 'accident-fire', 'cinder'],
  ['hushwings', 'accident-air', 'hush'],
  ['drytap-octopi', 'accident-water', 'drytap'],
  ['ninety-seconders', 'accident-discipline', 'countdown'],
  ['mistake-makers', 'accident-genius', 'mistake'],
  ['licensed-legends', 'accident-birthright', 'windup'],
  ['jinglejacks', 'accident-social', 'jingle'],
] as const
for (const signature of [
  'accident-fire',
  'accident-air',
  'accident-earth',
  'accident-water',
  'accident-discipline',
  'accident-genius',
  'accident-birthright',
  'accident-social',
] as const) {
  const species = henchmanForVillain(signature)
  assert.ok(species.loyalty && species.loyalty.length > 20, signature)
  assert.ok(species.defection && species.defection.length > 20, signature)
}
const defectionLines = new Set<string>()
for (const [encounter, signature, type] of ACCIDENT_CREWS) {
  const stage = clonePreset('college-quad')
  stage.encounter = encounter
  if (encounter === 'drytap-octopi')
    stage.activeHazards = [{ id: 'wet-valve', kind: 'water', x: 2, y: 1 }]
  assert.deepEqual(stageProblems(stage), [], encounter)
  const species = henchmanForVillain(signature)
  const fresh = () => {
    const state = trainingState(31, stage, { lead: 'magic-fire' })
    const crew = state.units.filter(
      (u) => u.team === 'rival' && u.henchmanType === type,
    )
    return { state, crew, captain: crew[0]! }
  }
  // Routing a rank-and-file member first triggers nothing.
  const rank = fresh()
  assert.ok(rank.crew.length >= 2, encounter)
  assert.equal(rank.captain.henchmanName, species.captain)
  rank.crew.at(-1)!.hp = 0
  assert.deepEqual(applyCrewDefections(rank.state), [], encounter)
  // Routing the captain makes the last surviving member stand down.
  const won = fresh()
  const defector = won.crew.at(-1)!
  const loyal = won.crew.slice(1, -1)
  if (type === 'cinder') defector.cinderTarget = { x: 2, y: 1 }
  won.captain.hp = 0
  const lines = applyCrewDefections(won.state)
  assert.deepEqual(lines, [
    species.captain + ': ' + species.loyalty,
    defector.henchmanName + ': ' + species.defection,
  ])
  defectionLines.add(species.defection!)
  assert.equal(defector.hp, 0)
  assert.equal(defector.crewDefected, true)
  if (type === 'cinder') assert.equal(defector.cinderTarget, null)
  assert.ok(
    loyal.every((u) => u.hp === 1 && !u.crewDefected),
    encounter,
  )
  assert.equal(won.state.log, lines[1])
  // Once per crew per battle.
  for (const u of loyal) u.hp = 0
  assert.deepEqual(applyCrewDefections(won.state), [])
  // The defection survives a save round-trip; a forged live defector does not.
  const save = createSave({
    slot: 'slot-1',
    perspective: 'hero',
    leadSignature: 'magic-fire',
    stage,
    state: won.state,
    story: { ...createStory(), current: null },
  })
  const loaded = loadSave(serializeSave(save))
  assert.ok(loaded.ok, loaded.ok ? '' : loaded.reason)
  assert.equal(
    loaded.save.state.units.find((u) => u.id === defector.id)?.crewDefected,
    true,
  )
  const forged = structuredClone(save)
  const living = forged.state.units.find((u) => u.team === 'squad')!
  living.crewDefected = true
  const { checksum: _forged, ...forgedPayload } = forged
  forged.checksum = saveChecksum(forgedPayload)
  assert.equal(loadSave(serializeSave(forged)).ok, false, encounter)
  // A captain routed after the whole crew already fell: no one left to defect.
  const alone = fresh()
  for (const u of alone.crew) u.hp = 0
  assert.deepEqual(applyCrewDefections(alone.state), [])
}
assert.equal(defectionLines.size, ACCIDENT_CREWS.length)
// Ronin retain the phase plan and now have an authored captain defection.
const roninCrew = trainingState(31, clonePreset('quad-portal-watch'))
roninCrew.units.find(
  (u) => u.team === 'rival' && u.henchmanType === 'phase',
)!.hp = 0
const roninSpecies = henchmanForVillain('alien-discipline')
assert.deepEqual(applyCrewDefections(roninCrew), [
  roninSpecies.captain + ': ' + roninSpecies.loyalty,
  'Ronin Initiate: ' + roninSpecies.defection,
])
// Every new Magic specialist is identity-bound, and its pending warning
// round-trips through actual canonical lair saves without changing roster stats.
for (const signature of [
  'magic-earth',
  'magic-water',
  'magic-discipline',
  'magic-genius',
  'magic-birthright',
  'magic-social',
] as const) {
  const stage = clonePreset('lair-' + signature)
  const battle = trainingState(31, stage, { lead: 'accident-fire' })
  const captain = battle.units.find(
    (unit) => magicCrewKind(unit) === signature,
  )!
  assert.equal(captain.maxHp, 1)
  assert.equal(henchmanTell(captain)?.type, signature)
  const hero = battle.units.find((unit) => unit.team === 'squad')!
  captain.magicCrewTarget = { x: hero.x, y: hero.y }
  if (signature === 'magic-birthright') captain.magicCrewRule = 'fire'
  assert.ok(magicCrewWarningAt(battle, hero))
  assert.ok(
    magicCrewCells(battle, signature, hero).some(
      (point) => gridDistance(point, hero) === 0,
    ),
  )
  const save = createSave({
    slot: 'slot-1',
    perspective: 'hero',
    leadSignature: 'accident-fire',
    stage,
    state: battle,
    story: { ...createStory(), current: null },
  })
  const loaded = loadSave(serializeSave(save))
  assert.ok(loaded.ok, stage.id)
  const loadedCaptain = loaded.save.state.units.find(
    (unit) => unit.id === captain.id,
  )!
  assert.deepEqual(loadedCaptain.magicCrewTarget, captain.magicCrewTarget)
  assert.equal(loadedCaptain.magicCrewRule, captain.magicCrewRule)
  const before = hero.hp
  if (signature === 'magic-birthright') hero.fired = true
  assert.equal(magicCrewPlan(battle, captain), true)
  assert.equal(captain.magicCrewTarget, null)
  assert.equal(magicCrewWarningAt(battle, hero), null)
  if (signature === 'magic-discipline')
    assert.ok(hero.statuses.includes('sealed'))
  if (signature === 'magic-birthright') assert.equal(hero.hp, before - 1)
  if (signature === 'magic-water') assert.equal(hero.hp, before)
}

// Controlled open-ground scenarios exercise the six effects independently of
// stage-specific walls. Canonical save/roster acceptance above uses real maps.
function magicFixture(
  signature:
    | 'magic-earth'
    | 'magic-water'
    | 'magic-genius'
    | 'magic-birthright'
    | 'magic-social',
) {
  const battle = trainingState(31, clonePreset('lair-' + signature), {
    lead: 'accident-fire',
  })
  battle.map = { width: 9, height: 9, tiles: {} }
  const captain = battle.units.find(
    (unit) => magicCrewKind(unit) === signature,
  )!
  const hero = battle.units.find((unit) => unit.team === 'squad')!
  const boss = battle.units.find((unit) => unit.lairMastermind)!
  battle.units = [hero, captain, boss]
  Object.assign(hero, { x: 4, y: 4, hp: 3, statuses: [] })
  Object.assign(captain, { x: 4, y: 1, magicCrewTarget: { x: 4, y: 4 } })
  Object.assign(boss, { x: 7, y: 7 })
  return { battle, captain, hero, boss }
}
{
  const { battle, captain, hero } = magicFixture('magic-earth')
  assert.equal(magicCrewPlan(battle, captain), true)
  assert.equal(hero.y, 3)
}
{
  const { battle, captain, hero } = magicFixture('magic-earth')
  hero.statuses.push('guarded')
  magicCrewPlan(battle, captain)
  assert.equal(hero.y, 4)
}
{
  const { battle, captain, hero } = magicFixture('magic-water')
  hero.x = 5
  magicCrewPlan(battle, captain)
  assert.equal(hero.hp, 2)
}
{
  const { battle, captain, hero } = magicFixture('magic-genius')
  assert.equal(magicCrewWarningAt(battle, { x: 3, y: 3 }), 'VERTEX')
  magicCrewPlan(battle, captain)
  assert.equal(hero.hp, 2)
}
{
  const { battle, captain, hero } = magicFixture('magic-genius')
  Object.assign(hero, { x: 3, y: 3 })
  magicCrewPlan(battle, captain)
  assert.equal(hero.hp, 3)
}
{
  const { battle, captain, hero } = magicFixture('magic-birthright')
  captain.magicCrewRule = 'fire'
  hero.moved = true
  hero.fired = false
  assert.equal(magicCrewWarningAt(battle, hero), 'NO FIRE')
  magicCrewPlan(battle, captain)
  assert.equal(hero.hp, 3)
}
{
  const { battle, captain, hero, boss } = magicFixture('magic-social')
  Object.assign(boss, { x: 4, y: 2, ap: 2, moved: false })
  captain.magicCrewTarget = { x: boss.x, y: boss.y }
  const before = gridDistance(boss, hero)
  magicCrewPlan(battle, captain)
  assert.ok(gridDistance(boss, hero) < before)
  assert.equal(boss.ap, 1)
}
// All canonical Technology crews have original dialogue and one-hit
// specialist behavior. Exercise their exact roster and persisted warnings.
const TECH_SIGNATURES = [
  'tech-fire',
  'tech-air',
  'tech-earth',
  'tech-water',
  'tech-discipline',
  'tech-genius',
  'tech-birthright',
  'tech-social',
] as const
for (const signature of TECH_SIGNATURES) {
  const stage = clonePreset('lair-' + signature)
  const species = henchmanForVillain(signature)
  assert.ok(species.loyalty && species.defection)
  const battle = trainingState(31, stage, { lead: 'magic-fire' })
  const captain = battle.units.find(
    (unit) => unit.henchmanName === species.captain,
  )!
  const member = battle.units.find(
    (unit) => unit.henchmanName === species.name,
  )!
  assert.equal(techCrewKind(captain), signature)
  assert.equal(henchmanTell(member)?.type, signature)
  assert.equal(captain.maxHp, 1)
  assert.equal(member.maxHp, 1)
  const hero = battle.units.find((unit) => unit.team === 'squad')!
  captain.techCrewTarget = { x: hero.x, y: hero.y }
  assert.ok(techCrewWarningAt(battle, hero), signature)
  const save = createSave({
    slot: 'slot-1',
    perspective: 'hero',
    leadSignature: 'magic-fire',
    stage,
    state: battle,
    story: { ...createStory(), current: null },
  })
  const loaded = loadSave(serializeSave(save))
  assert.ok(loaded.ok, stage.id)
  assert.deepEqual(
    loaded.save.state.units.find((unit) => unit.id === captain.id)
      ?.techCrewTarget,
    captain.techCrewTarget,
  )
  captain.hp = 0
  assert.deepEqual(applyCrewDefections(battle), [
    species.captain + ': ' + species.loyalty,
    species.name + ': ' + species.defection,
  ])
  assert.equal(member.crewDefected, true)
  assert.equal(techCrewWarningAt(battle, hero), null)
}

function techFixture(signature: (typeof TECH_SIGNATURES)[number]) {
  const stage = clonePreset('lair-' + signature)
  const battle = trainingState(31, stage, { lead: 'magic-fire' })
  battle.map = { width: 9, height: 9, tiles: {} }
  const captain = battle.units.find((unit) => techCrewKind(unit) === signature)!
  const hero = battle.units.find((unit) => unit.team === 'squad')!
  const boss = battle.units.find((unit) => unit.lairMastermind)!
  battle.units = [hero, captain, boss]
  Object.assign(hero, { x: 4, y: 4, hp: 3, statuses: [], ap: 2 })
  Object.assign(captain, { x: 4, y: 1, techCrewTarget: { x: 4, y: 4 } })
  Object.assign(boss, {
    x: 4,
    y: 2,
    ap: 2,
    moved: false,
    fired: false,
    statuses: [],
  })
  return { battle, captain, hero, boss }
}
{
  const { battle, captain, hero } = techFixture('tech-air')
  techCrewPlan(battle, captain)
  assert.ok(hero.statuses.includes('sealed'))
}
{
  const { battle, captain, hero } = techFixture('tech-earth')
  captain.techCrewTarget = { x: 5, y: 4 }
  const before = movementCost(battle, hero, captain.techCrewTarget)
  techCrewPlan(battle, captain)
  assert.equal(techCrewObstacleAt(battle, { x: 5, y: 4 }), 'BARRICADE')
  assert.equal(movementCost(battle, hero, { x: 5, y: 4 }), before + 1)
  techCrewPlan(battle, captain)
  assert.equal(techCrewObstacleAt(battle, { x: 5, y: 4 }), null)
}
{
  const { battle, captain, hero } = techFixture('tech-earth')
  techCrewPlan(battle, captain)
  assert.equal(techCrewObstacleAt(battle, hero), null)
}
{
  const { battle, captain, boss } = techFixture('tech-water')
  boss.statuses.push('marked')
  captain.techCrewTarget = { x: boss.x, y: boss.y }
  techCrewPlan(battle, captain)
  assert.ok(boss.statuses.includes('guarded'))
  assert.ok(!boss.statuses.includes('marked'))
  assert.equal(boss.fired, true)
}
{
  const { battle, captain, hero, boss } = techFixture('tech-discipline')
  captain.techCrewTarget = { x: boss.x, y: boss.y }
  const before = gridDistance(boss, hero)
  techCrewPlan(battle, captain)
  assert.ok(gridDistance(boss, hero) < before)
  assert.equal(boss.ap, 1)
}
{
  const { battle, captain } = techFixture('tech-genius')
  // The authored lair has live fire at (5, 2), which must block a leap.
  captain.techCrewTarget = { x: 5, y: 2 }
  techCrewPlan(battle, captain)
  assert.deepEqual({ x: captain.x, y: captain.y }, { x: 4, y: 1 })
  assert.equal(captain.techCrewActive, undefined)
  captain.techCrewTarget = { x: 5, y: 0 }
  techCrewPlan(battle, captain)
  assert.deepEqual({ x: captain.x, y: captain.y }, { x: 5, y: 0 })
  assert.equal(techCrewObstacleAt(battle, { x: 5, y: 1 }), 'STICKY')
}
{
  const { battle, captain, boss } = techFixture('tech-birthright')
  captain.techCrewTarget = { x: boss.x, y: boss.y }
  techCrewPlan(battle, captain)
  assert.ok(boss.statuses.includes('guarded'))
  assert.equal(boss.moved, true)
}
{
  const { battle, captain, hero } = techFixture('tech-social')
  captain.techCrewTarget = { x: 5, y: 4 }
  hero.overwatch = true
  techCrewPlan(battle, captain)
  assert.equal(hero.overwatch, false)
  assert.equal(captain.hp, 1)
  assert.equal(battle.units.length, 3)
}
{
  const { battle, captain } = techFixture('tech-fire')
  const prop = battle.rules!.props[0]!
  captain.techCrewTarget = { x: prop.x, y: prop.y }
  const live = battle.field!.props.find((entry) => entry.id === prop.id)!
  const before = live.hp
  techCrewPlan(battle, captain)
  assert.equal(live.hp, before - 1)
}

// Verify the AI actually chooses its own legal telegraph, rather than
// only testing effects with a manually injected warning.
for (const signature of TECH_SIGNATURES) {
  const { battle, captain } = techFixture(signature)
  captain.techCrewTarget = null
  captain.ap = 2
  assert.equal(techCrewPlan(battle, captain), true, signature)
  assert.ok(captain.techCrewTarget, signature)
  assert.ok(techCrewWarningAt(battle, captain.techCrewTarget), signature)
  assert.equal(captain.ap, 0, signature)
}
{
  const { battle, captain, hero } = techFixture('tech-fire')
  const prop = battle.rules!.props[0]!
  Object.assign(hero, { x: prop.x, y: prop.y })
  hero.statuses.push('guarded')
  captain.techCrewTarget = { x: prop.x, y: prop.y }
  const live = battle.field!.props.find((entry) => entry.id === prop.id)!
  const before = live.hp
  techCrewPlan(battle, captain)
  assert.equal(live.hp, before)
}
{
  const { battle, captain, hero } = techFixture('tech-social')
  captain.techCrewTarget = { x: hero.x, y: hero.y }
  hero.overwatch = true
  techCrewPlan(battle, captain)
  assert.equal(hero.overwatch, true)
}

const ALIEN_SIGNATURES = [
  'alien-fire',
  'alien-air',
  'alien-earth',
  'alien-water',
  'alien-discipline',
  'alien-genius',
  'alien-birthright',
  'alien-social',
] as const
for (const signature of ALIEN_SIGNATURES) {
  const stage = clonePreset('lair-' + signature)
  const species = henchmanForVillain(signature)
  assert.ok(species.loyalty && species.defection)
  const battle = trainingState(31, stage, { lead: 'accident-fire' })
  const captain = battle.units.find(
    (unit) => unit.henchmanName === species.captain,
  )!
  const member = battle.units.find(
    (unit) => unit.henchmanName === species.name,
  )!
  assert.equal(captain.maxHp, 1)
  assert.equal(member.maxHp, 1)
  if (signature === 'alien-discipline') {
    assert.equal(captain.henchmanType, 'phase')
  } else {
    assert.equal(alienCrewKind(captain), signature)
    assert.equal(henchmanTell(member)?.type, signature)
    const hero = battle.units.find((unit) => unit.team === 'squad')!
    captain.alienCrewTarget = { x: hero.x, y: hero.y }
    if (
      ['alien-air', 'alien-earth', 'alien-birthright', 'alien-social'].includes(
        signature,
      )
    ) {
      const other = battle.units.find(
        (unit) => unit.team === 'squad' && unit.id !== hero.id,
      )!
      captain.alienCrewCounter = { x: other.x, y: other.y }
    }
    assert.ok(alienCrewWarningAt(battle, hero))
    const save = createSave({
      slot: 'slot-1',
      perspective: 'hero',
      leadSignature: 'accident-fire',
      stage,
      state: battle,
      story: { ...createStory(), current: null },
    })
    const loaded = loadSave(serializeSave(save))
    assert.ok(loaded.ok, signature)
    assert.deepEqual(
      loaded.save.state.units.find((unit) => unit.id === captain.id)
        ?.alienCrewTarget,
      captain.alienCrewTarget,
    )
  }
  captain.hp = 0
  assert.deepEqual(applyCrewDefections(battle), [
    species.captain + ': ' + species.loyalty,
    species.name + ': ' + species.defection,
  ])
  assert.equal(member.crewDefected, true)
}
function alienFixture(
  signature: Exclude<(typeof ALIEN_SIGNATURES)[number], 'alien-discipline'>,
) {
  const battle = trainingState(31, clonePreset('lair-' + signature), {
    lead: 'accident-fire',
  })
  battle.map = { width: 9, height: 9, tiles: {} }
  const captain = battle.units.find(
    (unit) => alienCrewKind(unit) === signature,
  )!
  const [hero, partner] = battle.units.filter((unit) => unit.team === 'squad')
  const boss = battle.units.find((unit) => unit.lairMastermind)!
  battle.units = [hero!, partner!, captain, boss]
  battle.selected = hero!.id
  Object.assign(hero!, { x: 4, y: 4, hp: 3, ap: 2, moved: false, statuses: [] })
  Object.assign(partner!, {
    x: 5,
    y: 4,
    hp: 3,
    ap: 2,
    moved: false,
    statuses: [],
  })
  Object.assign(captain, { x: 4, y: 2, ap: 2, alienCrewTarget: { x: 4, y: 4 } })
  Object.assign(boss, { x: 7, y: 7 })
  return { battle, captain, hero: hero!, partner: partner! }
}
{
  const { battle, captain, hero, partner } = alienFixture('alien-fire')
  partner.statuses.push('guarded')
  alienCrewPlan(battle, captain)
  assert.equal(hero.hp, 2)
  assert.equal(partner.hp, 3)
}
{
  const { battle, captain, hero } = alienFixture('alien-air')
  captain.alienCrewTarget = { x: 3, y: 4 }
  captain.alienCrewCounter = { x: 3, y: 3 }
  const before = movementCost(battle, hero, captain.alienCrewTarget)
  alienCrewPlan(battle, captain)
  assert.equal(alienCrewWarningAt(battle, { x: 3, y: 4 }), 'ANNEXED')
  assert.equal(movementCost(battle, hero, { x: 3, y: 4 }), before + 1)
}
{
  const { battle, captain, hero, partner } = alienFixture('alien-earth')
  captain.alienCrewCounter = { x: 3, y: 4 }
  alienCrewPlan(battle, captain)
  assert.equal(alienCrewWarningAt(battle, hero), 'CASED')
  assert.equal(availableMove(battle, { x: 4, y: 5 }), false)
  captain.hp = 0
  assert.equal(availableMove(battle, { x: 4, y: 5 }), true)
  captain.hp = 1
  captain.alienCrewTarget = { x: hero.x, y: hero.y }
  captain.alienCrewCounter = { x: partner.x, y: partner.y }
  alienCrewPlan(battle, captain)
  assert.equal(captain.alienCrewActive, null)
}
{
  const { battle, captain, hero } = alienFixture('alien-water')
  battle.rules!.hazards = [{ id: 'test-water', kind: 'water', x: 4, y: 6 }]
  alienCrewPlan(battle, captain)
  assert.deepEqual({ x: hero.x, y: hero.y }, { x: 4, y: 5 })
}
{
  const { battle, captain, hero } = alienFixture('alien-water')
  hero.statuses.push('guarded')
  alienCrewPlan(battle, captain)
  assert.equal(hero.y, 4)
}
{
  const { battle, captain, hero } = alienFixture('alien-genius')
  hero.power = 'mutant-earth'
  hero.powerSpent = false
  hero.powerCooldown = 1
  alienCrewPlan(battle, captain)
  assert.equal(hero.powerCooldown, 2)
}
{
  const { battle, captain, partner } = alienFixture('alien-birthright')
  captain.alienCrewTarget = { x: 3, y: 4 }
  captain.alienCrewCounter = { x: 4, y: 5 }
  partner.x = 3
  partner.y = 4
  alienCrewPlan(battle, captain)
  assert.deepEqual({ x: captain.x, y: captain.y }, { x: 4, y: 2 })
  partner.x = 5
  captain.ap = 2
  captain.alienCrewTarget = { x: 3, y: 4 }
  captain.alienCrewCounter = { x: 4, y: 5 }
  battle.field!.fire = []
  battle.rules!.hazards = []
  alienCrewPlan(battle, captain)
  assert.deepEqual({ x: captain.x, y: captain.y }, { x: 4, y: 5 })
}
{
  const { battle, captain, hero, partner } = alienFixture('alien-social')
  captain.alienCrewCounter = { x: partner.x, y: partner.y }
  alienCrewPlan(battle, captain)
  assert.deepEqual(captain.alienCrewLink, [hero.id, partner.id])
  assert.equal(alienMovementSurcharge(battle, hero, { x: 3, y: 4 }), 1)
  assert.equal(alienMovementSurcharge(battle, hero, { x: 5, y: 4 }), 0)
  captain.hp = 0
  assert.equal(alienMovementSurcharge(battle, hero, { x: 3, y: 4 }), 0)
}

const PSYCHIC_SIGNATURES = [
  'psychic-fire',
  'psychic-air',
  'psychic-earth',
  'psychic-water',
  'psychic-discipline',
  'psychic-genius',
  'psychic-birthright',
  'psychic-social',
] as const
for (const signature of PSYCHIC_SIGNATURES) {
  const stage = clonePreset('lair-' + signature)
  const species = henchmanForVillain(signature)
  assert.ok(species.loyalty && species.defection)
  const battle = trainingState(31, stage, { lead: 'accident-fire' })
  const captain = battle.units.find(
    (unit) => unit.henchmanName === species.captain,
  )!
  const member = battle.units.find(
    (unit) => unit.henchmanName === species.name,
  )!
  const hero = battle.units.find((unit) => unit.team === 'squad')!
  assert.equal(captain.maxHp, 1)
  assert.equal(member.maxHp, 1)
  assert.equal(psychicCrewKind(captain), signature)
  assert.equal(henchmanTell(member)?.type, signature)
  captain.psychicCrewTarget = { x: hero.x, y: hero.y }
  if (signature === 'psychic-air') {
    const other = battle.units.find(
      (unit) => unit.team === 'squad' && unit.id !== hero.id,
    )!
    captain.psychicCrewCounter = { x: other.x, y: other.y }
  }
  assert.ok(psychicCrewWarningAt(battle, hero))
  const save = createSave({
    slot: 'slot-1',
    perspective: 'hero',
    leadSignature: 'accident-fire',
    stage,
    state: battle,
    story: { ...createStory(), current: null },
  })
  const loaded = loadSave(serializeSave(save))
  assert.ok(loaded.ok, signature)
  assert.deepEqual(
    loaded.save.state.units.find((unit) => unit.id === captain.id)
      ?.psychicCrewTarget,
    captain.psychicCrewTarget,
  )
  captain.hp = 0
  assert.deepEqual(applyCrewDefections(battle), [
    species.captain + ': ' + species.loyalty,
    species.name + ': ' + species.defection,
  ])
  assert.equal(member.crewDefected, true)
}
function psychicFixture(signature: (typeof PSYCHIC_SIGNATURES)[number]) {
  const battle = trainingState(31, clonePreset('lair-' + signature), {
    lead: 'accident-fire',
  })
  battle.map = { width: 9, height: 9, tiles: {} }
  const captain = battle.units.find(
    (unit) => psychicCrewKind(unit) === signature,
  )!
  const [hero, partner] = battle.units.filter((unit) => unit.team === 'squad')
  const boss = battle.units.find((unit) => unit.lairMastermind)!
  battle.units = [hero!, partner!, captain, boss]
  battle.selected = hero!.id
  Object.assign(hero!, { x: 4, y: 4, hp: 3, ap: 2, moved: false, statuses: [] })
  Object.assign(partner!, {
    x: 5,
    y: 4,
    hp: 3,
    ap: 2,
    moved: false,
    statuses: [],
  })
  Object.assign(captain, {
    x: 4,
    y: 2,
    ap: 2,
    psychicCrewTarget: { x: 4, y: 4 },
  })
  Object.assign(boss, { x: 7, y: 7 })
  battle.field!.fire = []
  battle.rules!.hazards = []
  return { battle, captain, hero: hero!, partner: partner!, boss }
}
{
  const { battle, captain, hero } = psychicFixture('psychic-fire')
  battle.civilians = []
  psychicCrewPlan(battle, captain)
  assert.equal(hero.hp, 2)
  assert.equal(psychicCrewWarningAt(battle, hero), 'BURNING')
  psychicOnMove(battle, hero)
  assert.equal(hero.hp, 1)
}
{
  const { battle, captain, hero } = psychicFixture('psychic-fire')
  battle.civilians = [
    { id: 'witness', name: 'Witness', x: 4, y: 5, status: 'rescued' },
  ]
  psychicCrewPlan(battle, captain)
  assert.equal(hero.hp, 3)
  assert.equal(captain.psychicCrewActive ?? null, null)
}
{
  const { battle, captain, hero } = psychicFixture('psychic-air')
  battle.map = {
    ...battle.map,
    tiles: { '4,4': { elevation: 0, cover: { north: 'full' } } },
  }
  captain.psychicCrewCounter = { x: 3, y: 4 }
  psychicCrewPlan(battle, captain)
  assert.equal(tileAt(psychicShotMap(battle), hero).cover, undefined)
  assert.ok(tileAt(battle.map, hero).cover)
  captain.hp = 0
  assert.ok(tileAt(psychicShotMap(battle), hero).cover)
}
{
  const { battle, captain, hero } = psychicFixture('psychic-earth')
  psychicCrewPlan(battle, captain)
  assert.ok(hero.statuses.includes('suppressed'))
}
{
  const { battle, captain, hero } = psychicFixture('psychic-water')
  captain.psychicCrewTarget = { x: 3, y: 4 }
  const before = movementCost(battle, hero, captain.psychicCrewTarget)
  psychicCrewPlan(battle, captain)
  assert.equal(movementCost(battle, hero, { x: 3, y: 4 }), before + 1)
  assert.equal(psychicCrewWarningAt(battle, { x: 3, y: 4 }), 'GRIEF')
}
{
  const { battle, captain, hero } = psychicFixture('psychic-discipline')
  battle.map = { ...battle.map, tiles: { '4,3': { elevation: 0, wall: true } } }
  captain.psychicCrewTarget = { x: 4, y: 4 }
  hero.x = 3
  psychicCrewPlan(battle, captain)
  assert.deepEqual({ x: captain.x, y: captain.y }, { x: 4, y: 4 })
  assert.ok(hero.statuses.includes('suppressed'))
}
{
  const { battle, captain, hero } = psychicFixture('psychic-genius')
  psychicOnMove(battle, hero)
  assert.ok(hero.statuses.includes('marked'))
  psychicCrewPlan(battle, captain)
  assert.ok(hero.statuses.includes('suppressed'))
}
{
  const { battle, captain, hero } = psychicFixture('psychic-birthright')
  psychicCrewPlan(battle, captain)
  assert.equal(hero.hp, 2)
}
{
  const { battle, captain, hero, boss } = psychicFixture('psychic-social')
  Object.assign(boss, { x: 4, y: 1 })
  captain.psychicCrewTarget = { x: boss.x, y: boss.y }
  psychicCrewPlan(battle, captain)
  assert.equal(psychicDecoyFor(battle, hero, boss)?.id, captain.id)
  const hp = boss.hp
  assert.ok(fireSelected(battle, boss))
  assert.equal(boss.hp, hp)
}

console.log(
  'Every Villain lackeys: teleporting Wombat Ronin exits and jams, wind-up Licensed Legends swarm and seals, one-hit SPECIES crews, Accident captain loyalty/defection beats, saves and studio line-ups verified.',
)
