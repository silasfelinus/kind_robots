// The squish workshop: the sounds an administrator can play, tune and judge
// for Alien Midwife, what they said about each, and what they asked for.
// Everything here is pure: the catalogue, validation, the comparison of kept
// and rejected sounds, and the text of the issues that reach the agents.
import catalogue from './sounds.json'

export const WORKSHOP_ID = 'alien-midwife'
export const VERDICTS = ['preferred', 'rejected', 'undecided'] as const
export type Verdict = (typeof VERDICTS)[number]
export type Method = 'breath' | 'gut' | 'mouth' | 'wet'
export type SoundFacts = {
  pitch: number
  bright: number
  hiss: number
  attack: number
  long: number
}
/** `keys` are the recorded notes: which note, where it starts and how long it is, in samples. */
export type WorkshopSound = {
  id: string
  version: number
  name: string
  seat: string
  madeOf: string
  method: Method
  tone: number
  file: string
  bytes: number
  sha256: string
  /** Half steps between the key and what is heard, the way a double bass sounds an octave down. */
  sounds: number
  home: number[]
  keys: number[][]
  flesh: boolean
  facts: SoundFacts
  recordings: number
  asked: number[]
}
export const SOUNDS = catalogue.sounds as WorkshopSound[]
export const KIT_CLICK = catalogue.click
export const KIT_RATE = catalogue.rate
export const METHODS: Record<Method, string> = {
  breath: 'Only breath',
  gut: 'Only guts',
  mouth: 'Only mouths',
  wet: 'Only water, food and slime',
}
/** What was said back about a request that did not become a sound, by its number. */
export const REPLIES: Record<number, string> = {}

export type Settings = {
  pitch: number
  tone: number
  squish: number
  attack: number
  length: number
  wobble: number
  room: number
}
type Dial = {
  key: keyof Settings
  label: string
  low: string
  high: string
  min: number
  max: number
  step: number
}
export const DIALS: readonly Dial[] = [
  {
    key: 'pitch',
    label: 'Pitch',
    low: 'an octave down',
    high: 'an octave up',
    min: -12,
    max: 12,
    step: 1,
  },
  {
    key: 'tone',
    label: 'Frequency',
    low: 'dark',
    high: 'bright',
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: 'squish',
    label: 'Squish',
    low: 'cleaner note',
    high: 'messier',
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: 'attack',
    label: 'Softness',
    low: 'sudden',
    high: 'swells in',
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: 'length',
    label: 'Length',
    low: 'short',
    high: 'whole note',
    min: 0.1,
    max: 1,
    step: 0.01,
  },
  {
    key: 'wobble',
    label: 'Wobble',
    low: 'still',
    high: 'jelly',
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: 'room',
    label: 'Room',
    low: 'close',
    high: 'big ward',
    min: 0,
    max: 1,
    step: 0.01,
  },
]
const LOWEST = 200
const HIGHEST = 12000
/** The frequency dial goes by ear, so equal steps are equal steps up. */
export const toneHertz = (tone: number) =>
  LOWEST * (HIGHEST / LOWEST) ** Math.min(1, Math.max(0, tone))
export const toneOf = (hertz: number) =>
  Math.round((100 * Math.log(hertz / LOWEST)) / Math.log(HIGHEST / LOWEST)) /
  100
export const settingsOf = (sound: WorkshopSound): Settings => ({
  pitch: 0,
  tone: toneOf(sound.tone),
  squish: 0.5,
  attack: 0,
  length: 1,
  wobble: 0,
  room: 0.15,
})
export function sayDial(key: keyof Settings, value: number): string {
  if (key === 'pitch')
    return value === 0
      ? 'as played'
      : `${value > 0 ? '+' : ''}${value} half ${Math.abs(value) === 1 ? 'step' : 'steps'}`
  if (key === 'tone') {
    const hertz = toneHertz(value)
    return hertz < 1000
      ? `up to ${Math.round(hertz / 10) * 10} Hz`
      : `up to ${(hertz / 1000).toFixed(1)} kHz`
  }
  return `${Math.round(value * 100)}%`
}

