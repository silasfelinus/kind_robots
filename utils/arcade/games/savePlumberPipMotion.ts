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
} as const

type Motion = keyof typeof SOURCES
type Clip = { first: number; count: number; fps: number; loop: boolean }
// A reviewed atlas may omit rejected clips (never idle); those poses keep the painted art.
type Atlas = { rows: number; clips: Partial<Record<Motion, Clip>> }
const OPTIONAL: readonly Motion[] = ['run', 'jump', 'landing', 'climb']
type Pose = {
  tick: number
  climbing: boolean
  grounded: boolean
  vx: number
  vy: number
  landed: number
  climbStride: number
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

/** Atlas frame for the pose, or null when that clip was omitted after review. */
export function pipMotionFrame(atlas: Atlas, pose: Pose): number | null {
  const name: Motion = pose.climbing
    ? 'climb'
    : !pose.grounded
      ? 'jump'
      : pose.landed > 0
        ? 'landing'
        : Math.abs(pose.vx) > 0.4
          ? 'run'
          : 'idle'
  const clip = atlas.clips[name]
  if (!clip) return null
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
  if (flipX) g.scale(-1, 1)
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
