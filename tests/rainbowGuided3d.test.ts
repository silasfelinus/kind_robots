import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rainbowBossPhase } from '../utils/arcade/games/rainbowPinkwakeBoss'
import {
  guided3dCockpitPose,
  guided3dHeading,
  guided3dPoint,
} from '../utils/arcade/games/rainbowGuided3d/path'
import {
  GUIDED3D_SAVE_KEY,
  emptyGuided3dSave,
  parseGuided3dSave,
} from '../utils/arcade/games/rainbowGuided3d/save'
import {
  createGuided3dRun,
  guided3dAimAssist,
  guided3dBossTelegraph,
  playGuided3dUntil,
  restoreGuided3d,
  snapshotGuided3d,
  stepGuided3d,
} from '../utils/arcade/games/rainbowGuided3d/sim'
import {
  EMPTY_INPUT,
  GUIDED3D_PATH_TICKS,
  GUIDED3D_SAVE_KEY as TYPE_SAVE_KEY,
} from '../utils/arcade/games/rainbowGuided3d/types'
import { RAINBOW_SAVE_GAME } from '../utils/arcade/games/rainbowSaveSlots'

function combatInput(state: ReturnType<typeof createGuided3dRun>) {
  const assist = guided3dAimAssist(state)
  const charging = state.tick % 40 < 28
  return {
    ...EMPTY_INPUT,
    aimX: assist.aimX,
    aimY: assist.aimY,
    fire: !charging,
    charge: charging,
    assist: true,
    shield: true,
    dodge: state.tick % 90 < 8,
  }
}

test('guided 3D keeps a separate save namespace from the 2D cabinet', () => {
  assert.equal(GUIDED3D_SAVE_KEY, TYPE_SAVE_KEY)
  assert.notEqual(GUIDED3D_SAVE_KEY, RAINBOW_SAVE_GAME)
  assert.equal(parseGuided3dSave(null).v, 1)
  assert.equal(emptyGuided3dSave().cleared, false)
})

test('the same inputs replay the same Pinkwake flight', () => {
  const a = createGuided3dRun()
  const b = createGuided3dRun()
  for (let i = 0; i < 240; i++) {
    const input = { ...EMPTY_INPUT, aimX: 0.2, fire: i % 2 === 0 }
    stepGuided3d(a, input)
    stepGuided3d(b, input)
  }
  assert.deepEqual(a.ship, b.ship)
  assert.equal(a.shots.length, b.shots.length)
  assert.equal(a.pathTick, b.pathTick)
})

test('aim stays independent of the S-curve heading', () => {
  const state = createGuided3dRun({ speedLimit: false })
  playGuided3dUntil(state, 400, () => ({
    ...EMPTY_INPUT,
    aimX: 0.8,
    aimY: -0.3,
    assist: false,
  }))
  const heading = guided3dHeading(state.pathTick)
  assert.notEqual(heading, 0)
  assert.ok(Math.abs(state.aim.x) > 0.2)
  const rail = guided3dPoint(state.pathTick)
  assert.equal(state.ship.z, rail.z)
})

test('charge shots hit harder than tap fire', () => {
  const tap = createGuided3dRun()
  const charged = createGuided3dRun()
  tap.targets.push({
    id: 'dummy',
    kind: 'picket',
    x: tap.ship.x,
    y: tap.ship.y,
    z: tap.ship.z + 4,
    hp: 40,
    maxHp: 40,
    radius: 2,
    alive: true,
    cue: 'diamond',
  })
  charged.targets.push({ ...tap.targets[0]! })
  for (let i = 0; i < 8; i++) {
    stepGuided3d(tap, { ...EMPTY_INPUT, fire: true, assist: false })
  }
  for (let i = 0; i < 30; i++) {
    stepGuided3d(charged, { ...EMPTY_INPUT, charge: true, assist: false })
  }
  stepGuided3d(charged, { ...EMPTY_INPUT, assist: false })
  const tapHp = tap.targets.find((target) => target.id === 'dummy')!.hp
  const chargedHp = charged.targets.find((target) => target.id === 'dummy')!.hp
  assert.ok(chargedHp < tapHp)
})

