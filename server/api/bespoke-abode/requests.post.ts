import { createError, defineEventHandler, readBody, setHeader } from 'h3'
import prisma from '~/server/utils/prisma'
import { requireHumanApiUser } from '~/server/utils/authGuard'
import { errorHandler } from '~/server/utils/error'
import {
  ABODE_REQUEST_KINDS,
  ABODE_REQUEST_PREFIX,
  cleanRequestText,
  requesterTag,
  requireAbodeDesk,
  workerUserId,
  type AbodeRequestKind,
} from '~/server/utils/bespokeAbodeDesk'

const PRIORITIES = ['LOW', 'NORMAL', 'HIGH'] as const

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store')
  try {
    const auth = await requireHumanApiUser(event)
    requireAbodeDesk(auth)
    const raw: unknown = await readBody(event)
    if (!raw || typeof raw !== 'object' || Array.isArray(raw))
      throw createError({ statusCode: 400, message: 'Invalid request.' })
    const input = raw as Record<string, unknown>
    const kind: AbodeRequestKind = ABODE_REQUEST_KINDS.includes(
      input.kind as AbodeRequestKind,
    )
      ? (input.kind as AbodeRequestKind)
      : 'feature'
    const title = cleanRequestText(input.title, 160).replace(/\n/g, ' ')
    const description = cleanRequestText(input.description, 4000)
    const theme = cleanRequestText(input.theme, 40)
    const priority = PRIORITIES.includes(
      input.priority as (typeof PRIORITIES)[number],
    )
      ? (input.priority as (typeof PRIORITIES)[number])
      : 'NORMAL'
    if (title.length < 3)
      throw createError({
        statusCode: 400,
        message: 'Give the request a short title.',
      })
    const project = await prisma.project.findFirst({
      where: { conductorSlug: 'bespoke-abode' },
      select: { id: true },
    })
    const todo = await prisma.todo.create({
      data: {
        title: `${ABODE_REQUEST_PREFIX} [${kind}] ${title}`,
        description: [
          `Bespoke Abode ${kind} request from the in-game Request Desk.`,
          requesterTag(auth),
          theme ? `Style: ${theme}` : '',
          '',
          description,
          '',
          kind === 'item'
            ? 'Conductor: add a subject to projects/bespoke-abode/art/ITEM-REQUESTS.yaml (keep_lane, asset, abode metadata), then append a line "Ledger: <subject key>" here.'
            : 'Conductor: add a task to projects/bespoke-abode/roadmap.yaml, then append a line "Roadmap: <task id>" here.',
        ]
          .filter((line, index, all) => line || all[index - 1])
          .join('\n'),
        category: 'AGENT',
        priority,
        status: 'OPEN',
        userId: workerUserId(),
        projectId: project?.id ?? null,
        icon: 'kind-icon:home',
      },
    })
    return {
      success: true,
      data: {
        id: todo.id,
        title,
        kind,
        status: todo.status,
        createdAt: todo.createdAt.toISOString(),
        requester: (auth.user as { username?: string | null }).username ?? '',
      },
    }
  } catch (error) {
    const failure = errorHandler(error)
    event.node.res.statusCode = failure.statusCode || 500
    return { ...failure, statusCode: event.node.res.statusCode }
  }
})
