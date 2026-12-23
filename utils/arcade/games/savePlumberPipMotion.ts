// Runtime contract for Conductor's private export_plumber_pip_atlas.py.
// Only a reviewed, explicitly delivered atlas replaces existing painted art.
import { loadedImage } from '../ghostTrail/bake'

const ROOT = '/save-the-plumber'
const CELL = 160
const COLS = 12
const FPS = 16
const PIVOT = [80, 152] as const
const MOTIONS = [
  'idle',
  'run',
  'jump',
  'landing',
  'climb',
  'skid',
  'hurt',
] as const
type Motion = (typeof MOTIONS)[number]
type Sources = Partial<Record<Motion, readonly number[]>>
// Pinned reviewed WAN sources per heroine, mirroring the exporter's HEROINES.
// Trimmed source ranges live in the exporter's source_frames.
const HEROINE_SOURCES = {
  pip: {
    idle: [279510],
    run: [279511, 279512],
    jump: [279513],
    landing: [279514],
    climb: [287957, 287958],
    skid: [287808],
    hurt: [287809],
  },
  marisol: {
    idle: [288830],
    jump: [289085],
    landing: [289086],
    skid: [289087],
    hurt: [289088],
    climb: [289313, 289314],
    run: [291128],
  },
  tala: {
    idle: [289089],
    jump: [289090],
    landing: [289091],
    skid: [289094],
    hurt: [289095],
    run: [291130],
    climb: [291150],
  },
  jiwoo: {
    idle: [290098],
    jump: [290183],
    landing: [290249],
    skid: [290440],
    hurt: [290316],
    run: [291125],
  },
  odette: {
    idle: [290252],
    jump: [290318],
    hurt: [290324],
    run: [291126],
    landing: [291144],
  },
  hodan: {
    idle: [290338],
    jump: [290340],
    landing: [290342],
    hurt: [290443],
    run: [291123],
    climb: [291132],
    skid: [291134],
  },
  priya: {
    idle: [290347],
    run: [290433],
    jump: [290373],
    landing: [290375],
    hurt: [291148],
  },
  nova: {
    idle: [290827],
  },
} as const satisfies Record<string, Sources>
export type MotionHeroine = keyof typeof HEROINE_SOURCES
// Only heroines whose reviewed atlas is committed under public/save-the-plumber
// are requested, so undelivered roster atlases never cost a 404.
export const DELIVERED_MOTION_HEROINES: readonly MotionHeroine[] = [
  'pip',
  'marisol',
  'tala',
  'jiwoo',
  'odette',
  'hodan',
  'priya',
  'nova',
]

export const isMotionHeroine = (key: string): key is MotionHeroine =>
  (DELIVERED_MOTION_HEROINES as readonly string[]).includes(key)

type Clip = { first: number; count: number; fps: number; loop: boolean }
// A reviewed atlas may omit rejected clips (never idle); those poses keep the painted art.
type Atlas = { rows: number; clips: Partial<Record<Motion, Clip>> }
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
export function parseHeroineMotionManifest(
  heroine: MotionHeroine,
  value: unknown,
): Atlas | null {
  const data = record(value)
  const pinned: Sources = HEROINE_SOURCES[heroine]
  if (
    !data ||
    data.status !== 'reviewed' ||
    // Pip's first atlases predate the exporter's heroine field.
    (data.heroine ?? (heroine === 'pip' ? 'pip' : undefined)) !== heroine ||
    data.asset !== `${heroine}-motion.webp` ||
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
  if (!raw || raw.idle === undefined) return null
  const names = Object.keys(raw)
  if (names.some((name) => !(name in pinned))) return null
  // The exporter packs clips contiguously in its own per-heroine order.
  const entries: [Motion, Record<string, unknown>][] = []
  for (const name of names) {
    const c = record(raw[name])
    if (!c || typeof c.first !== 'number') return null
    entries.push([name as Motion, c])
  }
  entries.sort(([, a], [, b]) => (a.first as number) - (b.first as number))
  const clips: Partial<Record<Motion, Clip>> = {}
  let next = 0
  for (const [name, c] of entries) {
    const sources = pinned[name] ?? []
    const ids = c.sourceImageIds
    const loop = name === 'idle' || name === 'run' || name === 'climb'
    if (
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
  if (Math.ceil(next / COLS) !== data.rows) return null
  // Report clips in the canonical motion order regardless of packing order.
  const ordered: Partial<Record<Motion, Clip>> = {}
  for (const name of MOTIONS) if (clips[name]) ordered[name] = clips[name]
  return { rows: data.rows, clips: ordered }
}

export const parsePipMotionManifest = (value: unknown) =>
  parseHeroineMotionManifest('pip', value)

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
export function heroineMotionFrame(atlas: Atlas, pose: Pose): number | null {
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

export const pipMotionFrame = heroineMotionFrame

// One lazy manifest request per heroine, no retry loop or image download for candidates.
const manifests: Partial<Record<MotionHeroine, Atlas | null>> = {}
const requested = new Set<MotionHeroine>()

export function drawHeroineMotion(
  heroine: MotionHeroine,
  g: CanvasRenderingContext2D,
  pose: Pose,
  x: number,
  feet: number,
  height: number,
  flipX: boolean,
): boolean {
  if (typeof document === 'undefined') return false
  if (!DELIVERED_MOTION_HEROINES.includes(heroine)) return false
  if (!requested.has(heroine)) {
    requested.add(heroine)
    void fetch(`${ROOT}/${heroine}-motion.json`)
      .then((response) => (response.ok ? response.json() : null))
      .then((value: unknown) => {
        manifests[heroine] = parseHeroineMotionManifest(heroine, value)
      })
      .catch(() => {
        manifests[heroine] = null
      })
  }
  const manifest = manifests[heroine]
  if (!manifest) return false
  const image = loadedImage(`${ROOT}/${heroine}-motion.webp`)
  if (
    !image ||
    image.naturalWidth !== CELL * COLS ||
    image.naturalHeight !== CELL * manifest.rows
  )
    return false
  const frame = heroineMotionFrame(manifest, pose)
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

export const drawPipMotion = (
  g: CanvasRenderingContext2D,
  pose: Pose,
  x: number,
  feet: number,
  height: number,
  flipX: boolean,
) => drawHeroineMotion('pip', g, pose, x, feet, height, flipX)
