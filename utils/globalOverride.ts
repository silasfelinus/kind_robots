export const OVERRIDE_SETTINGS = {
  reduceMotion: {
    label: 'Reduce motion',
    description: 'Calms animations and transitions for affected visitors.',
  },
  muteAudio: {
    label: 'Mute site audio',
    description: 'Silences music and sound effects for affected visitors.',
  },
  pauseScreenEffects: {
    label: 'Pause screen effects',
    description: 'Stops decorative full-screen effects for affected visitors.',
  },
} as const

export type OverrideSettingKey = keyof typeof OVERRIDE_SETTINGS
export const OVERRIDE_SETTING_KEYS = Object.keys(
  OVERRIDE_SETTINGS,
) as OverrideSettingKey[]
export type OverrideSettings = Partial<Record<OverrideSettingKey, true>>
export type PersonalSettings = Record<OverrideSettingKey, boolean>

export const OVERRIDE_AUDIENCES = ['active-sessions', 'site-wide'] as const
export type OverrideAudience = (typeof OVERRIDE_AUDIENCES)[number]

export const OVERRIDE_MIN_MINUTES = 1
export const OVERRIDE_MAX_MINUTES = 60
export const OVERRIDE_NAME_MAX = 80
export const OVERRIDE_MESSAGE_MAX = 240
export const OVERRIDE_PRESET_LIMIT = 24

export type OverridePreset = {
  name: string
  audience: OverrideAudience
  durationMinutes: number
  message: string
  settings: OverrideSettings
}

export type ActiveOverride = OverridePreset & {
  presetId: number | null
  appliedBy: number
  appliedAt: number
  expiresAt: number
}

export type OverrideState = {
  revision: number
  active: ActiveOverride | null
}

export type PublicOverride = {
  revision: number
  serverTime: number
  active: Omit<ActiveOverride, 'appliedBy' | 'presetId'> | null
}

export type OverrideActor = { id: number; isOwner: boolean }

export type OverrideCommand =
  | {
      kind: 'apply'
      preset: unknown
      presetId: number | null
      confirmed: boolean
      expectedRevision: number
    }
  | { kind: 'restore'; confirmed: boolean; expectedRevision: number }

export type OverrideAuditEntry = {
  operation: 'apply' | 'restore'
  actorId: number
  presetId: number | null
  previousRevision: number
  revision: number
  at: number
  expired: boolean
  snapshot: ActiveOverride | null
}

export class OverrideError extends Error {
  constructor(
    message: string,
    public statusCode: 400 | 403 | 409 = 400,
  ) {
    super(message)
  }
}

function record(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new OverrideError(`Invalid ${label}.`)
  return value as Record<string, unknown>
}

function onlyKeys(row: Record<string, unknown>, allowed: readonly string[]) {
  if (Object.keys(row).some((key) => !allowed.includes(key)))
    throw new OverrideError('Unsupported override field.')
}

function boundedText(value: unknown, maximum: number, required: boolean) {
  if (typeof value !== 'string' || value.length > maximum)
    throw new OverrideError('Override text is too long or invalid.')
  const text = value.trim()
  if (required && !text) throw new OverrideError('Give the preset a name.')
  return text
}

export function validClock(now: unknown): now is number {
  return (
    typeof now === 'number' &&
    Number.isSafeInteger(now) &&
    now >= 0 &&
    now <= Number.MAX_SAFE_INTEGER - OVERRIDE_MAX_MINUTES * 60_000
  )
}

function requireClock(now: number) {
  if (!validClock(now)) throw new OverrideError('Invalid override clock.')
}

export function validRevision(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 0 &&
    value < Number.MAX_SAFE_INTEGER
  )
}

export function parseOverrideSettings(value: unknown): OverrideSettings {
  const input = record(value, 'override settings')
  onlyKeys(input, OVERRIDE_SETTING_KEYS)
  const settings: OverrideSettings = {}
  for (const key of OVERRIDE_SETTING_KEYS) {
    if (!Object.hasOwn(input, key) || input[key] === false) continue
    if (input[key] !== true)
      throw new OverrideError('Overrides can only reduce sound or motion.')
    settings[key] = true
  }
  return settings
}

