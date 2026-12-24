// utils/voiceNote.ts
//
// Voice notes from the Holodeck tablet: an administrator speaks, the headset
// turns the recording into words, and Serendipity or Sabrina Casanova answers.
// Each note is its own ChatThread (origin VOICE_NOTE) under a named: key, so it
// shows on the Serendipity page as a conversation that can be carried on. No
// recording reaches Kind Robots. Pure rules, shared by the route, the service
// and the test.
import { CHAT_EXPRESSIONS } from './chatFriend'
import { SERENDIPITY_CHAT_PRESETS } from './serendipityChatPreset'

export const VOICE_NOTE_ORIGIN = 'VOICE_NOTE'
export const VOICE_NOTE_MAX_TEXT = 6000
export const VOICE_NOTE_REPLY_TOKENS = 500
const VOICE_NOTE_TITLE_LENGTH = 64

export type Companion = 'serendipity' | 'sabrina'

type CompanionBot = {
  companion: Companion
  slug: string
  name: string
  subtitle: string
  mature: boolean
}

/** The sisters as chat partners. The server creates a missing row once. */
export const COMPANION_BOTS: readonly CompanionBot[] = [
  {
    companion: 'serendipity',
    slug: 'companion-serendipity',
    name: 'Serendipity',
    subtitle: 'Your companion',
    mature: false,
  },
  {
    companion: 'sabrina',
    slug: 'companion-sabrina',
    name: 'Sabrina Casanova',
    subtitle: 'Your late-night companion',
    mature: true,
  },
]

export function companionOfSlug(
  slug: string | null | undefined,
): Companion | null {
  return COMPANION_BOTS.find((bot) => bot.slug === slug)?.companion ?? null
}

export function companionSystem(companion: Companion): string {
  return companion === 'sabrina'
    ? SERENDIPITY_CHAT_PRESETS.mature.system.replace(
        'You are Serendipity,',
        'You are Sabrina Casanova,',
      )
    : SERENDIPITY_CHAT_PRESETS.standard.system
}

/** How a sister answers in a thread that began as a voice note. */
export function voiceNoteInstruction(viewerName: string): string {
  return [
    `This conversation began as a voice note that ${viewerName} spoke in the Holodeck. Speech recognition wrote it down, so read past misheard words and say so when a word that matters is unclear.`,
    'Say in a sentence what you took from it. If it holds things to do, ideas to keep or questions, name each on its own short line. Then give your own answer or the next step you would take.',
    'Keep it under 150 words. No headings and no stage directions. Never claim to have done, saved or scheduled anything.',
    'Finish with exactly one mood tag on its own at the very end, chosen from: ' +
      CHAT_EXPRESSIONS.map((tag) => '[' + tag + ']').join(' '),
  ].join('\n')
}

export type VoiceNoteInput = {
  companion: Companion
  content: string
  requestId: string
}

export function parseVoiceNote(value: unknown): VoiceNoteInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const row = value as Record<string, unknown>
  if (
    Object.keys(row).some(
      (key) => !['companion', 'content', 'requestId'].includes(key),
    ) ||
    (row.companion !== 'serendipity' && row.companion !== 'sabrina') ||
    typeof row.content !== 'string' ||
    typeof row.requestId !== 'string' ||
    !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(row.requestId)
  )
    return null
  const content = row.content.replace(/\s+/g, ' ').trim()
  if (!content || content.length > VOICE_NOTE_MAX_TEXT) return null
  return { companion: row.companion, content, requestId: row.requestId }
}

/** The named thread key's nonce for a note, so a resent note is saved once. */
export function voiceNoteNonce(requestId: string): string {
  return requestId.replaceAll('-', '').slice(0, 24)
}

/** The note's first words, as the name of its thread. */
export function voiceNoteTitle(content: string): string {
  const text = content
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const sentence = /^.{12,}?[.!?](?=\s|$)/.exec(text)?.[0] ?? text
  const short = sentence.replace(/[.,;:!?\s]+$/, '')
  if (short.length <= VOICE_NOTE_TITLE_LENGTH) return short || 'Voice note'
  const cut = short.lastIndexOf(' ', VOICE_NOTE_TITLE_LENGTH)
  return (
    short
      .slice(0, cut > 20 ? cut : VOICE_NOTE_TITLE_LENGTH)
      .replace(/[.,;:!?\s]+$/, '') + '…'
  )
}
