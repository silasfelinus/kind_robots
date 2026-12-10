import { createHash } from 'node:crypto'
import { createError } from 'h3'
import prisma from './prisma'
import { parseLanguageModelManifest } from '~/utils/languageModelManifest'

export async function enqueueLanguageModel(value: unknown, userId: number) {
  let manifest: ReturnType<typeof parseLanguageModelManifest>
  try {
    manifest = parseLanguageModelManifest(value)
  } catch (error) {
    throw createError({
      statusCode: 400,
      message: error instanceof Error ? error.message : 'Invalid manifest.',
    })
  }
  const identity =
    manifest.kind === 'ollama' ? manifest.tag : manifest.digest
  const key = `${manifest.kind}:${createHash('sha256').update(identity).digest('hex')}`
  const serialized = JSON.stringify(manifest)
  const existing = await prisma.downloadRequest.findUnique({
    where: { languageModelKey: key },
  })
  if (existing) return reuse(existing)

  try {
    const request = await prisma.downloadRequest.create({
      data: {
        userId,
        status: 'PENDING',
        resourceType: 'LANGUAGE_MODEL',
        source: manifest.kind === 'ollama' ? 'OLLAMA' : 'HUGGINGFACE',
        label: manifest.kind === 'ollama' ? manifest.tag : manifest.filename,
        fileName: manifest.kind === 'gguf' ? manifest.filename : null,
        languageModelKey: key,
        languageModelManifest: serialized,
      },
    })
    return { request, reused: false }
  } catch (error) {
    if (
      !error ||
      typeof error !== 'object' ||
      !('code' in error) ||
      error.code !== 'P2002'
    ) {
      throw error
    }
    const winner = await prisma.downloadRequest.findUnique({
      where: { languageModelKey: key },
    })
    if (!winner) throw error
    return reuse(winner)
  }

  function reuse(request: NonNullable<typeof existing>) {
    if (
      request.resourceType !== 'LANGUAGE_MODEL' ||
      request.languageModelManifest !== serialized
    ) {
      throw createError({
        statusCode: 409,
        message: 'A conflicting manifest already exists for this model.',
      })
    }
    return { request, reused: true }
  }
}
