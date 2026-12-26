// /server/utils/agentAutoPostCast.ts
//
// The database side of the cast behind AMI's automatic forum posts: who is
// in it, each member's own memory, and the threads they may answer in. The
// decisions are pure rules in utils/agentAutoPostCast.ts.
//
// Memory is read and written by (autoPostId, characterId) only, so one
// character can never see another's. It holds the cast's own published words;
// what a person writes is read when it is answered and never kept.
import { createError } from 'h3'
import type { Prisma } from '~/prisma/generated/prisma/client'
import prisma from './prisma'
import { getForumAgentAuthorMap } from './agentForumPolicy'
import { getForumBotAuthorMap } from './forumBotAuthors'
import { FORUM_FLAG_REACTION_MARKER, forumReadWhere } from './forumApi'
import { agentAutoPostBareTitle } from '~/utils/agentAutoPostRules'
import {
  AGENT_AUTOPOST_AMI,
  AGENT_AUTOPOST_PERSON_DAYS,
  AGENT_AUTOPOST_STARTING_CAST,
  AGENT_AUTOPOST_THREAD_DAYS,
  agentAutoPostGist,
  agentAutoPostSheet,
  parseAgentAutoPostPeopleMode,
  AGENT_AUTOPOST_DEFAULT_PEOPLE_MODE,
  type AgentAutoPostPastTurn,
  type AgentAutoPostThreadPost,
} from '~/utils/agentAutoPostCast'

type AutoPostRow = Prisma.AgentAutoPostGetPayload<Record<string, never>>
type RunRow = Prisma.AgentAutoPostRunGetPayload<Record<string, never>>

const DAY_MS = 86_400_000
const PAST_TURNS = 60
const REMEMBERED_POSTS = 20

/** A character may speak only while anyone can see it on Kind Robots. */
export const AGENT_AUTOPOST_CHARACTER_WHERE = {
  isPublic: true,
  isActive: true,
  isMature: false,
} satisfies Prisma.CharacterWhereInput

const sheetSelect = {
  id: true,
  name: true,
  honorific: true,
  title: true,
  role: true,
  species: true,
  class: true,
  genre: true,
  personality: true,
  voice: true,
  quirks: true,
  drive: true,
  backstory: true,
  sampleResponse: true,
} satisfies Prisma.CharacterSelect

export type AgentAutoPostCastMember = {
  id: number
  name: string
  /** Null for AMI, which speaks from its own identity rules. */
  sheet: string | null
}

/** The admin's own poster, for the cast and memory routes. */
export async function requireAgentAutoPostConfig(userId: number) {
  const config = await prisma.agentAutoPost.findFirst({
    where: { userId },
    orderBy: { id: 'asc' },
  })
  if (!config) {
    throw createError({
      statusCode: 409,
      message: 'Save the AMI settings first.',
    })
  }
  return config
}

/** Everyone who has ever been in the cast, with what the tab shows. */
export async function agentAutoPostCastCards(autoPostId: number) {
  const rows = await prisma.agentAutoPostCast.findMany({
    where: { autoPostId },
    orderBy: { id: 'asc' },
  })
  const ids = rows.map((row) => row.characterId)
  const [characters, spoken, memories] = await Promise.all([
    prisma.character.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        name: true,
        title: true,
        role: true,
        species: true,
        imagePath: true,
        isPublic: true,
        isActive: true,
        isMature: true,
      },
    }),
    prisma.agentAutoPostRun.groupBy({
      by: ['characterId'],
      where: { autoPostId, kind: 'SLOT', outcome: 'POSTED' },
      _count: { _all: true },
      _max: { createdAt: true },
    }),
    prisma.agentAutoPostMemory.groupBy({
      by: ['characterId'],
      where: { autoPostId },
      _count: { _all: true },
    }),
  ])
  return rows.flatMap((row) => {
    const character = characters.find(({ id }) => id === row.characterId)
    const ami = row.characterId === AGENT_AUTOPOST_AMI
    if (!ami && !character) return []
    const posts = spoken.find((entry) => entry.characterId === row.characterId)
    return [
      {
        id: row.characterId,
        name: character?.name ?? 'AMI',
        label: character
          ? character.title || character.role || character.species || ''
          : 'The swarm itself',
        imagePath: character?.imagePath ?? null,
        isActive: row.isActive,
        available:
          ami ||
          Boolean(
            character?.isPublic && character.isActive && !character.isMature,
          ),
        posts: posts?._count._all ?? 0,
        lastSpokeAt: posts?._max.createdAt ?? null,
        memories:
          memories.find((entry) => entry.characterId === row.characterId)
            ?._count._all ?? 0,
      },
    ]
  })
}

