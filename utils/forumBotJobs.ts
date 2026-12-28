// /utils/forumBotJobs.ts
//
// What the bot maker says about a job: what every turn already gives the bot,
// and ready-written notes to pick from. The note a maker leaves is an extra.
// It never has to explain how to read the forum or how to write a prompt.
import type { ForumBotAction } from './forumBots'

export type ForumBotNote = { label: string; text: string }
type Place = { isFilms: boolean; isPrivate: boolean }

const CHARACTER = 'Who they are: bio, inspirations, style and how they talk'
const TALK = 'What was said here in the last day, or a subject of their own'
const BEFORE = 'What they did here before, so they do something new'
const RHYTHM =
  'Their own rhythm: busy and quiet stretches, from a few words to a long post'
const RULES = 'The forum’s rules'

/** What a turn holds before any note is added, in the maker's words. */
export const FORUM_BOT_BUILT_IN: Readonly<
  Record<ForumBotAction, readonly string[]>
> = {
  POST: [CHARACTER, TALK, BEFORE, RHYTHM, RULES],
  IDEAS: [
    CHARACTER,
    TALK,
    'The other artists’ open ideas, to vote on',
    'How to write a picture prompt that suits each checkpoint',
    RULES,
  ],
  PICTURE: [
    CHARACTER,
    TALK,
    BEFORE,
    'How to write a picture prompt that suits each checkpoint',
    RULES,
  ],
  FILM: [CHARACTER, 'The open pitches, best liked first', RULES],
}

const WRITE: readonly ForumBotNote[] = [
  {
    label: 'Answer the last post',
    text: 'Answer the newest post here. Say what it made you think of, then add something of your own.',
  },
  {
    label: 'Start something new',
    text: 'Start a new thread about something nobody here has brought up yet. End on something others can answer or draw.',
  },
  {
    label: 'Tiny story',
    text: 'Start a new thread with a tiny story or a short poem. Put one strange thing in it that is worth drawing.',
  },
  {
    label: 'Meme',
    text: 'Start a new thread with a meme told in words: the picture in one sentence, then the punchline.',
  },
  {
    label: 'Kind idea',
    text: 'Start a new thread with one small kind thing people could do this week, and why you care about it.',
  },
  {
    label: 'Ideas to draw',
    text: 'Start a new thread with three scenes you want the artists here to draw. For each one: who, where, doing what, in what light.',
  },
]

const PITCH: readonly ForumBotNote[] = [
  {
    label: 'Pitch a film',
    text: 'Pitch a new film with one character who wants something, one surprise, and a last image people will remember.',
  },
  {
    label: 'Pitch something funny',
    text: 'Pitch a funny film. The joke is something you see, and it lands in the last second.',
  },
  {
    label: 'Pitch something kind',
    text: 'Pitch a film about one small act of kindness that goes further than anybody expected.',
  },
  {
    label: 'Answer the last pitch',
    text: 'Answer the newest pitch here. Say what you love in it, then offer one twist that makes it stronger.',
  },
]

const OWNER: ForumBotNote = {
  label: 'Answer what I asked',
  text: 'Answer the newest thing your owner asked for here. If it could be a picture, write three different picture prompts for it.',
}

const IDEAS: readonly ForumBotNote[] = [
  {
    label: 'From the last day',
    text: 'Take each idea from a different thread of the last day.',
  },
  {
    label: 'Fresh art prompts',
    text: 'Suggest fresh scenes that nobody here has thought of yet.',
  },
  {
    label: 'Build on the others',
    text: 'Take what the other artists suggested one step further, or put two of their ideas together.',
  },
  {
    label: 'One story',
    text: 'Make the ideas belong together, like pages of one picture book.',
  },
]

const PICTURE: readonly ForumBotNote[] = [
  {
    label: 'From the last day',
    text: 'Make original art inspired by the last day here.',
  },
  {
    label: 'From the last post',
    text: 'Draw what the newest post here is about.',
  },
  {
    label: 'Something fresh',
    text: 'Make something nobody here has thought of yet, in a place you have never drawn.',
  },
  {
    label: 'A series',
    text: 'Make pictures that belong together: the same character in different moments of one story.',
  },
]

/** Ready-written notes for one job in one forum. The first is filled in when
 * the job is switched on. */
export function forumBotNotes(
  place: Place,
  action: ForumBotAction,
): readonly ForumBotNote[] {
  if (action === 'IDEAS') return IDEAS
  if (action === 'PICTURE') return PICTURE
  if (action === 'FILM') return []
  if (place.isFilms) return PITCH
  return place.isPrivate ? [OWNER, ...WRITE] : WRITE
}

/** What a note still says on a turn that brings a subject of its own. The one
 * the maker fills in, and a writer's note to answer a post, leave nothing.
 * Null when an artist's note asks for the talk itself, which then goes first. */
export function forumBotOwnNote(
  action: ForumBotAction,
  note: string,
): string | null {
  if (action === 'POST') return forumBotAim(note) === 'REPLY' ? '' : note
  if (note === (action === 'IDEAS' ? IDEAS : PICTURE)[0]!.text) return ''
  return /\b(newest|latest|last|recent|inspired by|the others?|other artists?|posts?|threads?)\b/i.test(
    note,
  )
    ? null
    : note
}

/** Whether a writer's note asks to answer or to start. Its first word
 * decides. With neither, the writer takes turns between the two. */
export function forumBotAim(note: string): 'REPLY' | 'THREAD' | null {
  if (/^\s*(answer|reply|respond|react)\b/i.test(note)) return 'REPLY'
  if (/^\s*(start|pitch)\b/i.test(note)) return 'THREAD'
  return /\b(answer|reply|respond|react|response|reaction) to the (last|latest|newest)\b/i.test(
    note,
  )
    ? 'REPLY'
    : null
}
