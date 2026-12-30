import { drawingAsk } from './chatDrawing'
import { isChatMeshProfile, type ChatMeshProfile } from './chatMeshPreferences'
import { MAX_LORAS_PER_JOB } from './loraLimits'
import {
  isPrivateVideoPreset,
  type PrivateVideoPreset,
} from './serendipityVideo'

export const CHAT_ART_LIMIT = MAX_LORAS_PER_JOB
export const CHAT_ART_PREF_KEY = 'serendipityChatArtV1'

type Placement = 'before' | 'after'
export type ChatArtSettings = {
  enabled: boolean
  videoPresetId: PrivateVideoPreset | null
  meshProfile: ChatMeshProfile | null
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
  return {
    enabled: false,
    videoPresetId: null,
    meshProfile: null,
    checkpointId: null,
    phrases: [],
    loras: [],
  }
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
  const videoPresetId = x.videoPresetId === undefined ? null : x.videoPresetId
  if (videoPresetId !== null && !isPrivateVideoPreset(videoPresetId))
    return null
  const meshProfile = x.meshProfile === undefined ? null : x.meshProfile
  if (meshProfile !== null && !isChatMeshProfile(meshProfile)) return null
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
  return {
    enabled: x.enabled,
    checkpointId: x.checkpointId,
    videoPresetId,
    meshProfile,
    phrases,
    loras,
  }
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
  const isolated = /[.?!]\s+krea[\s-]*2(?:\s+turbo)?\s*(?:[.?!](?=\s|$)|$)/gi
  for (const clause of subject.matchAll(isolated)) {
    if (clause.index === undefined) continue
    const stop = clause.index + 1
    const before = subject.slice(0, stop)
    const ask = drawingAsk(before)
    if (!ask || !['draw', 'again', 'surprise'].includes(ask.kind)) continue
    // People often phrase a visual afterthought as a short question. Keep
    // those fragments as caption detail without pulling in unrelated asks.
    const after = subject
      .slice(clause.index + clause[0].length)
      .replace(
        /(^|[.!?]\s+)(\s*(?:in|on|at|under|over|beside|near|behind|with|wearing|holding)\s+[^.!?]+)\?/gi,
        '$1$2.',
      )
    return { subject: (before + after).trim(), model: 'krea2' }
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

type ChatArtInventory = {
  checkpoints: { id: number; label: string; file: string }[]
  loras: { id: number; checkpointIds: (number | null)[] }[]
}

export function composeChatArtPayload(
  prompt: string,
  model: string | null,
  settings: ChatArtSettings,
  inventory: ChatArtInventory,
) {
  const checkpoint = selectedChatArtCheckpoint(settings, model, inventory)
  const ids = orderedChatArtLoras(settings)
  const compatible = ids.filter((id) =>
    inventory.loras.some(
      (l) => l.id === id && l.checkpointIds.includes(checkpoint?.id ?? null),
    ),
  )
  return {
    skippedLoras: compatible.length !== ids.length,
    settingsApplied: settings.enabled,
    engine: checkpoint ? ('comfy' as const) : ('krea2' as const),
    promptString: applyChatArtPhrases(prompt, settings),
    ...(checkpoint
      ? { checkpoint: checkpoint.file, checkpointResourceId: checkpoint.id }
      : {}),
    loras: compatible.map((resourceId) => ({ resourceId })),
  }
}

export class ChatArtCheckpointUnavailable extends Error {}

function selectedChatArtCheckpoint(
  settings: ChatArtSettings,
  model: string | null,
  inventory: ChatArtInventory,
) {
  if (model === 'krea2') return null
  if (model !== null) {
    const target = model.toLowerCase()
    const exact = inventory.checkpoints.filter((x) =>
      [x.label.toLowerCase(), x.file.split('/').pop()!.toLowerCase()].includes(
        target,
      ),
    )
    if (exact.length !== 1)
      throw new ChatArtCheckpointUnavailable(
        'That checkpoint is unavailable or its name matches more than one model.',
      )
    return exact[0]
  }
  if (settings.checkpointId === null) return null
  const saved = inventory.checkpoints.find(
    (x) => x.id === settings.checkpointId,
  )
  if (!saved)
    throw new ChatArtCheckpointUnavailable(
      'Your default checkpoint isn’t available for this conversation.',
    )
  return saved
}
