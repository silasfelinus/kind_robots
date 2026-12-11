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

import {
  parseReviewedOllamaManifest,
  reviewedOllamaEntry,
} from '../../utils/ollamaRegistryDiscovery'

const MAX_METADATA_BYTES = 2 * 1024 * 1024

async function fetchMetadata(url: string, accept: string) {
  const response = await fetch(url, {
    redirect: 'error',
    headers: { accept },
    signal: AbortSignal.timeout(12_000),
  })
  if (!response.ok || !response.body) {
    throw new Error('Publisher metadata unavailable.')
  }
  const reader = response.body.getReader()
  let bytes = 0
  const chunks: Uint8Array[] = []
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > MAX_METADATA_BYTES) {
        throw new Error('Publisher metadata exceeds the response limit.')
      }
      chunks.push(value)
    }
    return {
      raw: Buffer.concat(chunks),
      digest: response.headers.get('docker-content-digest'),
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

async function fetchPublisherMetadata(repo: string) {
  const path = repo.split('/').map(encodeURIComponent).join('/')
  const response = await fetchMetadata(
    `https://huggingface.co/api/models/${path}?blobs=true`,
    'application/json',
  )
  return JSON.parse(response.raw.toString('utf8'))
}

async function fetchOllamaManifest(tag: string) {
  const entry = reviewedOllamaEntry(tag)
  const [name, version] = entry.tag.split(':')
  const response = await fetchMetadata(
    `https://registry.ollama.ai/v2/library/${name}/manifests/${version}`,
    'application/vnd.docker.distribution.manifest.v2+json',
  )
  return parseReviewedOllamaManifest(entry, response.raw, response.digest)
}

export default defineEventHandler(async (event) => {
  try {
    await requireAdminApiUser(event)
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const query = getQuery(event)
    let manifests: ReturnType<typeof discoverGgufManifests>
    if (query.tag !== undefined) {
      let tag: string
      try {
        if (query.repo !== undefined) throw new Error('Choose one source.')
        tag = reviewedOllamaEntry(query.tag).tag
      } catch {
        throw createError({
          statusCode: 400,
          message: 'Select a reviewed official Ollama tag.',
        })
      }
      try {
        manifests = [await fetchOllamaManifest(tag)]
      } catch {
        throw createError({
          statusCode: 502,
          message:
            'Ollama registry metadata unavailable or revision requires review.',
        })
      }
    } else {
      let repo: string
      try {
        repo = languageModelRepository(query.repo)
      } catch {
        throw createError({
          statusCode: 400,
          message: 'Select a supported language model repository.',
        })
      }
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
        (request && request.languageModelManifest !== JSON.stringify(manifest))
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
