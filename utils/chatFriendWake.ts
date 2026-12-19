// utils/chatFriendWake.ts
//
// Pure rules for the Chat Friend wake word (voice chat plan, last phase),
// shared by the wake store and the contract test. "Serendipity" or "hey
// Serendipity" always wakes it; while a partner is on the corner button,
// that partner's name works as a second wake word. After the wake word comes
// one short spoken command, matched the way annyang matches phrases, with
// no extra dependency: call, text, open, surprise me, open messages, stop
// listening. Anything else said to Serendipity becomes a text to her, and
// anything said to the partner by name becomes a text to that partner.

export const CHAT_WAKE_HOST = 'serendipity'
export const CHAT_WAKE_FOLLOWUP_MS = 7000
export const CHAT_WAKE_MAX_MESSAGE = 600
export const CHAT_WAKE_RESTART_LIMIT = 30
export const CHAT_WAKE_RESTART_WINDOW_MS = 60_000
export const CHAT_WAKE_ACTION_SHOW_MS = 6000
export const CHAT_WAKE_LANG = 'en-US'
export const CHAT_CONVERSATION_QUIET_MS = 45_000

export type WakeSource = 'host' | 'alias'

export type WakeCommand =
  | { kind: 'call'; name: string | null }
  | { kind: 'text'; words: string }
  | { kind: 'open'; name: string }
  | { kind: 'surprise' }
  | { kind: 'crossover' }
  | { kind: 'next' }
  | { kind: 'keep' }
  | { kind: 'messages' }
  | { kind: 'sleep' }
  | { kind: 'hangUp' }
  | { kind: 'say'; message: string }

export type WakeHit =
  | { kind: 'none' }
  | { kind: 'armed'; via: WakeSource }
  | { kind: 'command'; via: WakeSource; command: WakeCommand }

const GREETINGS = new Set(['hey', 'hi', 'hello', 'okay', 'ok', 'yo', 'oh'])
const TITLE_WORDS = new Set([
  'the',
  'captain',
  'doctor',
  'dr',
  'mr',
  'mrs',
  'ms',
  'miss',
  'lady',
  'lord',
  'sir',
  'professor',
  'king',
  'queen',
  'prince',
  'princess',
  'little',
  'big',
  'old',
  'young',
  'aunt',
  'uncle',
  'grandma',
  'grandpa',
  'saint',
  'agent',
])
const FILLER_END = new Set(['please', 'now', 'thanks'])

export function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/'s$/, '')
    .replace(/[^a-z0-9]+/g, '')
}

export function normalizePhrase(text: string): string {
  return text.split(/\s+/).map(normalizeWord).filter(Boolean).join(' ')
}

export function editDistance(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i++) {
    const current = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min(
        current[j - 1]! + 1,
        previous[j]! + 1,
        previous[j - 1]! + cost,
      )
    }
    previous = current
  }
  return previous[b.length]!
}

/** Spoken words rarely come back spelled the same: a long name may be off by
 * a letter or two, a short one has to match exactly. */
export function sameWord(heard: string, wanted: string): boolean {
  if (!heard || !wanted) return false
  if (heard === wanted) return true
  const shortest = Math.min(heard.length, wanted.length)
  if (shortest < 5) return false
  return editDistance(heard, wanted) <= (shortest >= 8 ? 2 : 1)
}

type Words = { raw: string[]; norm: string[] }

function splitWords(transcript: string): Words {
  const raw: string[] = []
  const norm: string[] = []
  for (const piece of transcript.trim().split(/\s+/)) {
    const clean = normalizeWord(piece)
    if (!clean) continue
    raw.push(piece)
    norm.push(clean)
  }
  return { raw, norm }
}

function rawFrom(words: Words, start: number): string {
  return words.raw
    .slice(start)
    .join(' ')
    .replace(/^[\s,.:;!?-]+/, '')
    .replace(/[\s]+$/, '')
    .trim()
}

/** How many words at `start` spell the host wake word, or 0. Accepts one
 * word ("Serendipity") or two that a recognizer split ("Seren dipity"). */
function hostWordsAt(norm: string[], start: number): number {
  const one = norm[start] ?? ''
  if (one.length >= 8 && sameWord(one, CHAT_WAKE_HOST)) return 1
  const two = one + (norm[start + 1] ?? '')
  if (norm[start + 1] && two.length >= 8 && sameWord(two, CHAT_WAKE_HOST))
    return 2
  return 0
}

/** The words of a partner name that work as a wake word: the whole name,
 * and its first word when that is a real name rather than a title. */
export function aliasForms(name: string | null | undefined): string[][] {
  const words = normalizePhrase(name ?? '')
    .split(' ')
    .filter(Boolean)
  if (!words.length) return []
  if (words.length === 1 && sameWord(words[0]!, CHAT_WAKE_HOST)) return []
  const forms = [words]
  const first = words[0]!
  if (words.length > 1 && first.length >= 3 && !TITLE_WORDS.has(first))
    forms.push([first])
  return forms
}

