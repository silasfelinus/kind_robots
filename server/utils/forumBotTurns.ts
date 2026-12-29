// /server/utils/forumBotTurns.ts
//
// Where a bot's turn happens. Most jobs name their forum. One in every forum
// looks at all the public ones and goes where it is wanted most: to a person
// who waits, to say hello once, to a director short of pitches, or somewhere
// it has not just been.
import prisma from './prisma'
import { needsFilmPitch } from './forumBotFilms'
import { publicForumRooms, roomPosts, type ForumRoomInfo } from './forumRooms'
import { cachedSourceItems, collectNewsSources } from './newsfeed'
import type { FeedSourceDefinition } from '~/stores/helpers/newsfeed'
import {
  EVERY_FORUM,
  isIgnoredThread,
  roomThreads,
  forumRoomTakes,
  pickForumBotTurn,
  type ForumBotAction,
  type RoomPost,
} from '~/utils/forumBots'
import { forumBotAim } from '~/utils/forumBotJobs'
import {
  INTRODUCTIONS_ROOM,
  NEWS_ROOM,
  pickForumBotPlace,
  pickForumNews,
  type ForumBotPlaceChoice,
  type ForumNewsItem,
} from '~/utils/forumBotPlaces'

/** Good, odd and beautiful news for News, each a feed its publisher offers.
 * They are not in the newsfeed's own list, which leans on AI and health. */
const NEWS_SOURCES: FeedSourceDefinition[] = [
  ['Good News Network', 'https://www.goodnewsnetwork.org/feed/'],
  ['Smithsonian Magazine', 'https://www.smithsonianmag.com/rss/smart-news/'],
  ['Positive News', 'https://www.positive.news/feed/'],
  ['Reasons to be Cheerful', 'https://reasonstobecheerful.world/feed/'],
  ['NASA', 'https://www.nasa.gov/feeds/iotd-feed/'],
].map(([name, url]) => ({
  id: `forum-${name!.toLowerCase().replace(/[^a-z]+/g, '-')}`,
  name: name!,
  url: url!,
  kind: 'rss',
  verified: true,
}))
const NEWS_WAIT_MS = 8_000
const COUNTS = ['WRITING', 'DRAWING', 'PUBLISHING', 'POSTED']

export type ForumBotPlace = {
  room: ForumRoomInfo
  /** Whether to answer or to start, when the place already decided it. */
  aim: 'REPLY' | 'THREAD' | null
  news: ForumNewsItem | null
  /** Why there is nothing for it to do this time. */
  idle?: string
}

type Asking = {
  bot: { id: number }
  schedule: {
    room: string
    action: string
    brief: string
    calledTo: number | null
  }
  /** The forum if the bot may work there now. */
  open: (slug: string) => Promise<ForumRoomInfo | null>
  now: Date
}

/** The forum of this turn, or null when the bot lost its place there. */
export async function forumBotPlace(
  input: Asking,
): Promise<ForumBotPlace | null> {
  const { bot, schedule, open, now } = input
  const action = schedule.action as ForumBotAction
  const every = schedule.room === EVERY_FORUM
  const rooms: ForumRoomInfo[] = []
  if (every && schedule.calledTo) {
    const post = await prisma.chat.findUnique({
      where: { id: schedule.calledTo },
      select: { channel: true },
    })
    const room = post?.channel ? await open(post.channel) : null
    if (room) rooms.push(room)
  } else if (every) {
    for (const { slug } of await publicForumRooms()) {
      const room = await open(slug)
      if (room && forumRoomTakes(room, action)) rooms.push(room)
    }
  } else {
    const room = await open(schedule.room)
    if (room) rooms.push(room)
  }
  const [only] = rooms
  if (!only) return null
  const decides = every || [INTRODUCTIONS_ROOM, NEWS_ROOM].includes(only.slug)
  if (schedule.calledTo || !decides)
    return { room: only, aim: null, news: null }

  const aim = forumBotAim(schedule.brief)
  const past = await prisma.forumBotRun.findMany({
    where: { botId: bot.id, trigger: { not: 'POOL' } },
    orderBy: { id: 'desc' },
    take: 60,
    select: { room: true, parentId: true, action: true, outcome: true },
  })
  const given = givenUp(past)
  const newest = aim === 'REPLY'
  const taken = await threadsTaken()
  const found = (
    await Promise.all(
      rooms.map((room) =>
        lookAround({ bot, room, action, given, taken, newest, now }),
      ),
    )
  ).flat()
  const picked = pickForumBotPlace({
    choices: found,
    botId: bot.id,
    seed: now.getTime(),
    before: past
      .filter(
        (run) =>
          run.action === action &&
          COUNTS.includes(run.outcome) &&
          rooms.some((room) => room.slug === run.room),
      )
      .map(({ room, parentId }) => ({
        room,
        kind: parentId === null ? 'THREAD' : 'REPLY',
      })),
    aim,
  })
  const choice = found.find((entry) => entry === picked)
  const room = rooms.find((entry) => entry.slug === choice?.room)
  return choice && room
    ? { room, aim: choice.kind, news: choice.news }
    : { room: only, aim: null, news: null, idle: nothingToDo(only) }
}

