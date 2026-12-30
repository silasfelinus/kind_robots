import { MAX_LORAS_PER_JOB } from './loraLimits'

export const CHAT_ART_LIMIT = MAX_LORAS_PER_JOB
export const CHAT_ART_PREF_KEY = 'serendipityChatArtV1'

type Placement = 'before' | 'after'
export type ChatArtSettings = {
  enabled: boolean
  checkpointId: number | null
  phrases: { text: string; enabled: boolean; placement: Placement }[]
  loras: { id: number; enabled: boolean; placement: Placement }[]
}
export type ChatArtChoice = {
  id: number
  label: string
  checkpointIds?: (number | null)[]
}

export function emptyChatArtSettings(): ChatArtSettings {
  return { enabled: false, checkpointId: null, phrases: [], loras: [] }
}

const isId = (x: unknown): x is number =>
  typeof x === 'number' && Number.isSafeInteger(x) && x > 0

function isItem(x: unknown): x is { enabled: boolean; placement: Placement } {
  if (!x || typeof x !== 'object') return false
  const { enabled, placement } = x as Record<string, unknown>
  return (
    typeof enabled === 'boolean' &&
    (placement === 'before' || placement === 'after')
  )
}

export function parseChatArtSettings(input: unknown): ChatArtSettings | null {
  if (!input || typeof input !== 'object') return null
  const x = input as Record<string, unknown>
  if (
    typeof x.enabled !== 'boolean' ||
    (x.checkpointId !== null && !isId(x.checkpointId)) ||
    !Array.isArray(x.phrases) ||
    x.phrases.length > CHAT_ART_LIMIT ||
    !Array.isArray(x.loras) ||
    x.loras.length > CHAT_ART_LIMIT
  )
    return null
  const phrases: ChatArtSettings['phrases'] = []
  for (const p of x.phrases) {
    if (
      !isItem(p) ||
      !('text' in p) ||
      typeof p.text !== 'string' ||
      p.text.length > 180 ||
      /[<>]/.test(p.text) ||
      [...p.text].some((c) => c.charCodeAt(0) < 32)
    )
      return null
    phrases.push({
      text: p.text.trim(),
      enabled: p.enabled,
      placement: p.placement,
    })
  }
  const loras: ChatArtSettings['loras'] = []
  const seen = new Set<number>()
  for (const p of x.loras) {
    if (!isItem(p) || !('id' in p) || !isId(p.id) || seen.has(p.id)) return null
    seen.add(p.id)
    loras.push({ id: p.id, enabled: p.enabled, placement: p.placement })
  }
  return { enabled: x.enabled, checkpointId: x.checkpointId, phrases, loras }
}

export function applyChatArtPhrases(prompt: string, settings: ChatArtSettings) {
  if (!settings.enabled) return prompt
  const words = (placement: Placement) =>
    settings.phrases
      .filter((item) => item.enabled && item.placement === placement)
      .map((item) => item.text)
      .filter(Boolean)
  return [...words('before'), prompt, ...words('after')].join('. ')
}

/** Narrow explicit selectors; incidental references to Krea stay in the request. */
export function splitChatArtModel(subject: string) {
  const separateKrea = subject.match(/[.?!]\s+krea[\s-]*2(?:\s+turbo)?\s*\??$/i)
  if (separateKrea?.index !== undefined)
    return {
      subject: subject.slice(0, separateKrea.index).trim(),
      model: 'krea2',
    }
  const match = subject.match(
    /\s+(?:using|with)\s+(?:(krea[\s-]*2(?:\s+turbo)?)|checkpoint\s+([^\n]{1,100}))\s*[.!?]?$/i,
  )
  if (!match || match.index === undefined) return { subject, model: null }
  return {
    subject: subject.slice(0, match.index).trim(),
    model: match[1] ? 'krea2' : match[2]!.trim().replace(/[.!?]$/, ''),
  }
}

export function orderedChatArtLoras(settings: ChatArtSettings) {
  return settings.enabled
    ? (['before', 'after'] as const).flatMap((placement) =>
        settings.loras
          .filter((item) => item.enabled && item.placement === placement)
          .map((item) => item.id),
      )
    : []
}
