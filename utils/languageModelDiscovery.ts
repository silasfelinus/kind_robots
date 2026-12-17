import {
  parseLanguageModelManifest,
  type LanguageModelManifest,
} from './languageModelManifest'

export const LANGUAGE_MODEL_REPOSITORIES = [
  { repo: 'Qwen/Qwen3-4B-GGUF', label: 'Qwen3 4B' },
  { repo: 'Qwen/Qwen3-8B-GGUF', label: 'Qwen3 8B' },
] as const

export const REVIEWED_OLLAMA_TAGS = [
  { tag: 'qwen3:4b', label: 'Qwen3 4B' },
  { tag: 'qwen3:8b', label: 'Qwen3 8B' },
  { tag: 'qwen3:1.7b', label: 'Qwen3 1.7B' },
  { tag: 'qwen2.5:7b', label: 'Qwen2.5 7B' },
  { tag: 'mistral:7b', label: 'Mistral 7B' },
  { tag: 'dolphin3:8b', label: 'Dolphin 3 8B · Mature' },
  { tag: 'llama2-uncensored:7b', label: 'Llama 2 Uncensored 7B · Mature' },
] as const

export function reviewedMatureOllamaTag(tag: string): boolean {
  return tag === 'dolphin3:8b' || tag === 'llama2-uncensored:7b'
}

export function languageModelRepository(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,199}\/[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/.test(
      value,
    )
  ) {
    throw new Error('Enter a Hugging Face publisher/model repository.')
  }
  return value
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

/** Accept only public publisher GGUF files with immutable revision/LFS metadata.
 * Quantization is the publisher's filename declaration, not a binary inspection.
 */
export function discoverGgufManifests(
  repoValue: unknown,
  payload: unknown,
): LanguageModelManifest[] {
  const repo = languageModelRepository(repoValue)
  const model = record(payload)
  const card = record(model?.cardData)
  if (
    !model ||
    model.id !== repo ||
    model.private !== false ||
    model.gated !== false ||
    model.disabled !== false ||
    model.pipeline_tag !== 'text-generation' ||
    card?.license !== 'apache-2.0' ||
    typeof model.sha !== 'string' ||
    !/^[a-f0-9]{40}$/.test(model.sha) ||
    !Array.isArray(model.siblings)
  ) {
    throw new Error('Publisher metadata is incomplete or not supported.')
  }

  const entries: LanguageModelManifest[] = []
  const names = new Set<string>()
  for (const value of model.siblings) {
    const file = record(value)
    const filename = file?.rfilename
    if (typeof filename !== 'string') continue
    const quantization = filename.match(
      /-(Q[2-8]_(?:K_[SML]|K|[01])|BF16|F16)\.gguf$/,
    )?.[1]
    if (!quantization || /[/\\]/.test(filename)) continue
    const lfs = record(file?.lfs)
    if (!lfs || file?.size !== lfs.size) continue
    try {
      const manifest = parseLanguageModelManifest({
        kind: 'gguf',
        repo,
        revision: model.sha,
        filename,
        digest: lfs.sha256,
        sizeBytes: lfs.size,
        licenseId: card.license,
        quantization,
      })
      if (names.has(filename)) {
        throw new Error('Duplicate publisher file metadata.')
      }
      names.add(filename)
      entries.push(manifest)
    } catch {
      // Unsupported/malformed rows never become downloadable candidates.
      continue
    }
  }
  return entries.sort((a, b) => a.sizeBytes - b.sizeBytes)
}