export type VerdictInput = {
  soundId: string
  verdict: Verdict
  comment: string | null
  settings: Settings
}
export type SavedVerdict = VerdictInput & {
  soundVersion: number
  soundName: string
  at: string
}
export type SavedRequest = {
  id: number
  text: string
  issue: number | null
  at: string
}
export type WorkshopState = {
  verdicts: SavedVerdict[]
  requests: SavedRequest[]
}

const words = (value: unknown, most: number): string => {
  if (typeof value !== 'string') return ''
  const text = value.trim()
  if (text.length > most) throw new Error('Too long.')
  return text
}
export function parseSettings(value: unknown): Settings {
  const from = (value ?? {}) as Record<string, unknown>
  return Object.fromEntries(
    DIALS.map(({ key, min, max }) => {
      const n = from[key]
      if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max)
        throw new Error('Invalid setting.')
      return [key, n]
    }),
  ) as Settings
}
export function parseVerdict(value: unknown): VerdictInput {
  const from = (value ?? {}) as Record<string, unknown>
  if (!SOUNDS.some((s) => s.id === from.soundId))
    throw new Error('No such sound.')
  if (!VERDICTS.includes(from.verdict as Verdict))
    throw new Error('Invalid verdict.')
  return {
    soundId: from.soundId as string,
    verdict: from.verdict as Verdict,
    comment: words(from.comment, 2000) || null,
    settings: parseSettings(from.settings),
  }
}
export function parseRequest(value: unknown): string {
  const text = words((value as { text?: unknown } | null)?.text, 1000)
  if (text.length < 3) throw new Error('Nothing asked for.')
  return text
}

/** Where a request has got to. A sound made for it names it in the catalogue. */
export function requestState(request: SavedRequest): {
  step: 'added' | 'answered' | 'sent' | 'saved'
  words: string
} {
  const made = SOUNDS.filter((s) => s.asked.includes(request.id))
  if (made.length)
    return {
      step: 'added',
      words: `Added: ${made.map((s) => s.name).join(', ')}`,
    }
  const reply = REPLIES[request.id]
  if (reply) return { step: 'answered', words: reply }
  return request.issue
    ? { step: 'sent', words: 'Sent to Claude, not made yet' }
    : { step: 'saved', words: 'Saved here, but not sent to Claude yet' }
}

const PLAIN: Record<keyof SoundFacts, (n: number) => string> = {
  pitch: (n) =>
    n > 0.95
      ? 'sings a clear note'
      : n > 0.75
        ? 'mostly a note'
        : 'half note, half noise',
  bright: (n) =>
    n < 400 ? 'very dark' : n < 600 ? 'dark' : n < 900 ? 'warm' : 'bright',
  hiss: (n) => (n < 0.01 ? 'no hiss' : n < 0.06 ? 'a little air' : 'airy'),
  attack: (n) =>
    n < 20 ? 'starts at once' : n < 90 ? 'starts softly' : 'swells in',
  long: (n) => (n < 0.5 ? 'very short' : n < 1.2 ? 'short' : 'long'),
}
/** What a listener needs to know when a key does not sound where it is written. */
export function saySounds(sounds: number): string {
  if (!sounds) return ''
  const far = Math.abs(sounds) / 12
  return `Sounds ${far === 1 ? 'an octave' : `${far} octaves`} ${sounds < 0 ? 'lower' : 'higher'} than the key`
}
export function sayFacts(facts: SoundFacts): string {
  const said = (['pitch', 'bright', 'hiss', 'attack', 'long'] as const)
    .map((key) => PLAIN[key](facts[key]))
    .join(', ')
  return said.charAt(0).toUpperCase() + said.slice(1)
}

