// utils/chatFriendPartners.ts
//
// Chat Friend partners inside Serendipity: which shelf a partner comes from
// (Characters, chat bots, narrators, Rainbow bots or a fresh design), which partners each
// companion mode shows (Serendipity keeps to all-ages partners, Sabrina
// Casanova also shows mature ones), and the rules for a fresh partner the
// viewer designs, including the art request that draws its avatar.

import { MOUTH_BOXES } from './serendipityMouthArt'
import type { Companion } from './voiceNote'

export const CHAT_PARTNER_SOURCES = [
  'character',
  'bot',
  'narrator',
  'companion',
  'rainbow',
] as const
export type ChatPartnerSource = (typeof CHAT_PARTNER_SOURCES)[number]

export type ChatCompanionMode = 'standard' | 'mature'

export const CHAT_COMPANIONS = [
  { mode: 'standard', name: 'Serendipity', slot: 'serendipity' },
  { mode: 'mature', name: 'Sabrina Casanova', slot: 'sabrina' },
] as const

/** How far down a square tile the mouth sits, which leaves room for the hair. */
const TILE_MOUTH = 0.65
const TILE_ZOOM = 2
const PORTRAIT_RATIO = 3 / 2

/** Places a sister's full-length portrait (2:3) in a square tile so that her
 * face fills it, measured from where her mouth is drawn. */
export function companionFaceStyle(companion: Companion) {
  const { left, top, right, bottom } = MOUTH_BOXES[companion]
  const across = (left + right) / 2
  const down = (top + bottom) / 2
  const percent = (value: number) => Math.round(value * 1000) / 10 + '%'
  return {
    width: percent(TILE_ZOOM),
    left: percent(0.5 - across * TILE_ZOOM),
    top: percent(TILE_MOUTH - down * TILE_ZOOM * PORTRAIT_RATIO),
  }
}

export type ChatCompanionCard = {
  mode: ChatCompanionMode
  name: string
  imagePath: string | null
  disabled?: boolean
}

/** The sisters a viewer may pick. Sabrina needs the mature setting. */
export function companionCards(
  images: { serendipity?: string; sabrina?: string },
  canUseMature: boolean,
): ChatCompanionCard[] {
  return CHAT_COMPANIONS.filter(
    (companion) => companion.mode === 'standard' || canUseMature,
  ).map((companion) => ({
    mode: companion.mode,
    name: companion.name,
    imagePath: images[companion.slot] || null,
  }))
}

export const FRESH_PARTNER_MODULE = 'ChatFriendFresh'
export const FRESH_PARTNER_LIMIT = 30
export const FRESH_NAME_MAX = 60
export const FRESH_ABOUT_MAX = 300
export const FRESH_PERSONALITY_MAX = 200
export const FRESH_TALK_MAX = 400
export const FRESH_LOOK_MAX = 400

export type FreshPartnerInput = {
  name: string
  about: string
  personality: string
  talk: string
  look: string
  mature: boolean
}

export function parsePartnerSource(value: unknown): ChatPartnerSource | null {
  return typeof value === 'string' &&
    (CHAT_PARTNER_SOURCES as readonly string[]).includes(value)
    ? (value as ChatPartnerSource)
    : null
}

export function parseCompanionMode(value: unknown): ChatCompanionMode {
  return value === 'mature' ? 'mature' : 'standard'
}

/** Serendipity shows all-ages partners only; Sabrina shows every partner. */
export function partnerFitsMode(
  partner: { isMature?: boolean | null },
  mode: ChatCompanionMode,
): boolean {
  return mode === 'mature' || !partner.isMature
}

export function filterChatPresets<
  T extends { name: string; isMature?: boolean | null },
>(presets: readonly T[], search: string, mode: ChatCompanionMode): T[] {
  const query = search.trim().toLowerCase()
  return presets.filter(
    (card) =>
      partnerFitsMode(card, mode) && card.name.toLowerCase().includes(query),
  )
}

function clean(value: unknown, max: number): string | null {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') return null
  const text = value.replace(/\s+/g, ' ').trim()
  return text.length > max ? null : text
}

/** Validates a fresh partner design. Returns null when anything is off. */
export function normalizeFreshPartner(
  value: unknown,
): FreshPartnerInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  const allowed = ['name', 'about', 'personality', 'talk', 'look', 'mature']
  if (Object.keys(row).some((key) => !allowed.includes(key))) return null
  const name = clean(row.name, FRESH_NAME_MAX)
  const about = clean(row.about, FRESH_ABOUT_MAX)
  const personality = clean(row.personality, FRESH_PERSONALITY_MAX)
  const talk = clean(row.talk, FRESH_TALK_MAX)
  const look = clean(row.look, FRESH_LOOK_MAX)
  if (name === null || about === null || personality === null) return null
  if (talk === null || look === null) return null
  if (!name || !about) return null
  if (row.mature !== undefined && typeof row.mature !== 'boolean') return null
  return { name, about, personality, talk, look, mature: row.mature === true }
}

/** The Bot row a fresh design becomes. Private to its designer. */
export function freshPartnerBot(
  input: FreshPartnerInput,
  owner: { id: number; username?: string | null },
  mature: boolean,
) {
  const intro = [
    `You are ${input.name}, a texting partner someone designed for themselves.`,
    `Who you are: ${input.about}`,
    input.personality ? `Personality: ${input.personality}` : '',
    input.talk ? `How you text: ${input.talk}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  return {
    BotType: 'CHATBOT',
    name: input.name,
    subtitle: input.about.slice(0, 120),
    description: input.about,
    personality: input.personality || null,
    botIntro: intro,
    userIntro: 'Say hi.',
    prompt: `You are ${input.name}.`,
    artPrompt: input.look || null,
    modules: 'ChatFriend, ' + FRESH_PARTNER_MODULE,
    isPublic: false,
    isMature: mature,
    canDelete: true,
    userId: owner.id,
    designer: (owner.username || 'kind-robots').slice(0, 190),
    isActive: true,
  }
}

export function isFreshPartner(modules: string | null | undefined): boolean {
  return (modules ?? '')
    .split(',')
    .map((part) => part.trim())
    .includes(FRESH_PARTNER_MODULE)
}

/** The art prompt for a fresh partner's avatar, built from its look. */
export function freshAvatarPrompt(look: string, name: string): string {
  const subject = look.replace(/\s+/g, ' ').trim() || name
  return (
    subject.replace(/[.,;:\s]+$/, '') +
    ', head and shoulders, expressive friendly face, warm soft light, ' +
    'painted illustration, soft blurred background'
  )
}
