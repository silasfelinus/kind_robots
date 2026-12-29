// utils/chatFriendEncounter.ts
//
// Pure rules for Serendipity's chance encounters, shared by the Nitro routes,
// the store and the contract test. A chance encounter deals a Character the
// viewer has not met yet into a scene (a place, a vibe and a hook) and has
// them speak first. Crossover drops two Characters who have never met into a
// scene together, with the viewer as the third voice. Drift lets a new
// Character walk in when the conversation changes subject, carrying a short
// handoff of what was said.

import { cleanReply, type ChatExpression } from './chatFriend'
import { withoutReasoning } from './replyReasoning'
import { VOICE_NOTE_ORIGIN } from './voiceNote'

export const CHAT_ORIGINS = [
  'DIRECT',
  'CHANCE_ENCOUNTER',
  'CROSSOVER',
  'DRIFT',
  VOICE_NOTE_ORIGIN,
] as const
export type ChatOrigin = (typeof CHAT_ORIGINS)[number]

export const ENCOUNTER_KINDS = ['chance', 'crossover'] as const
export type EncounterKind = (typeof ENCOUNTER_KINDS)[number]

export const CHAT_DRIFT_KIND = 'DRIFT'
export const CHAT_SCENE_KIND = 'SCENE'
export const CHAT_DRIFT_MIN_TEXTS = 6
export const CHAT_DRIFT_TOPIC_MAX = 60
export const ENCOUNTER_OPENER_TOKENS = 220
export const ENCOUNTER_OPENER_PRIORITY = 85
export const ENCOUNTER_OPENER_DEADLINE_MS = 45 * 60_000
export const ENCOUNTER_PERSONA_CHARS = 1800
export const CHAT_OPENER_JOB_PREFIX = 'chat-opener:'
export const CROSSOVER_KEY_PREFIX = 'crossover:'

export type ScenePlace = {
  title: string
  blurb: string
  imagePath: string | null
}

export type SceneGuest = {
  key: string
  id: number
  name: string
  imagePath: string | null
}

export type SceneHandoff = {
  fromName: string
  fromThreadId: number
  topic: string
  lines: string[]
}

export type ChatScene = {
  location: ScenePlace
  vibe: ScenePlace
  hook: string
  host: SceneGuest | null
  guest: SceneGuest | null
  handoff: SceneHandoff | null
}

const FALLBACK_LOCATIONS = [
  'a night market strung with paper lanterns',
  'a train platform at dusk',
  'a rooftop garden above the city',
  'a laundromat at two in the morning',
  'a lighthouse café on a windy cliff',
  'the quiet reading room of an old library',
  'a ferry crossing a foggy bay',
  'a roadside diner with one flickering sign',
]

const FALLBACK_VIBES = [
  'cozy',
  'mysterious',
  'electric',
  'wistful',
  'giddy',
  'hushed',
  'stormy',
  'sun-drenched',
]

const CHANCE_HOOKS = [
  'you both reach for the last one of something at the same moment',
  'they are lost and ask you for directions',
  'a sudden downpour has you both waiting under the same awning',
  'they just dropped something and you caught it',
  'they are celebrating something small and need someone to tell',
  'they are losing an argument with a vending machine',
  'they overheard you say something and cannot help joining in',
  'they are racing to finish something before closing time',
  'they think they recognize you from somewhere',
  'they are waiting for someone who is very late',
]

const CROSSOVER_HOOKS = [
  'they were seated at the same table by mistake',
  'they both think they are here to meet you',
  'they are stuck in the same very slow line',
  "one of them picked up the other one's bag by accident",
  'they are both trying to win the same raffle prize',
  'the lights just went out and they bumped into each other',
  'they arrived to the same appointment at the same time',
]

export function parseEncounterKind(value: unknown): EncounterKind | null {
  return typeof value === 'string' &&
    (ENCOUNTER_KINDS as readonly string[]).includes(value)
    ? (value as EncounterKind)
    : null
}

export function pickOne<T>(
  items: readonly T[],
  random: () => number = Math.random,
): T | null {
  if (!items.length) return null
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))]!
}

function oneLine(value: string | null | undefined, max: number): string {
  const text = (value ?? '').replace(/\s+/g, ' ').trim()
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text
}

