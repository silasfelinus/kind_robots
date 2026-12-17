type ModelMetadata = {
  digest: string
  sizeBytes: number
  licenseId: string
  quantization: string
}

export type LanguageModelManifest =
  | (ModelMetadata & { kind: 'ollama'; tag: string })
  | (ModelMetadata & {
      kind: 'gguf'
      repo: string
      revision: string
      filename: string
    })

const component = /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/
const tagPattern = /^[a-z0-9][a-z0-9._-]{0,99}:[a-z0-9][a-z0-9._-]{0,99}$/
const digestPattern = /^[a-f0-9]{64}$/
const revisionPattern = /^[a-f0-9]{40}$/
const maxBytes = 128 * 1024 ** 3

function textField(value: unknown, pattern: RegExp, label: string): string {
  if (
    typeof value !== 'string' ||
    value.trim() !== value ||
    !pattern.test(value)
  ) {
    throw new Error(`Invalid language model ${label}.`)
  }
  return value
}

export function parseLanguageModelManifest(
  value: unknown,
): LanguageModelManifest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('A language model manifest is required.')
  }
  const row = value as Record<string, unknown>
  const kind = row.kind
  if (kind !== 'ollama' && kind !== 'gguf') {
    throw new Error('Unsupported language model source.')
  }
  const fields = new Set([
    'kind',
    'digest',
    'sizeBytes',
    'licenseId',
    'quantization',
    ...(kind === 'ollama' ? ['tag'] : ['repo', 'revision', 'filename']),
  ])
  if (Object.keys(row).some((key) => !fields.has(key))) {
    throw new Error('Unexpected language model manifest fields.')
  }
  const digest = textField(row.digest, digestPattern, 'SHA-256')
  const sizeBytes = row.sizeBytes
  if (
    typeof sizeBytes !== 'number' ||
    !Number.isSafeInteger(sizeBytes) ||
    sizeBytes < (kind === 'gguf' ? 24 : 1) ||
    sizeBytes > maxBytes
  ) {
    throw new Error('Invalid language model byte count.')
  }
  const licenseId = textField(row.licenseId, component, 'license')
  if (['unknown', 'none'].includes(licenseId.toLowerCase())) {
    throw new Error('An explicit license identifier is required.')
  }
  const quantization = textField(row.quantization, component, 'quantization')
  const metadata = { digest, sizeBytes, licenseId, quantization }

  if (kind === 'ollama') {
    const tag = textField(row.tag, tagPattern, 'library tag')
    if (tag.endsWith(':latest')) {
      throw new Error('An explicit non-latest library tag is required.')
    }
    return { kind, tag, ...metadata }
  }

  const repo = textField(
    row.repo,
    /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}\/[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/,
    'repository',
  )
  const revision = textField(row.revision, revisionPattern, 'revision')
  const filename = textField(row.filename, component, 'filename')
  if (!filename.toLowerCase().endsWith('.gguf')) {
    throw new Error('A GGUF filename is required.')
  }
  return { kind, repo, revision, filename, ...metadata }
}