function formAt(norm: string[], start: number, form: string[]): boolean {
  return form.every((word, index) => sameWord(norm[start + index] ?? '', word))
}

function aliasWordsAt(norm: string[], start: number, alias: string[][]) {
  for (const form of alias) if (formAt(norm, start, form)) return form.length
  return 0
}

function trimEnd(words: string[]): string[] {
  const next = [...words]
  while (next.length && FILLER_END.has(next[next.length - 1]!)) next.pop()
  return next
}

const CALL_TARGET_SELF = new Set(['me', 'them', 'her', 'him', 'back', 'it'])

/** Reads one spoken command after the wake word. */
export function parseWakeCommand(
  transcript: string,
  via: WakeSource,
): WakeCommand | null {
  const words = splitWords(transcript)
  const norm = trimEnd(words.norm)
  if (!norm.length) return null
  const phrase = norm.join(' ')
  if (
    /^(stop listening|go to sleep|sleep|stop listening to me|that's all|nevermind|never mind)$/.test(
      phrase,
    )
  )
    return { kind: 'sleep' }
  if (/^(hang up|end the call|end call|hang up the phone)$/.test(phrase))
    return { kind: 'hangUp' }
  if (
    /^(surprise me|someone new|chance encounter|roll the dice|deal me someone|introduce me to someone)$/.test(
      phrase,
    )
  )
    return { kind: 'surprise' }
  if (
    /^(crossover|do a crossover|start a crossover|introduce two strangers|surprise me with two)$/.test(
      phrase,
    )
  )
    return { kind: 'crossover' }
  if (/^(next|next please|someone else|deal again|pass)$/.test(phrase))
    return { kind: 'next' }
  if (/^(keep|keep them|keep this one|keep this chat)$/.test(phrase))
    return { kind: 'keep' }
  if (
    /^((open|show)( my)? (messages|chats|texts)|messages|my messages)$/.test(
      phrase,
    )
  )
    return { kind: 'messages' }

  let start = 0
  if (norm[0] === 'please') start = 1
  const verb = norm[start]
  if (verb === 'call' || verb === 'ring' || verb === 'phone') {
    let skip = start + 1
    if (norm[skip] === 'up') skip++
    const rest = norm.slice(skip)
    if (!rest.length || (rest.length === 1 && CALL_TARGET_SELF.has(rest[0]!)))
      return { kind: 'call', name: null }
    return { kind: 'call', name: rawFrom(words, skip) }
  }
  if (verb === 'text' || verb === 'message' || verb === 'tell') {
    let skip = start + 1
    if (norm[skip] === 'to') skip++
    const rest = rawFrom(words, skip)
    if (rest) return { kind: 'text', words: rest }
  }
  if (
    verb === 'send' &&
    (norm[start + 1] === 'a' || norm[start + 1] === 'an') &&
    (norm[start + 2] === 'text' || norm[start + 2] === 'message') &&
    norm[start + 3] === 'to'
  ) {
    const rest = rawFrom(words, start + 4)
    if (rest) return { kind: 'text', words: rest }
  }
  const openers: string[][] = [
    ['open'],
    ['chat', 'with'],
    ['talk', 'to'],
    ['switch', 'to'],
    ['go', 'to'],
  ]
  for (const opener of openers) {
    if (opener.every((word, index) => norm[start + index] === word)) {
      const rest = rawFrom(words, start + opener.length)
      if (rest) return { kind: 'open', name: rest }
    }
  }
  const message = rawFrom(words, 0).slice(0, CHAT_WAKE_MAX_MESSAGE)
  return message ? { kind: 'say', message } : null
}

/**
 * Looks for a wake word at the start of one finished stretch of speech.
 * Speech that does not start with a wake word is ignored, unless a bare wake
 * word armed a short follow-up window, in which case the whole stretch is
 * the command. A greeting such as "hey" may come first.
 */
export function readWake(
  transcript: string,
  context: {
    alias?: string | null
    armedVia?: WakeSource | null
  } = {},
): WakeHit {
  const words = splitWords(transcript)
  if (!words.norm.length) return { kind: 'none' }
  let start = 0
  if (GREETINGS.has(words.norm[0]!) && words.norm.length > 1) start = 1
  const alias = aliasForms(context.alias)
  let via: WakeSource | null = null
  let used = hostWordsAt(words.norm, start)
  if (used) via = 'host'
  else {
    used = aliasWordsAt(words.norm, start, alias)
    if (used) via = 'alias'
  }
  if (!via) {
    if (!context.armedVia) return { kind: 'none' }
    const command = parseWakeCommand(transcript, context.armedVia)
    return command
      ? { kind: 'command', via: context.armedVia, command }
      : { kind: 'none' }
  }
  const rest = rawFrom(words, start + used)
  const command = rest ? parseWakeCommand(rest, via) : null
  return command ? { kind: 'command', via, command } : { kind: 'armed', via }
}

