import {
  BOSS_MAX_HP,
  BOSS_TELEGRAPH_FRAMES,
  DEFAULT_COMFORT,
  GUIDED3D_PATH_TICKS,
  GUIDED3D_SECTION_TICK,
  GUIDED3D_STATION_TICK,
  type Guided3dComfort,
  type Guided3dInput,
  type Guided3dShot,
  type Guided3dState,
  type Guided3dTarget,
  type Vec3,
} from './types'
import {
  clamp,
  guided3dHeading,
  guided3dPoint,
  guided3dTangent,
  length3,
  normalize3,
  offsetAlongRail,
} from './path'
import { rainbowBossPhase } from '../rainbowPinkwakeBoss'

const PICKET_TICKS = [180, 300, 420, 540, 660, 840, 1020, 1200, 1380, 1560]

function copyState(state: Guided3dState): Guided3dState {
  return structuredClone(state)
}

function dist(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

function shotHits(shot: Guided3dShot, target: Vec3, radius: number): boolean {
  const prev = {
    x: shot.x - shot.vx,
    y: shot.y - shot.vy,
    z: shot.z - shot.vz,
  }
  const steps = 4
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const point = {
      x: prev.x + (shot.x - prev.x) * t,
      y: prev.y + (shot.y - prev.y) * t,
      z: prev.z + (shot.z - prev.z) * t,
    }
    if (dist(point, target) <= shot.radius + radius) return true
  }
  return false
}

function addShot(state: Guided3dState, shot: Omit<Guided3dShot, 'id'>): void {
  state.shots.push({ ...shot, id: state.nextShotId++ })
}

function crossed(prev: number, next: number, mark: number): boolean {
  return prev < mark && next >= mark
}

function spawnPickets(state: Guided3dState, prevPath: number): void {
  for (const spawnAt of PICKET_TICKS) {
    if (!crossed(prevPath, state.pathTick, spawnAt)) continue
    if (state.targets.some((target) => target.id === `picket-${spawnAt}`)) {
      continue
    }
    const side = spawnAt % 360 === 0 ? 1 : -1
    const pos = offsetAlongRail(state.pathTick, side * 4.2, 0.6, 18)
    state.targets.push({
      id: `picket-${spawnAt}`,
      kind: 'picket',
      ...pos,
      hp: 24,
      maxHp: 24,
      radius: 1.3,
      alive: true,
      cue: 'diamond',
    })
  }
}

function spawnStation(state: Guided3dState, prevPath: number): void {
  if (!crossed(prevPath, state.pathTick, GUIDED3D_STATION_TICK)) return
  if (state.targets.some((target) => target.kind === 'station')) return
  const station = offsetAlongRail(state.pathTick, 0, -0.4, 16)
  const collar = offsetAlongRail(state.pathTick, 0.2, 0.8, 16)
  state.targets.push({
    id: 'station',
    kind: 'station',
    ...station,
    hp: 999,
    maxHp: 999,
    radius: 2.2,
    alive: true,
    cue: 'ring',
  })
  state.targets.push({
    id: 'station-collar',
    kind: 'collar',
    ...collar,
    hp: 36,
    maxHp: 36,
    radius: 1.1,
    alive: true,
    cue: 'collar',
  })
}

function spawnBoss(state: Guided3dState): void {
  if (state.targets.some((target) => target.kind === 'boss')) return
  const body = offsetAlongRail(GUIDED3D_PATH_TICKS, 0, 2.4, 22)
  state.targets.push({
    id: 'pearl-seahorse',
    kind: 'boss',
    ...body,
    hp: state.bossHp,
    maxHp: state.bossMaxHp,
    radius: 4.6,
    alive: true,
    cue: 'ring',
  })
  state.targets.push({
    id: 'pearl-pod',
    kind: 'pod',
    x: body.x + 2.4,
    y: body.y - 0.4,
    z: body.z - 1.2,
    hp: 40,
    maxHp: 40,
    radius: 1.2,
    alive: true,
    cue: 'diamond',
  })
  state.targets.push({
    id: 'boss-collar',
    kind: 'boss-collar',
    x: body.x - 1.6,
    y: body.y + 1.8,
    z: body.z,
    hp: 48,
    maxHp: 48,
    radius: 1.15,
    alive: true,
    cue: 'collar',
  })
}

function liveTargets(state: Guided3dState): Guided3dTarget[] {
  return state.targets.filter((target) => target.alive)
}

