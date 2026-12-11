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
] as const

export function languageModelRepository(value: unknown): string {
  const entry = LANGUAGE_MODEL_REPOSITORIES.find((item) => item.repo === value)
  if (!entry) throw new Error('Select a supported language model repository.')
  return entry.repo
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
