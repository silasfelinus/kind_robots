// /utils/pocketPet/engine.ts
//
// Pure, DB-free needs-and-growth engine for Pocket Pet Robot
// (pocket-pet-robot/t-004). Built against conductor
// projects/pocket-pet-robot/docs/spec.md. No UI, no storage, no network and
// no clock reads: every function takes `now` (epoch ms) and, where a local
// calendar day matters, `tzOffsetMinutes` (minutes EAST of UTC — the caller
// passes `-new Date().getTimezoneOffset()`).
//
// Gentle by design (spec §4): time away alone never drops a need below its
// floor, nothing dies or gets sick, careScore and form never decrease, and a
// backwards clock counts as zero elapsed time.

import { POCKET_PET_GREETINGS } from '../pocketPetLines'

export const POCKET_PET_VERSION = 1 as const
export const POCKET_PET_STORAGE_KEY = 'pocket-pet:v1'

export const PET_FORMS = ['sprout', 'buddy', 'champion'] as const
export type PetForm = (typeof PET_FORMS)[number]

export const PET_MOODS = [
  'sleeping',
  'sleepy',
  'hungry',
  'bored',
  'ecstatic',
  'happy',
  'content',
  'wistful',
] as const
export type PetMood = (typeof PET_MOODS)[number]

export const PET_ACTIONS = ['feed', 'play', 'sleep', 'tidy'] as const
export type PetAction = (typeof PET_ACTIONS)[number]

export const PET_NEEDS = ['hunger', 'fun', 'energy'] as const
export type PetNeed = (typeof PET_NEEDS)[number]

export interface PetState {
  version: typeof POCKET_PET_VERSION
  name: string
  form: PetForm
  careScore: number // accumulated care points, drives growth; never decreases
  hunger: number // 0..100, 100 = full
  fun: number // 0..100
  energy: number // 0..100
  asleep: boolean
  lastTick: number // epoch ms of last applied decay
  adoptedAt: number
  visitDays: number // distinct local days with at least one action
  lastVisitDay: string // YYYY-MM-DD local, '' before the first action
  // Additions beyond the spec's §1 sketch, needed for §2 cooldowns and the §5
  // daily care cap. Both are optional on load so a hand-made v1 save still parses.
  lastActionAt: Partial<Record<PetAction, number>>
  careToday: number // care points earned on lastVisitDay (cap DAILY_CARE_CAP)
}

export const HOUR_MS = 60 * 60 * 1000
export const MINUTE_MS = 60 * 1000
export const NAME_MAX_LENGTH = 24
export const DEFAULT_PET_NAME = 'Bolt'

/** Per-hour change while awake / asleep (spec §2). */
export const AWAKE_RATE: Record<PetNeed, number> = {
  hunger: -6,
  fun: -5,
  energy: -4,
}
export const ASLEEP_RATE: Record<PetNeed, number> = {
  hunger: -2,
  fun: -1,
  energy: 15,
}
/** Time away alone never pushes a need below these (spec §4). */
export const AWAY_FLOOR: Record<PetNeed, number> = {
  hunger: 15,
  fun: 15,
  energy: 20,
}
export const LONG_ABSENCE_MS = 8 * HOUR_MS
export const ACTION_COOLDOWN_MS = 2 * MINUTE_MS
export const DAILY_CARE_CAP = 6

export const ACTION_EFFECTS: Record<
  PetAction,
  { needs: Partial<Record<PetNeed, number>>; care: number }
> = {
  feed: { needs: { hunger: 30 }, care: 1 },
  play: { needs: { fun: 30, energy: -8, hunger: -4 }, care: 1 },
  sleep: { needs: {}, care: 0 },
  tidy: { needs: { fun: 5 }, care: 0 },
}

/** Growth thresholds (spec §5). Checked highest first. */
export const FORM_THRESHOLDS: Record<
  PetForm,
  { careScore: number; visitDays: number }
> = {
  sprout: { careScore: 0, visitDays: 0 },
  buddy: { careScore: 20, visitDays: 3 },
  champion: { careScore: 70, visitDays: 10 },
}

const clampNeed = (n: number) =>
  Math.min(100, Math.max(0, Number.isFinite(n) ? n : 0))

/** Local calendar day (YYYY-MM-DD) for `now` at a fixed UTC offset. */
export function localDay(now: number, tzOffsetMinutes = 0): string {
  return new Date(now + tzOffsetMinutes * MINUTE_MS).toISOString().slice(0, 10)
}

export function sanitizeName(name: unknown): string {
  const trimmed =
    typeof name === 'string'
      ? name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX_LENGTH).trim()
      : ''
  return trimmed || DEFAULT_PET_NAME
}

export function adopt(name: string, now: number): PetState {
  return {
    version: POCKET_PET_VERSION,
    name: sanitizeName(name),
    form: 'sprout',
    careScore: 0,
    hunger: 80,
    fun: 80,
    energy: 80,
    asleep: false,
    lastTick: now,
    adoptedAt: now,
    visitDays: 0,
    lastVisitDay: '',
    lastActionAt: {},
    careToday: 0,
  }
}