export function guided3dAimAssist(state: Guided3dState): {
  aimX: number
  aimY: number
} {
  const ahead = (target: { z: number }) => target.z >= state.ship.z - 1
  const preferred = liveTargets(state).filter((target) => {
    if (!ahead(target)) return false
    if (state.phase === 'boss') {
      if (target.kind === 'boss-collar') return state.bossPhase >= 3
      if (target.kind === 'pod') return state.bossPhase >= 2
      return false
    }
    return target.kind === 'collar'
  })
  const threats = [
    ...preferred,
    ...liveTargets(state).filter(
      (target) =>
        ahead(target) &&
        target.kind !== 'station' &&
        !preferred.some((entry) => entry.id === target.id),
    ),
    ...state.shots.filter((shot) => !shot.fromPlayer && ahead(shot)),
  ]
  if (!threats.length) return { aimX: 0, aimY: 0 }
  const nearest = (preferred[0] ??
    threats
      .slice()
      .sort(
        (a, b) => dist(a, state.ship) - dist(b, state.ship) || a.z - b.z,
      )[0])!
  const tangent = guided3dTangent(state.pathTick)
  const right = normalize3({ x: tangent.z, y: 0, z: -tangent.x })
  const dx = nearest.x - state.ship.x
  const dy = nearest.y - state.ship.y
  const dz = Math.max(4, nearest.z - state.ship.z)
  return {
    aimX: clamp(
      (dx * right.x + (nearest.z - state.ship.z) * right.z) / dz,
      -1,
      1,
    ),
    aimY: clamp(dy / dz, -1, 1),
  }
}

function resolveAim(state: Guided3dState, input: Guided3dInput): Vec3 {
  let aimX = clamp(input.aimX, -1, 1)
  let aimY = clamp(input.aimY, -1, 1)
  if (input.assist) {
    const assisted = guided3dAimAssist(state)
    aimX = clamp(aimX * 0.35 + assisted.aimX * 0.65, -1, 1)
    aimY = clamp(aimY * 0.35 + assisted.aimY * 0.65, -1, 1)
  }
  const tangent = guided3dTangent(state.pathTick)
  const right = normalize3({ x: tangent.z, y: 0, z: -tangent.x })
  return normalize3({
    x: tangent.x + right.x * aimX,
    y: tangent.y + aimY,
    z: tangent.z + right.z * aimX,
  })
}

function firePlayerShot(state: Guided3dState, charged: boolean): void {
  const charge = charged ? state.charge : 0
  const damage = charged ? 10 + charge * 0.35 : 8
  const radius = charged ? 0.55 + charge * 0.01 : 0.32
  addShot(state, {
    x: state.ship.x,
    y: state.ship.y,
    z: state.ship.z,
    vx: state.aim.x * 1.8,
    vy: state.aim.y * 1.8,
    vz: state.aim.z * 1.8,
    damage,
    radius,
    fromPlayer: true,
    interceptable: false,
    cue: charged ? 'ring' : 'chevron',
  })
  state.charge = 0
}

function fireBossVolley(state: Guided3dState): void {
  const boss = state.targets.find((target) => target.kind === 'boss')
  if (!boss?.alive) return
  const count = state.bossPhase === 1 ? 3 : state.bossPhase === 2 ? 5 : 7
  const spread = state.bossPhase === 3 ? 0.32 : 0.19
  const dx = state.ship.x - boss.x
  const dy = state.ship.y - boss.y
  const dz = state.ship.z - boss.z
  const base = Math.atan2(dx, dz)
  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * spread
    const theta = base + offset
    addShot(state, {
      x: boss.x,
      y: boss.y + dy * 0.05,
      z: boss.z,
      vx: Math.sin(theta) * 0.55,
      vy: clamp(dy / 40, -0.2, 0.2),
      vz: Math.cos(theta) * 0.55,
      damage: 1,
      radius: 0.38,
      fromPlayer: false,
      interceptable: true,
      cue: 'chevron',
    })
  }
}

function firePicketShot(state: Guided3dState, picket: Guided3dTarget): void {
  const dir = normalize3({
    x: state.ship.x - picket.x,
    y: state.ship.y - picket.y,
    z: state.ship.z - picket.z,
  })
  addShot(state, {
    x: picket.x,
    y: picket.y,
    z: picket.z,
    vx: dir.x * 0.7,
    vy: dir.y * 0.7,
    vz: dir.z * 0.7,
    damage: 1,
    radius: 0.3,
    fromPlayer: false,
    interceptable: true,
    cue: 'diamond',
  })
}

