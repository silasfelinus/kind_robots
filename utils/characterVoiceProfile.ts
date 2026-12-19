import { isCallVoice, type ChatCallVoice } from './chatFriendCall'

export type VoiceSubject = {
  kind: 'bot' | 'character' | 'radio' | 'assistant'
  id: string
}

export type VoiceRights = 'original-synthetic' | 'consented' | 'licensed'

export type VoiceEngine =
  | { kind: 'device'; voiceId: string }
  | { kind: 'kokoro'; voiceId: ChatCallVoice }
  | { kind: 'openai'; voiceId: string }
  | {
      kind: 'qwen-custom'
      model: '0.6B' | '1.7B'
      revision: string
      voiceId: string
    }
  | {
      kind: 'qwen-reference'
      model: '0.6B' | '1.7B'
      revision: string
      referenceResourceId: number
      referenceTranscript: string
      rights: VoiceRights
      rightsRecord: string
    }

export type AudioAdapter = {
  resourceId: number
  baseModelRevision: string
  sha256: string
  kind: 'audio-lora'
  rights: VoiceRights
  rightsRecord: string
}

export type CharacterVoiceProfile = {
  version: 1
  revision: number
  subject: VoiceSubject
  displayName: string
  engine: VoiceEngine
  instructions: string
  language: string
  rate: number
  pitch: number
  adapter?: AudioAdapter
}

export type VoicePreset = {
  name: string
  rate: number
  pitch: number
  direction: string
}

export const CHARACTER_VOICE_PRESETS = {
  natural: { name: 'Natural', rate: 1, pitch: 1, direction: '' },
  gentle: {
    name: 'Gentle',
    rate: 0.85,
    pitch: 0.95,
    direction: 'Gentle, unhurried delivery.',
  },
  bright: {
    name: 'Bright',
    rate: 1.1,
    pitch: 1.15,
    direction: 'Bright, lively delivery.',
  },
  storyteller: {
    name: 'Storyteller',
    rate: 0.9,
    pitch: 0.85,
    direction: 'Measured, expressive storytelling.',
  },
  cabaret: {
    name: 'Cabaret',
    rate: 0.95,
    pitch: 0.9,
    direction: 'Warm, wry, theatrical delivery.',
  },
} satisfies Record<string, VoicePreset>

export const ASSISTANT_VOICE_IDS = ['serendipity', 'sabrina'] as const
export type AssistantVoiceId = (typeof ASSISTANT_VOICE_IDS)[number]

export function assistantVoiceSubject(mode: 'standard' | 'mature'): {
  kind: 'assistant'
  id: AssistantVoiceId
} {
  return {
    kind: 'assistant',
    id: mode === 'mature' ? 'sabrina' : 'serendipity',
  }
}

export const QWEN_CUSTOM_SPEAKERS = [
  'Aiden',
  'Dylan',
  'Eric',
  'Ono_Anna',
  'Ryan',
  'Serena',
  'Sohee',
  'Uncle_Fu',
  'Vivian',
] as const

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid voice profile object')
  return value as Record<string, unknown>
}

function fields(value: Record<string, unknown>, allowed: string[]) {
  if (Object.keys(value).some((key) => !allowed.includes(key)))
    throw new Error('Unknown voice profile field')
}

function string(value: unknown, max: number, empty = false): string {
  if (
    typeof value !== 'string' ||
    value.length > max ||
    (!empty && !value.trim())
  )
    throw new Error('Invalid voice profile text')
  return value.trim()
}

function integer(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1)
    throw new Error('Invalid voice resource or revision ID')
  return value
}

function range(value: unknown, min: number, max: number): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  )
    throw new Error('Invalid voice rate or pitch')
  return value
}

function digest(value: unknown, length: number): string {
  const result = string(value, length)
  if (result.length !== length || !/^[a-f0-9]+$/.test(result))
    throw new Error('Invalid voice model revision or digest')
  return result
}

function rights(value: unknown): VoiceRights {
  if (
    value !== 'original-synthetic' &&
    value !== 'consented' &&
    value !== 'licensed'
  )
    throw new Error('Voice source rights must be recorded')
  return value
}

