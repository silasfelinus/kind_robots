// Runtime contract for Conductor's private export_plumber_pip_atlas.py.
// Only a reviewed, explicitly delivered atlas replaces existing painted art.
import { loadedImage } from '../ghostTrail/bake'

const ROOT = '/save-the-plumber'
const CELL = 160
const COLS = 12
const FPS = 16
const PIVOT = [80, 152] as const
const SOURCES = {
  idle: [279510],
  run: [279511, 279512],
  jump: [279513],
  landing: [279514],
  climb: [287957, 287958],
  // Trimmed source ranges live in the exporter's SOURCE_FRAMES.
  skid: [287808],
  hurt: [287809],
} as const

type Motion = keyof typeof SOURCES
type Clip = { first: number; count: number; fps: number; loop: boolean }
// A reviewed atlas may omit rejected clips (never idle); those poses keep the painted art.
type Atlas = { rows: number; clips: Partial<Record<Motion, Clip>> }
const OPTIONAL: readonly Motion[] = [
  'run',
  'jump',
  'landing',
  'climb',
  'skid',
  'hurt',
]
type Pose = {
  tick: number
  climbing: boolean
  grounded: boolean
  vx: number
  vy: number
  landed: number
  climbStride: number
  /** Ticks since a grounded reversal began braking; negative when not braking. */
  skid?: number
  /** Ticks since a hit knocked her back; negative when not hurt. */
  hurt?: number
}

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null

/** Reject candidates, unexpected sources, gaps and out-of-range frame indices. */
export function parsePipMotionManifest(value: unknown): Atlas | null {
  const data = record(value)
  if (
    !data ||
    data.status !== 'reviewed' ||
    data.asset !== 'pip-motion.webp' ||
    data.cell !== CELL ||
    data.cols !== COLS ||
    typeof data.rows !== 'number' ||
    !Number.isInteger(data.rows) ||
    data.rows < 1 ||
    data.rows > 24 ||
    !Array.isArray(data.pivot) ||
    data.pivot.length !== 2 ||
    data.pivot[0] !== PIVOT[0] ||
    data.pivot[1] !== PIVOT[1]
  )
    return null
  const raw = record(data.clips)
  if (!raw) return null
  const clips: Partial<Record<Motion, Clip>> = {}
  let next = 0
  for (const name of Object.keys(SOURCES) as Motion[]) {
    if (raw[name] === undefined && OPTIONAL.includes(name)) continue
    const c = record(raw[name])
    const sources = SOURCES[name]
    const ids = c?.sourceImageIds
    const loop = name === 'idle' || name === 'run' || name === 'climb'
    if (
      !c ||
      c.first !== next ||
      typeof c.count !== 'number' ||
      !Number.isInteger(c.count) ||
      c.count < 8 ||
      c.fps !== FPS ||
      c.loop !== loop ||
      !Array.isArray(ids) ||
      ids.length !== sources.length ||
      !sources.every((id, i) => ids[i] === id)
    )
      return null
    clips[name] = { first: next, count: c.count, fps: FPS, loop }
    next += c.count
  }
  if (Object.keys(raw).some((name) => !(name in SOURCES))) return null
  if (Math.ceil(next / COLS) !== data.rows) return null
  return { rows: data.rows, clips }
}

const age = (ticks: number | undefined) =>
  typeof ticks === 'number' && ticks >= 0 ? Math.floor((ticks * FPS) / 60) : -1

/** Clip for the pose; hurt and skid play once, then yield to the body pose. */
function pipMotionClip(atlas: Atlas, pose: Pose): Motion {
  const hurt = atlas.clips.hurt
  if (
    !pose.climbing &&
    hurt &&
    age(pose.hurt) >= 0 &&
    age(pose.hurt) < hurt.count
  )
    return 'hurt'
  if (pose.climbing) return 'climb'
  if (!pose.grounded) return 'jump'
  if (pose.landed > 0) return 'landing'
  const skid = atlas.clips.skid
  if (skid && age(pose.skid) >= 0 && Math.abs(pose.vx) > 0.4) return 'skid'
  return Math.abs(pose.vx) > 0.4 ? 'run' : 'idle'
}

/** Atlas frame for the pose, or null when that clip was omitted after review. */
export function pipMotionFrame(atlas: Atlas, pose: Pose): number | null {
  const name = pipMotionClip(atlas, pose)
  const clip = atlas.clips[name]
  if (!clip) return null
  if (name === 'hurt' || name === 'skid') {
    // A long brake holds its last lean instead of looping.
    const ticks = name === 'hurt' ? pose.hurt : pose.skid
    return clip.first + Math.min(clip.count - 1, age(ticks))
  }
  if (name === 'jump' || name === 'landing') {
    const progress =
      name === 'jump' ? (pose.vy + 8.6) / 17.2 : (6 - pose.landed) / 6
    return (
      clip.first +
      Math.round(Math.max(0, Math.min(1, progress)) * (clip.count - 1))
    )
  }
  const tick = name === 'climb' ? pose.climbStride : pose.tick
  return clip.first + (Math.floor((Math.max(0, tick) * FPS) / 60) % clip.count)
}

// One lazy manifest request, no retry loop or image download for candidates.
let manifest: Atlas | null = null
let requested = false

export function drawPipMotion(
  g: CanvasRenderingContext2D,
  pose: Pose,
  x: number,
  feet: number,
  height: number,
  flipX: boolean,
): boolean {
  if (typeof document === 'undefined') return false
  if (!requested) {
    requested = true
    void fetch(`${ROOT}/pip-motion.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((value: unknown) => {
        manifest = parsePipMotionManifest(value)
      })
      .catch(() => {
        manifest = null
      })
  }
  if (!manifest) return false
  const image = loadedImage(`${ROOT}/pip-motion.webp`)
  if (
    !image ||
    image.naturalWidth !== CELL * COLS ||
    image.naturalHeight !== CELL * manifest.rows
  )
    return false
  const frame = pipMotionFrame(manifest, pose)
  if (frame === null) return false
  // Exporter reserves eight transparent pixels on every side.
  const scale = height / (CELL - 16)
  g.save()
  g.translate(x, feet)
  // Braking leans against travel and a knockback recoils from the hit, so both
  // face by momentum rather than the newly held direction.
  const within = (clip: Clip | undefined) =>
    clip !== undefined && frame >= clip.first && frame < clip.first + clip.count
  const flip = within(manifest.clips.skid)
    ? pose.vx < 0
    : within(manifest.clips.hurt)
      ? pose.vx > 0
      : flipX
  if (flip) g.scale(-1, 1)
  g.drawImage(
    image,
    (frame % COLS) * CELL,
    Math.floor(frame / COLS) * CELL,
    CELL,
    CELL,
    -PIVOT[0] * scale,
    -PIVOT[1] * scale,
    CELL * scale,
    CELL * scale,
  )
  g.restore()
  return true
}