function hitTarget(
  state: Guided3dState,
  target: Guided3dTarget,
  damage: number,
): boolean {
  if (!target.alive) return false
  if (target.kind === 'station') return false
  if (target.kind === 'pod' && state.bossPhase < 2) return false
  if (target.kind === 'boss-collar' && state.bossPhase < 3) return false
  if (target.kind === 'boss' && state.bossPhase >= 3) return false
  target.hp -= damage
  if (target.hp > 0) return true
  target.alive = false
  target.hp = 0
  if (target.kind === 'collar') state.rescuedStation = true
  if (target.kind === 'pod') state.rescuedPod = true
  if (target.kind === 'boss-collar') {
    state.collarBroken = true
    state.phase = 'rescued'
    state.outcome = 'rescued'
    const boss = state.targets.find((entry) => entry.kind === 'boss')
    if (boss) boss.alive = true
  }
  return true
}

function collide(state: Guided3dState): void {
  const remaining: Guided3dShot[] = []
  for (const shot of state.shots) {
    let spent = false
    if (shot.fromPlayer) {
      for (const other of state.shots) {
        if (other.fromPlayer || !other.interceptable) continue
        if (shotHits(shot, other, other.radius + 0.35)) {
          other.interceptable = false
          other.damage = 0
          spent = true
          break
        }
      }
      if (!spent) {
        const ordered = liveTargets(state)
          .filter((target) => target.kind !== 'station')
          .sort((a, b) => a.radius - b.radius)
        for (const target of ordered) {
          if (
            shotHits(shot, target, target.radius + 0.45) &&
            hitTarget(state, target, shot.damage)
          ) {
            spent = true
            break
          }
        }
      }
    } else if (shot.damage > 0 && state.invuln <= 0) {
      const shielded = state.shieldTimer > 0
      if (!shielded && dist(shot, state.ship) <= shot.radius + 0.9) {
        state.lives -= 1
        state.invuln = 50
        state.hitFlash = state.comfort.reducedFlashes ? 0 : 12
        spent = true
        if (state.lives <= 0) {
          state.phase = 'downed'
          state.outcome = 'downed'
        }
      }
    }
    if (!spent && shot.damage > 0) remaining.push(shot)
  }
  state.shots = remaining.filter(
    (shot) =>
      shot.z > state.ship.z - 8 &&
      shot.z < state.ship.z + 40 &&
      Math.abs(shot.x) < 30,
  )
}

function syncBossTargets(state: Guided3dState): void {
  const body = offsetAlongRail(
    GUIDED3D_PATH_TICKS,
    Math.sin(state.tick / 62) * 1.4,
    2.4 + Math.sin(state.tick / 48) * 0.4,
    22,
  )
  for (const target of state.targets) {
    if (target.kind === 'boss') {
      target.x = body.x
      target.y = body.y
      target.z = body.z
      target.hp = state.bossHp
    }
    if (target.kind === 'pod') {
      target.x = body.x + 2.4
      target.y = body.y - 0.4
      target.z = body.z - 1.2
    }
    if (target.kind === 'boss-collar') {
      target.x = body.x - 1.6
      target.y = body.y + 1.8
      target.z = body.z
    }
  }
}

export function createGuided3dRun(
  comfort: Partial<Guided3dComfort> = {},
): Guided3dState {
  const ship = guided3dPoint(0)
  return {
    tick: 0,
    pathTick: 0,
    phase: 'flight',
    lives: 3,
    invuln: 0,
    charge: 0,
    heading: guided3dHeading(0),
    ship,
    aim: guided3dTangent(0),
    comfort: { ...DEFAULT_COMFORT, ...comfort },
    shots: [],
    targets: [],
    nextShotId: 1,
    rescuedStation: false,
    rescuedPod: false,
    collarBroken: false,
    bossHp: BOSS_MAX_HP,
    bossMaxHp: BOSS_MAX_HP,
    bossPhase: 1,
    bossNextVolleyAt: GUIDED3D_PATH_TICKS + 90,
    checkpoint: { id: 'start', tick: 0 },
    outcome: 'flying',
    flash: 0,
    dodgeTimer: 0,
    shieldTimer: 0,
    hitFlash: 0,
  }
}

export function snapshotGuided3d(state: Guided3dState): Guided3dState {
  return copyState(state)
}

export function restoreGuided3d(snapshot: Guided3dState): Guided3dState {
  const next = copyState(snapshot)
  next.phase = next.checkpoint.id === 'boss' ? 'boss' : 'flight'
  next.outcome = 'flying'
  next.lives = Math.max(1, next.lives)
  next.invuln = 40
  return next
}

export function retryGuided3d(
  state: Guided3dState,
  checkpoint: Guided3dState,
): Guided3dState {
  void state
  return restoreGuided3d(checkpoint)
}