export type NamedPartner = { name: string }

function nameForms(name: string): string[][] {
  const words = normalizePhrase(name).split(' ').filter(Boolean)
  if (!words.length) return []
  const forms = [words]
  const first = words[0]!
  if (words.length > 1 && first.length >= 3 && !TITLE_WORDS.has(first))
    forms.push([first])
  const last = words[words.length - 1]!
  if (words.length > 1 && last.length >= 3 && last !== first) forms.push([last])
  return forms
}

/**
 * Finds which partner a spoken stretch starts with ("Zuzu I'm running
 * late"). The longest match wins; on a tie the earlier candidate wins, so
 * callers list the partners they expect most first. Returns the partner and
 * the words left over, with a leading "that" or "saying" dropped.
 */
export function splitRecipient<T extends NamedPartner>(
  spoken: string,
  candidates: readonly T[],
): { partner: T; message: string } | null {
  const words = splitWords(spoken)
  if (!words.norm.length) return null
  let best: { partner: T; used: number } | null = null
  for (const partner of candidates) {
    for (const form of nameForms(partner.name)) {
      if (!formAt(words.norm, 0, form)) continue
      if (!best || form.length > best.used)
        best = { partner, used: form.length }
    }
  }
  if (!best) return null
  let skip = best.used
  const next = words.norm[skip]
  if (next === 'that' || next === 'saying') skip++
  else if (next === 'to' && words.norm[skip + 1] === 'say') skip += 2
  return {
    partner: best.partner,
    message: rawFrom(words, skip).slice(0, CHAT_WAKE_MAX_MESSAGE),
  }
}

/** The partner a spoken name means, when the whole name was said. */
export function matchPartnerName<T extends NamedPartner>(
  spoken: string,
  candidates: readonly T[],
): T | null {
  const split = splitRecipient(spoken, candidates)
  if (!split) return null
  return trimEnd(normalizePhrase(split.message).split(' ').filter(Boolean))
    .length
    ? null
    : split.partner
}

/** A whole call turn that only asks to hang up ends the call instead of
 * being sent to the partner. */
export function isHangUpPhrase(text: string): boolean {
  const phrase = trimEnd(normalizePhrase(text).split(' ').filter(Boolean))
  if (!phrase.length) return false
  let start = 0
  if (GREETINGS.has(phrase[0]!)) start = 1
  start += hostWordsAt(phrase, start)
  const rest = phrase.slice(start).join(' ')
  return /^(hang up|end the call|end call|hang up the phone)$/.test(rest)
}

/** In conversation mode a whole turn that only says goodbye ends the call,
 * so the person never has to say the wake word or "hang up" to finish. */
export function isGoodbyePhrase(text: string): boolean {
  if (isHangUpPhrase(text)) return true
  const phrase = trimEnd(normalizePhrase(text).split(' ').filter(Boolean))
  if (!phrase.length) return false
  let start = 0
  if (phrase[0] === 'okay' || phrase[0] === 'ok') start = 1
  if (phrase[start] === 'thanks' || phrase[start] === 'thank') {
    start++
    if (phrase[start] === 'you') start++
  }
  const rest = phrase.slice(start)
  if (rest.length && hostWordsAt(rest, rest.length - 1) === 1) rest.pop()
  return /^(goodbye|good bye|bye|bye bye|bye for|that all|that is all|talk to you later|talk later|see you|see you later|good night|goodnight|stop the conversation|end the conversation)$/.test(
    rest.join(' '),
  )
}

/** Continuous recognition ends on long silence and is restarted; too many
 * restarts in a minute means the device is refusing, so listening stops. */
export function canRestart(history: readonly number[], now: number): boolean {
  const recent = history.filter(
    (at) => now - at < CHAT_WAKE_RESTART_WINDOW_MS,
  ).length
  return recent < CHAT_WAKE_RESTART_LIMIT
}

/** Picks a Character to meet for "surprise me": someone with art the person
 * has not chatted with yet, or anyone new if none has art. */
export function pickChanceEncounter<
  T extends { key: string; imagePath: string | null; isPreset: boolean },
>(
  candidates: readonly T[],
  knownKeys: ReadonlySet<string>,
  random: () => number = Math.random,
): T | null {
  const fresh = candidates.filter(
    (card) => !card.isPreset && !knownKeys.has(card.key),
  )
  const withArt = fresh.filter((card) => !!card.imagePath)
  const pool = withArt.length ? withArt : fresh
  if (!pool.length) return null
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))]!
}

export function wakeSettingKey(userId: number): string {
  return 'chat-friend:wake:' + userId
}

export function conversationSettingKey(userId: number): string {
  return 'chat-friend:conversation:' + userId
}
