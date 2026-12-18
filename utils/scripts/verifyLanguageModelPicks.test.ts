// Offline contract for Resources > Language models discovery and the
// Recommended shelf. Pass --live to also check every pick against current
// Hugging Face metadata (no weights are downloaded).
import assert from 'node:assert/strict'
import {
  LANGUAGE_MODEL_PICKS,
  discoverGgufManifests,
  languageModelHostFit,
  matureLanguageModelRepository,
} from '../languageModelDiscovery'

const sha = 'a'.repeat(40)
const file = (rfilename: string, size = 1_000_000) => ({
  rfilename,
  size,
  lfs: { sha256: 'b'.repeat(64), size },
})
const payload = (overrides: Record<string, unknown> = {}) => ({
  id: 'unsloth/Inkling-2-Mini-GGUF',
  private: false,
  gated: false,
  disabled: false,
  pipeline_tag: 'image-text-to-text',
  cardData: { license: 'apache-2.0' },
  sha,
  siblings: [
    file('Inkling-2-Mini-UD-Q3_K_XL.gguf'),
    file('Inkling-2-Mini-UD-IQ3_XXS.gguf'),
    file('Uncensored-AD-IQ3_S.gguf'),
    file('Uncensored-AD-Q4_K.gguf'),
    file('Mistral-Nemo-Instruct-2407-Q6_K_L.gguf'),
    file('mmproj-Inkling-2-Mini-Q8_0.gguf'),
    file('dspark-Inkling-2-Mini-Q8_0.gguf'),
    file('Inkling-2-Mini-Uncensored-LoRA.gguf'),
    file('imatrix.gguf'),
    file('Q8_0/Inkling-2-Small-Q8_0-00001-of-00009.gguf'),
    file('Inkling-2-Mini-NVFP4.gguf'),
  ],
  ...overrides,
})

const names = discoverGgufManifests(
  'unsloth/Inkling-2-Mini-GGUF',
  payload(),
).map((m) => (m.kind === 'gguf' ? `${m.filename}=${m.quantization}` : ''))
assert.deepEqual(names.sort(), [
  'Inkling-2-Mini-UD-IQ3_XXS.gguf=UD-IQ3_XXS',
  'Inkling-2-Mini-UD-Q3_K_XL.gguf=UD-Q3_K_XL',
  'Mistral-Nemo-Instruct-2407-Q6_K_L.gguf=Q6_K_L',
  'Uncensored-AD-IQ3_S.gguf=AD-IQ3_S',
  'Uncensored-AD-Q4_K.gguf=AD-Q4_K',
])

for (const bad of [
  { pipeline_tag: 'text-to-image' },
  { pipeline_tag: undefined },
  { cardData: { license: 'other' } },
  { cardData: { license: 'cc-by-nc-4.0' } },
  { gated: 'manual' },
]) {
  assert.throws(() =>
    discoverGgufManifests('unsloth/Inkling-2-Mini-GGUF', payload(bad)),
  )
}
const llama = discoverGgufManifests(
  'unsloth/Inkling-2-Mini-GGUF',
  payload({ cardData: { license: 'llama3.1' } }),
)
assert.equal(llama[0]?.licenseId, 'llama3.1')

assert.equal(languageModelHostFit(8.4 * 1024 ** 3), 'gpu')
assert.equal(languageModelHostFit(12.7 * 1024 ** 3), 'split')
assert.equal(languageModelHostFit(25 * 1024 ** 3), 'too-big')

assert.equal(
  new Set(LANGUAGE_MODEL_PICKS.map((p) => p.repo)).size,
  LANGUAGE_MODEL_PICKS.length,
)
assert.ok(
  LANGUAGE_MODEL_PICKS.some(
    (p) => p.repo.includes('Inkling-2-Mini') && !p.mature,
  ),
)
assert.ok(LANGUAGE_MODEL_PICKS.filter((p) => p.mature).length >= 3)
for (const pick of LANGUAGE_MODEL_PICKS) {
  assert.equal(matureLanguageModelRepository(pick.repo), pick.mature)
}
assert.equal(matureLanguageModelRepository('someone/else-GGUF'), false)

if (process.argv.includes('--live')) {
  for (const pick of LANGUAGE_MODEL_PICKS) {
    const response = await fetch(
      `https://huggingface.co/api/models/${pick.repo}?blobs=true`,
    )
    const manifests = discoverGgufManifests(pick.repo, await response.json())
    const chosen = manifests.find(
      (m) => m.kind === 'gguf' && m.filename === pick.recommended,
    )
    assert.ok(chosen, `${pick.repo}: recommended ${pick.recommended} missing`)
    assert.notEqual(languageModelHostFit(chosen.sizeBytes), 'too-big')
    console.log(
      `${pick.label}: ${chosen.quantization} ${(chosen.sizeBytes / 1024 ** 3).toFixed(2)} GiB ${languageModelHostFit(chosen.sizeBytes)} (${manifests.length} files)`,
    )
  }
}
console.log('language model picks: ok')
