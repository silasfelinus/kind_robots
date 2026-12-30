import {
  createError,
  defineEventHandler,
  getHeader,
  getRequestIP,
  getRouterParam,
  readBody,
  setResponseHeader,
  type H3Event,
} from 'h3'

const BOARDS = ['the-collective', 'fifteen-seconds'] as const
export type CommunityIdeaBoard = (typeof BOARDS)[number]
export type CommunityPerson = { id: number; name: string; admin: boolean }
export type CommunityProposal = { title: string; body: string }
export type CommunityIdea = CommunityProposal & {
  id: number
  author: { kind: 'HUMAN' | 'GUEST'; displayName: string }
  createdAt: string
  weight: number
  viewerHasVoted: boolean
  official: boolean
}
export type CommunityModeration = { official: boolean } | { published: boolean }
export type CommunityStore = {
  list(
    board: CommunityIdeaBoard,
    person: CommunityPerson | null,
  ): Promise<{
    ideas: CommunityIdea[]
    pending?: CommunityIdea[]
  }>
  create(
    board: CommunityIdeaBoard,
    person: CommunityPerson | null,
    proposal: CommunityProposal,
  ): Promise<{ status: 'pending' | 'published'; idea?: CommunityIdea }>
  vote(
    board: CommunityIdeaBoard,
    id: number,
    person: CommunityPerson,
    voted: boolean,
  ): Promise<{ idea: CommunityIdea }>
  moderate(
    board: CommunityIdeaBoard,
    id: number,
    person: CommunityPerson,
    action: CommunityModeration,
  ): Promise<{ status: 'pending' | 'published'; idea: CommunityIdea }>
}

function refuse(statusCode: number, message: string): never {
  throw createError({ statusCode, message })
}

async function payload(event: H3Event, keys: string[]) {
  const length = Number(getHeader(event, 'content-length'))
  if (
    !Number.isSafeInteger(length) ||
    length < 2 ||
    length > 8192 ||
    getHeader(event, 'transfer-encoding')
  )
    refuse(400, 'Send a short JSON body.')
  const value = await readBody<unknown>(event)
  if (!value || typeof value !== 'object' || Array.isArray(value))
    return refuse(400, 'Invalid idea request.')
  const record = value as Record<string, unknown>
  if (
    Object.keys(record).length !== keys.length ||
    keys.some((key) => !Object.hasOwn(record, key))
  )
    refuse(400, 'Invalid idea request.')
  return record
}

function text(value: unknown, max: number, multiline: boolean) {
  if (typeof value !== 'string') return refuse(400, 'Enter a title and idea.')
  const trimmed = value.trim()
  if (
    !trimmed ||
    trimmed.length > max ||
    /[\u0000-\u0009\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(
      trimmed,
    ) ||
    (!multiline && /[\r\n]/.test(trimmed))
  )
    refuse(
      400,
      'Keep the title within 100 characters and the idea within 1,000.',
    )
  return trimmed
}

export function communityIdeaHandlers(deps: {
  enabled(): boolean
  briefsEnabled(): boolean
  isPublicBoard(board: CommunityIdeaBoard): Promise<boolean>
  person(event: H3Event): Promise<CommunityPerson | null>
  allowSubmit(key: string, guest: boolean): boolean
  store: CommunityStore
}) {
  function route<T>(
    run: (
      event: H3Event,
      board: CommunityIdeaBoard,
      person: CommunityPerson | null,
    ) => Promise<T>,
    statusCode = 200,
  ) {
    return defineEventHandler(async (event) => {
      setResponseHeader(event, 'Cache-Control', 'private, no-store')
      try {
        const board = getRouterParam(event, 'board')
        if (
          !deps.enabled() ||
          !BOARDS.some((allowed) => allowed === board) ||
          !(await deps.isPublicBoard(board as CommunityIdeaBoard))
        )
          refuse(404, 'Ideas are not available here.')
        const person = await deps.person(event)
        const data = await run(event, board as CommunityIdeaBoard, person)
        event.node.res.statusCode = statusCode
        return { success: true, data, statusCode }
      } catch (error) {
        const statusCode =
          error instanceof Error &&
          'statusCode' in error &&
          typeof error.statusCode === 'number' &&
          error.statusCode >= 400 &&
          error.statusCode < 500
            ? error.statusCode
            : 500
        event.node.res.statusCode = statusCode
        return {
          success: false,
          data: null,
          statusCode,
          message:
            statusCode === 500
              ? 'Ideas are temporarily unavailable.'
              : (error as Error).message,
        }
      }
    })
  }
  function id(event: H3Event) {
    const raw = getRouterParam(event, 'id') ?? ''
    const value = Number(raw)
    if (!/^[1-9]\d{0,9}$/.test(raw) || value > 2147483647)
      refuse(404, 'Idea not found.')
    return value
  }
  return {
    list: route(async (_event, board, person) => {
      const rows = await deps.store.list(board, person)
      return {
        ideas: rows.ideas,
        canModerate: person?.admin === true,
        godModeAvailable: board === 'fifteen-seconds' && deps.briefsEnabled(),
        ...(person?.admin ? { pending: rows.pending ?? [] } : {}),
      }
    }),
    submit: route(async (event, board, person) => {
      const key = person
        ? String(person.id)
        : (getRequestIP(event) ?? 'unknown')
      if (!deps.allowSubmit(key, !person))
        refuse(429, 'Try submitting another idea later.')
      const body = await payload(event, ['title', 'body'])
      return deps.store.create(board, person, {
        title: text(body.title, 100, false),
        body: text(body.body, 1000, true),
      })
    }, 201),
    vote: route(async (event, board, person) => {
      if (!person) return refuse(401, 'Sign in to vote.')
      const body = await payload(event, ['voted'])
      if (typeof body.voted !== 'boolean') return refuse(400, 'Invalid vote.')
      return deps.store.vote(board, id(event), person, body.voted)
    }),
    moderate: route(async (event, board, person) => {
      if (!person?.admin) return refuse(403, 'Administrator account required.')
      // Exactly one boolean field; publication and official selection are separate actions.
      const action = await singleModeration(event)
      if (
        'official' in action &&
        action.official &&
        board === 'fifteen-seconds' &&
        !deps.briefsEnabled()
      )
        return refuse(409, 'Scheduled director briefs are not enabled.')
      return deps.store.moderate(board, id(event), person, action)
    }),
  }
}

async function singleModeration(event: H3Event): Promise<CommunityModeration> {
  const length = Number(getHeader(event, 'content-length'))
  if (
    !Number.isSafeInteger(length) ||
    length < 2 ||
    length > 8192 ||
    getHeader(event, 'transfer-encoding')
  )
    return refuse(400, 'Send a short JSON body.')
  const raw = await readBody<unknown>(event)
  if (
    !raw ||
    typeof raw !== 'object' ||
    Array.isArray(raw) ||
    Object.keys(raw).length !== 1
  )
    return refuse(400, 'Choose one moderation action.')
  const data = raw as Record<string, unknown>
  if (Object.hasOwn(data, 'official') && typeof data.official === 'boolean')
    return { official: data.official }
  if (Object.hasOwn(data, 'published') && typeof data.published === 'boolean')
    return { published: data.published }
  return refuse(400, 'Choose one moderation action.')
}
