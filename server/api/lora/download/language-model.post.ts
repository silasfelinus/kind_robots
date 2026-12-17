import { randomUUID } from 'node:crypto'
import {
  createError,
  defineEventHandler,
  readBody,
  setResponseHeader,
} from 'h3'
import prisma from '../../../utils/prisma'
import { errorHandler } from '../../../utils/error'
import { requireMachineUser } from '../../../utils/authGuard'
import { parseLanguageModelManifest } from '~/utils/languageModelManifest'
import {
  languageModelLeaseWhere,
  verifyLanguageModelReceipt,
} from '~/utils/languageModelReceipt'

import {
  languageModelKey,
  languageModelResourceName,
  matchesLanguageModelResource,
} from '../../../utils/languageModelIdentity'

const leaseMs = 20 * 60_000
const maxAttempts = 3

function storedManifest(value: string | null) {
  try {
    return parseLanguageModelManifest(JSON.parse(value ?? 'null'))
  } catch {
    throw createError({ statusCode: 409, message: 'Invalid stored manifest.' })
  }
}

function leaseLost() {
  return createError({
    statusCode: 409,
    message: 'Language model lease expired or changed.',
  })
}

async function claim(capabilities: unknown) {
  if (
    !Array.isArray(capabilities) ||
    capabilities.length < 1 ||
    capabilities.length > 2 ||
    new Set(capabilities).size !== capabilities.length ||
    !capabilities.every((kind) => kind === 'ollama' || kind === 'gguf')
  ) {
    throw createError({
      statusCode: 400,
      message: 'Explicit Ollama or GGUF download capability required.',
    })
  }
  const sources: ('OLLAMA' | 'HUGGINGFACE')[] = capabilities.map((kind) =>
    kind === 'ollama' ? 'OLLAMA' : 'HUGGINGFACE',
  )
  const lane = {
    resourceType: 'LANGUAGE_MODEL' as const,
    source: { in: sources },
  }
  const staleBefore = new Date(Date.now() - leaseMs)
  await prisma.downloadRequest.updateMany({
    where: {
      ...lane,
      status: 'CLAIMED',
      claimedAt: { lt: staleBefore },
      attempts: { gte: maxAttempts },
    },
    data: {
      status: 'FAILED',
      error: 'Language model lease expired.',
      claimedAt: null,
      claimedBy: null,
    },
  })
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = await prisma.downloadRequest.findFirst({
      where: {
        ...lane,
        attempts: { lt: maxAttempts },
        OR: [
          { status: 'PENDING' },
          { status: 'CLAIMED', claimedAt: { lt: staleBefore } },
        ],
      },
      orderBy: { id: 'asc' },
    })
    if (!candidate) return null
    const manifest = storedManifest(candidate.languageModelManifest)
    if (
      candidate.languageModelKey !== languageModelKey(manifest) ||
      candidate.source !==
        (manifest.kind === 'ollama' ? 'OLLAMA' : 'HUGGINGFACE')
    ) {
      throw createError({ statusCode: 409, message: 'Invalid model identity.' })
    }
    const leaseToken = randomUUID()
    const won = await prisma.downloadRequest.updateMany({
      where: {
        ...lane,
        id: candidate.id,
        status: candidate.status,
        attempts: candidate.attempts,
        claimedAt: candidate.claimedAt,
        claimedBy: candidate.claimedBy,
      },
      data: {
        status: 'CLAIMED',
        claimedAt: new Date(),
        claimedBy: leaseToken,
        attempts: { increment: 1 },
        error: null,
      },
    })
    if (won.count === 1) return { id: candidate.id, manifest, leaseToken }
  }
  return null
}

async function complete(id: number, token: string, receipt: unknown) {
  return prisma.$transaction(async (tx) => {
    const where = languageModelLeaseWhere(id, token, new Date())
    const request = await tx.downloadRequest.findFirst({ where })
    if (!request?.languageModelKey) throw leaseLost()
    const manifest = storedManifest(request.languageModelManifest)
    if (request.languageModelKey !== languageModelKey(manifest)) {
      throw createError({ statusCode: 409, message: 'Invalid model identity.' })
    }
    let verified: ReturnType<typeof verifyLanguageModelReceipt>
    try {
      verified = verifyLanguageModelReceipt(manifest, receipt)
    } catch (error) {
      throw createError({
        statusCode: 400,
        message: error instanceof Error ? error.message : 'Invalid receipt.',
      })
    }
    const won = await tx.downloadRequest.updateMany({
      where,
      data: {
        status: 'DONE',
        claimedAt: null,
        claimedBy: null,
        error: null,
      },
    })
    if (won.count !== 1) throw leaseLost()
    const name = languageModelResourceName(request.languageModelKey)
    const description = JSON.stringify(manifest)
    let resource = await tx.resource.findUnique({ where: { name } })
    if (resource) {
      if (!matchesLanguageModelResource(resource, manifest)) {
        throw createError({
          statusCode: 409,
          message: 'Conflicting installed model Resource.',
        })
      }
    } else {
      resource = await tx.resource.create({
        data: {
          name,
          customLabel: verified.label,
          resourceType: 'LANGUAGE_MODEL',
          supportedServer: 'GENERIC',
          hash: manifest.digest,
          localPath: verified.localPath,
          description,
          userId: request.userId,
          isPublic: false,
          commercialSafe: false,
          isMature: request.isMature,
        },
      })
    }
    await tx.downloadRequest.update({
      where: { id },
      data: { resourceId: resource.id },
    })
    return { resourceId: resource.id }
  })
}

export default defineEventHandler(async (event) => {
  try {
    const auth = await requireMachineUser(event)
    if (!auth.isAdmin && !auth.isServerKey) {
      throw createError({
        statusCode: 403,
        message: 'Trusted download worker access required.',
      })
    }
    setResponseHeader(event, 'Cache-Control', 'private, no-store')
    const body = await readBody<Record<string, unknown>>(event)
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw createError({ statusCode: 400, message: 'Invalid request.' })
    }
    if (body.operation === 'claim') {
      return {
        success: true,
        data: { request: await claim(body.capabilities) },
        statusCode: 200,
      }
    }
    const id = body.id
    const token = body.leaseToken
    if (
      typeof id !== 'number' ||
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      typeof token !== 'string' ||
      !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
        token,
      )
    ) {
      throw createError({
        statusCode: 400,
        message: 'Valid download ID and lease token required.',
      })
    }
    if (body.operation === 'complete') {
      return {
        success: true,
        data: await complete(id, token, body.receipt),
        statusCode: 200,
      }
    }
    const now = new Date()
    const where = languageModelLeaseWhere(id, token, now)
    if (body.operation === 'heartbeat') {
      const renewed = await prisma.downloadRequest.updateMany({
        where,
        data: { claimedAt: now },
      })
      if (renewed.count !== 1) throw leaseLost()
    } else if (body.operation === 'fail') {
      const failed = await prisma.downloadRequest.updateMany({
        where,
        data: {
          status: 'FAILED',
          claimedAt: null,
          claimedBy: null,
          error: 'Language model download or verification failed.',
        },
      })
      if (failed.count !== 1) throw leaseLost()
    } else {
      throw createError({
        statusCode: 400,
        message: 'Unknown language model download operation.',
      })
    }
    return { success: true, statusCode: 200 }
  } catch (error) {
    const handled = errorHandler(error)
    const statusCode = handled.statusCode || 500
    event.node.res.statusCode = statusCode
    return {
      success: false,
      message: handled.message || 'Language model download operation failed.',
      statusCode,
    }
  }
})