export function parseOverridePreset(value: unknown): OverridePreset {
  const row = record(value, 'override preset')
  onlyKeys(row, ['name', 'audience', 'durationMinutes', 'message', 'settings'])
  if (!OVERRIDE_AUDIENCES.includes(row.audience as OverrideAudience))
    throw new OverrideError('Choose an explicit audience.')
  const duration = row.durationMinutes
  if (
    typeof duration !== 'number' ||
    !Number.isInteger(duration) ||
    duration < OVERRIDE_MIN_MINUTES ||
    duration > OVERRIDE_MAX_MINUTES
  )
    throw new OverrideError(
      `Duration must be ${OVERRIDE_MIN_MINUTES} to ${OVERRIDE_MAX_MINUTES} minutes.`,
    )
  const settings = parseOverrideSettings(row.settings)
  const message = boundedText(row.message ?? '', OVERRIDE_MESSAGE_MAX, false)
  if (!message && !Object.keys(settings).length)
    throw new OverrideError('An override needs a message or a setting.')
  return {
    name: boundedText(row.name, OVERRIDE_NAME_MAX, true),
    audience: row.audience as OverrideAudience,
    durationMinutes: duration,
    message,
    settings,
  }
}

export function activeOverride(
  state: Pick<OverrideState, 'active'>,
  now: number,
): ActiveOverride | null {
  requireClock(now)
  const entry = state.active
  return entry && now >= entry.appliedAt && now < entry.expiresAt ? entry : null
}

export function overrideIncludesClient(
  entry: Pick<ActiveOverride, 'audience' | 'appliedAt'> | null,
  clientStartedAt: number,
): boolean {
  if (!entry) return false
  if (entry.audience === 'site-wide') return true
  return validClock(clientStartedAt) && clientStartedAt <= entry.appliedAt
}

export function effectiveSettings(
  personal: PersonalSettings,
  entry: Pick<ActiveOverride, 'settings'> | null,
  included: boolean,
): PersonalSettings {
  const applied = included && entry ? entry.settings : {}
  const result = {} as PersonalSettings
  for (const key of OVERRIDE_SETTING_KEYS)
    result[key] = personal[key] === true || applied[key] === true
  return result
}

export function previewOverride(
  value: unknown,
  state: Pick<OverrideState, 'active'>,
  now: number,
) {
  requireClock(now)
  const preset = parseOverridePreset(value)
  const current = activeOverride(state, now)
  return {
    preset,
    expiresAt: now + preset.durationMinutes * 60_000,
    turnsOn: OVERRIDE_SETTING_KEYS.filter(
      (key) => preset.settings[key] && !current?.settings[key],
    ),
    blockedByActive: current !== null,
    current,
  }
}

export function planOverride(
  state: OverrideState,
  command: OverrideCommand,
  actor: OverrideActor,
  now: number,
): { state: OverrideState; audit: OverrideAuditEntry } {
  if (actor.isOwner !== true || !Number.isSafeInteger(actor.id) || actor.id < 1)
    throw new OverrideError('Owner administrator required.', 403)
  requireClock(now)
  if (!validRevision(state.revision))
    throw new OverrideError('Override state is invalid.', 409)
  if (command.expectedRevision !== state.revision)
    throw new OverrideError('Override changed. Refresh and review it.', 409)
  if (command.confirmed !== true)
    throw new OverrideError('Explicit confirmation required.')
  const current = activeOverride(state, now)
  let next: ActiveOverride | null = null
  let presetId: number | null
  if (command.kind === 'apply') {
    if (current)
      throw new OverrideError(
        'Restore the active override before applying another.',
        409,
      )
    presetId =
      command.presetId !== null &&
      Number.isSafeInteger(command.presetId) &&
      command.presetId > 0
        ? command.presetId
        : null
    const preview = previewOverride(command.preset, state, now)
    next = {
      ...preview.preset,
      presetId,
      appliedBy: actor.id,
      appliedAt: now,
      expiresAt: preview.expiresAt,
    }
  } else if (command.kind === 'restore') {
    if (!state.active) throw new OverrideError('No override to restore.', 409)
    presetId = state.active.presetId
  } else {
    throw new OverrideError('Unknown override operation.')
  }
  const revision = state.revision + 1
  return {
    state: { revision, active: next },
    audit: {
      operation: command.kind,
      actorId: actor.id,
      presetId,
      previousRevision: state.revision,
      revision,
      at: now,
      expired: command.kind === 'restore' && current === null,
      snapshot: next ?? state.active,
    },
  }
}

export function publicOverride(
  state: OverrideState,
  now: number,
): PublicOverride {
  const entry = activeOverride(state, now)
  return {
    revision: state.revision,
    serverTime: now,
    active: entry
      ? {
          name: entry.name,
          audience: entry.audience,
          durationMinutes: entry.durationMinutes,
          message: entry.message,
          settings: { ...entry.settings },
          appliedAt: entry.appliedAt,
          expiresAt: entry.expiresAt,
        }
      : null,
  }
}