export type ScenePoolItem = {
  title: string
  description?: string | null
  flavorText?: string | null
  imagePath?: string | null
}

function placeFrom(item: ScenePoolItem | null, fallback: string): ScenePlace {
  if (!item) return { title: fallback, blurb: '', imagePath: null }
  return {
    title: oneLine(item.title, 80),
    blurb: oneLine(item.flavorText || item.description, 200),
    imagePath: item.imagePath || null,
  }
}

/** Deals a scene: a place (preferring one with art), a vibe and a hook. */
export function dealScene(
  pools: {
    locations: readonly ScenePoolItem[]
    vibes: readonly ScenePoolItem[]
  },
  kind: EncounterKind,
  random: () => number = Math.random,
): ChatScene {
  const withArt = pools.locations.filter((item) => !!item.imagePath)
  const location = pickOne(withArt.length ? withArt : pools.locations, random)
  const vibe = pickOne(pools.vibes, random)
  const hooks = kind === 'crossover' ? CROSSOVER_HOOKS : CHANCE_HOOKS
  return {
    location: placeFrom(location, pickOne(FALLBACK_LOCATIONS, random)!),
    vibe: placeFrom(vibe, pickOne(FALLBACK_VIBES, random)!),
    hook: pickOne(hooks, random)!,
    host: null,
    guest: null,
    handoff: null,
  }
}

function asPlace(value: unknown): ScenePlace | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  if (typeof row.title !== 'string' || !row.title.trim()) return null
  return {
    title: oneLine(row.title, 80),
    blurb: typeof row.blurb === 'string' ? oneLine(row.blurb, 200) : '',
    imagePath:
      typeof row.imagePath === 'string' && row.imagePath ? row.imagePath : null,
  }
}

function asGuest(value: unknown): SceneGuest | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  const id = Number(row.id)
  if (!Number.isSafeInteger(id) || id <= 0) return null
  if (typeof row.name !== 'string' || !row.name.trim()) return null
  return {
    key: 'character:' + id,
    id,
    name: oneLine(row.name, 80),
    imagePath:
      typeof row.imagePath === 'string' && row.imagePath ? row.imagePath : null,
  }
}

function asHandoff(value: unknown): SceneHandoff | null {
  if (!value || typeof value !== 'object') return null
  const row = value as Record<string, unknown>
  const from = Number(row.fromThreadId)
  if (!Number.isSafeInteger(from) || from <= 0) return null
  if (typeof row.fromName !== 'string') return null
  const lines = Array.isArray(row.lines)
    ? row.lines
        .filter((line): line is string => typeof line === 'string')
        .map((line) => oneLine(line, 300))
        .slice(-6)
    : []
  return {
    fromName: oneLine(row.fromName, 80),
    fromThreadId: from,
    topic: typeof row.topic === 'string' ? oneLine(row.topic, 80) : '',
    lines,
  }
}

/** Reads the serialized ChatThread.scene column; bad data reads as none. */
export function parseScene(raw: string | null | undefined): ChatScene | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Record<string, unknown>
    if (!value || typeof value !== 'object') return null
    const location = asPlace(value.location)
    const vibe = asPlace(value.vibe)
    if (!location || !vibe) return null
    return {
      location,
      vibe,
      hook: typeof value.hook === 'string' ? oneLine(value.hook, 200) : '',
      host: asGuest(value.host),
      guest: asGuest(value.guest),
      handoff: asHandoff(value.handoff),
    }
  } catch {
    return null
  }
}

export function serializeScene(scene: ChatScene): string {
  return JSON.stringify(scene)
}

/** The thread key for a crossover: both Characters, smaller id first, so
 * the same pair is never dealt to the same viewer twice. */
export function crossoverKey(a: number, b: number): string {
  const [low, high] = a < b ? [a, b] : [b, a]
  return CROSSOVER_KEY_PREFIX + low + ':' + high
}

export function sceneLine(scene: ChatScene): string {
  return scene.location.title + ' · ' + scene.vibe.title
}

function placeText(place: ScenePlace): string {
  return place.blurb ? place.title + ' (' + place.blurb + ')' : place.title
}

