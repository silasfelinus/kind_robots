import type {
  AssistantVoiceId,
  CharacterVoiceProfile,
} from './characterVoiceProfile'

export type ReplyVoicePreference = {
  enabled: boolean
  voiceId: string
  rate: number
  pitch: number
}

function bounded(value: unknown, min: number, max: number) {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? value
    : 1
}

export function replyVoicePreference(raw: unknown): ReplyVoicePreference {
  if (!raw || typeof raw !== 'object')
    return { enabled: false, voiceId: '', rate: 1, pitch: 1 }
  const value = raw as Record<string, unknown>
  const voiceId =
    typeof value.voiceId === 'string' && value.voiceId.length <= 256
      ? value.voiceId.trim()
      : ''
  return {
    enabled: value.enabled === true && !!voiceId,
    voiceId,
    rate: bounded(value.rate, 0.5, 2),
    pitch: bounded(value.pitch, 0, 2),
  }
}

export function replyVoiceKey(account: number, mode: 'standard' | 'mature') {
  return 'serendipity:reply-voice:' + account + ':' + mode
}

export function savedAssistantDeviceVoice(
  profile: CharacterVoiceProfile | undefined,
  available: readonly { id: string }[],
  assistant: AssistantVoiceId = 'serendipity',
) {
  if (
    profile?.subject.kind !== 'assistant' ||
    profile.subject.id !== assistant ||
    profile.engine.kind !== 'device' ||
    profile.adapter
  )
    return null
  const voiceId = profile.engine.voiceId
  if (!available.some((voice) => voice.id === voiceId)) return null
  return {
    voiceId,
    rate: bounded(profile.rate, 0.5, 2),
    pitch: bounded(profile.pitch, 0, 2),
  }
}

export function replySpeechPlan(
  voiceId: string,
  text: string,
  tuning?: { rate: number; pitch: number },
) {
  const id = voiceId.trim()
  const line = text.trim()
  if (!id || id.length > 256 || !line || line.length > 2000)
    throw new Error(
      'Choose a local voice and a reply of up to 2000 characters.',
    )
  return {
    voiceId: id,
    text: line,
    rate: bounded(tuning?.rate, 0.5, 2),
    pitch: bounded(tuning?.pitch, 0, 2),
  }
}
