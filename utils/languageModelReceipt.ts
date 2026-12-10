import type { LanguageModelManifest } from './languageModelManifest'

export function languageModelLeaseWhere(
  id: number,
  token: string,
  now: Date,
) {
  return {
    id,
    resourceType: 'LANGUAGE_MODEL' as const,
    status: 'CLAIMED' as const,
    claimedBy: token,
    claimedAt: { gte: new Date(now.getTime() - 20 * 60_000) },
  }
}

export function verifyLanguageModelReceipt(
  manifest: LanguageModelManifest,
  value: unknown,
) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('An installed model receipt is required.')
  }
  const receipt = value as Record<string, unknown>
  const fields =
    manifest.kind === 'ollama'
      ? ['kind', 'digest', 'sizeBytes', 'tag', 'quantization']
      : ['kind', 'digest', 'sizeBytes', 'path']
  if (
    Object.keys(receipt).length !== fields.length ||
    Object.keys(receipt).some((key) => !fields.includes(key)) ||
    receipt.kind !== manifest.kind ||
    receipt.digest !== manifest.digest ||
    receipt.sizeBytes !== manifest.sizeBytes
  ) {
    throw new Error('Installed model receipt does not match the manifest.')
  }

  if (manifest.kind === 'ollama') {
    if (
      receipt.tag !== manifest.tag ||
      receipt.quantization !== manifest.quantization
    ) {
      throw new Error('Installed Ollama tag or quantization does not match.')
    }
    return { localPath: null, label: manifest.tag }
  }
  const localPath = `D:/language-models/gguf/${manifest.digest}.gguf`
  if (receipt.path !== localPath) {
    throw new Error('GGUF receipt must use the digest-addressed model path.')
  }
  return { localPath, label: manifest.filename }
}