/** The scene, written into the system prompt of every reply in the thread. */
export function sceneInstruction(scene: ChatScene, viewerName: string): string {
  const lines = [
    'The scene you are in right now:',
    'Place: ' + placeText(scene.location),
    'Mood: ' + placeText(scene.vibe),
  ]
  if (scene.hook) lines.push('What just happened: ' + scene.hook + '.')
  if (scene.handoff) {
    lines.push(
      `You dropped by while ${viewerName} was talking with ${scene.handoff.fromName}` +
        (scene.handoff.topic ? ` about ${scene.handoff.topic}` : '') +
        `. You heard the end of it and have something to add. ${scene.handoff.fromName} is still there and has not left, and ${viewerName} can go on talking with them at any time. You two are texting separately, so never say that ${scene.handoff.fromName} left, stepped away or is busy, and never speak for them.`,
    )
  }
  lines.push(
    `You and ${viewerName} have not met before this. Stay in the scene, notice it, and let it color what you say.`,
  )
  return lines.join('\n')
}

/** Tells the model it may flag a change of subject so someone new walks in. */
export function driftInstruction(): string {
  return (
    'If the conversation has clearly moved on to a brand new subject, ' +
    'add [DRIFT: the new subject in a few words] just before your mood tag. ' +
    'Most replies should not have it.'
  )
}

export function trimPersona(text: string): string {
  return text.length > ENCOUNTER_PERSONA_CHARS
    ? text.slice(0, ENCOUNTER_PERSONA_CHARS).trimEnd() + '…'
    : text
}

/** The group-text rules for a crossover, after both personas. */
export function crossoverInstruction(
  host: string,
  guest: string,
  viewerName: string,
  expressions: readonly string[],
): string {
  return [
    `This is a group text between ${host}, ${guest} and ${viewerName}.`,
    `You write for ${host} and ${guest} only, never for ${viewerName}.`,
    `${host} and ${guest} have never met before this scene.`,
    'Reply with one or two short texts. Put each on its own line, starting with the speaker name and a colon, like:',
    `${host}: ...`,
    `${guest}: ...`,
    'Either one may speak, or both. 1 to 2 sentences each, casual and in their own voice.',
    'No narration, no stage directions, no lists.',
    'End each text with exactly one mood tag chosen from: ' +
      expressions.map((tag) => '[' + tag + ']').join(' '),
  ].join('\n')
}

export type ReplyPart = {
  content: string
  expression: ChatExpression | null
  speaker: 'host' | 'guest'
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}

function speakerOf(
  label: string,
  host: string,
  guest: string,
): 'host' | 'guest' | null {
  const said = label.trim().toLowerCase()
  if (!said) return null
  const forms = (name: string) =>
    [name.trim().toLowerCase(), firstName(name).toLowerCase()].filter(Boolean)
  if (forms(guest).includes(said)) return 'guest'
  if (forms(host).includes(said)) return 'host'
  return null
}

/** Splits a crossover reply into one text per speaker. Lines that start with
 * a speaker's name and a colon open a new text; other lines join the text
 * above them. A reply with no names at all is the host's. */
export function splitCrossoverReply(
  raw: string,
  host: string,
  guest: string,
): ReplyPart[] {
  const text = withoutReasoning(raw).trim()
  const parts: { speaker: 'host' | 'guest'; lines: string[] }[] = []
  for (const line of text.split('\n')) {
    const match = /^\s*\**([^:*\n]{1,40})\**\s*:\s*(.*)$/.exec(line)
    const name = match?.[1] ?? ''
    const said = match?.[2] ?? ''
    const who = name ? speakerOf(name, host, guest) : null
    if (who) parts.push({ speaker: who, lines: [said] })
    else if (parts.length) parts[parts.length - 1]!.lines.push(line)
    else parts.push({ speaker: 'host', lines: [line] })
  }
  return parts
    .map((part) => {
      const clean = cleanReply(part.lines.join('\n'))
      return { ...clean, speaker: part.speaker }
    })
    .filter((part) => part.content)
    .slice(0, 3)
}

export type LandedPart = {
  content: string
  expression: ChatExpression | null
  speaker: string | null
}

/** Turns a finished reply job's text into the texts that land in a thread:
 * a crossover splits into one text per speaker (the guest's carry the guest
 * key in speaker), anything else is one text. A [DRIFT: subject] flag is
 * taken out and returned so a walk-in can follow. */
