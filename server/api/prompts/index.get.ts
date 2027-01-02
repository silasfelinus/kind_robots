// /server/api/prompts/index.get.ts
import { defineEventHandler, getQuery } from 'h3'
import { errorHandler } from '../../utils/error'
import prisma from '../../utils/prisma'
import { getOptionalApiUser } from '@/server/utils/authGuard'
import { visibilityWhere } from '@/server/utils/contentAccess'

type PromptListQuery = {
  take?: string | string[]
  skip?: string | string[]
}

const DEFAULT_PROMPT_TAKE = 100
const MAX_PROMPT_TAKE = 250
const MAX_PROMPT_SKIP = 100_000

function parseBoundedInt(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  const raw = Array.isArray(value) ? value[0] : value
  if (raw === undefined || raw === null || raw === '') return fallback
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < min) return fallback
  return Math.min(parsed, max)
}

export default defineEventHandler(async (event) => {
  try {
    const query = getQuery<PromptListQuery>(event)
    const take = parseBoundedInt(
      query.take,
      DEFAULT_PROMPT_TAKE,
      1,
      MAX_PROMPT_TAKE,
    )
    const skip = parseBoundedInt(query.skip, 0, 0, MAX_PROMPT_SKIP)

    const auth = await getOptionalApiUser(event)
    const data = await prisma.prompt.findMany({
      where: await visibilityWhere(
        auth?.user,
        { isPublic: true, isMature: true },
        auth?.isAdmin,
      ),
      orderBy: { id: 'desc' },
      take,
      skip,
    })

    return {
      success: true,
      data,
      meta: { take, skip },
      message: 'Prompts fetched successfully.',
    }
  } catch (error: unknown) {
    const { message, statusCode } = errorHandler(error)
    console.error(`Failed to fetch prompts: ${message}`)
    event.node.res.statusCode = statusCode || 500
    return {
      success: false,
      message: `Failed to fetch prompts: ${message}`,
      statusCode: statusCode || 500,
    }
  }
})