/** Make exactly these members the active cast. Anyone taken out keeps their
 * memories for when they come back. */
export async function saveAgentAutoPostCast(
  autoPostId: number,
  characterIds: readonly number[],
) {
  const known = await prisma.agentAutoPostCast.findMany({
    where: { autoPostId },
    select: { characterId: true },
  })
  const added = characterIds.filter(
    (id) => !known.some((row) => row.characterId === id),
  )
  if (added.some((id) => id !== AGENT_AUTOPOST_AMI)) {
    const wanted = added.filter((id) => id !== AGENT_AUTOPOST_AMI)
    const found = await prisma.character.count({
      where: { ...AGENT_AUTOPOST_CHARACTER_WHERE, id: { in: wanted } },
    })
    if (found !== wanted.length) {
      throw createError({
        statusCode: 400,
        message: 'Only public, all-ages characters can join the cast.',
      })
    }
  }
  await prisma.$transaction([
    prisma.agentAutoPostCast.createMany({
      data: added.map((characterId) => ({ autoPostId, characterId })),
      skipDuplicates: true,
    }),
    prisma.agentAutoPostCast.updateMany({
      where: { autoPostId, characterId: { in: [...characterIds] } },
      data: { isActive: true },
    }),
    prisma.agentAutoPostCast.updateMany({
      where: { autoPostId, characterId: { notIn: [...characterIds] } },
      data: { isActive: false },
    }),
  ])
}

/** Add the starting cast once per poster, and give AMI its past posts to
 * remember. Runs again only if it never finished. */
export async function seedAgentAutoPostCast(
  config: Pick<AutoPostRow, 'id' | 'castSeededAt'>,
  now: Date,
) {
  if (config.castSeededAt) return
  const found = await prisma.character.findMany({
    where: {
      ...AGENT_AUTOPOST_CHARACTER_WHERE,
      OR: AGENT_AUTOPOST_STARTING_CAST.map(({ id, name }) => ({ id, name })),
    },
    select: { id: true },
  })
  const past = await prisma.agentAutoPostRun.findMany({
    where: {
      autoPostId: config.id,
      kind: 'SLOT',
      outcome: 'POSTED',
      chatId: { not: null },
      body: { not: null },
    },
    orderBy: { id: 'desc' },
    take: REMEMBERED_POSTS,
  })
  await prisma.$transaction([
    prisma.agentAutoPostCast.createMany({
      data: [AGENT_AUTOPOST_AMI, ...found.map(({ id }) => id)].map(
        (characterId) => ({ autoPostId: config.id, characterId }),
      ),
      skipDuplicates: true,
    }),
    prisma.agentAutoPostMemory.createMany({
      data: past.reverse().map((run) => ({
        autoPostId: config.id,
        characterId: AGENT_AUTOPOST_AMI,
        kind: 'POSTED',
        content: agentAutoPostGist(run.body ?? ''),
        chatId: run.chatId,
        threadId: run.chatId,
        threadTitle: run.title,
        createdAt: run.createdAt,
      })),
      skipDuplicates: true,
    }),
    prisma.agentAutoPost.updateMany({
      where: { id: config.id, castSeededAt: null },
      data: { castSeededAt: now },
    }),
  ])
}