function parseEngine(value: unknown): VoiceEngine {
  const row = object(value)
  const kind = row.kind
  if (kind === 'device' || kind === 'openai') {
    fields(row, ['kind', 'voiceId'])
    return { kind, voiceId: string(row.voiceId, 256) }
  }
  if (kind === 'kokoro') {
    fields(row, ['kind', 'voiceId'])
    if (!isCallVoice(row.voiceId)) throw new Error('Unknown Kokoro voice')
    return { kind, voiceId: row.voiceId }
  }
  if (kind !== 'qwen-custom' && kind !== 'qwen-reference')
    throw new Error('Unsupported voice engine')
  const model = row.model
  if (model !== '0.6B' && model !== '1.7B')
    throw new Error('Unsupported Qwen speech model')
  const revision = digest(row.revision, 40)
  if (kind === 'qwen-custom') {
    fields(row, ['kind', 'model', 'revision', 'voiceId'])
    const voiceId = string(row.voiceId, 64)
    if (!QWEN_CUSTOM_SPEAKERS.some((speaker) => speaker === voiceId))
      throw new Error('Unknown Qwen speaker')
    return { kind, model, revision, voiceId }
  }
  fields(row, [
    'kind',
    'model',
    'revision',
    'referenceResourceId',
    'referenceTranscript',
    'rights',
    'rightsRecord',
  ])
  return {
    kind,
    model,
    revision,
    referenceResourceId: integer(row.referenceResourceId),
    referenceTranscript: string(row.referenceTranscript, 4000),
    rights: rights(row.rights),
    rightsRecord: string(row.rightsRecord, 500),
  }
}

export function parseCharacterVoiceProfile(
  value: unknown,
): CharacterVoiceProfile {
  const row = object(value)
  fields(row, [
    'version',
    'revision',
    'subject',
    'displayName',
    'engine',
    'instructions',
    'language',
    'rate',
    'pitch',
    'adapter',
  ])
  if (row.version !== 1) throw new Error('Unsupported voice profile version')
  const subject = object(row.subject)
  fields(subject, ['kind', 'id'])
  const kind = subject.kind
  if (
    kind !== 'bot' &&
    kind !== 'character' &&
    kind !== 'radio' &&
    kind !== 'assistant'
  )
    throw new Error('Invalid voice subject')
  const id = string(subject.id, 100)
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(id))
    throw new Error('Invalid voice subject ID')
  if (
    kind === 'assistant' &&
    !ASSISTANT_VOICE_IDS.some((assistant) => assistant === id)
  )
    throw new Error('Invalid assistant identity')
  const engine = parseEngine(row.engine)
  const profile: CharacterVoiceProfile = {
    version: 1,
    revision: integer(row.revision),
    subject: { kind, id },
    displayName: string(row.displayName, 200),
    engine,
    instructions: string(row.instructions, 4000, true),
    language: string(row.language, 35),
    rate: range(row.rate, 0.5, 2),
    pitch: range(row.pitch, 0, 2),
  }
  if (row.adapter !== undefined) {
    const adapter = object(row.adapter)
    fields(adapter, [
      'kind',
      'resourceId',
      'baseModelRevision',
      'sha256',
      'rights',
      'rightsRecord',
    ])
    if (
      adapter.kind !== 'audio-lora' ||
      (engine.kind !== 'qwen-custom' && engine.kind !== 'qwen-reference') ||
      adapter.baseModelRevision !== engine.revision
    )
      throw new Error('Audio adapter is incompatible with the voice model')
    profile.adapter = {
      kind: 'audio-lora',
      resourceId: integer(adapter.resourceId),
      baseModelRevision: digest(adapter.baseModelRevision, 40),
      sha256: digest(adapter.sha256, 64),
      rights: rights(adapter.rights),
      rightsRecord: string(adapter.rightsRecord, 500),
    }
  }
  return profile
}

export function characterVoiceKey(subject: VoiceSubject): string {
  return `${subject.kind}:${subject.id}`
}

export type VoiceAvailability = {
  engineAvailable: (engine: VoiceEngine) => boolean
  referenceVerified?: (
    engine: Extract<VoiceEngine, { kind: 'qwen-reference' }>,
  ) => boolean
  adapterVerified?: (adapter: AudioAdapter) => boolean
  allowPaid?: boolean
}

export function resolveCharacterVoice(
  profile: CharacterVoiceProfile,
  availability: VoiceAvailability,
): CharacterVoiceProfile | null {
  const valid = parseCharacterVoiceProfile(profile)
  if (valid.engine.kind === 'openai' && availability.allowPaid !== true)
    return null
  if (!availability.engineAvailable(valid.engine)) return null
  if (
    valid.engine.kind === 'qwen-reference' &&
    availability.referenceVerified?.(valid.engine) !== true
  )
    return null
  if (valid.adapter && availability.adapterVerified?.(valid.adapter) !== true)
    return null
  return valid
}

export function profileCallVoice(
  profile: CharacterVoiceProfile | null | undefined,
): ChatCallVoice | null {
  return profile?.engine.kind === 'kokoro' ? profile.engine.voiceId : null
}

export function voiceActingDirection(
  profile: CharacterVoiceProfile,
  direction?: string,
): string {
  const parts = [profile.instructions]
  if (direction) parts.push(`For this line: ${direction}`)
  return parts.filter(Boolean).join(' ')
}
