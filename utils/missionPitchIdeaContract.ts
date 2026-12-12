// Visitor suggestions for new Against Malaria pitch styles, sent from the
// Rainbow Butterflies pitch picker. A suggestion is anonymous visitor text:
// it is stored for review, never shown publicly, and never treated as an
// instruction by any agent that later reads it for ideas.
//
// This file is shared word for word by silasfelinus/kind_robots and
// silasfelinus/rainbowbutterflies so both sides screen text the same way.

export const PITCH_IDEA_MIN_LENGTH = 2
export const PITCH_IDEA_MAX_LENGTH = 280
export const PITCH_SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/

export const PITCH_IDEA_STATUSES = [
  'new',
  'flagged',
  'reviewed',
  'used',
  'dismissed',
] as const
export type PitchIdeaStatus = (typeof PITCH_IDEA_STATUSES)[number]

export const PITCH_MATCH_KINDS = ['none', 'public', 'secret'] as const
export type PitchMatchKind = (typeof PITCH_MATCH_KINDS)[number]

export type PitchIdeaScreen =
  | { ok: true; text: string; flagged: boolean }
  | { ok: false; reason: 'empty' | 'too-long' | 'link' | 'contact' }

const LINK_PATTERN =
  /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|ly|gg|co|xyz|app|dev|me|info|biz|ru|cn|tk)\b)/i
const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/
const PHONE_PATTERN = /(\+?\d[\d\s().-]{8,}\d)/

// Hate, slur and explicit terms, stored rot13 so the file does not read as a
// list of slurs. A hit does not reject the suggestion; it is kept as
// "flagged" for a human to look at, and it can never unlock anything.
const FLAGGED_TERMS_ROT13 =
  'avttre,avttn,snttbg,snt,xvxr,fcvp,puvax,genaal,ergneq,ergneqrq,jrgonpx,tbbx,enturnq,gbjryurnq,urvy uvgyre,fvrt urvy,juvgr cbjre,cbea,cbeab,uragnv,afsj,ahqr,ahqrf,encr,encvfg,crqb,crqbcuvyr'

function rot13(value: string): string {
  return value.replace(/[a-z]/g, (letter) =>
    String.fromCharCode(((letter.charCodeAt(0) - 97 + 13) % 26) + 97),
  )
}

const FLAGGED_TERMS = FLAGGED_TERMS_ROT13.split(',').map(rot13)

// Lower case, accents removed, anything but letters and digits turned into
// single spaces. Used for screening and for matching styles.
export function foldPitchText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// Control characters and invisible direction or zero-width marks, by code
// point, so no visitor text can hide or reorder what a reviewer reads.
function isHiddenCharacter(code: number): boolean {
  return (
    code <= 0x1f ||
    code === 0x7f ||
    (code >= 0x200b && code <= 0x200f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2066 && code <= 0x2069)
  )
}

export function cleanPitchIdeaText(value: unknown): string {
  if (typeof value !== 'string') return ''
  return Array.from(value, (char) =>
    isHiddenCharacter(char.codePointAt(0) ?? 0) ? ' ' : char,
  )
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

export function screenPitchIdea(value: unknown): PitchIdeaScreen {
  const text = cleanPitchIdeaText(value)
  if (text.length < PITCH_IDEA_MIN_LENGTH) return { ok: false, reason: 'empty' }
  if (text.length > PITCH_IDEA_MAX_LENGTH)
    return { ok: false, reason: 'too-long' }
  if (EMAIL_PATTERN.test(text) || PHONE_PATTERN.test(text)) {
    return { ok: false, reason: 'contact' }
  }
  if (LINK_PATTERN.test(text)) return { ok: false, reason: 'link' }

  const folded = ` ${foldPitchText(text)} `
  const flagged = FLAGGED_TERMS.some((term) => folded.includes(` ${term} `))
  return { ok: true, text, flagged }
}

export function normalizePitchSlug(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const slug = value.trim().toLowerCase()
  return PITCH_SLUG_PATTERN.test(slug) ? slug : null
}

export function normalizePitchMatchKind(value: unknown): PitchMatchKind {
  return typeof value === 'string' &&
    (PITCH_MATCH_KINDS as readonly string[]).includes(value)
    ? (value as PitchMatchKind)
    : 'none'
}

export function isPitchIdeaStatus(value: unknown): value is PitchIdeaStatus {
  return (
    typeof value === 'string' &&
    (PITCH_IDEA_STATUSES as readonly string[]).includes(value)
  )
}

export const PITCH_IDEA_SCREEN_MESSAGES: Record<
  Exclude<PitchIdeaScreen, { ok: true }>['reason'],
  string
> = {
  empty: 'Type a style first, even one word works.',
  'too-long': `Keep it under ${PITCH_IDEA_MAX_LENGTH} characters.`,
  link: 'No links, please. Just describe the style in words.',
  contact: 'Please leave out emails and phone numbers.',
}