export function rename(state: PetState, name: string): PetState {
  return { ...state, name: sanitizeName(name) }
}

/**
 * Move one need by `delta` from time passing. Drops stop at the away floor but
 * never RAISE a need that an action already took below the floor.
 */
function decayNeed(value: number, delta: number, floor: number): number {
  if (delta >= 0) return clampNeed(value + delta)
  if (value <= floor) return value
  return clampNeed(Math.max(floor, value + delta))
}

function applyElapsed(state: PetState, ms: number, asleep: boolean): PetState {
  if (ms <= 0) return state
  const hours = ms / HOUR_MS
  const rate = asleep ? ASLEEP_RATE : AWAKE_RATE
  const next = { ...state }
  for (const need of PET_NEEDS)
    next[need] = decayNeed(state[need], rate[need] * hours, AWAY_FLOOR[need])
  return next
}

/** Deterministic pick from the greeting pool so tests and replays agree. */
export function greetingFor(now: number): string {
  const pool = POCKET_PET_GREETINGS
  const idx = Math.abs(Math.floor(now / MINUTE_MS)) % pool.length
  return pool[idx] ?? "You're back!"
}

export interface TickResult {
  state: PetState
  /** Set when the pet was away > 8h: it napped and now wakes to greet you. */
  greeting: string | null
}

/**
 * Apply lazy decay from lastTick to now (spec §2, §4). Away longer than 8 hours
 * puts the pet to sleep for the remainder, then it wakes on return with a
 * greeting. A clock that went backwards counts as zero elapsed time.
 */
export function tick(state: PetState, now: number): TickResult {
  const elapsed = now - state.lastTick
  if (!(elapsed > 0))
    return {
      state: { ...state, lastTick: Math.max(state.lastTick, now) },
      greeting: null,
    }

  if (elapsed <= LONG_ABSENCE_MS) {
    const next = applyElapsed(state, elapsed, state.asleep)
    return { state: { ...next, lastTick: now }, greeting: null }
  }

  // Long absence: the first 8 hours at the current awake/asleep rate, then a
  // nap for the rest. On return the pet wakes up happy to see you.
  let next = applyElapsed(state, LONG_ABSENCE_MS, state.asleep)
  next = applyElapsed(next, elapsed - LONG_ABSENCE_MS, true)
  return {
    state: { ...next, asleep: false, lastTick: now },
    greeting: greetingFor(now),
  }
}

/** Form reached by the care/visit totals; never lower than the current form. */
export function form(state: PetState): PetForm {
  const current = PET_FORMS.indexOf(state.form)
  let earned = 0
  for (let i = PET_FORMS.length - 1; i > 0; i--) {
    const t = FORM_THRESHOLDS[PET_FORMS[i] as PetForm]
    if (state.careScore >= t.careScore && state.visitDays >= t.visitDays) {
      earned = i
      break
    }
  }
  return PET_FORMS[Math.max(current, earned, 0)] as PetForm
}

/** Mood from needs; first match wins (spec §3). Never "sad/sick/dying". */
export function mood(state: PetState): PetMood {
  if (state.asleep) return 'sleeping'
  if (state.energy < 25) return 'sleepy'
  if (state.hunger < 25) return 'hungry'
  if (state.fun < 25) return 'bored'
  if (state.hunger >= 85 && state.fun >= 85 && state.energy >= 85)
    return 'ecstatic'
  const avg = (state.hunger + state.fun + state.energy) / 3
  if (avg >= 60) return 'happy'
  if (avg >= 40) return 'content'
  return 'wistful'
}

export interface ActResult {
  state: PetState
  /** False when the action did not apply (feed/play/tidy while asleep). */
  applied: boolean
  /** 'half' inside the 2-minute soft cooldown, 'none' when not applied. */
  effect: 'full' | 'half' | 'none'
  careGained: number
  evolvedTo: PetForm | null
  greeting: string | null
}

/**
 * Apply one action at `now` (spec §2). Ticks first, records the visit day,
 * honours the soft cooldown (half effect, no care points: harmless, never a
 * penalty) and the daily care cap, then re-evaluates growth.
 */
