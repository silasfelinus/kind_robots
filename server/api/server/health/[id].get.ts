// /server/api/server/health/[id].get.ts
import { Buffer } from 'node:buffer'
import { createError, defineEventHandler, getRouterParam } from 'h3'
import { errorHandler } from './../../../utils/error'
import { safeFetch } from './../../../utils/safeFetch'
import {
  buildServerAuthHeaders,
  buildServerHealthUrl,
  canReadServer,
  getOptionalAuthUser,
  parseId,
  readServerById,
  recordServerHealthCheck,
} from './../../../utils/serverApi'

const MAX_HEALTH_BODY_BYTES = 64 * 1024

type HealthReport = {
  ok: boolean
  status: number
  statusText: string
  latencyMs: number
  responseBody: unknown
  message: string
}

async function readHealthBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') || ''

  try {
    let text = ''
    if (response.body) {
      const reader = response.body.getReader()
      const chunks: Uint8Array[] = []
      let total = 0
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          const remaining = MAX_HEALTH_BODY_BYTES - total
          if (remaining <= 0) {
            await reader.cancel().catch(() => {})
            break
          }
          const slice =
            value.byteLength > remaining
              ? value.subarray(0, remaining)
              : value
          chunks.push(slice)
          total += slice.byteLength
          if (total >= MAX_HEALTH_BODY_BYTES) {
            await reader.cancel().catch(() => {})
            break
          }
        }
      } finally {
        reader.releaseLock()
      }
      text = Buffer.concat(chunks).toString('utf8')
    } else {
      text = (await response.text()).slice(0, MAX_HEALTH_BODY_BYTES)
    }

    if (contentType.includes('application/json')) {
      try {
        return JSON.parse(text)
      } catch {
        return text
      }
    }

    return text
  } catch {
    return null
  }
}

function shouldRunHealthCheckInBrowser(accessMode: string): boolean {
  return (
    accessMode === 'BROWSER' ||
    accessMode === 'TAILSCALE' ||
    accessMode === 'LOCAL'
  )
}

function isPrivateNetworkUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    const hostname = parsed.hostname.toLowerCase()

    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostname) ||
      hostname.endsWith('.local')
    )
  } catch {
    return false
  }
}

export default defineEventHandler(async (event) => {
  try {
    const id = parseId(getRouterParam(event, 'id'))
    const user = await getOptionalAuthUser(event)
    const server = await readServerById(id)

    if (!canReadServer(server, user)) {
      throw createError({
        statusCode: 403,
        message: 'You do not have permission to test this server.',
      })
    }

    const healthUrl = buildServerHealthUrl(server)
    const runLocation = shouldRunHealthCheckInBrowser(server.accessMode)
      ? 'browser'
      : 'server'

    if (runLocation === 'browser') {
      event.node.res.statusCode = 202

      return {
        success: true,
        message:
          'This server should be tested from the browser because it uses browser, local, or Tailscale access.',
        data: {
          id: server.id,
          title: server.title,
          healthUrl,
          accessMode: server.accessMode,
          runLocation,
          requiresClientSideCheck: true,
          isPrivateNetwork: isPrivateNetworkUrl(healthUrl),
          allowBrowserRequests: true,
        },
        statusCode: 202,
      }
    }

    const startedAt = Date.now()

    const response = await safeFetch(
      healthUrl,
      {
        method: 'GET',
        headers: buildServerAuthHeaders(server),
      },
      { connectTimeoutMs: 15_000 },
    )

    const responseBody = await readHealthBody(response)

    const report: HealthReport = {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      latencyMs: Date.now() - startedAt,
      responseBody,
      message: response.ok
        ? 'Server health check succeeded.'
        : `Health endpoint returned HTTP ${response.status}.`,
    }

    await recordServerHealthCheck({
      serverId: id,
      ok: response.ok,
      latencyMs: report.latencyMs,
      source: 'server',
      note: response.ok ? null : report.message,
    })

    event.node.res.statusCode = response.ok ? 200 : 502

    return {
      success: response.ok,
      message: report.message,
      data: {
        id: server.id,
        title: server.title,
        healthUrl,
        accessMode: server.accessMode,
        ok: report.ok,
        status: report.status,
        statusText: report.statusText,
        latencyMs: report.latencyMs,
        responseBody: report.responseBody,
        runLocation,
      },
      statusCode: response.ok ? 200 : 502,
    }
  } catch (error) {
    const handledError = errorHandler(error)
    event.node.res.statusCode = handledError.statusCode || 500

    return {
      success: false,
      message: handledError.message || 'Failed to test server health.',
      statusCode: handledError.statusCode || 500,
    }
  }
})
