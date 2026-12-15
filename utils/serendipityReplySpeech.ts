export type ReplyVoicePreference = { enabled: boolean; voiceId: string }

export function replyVoicePreference(raw: unknown): ReplyVoicePreference {
  if (!raw || typeof raw !== 'object') return { enabled: false, voiceId: '' }
  const value = raw as Record<string, unknown>
  const voiceId =
    typeof value.voiceId === 'string' && value.voiceId.length <= 256
      ? value.voiceId.trim()
      : ''
  return { enabled: value.enabled === true && !!voiceId, voiceId }
}

export function replyVoiceKey(account: number, mode: 'standard' | 'mature') {
  return 'serendipity:reply-voice:' + account + ':' + mode
}

export function replySpeechPlan(voiceId: string, text: string) {
  const id = voiceId.trim()
  const line = text.trim()
  if (!id || id.length > 256 || !line || line.length > 2000)
    throw new Error(
      'Choose a local voice and a reply of up to 2000 characters.',
    )
  return { voiceId: id, text: line, rate: 1, pitch: 1 }
}
