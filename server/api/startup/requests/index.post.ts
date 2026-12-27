// /server/api/startup/requests/index.post.ts
import { createError, defineEventHandler, readBody } from 'h3'
import prisma from '@/server/utils/prisma'
import { requireAdminApiUser } from '@/server/utils/authGuard'
import { GAME_KEYS, startupFailure } from '@/server/utils/startupManager'
import { gameExperienceByKey } from '@/utils/gameExperience/registry'
import {
  LOOP_REQUEST_ANY,
  LOOP_REQUEST_MAX,
  conductorProjectForGame,
  loopLedgerPrefix,
} from '@/utils/startupManager'

/*
 * Same path as the Superfamous and Slime City reviews: Conductor's
 * fetch_todos.py reads the bootstrap account's open AGENT todos first.
 */
async function queueAgentTodo(
  title: string,
  description: string,
): Promise<boolean> {
  try {
    const owner = await prisma.user.findUnique({
      where: { id: 1 },
      select: { id: true, isActive: true },
    })
    if (!owner?.isActive) return false
    await prisma.todo.create({
      data: {
        title: title.slice(0, 512),
        description,
        userId: owner.id,
        category: 'AGENT',
        priority: 'NORMAL',
        status: 'OPEN',
      },
    })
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
    const note =
      (typeof body.note === 'string' ? body.note.trim() : '') ||
      LOOP_REQUEST_ANY
    if (!GAME_KEYS.has(gameKey)) {
      throw createError({ statusCode: 400, message: 'Unknown game.' })
    }
    if (note.length > LOOP_REQUEST_MAX) {
      throw createError({
        statusCode: 400,
        message: `Keep the request under ${LOOP_REQUEST_MAX} characters.`,
      })
    }

    const request = await prisma.startupLoopRequest.create({
      data: { gameKey, note, createdById: auth.user?.id ?? null },
    })

    const title = gameExperienceByKey(gameKey)?.title ?? gameKey
    const project = conductorProjectForGame(gameKey)
    const agentQueued = await queueAgentTodo(
      `New loading loop for ${title}`,
      `Startup Manager request #${request.id}, Conductor project \`${project}\`.\n\n` +
        `${note}\n\n` +
        `Read projects/${project}/DESIGN-BRIEF.md and the project's art first so the scene is on model. ` +
        `Add it to projects/${project}/art/${loopLedgerPrefix(gameKey)}-*.yaml the way the other games do: ` +
        `frame A, a Kontext frame B, then A-to-B and B-to-A clips keyed <scene>-a-to-b and <scene>-b-to-a. ` +
        `It shows up for review in the Startup Manager once both clips are DONE.`,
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
        agentQueued,
      },
    }
  } catch (error) {
    return startupFailure(event, error, 'Failed to save the request.')
  }
})