export function stepGuided3d(
  state: Guided3dState,
  input: Guided3dInput,
): Guided3dState {
  if (state.phase === 'rescued' || state.phase === 'downed') return state

  state.tick += 1
  if (state.invuln > 0) state.invuln -= 1
  if (state.hitFlash > 0) state.hitFlash -= 1
  if (state.dodgeTimer > 0) state.dodgeTimer -= 1
  if (state.shieldTimer > 0) state.shieldTimer -= 1
  if (state.flash > 0) state.flash -= 1

  const prevPath = state.pathTick
  const speed = state.comfort.speedLimit ? 0.75 : 1
  if (state.phase === 'flight') {
    state.pathTick = Math.min(GUIDED3D_PATH_TICKS, state.pathTick + speed)
  }

  state.heading = guided3dHeading(state.pathTick)
  const rail = guided3dPoint(state.pathTick)
  const bob = state.comfort.seated ? 0.08 : 0.22
  const dodgeShift =
    state.comfort.dodge && (input.dodge || state.dodgeTimer > 0) ? 1.6 : 0
  if (state.comfort.dodge && input.dodge && state.dodgeTimer <= 0) {
    state.dodgeTimer = 18
  }
  if (state.comfort.shield && input.shield && state.shieldTimer <= 0) {
    state.shieldTimer = 40
  }
  state.ship = {
    x: rail.x + dodgeShift,
    y: rail.y + Math.sin(state.tick / 28) * bob,
    z: rail.z,
  }
  state.aim = resolveAim(state, input)

  if (input.charge || input.fire) {
    state.charge = Math.min(60, state.charge + 1)
  }
  if (input.fire && !input.charge && state.tick % 8 === 0) {
    firePlayerShot(state, state.charge >= 24)
  }
  if (!input.fire && !input.charge && state.charge >= 24) {
    firePlayerShot(state, true)
  } else if (!input.fire && !input.charge) {
    state.charge = 0
  }

  if (state.phase === 'flight') {
    spawnPickets(state, prevPath)
    spawnStation(state, prevPath)
    if (
      state.checkpoint.id === 'start' &&
      state.pathTick >= GUIDED3D_SECTION_TICK
    ) {
      state.checkpoint = { id: 'section', tick: state.tick }
    }
    if (state.pathTick >= GUIDED3D_PATH_TICKS) {
      state.phase = 'boss'
      if (state.checkpoint.id !== 'boss') {
        state.checkpoint = { id: 'boss', tick: state.tick }
      }
      spawnBoss(state)
    }
  }

  if (state.phase === 'boss') {
    state.bossPhase = rainbowBossPhase(state.bossHp, state.bossMaxHp)
    syncBossTargets(state)
    if (state.tick >= state.bossNextVolleyAt) {
      fireBossVolley(state)
      state.bossNextVolleyAt = state.tick + (state.bossPhase === 3 ? 90 : 126)
      if (!state.comfort.reducedFlashes) state.flash = 8
    }
  }

  if (state.tick % 48 === 0) {
    for (const target of liveTargets(state)) {
      if (target.kind === 'picket') firePicketShot(state, target)
    }
  }

  for (const shot of state.shots) {
    shot.x += shot.vx
    shot.y += shot.vy
    shot.z += shot.vz
  }

  const boss = state.targets.find((target) => target.kind === 'boss')
  if (boss) {
    const before = boss.hp
    collide(state)
    const after = state.targets.find((target) => target.kind === 'boss')
    if (after && after.hp < before) {
      state.bossHp = Math.max(0, after.hp)
      after.alive = true
      if (state.bossHp <= 0 && !state.collarBroken) {
        state.bossHp = 1
        after.hp = 1
      }
    }
  } else {
    collide(state)
  }

  if (
    state.phase === 'boss' &&
    state.tick >= state.bossNextVolleyAt - BOSS_TELEGRAPH_FRAMES
  ) {
    state.flash = state.comfort.reducedFlashes ? 0 : Math.max(state.flash, 4)
  }

  return state
}

export function guided3dBossTelegraph(state: Guided3dState): boolean {
  return (
    state.phase === 'boss' &&
    state.tick < state.bossNextVolleyAt &&
    state.tick >= state.bossNextVolleyAt - BOSS_TELEGRAPH_FRAMES
  )
}

export function guided3dThreatCues(state: Guided3dState): Guided3dTarget[] {
  if (!state.comfort.nonColorCues) return []
  return liveTargets(state).filter((target) => target.kind !== 'station')
}

export function playGuided3dUntil(
  state: Guided3dState,
  limit: number,
  inputFor: (state: Guided3dState) => Guided3dInput,
): Guided3dState {
  while (
    state.tick < limit &&
    state.phase !== 'rescued' &&
    state.phase !== 'downed'
  ) {
    stepGuided3d(state, inputFor(state))
  }
  return state
}

export function guided3dDistance(a: Vec3, b: Vec3): number {
  return length3({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
}