export function act(
  prev: PetState,
  action: PetAction,
  now: number,
  tzOffsetMinutes = 0,
): ActResult {
  const ticked = tick(prev, now)
  let state = ticked.state

  // Any action counts as a visit, even one that cannot apply.
  const day = localDay(now, tzOffsetMinutes)
  if (day !== state.lastVisitDay)
    state = {
      ...state,
      lastVisitDay: day,
      visitDays: state.visitDays + 1,
      careToday: 0,
    }

  if (state.asleep && action !== 'sleep')
    return {
      state,
      applied: false,
      effect: 'none',
      careGained: 0,
      evolvedTo: null,
      greeting: ticked.greeting,
    }

  const last = state.lastActionAt[action]
  const inCooldown =
    typeof last === 'number' && now >= last && now - last < ACTION_COOLDOWN_MS
  const factor = inCooldown ? 0.5 : 1
  const fx = ACTION_EFFECTS[action]

  const next: PetState = {
    ...state,
    lastActionAt: { ...state.lastActionAt, [action]: now },
  }
  if (action === 'sleep') next.asleep = !state.asleep
  for (const need of PET_NEEDS) {
    const delta = fx.needs[need]
    if (delta) next[need] = clampNeed(state[need] + delta * factor)
  }

  const careGained = inCooldown
    ? 0
    : Math.max(0, Math.min(fx.care, DAILY_CARE_CAP - state.careToday))
  next.careScore = state.careScore + careGained
  next.careToday = state.careToday + careGained

  const grown = form(next)
  const evolvedTo = grown !== state.form ? grown : null
  next.form = grown

  return {
    state: next,
    applied: true,
    effect: inCooldown ? 'half' : 'full',
    careGained,
    evolvedTo,
    greeting: ticked.greeting,
  }
}

// ---------------------------------------------------------------------------
// Persistence shape (spec §6). The Pinia store owns localStorage access with
// try/catch; these helpers only validate and clamp.

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const finiteOr = (v: unknown, d: number) =>
  typeof v === 'number' && Number.isFinite(v) ? v : d

/**
 * Validate and clamp a stored pet. Returns null for anything that is not a v1
 * pet (unknown version, wrong shape) so the caller starts a fresh pet instead
 * of throwing.
 */
export function parsePetState(raw: unknown, now: number): PetState | null {
  let data: unknown = raw
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw)
    } catch {
      return null
    }
  }
  if (!isObj(data) || data.version !== POCKET_PET_VERSION) return null
  if (typeof data.name !== 'string') return null
  if (!PET_FORMS.includes(data.form as PetForm)) return null
  for (const need of PET_NEEDS)
    if (typeof data[need] !== 'number' || !Number.isFinite(data[need]))
      return null

  const lastActionAt: Partial<Record<PetAction, number>> = {}
  if (isObj(data.lastActionAt))
    for (const a of PET_ACTIONS) {
      const t = data.lastActionAt[a]
      if (typeof t === 'number' && Number.isFinite(t)) lastActionAt[a] = t
    }

  const lastTick = finiteOr(data.lastTick, now)
  const state: PetState = {
    version: POCKET_PET_VERSION,
    name: sanitizeName(data.name),
    form: data.form as PetForm,
    careScore: Math.max(0, Math.floor(finiteOr(data.careScore, 0))),
    hunger: clampNeed(data.hunger as number),
    fun: clampNeed(data.fun as number),
    energy: clampNeed(data.energy as number),
    asleep: data.asleep === true,
    lastTick,
    adoptedAt: finiteOr(data.adoptedAt, lastTick),
    visitDays: Math.max(0, Math.floor(finiteOr(data.visitDays, 0))),
    lastVisitDay:
      typeof data.lastVisitDay === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(data.lastVisitDay)
        ? data.lastVisitDay
        : '',
    lastActionAt,
    careToday: Math.min(
      DAILY_CARE_CAP,
      Math.max(0, Math.floor(finiteOr(data.careToday, 0))),
    ),
  }
  // A stored form can only be honoured or raised, never lowered.
  state.form = form(state)
  return state
}

export function serializePetState(state: PetState): string {
  return JSON.stringify(state)
}

// ---------------------------------------------------------------------------
// Sprite and scene manifest validation (spec §7).

export const PET_ROOMS = [
  'kitchen',
  'bedroom',
  'playroom',
  'garden',
  'workshop',
  'rooftop',
] as const
export type PetRoom = (typeof PET_ROOMS)[number]

/**
 * List every problem with a manifest: each form needs all eight moods, all six
 * rooms must be present, and every referenced path must exist per `fileExists`
 * (relative to public/pocket-pet/). Empty array means valid.
 */
export function validatePetManifest(
  manifest: unknown,
  fileExists: (relPath: string) => boolean,
): string[] {
  const errors: string[] = []
  if (!isObj(manifest)) return ['manifest is not an object']
  if (manifest.version !== 1) errors.push('manifest.version must be 1')
  const checkPath = (label: string, p: unknown) => {
    if (typeof p !== 'string' || !p) errors.push(`${label}: missing path`)
    else if (p.includes('..') || p.startsWith('/'))
      errors.push(`${label}: path must be relative inside public/pocket-pet`)
    else if (!fileExists(p)) errors.push(`${label}: file not found (${p})`)
  }
  const forms = isObj(manifest.forms) ? manifest.forms : {}
  for (const f of PET_FORMS) {
    const entry = forms[f]
    const moods = isObj(entry) && isObj(entry.moods) ? entry.moods : {}
    for (const m of PET_MOODS) checkPath(`forms.${f}.moods.${m}`, moods[m])
  }
  const rooms = isObj(manifest.rooms) ? manifest.rooms : {}
  for (const r of PET_ROOMS) checkPath(`rooms.${r}`, rooms[r])
  return errors
}
