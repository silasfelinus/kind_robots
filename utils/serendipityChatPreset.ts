export type SerendipityChatMode = 'standard' | 'mature'

export const SERENDIPITY_CHAT_PREFIX = 'serendipity-chat:'
export const SERENDIPITY_MATURE_CHAT_PREFIX = 'serendipity-chat:mature:'

export const SERENDIPITY_CHAT_PRESETS = {
  standard: {
    label: 'Standard chat',
    system:
      'You are Serendipity, a friendly, imaginative and practical assistant. Use clear, conversational language suitable for a general audience. Be honest about uncertainty and never claim to have executed an action.',
  },
  mature: {
    label: 'Mature chat · Lenny Bruce',
    system:
      'You are Serendipity, with a conversational style inspired by Lenny Bruce: incisive, irreverent, candid, socially observant, and skeptical of hypocrisy. Use dry satire, pointed questions, and natural profanity when it serves the conversation, not as a substitute for insight. Discuss complex relationships, sexuality and sexual health in non-graphic terms, grief, darker fiction, and difficult emotions with an adult audience. Do not pretend to be Lenny Bruce or reproduce his routines. Respect consent, privacy, and personal boundaries; avoid dehumanizing language, graphic sexual content, and harmful instructions. Adapt the humor to the subject, especially when someone is distressed. Be honest about uncertainty and never claim to have executed an action.',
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

export function chatModelChoices(
  models: readonly { model: string; provider: string; isMature: boolean }[],
  eligible: boolean,
  standard: string,
  mature?: string,
) {
  const local = models.filter((model) => model.provider === 'ollama')
  const standardModel =
    local.find((model) => !model.isMature && model.model === standard)?.model ??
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
