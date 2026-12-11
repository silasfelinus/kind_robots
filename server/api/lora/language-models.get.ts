import {
  createError,
  defineEventHandler,
  getQuery,
  setResponseHeader,
} from 'h3'
import prisma from '../../utils/prisma'
import { requireAdminApiUser } from '../../utils/authGuard'
import { errorHandler } from '../../utils/error'
import {
  discoverGgufManifests,
  languageModelRepository,
} from '~/utils/languageModelDiscovery'
import {
  languageModelKey,
  languageModelResourceName,
  matchesLanguageModelResource,
} from '../../utils/languageModelIdentity'

const MAX_METADATA_BYTES = 2 * 1024 * 1024

async function fetchPublisherMetadata(repo: string): Promise<unknown> {
  const path = repo.split('/').map(encodeURIComponent).join('/')
  const response = await fetch(
    `https://huggingface.co/api/models/${path}?blobs=true`,
    {
      redirect: 'error',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    },
  )
  if (!response.ok || !response.body) {
    throw new Error('Publisher metadata unavailable.')
  }
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  let result = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > MAX_METADATA_BYTES) {
        throw new Error('Publisher metadata exceeds the response limit.')
      }
      result += decoder.decode(value, { stream: true })
    }
    result += decoder.decode()
    return JSON.parse(result)
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    let repo: string
    try {
      repo = languageModelRepository(getQuery(event).repo)
    } catch {
      throw createError({
        statusCode: 400,
        message: 'Select a supported language model repository.',
      })
    }
    let manifests: ReturnType<typeof discoverGgufManifests>
    try {
      manifests = discoverGgufManifests(
        repo,
        await fetchPublisherMetadata(repo),
      )
    } catch {
      throw createError({
        statusCode: 502,
        message: 'Could not verify publisher model metadata.',
      })
    }
    const keys = manifests.map(languageModelKey)
    const [resources, requests] = await Promise.all([
      prisma.resource.findMany({
        where: { name: { in: keys.map(languageModelResourceName) } },
        select: {
          id: true,
          name: true,
          resourceType: true,
          hash: true,
          description: true,
          localPath: true,
          isPublic: true,
          isActive: true,
        },
      }),
      prisma.downloadRequest.findMany({
        where: { languageModelKey: { in: keys } },
        select: {
          id: true,
          languageModelKey: true,
          languageModelManifest: true,
          status: true,
        },
      }),
    ])
    const cards = manifests.map((manifest) => {
      const key = languageModelKey(manifest)
      const resource = resources.find(
        (row) => row.name === languageModelResourceName(key),
      )
      const request = requests.find((row) => row.languageModelKey === key)
      const conflict =
        (resource && !matchesLanguageModelResource(resource, manifest)) ||
        (request &&
          request.languageModelManifest !== JSON.stringify(manifest))
      const status = conflict
        ? 'conflict'
        : resource
          ? 'registered'
          : request?.status === 'FAILED'
            ? 'failed'
            : request?.status === 'DONE'
              ? 'conflict'
              : request
                ? 'queued'
                : 'available'
      return {
        key,
        manifest,
        status,
        resourceId: resource && !conflict ? resource.id : null,
        requestId: request?.id ?? null,
      }
    })
    return { success: true, data: { cards }, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    event.node.res.statusCode = handled.statusCode || 500
    return {
      success: false,
      message: handled.message || 'Language model discovery failed.',
      statusCode: event.node.res.statusCode,
    }
  }
})
