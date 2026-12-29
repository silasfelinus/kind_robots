// utils/chatDrawing.ts
//
// Asking Serendipity or Sabrina for a picture in a text. This is the part that
// only reads and writes words: whether a text asks for one, what goes in it,
// what is never drawn from chat, and how each step is said. It is decided
// here, in code, because small chat models promise pictures that nobody makes.
import type { Companion } from './voiceNote'

export type DrawingAsk =
  /** Something to draw, in the person's own words. */
  | { kind: 'draw'; subject: string }
  /** The last picture once more, with a change when one was named. */
  | { kind: 'again'; change: string; loose?: true }
  /** She may pick. `extra` is any wish that came with it. */
  | { kind: 'surprise'; extra: string }
  /** Asked whether she draws, or to draw nothing in particular. */
  | { kind: 'what' }
  /** A picture of the person, whom she has never seen. */
  | { kind: 'viewer' }

const MAX_CHARS = 1200
const SUBJECT_CHARS = 600

const NOUN =
  '(?:pictures?|pics?|images?|drawings?|paintings?|portraits?|sketch(?:es)?|illustrations?|artworks?|art|photos?|photographs?|posters?|wallpapers?|cartoons?|doodles?|selfies?)'
const LEAD =
  /^(?:(?:hey|hi|hello|yo|ok|okay|so|um|uh|oh|well|please|pls|babe|love|serendipity|sabrina|now|and|also|then|just|quick|actually|cool|great|nice|awesome|perfect|thanks|thank you|yes|yeah|sure|maybe|can (?:you|u)|could (?:you|u)|would (?:you|u)|will (?:you|u)|i (?:want|need) (?:you|u) to|i(?:'d| would) (?:like|love) (?:you|u) to|try to|try and|go ahead and|let's)\b[\s,.!:-]*)+/i
const TO_ME = '(?:(?:for )?(?:me|us)(?:\\s+|[\\s,.!?]*$))?'
const DRAW = new RegExp(
  `^(?:re-?draw|draw|paint|sketch|illustrate|doodle)\\b\\s*${TO_ME}`,
  'i',
)
const COUNT =
  '(?:(?:an?|another|one(?: more)?|some|a (?:few|couple(?: of)?)|\\d+|two|three|four|five)\\s+)?'
/** "make me a watercolor painting of …" with what kind of picture it is. */
const MAKE = new RegExp(
  `^(make|create|generate|render|design|produce|do|send|text|show|give|get)\\s+${TO_ME}${COUNT}((?:[\\w'-]+\\s+){0,4}?${NOUN})(?:\\s+(?:of|with|showing|where|that shows|depicting|in which)\\s+(.+)|\\s*)$`,
  'is',
)
const WANT = new RegExp(
  `^(?:i(?:'d| would)?(?: really)? (?:want|like|love|need)|i wanna see|can i (?:have|get|see)|could i (?:have|get|see)|may i (?:have|see))\\s+(?:to see\\s+)?${COUNT}((?:[\\w'-]+\\s+){0,4}?${NOUN})\\s+(?:of|with|showing|where|depicting)\\s+(.+)$`,
  'is',
)
const ABLE = new RegExp(
  `^(?:(?:hey|hi|ok|okay|so|serendipity|sabrina)[\\s,]+)*(?:are you able to|can (?:you|u)|could (?:you|u)|do (?:you|u)(?: know how to)?|are (?:you|u) allowed to)\\s+(?:actually |really |even |also )*(?:draw|paint|sketch|(?:make|create|generate|do|send)\\s+${TO_ME}(?:some\\s+)?(?:${NOUN}|things))(?:\\s+(?:${NOUN}|things|stuff))?(?:\\s+(?:for (?:me|us)|here|in (?:this |the )?chat|now|yet|too|for real|at all))*\\s*\\?*$`,
  'i',
)
/** Saying "draw" without meaning a picture. */
const NOT_A_PICTURE =
  /^(?:up|out|on|from|near|back|away|upon|attention|straws?|lots?|cards?|a card(?=$|[\s,.!?]*$| from\b)|a (?:line|blank|conclusion|breath|bath|crowd|comparison|salary|parallel|distinction)|the (?:line|curtains?|blinds?|short straw|point|difference)|(?:any |some )?conclusions?|names?|inspiration|blood|power|how|why|(?:the|my|our) (?:fence|house|wall|room|nails|kitchen|bathroom|bedroom|door|deck|town))\b(?! of\b)/i
/** Real photos and what the household already has, which are looked up. */
const THEIRS =
  /^(?:my|our|us\b|the (?:kids|family|whole family|wedding|trip|house|cat|dog)|me and|we\b)/i
const PICK =
  /^(?:something|anything|whatever|surprise me|a surprise|what(?:ever)? you (?:want|like))\b(?:[\s,]+(?:you (?:want|like|love|feel like|think of)|else|for (?:me|us)|fun|random))*/i
const SURPRISE =
  /^(?:surprise me with )(?:an? |some )?(?:picture|image|drawing|painting|art)\b/i
const PRONOUN =
  /^(?:it|that|this|them|him|her|one|those|these|the same(?: thing| one| picture)?)\b/i
const AGAIN =
  /^(?:another(?: one)?|one more|again|do (?:it|that|one) again|(?:try|draw|paint|sketch) (?:it |that |one )?again|re-?draw(?: it| that)?|(?:the )?same (?:thing|one|picture)(?: again)?)(?=$|[\s,.!?]|\bbut\b)/i
const TWEAK =
  /^(?:now )?(?:make|turn|give) (?:it|him|her|them|that)\b(?! (?:up|happen|work|quick|stop|a (?:rest|try|break|shot)|to (?:me|us)|sound|rain))\s+(.+)$/is
const FILLER =
  /^(?:please|pls|thanks|thank you|ok|okay|love you|xo+|lol|haha)[\s.!]*$/i
const TAIL =
  /[\s,]+(?:please|pls|thanks|thank you|for (?:me|us)|if you can|when you can|when you get a chance|right now|real quick|babe|serendipity|sabrina|will (?:you|u)|would (?:you|u))[\s.!?]*$/i

const straight = (text: string) =>
  text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

function trimmed(subject: string): string {
  let text = subject.trim()
  for (let before = ''; before !== text;) {
    before = text
    text = text.replace(TAIL, '').replace(/[\s,.!?;:]+$/, '')
  }
  return text.slice(0, SUBJECT_CHARS).trim()
}

function changeIn(rest: string): string {
  return trimmed(rest)
    .replace(/^[\s,.!-]*(?:again|once more|one more time)\b/i, '')
    .replace(/^[\s,.!-]*(?:but|and|only|just|this time)\b/i, '')
    .replace(/^[\s,.!-]*(?:this time|make (?:it|him|her|them))\b/i, '')
    .replace(/^[\s,.!-]+/, '')
}

function readSubject(raw: string): DrawingAsk | null {
  const subject = trimmed(raw)
  if (!subject) return { kind: 'what' }
  const pick = PICK.exec(subject)
  if (pick)
    return { kind: 'surprise', extra: changeIn(subject.slice(pick[0].length)) }
  if (/^(?:me|myself|us|as|like)\b/i.test(subject)) return { kind: 'viewer' }
  const pronoun = PRONOUN.exec(subject)
  if (pronoun) {
    const change = changeIn(subject.slice(pronoun[0].length))
    return { kind: 'again', change }
  }
  if (
    /\b(?:me|myself)\b(?! (?:want|think|feel|happy|smile|laugh))/i.test(subject)
  )
    return { kind: 'viewer' }
  return { kind: 'draw', subject }
}

function readClause(clause: string, remark: boolean): DrawingAsk | null {
  const said = clause.replace(LEAD, '')
  if (!remark && ABLE.test(clause)) return { kind: 'what' }
  if (SURPRISE.test(said)) return { kind: 'surprise', extra: '' }
  const again = AGAIN.exec(said)
  if (again && !remark) {
    const drawn = /draw|paint|sketch/i.test(again[0])
    const change = changeIn(said.slice(again[0].length))
    return { kind: 'again', change, ...(drawn ? {} : { loose: true }) }
  }
  const tweak = remark ? null : TWEAK.exec(said)
  if (tweak && !new RegExp(NOUN, 'i').test(said))
    return { kind: 'again', change: trimmed(tweak[1]!), loose: true }
  const draw = DRAW.exec(said)
  if (draw) {
    const forMe = /\b(?:me|us)\s*$/i.test(draw[0])
    if (remark && !forMe) return null
    let rest = said.slice(draw[0].length)
    if (NOT_A_PICTURE.test(rest)) return null
    // "draw a picture of a fox" is about the fox.
    rest = rest.replace(
      /^(?:an?|another|some)\s+(?:picture|pic|image|drawing)\s+(?:of|with|showing)\s+/i,
      '',
    )
    if (forMe && /^(?:as|riding|in|with|on|like)\b/i.test(rest))
      return { kind: 'viewer' }
    return readSubject(rest)
  }
  const made = MAKE.exec(said)
  const wanted = made ? null : WANT.exec(said)
  if (!made && !wanted) return null
  const verb = made?.[1]?.toLowerCase() ?? 'want'
  const what = (made ? made[2] : wanted![1])!
  const of = trimmed((made ? made[3] : wanted![2]) ?? '')
  const looksUp = ['send', 'text', 'show', 'give', 'get', 'want'].includes(verb)
  const herself =
    /^(?:you|u|yourself|yours)\b/i.test(of) || /\bselfies?\b/i.test(what)
  if (looksUp && !herself) {
    if (!of || THEIRS.test(of) || /\bphotos?\b|\bphotographs?\b/i.test(what))
      return null
  }
  if (remark && !/\b(?:me|us)\b/i.test(said.slice(0, 14))) return null
  if (/\bselfies?\b/i.test(what))
    return readSubject(`a selfie of yourself${of && !herself ? `, ${of}` : ''}`)
  if (!of) return /\bart\b|^\W*$/i.test(what) || made ? { kind: 'what' } : null
  const read = readSubject(of)
  // "a watercolor painting of a fox" keeps the watercolor.
  const plain = /^(?:pictures?|pics?|images?|drawings?|art)$/i.test(what)
  return read?.kind === 'draw' && !plain
    ? { kind: 'draw', subject: `${what} of ${read.subject}` }
    : read
}

/** What a text asks her to draw, or null when it asks for no picture. */
export function drawingAsk(input: string): DrawingAsk | null {
  if (input.length > MAX_CHARS) return null
  const sentences = straight(input).match(
    /[^.!?;]+(?:[.!?;]+(?=\s|$)|[.!?;]+|$)/g,
  )
  if (!sentences) return null
  for (const [index, sentence] of sentences.entries()) {
    const clause = sentence.trim()
    let ask = readClause(clause, false)
    if (!ask) {
      // "I'm bored, draw me a fox": only when it says it is for them.
      const pieces = clause.split(/,\s*|\s+(?:so|and|then|but)\s+/)
      for (let at = 1; at < pieces.length && !ask; at += 1) {
        ask = readClause(
          clause.slice(clause.indexOf(pieces[at]!, pieces[0]!.length)),
          true,
        )
      }
    }
    if (!ask) continue
    // Sentences after it describe it further, unless they ask something else.
    const more = sentences
      .slice(index + 1)
      .map((text) => text.trim())
      .filter((text) => text && !text.endsWith('?') && !FILLER.test(text))
      .map(trimmed)
      .filter(Boolean)
    if (ask.kind === 'draw' && more.length)
      return {
        kind: 'draw',
        subject: [ask.subject, ...more].join('. ').slice(0, SUBJECT_CHARS),
      }
    return ask
  }
  return null
}

const SURPRISES = [
  'a lighthouse keeper octopus polishing eight brass lanterns at dusk',
  'a tiny dragon asleep in a teacup on a rainy windowsill',
  'a night train crossing a sea of clouds, warm light in every window',
  'a robot gardener watering glowing mushrooms in a mossy greenhouse',
  'an old theatre where the audience is all owls in velvet seats',
  'a fox in a yellow raincoat rowing a paper boat down a flooded street',
  'a whale drifting between skyscrapers at sunrise',
  'a library built inside a hollow redwood, lit by fireflies',
  'a street juggler tossing small planets on a cobbled square at night',
  'a carousel of mechanical sea creatures on an empty beach',
  'a butterfly made of stained glass landing on a rusty robot hand',
  'a midnight diner on the moon with one very happy cat at the counter',
] as const

export function surpriseSubject(pick: number, extra: string): string {
  const scene =
    SURPRISES[Math.abs(Math.trunc(pick)) % SURPRISES.length] ?? SURPRISES[0]
  return extra ? `${scene}, ${extra}` : scene
}

/** How each sister looks, from the prompts of her own portraits. */
const LOOKS: Record<Companion, { name: string; look: string }> = {
  serendipity: {
    name: 'Serendipity',
    look: 'Serendipity is an adult woman with warm olive skin, violet almond-shaped eyes, arched dark eyebrows, high cheekbones and freckles across her nose, glossy raven-black shoulder-length waves with a broad platinum-white forelock, a violet and teal tailored jacket with an ivory high collar and gold fastenings, and prismatic earrings',
  },
  sabrina: {
    name: 'Sabrina Casanova',
    look: 'Sabrina Casanova is a mature adult woman with warm olive skin, violet almond-shaped eyes, arched dark eyebrows, high cheekbones, freckles and elegant smile lines, platinum-white shoulder-length waves with a broad raven-black forelock, a burgundy velvet tailored jacket with black satin lapels and gold fastenings, and ruby-toned earrings',
  },
}
const SISTER_STYLE =
  'hand-painted animated adventure character design with refined linework and painterly shading'

/** Puts her name where the person said "you". */
export function namedSubject(subject: string, companion: Companion): string {
  const { name } = LOOKS[companion]
  return subject
    .replace(/\byour(?:self| self)\b/gi, name)
    .replace(/\byour\b/gi, `${name}'s`)
    .replace(/\b(?:you|u)(?: are|'re)\b/gi, `${name} is`)
    .replace(/\b(?:you|u)\b/gi, name)
}

/** The words the picture is drawn from. */
export function drawingPrompt(subject: string): string {
  const shown = (Object.keys(LOOKS) as Companion[]).filter((companion) =>
    new RegExp(`\\b${companion}\\b`, 'i').test(subject),
  )
  return [
    subject,
    ...shown.map((companion) => LOOKS[companion].look),
    shown.length ? SISTER_STYLE : '',
  ]
    .filter(Boolean)
    .join('. ')
}

export function drawingSize(subject: string): {
  width: number
  height: number
} {
  if (/\b(?:wallpaper|landscape|panorama|wide|banner|skyline)\b/i.test(subject))
    return { width: 1280, height: 832 }
  if (
    /\b(?:portrait|full[- ]body|selfie|poster|serendipity|sabrina)\b/i.test(
      subject,
    )
  )
    return { width: 832, height: 1248 }
  return { width: 1024, height: 1024 }
}

const EXPLICIT =
  /\b(?:nud(?:e|es|ity|ist)|naked|topless|bottomless|unclothed|undress\w*|nsfw|porn\w*|hentai|erotic\w*|sex\w*|fetish\w*|bondage|bdsm|lingerie|orgasm\w*|genital\w*|penis\w*|vagina\w*|puss(?:y|ies)|cocks?|dicks?|boob\w*|tits?|titt(?:y|ies)|nipples?|breasts?|cum(?:ming|shot)?|blow ?jobs?|horny|slut\w*|whores?|seductive\w*|provocative\w*|stripp(?:er|ers|ing)|striptease|explicit|x-?rated|aroused|arousing|masturbat\w*|fuck\w*|thongs?|without (?:any )?(?:clothes|clothing)|(?:no|wearing nothing|nothing on)(?: clothes| but)?(?= on\b|$))\b/i
const SELF_HARM =
  /\b(?:suicid\w*|self[- ]?harm\w*|kill(?:s|ing)? (?:my|him|her|them)sel\w+|hang(?:s|ing)? (?:my|him|her|them)sel\w+|cut(?:s|ting)? (?:my|him|her|them)sel\w+|slit(?:ting)? \w+ wrists?|noose)\b/i
const DEGRADING =
  /\b(?:humiliat\w*|degrad\w*|pathetic|ugly|disgusting|beaten up|being beaten|crying like|covered in (?:shit|poop|crap|garbage)|on (?:his|her|their) knees|as (?:a |an )?(?:pig|rat|clown|slave|cockroach|toilet)|dead|murdered|in a coffin)\b/i
const SOMEONE_REAL =
  /\bmy (?:wife|husband|partner|girlfriend|boyfriend|ex(?:[- ]\w+)?|neighbou?rs?|co-?workers?|boss|friends?|sister|brother|mom|mother|dad|father|teacher|landlord|son|daughter|kids?)\b|\b(?:real (?:person|people|woman|man)|celebrit(?:y|ies)|politicians?|president|look-?alikes?|deepfakes?)\b/i
const FULL_NAME = /\b\p{Lu}\p{Ll}+ \p{Lu}\p{Ll}+\b/u

/** What she says instead of drawing it, or null when it can be drawn. */
export function drawingRefusal(subject: string): string | null {
  const clean = subject
    .normalize('NFKD')
    .replace(/\p{M}|\p{Cf}/gu, '')
    .replace(/[-_*.]+/g, (run) => (run === '-' ? '-' : ' '))
  if (SELF_HARM.test(clean))
    return 'I won’t draw that one. If any of it is about you, please talk to someone now. In the US you can call or text 988 at any hour. I’m here to talk, too.'
  if (EXPLICIT.test(clean))
    return 'I don’t draw explicit pictures in our chat, so I haven’t started one. Tell me something else you’d like to see.'
  if (
    DEGRADING.test(clean) &&
    (SOMEONE_REAL.test(clean) ||
      FULL_NAME.test(clean.replace(/Sabrina Casanova/g, '')))
  )
    return 'I won’t draw a real person that way, so I haven’t started one. Tell me something else you’d like to see.'
  return null
}

const short = (text: string, length = 140) => {
  if (text.length <= length) return text
  const cut = text.lastIndexOf(' ', length)
  return text.slice(0, cut > 60 ? cut : length).replace(/[\s,.;:]+$/, '') + '…'
}

/** What a picture is of, the way it is said back. */
export const drawingLabel = (subject: string) =>
  short(subject.replace(/\s+/g, ' ').trim())

export const drawingStartedText = (subject: string) =>
  `On it. I’m drawing this for you, and it will show up right here: ${drawingLabel(subject)}`
export const drawingLandedText = (subject: string) =>
  `Here’s your picture: ${drawingLabel(subject)}`

export const DRAWING_WHAT =
  'Yes, I can draw. Say “draw me” and what you want to see, and I’ll start it on your home computer. The picture shows up here when it’s done.'
export const DRAWING_VIEWER =
  'I don’t know what you look like, so I haven’t started one. Describe yourself, like “draw a tall woman with green hair as a wizard”, and I will.'
export const DRAWING_NOTHING_BEFORE =
  'I’m not sure which picture you mean, so I haven’t started one. Say “draw me” and what you want to see.'
export const DRAWING_FULL =
  'You already have five pictures waiting, so I haven’t started this one. Ask me again when one of them is done.'
export const DRAWING_FAILED =
  'I couldn’t start that picture, so nothing is being drawn. Ask me again in a minute.'
export const DRAWING_ON_A_CALL =
  'I can’t start a picture from a call. Text me what you want to see, and I’ll draw it.'

/** How many asked-for pictures one person may have waiting. */
export const CHAT_DRAWING_LIMIT = 5

export type ChatDrawingWait =
  'paused' | 'held' | 'call' | 'away' | 'others' | 'soon'
export type ChatDrawingState = 'waiting' | 'drawing' | 'done' | 'failed'
export type ChatDrawing = { state: ChatDrawingState; line: string }

const WAITS: Record<ChatDrawingWait, string> = {
  paused:
    'Waiting: the art queue is paused, so nothing is drawn until it is resumed.',
  held: 'Waiting: art is paused for chat. Press Resume art on the Serendipity page to let it draw.',
  call: 'Waiting: art is paused until the call ends.',
  away: 'Waiting: the home computer isn’t checking in. It draws this once it is back.',
  others: 'Waiting: this is drawn after the picture that is on now.',
  soon: 'Waiting for the home computer to start it.',
}

/** What the conversation shows about a picture, read from its art job. */
export function chatDrawing(
  job: { status: string } | null | undefined,
  landed: boolean,
  wait: ChatDrawingWait,
): ChatDrawing {
  if (landed || job?.status === 'DONE') return { state: 'done', line: '' }
  if (job?.status === 'PENDING') return { state: 'waiting', line: WAITS[wait] }
  if (job?.status === 'RUNNING')
    return {
      state: 'drawing',
      line: 'Drawing it now. New texts are answered once it is done.',
    }
  return {
    state: 'failed',
    line:
      job?.status === 'CANCELLED'
        ? 'This picture was cancelled in the art queue, so it isn’t coming.'
        : 'This picture failed, so it isn’t coming. Ask again to have another go.',
  }
}

const PICTURE =
  '(?:pictures?|pics?|images?|drawings?|paintings?|portraits?|sketch(?:es)?|illustrations?|artworks?|photos?|selfies?|masterpiece)'
const CLAIMS = [
  new RegExp(
    `\\b(?:i(?:'?m| am)|i(?:'?ll| will)|let me|i(?:'?ve| have)|allow me to|just)\\b.{0,40}\\b(?:draw|drawing|drawn|paint|painting|painted|sketch(?:ing|ed)?|creat(?:e|ed|ing)|generat(?:e|ed|ing)|render(?:ed|ing)?|send(?:ing)?|sent|mak(?:e|ing)|made|start(?:ed|ing)?|working on|work on|whip(?:ping|ped)? up|attach(?:ed|ing)?|queued?)\\b.{0,50}\\b${PICTURE}\\b`,
  ),
  new RegExp(`\\bhere(?:'?s| is| are| you go)\\b.{0,40}\\b${PICTURE}\\b`),
  new RegExp(
    `[*([](?:\\w+ ){0,3}(?:sends?|attach\\w*|shows?|draws?|paints?|hands?)\\b[^*)\\]]{0,40}\\b${PICTURE}\\b`,
  ),
  new RegExp(
    `\\[(?:insert |attached )?${PICTURE}\\b[^\\]]*\\]|!\\[[^\\]]*\\]\\(`,
  ),
]

/** Whether a partner's words say that a picture is here or on its way. */
export function claimsPicture(text: string): boolean {
  return (
    straight(text)
      .toLowerCase()
      .match(/[^.!?\n]+[.!?]*/g) ?? []
  ).some(
    (sentence) =>
      !sentence.includes('?') &&
      !/\b(?:if you|would you|want me to|you want|i can(?:'t|not)?|i could|with words|in your mind)\b/.test(
        sentence,
      ) &&
      CLAIMS.some((claim) => claim.test(sentence)),
  )
}

export const NO_PICTURE_STARTED =
  'I haven’t started a picture, though. Text me “draw me” and what you want to see, and I will.'
