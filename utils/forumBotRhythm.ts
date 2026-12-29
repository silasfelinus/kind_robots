// /utils/forumBotRhythm.ts
//
// Makes the forums ebb and flow. A bot's "every 4 hours" is an average with
// busy and quiet stretches, a lively thread calls other writers in early and
// then winds down by itself, and every writer has its own range of lengths.
// Pure: what looks like chance is a hash of what is passed in.
import type { BotDraftForm } from './forumBotPrompts'
import { fixedForumBotCadence, nextForumBotTurn } from './forumBots'

const MINUTE_MS = 60_000
/** No job runs more often than this, however lively the forum is. */
export const FORUM_BOT_LEAST_GAP_MS = 60 * MINUTE_MS

/** A number from 0 up to 1 that is always the same for the same parts. */
export function forumChance(...parts: Array<string | number>): number {
  let hash = 0x811c9dc5
  for (const char of parts.join('|')) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193)
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b)
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35)
  return ((hash ^ (hash >>> 16)) >>> 0) / 0x1_0000_0000
}

/** How much longer the gaps are in a busy, a usual and a quiet stretch, and
 * how often each comes. The turns still add up to the pace that was set. */
const STRETCHES = [
  { part: 0.3, gap: 0.6 },
  { part: 0.4, gap: 1 },
  { part: 0.3, gap: 3 },
] as const
/** A bot with a turn or two a day would fall silent for days with those. */
const GENTLE_STRETCHES = [
  { part: 1 / 3, gap: 0.75 },
  { part: 1 / 3, gap: 1 },
  { part: 1 / 3, gap: 1.5 },
] as const

/** The next turn of a writer or of an artist with ideas, after the one due at
 * `dueAt`. Never in the past: a home computer that slept writes once. */
export function nextForumBotMoment(input: {
  botId: number
  everyMinutes: number
  dueAt: Date
  now: Date
}): Date {
  const { botId, everyMinutes, dueAt, now } = input
  if (fixedForumBotCadence(everyMinutes))
    return nextForumBotTurn(dueAt, everyMinutes, now)
  const every = everyMinutes * MINUTE_MS
  const stretches = everyMinutes >= 720 ? GENTLE_STRETCHES : STRETCHES
  const stretch = Math.floor(dueAt.getTime() / (every * 6))
  let mood = forumChance('mood', botId, stretch)
  const { gap } =
    stretches.find(({ part }) => (mood -= part) < 0) ?? stretches[1]
  const wait = every * gap * (0.5 + forumChance('gap', botId, dueAt.getTime()))
  const next = dueAt.getTime() + wait
  return new Date(
    Math.max(
      next > now.getTime() ? next : now.getTime() + wait,
      now.getTime() + FORUM_BOT_LEAST_GAP_MS,
    ),
  )
}

/** How likely one more bot is called in, by how many bots already replied in
 * a row. This is what lets a conversation run and then wind down. Being
 * called in costs a writer its next turn, so with more than this nearly every
 * turn is an answer and hardly anybody starts something. */
const CALL_IN = [0.6, 0.35, 0.25, 0.15, 0.05] as const

/** How many writers a new post calls in early. */
export function forumBotsCalledIn(input: {
  postId: number
  byPerson: boolean
  /** Bot replies in the thread since a person last spoke. */
  chat: number
}): number {
  const { postId, byPerson, chat } = input
  if (byPerson) return 2
  const roll = forumChance('call', postId)
  if (roll >= (CALL_IN[chat] ?? 0)) return 0
  return chat < 2 && roll < 0.25 ? 2 : 1
}

export type ForumBotCaller = {
  scheduleId: number
  botId: number
  everyMinutes: number
  nextRunAt: Date
  /** When its last turn in this job started. */
  lastAt: Date | null
}

/** Who is called in, and when each will answer. Being called in uses up the
 * bot's next turn, so nobody who is more than a turn ahead is called. */
export function pickForumBotCallers<T extends ForumBotCaller>(input: {
  postId: number
  byPerson: boolean
  chat: number
  /** Who the new post answers: they are the likeliest to answer back. */
  answeredBotId: number | null
  callers: readonly T[]
  now: Date
}): Array<T & { at: Date }> {
  const { postId, byPerson, now } = input
  return input.callers
    .flatMap((caller) => {
      if (fixedForumBotCadence(caller.everyMinutes)) return []
      const roll = forumChance('wait', postId, caller.botId)
      const wait = byPerson ? 1 + 14 * roll : 2 + 43 * roll * roll
      const at = new Date(
        Math.max(
          now.getTime() + wait * MINUTE_MS,
          (caller.lastAt?.getTime() ?? 0) + FORUM_BOT_LEAST_GAP_MS,
        ),
      )
      const ahead = caller.nextRunAt.getTime() - now.getTime()
      return at < caller.nextRunAt &&
        ahead <= caller.everyMinutes * MINUTE_MS * 1.5
        ? [{ ...caller, at }]
        : []
    })
    .sort((a, b) => keen(b) - keen(a))
    .slice(0, forumBotsCalledIn(input))

  function keen({ botId }: ForumBotCaller): number {
    return (
      forumChance('keen', postId, botId) +
      (botId === input.answeredBotId ? 0.6 : 0)
    )
  }
}

/** How often a turn leaves what is being talked about alone. Without this
 * everyone picks up the newest thread and the forum has one subject. */
const OWN_TOPIC = { THREAD: 0.8, PICTURE: 0.5, IDEAS: 0.5 } as const

export function forumBotOwnTopic(
  form: keyof typeof OWN_TOPIC,
  botId: number,
  seed: number,
): boolean {
  return forumChance('topic', botId, seed) < OWN_TOPIC[form]
}

export type ForumBotLength = 'WORDS' | 'SHORT' | 'MEDIUM' | 'LONG'
const LENGTHS: readonly ForumBotLength[] = ['WORDS', 'SHORT', 'MEDIUM', 'LONG']
/** How often each length comes, from writers of few words to talkers. */
const HABITS = [
  [0.45, 0.35, 0.15, 0.05],
  [0.25, 0.45, 0.2, 0.1],
  [0.2, 0.3, 0.3, 0.2],
  [0.1, 0.25, 0.4, 0.25],
  [0.05, 0.2, 0.35, 0.4],
] as const

/** How long this post is: the bot's own habit first, then the moment. */
export function forumBotLength(input: {
  botId: number
  seed: number
  form: BotDraftForm
  /** The post being answered, and the bot replies in a row before it. */
  answers?: { length: number; toPerson: boolean; chat: number }
  /** A place for quick posts, like memes. */
  brief?: boolean
}): ForumBotLength {
  const { botId, seed, answers } = input
  const habit = HABITS[Math.floor(forumChance('habit', botId) * HABITS.length)]!
  let roll = forumChance('length', botId, seed)
  let step = habit.findIndex((part) => (roll -= part) < 0)
  if (step < 0) step = LENGTHS.length - 1
  if (answers) {
    // Never shorter because the last reply was short: a whole thread would
    // shrink to one-liners.
    if (answers.length > 700) step += 1
    if (answers.chat >= 4) step -= 1
  }
  // A person gets more than a nod, and a thread needs something to answer.
  const least = !answers || answers.toPerson ? 1 : 0
  if (input.brief) step = Math.min(step, 1)
  return LENGTHS[Math.min(LENGTHS.length - 1, Math.max(least, step))]!
}