/** Everyone who may speak right now, in the order they joined. */
export async function agentAutoPostCast(
  autoPostId: number,
): Promise<AgentAutoPostCastMember[]> {
  const rows = await prisma.agentAutoPostCast.findMany({
    where: { autoPostId, isActive: true },
    orderBy: { id: 'asc' },
    select: { characterId: true },
  })
  const characters = await prisma.character.findMany({
    where: {
      ...AGENT_AUTOPOST_CHARACTER_WHERE,
      id: { in: rows.map((row) => row.characterId) },
    },
    select: sheetSelect,
  })
  const byId = new Map(characters.map((row) => [row.id, row]))
  return rows.flatMap(({ characterId }): AgentAutoPostCastMember[] => {
    if (characterId === AGENT_AUTOPOST_AMI) {
      return [{ id: AGENT_AUTOPOST_AMI, name: 'AMI', sheet: null }]
    }
    const character = byId.get(characterId)
    return character
      ? [
          {
            id: character.id,
            name: character.name.trim(),
            sheet: agentAutoPostSheet(character) || character.name,
          },
        ]
      : []
  })
}

/** This poster's latest finished turns, newest first. */
export async function agentAutoPostPastTurns(
  autoPostId: number,
  kind: 'SLOT' | 'SAMPLE' = 'SLOT',
): Promise<AgentAutoPostPastTurn[]> {
  const done =
    kind === 'SLOT'
      ? ['POSTED', 'REJECTED', 'DUPLICATE', 'FAILED']
      : ['SAMPLE_PENDING', 'SAMPLE_READY', 'SAMPLE_REJECTED']
  const runs = await prisma.agentAutoPostRun.findMany({
    where: { autoPostId, kind, outcome: { in: done } },
    orderBy: { id: 'desc' },
    take: PAST_TURNS,
    select: {
      characterId: true,
      outcome: true,
      replyKind: true,
      parentChatId: true,
    },
  })
  return runs.map((run) => ({
    characterId: run.characterId,
    posted: run.outcome === 'POSTED' || run.outcome === 'SAMPLE_READY',
    replyKind: run.replyKind,
    parentId: run.parentChatId,
  }))
}

const postSelect = {
  id: true,
  originId: true,
  previousEntryId: true,
  title: true,
  content: true,
  channel: true,
  createdAt: true,
  userId: true,
  botId: true,
} satisfies Prisma.ChatSelect

/** Every post in the threads a character could answer in: the cast's own
 * recent threads and the ones they joined, plus new threads by others when
 * joining is allowed. Same visibility as a signed-out visitor. A thread that
 * lost one of the cast's posts to a flag or a removal is left alone. */
