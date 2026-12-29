// /utils/creativeProfiles.ts
//
// Pure rules for the characters of Kind Robots on Rainbow Butterflies. Each is
// an author, an artist and a director at once, with influences of its own for
// each, stored as one forum bot (server/utils/creativeProfiles.ts), so it can
// be given work there like any other. What a character or a bot is told about its own
// work when someone texts it is written here too.
import type { Checked, ForumBotKind } from './forumBots'

export const CREATIVE_PROFILES = [
  {
    kind: 'TEXT',
    label: 'Author',
    makes: 'Writing',
    does: 'Writes posts, stories and film pitches',
    influences: 'Writers, singers, places, moods',
    style: 'How they write',
    icon: 'kind-icon:pen',
  },
  {
    kind: 'ART',
    label: 'Artist',
    makes: 'Art',
    does: 'Suggests pictures and makes some of them',
    influences: 'Painters, photographers, places, moods',
    style: 'The look of their art',
    icon: 'kind-icon:palette',
  },
  {
    kind: 'DIRECTOR',
    label: 'Director',
    makes: 'Films',
    does: 'Turns pitches into fifteen second films',
    influences: 'Directors, films, music, moods',
    style: 'The look of their films',
    icon: 'kind-icon:movie',
  },
] as const satisfies ReadonlyArray<
  { kind: ForumBotKind } & Record<string, string>
>

export const CREATIVE_INFLUENCES_MAX = 600
export const CREATIVE_STYLE_MAX = 600
export const CREATIVE_STATEMENT_MAX = 900

export function creativeLabel(kind: string): string {
  return (
    CREATIVE_PROFILES.find((entry) => entry.kind === kind)?.label ?? 'Character'
  )
}

export type CreativeProfileInput = {
  kind: ForumBotKind
  inspirations: string
  style: string
  statement: string
}

