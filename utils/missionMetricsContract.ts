export const MISSION_EVENT_LOG_KIND = 'rainbow-mission-event' as const

export const MISSION_EVENT_TYPES = [
  'visit',
  'return_visit',
  'fundraiser_click',
  'pitch_upvote',
  'pitch_downvote',
  'pitch_upvote_undo',
  'pitch_downvote_undo',
  'pitch_share',
] as const

export const MISSION_PITCH_EVENT_TYPES = [
  'pitch_upvote',
  'pitch_downvote',
  'pitch_upvote_undo',
  'pitch_downvote_undo',
  'pitch_share',
] as const

export const MISSION_SOURCES = [
  'direct',
  'rainbow',
  'kindrobots',
  'github',
  'bluesky',
  'fediverse',
  'mastodon',
  'reddit',
  'discord',
  'moltbook',
  'nexus-0',
  'openagents',
  'newsletter',
  'x',
  'meta',
  'youtube',
  'tiktok',
  'linkedin',
  'whatsapp',
  'email',
  'other',
] as const

export const MISSION_CAMPAIGNS = [
  'none',
  'founding',
  'agent-native-pilot',
  'open-social-pilot',
  'human-community-pilot',
  'butterfly-bounty',
  'useful-object-relay',
  'direct-fundraiser',
  'skeptical-chair',
  'pitch-share',
  'other',
] as const

export const MISSION_PLACEMENTS = [
  'home',
  'header',
  'hero',
  'impact',
  'footer',
  'pitch',
  'unknown',
] as const

export const MISSION_PITCHES = [
  'none',
  'classic',
  'sappy',
  'sarcastic',
  'rude',
  'heartstrings',
  'kawaii',
  'punk',
  'cartoon',
  'minimalist',
  'backrooms',
  'terminal',
  'pigeon',
  'telegraph',
  'maximalist',
  'cyberpunk',
  'artistic',
  'documentary',
  'infomercial',
  'sports',
  'noir',
  'medieval',
  'corporate',
  'zen',
  'mission-control',
  'quiz-show',
  'ransom',
  'other',
] as const

export const MISSION_SHARE_CHANNELS = [
  'none',
  'copy',
  'device',
  'bluesky',
  'x',
  'facebook',
  'reddit',
  'whatsapp',
  'linkedin',
  'email',
  'other',
] as const

export type MissionEventType = (typeof MISSION_EVENT_TYPES)[number]
export type MissionSource = (typeof MISSION_SOURCES)[number]
export type MissionCampaign = (typeof MISSION_CAMPAIGNS)[number]
export type MissionPlacement = (typeof MISSION_PLACEMENTS)[number]
// A secret pitch style that visitors have found is labelled vault-<slug>.
// Kind Robots only accepts a vault label for a style in MissionPitchUnlock.
export const VAULT_PITCH_PREFIX = 'vault-'
const VAULT_PITCH_PATTERN = /^vault-[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/

export type MissionPitch =
  | (typeof MISSION_PITCHES)[number]
  | `${typeof VAULT_PITCH_PREFIX}${string}`
export type MissionShareChannel = (typeof MISSION_SHARE_CHANNELS)[number]
export type MissionPitchEventType = (typeof MISSION_PITCH_EVENT_TYPES)[number]

export type MissionEventInput = {
  event: MissionEventType
  source: MissionSource
  campaign: MissionCampaign
  placement: MissionPlacement
  pitch: MissionPitch
  channel: MissionShareChannel
}

export type MissionEventLog = MissionEventInput & {
  kind: typeof MISSION_EVENT_LOG_KIND
  version: 1
}

const DIMENSION_MAX_LENGTH = 48
const DIMENSION_PATTERN = /[^a-z0-9]+/g

export function isMissionEventType(value: unknown): value is MissionEventType {
  return (
    typeof value === 'string' &&
    (MISSION_EVENT_TYPES as readonly string[]).includes(value)
  )
}

export function isMissionPitchEventType(
  value: unknown,
): value is MissionPitchEventType {
  return (
    typeof value === 'string' &&
    (MISSION_PITCH_EVENT_TYPES as readonly string[]).includes(value)
  )
}

export function normalizeMissionDimension(
  value: unknown,
  fallback: string,
): string {
  if (typeof value !== 'string') return fallback

  const normalized = value
    .trim()
    .toLowerCase()
    .replace(DIMENSION_PATTERN, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, DIMENSION_MAX_LENGTH)
    .replace(/-+$/g, '')

  return normalized || fallback
}

function bucketDimension<T extends readonly string[]>(
  value: unknown,
  allowed: T,
  fallback: T[number],
  unknown: T[number],
): T[number] {
  const normalized = normalizeMissionDimension(value, fallback)
  return (allowed as readonly string[]).includes(normalized)
    ? (normalized as T[number])
    : unknown
}

export function normalizeMissionSource(value: unknown): MissionSource {
  return bucketDimension(value, MISSION_SOURCES, 'direct', 'other')
}

export function normalizeMissionCampaign(value: unknown): MissionCampaign {
  return bucketDimension(value, MISSION_CAMPAIGNS, 'none', 'other')
}

export function normalizeMissionPlacement(value: unknown): MissionPlacement {
  return bucketDimension(value, MISSION_PLACEMENTS, 'unknown', 'unknown')
}

export function isVaultPitch(value: unknown): value is `vault-${string}` {
  return typeof value === 'string' && VAULT_PITCH_PATTERN.test(value)
}

export function normalizeMissionPitch(value: unknown): MissionPitch {
  const normalized = normalizeMissionDimension(value, 'none')
  if (isVaultPitch(normalized)) return normalized
  return bucketDimension(value, MISSION_PITCHES, 'none', 'other')
}

export function normalizeMissionShareChannel(
  value: unknown,
): MissionShareChannel {
  return bucketDimension(value, MISSION_SHARE_CHANNELS, 'none', 'other')
}

function normalizeEventLabels(
  event: MissionEventType,
  row: Record<string, unknown>,
): MissionEventInput {
  const pitchEvent = isMissionPitchEventType(event)
  const pitch = pitchEvent ? normalizeMissionPitch(row.pitch) : 'none'
  const channel =
    event === 'pitch_share' ? normalizeMissionShareChannel(row.channel) : 'none'

  return {
    event,
    source: normalizeMissionSource(row.source),
    campaign: normalizeMissionCampaign(row.campaign),
    placement: normalizeMissionPlacement(row.placement),
    pitch,
    channel,
  }
}

export function normalizeMissionEventInput(
  value: unknown,
): MissionEventInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null

  const row = value as Record<string, unknown>
  if (!isMissionEventType(row.event)) return null

  const input = normalizeEventLabels(row.event, row)
  if (isMissionPitchEventType(input.event) && input.pitch === 'none') {
    return null
  }

  return input
}

export function encodeMissionEventLog(input: MissionEventInput): string {
  const row: MissionEventLog = {
    kind: MISSION_EVENT_LOG_KIND,
    version: 1,
    ...input,
  }
  return JSON.stringify(row)
}

export function parseMissionEventLog(value: unknown): MissionEventLog | null {
  if (typeof value !== 'string') return null

  try {
    const parsed = JSON.parse(value) as Record<string, unknown>
    if (
      parsed.kind !== MISSION_EVENT_LOG_KIND ||
      parsed.version !== 1 ||
      !isMissionEventType(parsed.event)
    ) {
      return null
    }

    return {
      kind: MISSION_EVENT_LOG_KIND,
      version: 1,
      ...normalizeEventLabels(parsed.event, parsed),
    }
  } catch {
    return null
  }
}
