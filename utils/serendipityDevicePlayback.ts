import {
  parseCharacterVoiceProfile,
  type CharacterVoiceProfile,
} from './characterVoiceProfile'

export function devicePlaybackPlan(input: CharacterVoiceProfile, text: string) {
  const profile = parseCharacterVoiceProfile(input)
  if (profile.engine.kind !== 'device' || profile.adapter)
    throw new Error('Only an available local device voice can play here.')
  const line = text.trim()
  if (!line || line.length > 2000) throw new Error('Invalid playback text.')
  return {
    voiceId: profile.engine.voiceId,
    text: line,
    rate: profile.rate,
    pitch: profile.pitch,
  }
}

export function parsePlaybackGrant(value: unknown, elapsedMs: number) {
  if (!value || typeof value !== 'object')
    throw new Error('Invalid playback lease.')
  const row = value as Record<string, unknown>
  if (
    typeof row.leaseId !== 'string' ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
      row.leaseId,
    ) ||
    typeof row.remainingMs !== 'number' ||
    !Number.isFinite(row.remainingMs) ||
    row.remainingMs <= 0 ||
    row.remainingMs > 60_000 ||
    !Number.isFinite(elapsedMs) ||
    elapsedMs < 0
  )
    throw new Error('Invalid playback lease.')
  return {
    leaseId: row.leaseId,
    durationMs: Math.min(45_000, row.remainingMs - elapsedMs - 5000),
  }
}
