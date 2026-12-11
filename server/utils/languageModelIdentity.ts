import { createHash } from 'node:crypto'
import type { LanguageModelManifest } from '../../utils/languageModelManifest'

export function languageModelKey(manifest: LanguageModelManifest) {
  const identity = manifest.kind === 'ollama' ? manifest.tag : manifest.digest
  return `${manifest.kind}:${createHash('sha256').update(identity).digest('hex')}`
}

export function languageModelResourceName(key: string) {
  return `language-model:${key}`
}

export function matchesLanguageModelResource(
  resource: {
    resourceType: string
    hash: string | null
    localPath: string | null
    description: string | null
    isPublic: boolean
    isActive: boolean
  },
  manifest: LanguageModelManifest,
) {
  const localPath =
    manifest.kind === 'gguf'
      ? `D:/language-models/gguf/${manifest.digest}.gguf`
      : null
  return (
    resource.resourceType === 'LANGUAGE_MODEL' &&
    resource.hash === manifest.digest &&
    resource.localPath === localPath &&
    resource.description === JSON.stringify(manifest) &&
    !resource.isPublic &&
    resource.isActive
  )
}
