// /server/utils/textJobConsole.ts
//
// Pure helpers for the admin text lane (text-generation/t-018): model choices from verified language-model Resources, and the GPU status
// report a local scheduler attaches to its `summary` poll. No Prisma, no
// network, so the contract test can pin every rule.
import { parseLanguageModelManifest } from '../../utils/languageModelManifest'

export type VerifiedTextModel = {
  resourceId: number
  provider: 'ollama' | 'comfy'
  model: string
  label: string
  quantization: string
  sizeBytes: number
  /** Whether the live shared scheduler serves this provider (t-015/t-017:
   * Ollama is the default engine; comfy text is the alternate adapter). */
  served: boolean
}

type ResourceRow = {
  id: number
  name: string
  resourceType: string
  description: string | null
  isActive: boolean
  isPublic: boolean
}

/** Model choices come only from active, private LANGUAGE_MODEL Resources
 * registered by the verified ingest path (t-013/t-014). Anything else is
 * dropped, never guessed. */
export function verifiedTextModels(
  rows: readonly ResourceRow[],
): VerifiedTextModel[] {
  const models: VerifiedTextModel[] = []
  for (const row of rows) {
    if (
      row.resourceType !== 'LANGUAGE_MODEL' ||
      !row.isActive ||
      row.isPublic ||
      !row.name.startsWith('language-model:') ||
      !row.description
    ) {
      continue
    }
    let manifest: ReturnType<typeof parseLanguageModelManifest>
    try {
      manifest = parseLanguageModelManifest(JSON.parse(row.description))
    } catch {
      continue
    }
    if (manifest.kind === 'ollama') {
      models.push({
        resourceId: row.id,
        provider: 'ollama',
        model: manifest.tag,
        label: manifest.tag,
        quantization: manifest.quantization,
        sizeBytes: manifest.sizeBytes,
        served: true,
      })
    } else {
      models.push({
        resourceId: row.id,
        provider: 'comfy',
        model: `${manifest.digest}.gguf`,
        label: `${manifest.repo}/${manifest.filename}`,
        quantization: manifest.quantization,
        sizeBytes: manifest.sizeBytes,
        served: false,
      })
    }
  }
  return models.sort(
    (a, b) =>
      Number(b.served) - Number(a.served) || a.label.localeCompare(b.label),
  )
}

export const TEXT_WORKER_GPU_STATES = [
  'art',
  'text',
  'hold',
  'quarantined',
] as const
export type TextWorkerGpuState = (typeof TEXT_WORKER_GPU_STATES)[number]

export type TextWorkerGpuReport = {
  state: TextWorkerGpuState
  reason: string | null
  batchModel: string | null
}

const REPORT_TEXT = /^[\x20-\x7E]{1,160}$/

/** Optional `gpu` field of the worker summary poll. Invalid reports are
 * dropped (null), never echoed. */
export function parseTextWorkerGpuReport(
  value: unknown,
): TextWorkerGpuReport | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const raw = value as Record<string, unknown>
  if (
    typeof raw.state !== 'string' ||
    !(TEXT_WORKER_GPU_STATES as readonly string[]).includes(raw.state)
  ) {
    return null
  }
  const text = (v: unknown) =>
    typeof v === 'string' && REPORT_TEXT.test(v) ? v : null
  return {
    state: raw.state as TextWorkerGpuState,
    reason: text(raw.reason),
    batchModel: text(raw.batchModel),
  }
}
