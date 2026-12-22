import prisma from './prisma'
import { verifiedTextModels } from './textJobConsole'
import {
  languageModelKey,
  languageModelResourceName,
  matchesLanguageModelResource,
} from './languageModelIdentity'
import { parseLanguageModelManifest } from '@/utils/languageModelManifest'
import { chatModelChoices } from '@/utils/serendipityChatPreset'

export async function serendipityChatModels(eligible: boolean) {
  const rows = await prisma.resource.findMany({
    where: {
      resourceType: 'LANGUAGE_MODEL',
      isActive: true,
      isPublic: false,
      name: { startsWith: 'language-model:' },
      ...(!eligible ? { isMature: false } : {}),
    },
    select: {
      id: true,
      name: true,
      resourceType: true,
      description: true,
      isActive: true,
      isPublic: true,
      isMature: true,
      hash: true,
      localPath: true,
    },
    take: 201,
  })
  if (rows.length > 200)
    return { standard: null, ...(eligible ? { mature: null } : {}) }
  const verified = rows.filter((row) => {
    if (!row.description) return false
    try {
      const manifest = parseLanguageModelManifest(JSON.parse(row.description))
      return (
        row.name === languageModelResourceName(languageModelKey(manifest)) &&
        matchesLanguageModelResource(row, manifest)
      )
    } catch {
      return false
    }
  })
  const models = verifiedTextModels(verified).map((model) => ({
    ...model,
    isMature:
      verified.find((row) => row.id === model.resourceId)?.isMature === true,
  }))
  return chatModelChoices(
    models,
    eligible,
    [
      process.env.SERENDIPITY_STANDARD_MODEL?.trim(),
      process.env.TEXT_JOB_DEFAULT_OLLAMA_MODEL?.trim(),
      'qwen3:8b',
      'qwen3:4b',
    ],
    process.env.SERENDIPITY_MATURE_MODEL?.trim() || undefined,
  )
}