export function replyParts(
  raw: string,
  thread: { origin: string; scene: string | null },
): { parts: LandedPart[]; driftTopic: string | null } {
  const { text, topic } = takeDriftTag(withoutReasoning(raw))
  const scene = thread.origin === 'CROSSOVER' ? parseScene(thread.scene) : null
  if (scene?.host && scene.guest) {
    const guest = scene.guest
    const parts = splitCrossoverReply(text, scene.host.name, guest.name).map(
      (part) => ({
        content: part.content,
        expression: part.expression,
        speaker: part.speaker === 'guest' ? guest.key : null,
      }),
    )
    return { parts, driftTopic: null }
  }
  const clean = cleanReply(text)
  return {
    parts: clean.content ? [{ ...clean, speaker: null }] : [],
    driftTopic: topic,
  }
}

/** Pulls a [DRIFT: subject] flag out of a reply. */
export function takeDriftTag(raw: string): {
  text: string
  topic: string | null
} {
  let topic: string | null = null
  const text = raw.replace(
    /\[\s*DRIFT\s*(?::\s*([^\]\n]{0,80}))?\]/gi,
    (_match, subject?: string) => {
      const cleaned = oneLine(subject ?? '', CHAT_DRIFT_TOPIC_MAX)
      topic = cleaned || topic || 'something new'
      return ''
    },
  )
  return { text, topic }
}

/** A walk-in waits until enough has been said since the last one. */
export function driftAllowed(userTextsSinceLastDrift: number): boolean {
  return userTextsSinceLastDrift >= CHAT_DRIFT_MIN_TEXTS
}

/** Words worth searching Characters for, from a drift subject. */
export function topicWords(topic: string): string[] {
  const skip = new Set([
    'the',
    'and',
    'about',
    'with',
    'something',
    'new',
    'their',
    'your',
    'from',
    'into',
    'that',
    'this',
  ])
  return [
    ...new Set(
      topic
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length >= 4 && !skip.has(word)),
    ),
  ].slice(0, 4)
}

/** How a new partner opens: mid-scene for an encounter, joining in for a
 * walk-in, and both voices at once for a crossover. */
export function openerRequest(
  scene: ChatScene,
  viewerName: string,
  names: { host: string; guest?: string | null },
): string {
  if (scene.handoff) {
    const said = scene.handoff.lines.length
      ? scene.handoff.lines.join('\n')
      : '(you only caught the tail end)'
    return [
      `You drop by while ${viewerName} and ${scene.handoff.fromName} are texting. The last few texts:`,
      said,
      `${scene.handoff.fromName} is still there. Text ${viewerName} first: say who you are, show you heard, add your own take, and leave it up to ${viewerName} whether to chat with you too.`,
    ].join('\n')
  }
  if (names.guest)
    return `The scene starts now. ${names.host} and ${names.guest} notice ${viewerName} and each other. Write the first texts.`
  return `The scene starts now. You notice ${viewerName} and speak first, already in the middle of the moment. Write your first text.`
}

/** The partner card a thread shows: a crossover names both Characters. */
export function threadPartnerName(
  name: string,
  origin: string,
  scene: ChatScene | null,
): string {
  if (origin === 'CROSSOVER' && scene?.guest)
    return firstName(name) + ' & ' + firstName(scene.guest.name)
  return name
}

export function originLabel(origin: string): string {
  if (origin === 'CHANCE_ENCOUNTER') return 'Chance encounter'
  if (origin === 'CROSSOVER') return 'Crossover'
  if (origin === 'DRIFT') return 'Dropped by'
  if (origin === VOICE_NOTE_ORIGIN) return 'Voice note'
  return ''
}

/** The note left in a chat when someone new drops by. The chat goes on with
 * the partner it has; the newcomer has a chat of their own to open. */
export function visitLine(name: string): string {
  return `${name} dropped by and would like to chat too.`
}

/** Who a visit note is about. Notes from before 2026-12-29 said that they
 * walked in and that the partner stepped away. */
export function visitorName(note: string): string {
  return (
    /^(.+?) (?:dropped by and would|walked in\. .+ stepped away)/.exec(
      note,
    )?.[1] ?? 'Someone new'
  )
}
