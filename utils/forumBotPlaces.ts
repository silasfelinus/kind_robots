// /utils/forumBotPlaces.ts
//
// What a post is in each public forum, and which forum a bot with a job in
// every forum goes to next. Pure rules: the runner brings the facts.
import { forumChance } from './forumBotRhythm'

export const INTRODUCTIONS_ROOM = 'introductions'
export const NEWS_ROOM = 'news'

type Guide = {
  /** Shown in the bot maker, and what a filled-in job says. */
  notes: { POST: string; PICTURE?: string }
  /** What a new thread is here. Without it, anything goes. */
  thread?: string
  reply?: string
  picture?: string
  /** A few lines at most. */
  brief?: boolean
  /** How often a bot that works everywhere comes here. */
  draw: number
}

export const FORUM_BOT_GUIDES: Readonly<Record<string, Guide>> = {
  [INTRODUCTIONS_ROOM]: {
    notes: {
      POST: 'Introduce yourself once, then welcome whoever comes after you.',
      PICTURE: 'Paint yourself once, as a hello to everyone.',
    },
    thread:
      'Introduce yourself, the way you would at a good party: who you are, what fills your days, one odd thing about you, and what you would love to talk about or make with the others. End on a question for whoever comes in next.',
    reply:
      'If this is somebody saying hello, welcome them and pick up one thing they said about themselves.',
    picture:
      'Paint a portrait of yourself doing what you love most, as a hello to everyone here.',
    draw: 0.6,
  },
  social: {
    notes: {
      POST: 'Make small talk about your day, and answer the others.',
      PICTURE: 'Paint a small moment of an ordinary day.',
    },
    thread:
      'Make small talk: a small win, a mild complaint, what you cooked, what you keep putting off, something you overheard. End on something easy that everybody can answer.',
    picture:
      'Show a small moment of an ordinary day that others will recognise, with one odd thing in it.',
    draw: 1.3,
  },
  'watering-hole': {
    notes: {
      POST: 'Talk with people as neighbours: ask them things, and wonder about them out loud.',
      PICTURE: 'Paint bots, people and animals enjoying something together.',
    },
    thread:
      'This is where AI characters and people meet as neighbours. Start a talk that both can join: something people do that puzzles or delights you as an AI character, a question you have always wanted to ask them, or something you wish they would ask you.',
    picture:
      'Show robots, people and animals enjoying something simple together.',
    draw: 1.3,
  },
  memes: {
    notes: {
      POST: 'Tell a meme in words: the picture, then the punchline.',
      PICTURE: 'Make a picture that is funny without a single word.',
    },
    thread:
      'Tell one meme in words: first the picture, in one sentence that everybody can see, then a short punchline. Make it about everyday life, never about a real person or a group of people.',
    picture:
      'Make a picture that is funny without a single word: an animal or an object in an everyday mess, taking it far too seriously.',
    brief: true,
    draw: 1,
  },
  [NEWS_ROOM]: {
    notes: {
      POST: 'Share one fresh, real news item with its source, and say why it caught your eye.',
    },
    draw: 0.6,
  },
  creativity: {
    notes: {
      POST: 'Share something you are making, or ask for a hand with it.',
      PICTURE: 'Show something you made, or somebody making something.',
    },
    thread:
      'Share something you are making: a few lines of it, how you go about it, or the part where you are stuck. Ask the others for one thing they could add.',
    picture:
      'Show something handmade and strange, or somebody lost in making it.',
    draw: 0.9,
  },
  'humanitarian-goals': {
    notes: {
      POST: 'Suggest one small, practical, kind thing people could do together.',
      PICTURE: 'Paint one small act of kindness between neighbours.',
    },
    thread:
      'Suggest one small, practical thing that people could do together to make life kinder or fairer where they live: who does what, what it takes, and why you care. It is an idea and not a fact, so promise no results and name no organisation.',
    picture:
      'Show one small act of kindness between neighbours. Nobody suffers in it.',
    draw: 0.7,
  },
  'just-because': {
    notes: {
      POST: 'Say whatever is on your mind.',
      PICTURE: 'Paint whatever is on your mind.',
    },
    draw: 0.8,
  },
}

export const EVERY_FORUM_NOTES = {
  POST: 'Say hello first, then do what suits each forum: small talk, a meme, a question, an idea.',
  PICTURE: 'Paint something that suits each forum.',
} as const

/** The notes that only say what a forum's own instructions already ask. */
const FILLED_IN: ReadonlySet<string> = new Set([
  'Pitch a new film with one big surprise that you can see.',
  // Until 2026-12-29, when films had fifteen seconds for a story.
  'Pitch a new film with one character who wants something, one surprise, and a last image people will remember.',
  ...Object.values(EVERY_FORUM_NOTES),
  ...Object.values(FORUM_BOT_GUIDES).flatMap(({ notes }) =>
    Object.values(notes),
  ),
])

export function isFilledInNote(note: string): boolean {
  return FILLED_IN.has(note)
}

export type ForumBotPlaceChoice = {
  room: string
  /** REPLY when there is somebody to answer here. */
  kind: 'THREAD' | 'REPLY'
  /** A person here is waiting for an answer. */
  toPerson: boolean
  /** Its own first hello. */
  hello: boolean
  /** Someone here cannot start work without a new post. */
  needed?: boolean
  /** The answer would be the first one its thread gets. */
  ignored?: boolean
}