/** Threads that a bot is writing an answer in right now, so that two whose
 * turns come together do not both rush to the same lonely one. */
export async function threadsTaken(): Promise<Set<number>> {
  const runs = await prisma.forumBotRun.findMany({
    where: { outcome: 'WRITING', threadId: { not: null } },
    select: { threadId: true },
  })
  return new Set(runs.flatMap(({ threadId }) => threadId ?? []))
}

/** Posts a bot failed to answer twice. */
export function givenUp(
  past: ReadonlyArray<{ outcome: string; parentId: number | null }>,
): Set<number> {
  const failed = past.flatMap((run) =>
    run.parentId && ['REJECTED', 'FAILED'].includes(run.outcome)
      ? [run.parentId]
      : [],
  )
  return new Set(failed.filter((id, index) => failed.indexOf(id) !== index))
}

type Found = ForumBotPlaceChoice & { news: ForumNewsItem | null }

/** What a bot could do in one forum now: nothing, answer, start, or both. */
async function lookAround(input: {
  bot: { id: number }
  room: ForumRoomInfo
  action: ForumBotAction
  given: ReadonlySet<number>
  taken: ReadonlySet<number>
  newest: boolean
  now: Date
}): Promise<Found[]> {
  const { bot, room, action, given, taken, newest, now } = input
  const start: Found = {
    room: room.slug,
    kind: 'THREAD',
    toPerson: false,
    hello: false,
    news: null,
  }
  const introductions = room.slug === INTRODUCTIONS_ROOM
  const hello = introductions && !(await saidHello(bot.id))
  const needed = action === 'POST' && (await needsFilmPitch(room, now))
  const starts = introductions && !hello ? [] : [{ ...start, hello, needed }]
  if (action !== 'POST') return starts

  const posts = await roomPosts(room, now)
  const answer = pickForumBotTurn({
    now,
    botId: bot.id,
    isPrivate: room.isPrivate,
    posts,
    given,
    taken,
    newest,
    aim: 'REPLY',
  })
  const ignored =
    answer.kind === 'REPLY' &&
    roomThreads(posts).some(
      (thread) =>
        thread[0]!.id === answer.threadId && isIgnoredThread(thread, now),
    )
  const replies: Found[] =
    answer.kind === 'REPLY'
      ? [{ ...start, kind: 'REPLY', toPerson: answer.toPerson, ignored }]
      : []
  if (room.slug !== NEWS_ROOM) return [...replies, ...starts]
  const news = await freshNews(posts, bot.id, now)
  return news ? [...replies, { ...start, news }] : replies
}

function nothingToDo(room: ForumRoomInfo): string {
  return room.slug === NEWS_ROOM
    ? 'There was no fresh, light news to share.'
    : 'It already said hello, and there was nobody new to welcome.'
}

async function saidHello(botId: number): Promise<boolean> {
  return (
    (await prisma.forumBotRun.count({
      where: {
        botId,
        room: INTRODUCTIONS_ROOM,
        parentId: null,
        outcome: { in: COUNTS },
      },
    })) > 0
  )
}

async function freshNews(
  posts: readonly RoomPost[],
  botId: number,
  now: Date,
): Promise<ForumNewsItem | null> {
  await collectNewsSources(NEWS_SOURCES, NEWS_WAIT_MS)
  return pickForumNews({
    items: NEWS_SOURCES.flatMap(({ id }) => cachedSourceItems(id)),
    shared: posts.map((post) => post.content),
    botId,
    now,
  })
}
