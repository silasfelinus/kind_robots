import {
  parseCharacterVoiceProfile,
  QWEN_CUSTOM_SPEAKERS,
  type CharacterVoiceProfile,
} from './characterVoiceProfile'

// Matches Conductor's pinned isolated benchmark candidate. This contract
// does not assert the node or either checkpoint is installed.
export const QWEN_SPEECH_NODE = 'AILab_Qwen3TTSCustomVoice_Advanced'
export const QWEN_SPEECH_NODE_REVISION =
  'd8122a8ba835b65fd65c113d2b273b1ad1579293'
export const QWEN_SPEECH_REVISIONS = {
  '0.6B': '85e237c12c027371202489a0ec509ded67b5e4b5',
  '1.7B': '0c0e3051f131929182e2c023b9537f8b1c68adfe',
} as const

export type QwenSpeechRevision =
  (typeof QWEN_SPEECH_REVISIONS)[keyof typeof QWEN_SPEECH_REVISIONS]

export function supportedQwenSpeechRevisions(
  value: unknown,
): QwenSpeechRevision[] {
  if (!Array.isArray(value)) return []
  return Object.values(QWEN_SPEECH_REVISIONS).filter((revision) =>
    value.includes(revision),
  )
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

export function isQwenSpeechPayload(value: unknown): boolean {
  const body = record(value)
  return (
    body.engine === 'qwen-tts' ||
    record(body.audio).model === 'qwen3-tts' ||
    Object.values(record(body.workflow)).some((node) =>
      /^AILab_Qwen3TTS/i.test(String(record(node).class_type ?? '')),
    )
  )
}

export function buildQwenSpeechPayload(
  input: CharacterVoiceProfile,
  text: string,
  seed: number,
  direction = '',
) {
  const profile = parseCharacterVoiceProfile(input)
  const engine = profile.engine
  if (
    engine.kind !== 'qwen-custom' ||
    profile.adapter ||
    engine.revision !== QWEN_SPEECH_REVISIONS[engine.model]
  )
    throw new Error('Only pinned stock Qwen speech voices are supported.')
  if (profile.language !== 'en' && profile.language !== 'en-US')
    throw new Error('The initial speech lane supports English only.')
  if (profile.rate !== 1 || profile.pitch !== 1)
    throw new Error(
      'Rate and pitch transforms are not supported by this speech lane yet.',
    )
  const line = text.trim()
  if (
    !line ||
    line.length > 1000 ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    direction.length > 1000
  )
    throw new Error('Invalid speech line or seed.')
  const instruct = [profile.instructions, direction.trim()]
    .filter(Boolean)
    .join(' ')
  if (engine.model === '0.6B' && instruct)
    throw new Error(
      'The 0.6B stock voice does not support acting instructions; select 1.7B or a neutral profile.',
    )
  return {
    engine: 'qwen-tts',
    media: 'audio',
    promptString: line,
    timeoutSeconds: 300,
    audio: {
      model: 'qwen3-tts',
      modelSize: engine.model,
      modelRevision: engine.revision,
      nodeRevision: QWEN_SPEECH_NODE_REVISION,
      speaker: engine.voiceId,
      profileRevision: profile.revision,
      subjectKey: profile.subject.kind + ':' + profile.subject.id,
      seed,
    },
    workflow: {
      '1': {
        class_type: QWEN_SPEECH_NODE,
        inputs: {
          text: line,
          speaker: engine.voiceId,
          model_size: engine.model,
          device: 'cuda',
          precision: 'bf16',
          language: 'English',
          instruct,
          do_sample: false,
          max_new_tokens: 1024,
          attention: 'sdpa',
          unload_models: true,
          seed,
        },
      },
      '2': {
        class_type: 'SaveAudio',
        inputs: {
          audio: ['1', 0],
          filename_prefix: 'serendipity-speech/line-' + seed,
        },
      },
    },
    save: { isPublic: false, isMature: false, artCollectionIds: [] },
  }
}

// Strict capability contract: an audio-capable music relay is not
// automatically a Qwen speech relay, and the model revision must match.
export function qwenSpeechClaimable(
  payload: unknown,
  revisions: unknown,
): boolean {
  const body = record(payload)
  const audio = record(body.audio)
  const model = audio.modelSize
  if (model !== '0.6B' && model !== '1.7B') return false
  const revision = QWEN_SPEECH_REVISIONS[model]
  const graph = record(body.workflow)
  const node = record(graph['1'])
  const inputs = record(node.inputs)
  const output = record(graph['2'])
  const outputInputs = record(output.inputs)
  const seed = audio.seed
  const inputKeys = [
    'text',
    'speaker',
    'model_size',
    'device',
    'precision',
    'language',
    'instruct',
    'do_sample',
    'max_new_tokens',
    'attention',
    'unload_models',
    'seed',
  ]
  if (
    typeof seed !== 'number' ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff ||
    typeof body.promptString !== 'string' ||
    !body.promptString.trim() ||
    body.promptString.length > 1000 ||
    typeof inputs.instruct !== 'string' ||
    inputs.instruct.length > 5001 ||
    (model === '0.6B' && inputs.instruct !== '') ||
    Object.keys(inputs).length !== inputKeys.length ||
    !inputKeys.every((key) => Object.hasOwn(inputs, key)) ||
    !QWEN_CUSTOM_SPEAKERS.some((speaker) => speaker === audio.speaker) ||
    Object.keys(outputInputs).length !== 2 ||
    JSON.stringify(outputInputs.audio) !== JSON.stringify(['1', 0]) ||
    outputInputs.filename_prefix !== 'serendipity-speech/line-' + seed ||
    (Array.isArray(body.images) && body.images.length > 0) ||
    body.targetRepo ||
    body.imagePath
  )
    return false
  return (
    body.engine === 'qwen-tts' &&
    body.media === 'audio' &&
    audio.model === 'qwen3-tts' &&
    audio.modelRevision === revision &&
    audio.nodeRevision === QWEN_SPEECH_NODE_REVISION &&
    supportedQwenSpeechRevisions(revisions).includes(revision) &&
    Object.keys(graph).length === 2 &&
    node.class_type === QWEN_SPEECH_NODE &&
    inputs.model_size === model &&
    inputs.speaker === audio.speaker &&
    inputs.text === body.promptString &&
    inputs.unload_models === true &&
    inputs.device === 'cuda' &&
    inputs.precision === 'bf16' &&
    inputs.language === 'English' &&
    inputs.attention === 'sdpa' &&
    inputs.do_sample === false &&
    inputs.max_new_tokens === 1024 &&
    inputs.seed === seed &&
    output.class_type === 'SaveAudio' &&
    record(body.save).isPublic === false
  )
}
