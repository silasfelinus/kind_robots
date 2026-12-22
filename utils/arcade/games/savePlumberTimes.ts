/**
 * Save the Plumber's best times (conductor save-the-plumber t-108): which
 * courses are timed, how a time is keyed, and the personal records a save
 * file keeps. The boards' own runs are recorded and replayed in
 * savePlumberTrial.ts.
 *
 * A time belongs to a map node, the exit it left by and the course's
 * revision, so a shortcut never shares a board with the full course and an
 * edited course starts a fresh board instead of racing its old self.
 */
import {
  CAMPAIGN,
  chapelCacheCourse,
  optionalCourseAtNode,
  type StageDef,
} from './savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  OVERWORLD,
  SECRET_EXITS_READY,
} from './savePlumberOverworld'

/**
 * Raise this when movement, foes or the trial's fixed start change enough to
 * make old times unfair: every board then starts again.
 */
export const PLUMBER_TIME_RULES = 1

/** Twenty minutes of play: past the slowest first clear, and a bound on a replay. */
export const PLUMBER_TIME_MAX_TICKS = 60 * 60 * 20

export const PLUMBER_TIME_EXITS = ['normal', 'secret', 'cache'] as const
export type PlumberTimeExit = (typeof PLUMBER_TIME_EXITS)[number]

export type PlumberTimedCourse = {
  /** `${node}:${exit}`, the board's name. */
  key: string
  node: string
  exit: PlumberTimeExit
  world: number
  name: string
  def: StageDef
}

function courseAtNode(id: string): StageDef | undefined {
  const stage = mapNode(id)?.stage
  return stage
    ? CAMPAIGN.find((def) => def.code === stage)
    : optionalCourseAtNode(id)
}

/**
 * Every playable course in map order. Shops and the bonus rooms are left out:
 * a shop has no finish and a bonus round runs for a fixed time.
 */
export const PLUMBER_TIMED_COURSES: readonly PlumberTimedCourse[] =
  OVERWORLD.flatMap((world) =>
    world.nodes.flatMap((node) => {
      const def = courseAtNode(node.id)
      if (!def || !nodeBuilt(node) || node.kind === 'bonus') return []
      const course = (
        exit: PlumberTimeExit,
        from: StageDef,
      ): PlumberTimedCourse => ({
        key: `${node.id}:${exit}`,
        node: node.id,
        exit,
        world: node.world,
        name: from.name,
        def: from,
      })
      const cache = chapelCacheCourse(def.code)
      return [
        course('normal', def),
        ...(SECRET_EXITS_READY.has(node.id) ? [course('secret', def)] : []),
        ...(cache ? [course('cache', cache)] : []),
      ]
    }),
  )

const BY_KEY = new Map(
  PLUMBER_TIMED_COURSES.map((course) => [course.key, course] as const),
)

export function plumberTimedCourseByKey(
  key: unknown,
): PlumberTimedCourse | undefined {
  return typeof key === 'string' ? BY_KEY.get(key) : undefined
}

export function plumberTimedCourse(
  node: string | undefined,
  exit: PlumberTimeExit,
): PlumberTimedCourse | undefined {
  return node ? BY_KEY.get(`${node}:${exit}`) : undefined
}

function fingerprint(text: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++)
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0
  return hash.toString(36)
}

const revisions = new Map<StageDef, string>()

/** The rules number and a fingerprint of the course as authored. */
export function plumberTimeRevision(course: PlumberTimedCourse): string {
  let revision = revisions.get(course.def)
  if (!revision) {
    revision = `${PLUMBER_TIME_RULES}-${fingerprint(JSON.stringify(course.def))}`
    revisions.set(course.def, revision)
  }
  return revision
}

/** One course's personal records, in ticks of play at 60 a second. */
export type PlumberTimeRecord = {
  rev: string
  /** Fastest unmodified campaign clear, with whatever she carried in. */
  run?: number
  /** Fastest time trial. */
  trial?: number
}
export type PlumberTimes = Record<string, PlumberTimeRecord>
export type PlumberTimeKind = 'run' | 'trial'

const ticks = (raw: unknown): raw is number =>
  typeof raw === 'number' &&
  Number.isInteger(raw) &&
  raw > 0 &&
  raw <= PLUMBER_TIME_MAX_TICKS

/** Untrusted records, reduced to real courses and possible times. */
export function readPlumberTimes(raw: unknown): PlumberTimes | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const times: PlumberTimes = {}
  for (const [key, value] of Object.entries(raw)) {
    if (!BY_KEY.has(key) || !value || typeof value !== 'object') continue
    const { rev, run, trial } = value as Record<string, unknown>
    if (typeof rev !== 'string' || !/^\d{1,4}-[0-9a-z]{1,8}$/.test(rev))
      continue
    if (!ticks(run) && !ticks(trial)) continue
    times[key] = {
      rev,
      ...(ticks(run) ? { run } : {}),
      ...(ticks(trial) ? { trial } : {}),
    }
  }
  return Object.keys(times).length ? times : undefined
}

function faster(
  a: number | undefined,
  b: number | undefined,
): number | undefined {
  return a === undefined ? b : b === undefined ? a : Math.min(a, b)
}

/** Two copies of the same player's records: the faster time of the newer course wins. */
export function mergePlumberTimes(
  a: PlumberTimes | undefined,
  b: PlumberTimes | undefined,
): PlumberTimes | undefined {
  if (!a || !b) return a ?? b
  const merged: PlumberTimes = { ...a }
  for (const [key, theirs] of Object.entries(b)) {
    const ours = merged[key]
    if (!ours) merged[key] = theirs
    else if (ours.rev === theirs.rev) {
      const run = faster(ours.run, theirs.run)
      const trial = faster(ours.trial, theirs.trial)
      merged[key] = {
        rev: ours.rev,
        ...(run ? { run } : {}),
        ...(trial ? { trial } : {}),
      }
    } else if (theirs.rev === plumberTimeRevision(BY_KEY.get(key)!))
      merged[key] = theirs
  }
  return merged
}

/** `times` with this clear kept when it is faster; the same object when it is not. */
export function betterPlumberTime(
  times: PlumberTimes | undefined,
  course: PlumberTimedCourse,
  kind: PlumberTimeKind,
  time: number,
): PlumberTimes | undefined {
  if (!ticks(time)) return times
  const rev = plumberTimeRevision(course)
  const held = times?.[course.key]
  const current = held?.rev === rev ? held : { rev }
  if ((current as PlumberTimeRecord)[kind]! <= time) return times
  return { ...times, [course.key]: { ...current, [kind]: time } }
}

/** The records that still stand for a course as it plays today. */
export function plumberTimeRecord(
  times: PlumberTimes | undefined,
  course: PlumberTimedCourse,
): PlumberTimeRecord | undefined {
  const held = times?.[course.key]
  return held?.rev === plumberTimeRevision(course) ? held : undefined
}

/** The fastest standing time at a map node by its normal exit, either way it was set. */
export function bestPlumberTime(
  times: PlumberTimes | undefined,
  node: string,
): number | undefined {
  const course = plumberTimedCourse(node, 'normal')
  const held = course && plumberTimeRecord(times, course)
  return held && faster(held.run, held.trial)
}
