// /server/api/projects/index.get.ts
import {
  createError,
  defineEventHandler,
  getHeader,
  getQuery,
  setHeader,
} from 'h3'
import type {
  Prisma,
  ProjectPriority,
  ProjectStatus,
} from '~/prisma/generated/prisma/client'
import prisma from '~/server/utils/prisma'
import { errorHandler } from '~/server/utils/error'
import { validateApiKey } from '~/server/utils/validateKey'
import { requireAdminApiUser } from '~/server/utils/authGuard'
import { projectInclude, projectPriorities, projectStatuses } from './index'
import { userIsAdmin } from '../../utils/authUser'
import {
  viewerShowsMature,
  type MaturityUser,
} from '~/server/utils/contentAccess'

type ProjectListQuery = {
  take?: string
  spatialAudit?: string
  spatialSnapshot?: string
  skip?: string
  includeMature?: string
  includeInactive?: string
  mine?: string
  search?: string
  status?: string
  priority?: string
  channelKey?: string
}

function numberParam(value: unknown, fallback: number, max: number): number {
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 0) return fallback
  return Math.min(parsed, max)
}

function booleanParam(value: unknown): boolean {
  return value === true || value === 'true' || value === '1'
}

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery<ProjectListQuery>(event)
    const spatialAudit = booleanParam(query.spatialAudit)
    if (spatialAudit) setHeader(event, 'Cache-Control', 'private, no-store')
    const authorization = getHeader(event, 'authorization')
    let userId: number | null = null
    let isAdmin = false
    let isJwt = false
    let viewer: MaturityUser | undefined

    if (spatialAudit) {
      // Use the full server-side user, including persisted maturity consent.
      // The ordinary lightweight API-key resolver does not load that field.
      const auth = await requireAdminApiUser(event)
      userId = auth.user.id
      isAdmin = auth.isAdmin
      isJwt = auth.kind === 'jwt'
      viewer = auth.user
    } else if (authorization?.startsWith('Bearer ')) {
      try {
        const auth = await validateApiKey(event)
        if (auth.isValid && auth.user) {
          userId = auth.user.id
          isAdmin = userIsAdmin(auth.user)
          isJwt = auth.kind === 'jwt'
          viewer = auth.user
        }
      } catch {
        userId = null
        isAdmin = false
      }
    }

    // The ordinary list intentionally permits anonymous fallback. An audit
    // must never accept that narrower list as a complete administrator capture.
    if (spatialAudit && (!userId || !isAdmin || !isJwt)) {
      throw createError({
        statusCode: userId ? 403 : 401,
        message: 'A signed-in administrator is required for spatial audit.',
      })
    }

    const and: Prisma.ProjectWhereInput[] = []
    const includeInactive = booleanParam(query.includeInactive)
    /*
     * The account decides; the parameter may only NARROW. Silas, 2026-09-18:
     * "if something is mature but public, it should still only be seen by a
     * logged in user that has chosen mature true. there shouldn't be an option
     * for this to bleed." So an opted-in adult gets mature rows without asking,
     * `?includeMature=true` buys nothing the account does not already allow,
     * and `=false` still lets a surface opt out.
     *
     * Any admin bypass went with it: being an admin is not being an adult.
     */
    const showMature = viewerShowsMature(
      viewer,
      typeof query.includeMature === 'undefined'
        ? undefined
        : booleanParam(query.includeMature),
    )
    if (spatialAudit && booleanParam(query.spatialSnapshot)) {
      const projects = await prisma.project.findMany({
        where: {
          isActive: true,
          ...(showMature ? {} : { isMature: false }),
        },
        select: {
          id: true,
          title: true,
          channelKey: true,
          tabKey: true,
          liveUrl: true,
          isActive: true,
          isPublic: true,
          isMature: true,
          status: true,
        },
        orderBy: { id: 'asc' },
        take: 10001,
      })
      if (projects.length > 10000) {
        throw createError({
          statusCode: 409,
          message: 'Project inventory snapshot exceeds the audit limit.',
        })
      }
      event.node.res.statusCode = 200
      return {
        success: true,
        message: 'Project inventory snapshot fetched successfully.',
        data: projects,
        meta: {
          actorId: userId,
          showMature,
          snapshot: true,
          count: projects.length,
        },
        statusCode: 200,
      }
    }

    const mine = booleanParam(query.mine)
    const search = typeof query.search === 'string' ? query.search.trim() : ''
    const status = projectStatuses.has(query.status as ProjectStatus)
      ? (query.status as ProjectStatus)
      : undefined
    const priority = projectPriorities.has(query.priority as ProjectPriority)
      ? (query.priority as ProjectPriority)
      : undefined

    if (!includeInactive) and.push({ isActive: true })
    if (!showMature) and.push({ isMature: false })

    if (mine) {
      and.push(userId ? { userId } : { id: -1 })
    } else if (!isAdmin) {
      and.push(
        userId ? { OR: [{ isPublic: true }, { userId }] } : { isPublic: true },
      )
    }

    if (status) and.push({ status })
    if (priority) and.push({ priority })
    if (query.channelKey) and.push({ channelKey: query.channelKey })
    if (search) {
      and.push({
        OR: [
          { title: { contains: search } },
          { slug: { contains: search } },
          { conductorSlug: { contains: search } },
          { description: { contains: search } },
        ],
      })
    }

    const take = numberParam(query.take, 100, 250)
    const skip = numberParam(query.skip, 0, 100000)
    const projects = await prisma.project.findMany({
      where: and.length ? { AND: and } : undefined,
      include: projectInclude,
      orderBy: spatialAudit
        ? [{ id: 'asc' }]
        : [{ priority: 'desc' }, { updatedAt: 'desc' }, { title: 'asc' }],
      take,
      skip,
    })

    event.node.res.statusCode = 200
    return {
      success: true,
      message: 'Projects fetched successfully.',
      data: projects,
      ...(spatialAudit
        ? { meta: { actorId: userId, showMature, take, skip } }
        : {}),
      statusCode: 200,
    }
  } catch (error: unknown) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode ?? 500
    event.node.res.statusCode = statusCode
    return { ...handled, statusCode }
  }
})
