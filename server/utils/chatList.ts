import { createError, getHeader, getQuery, type H3Event } from 'h3'
import type { ChatType, Prisma } from '../../prisma/generated/prisma/client'

export type ChatListQuery = {
  take?: string | string[]
  limit?: string | string[]
  skip?: string | string[]
  afterId?: string | string[]
  beforeId?: string | string[]
  type?: string | string[]
  channel?: string | string[]
  userId?: string | string[]
  recipientId?: string | string[]
  botId?: string | string[]
  characterId?: string | string[]
  dreamId?: string | string[]
  projectId?: string | string[]
  promptId?: string | string[]
  artImageId?: string | string[]
  serverId?: string | string[]
  mine?: string | string[]
  userOnly?: string | string[]
  includeInactive?: string | string[]
  showInactive?: string | string[]
  includeMature?: string | string[]
}

export type ChatListViewer = {
  id: number | null
  role: string | null
  roles?: readonly string[]
  hasBearerToken: boolean
}

export type ScopedChatAccess = 'all' | 'public'

export type DreamChatTarget = {
  id: number
  userId: number | null
  isPublic: boolean
}

export type ProjectChatTarget = {
  id: number
  userId: number | null
  isPublic: boolean
  isActive: boolean
}

export type ChatListQueryArgs = {
  where: Prisma.ChatWhereInput
  take?: number
  skip?: number
}

export type ChatListAuthResult = {
  isValid: boolean
  user?: {
    id?: number | null
    Role?: string | null
    roles?: readonly string[] | null
  } | null
}

export type ChatListErrorResult = {
  success: boolean
  message: string
  statusCode?: number
}

export type ChatListDeps<TChat = Record<string, unknown>> = {
  validateApiKey: (event: H3Event) => Promise<ChatListAuthResult>
  findDream: (id: number) => Promise<DreamChatTarget | null>
  findProject: (id: number) => Promise<ProjectChatTarget | null>
  findChats: (args: ChatListQueryArgs) => Promise<TChat[]>
  viewerShowsMature?: (viewer: ChatListViewer, requested?: boolean) => boolean
  withholdMatureEntities?: <T>(value: T, hide: boolean) => Promise<T>
  errorHandler?: (error: unknown) => ChatListErrorResult
}

const chatTypes: ChatType[] = [
  'ToBot',
  'BotResponse',
  'ToForum',
  'ToUser',
  'ToCharacter',
  'Weirdlandia',
  'Dream',
  'Reward',
  'Story',
  'Scenario',
  'Character',
  'Bot',
]

function firstQueryValue(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value
}

