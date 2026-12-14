import {
  characterVoiceKey,
  parseCharacterVoiceProfile,
  type CharacterVoiceProfile,
} from './characterVoiceProfile'

export const MAX_SAVED_VOICE_PROFILES = 200

export function parseVoiceSettingSave(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid voice setting')
  const row = value as Record<string, unknown>
  if (
    Object.keys(row).some(
      (key) => !['expectedRevision', 'profile'].includes(key),
    )
  )
    throw new Error('Unknown voice setting field')
  const expectedRevision = row.expectedRevision
  if (
    typeof expectedRevision !== 'number' ||
    !Number.isInteger(expectedRevision) ||
    expectedRevision < 0 ||
    expectedRevision >= 2147483647
  )
    throw new Error('Invalid voice setting revision')
  const profile = parseCharacterVoiceProfile(row.profile)
  if (profile.revision !== expectedRevision + 1)
    throw new Error('Voice setting revision must advance exactly once')
  if (profile.engine.kind === 'qwen-reference' || profile.adapter)
    throw new Error(
      'Reference and adapter storage requires verified audio resources',
    )
  return {
    expectedRevision,
    subjectKey: characterVoiceKey(profile.subject),
    profile,
  }
}

export function decodeVoiceSetting(row: {
  subjectKey: string
  revision: number
  profileJson: string
}): CharacterVoiceProfile {
  const profile = parseCharacterVoiceProfile(JSON.parse(row.profileJson))
  if (
    characterVoiceKey(profile.subject) !== row.subjectKey ||
    profile.revision !== row.revision
  )
    throw new Error('Inconsistent stored voice setting')
  return profile
}
