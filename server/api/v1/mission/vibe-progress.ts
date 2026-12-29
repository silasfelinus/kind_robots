import {
  createError,
  defineEventHandler,
  getMethod,
  readBody,
  setResponseHeaders,
} from 'h3'
import { requireOwnSignIn } from '~/server/utils/forumRooms'
import { readAccountSave, writeAccountSave } from '~/server/utils/gameSaves'
import prisma from '~/server/utils/prisma'
import {
  malariaStage,
  malariaUnlockedStage,
} from '~/utils/malariaProgressRules'

const saveKey = 'rainbow-malaria-progress-v1'

function decode(payload: string | undefined): string[] {
  if (!payload) return []
  const data: unknown = JSON.parse(payload)
  if (!Array.isArray(data))
    throw new Error('Unexpected Malaria progress payload')
  return [
    ...new Set(
      data.filter(
        (slug): slug is string =>
          typeof slug === 'string' && malariaStage(slug) >= 0,
      ),
    ),
  ]
}

export default defineEventHandler(async (event) => {
  setResponseHeaders(event, {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex',
  })
  const { user } = await requireOwnSignIn(event)
  if (user.isGuest || user.id === 10)
    throw createError({
      statusCode: 401,
      message: 'Sign in to save pitch visits.',
    })
  const method = getMethod(event)
  if (method === 'GET') {
    const row = await readAccountSave(
      prisma.arcadeCabinetSave,
      user.id,
      saveKey,
    )
    return { success: true, data: { visited: decode(row?.payload) } }
  }
  if (method !== 'POST')
    throw createError({ statusCode: 405, message: 'Method not allowed.' })
  const body = await readBody<{ slug?: unknown }>(event)
  const slug = body?.slug
  if (
    typeof slug !== 'string' ||
    !body ||
    Object.keys(body).length !== 1 ||
    malariaStage(slug) < 0
  ) {
    throw createError({ statusCode: 400, message: 'Choose a Malaria pitch.' })
  }
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await readAccountSave(
      prisma.arcadeCabinetSave,
      user.id,
      saveKey,
    )
    const visited = decode(row?.payload)
    if (malariaStage(slug) > malariaUnlockedStage(visited))
      throw createError({
        statusCode: 403,
        message: 'Finish the previous stage first.',
      })
    if (visited.includes(slug)) return { success: true, data: { visited } }
    const updated = [...visited, slug]
    const written = await writeAccountSave(
      prisma.arcadeCabinetSave,
      user.id,
      saveKey,
      JSON.stringify(updated),
      row?.revision ?? null,
    )
    if (written.ok) return { success: true, data: { visited: updated } }
  }
  throw createError({
    statusCode: 409,
    message: 'Progress changed on another device. Please try again.',
  })
})
