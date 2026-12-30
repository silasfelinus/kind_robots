import { createError } from 'h3'
import prisma from './prisma'
import type {
  CommunityIdea,
  CommunityModeration,
  CommunityStore,
} from './communityIdeaHandlers'

const take = 60

function selection(viewer: number) {
  return {
    id: true,
    createdAt: true,
    title: true,
    body: true,
    authorName: true,
    authorUserId: true,
    official: true,
    published: true,
    _count: { select: { votes: true } },
    votes: { where: { userId: viewer }, select: { userId: true } },
  } as const
}

type Selected = {
  id: number
  createdAt: Date
  title: string
  body: string
  authorName: string
  authorUserId: number | null
  official: boolean
  published: boolean
  _count: { votes: number }
  votes: Array<{ userId: number }>
}

function project(row: Selected): CommunityIdea {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    author:
      row.authorUserId === null
        ? { kind: 'GUEST', displayName: 'Guest' }
        : { kind: 'HUMAN', displayName: row.authorName },
    weight: row._count.votes,
    viewerHasVoted: row.votes.length > 0,
    official: row.published && row.official,
  }
}

function notFound(): never {
  throw createError({ statusCode: 404, message: 'Idea not found.' })
}

export const communityIdeaStore: CommunityStore = {
  async list(board, person) {
    const select = selection(person?.id ?? 0)
    const [ideas, pending] = await Promise.all([
      prisma.forumCommunityIdea.findMany({
        where: { board, published: true },
        orderBy: [{ votes: { _count: 'desc' } }, { id: 'desc' }],
        take,
        select,
      }),
      person?.admin
        ? prisma.forumCommunityIdea.findMany({
            where: { board, published: false },
            orderBy: { id: 'desc' },
            take,
            select,
          })
        : null,
    ])
    return {
      ideas: ideas.map(project),
      ...(pending ? { pending: pending.map(project) } : {}),
    }
  },
  async create(board, person, proposal) {
    const row = await prisma.forumCommunityIdea.create({
      data: {
        board,
        ...proposal,
        authorUserId: person?.id ?? null,
        authorName: person?.name ?? 'Guest',
        published: !!person,
        official: false,
      },
      select: selection(person?.id ?? 0),
    })
    return person
      ? { status: 'published', idea: project(row) }
      : { status: 'pending' }
  },
  async vote(board, id, person, voted) {
    return prisma.$transaction(async (tx) => {
      const found = await tx.forumCommunityIdea.updateMany({
        where: { id, board, published: true },
        data: { revision: { increment: 1 } },
      })
      if (found.count !== 1) notFound()
      const key = { ideaId: id, userId: person.id }
      if (voted) {
        await tx.forumCommunityIdeaVote.upsert({
          where: { ideaId_userId: key },
          create: key,
          update: {},
        })
      } else {
        await tx.forumCommunityIdeaVote.deleteMany({ where: key })
      }
      const row = await tx.forumCommunityIdea.findUnique({
        where: { id },
        select: selection(person.id),
      })
      return { idea: project(row ?? notFound()) }
    })
  },
  async moderate(board, id, person, action: CommunityModeration) {
    return prisma.$transaction(async (tx) => {
      const row = await tx.forumCommunityIdea.findFirst({
        where: { id, board },
        select: { published: true, official: true, revision: true },
      })
      if (!row) return notFound()
      const published = 'published' in action ? action.published : row.published
      const official =
        'official' in action ? action.official : published && row.official
      if (official && !published)
        throw createError({
          statusCode: 409,
          message: 'Publish the idea before making it official.',
        })
      if (row.published !== published || row.official !== official) {
        const changed = await tx.forumCommunityIdea.updateMany({
          where: { id, board, revision: row.revision },
          data: { official, published, revision: { increment: 1 } },
        })
        if (changed.count !== 1)
          throw createError({
            statusCode: 409,
            message: 'The idea changed. Refresh and try again.',
          })
        const actions = (['official', 'published'] as const)
          .map((field) => ({
            action: field,
            beforeValue: row[field],
            afterValue: field === 'official' ? official : published,
          }))
          .filter((change) => change.beforeValue !== change.afterValue)
        await tx.forumCommunityIdeaAudit.createMany({
          data: actions.map((change) => ({
            ...change,
            ideaId: id,
            adminUserId: person.id,
          })),
        })
      }
      const current = await tx.forumCommunityIdea.findUnique({
        where: { id },
        select: selection(person.id),
      })
      return {
        status: published ? 'published' : 'pending',
        idea: project(current ?? notFound()),
      }
    })
  },
}