export async function agentAutoPostThreads(
  config: AutoPostRow,
  boards: readonly string[],
  now: Date,
): Promise<AgentAutoPostThreadPost[]> {
  if (!boards.length) return []
  const since = new Date(now.getTime() - AGENT_AUTOPOST_THREAD_DAYS * DAY_MS)
  const runs = await prisma.agentAutoPostRun.findMany({
    where: {
      autoPostId: config.id,
      kind: 'SLOT',
      outcome: 'POSTED',
      chatId: { not: null },
      createdAt: { gte: since },
    },
    orderBy: { id: 'desc' },
    select: { chatId: true, threadId: true, characterId: true, topic: true },
  })
  const ours = new Map(runs.map((run) => [run.chatId as number, run]))
  const threadIds = new Set(
    runs.map((run) => run.threadId ?? (run.chatId as number)),
  )
  const visible: Prisma.ChatWhereInput[] = [
    await forumReadWhere({ includeMature: false }),
    { channel: { in: [...boards] } },
    {
      Reactions: {
        none: { comment: { contains: FORUM_FLAG_REACTION_MARKER } },
      },
    },
  ]
  const mode =
    parseAgentAutoPostPeopleMode(config.peopleMode) ??
    AGENT_AUTOPOST_DEFAULT_PEOPLE_MODE
  if (mode === 'anyone') {
    const fresh = await prisma.chat.findMany({
      where: {
        AND: [
          ...visible,
          {
            previousEntryId: null,
            createdAt: {
              gte: new Date(
                now.getTime() - AGENT_AUTOPOST_PERSON_DAYS * DAY_MS,
              ),
            },
          },
        ],
      },
      orderBy: { id: 'desc' },
      take: 20,
      select: { id: true },
    })
    for (const { id } of fresh) threadIds.add(id)
  }
  if (!threadIds.size) return []
  const ids = [...threadIds]
  const posts = await prisma.chat.findMany({
    where: {
      AND: [
        ...visible,
        { OR: [{ id: { in: ids } }, { originId: { in: ids } }] },
      ],
    },
    orderBy: { id: 'asc' },
    take: 1000,
    select: postSelect,
  })
  const seen = new Set(posts.map((post) => post.id))
  const closed = new Set(
    runs
      .filter((run) => !seen.has(run.chatId as number))
      .map((run) => run.threadId ?? run.chatId),
  )
  const postIds = posts.map((post) => post.id)
  const [agents, bots] = await Promise.all([
    getForumAgentAuthorMap(postIds),
    getForumBotAuthorMap(postIds),
  ])
  return posts.flatMap((post) => {
    const threadId = post.originId ?? post.id
    if (closed.has(threadId)) return []
    const run = ours.get(post.id)
    const agent = agents.get(post.id)
    const own = agent?.id === config.agentProfileId
    return [
      {
        id: post.id,
        threadId,
        parentId: post.previousEntryId,
        characterId: run?.characterId ?? null,
        authorKey:
          run || own
            ? null
            : `${agent?.id ?? post.botId ?? bots.get(post.id)?.name ?? 0}:${post.userId}`,
        userId: post.userId,
        byAgent: Boolean(agent || post.botId || bots.has(post.id)),
        title: agentAutoPostBareTitle(post.title ?? ''),
        content: post.content,
        channel: post.channel ?? '',
        at: post.createdAt,
        topic: run?.topic ?? null,
      },
    ]
  })
}

/** One member's memories, newest first. */
export function agentAutoPostMemories(
  autoPostId: number,
  characterId: number,
  take = 80,
) {
  return prisma.agentAutoPostMemory.findMany({
    where: { autoPostId, characterId },
    orderBy: [{ pinned: 'desc' }, { id: 'desc' }],
    take,
  })
}

/** Keep what just happened: the speaker remembers saying it, and a character
 * who was answered remembers that. */
export async function rememberAgentAutoPost(
  db: Pick<typeof prisma, 'agentAutoPostMemory'>,
  input: {
    run: RunRow
    chatId: number
    threadId: number
    threadTitle: string
    body: string
    speaker: string
    partner: string | null
  },
) {
  const { run } = input
  const content = agentAutoPostGist(input.body)
  const shared = {
    autoPostId: run.autoPostId,
    content,
    chatId: input.chatId,
    threadId: input.threadId,
    threadTitle: input.threadTitle.slice(0, 255) || null,
  }
  await db.agentAutoPostMemory.createMany({
    data: [
      {
        ...shared,
        characterId: run.characterId,
        kind: run.replyKind ? 'REPLIED' : 'POSTED',
        withCharacterId: run.withCharacterId,
        withName: input.partner,
      },
      ...(run.withCharacterId === null
        ? []
        : [
            {
              ...shared,
              characterId: run.withCharacterId,
              kind: 'HEARD',
              withCharacterId: run.characterId,
              withName: input.speaker,
            },
          ]),
    ],
    skipDuplicates: true,
  })
}
