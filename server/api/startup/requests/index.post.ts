// /server/api/startup/requests/index.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { conductorGet, conductorPut } from '@/server/utils/conductor-github'
import { GAME_KEYS, startupFailure } from '@/server/utils/startupManager'
import { gameExperienceByKey } from '@/utils/gameExperience/registry'
import {
  LOOP_REQUEST_MAX,
  conductorProjectForGame,
} from '@/utils/startupManager'

const INBOX_PATH = 'INBOX.md'

async function postToConductorInbox(entry: string): Promise<boolean> {
  try {
    const file = await conductorGet(INBOX_PATH)
    const current =
      file?.content ??
      '# Conductor Inbox\n\nMessages from the Workspace UI, newest first.\n\n---'
    const insertAt = current.indexOf('\n---')
    const updated =
      insertAt === -1
        ? current + entry
        : current.slice(0, insertAt) + entry + current.slice(insertAt + 4)
    await conductorPut(
      INBOX_PATH,
      updated,
      'inbox: startup loop request',
      file?.sha,
    )
    return true
  } catch {
    return false
  }
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireAdminApiUser(event)
    const body = ((await readBody(event)) ?? {}) as {
      gameKey?: unknown
      note?: unknown
    }
    const gameKey = typeof body.gameKey === 'string' ? body.gameKey : ''
    const note = typeof body.note === 'string' ? body.note.trim() : ''
    if (!GAME_KEYS.has(gameKey)) {
      throw createError({ statusCode: 400, message: 'Unknown game.' })
    }
    if (!note || note.length > LOOP_REQUEST_MAX) {
      throw createError({
        statusCode: 400,
        message: `Describe the loop you want in 1 to ${LOOP_REQUEST_MAX} characters.`,
      })
    }

    const request = await prisma.startupLoopRequest.create({
      data: { gameKey, note, createdById: auth.user?.id ?? null },
    })

    const title = gameExperienceByKey(gameKey)?.title ?? gameKey
    const project = conductorProjectForGame(gameKey)
    const inboxPosted = await postToConductorInbox(
      `\n**[${request.createdAt.toISOString()}]** (startup-loop-request)\n\n` +
        `Startup Manager request #${request.id}: a new loading loop for ` +
        `${title} (Conductor project \`${project}\`). Follow that project's ` +
        `art/LOADING-LOOPS ledgers: frame A, a Kontext frame B, then A-to-B ` +
        `and B-to-A clips.\n\n> ${note.replace(/\n+/g, '\n> ')}\n\n---`,
    )

    return {
      success: true,
      data: {
        request: {
          id: request.id,
          gameKey: request.gameKey,
          note: request.note,
          status: request.status,
          createdAt: request.createdAt.toISOString(),
        },
        inboxPosted,
      },
    }
  } catch (error) {
    return startupFailure(event, error, 'Failed to save the request.')
  }
})