export function parsePublicOverride(value: unknown): PublicOverride | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (!validRevision(row.revision) || !validClock(row.serverTime)) return null
  if (row.active === null)
    return { revision: row.revision, serverTime: row.serverTime, active: null }
  try {
    const active = record(row.active, 'override')
    const preset = parseOverridePreset({
      name: active.name,
      audience: active.audience,
      durationMinutes: active.durationMinutes,
      message: active.message,
      settings: active.settings,
    })
    if (
      !validClock(active.appliedAt) ||
      !validClock(active.expiresAt) ||
      active.expiresAt <= active.appliedAt
    )
      return null
    return {
      revision: row.revision,
      serverTime: row.serverTime,
      active: {
        ...preset,
        appliedAt: active.appliedAt,
        expiresAt: active.expiresAt,
      },
    }
  } catch {
    return null
  }
}

export const OVERRIDE_CLIENT_HEADER = 'x-kr-override-client'
export const OVERRIDE_POLL_VISIBLE_MS = 20_000
export const OVERRIDE_POLL_HIDDEN_MS = 60_000
export const OVERRIDE_POLL_MAX_MS = 120_000
export const OVERRIDE_TRACKED_CLIENTS = 5_000
export const OVERRIDE_TRACKED_REVISIONS = 6

const CLIENT_ID = /^[A-Za-z0-9-]{16,64}$/

export function validClientId(value: unknown): value is string {
  return typeof value === 'string' && CLIENT_ID.test(value)
}

export function nextPollDelay(failures: number, hidden: boolean): number {
  const base = hidden ? OVERRIDE_POLL_HIDDEN_MS : OVERRIDE_POLL_VISIBLE_MS
  const steps = Math.min(Math.max(0, Math.floor(failures)), 6)
  return Math.min(base * 2 ** steps, OVERRIDE_POLL_MAX_MS)
}

export type OverrideAck = {
  clientId: string
  revision: number
  affected: boolean
}

export function parseOverrideAck(value: unknown): OverrideAck {
  const row = record(value, 'acknowledgement')
  onlyKeys(row, ['clientId', 'revision', 'affected'])
  if (!validClientId(row.clientId))
    throw new OverrideError('Invalid page identifier.')
  if (!validRevision(row.revision))
    throw new OverrideError('Invalid override revision.')
  if (typeof row.affected !== 'boolean')
    throw new OverrideError('Invalid acknowledgement.')
  return {
    clientId: row.clientId,
    revision: row.revision,
    affected: row.affected,
  }
}

export type OverrideDeliveryReport = {
  revision: number
  delivered: number
  acknowledged: number
  affected: number
  capped: boolean
  trackedSince: string
}

type RevisionTally = {
  delivered: Set<string>
  acknowledged: Set<string>
  affected: Set<string>
}

export class OverrideDeliveryTracker {
  private tallies = new Map<number, RevisionTally>()
  private capped = new Set<number>()

  constructor(readonly startedAt = Date.now()) {}

  private tally(revision: number) {
    let entry = this.tallies.get(revision)
    if (!entry) {
      entry = {
        delivered: new Set(),
        acknowledged: new Set(),
        affected: new Set(),
      }
      this.tallies.set(revision, entry)
      const stale = [...this.tallies.keys()]
        .sort((a, b) => b - a)
        .slice(OVERRIDE_TRACKED_REVISIONS)
      for (const key of stale) {
        this.tallies.delete(key)
        this.capped.delete(key)
      }
    }
    return entry
  }

  private add(revision: number, bucket: Set<string>, clientId: string) {
    if (bucket.has(clientId)) return
    if (bucket.size >= OVERRIDE_TRACKED_CLIENTS) {
      this.capped.add(revision)
      return
    }
    bucket.add(clientId)
  }

  delivered(revision: number, clientId: string) {
    if (!validRevision(revision) || !validClientId(clientId)) return
    this.add(revision, this.tally(revision).delivered, clientId)
  }

  acknowledged(ack: OverrideAck, currentRevision: number) {
    if (ack.revision !== currentRevision) return false
    const entry = this.tally(ack.revision)
    this.add(ack.revision, entry.delivered, ack.clientId)
    this.add(ack.revision, entry.acknowledged, ack.clientId)
    if (ack.affected) this.add(ack.revision, entry.affected, ack.clientId)
    return true
  }

  report(revision: number): OverrideDeliveryReport {
    const entry = this.tallies.get(revision)
    return {
      revision,
      delivered: entry?.delivered.size ?? 0,
      acknowledged: entry?.acknowledged.size ?? 0,
      affected: entry?.affected.size ?? 0,
      capped: this.capped.has(revision),
      trackedSince: new Date(this.startedAt).toISOString(),
    }
  }
}