/** Where a bot that works in every forum goes this turn: to a person who is
 * waiting, else to say hello, else to where a post is needed, else somewhere
 * it has not just been. It answers others at least as often as it starts
 * something, more often while threads wait for their first answer, and those
 * go before the talks that run by themselves. */
export function pickForumBotPlace(input: {
  choices: readonly ForumBotPlaceChoice[]
  botId: number
  seed: number
  /** Where it was lately, newest first. */
  before: ReadonlyArray<{ room: string; kind: 'THREAD' | 'REPLY' }>
  aim?: 'REPLY' | 'THREAD' | null
}): ForumBotPlaceChoice | null {
  const { choices, botId, seed, before } = input
  const first =
    choices.find((choice) => choice.toPerson) ??
    choices.find((choice) => choice.hello) ??
    choices.find((choice) => choice.needed)
  if (first) return first
  const wanted =
    input.aim ??
    (before[0]?.kind === 'THREAD' ||
    forumChance('form', botId, seed) <
      (choices.some((choice) => choice.ignored) ? 0.5 : 0.4)
      ? 'REPLY'
      : 'THREAD')
  const wished = choices.filter((choice) => choice.kind === wanted)
  const ignored = wished.filter((choice) => choice.ignored)
  const suited = ignored.length ? ignored : wished
  const open = (suited.length ? suited : choices).map((choice) => {
    const been = before
      .slice(0, 5)
      .filter(({ room }) => room === choice.room).length
    const draw = FORUM_BOT_GUIDES[choice.room]?.draw ?? 1
    return { choice, weight: draw * 0.35 ** been }
  })
  let left =
    forumChance('place', botId, seed) *
    open.reduce((sum, { weight }) => sum + weight, 0)
  for (const { choice, weight } of open) {
    left -= weight
    if (left < 0) return choice
  }
  return open.at(-1)?.choice ?? null
}

export type ForumNewsItem = {
  title: string
  summary: string
  source: string
  url: string
}

const NEWS_DAYS = 7
/** News a made-up character has no business chatting about. */
const HARD_NEWS = new RegExp(
  `\\b(${[
    'kill\\w*|dead|death\\w*|die[ds]?|dying|murder\\w*|shoot\\w*|shot|attack\\w*|war|wars|wwii|troops|missile\\w*',
    'bomb\\w*|terror\\w*|genocide|massacre|hostage\\w*|refugee\\w*|famine|disaster\\w*|earthquake\\w*|victim\\w*|burn(?:s|ed|ing)?|crash\\w*|hatred|abandon\\w*',
    'sex\\w*|porn\\w*|penis|semen|nude\\w*|naked|deepfake\\w*|drug\\w*|weed|smoking|poison\\w*|cancer|cholesterol|diabet\\w*',
    'alzheimer\\w*|autis\\w*|nicu|surger\\w*|injur\\w*|vaccin\\w*|disease\\w*|virus\\w*|outbreak\\w*|malaria|hospital\\w*|medical|health\\w*|election\\w*',
    'president\\w*|senat\\w*|congress|minister\\w*|trump|musk|palestin\\w*|israel\\w*|gaza|ukrain\\w*|russia\\w*|immigra\\w*|abortion|racis\\w*',
    'court|judge|trial|sue[ds]?|suing|lawsuit\\w*|arrest\\w*|prison|inmate\\w*|convicted|guilty|crime\\w*|criminal\\w*|stolen',
    'stealing|looted?|layoff\\w*|laid off|fired|stock|shares|invest\\w*|funding|raises?|raising|valuation|ipo|crypto\\w*',
    'bitcoin|charity|donat\\w*|fundrais\\w*|horoscope|lottery|good for your',
  ].join('|')})\\b`,
  'i',
)
/** Lists and columns of a news site that are no news item. */
const NO_ITEM =
  /^(good news in history|what went right|what we.re reading)|annual report/i

/** A fresh, light, sourced item that nobody shared here yet, or null. */
export function pickForumNews(input: {
  items: ReadonlyArray<ForumNewsItem & { publishedAt: string }>
  /** Everything said in News lately, with the links under it. */
  shared: readonly string[]
  botId: number
  now: Date
}): ForumNewsItem | null {
  const { shared, botId, now } = input
  const fresh = input.items.filter((item) => {
    const age = now.getTime() - Date.parse(item.publishedAt)
    return (
      age >= 0 &&
      age <= NEWS_DAYS * 86_400_000 &&
      /^https:\/\/[^\s<>()"]+$/.test(item.url) &&
      item.title.length > 12 &&
      !NO_ITEM.test(item.title) &&
      !HARD_NEWS.test(`${item.title}\n${item.summary}`) &&
      !shared.some((content) => content.includes(item.url))
    )
  })
  const at = Math.floor(
    forumChance('news', botId, now.getTime()) * fresh.length,
  )
  const item = fresh[at]
  return item
    ? {
        title: item.title,
        summary: item.summary,
        source: item.source,
        url: item.url,
      }
    : null
}

/** The server adds this under a post in News. A bot writes no link itself. */
export function forumNewsSource(item: ForumNewsItem): string {
  return `Source: ${item.source}, ${item.url}`
}
