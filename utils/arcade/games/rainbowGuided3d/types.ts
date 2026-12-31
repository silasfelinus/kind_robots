export const GUIDED3D_HZ = 60
export const GUIDED3D_SAVE_KEY = 'rainbow-bullet-hell-space-princess-guided3d'
export const GUIDED3D_PATH_TICKS = 1800
export const GUIDED3D_SECTION_TICK = 900
export const GUIDED3D_STATION_TICK = 720
export const BOSS_TELEGRAPH_FRAMES = 36
export const BOSS_MAX_HP = 150

export type Guided3dPhase = 'flight' | 'boss' | 'rescued' | 'downed'
export type Guided3dCue = 'diamond' | 'ring' | 'chevron' | 'collar'

export type Guided3dComfort = {
  speedLimit: boolean
  horizonStabilize: boolean
  seated: boolean
  reducedFlashes: boolean
  nonColorCues: boolean
  dodge: boolean
  shield: boolean
}

export type Guided3dInput = {
  aimX: number
  aimY: number
  fire: boolean
  charge: boolean
  dodge: boolean
  shield: boolean
  assist: boolean
}

export type Vec3 = { x: number; y: number; z: number }

export type Guided3dShot = {
  id: number
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  damage: number
  radius: number
  fromPlayer: boolean
  interceptable: boolean
  cue: Guided3dCue
}

export type Guided3dTarget = {
  id: string
  kind: 'picket' | 'station' | 'collar' | 'boss' | 'pod' | 'boss-collar'
  x: number
  y: number
  z: number
  hp: number
  maxHp: number
  radius: number
  alive: boolean
  cue: Guided3dCue
}

export type Guided3dCheckpoint = {
  id: 'start' | 'section' | 'boss'
  tick: number
}

export type Guided3dState = {
  tick: number
  pathTick: number
  phase: Guided3dPhase
  lives: number
  invuln: number
  charge: number
  heading: number
  ship: Vec3
  aim: Vec3
  comfort: Guided3dComfort
  shots: Guided3dShot[]
  targets: Guided3dTarget[]
  nextShotId: number
  rescuedStation: boolean
  rescuedPod: boolean
  collarBroken: boolean
  bossHp: number
  bossMaxHp: number
  bossPhase: 1 | 2 | 3
  bossNextVolleyAt: number
  checkpoint: Guided3dCheckpoint
  outcome: 'flying' | 'rescued' | 'downed'
  flash: number
  dodgeTimer: number
  shieldTimer: number
  hitFlash: number
}

export type Guided3dSave = {
  v: 1
  rescuedStation: boolean
  rescuedPod: boolean
  collarBroken: boolean
  cleared: boolean
  checkpoint: Guided3dCheckpoint['id']
  bestTick: number | null
}

export const DEFAULT_COMFORT: Guided3dComfort = {
  speedLimit: true,
  horizonStabilize: true,
  seated: true,
  reducedFlashes: false,
  nonColorCues: true,
  dodge: true,
  shield: true,
}

export const EMPTY_INPUT: Guided3dInput = {
  aimX: 0,
  aimY: 0,
  fire: false,
  charge: false,
  dodge: false,
  shield: false,
  assist: true,
}