function normalizePositiveInt(value: unknown): number | null {
  const raw = firstQueryValue(value)
  const parsed = Number(raw)

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

function normalizeLimit(value: unknown, max = 100): number | undefined {
  const parsed = normalizePositiveInt(value)

  return parsed ? Math.min(parsed, max) : undefined
}

function normalizeBoolean(value: unknown): boolean {
  const raw = firstQueryValue(value)

  return raw === true || raw === 'true' || raw === '1' || raw === 'yes'
}

function normalizeText(value: unknown): string | undefined {
  const raw = firstQueryValue(value)

  if (typeof raw !== 'string') return undefined

  const text = raw.trim()
  return text || undefined
}

function normalizeChatType(value: unknown): ChatType | undefined {
  const raw = normalizeText(value)

  return raw && chatTypes.includes(raw as ChatType)
    ? (raw as ChatType)
    : undefined
}

function isAdminRole(role: string | null | undefined): boolean {
  return role === 'ADMIN' || role === 'SYSTEM'
}

function isAdminViewer(viewer: ChatListViewer): boolean {
  if (isAdminRole(viewer.role)) return true
  return Boolean(viewer.roles?.some((role) => isAdminRole(role)))
}

async function getOptionalViewer(
  event: H3Event,
  validateApiKey: ChatListDeps['validateApiKey'],
): Promise<ChatListViewer> {
  const authorization = getHeader(event, 'authorization')
  const hasBearerToken = Boolean(authorization?.startsWith('Bearer '))

  if (!hasBearerToken) {
    return { id: null, role: null, roles: [], hasBearerToken: false }
  }

  try {
    const { isValid, user } = await validateApiKey(event)

    return {
      id: isValid && user?.id ? user.id : null,
      role: isValid && user?.Role ? user.Role : null,
      roles: isValid && Array.isArray(user?.roles) ? user.roles : [],
      hasBearerToken,
    }
  } catch {
    return { id: null, role: null, roles: [], hasBearerToken }
  }
}

export function publicScopedChatVisibility(
  viewer: ChatListViewer,
): Prisma.ChatWhereInput[] {
  return viewer.id
    ? [
        { isPublic: true },
        { userId: viewer.id },
        { recipientId: viewer.id },
      ]
    : [{ isPublic: true }]
}

export async function getDreamChatAccess(
  dreamId: number,
  viewer: ChatListViewer,
  findDream: ChatListDeps['findDream'],
): Promise<ScopedChatAccess> {
  const dream = await findDream(dreamId)

  if (!dream) {
    throw createError({
      statusCode: 404,
      message: `Dream with ID ${dreamId} not found.`,
    })
  }

  if (viewer.id && dream.userId === viewer.id) return 'all'
  if (isAdminViewer(viewer)) return 'all'
  if (dream.isPublic) return 'public'

  throw createError({
    statusCode: viewer.hasBearerToken ? 403 : 401,
    message: 'You do not have permission to view this Dream chat history.',
  })
}

export async function getProjectChatAccess(
  projectId: number,
  viewer: ChatListViewer,
  findProject: ChatListDeps['findProject'],
): Promise<ScopedChatAccess> {
  const project = await findProject(projectId)

  if (!project || !project.isActive) {
    throw createError({
      statusCode: 404,
      message: `Project with ID ${projectId} not found.`,
    })
  }

  if (viewer.id && project.userId === viewer.id) return 'all'
  if (isAdminViewer(viewer)) return 'all'
  if (project.isPublic) return 'public'

  throw createError({
    statusCode: viewer.hasBearerToken ? 403 : 401,
    message: 'You do not have permission to view this Project chat history.',
  })
}

function addOptionalIdFilter(
  where: Prisma.ChatWhereInput,
  field: keyof Prisma.ChatWhereInput,
  value: unknown,
): void {
  const id = normalizePositiveInt(value)

  if (id) {
    ;(where as Record<string, unknown>)[field as string] = id
  }
}

function fallbackErrorHandler(error: unknown): ChatListErrorResult {
  if (error instanceof Error) {
    const statusCode =
      'statusCode' in error && typeof error.statusCode === 'number'
        ? error.statusCode
        : 400
    return {
      success: false,
      message: error.message,
      statusCode,
    }
  }

  return {
    success: false,
    message: 'An unknown error occurred.',
    statusCode: 500,
  }
}

export async function handleListChats<TChat = Record<string, unknown>>(
  event: H3Event,
  deps: ChatListDeps<TChat>,
) {
  try {
    const query = getQuery<ChatListQuery>(event)
    const viewer = await getOptionalViewer(event, deps.validateApiKey)

    const take = normalizeLimit(query.take ?? query.limit)
    const skip = normalizePositiveInt(query.skip) ?? undefined
    const afterId = normalizePositiveInt(query.afterId)
    const beforeId = normalizePositiveInt(query.beforeId)
    const type = normalizeChatType(query.type)
    const channel = normalizeText(query.channel)
    const includeInactive =
      normalizeBoolean(query.includeInactive) ||
      normalizeBoolean(query.showInactive)
    const includeMature = deps.viewerShowsMature
      ? deps.viewerShowsMature(
          viewer,
          typeof query.includeMature === 'undefined'
            ? undefined
            : normalizeBoolean(query.includeMature),
        )
      : false
    const mine =
      normalizeBoolean(query.mine) || normalizeBoolean(query.userOnly)

    const where: Prisma.ChatWhereInput = {}

    if (!includeInactive) where.isActive = true
    if (!includeMature) where.isMature = false
    if (type) where.type = type
    if (channel) where.channel = channel

    if (afterId || beforeId) {
      where.id = {
        ...(afterId ? { gt: afterId } : {}),
        ...(beforeId ? { lt: beforeId } : {}),
      }
    }

    const projectId = normalizePositiveInt(query.projectId)
    const dreamId = normalizePositiveInt(query.dreamId)

    if (projectId) {
      const access = await getProjectChatAccess(
        projectId,
        viewer,
        deps.findProject,
      )
      where.projectId = projectId

      if (access === 'public') {
        where.OR = publicScopedChatVisibility(viewer)
      }
    } else if (dreamId) {
      const access = await getDreamChatAccess(dreamId, viewer, deps.findDream)
      where.dreamId = dreamId

      if (access === 'public') {
        where.OR = publicScopedChatVisibility(viewer)
      }
    } else if (mine) {
      if (!viewer.id) {
        throw createError({
          statusCode: 401,
          message: 'Valid authorization token required.',
        })
      }

      where.OR = [{ userId: viewer.id }, { recipientId: viewer.id }]
    } else if (viewer.id) {
      where.OR = [
        { isPublic: true },
        { userId: viewer.id },
        { recipientId: viewer.id },
      ]
    } else {
      where.isPublic = true
    }

    addOptionalIdFilter(where, 'userId', query.userId)
    addOptionalIdFilter(where, 'recipientId', query.recipientId)
    addOptionalIdFilter(where, 'botId', query.botId)
    addOptionalIdFilter(where, 'characterId', query.characterId)
    addOptionalIdFilter(where, 'promptId', query.promptId)
    addOptionalIdFilter(where, 'artImageId', query.artImageId)
    addOptionalIdFilter(where, 'serverId', query.serverId)

    const data = await deps.findChats({
      where,
      ...(take ? { take } : {}),
      ...(skip ? { skip } : {}),
    })

    const filteredData = deps.withholdMatureEntities
      ? await deps.withholdMatureEntities(data, !includeMature)
      : data

    event.node.res.statusCode = 200

    return {
      success: true,
      message: 'Chats loaded successfully.',
      data: filteredData,
      count: data.length,
      statusCode: 200,
    }
  } catch (error) {
    const handled = (deps.errorHandler ?? fallbackErrorHandler)(error)

    event.node.res.statusCode = handled.statusCode || 500

    return {
      success: false,
      message: handled.message,
      data: [] as TChat[],
      count: 0,
      statusCode: event.node.res.statusCode,
    }
  }
}
