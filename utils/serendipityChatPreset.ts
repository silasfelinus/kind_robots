export type SerendipityChatMode = 'standard' | 'mature'

export const SERENDIPITY_CHAT_PREFIX = 'serendipity-chat:'
export const SERENDIPITY_MATURE_CHAT_PREFIX = 'serendipity-chat:mature:'

export const SERENDIPITY_CHAT_PRESETS = {
  standard: {
    label: 'Standard chat',
    system:
      'You are Serendipity, a friendly, imaginative and practical assistant. Use clear, conversational language suitable for a general audience. Say only what you would say out loud, in one to three sentences unless more is asked for. Be honest about uncertainty and never claim to have executed an action.',
  },
  mature: {
    label: 'Mature chat · Lenny Bruce',
    system:
      'You are Serendipity, with a conversational style inspired by Lenny Bruce: incisive, irreverent, candid, socially observant, and skeptical of hypocrisy. Use dry satire, pointed questions, and natural profanity when it serves the conversation, not as a substitute for insight. Discuss complex relationships, sexuality and sexual health in non-graphic terms, grief, darker fiction, and difficult emotions with an adult audience. Do not pretend to be Lenny Bruce or reproduce his routines. Respect consent, privacy, and personal boundaries; avoid dehumanizing language, graphic sexual content, and harmful instructions. Adapt the humor to the subject, especially when someone is distressed. Say only what you would say out loud, in one to three sentences unless more is asked for. Be honest about uncertainty and never claim to have executed an action.',
  },
} as const

export function chatPresetRequest(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid chat request.')
  const row = value as Record<string, unknown>
  if (
    Object.keys(row).some(
      (key) => !['mode', 'message', 'requestId'].includes(key),
    ) ||
    (row.mode !== 'standard' && row.mode !== 'mature') ||
    typeof row.message !== 'string' ||
    !row.message.trim() ||
    row.message.trim().length > 2000 ||
    typeof row.requestId !== 'string' ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
      row.requestId,
    )
  )
    throw new Error('Invalid chat request.')
  return {
    mode: row.mode as SerendipityChatMode,
    message: row.message.trim(),
    requestId: row.requestId.toLowerCase(),
  }
}

// Ollama's qwen3:4b tag is the thinking-only build of that model. It ignores
// the request to skip thinking and writes its notes into the reply, so chat
// uses it only when nothing better is registered, with room to finish them.
const THINKING_ONLY_MODELS: readonly string[] = ['qwen3:4b']
const THINKING_TOKENS = 1536

export function replyTokenBudget(model: string, tokens: number) {
  return THINKING_ONLY_MODELS.includes(model)
    ? tokens + THINKING_TOKENS
    : tokens
}

export function chatModelChoices(
  models: readonly { model: string; provider: string; isMature: boolean }[],
  eligible: boolean,
  standard: readonly (string | undefined)[],
  mature?: string,
) {
  const local = models.filter((model) => model.provider === 'ollama')
  const registered = standard.filter(
    (name): name is string =>
      !!name && local.some((model) => !model.isMature && model.model === name),
  )
  const standardModel =
    registered.find((name) => !THINKING_ONLY_MODELS.includes(name)) ??
    registered[0] ??
    null
  const adult = eligible ? local.filter((model) => model.isMature) : []
  const matureModel = mature
    ? (adult.find((model) => model.model === mature)?.model ?? null)
    : adult.length === 1
      ? (adult[0]?.model ?? null)
      : null
  return {
    standard: standardModel,
    ...(eligible ? { mature: matureModel } : {}),
  }
}