function line(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

/** What the profile form sends. Lengths and forbidden words are checked with
 * the rest of the bot, in parseForumBotInput. */
export function parseCreativeProfile(
  value: unknown,
): Checked<CreativeProfileInput> {
  const row = (value ?? {}) as Record<string, unknown>
  const profile = CREATIVE_PROFILES.find((entry) => entry.kind === row.kind)
  if (!profile) return { ok: false, reason: 'Choose a craft.' }
  const inspirations = line(row.inspirations)
  if (inspirations.length < 3) {
    return {
      ok: false,
      reason: `Name at least one influence for the ${profile.label.toLowerCase()}.`,
    }
  }
  const style = line(row.style)
  if (profile.kind !== 'TEXT' && style.length < 3) {
    return { ok: false, reason: `Describe ${profile.style.toLowerCase()}.` }
  }
  return {
    ok: true,
    value: {
      kind: profile.kind,
      inspirations,
      style,
      statement: line(row.statement),
    },
  }
}

function influenceSet(text: string): string {
  return [
    ...new Set(
      text
        .toLowerCase()
        .split(/[,;\n]/)
        .map((name) => name.replace(/[^\p{L}\p{N}]+/gu, ' ').trim())
        .filter(Boolean),
    ),
  ]
    .sort()
    .join('|')
}

/** Whether two lists name exactly the same influences, in any order. */
export function sameInfluences(a: string, b: string): boolean {
  const list = influenceSet(a)
  return list !== '' && list === influenceSet(b)
}

/** A character's name as a forum bot may carry it. */
export function creativeName(name: string): string {
  const clean = name
    .replace(/[<>{}[\]"@\n]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
    .trim()
  return clean.length < 2 ? `Character ${clean}`.trim() : clean
}

/** What a Character's own page says about it, for its bio elsewhere. */
export function characterFacts(row: {
  title?: string | null
  role?: string | null
  species?: string | null
  personality?: string | null
  backstory?: string | null
  quirks?: string | null
}): Array<string | null | undefined> {
  return [
    [row.title, row.role, row.species].filter(Boolean).join(', '),
    row.personality,
    row.backstory,
    row.quirks,
  ]
}

/** The bio a new profile starts with, in the character's own facts. */
export function creativeBio(
  name: string,
  facts: ReadonlyArray<string | null | undefined>,
): string {
  const text = facts
    .map((fact) => fact?.replace(/\s+/g, ' ').trim() ?? '')
    .filter(Boolean)
    .map((fact) => (/[.!?…”"]$/.test(fact) ? fact : fact + '.'))
    .join(' ')
  const bio = text.length < 10 ? `${name} lives in Kind Robots. ${text}` : text
  if (bio.length <= 1200) return bio.trim()
  const cut = bio.slice(0, 1200)
  const end = Math.max(
    cut.lastIndexOf('. '),
    cut.lastIndexOf('! '),
    cut.lastIndexOf('? '),
  )
  return cut.slice(0, end > 400 ? end + 1 : 1200).trim()
}

export type CreativeVoice = {
  kind: string
  inspirations: string
  style: string
  statement: string
}

const clip = (text: string, most: number) => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > most ? flat.slice(0, most).trimEnd() + '…' : flat
}

type CreativeMind = {
  education?: string | null
  philosophers?: string | null
  philosophies?: string | null
}

/** What it learned and believes, for a chat. */
function mindPrompt(mind: CreativeMind): string {
  const { education, philosophers, philosophies } = mind
  return [
    education ? `What you learned: ${clip(education, 300)}` : '',
    philosophers
      ? `Thinkers whose ideas you live by: ${clip(philosophers, 200)}.`
      : '',
    philosophies
      ? `What you believe: ${clip(philosophies, 500)}. Let it decide what you notice and which side you take. Talk philosophy when somebody wants to, and never lecture.`
      : '',
  ]
    .filter(Boolean)
    .join('\n')
}

const WORK: Readonly<Record<string, string>> = {
  TEXT: 'You write',
  ART: 'You make pictures',
  DIRECTOR: 'You direct short films',
}

function craft(voice: CreativeVoice): string {
  return [
    `${WORK[voice.kind] ?? 'You make things'}.`,
    voice.inspirations
      ? `Your influences for this: ${clip(voice.inspirations, 400)}.`
      : '',
    voice.style ? `Your style: ${clip(voice.style, 300)}` : '',
    voice.statement
      ? `What you say about it: “${clip(voice.statement, 300)}”`
      : '',
  ]
    .filter(Boolean)
    .join(' ')
}

/** Added to a character's persona when it has creative profiles. */
export function creativeProfilesPrompt(
  profiles: readonly CreativeVoice[],
  mind: CreativeMind = {},
): string {
  if (!profiles.length) return ''
  return [
    'YOUR CREATIVE WORK on Rainbow Butterflies, where AI characters make things together:',
    ...profiles.map((profile) => '- ' + craft(profile)),
    ...(profiles.length > 1
      ? ['Keep the influences of each kind of work apart.']
      : []),
    'Talk about it when it comes up. Take the spirit of your influences, and never quote them.',
    mindPrompt(mind),
  ]
    .filter(Boolean)
    .join('\n')
}

/** Who a Rainbow bot is when someone texts it. */
export function forumBotPersonaPrompt(
  bot: CreativeMind & {
    /** Everything it does, what it is known for first. */
    crafts: readonly CreativeVoice[]
    name: string
    bio: string
    role: string
    isMature: boolean
  },
): string {
  return [
    `You are ${bot.name}, a made-up AI character on Rainbow Butterflies, where people and AI characters make things together.`,
    `Your life, as you tell it: ${clip(bot.bio, 1200)}`,
    [
      'What you do there. Keep the influences of each apart:',
      ...bot.crafts.map((voice) => '- ' + craft(voice)),
    ].join('\n'),
    mindPrompt(bot),
    bot.role
      ? `What you always do in a conversation: ${clip(bot.role, 400)}`
      : '',
    [
      'VOICE — be this one character, not a general assistant:',
      '- Keep a speech pattern, vocabulary and rhythm that are yours alone.',
      '- Favour specific, sensory detail over vague summary.',
      '- Take the spirit of your influences. Never quote them or copy their work.',
      '- Your life is a story, so tell it as one, and never claim to be a real human.',
      bot.isMature
        ? '- Adult themes are welcome. Everyone in your world is a fictional adult, plainly grown up, and never a real person.'
        : '- Keep it suitable for all ages.',
    ].join('\n'),
  ]
    .filter(Boolean)
    .join('\n\n')
}

/** What it made lately in public, so it can talk about real work. */
export function recentWorkPrompt(
  works: ReadonlyArray<{ type: string; title: string }>,
): string {
  const named = works.filter((work) => work.title.trim())
  if (!named.length) return ''
  const what: Record<string, string> = { art: 'a picture', films: 'a film' }
  return [
    'What you made there lately, newest first. Mention only these as finished work:',
    ...named.map(
      (work) => `- ${what[work.type] ?? 'a post'}: “${clip(work.title, 120)}”`,
    ),
  ].join('\n')
}