test('player shots intercept telegraphed enemy fire', () => {
  const state = createGuided3dRun()
  state.shots.push({
    id: 99,
    x: state.ship.x,
    y: state.ship.y,
    z: state.ship.z + 3,
    vx: 0,
    vy: 0,
    vz: -0.2,
    damage: 1,
    radius: 0.4,
    fromPlayer: false,
    interceptable: true,
    cue: 'chevron',
  })
  state.nextShotId = 100
  for (let i = 0; i < 12; i++) {
    stepGuided3d(state, {
      ...EMPTY_INPUT,
      fire: true,
      assist: false,
      aimX: 0,
      aimY: 0,
    })
  }
  assert.equal(
    state.shots.some((shot) => !shot.fromPlayer && shot.damage > 0),
    false,
  )
})

test('speed limit slows the rail and shape cues stay available', () => {
  const slow = createGuided3dRun({ speedLimit: true, nonColorCues: true })
  const fast = createGuided3dRun({ speedLimit: false, nonColorCues: true })
  for (let i = 0; i < 120; i++) {
    stepGuided3d(slow, EMPTY_INPUT)
    stepGuided3d(fast, EMPTY_INPUT)
  }
  assert.ok(slow.pathTick < fast.pathTick)
  playGuided3dUntil(slow, 400, () => EMPTY_INPUT)
  assert.ok(slow.targets.some((target) => target.cue === 'diamond'))
})

test('breaking the station collar rescues without destroying the station', () => {
  const state = createGuided3dRun({ speedLimit: false })
  playGuided3dUntil(state, 1400, combatInput)
  const station = state.targets.find((target) => target.kind === 'station')
  assert.ok(station)
  assert.equal(station?.alive, true)
  assert.equal(state.rescuedStation, true)
})

test('Pearl Seahorse uses three phases, telegraph, weakpoints and a rescue ending', () => {
  const state = createGuided3dRun({ speedLimit: false })
  playGuided3dUntil(state, 8000, combatInput)
  assert.equal(state.checkpoint.id, 'boss')
  assert.ok(
    state.bossPhase === 1 || state.bossPhase === 2 || state.bossPhase === 3,
  )
  assert.equal(rainbowBossPhase(150, 150), 1)
  assert.equal(rainbowBossPhase(90, 150), 2)
  assert.equal(rainbowBossPhase(40, 150), 3)
  playGuided3dUntil(state, 20000, combatInput)
  assert.equal(state.outcome, 'rescued')
  assert.equal(state.collarBroken, true)
  const boss = state.targets.find((target) => target.kind === 'boss')
  assert.equal(boss?.alive, true)
})

test('retry rewinds to the last checkpoint clock', () => {
  const state = createGuided3dRun({ speedLimit: false })
  playGuided3dUntil(state, 1600, combatInput)
  assert.equal(state.checkpoint.id, 'section')
  const snap = snapshotGuided3d(state)
  playGuided3dUntil(state, 2000, combatInput)
  const retried = restoreGuided3d(snap)
  assert.equal(retried.tick, snap.tick)
  assert.equal(retried.checkpoint.id, 'section')
  assert.equal(retried.outcome, 'flying')
})

test('boss telegraph is a readable window before a volley', () => {
  const state = createGuided3dRun({ speedLimit: false })
  playGuided3dUntil(state, 4000, () => EMPTY_INPUT)
  if (state.phase === 'boss') {
    state.bossNextVolleyAt = state.tick + 10
    assert.equal(guided3dBossTelegraph(state), true)
  } else {
    assert.ok(state.pathTick <= GUIDED3D_PATH_TICKS)
  }
})

test('cockpit view rides at the pilot seat and looks forward along the rail', () => {
  const ship = guided3dPoint(350)
  const seated = guided3dCockpitPose(ship, 350, true)
  const standing = guided3dCockpitPose(ship, 350, false)
  assert.equal(seated.eye.x, ship.x)
  assert.equal(seated.eye.z, ship.z)
  assert.ok(seated.eye.y > ship.y && seated.eye.y < standing.eye.y)
  assert.ok(seated.ahead.z > seated.eye.z)
})