export type Pattern = { label: string; kept: string; rejected: string }
/** What the kept sounds have in common that the rejected ones do not. Says nothing until there are three of each. */
export function patterns(verdicts: readonly SavedVerdict[]): Pattern[] {
  const of = (verdict: Verdict) =>
    verdicts.flatMap((v) => {
      const sound = SOUNDS.find((s) => s.id === v.soundId)
      return v.verdict === verdict && sound ? [{ sound, set: v.settings }] : []
    })
  const kept = of('preferred')
  const rejected = of('rejected')
  if (kept.length < 3 || rejected.length < 3) return []
  const middle = (list: number[]) =>
    [...list].sort((a, b) => a - b)[list.length >> 1] ?? 0
  const out: Pattern[] = []
  for (const [method, label] of Object.entries(METHODS)) {
    const a = kept.filter((k) => k.sound.method === method).length
    const b = rejected.filter((k) => k.sound.method === method).length
    if (a + b) out.push({ label, kept: `${a} kept`, rejected: `${b} rejected` })
  }
  const facts: [keyof SoundFacts, string, (n: number) => string][] = [
    ['bright', 'Middle of the sound', (n) => `${Math.round(n / 10) * 10} Hz`],
    ['long', 'Length of a note', (n) => `${n.toFixed(1)} s`],
    ['attack', 'Time to start', (n) => `${Math.round(n)} ms`],
    ['pitch', 'How clear the note is', (n) => `${Math.round(n * 100)}%`],
  ]
  for (const [key, label, say] of facts)
    out.push({
      label,
      kept: say(middle(kept.map((k) => k.sound.facts[key]))),
      rejected: say(middle(rejected.map((k) => k.sound.facts[key]))),
    })
  out.push({
    label: 'Squish dial',
    kept: sayDial('squish', middle(kept.map((k) => k.set.squish))),
    rejected: sayDial('squish', middle(rejected.map((k) => k.set.squish))),
  })
  return out
}

/** Somebody's own words inside an issue: kept as they are, and unable to ping anybody or close the block. */
const quoted = (text: string) =>
  text
    .replaceAll('@', '@\u200b')
    .split('\n')
    .map((line) => '> ' + line)
    .join('\n')
const changed = (v: SavedVerdict) => {
  const sound = SOUNDS.find((s) => s.id === v.soundId)
  if (!sound) return ''
  const plain = settingsOf(sound)
  return DIALS.filter((d) => Math.abs(v.settings[d.key] - plain[d.key]) > 1e-6)
    .map((d) => `${d.label} ${sayDial(d.key, v.settings[d.key])}`)
    .join(', ')
}
export function requestIssue(request: SavedRequest) {
  return {
    title: `Alien Midwife sound wanted (request ${request.id})`,
    body: [
      `Asked for in the squish workshop at /admin/organic-orchestra, request ${request.id}:`,
      quoted(request.text),
      'When it is made, add it to `utils/squishWorkshop/sounds.json` with this number in `asked`, or answer it in `REPLIES` in `utils/squishWorkshop/workshop.ts`.',
    ].join('\n\n'),
  }
}
export function verdictIssue(verdicts: readonly SavedVerdict[], day: string) {
  const list = (verdict: Verdict, title: string) => {
    const some = verdicts.filter((v) => v.verdict === verdict)
    if (!some.length) return []
    return [
      `### ${title} (${some.length})`,
      ...some.map((v) =>
        [
          `**${v.soundName}** (\`${v.soundId}\`, version ${v.soundVersion})${changed(v) ? `: ${changed(v)}` : ''}`,
          ...(v.comment ? [quoted(v.comment)] : []),
        ].join('\n\n'),
      ),
    ]
  }
  return {
    title: `Alien Midwife sound choices, ${day}`,
    body: [
      'Sent from the squish workshop at /admin/organic-orchestra.',
      ...list('preferred', 'Preferred'),
      ...list('rejected', 'Rejected'),
      ...list('undecided', 'Undecided, with a comment'),
    ].join('\n\n'),
  }
}
