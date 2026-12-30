import { createHash } from 'node:crypto'
import { parseLanguageModelManifest } from '../../utils/languageModelManifest'

type ReviewedLibraryEntry = {
  tag: string
  manifestPrefix: string
  modelPrefix: string
  licensePrefix: string
  additionalLicensePrefixes?: readonly string[]
  licenseId: string
  quantization: string
}

// Reviewed against the official Ollama library and linked model/license
// detail pages, 2026-12-11, 2026-12-16 and 2026-12-24.
// The publisher exposes short IDs there. They bind the review to the
// revision; the immutable full digest is computed from the raw registry
// response over HTTPS, never extrapolated from the short ID.
const reviewed: readonly ReviewedLibraryEntry[] = [
  {
    tag: 'llama2-uncensored:7b',
    manifestPrefix: '44040b922233',
    modelPrefix: '6aa74acf170f',
    licensePrefix: '8c17c2ebb0ea',
    additionalLicensePrefixes: ['7c23fb36d801'],
    licenseId: 'llama2',
    quantization: 'Q4_0',
  },
  {
    tag: 'qwen3:1.7b',
    manifestPrefix: '8f68893c685c',
    modelPrefix: '3d0b790534fe',
    licensePrefix: 'd18a5cc71b84',
    licenseId: 'apache-2.0',
    quantization: 'Q4_K_M',
  },
  {
    tag: 'qwen3-vl:2b-instruct',
    manifestPrefix: 'afc393e3572c',
    modelPrefix: 'bd2179e37645',
    licensePrefix: '7339fa418c9a',
    licenseId: 'apache-2.0',
    quantization: 'Q4_K_M',
  },
  {
    tag: 'qwen3-vl:4b-instruct',
    manifestPrefix: '84f7ed8042fa',
    modelPrefix: '3a859c4dca68',
    licensePrefix: '7339fa418c9a',
    licenseId: 'apache-2.0',
    quantization: 'Q4_K_M',
  },
  {
    tag: 'qwen3-vl:8b-instruct',
    manifestPrefix: '70e58e37beb1',
    modelPrefix: 'a0c1f7c1356e',
    licensePrefix: '7339fa418c9a',
    licenseId: 'apache-2.0',
    quantization: 'Q4_K_M',
  },
  {
    tag: 'qwen2.5:7b',
    manifestPrefix: '845dbda0ea48',
    modelPrefix: '2bada8a74506',
    licensePrefix: '832dd9e00a68',
    licenseId: 'apache-2.0',
    quantization: 'Q4_K_M',
  },
  {
    tag: 'mistral:7b',
    manifestPrefix: '6577803aa9a0',
    modelPrefix: 'f5074b1221da',
    licensePrefix: '43070e2d4e53',
    licenseId: 'apache-2.0',
    quantization: 'Q4_K_M',
  },
  {
    tag: 'dolphin3:8b',
    manifestPrefix: 'd5ab9ae8e1f2',
    modelPrefix: '1eee69535308',
    licensePrefix: '64e1b2889b78',
    licenseId: 'llama3.1',
    quantization: 'Q4_K_M',
  },
  {
    tag: 'qwen3:4b',
    manifestPrefix: '359d7dd4bcda',
    modelPrefix: '3e4cb1417446',
    licensePrefix: 'd18a5cc71b84',
    licenseId: 'apache-2.0',
    quantization: 'Q4_K_M',
  },
  {
    tag: 'qwen3:8b',
    manifestPrefix: '500a1f067a9f',
    modelPrefix: 'a3de86cd1c13',
    licensePrefix: 'd18a5cc71b84',
    licenseId: 'apache-2.0',
    quantization: 'Q4_K_M',
  },
]

export function reviewedOllamaEntry(tag: unknown) {
  const entry = reviewed.find((item) => item.tag === tag)
  if (!entry) throw new Error('Select a reviewed official Ollama tag.')
  return entry
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Malformed registry manifest.')
  }
  return value as Record<string, unknown>
}

function descriptor(value: unknown) {
  const row = object(value)
  if (
    typeof row.digest !== 'string' ||
    !/^sha256:[a-f0-9]{64}$/.test(row.digest) ||
    typeof row.size !== 'number' ||
    !Number.isSafeInteger(row.size) ||
    row.size <= 0 ||
    row.size > 128 * 1024 ** 3 ||
    typeof row.mediaType !== 'string' ||
    'urls' in row
  ) {
    throw new Error('Invalid registry descriptor.')
  }
  return { digest: row.digest.slice(7), size: row.size, type: row.mediaType }
}

/** No blob or weight download. Match the reviewed revision, model and license.
 * Ollama v0.24.0 Manifest.Size sums the config and all layer sizes.
 */
export function parseReviewedOllamaManifest(
  entry: ReviewedLibraryEntry,
  raw: Uint8Array,
  registryDigest: string | null,
) {
  const digest = createHash('sha256').update(raw).digest('hex')
  if (
    !digest.startsWith(entry.manifestPrefix) ||
    (registryDigest !== null && registryDigest !== 'sha256:' + digest)
  ) {
    throw new Error(
      'Registry revision changed or digest mismatched; review required.',
    )
  }

  const manifest = object(
    JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw)),
  )
  if (
    manifest.schemaVersion !== 2 ||
    manifest.mediaType !==
      'application/vnd.docker.distribution.manifest.v2+json' ||
    !Array.isArray(manifest.layers) ||
    manifest.layers.length < 2 ||
    manifest.layers.length > 32
  ) {
    throw new Error('Unsupported registry manifest format.')
  }
  const config = descriptor(manifest.config)
  if (config.type !== 'application/vnd.docker.container.image.v1+json') {
    throw new Error('Unsupported Ollama config.')
  }
  const layers = manifest.layers.map(descriptor)
  const model = layers.filter(
    (layer) => layer.type === 'application/vnd.ollama.image.model',
  )
  const licenses = layers.filter(
    (layer) => layer.type === 'application/vnd.ollama.image.license',
  )
  const licensePrefixes = [
    entry.licensePrefix,
    ...(entry.additionalLicensePrefixes ?? []),
  ]
  if (
    model.length !== 1 ||
    !model[0]?.digest.startsWith(entry.modelPrefix) ||
    licenses.length !== licensePrefixes.length ||
    !licensePrefixes.every((prefix) =>
      licenses.some((license) => license.digest.startsWith(prefix)),
    )
  ) {
    throw new Error('Model or license changed; review required.')
  }

  const sizeBytes = layers.reduce((sum, layer) => sum + layer.size, config.size)
  return parseLanguageModelManifest({
    kind: 'ollama',
    tag: entry.tag,
    digest,
    sizeBytes,
    licenseId: entry.licenseId,
    quantization: entry.quantization,
  })
}
