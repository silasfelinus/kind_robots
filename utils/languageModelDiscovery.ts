import {
  parseLanguageModelManifest,
  type LanguageModelManifest,
} from './languageModelManifest'

export type LanguageModelPick = {
  repo: string
  label: string
  blurb: string
  /** The publisher file Ferngrotto should get by default. Re-verified live. */
  recommended: string
  mature: boolean
  /** 'update': the weights stage fine, but the host engine must be upgraded to load them. */
  engine: 'ready' | 'update'
}

// Reviewed 2026-12-18 against live Hugging Face metadata: public, ungated,
// accepted license, single-file GGUFs in the repository root.
export const LANGUAGE_MODEL_PICKS: readonly LanguageModelPick[] = [
  {
    repo: 'Qwen/Qwen3-4B-GGUF',
    label: 'Qwen3 4B',
    blurb: 'Fast everyday helper. Already the benchmark baseline.',
    recommended: 'Qwen3-4B-Q4_K_M.gguf',
    mature: false,
    engine: 'ready',
  },
  {
    repo: 'Qwen/Qwen3-8B-GGUF',
    label: 'Qwen3 8B',
    blurb: 'Better writing and JSON, still quick on the 3060.',
    recommended: 'Qwen3-8B-Q4_K_M.gguf',
    mature: false,
    engine: 'ready',
  },
  {
    repo: 'unsloth/Qwen3-14B-GGUF',
    label: 'Qwen3 14B',
    blurb: 'The biggest Qwen that still fits entirely on the GPU.',
    recommended: 'Qwen3-14B-Q4_K_M.gguf',
    mature: false,
    engine: 'ready',
  },
  {
    repo: 'bartowski/Mistral-Nemo-Instruct-2407-GGUF',
    label: 'Mistral Nemo 12B',
    blurb: 'Warm storyteller voice for fiction, quests and characters.',
    recommended: 'Mistral-Nemo-Instruct-2407-Q4_K_M.gguf',
    mature: false,
    engine: 'ready',
  },
  {
    repo: 'unsloth/Inkling-2-Mini-GGUF',
    label: 'Inkling 2 Mini 26B',
    blurb: 'Thinking Machines open model. Strongest pick; splits GPU and RAM.',
    recommended: 'Inkling-2-Mini-UD-Q3_K_XL.gguf',
    mature: false,
    engine: 'update',
  },
  {
    repo: 'bartowski/Dolphin3.0-Llama3.1-8B-GGUF',
    label: 'Dolphin 3 8B',
    blurb: 'Uncensored generalist that follows the system prompt.',
    recommended: 'Dolphin3.0-Llama3.1-8B-Q4_K_M.gguf',
    mature: true,
    engine: 'ready',
  },
  {
    repo: 'bartowski/huihui-ai_Qwen3-14B-abliterated-GGUF',
    label: 'Qwen3 14B Abliterated',
    blurb: 'Qwen3 14B with refusals removed. Fits on the GPU.',
    recommended: 'huihui-ai_Qwen3-14B-abliterated-Q4_K_M.gguf',
    mature: true,
    engine: 'ready',
  },
  {
    repo: 'AtomicChat/Inkling-2-Mini-Uncensored-GGUF',
    label: 'Inkling 2 Mini Uncensored',
    blurb: 'Most-downloaded uncensored Inkling 2 Mini build.',
    recommended: 'Inkling-2-Mini-Uncensored-AD-IQ3_S.gguf',
    mature: true,
    engine: 'update',
  },
]

/** Suggestions for the free-text repository field. */
export const LANGUAGE_MODEL_REPOSITORIES = LANGUAGE_MODEL_PICKS.map(
  ({ repo, label }) => ({ repo, label }),
)

export function matureLanguageModelRepository(repo: string): boolean {
  return LANGUAGE_MODEL_PICKS.some((pick) => pick.repo === repo && pick.mature)
}

// Ferngrotto: RTX 3060 12 GiB and about 24 GB host RAM (FERNGROTTO-BASELINE.md).
const GPU_FIT_BYTES = 10 * 1024 ** 3
const SPLIT_FIT_BYTES = 18 * 1024 ** 3

export type HostFit = 'gpu' | 'split' | 'too-big'

export function languageModelHostFit(sizeBytes: number): HostFit {
  return sizeBytes <= GPU_FIT_BYTES
    ? 'gpu'
    : sizeBytes <= SPLIT_FIT_BYTES
      ? 'split'
      : 'too-big'
}

export const LANGUAGE_MODEL_LICENSES: readonly string[] = [
  'apache-2.0',
  'mit',
  'llama3',
  'llama3.1',
  'llama3.2',
]

const PIPELINES = new Set(['text-generation', 'image-text-to-text'])
const QUANTIZATION =
  /-((?:UD-|AD-)?(?:Q[2-8]_K(?:_(?:XL|L|M|S))?|Q[2-8]_[01]|IQ[1-4]_(?:XXS|XS|NL|S|M)|BF16|F16))\.gguf$/
// Projectors, draft heads, adapters and calibration files are not chat models.
const SIDECAR = /^(?:mmproj|dspark|imatrix)|lora/i

export const REVIEWED_OLLAMA_TAGS = [
  { tag: 'qwen3:4b', label: 'Qwen3 4B' },
  { tag: 'qwen3:8b', label: 'Qwen3 8B' },
  { tag: 'qwen3:1.7b', label: 'Qwen3 1.7B' },
  { tag: 'qwen3-vl:2b-instruct', label: 'Qwen3-VL 2B · Reads pictures' },
  { tag: 'qwen3-vl:4b-instruct', label: 'Qwen3-VL 4B · Reads pictures' },
  { tag: 'qwen3-vl:8b-instruct', label: 'Qwen3-VL 8B · Reads pictures' },
  { tag: 'qwen2.5:7b', label: 'Qwen2.5 7B' },
  { tag: 'mistral:7b', label: 'Mistral 7B' },
  { tag: 'dolphin3:8b', label: 'Dolphin 3 8B · Mature' },
  { tag: 'llama2-uncensored:7b', label: 'Llama 2 Uncensored 7B · Mature' },
] as const

/** Reviewed tags whose model also reads pictures. Inkling 2 Mini reads them too
 * and joins here once the home computer can run it. */
export const PICTURE_OLLAMA_TAGS: readonly string[] = [
  'qwen3-vl:2b-instruct',
  'qwen3-vl:4b-instruct',
  'qwen3-vl:8b-instruct',
]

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
    typeof model.pipeline_tag !== 'string' ||
    !PIPELINES.has(model.pipeline_tag) ||
    typeof card?.license !== 'string' ||
    !LANGUAGE_MODEL_LICENSES.includes(card.license) ||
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
    const quantization = filename.match(QUANTIZATION)?.[1]
    if (!quantization || /[/\\]/.test(filename) || SIDECAR.test(filename)) {
      continue
    }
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
