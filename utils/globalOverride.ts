// Pure preview/reducer only. No storage, broadcast, or live activation.
// Authorization and clock inputs must eventually be supplied by the server.
export type OverrideSettings = {
  muteAudio?: true
  reduceMotion?: true
}
export type OverridePreset = {
  name: string
  audience: 'active-sessions' | 'site-wide'
  durationMinutes: number
  message: string
  settings: OverrideSettings
}
export type OverrideActor = { id: number; isAdmin: boolean }
export type OverrideState = {
  revision: number
  active:
    | (OverridePreset & {
        appliedBy: number
        appliedAt: number
        expiresAt: number
      })
    | null
}
export type PersonalSettings = { muteAudio: boolean; reduceMotion: boolean }

const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid override object.')
  return value as Record<string, unknown>
}
function only(row: Record<string, unknown>, allowed: readonly string[]) {
  if (Object.keys(row).some((key) => !allowed.includes(key)))
    throw new Error('Unsupported override field.')
}
function boundedText(value: unknown, maximum: number, required = false) {
  if (
    typeof value !== 'string' ||
    value.length > maximum ||
    (required && !value.trim())
  )
    throw new Error('Invalid override text.')
  return value.trim()
}
function clock(now: number) {
  if (
    !Number.isSafeInteger(now) ||
    now < 0 ||
    now > Number.MAX_SAFE_INTEGER - 3_600_000
  )
    throw new Error('Invalid override clock.')
}

export function parseOverridePreset(value: unknown): OverridePreset {
  const row = object(value)
  only(row, ['name', 'audience', 'durationMinutes', 'message', 'settings'])
  if (row.audience !== 'active-sessions' && row.audience !== 'site-wide')
    throw new Error('Choose an explicit audience.')
  const duration = row.durationMinutes
  if (
    typeof duration !== 'number' ||
    !Number.isInteger(duration) ||
    duration < 1 ||
    duration > 60
  )
    throw new Error('Duration must be 1–60 minutes.')
  const input = object(row.settings)
  only(input, ['muteAudio', 'reduceMotion'])
  const settings: OverrideSettings = {}
  for (const key of ['muteAudio', 'reduceMotion'] as const) {
    if (Object.hasOwn(input, key)) {
      if (input[key] !== true)
        throw new Error('Overrides can only reduce sound or motion.')
      settings[key] = true
    }
  }
  const message = boundedText(row.message, 240)
  if (!message && !Object.keys(settings).length)
    throw new Error('An override must have an effect.')
  return {
    name: boundedText(row.name, 80, true),
    audience: row.audience,
    durationMinutes: duration,
    message,
    settings,
  }
}

export function activeOverride(state: OverrideState, now: number) {
  clock(now)
  const entry = state.active
  return entry && now >= entry.appliedAt && now < entry.expiresAt ? entry : null
}

export function effectiveOverride(
  personal: PersonalSettings,
  state: OverrideState,
  now: number,
  included: boolean,
): PersonalSettings {
  const active = included ? activeOverride(state, now) : null
  return {
    muteAudio: personal.muteAudio || active?.settings.muteAudio === true,
    reduceMotion:
      personal.reduceMotion || active?.settings.reduceMotion === true,
  }
}

function authorize(actor: OverrideActor, ownerId: number) {
  if (
    !Number.isSafeInteger(ownerId) ||
    ownerId < 1 ||
    actor.id !== ownerId ||
    actor.isAdmin !== true
  )
    throw new Error('Owner administrator required.')
}
function checkRevision(state: OverrideState, expected: number) {
  if (
    !Number.isSafeInteger(state.revision) ||
    state.revision < 0 ||
    state.revision >= Number.MAX_SAFE_INTEGER ||
    expected !== state.revision
  )
    throw new Error('Override revision changed.')
}

export function previewOverride(value: unknown, now: number) {
  clock(now)
  const preset = parseOverridePreset(value)
  return { preset, expiresAt: now + preset.durationMinutes * 60_000 }
}

export function simulateOverride(
  state: OverrideState,
  command:
    | {
        kind: 'apply'
        preset: unknown
        confirmed: boolean
        expectedRevision: number
      }
    | { kind: 'restore'; confirmed: boolean; expectedRevision: number },
  actor: OverrideActor,
  ownerId: number,
  now: number,
) {
  authorize(actor, ownerId)
  clock(now)
  checkRevision(state, command.expectedRevision)
  if (command.confirmed !== true)
    throw new Error('Explicit confirmation required.')
  if (command.kind !== 'apply' && command.kind !== 'restore')
    throw new Error('Unknown override operation.')
  const previous = activeOverride(state, now)
  if (command.kind === 'apply' && previous)
    throw new Error('Restore the active override before replacing it.')
  if (command.kind === 'restore' && !state.active)
    throw new Error('No override to restore.')
  const preview =
    command.kind === 'apply' ? previewOverride(command.preset, now) : null
  const next: OverrideState = {
    revision: state.revision + 1,
    active: preview
      ? {
          ...preview.preset,
          appliedBy: actor.id,
          appliedAt: now,
          expiresAt: preview.expiresAt,
        }
      : null,
  }
  return {
    state: next,
    audit: {
      operation: command.kind,
      actorId: actor.id,
      at: now,
      previousRevision: state.revision,
      revision: next.revision,
      simulated: true as const,
    },
  }
}
