// /server/api/comfy/prompt/[promptId].get.ts
import { createError, defineEventHandler, getQuery, getRouterParam } from 'h3'
import { requireApiUser } from '../../../utils/authGuard'
import { errorHandler } from '../../../utils/error'
import { safeFetch } from '../../../utils/safeFetch'
import { resolveComfyBaseUrl } from './../utils/resolveComfyUrl'

const VALID_PROMPT_ID = /^[A-Za-z0-9._-]{1,128}$/

function findInQueue(
  list: unknown,
  id: string,
): { found: boolean; index: number } {
  if (!Array.isArray(list)) return { found: false, index: -1 }
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    if (typeof item === 'string' && item === id) {
      return { found: true, index: i }
    }
    if (Array.isArray(item) && item.includes(id)) {
      return { found: true, index: i }
    }
    if (
      item &&
      typeof item === 'object' &&
      'prompt_id' in item &&
      (item as { prompt_id?: unknown }).prompt_id === id
    ) {
      return { found: true, index: i }
    }
  }
  return { found: false, index: -1 }
}

export default defineEventHandler(async (event) => {
  const promptId = (getRouterParam(event, 'promptId') || '').trim()

  try {
    const auth = await requireApiUser(event)

    if (
      !promptId ||
      promptId === '.' ||
      promptId === '..' ||
      promptId.includes('..') ||
      !VALID_PROMPT_ID.test(promptId)
    ) {
      throw createError({ statusCode: 400, message: 'Invalid promptId.' })
    }

    const query = getQuery(event)
    const serverId = query.serverId ? Number(query.serverId) : null

    const baseUrl = await resolveComfyBaseUrl({
      serverId,
      user: auth.user,
    })

    const historyUrl = `${baseUrl}/history/${encodeURIComponent(promptId)}`

    const res = await safeFetch(
      historyUrl,
      { method: 'GET' },
      { connectTimeoutMs: 15_000 },
    )
    if (!res.ok && res.status !== 404) {
      throw createError({
        statusCode: 502,
        message: `History fetch failed with status ${res.status}`,
      })
    }

    if (res.ok) {
      const json = (await res.json()) as Record<
        string,
        {
          status?: { messages?: unknown[] }
          outputs?: Record<string, unknown>
          node_errors?: Record<string, unknown>
          meta?: Record<string, unknown>
          prompt?: unknown
        }
      >
      const entry = json?.[promptId]
      if (entry) {
        const messages = entry.status?.messages || []
        const lastEntry = messages[messages.length - 1]
        const last = Array.isArray(lastEntry) ? lastEntry[0] : undefined
        let status: 'running' | 'done' | 'error' | 'unknown' = 'unknown'
        if (last === 'execution_start') status = 'running'
        if (last === 'execution_success' || last === 'execution_cached') {
          status = 'done'
        }
        if (last === 'execution_error') status = 'error'

        return {
          success: true,
          promptId,
          status,
          stillProcessing: status === 'running',
          outputs: entry.outputs || {},
          nodeErrors: entry.node_errors || {},
          meta: entry.meta || {},
          messages,
          prompt: entry.prompt || null,
          inQueue: false,
        }
      }
    }

    const queueRes = await safeFetch(
      `${baseUrl}/queue`,
      { method: 'GET' },
      { connectTimeoutMs: 15_000 },
    )
    if (!queueRes.ok) {
      throw createError({
        statusCode: 502,
        message: `Queue fetch failed with status ${queueRes.status}`,
      })
    }
    const queueJson = (await queueRes.json()) as {
      queue_running?: unknown
      queue_pending?: unknown
    }

    const running = queueJson?.queue_running ?? []
    const pending = queueJson?.queue_pending ?? []

    const inRunning = findInQueue(running, promptId)
    if (inRunning.found) {
      return {
        success: true,
        promptId,
        status: 'running',
        stillProcessing: true,
        inQueue: true,
      }
    }

    const inPending = findInQueue(pending, promptId)
    if (inPending.found) {
      return {
        success: true,
        promptId,
        status: 'pending',
        stillProcessing: true,
        inQueue: true,
        queuePosition: inPending.index + 1,
      }
    }

    return {
      success: false,
      promptId,
      status: 'unknown',
      stillProcessing: false,
      error: 'No history entry or queue position found for this promptId',
    }
  } catch (err: unknown) {
    const handled = errorHandler(err)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      promptId,
      status: 'error',
      stillProcessing: false,
      error: handled.message || 'Unknown error',
    }
  }
})
