import { createError } from 'h3'
import prisma from './prisma'
import {
  matureLanguageModelRepository,
  reviewedMatureOllamaTag,
} from '~/utils/languageModelDiscovery'
import { parseLanguageModelManifest } from '~/utils/languageModelManifest'
import {
  languageModelKey,
  languageModelResourceName,
  matchesLanguageModelResource,
} from './languageModelIdentity'

const requestFields = {
  id: true,
  status: true,
  resourceType: true,
  languageModelManifest: true,
  resourceId: true,
  label: true,
  source: true,
  isMature: true,
} as const

export async function enqueueLanguageModel(
  value: unknown,
  userId: number,
  isMature?: boolean,
) {
  let manifest: ReturnType<typeof parseLanguageModelManifest>
  try {
    manifest = parseLanguageModelManifest(value)
  } catch (error) {
    throw createError({
      statusCode: 400,
      message: error instanceof Error ? error.message : 'Invalid manifest.',
    })
  }
  if (
    manifest.kind === 'ollama'
      ? reviewedMatureOllamaTag(manifest.tag)
      : matureLanguageModelRepository(manifest.repo)
  ) {
    isMature = true
  }
  const key = languageModelKey(manifest)
  const serialized = JSON.stringify(manifest)
  const name = languageModelResourceName(key)

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const existing = await tx.downloadRequest.findUnique({
            where: { languageModelKey: key },
            select: requestFields,
          })
          if (
            existing &&
            (existing.resourceType !== 'LANGUAGE_MODEL' ||
              existing.languageModelManifest !== serialized)
          ) {
            throw createError({
              statusCode: 409,
              message: 'A conflicting manifest already exists for this model.',
            })
          }

          const owned = await tx.resource.findUnique({ where: { name } })
          if (owned) {
            if (isMature !== undefined && owned.isMature !== isMature) {
              throw createError({
                statusCode: 409,
                message:
                  'This model is registered with a different maturity tag.',
              })
            }
            if (!matchesLanguageModelResource(owned, manifest)) {
              throw createError({
                statusCode: 409,
                message: 'Conflicting installed model Resource.',
              })
            }
            return {
              request: null,
              reused: true,
              alreadyOwned: true,
              resourceId: owned.id,
            }
          }

          if (existing) {
            if (isMature !== undefined && existing.isMature !== isMature) {
              throw createError({
                statusCode: 409,
                message: 'This download already has a different maturity tag.',
              })
            }
            if (existing.status === 'DONE') {
              throw createError({
                statusCode: 409,
                message:
                  'Completed download has no matching Resource. Clear its history before requesting verification again.',
              })
            }
            return {
              request: existing,
              reused: true,
              alreadyOwned: false,
              resourceId: null,
            }
          }

          const request = await tx.downloadRequest.create({
            data: {
              userId,
              status: 'PENDING',
              resourceType: 'LANGUAGE_MODEL',
              source: manifest.kind === 'ollama' ? 'OLLAMA' : 'HUGGINGFACE',
              label:
                manifest.kind === 'ollama' ? manifest.tag : manifest.filename,
              fileName: manifest.kind === 'gguf' ? manifest.filename : null,
              languageModelKey: key,
              languageModelManifest: serialized,
              isMature: isMature ?? false,
            },
            select: requestFields,
          })
          return {
            request,
            reused: false,
            alreadyOwned: false,
            resourceId: null,
          }
        },
        { isolationLevel: 'Serializable' },
      )
    } catch (error) {
      if (
        !error ||
        typeof error !== 'object' ||
        !('code' in error) ||
        (error.code !== 'P2002' && error.code !== 'P2034') ||
        attempt === 2
      ) {
        throw error
      }
    }
  }

  throw createError({
    statusCode: 409,
    message: 'Download queue changed; retry shortly.',
  })
}
