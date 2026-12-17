import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { parseReviewedOllamaManifest, reviewedOllamaEntry } from '../../server/utils/ollamaRegistryDiscovery'
import { parseLanguageModelManifest } from '../languageModelManifest'
import { languageModelLeaseWhere, verifyLanguageModelReceipt } from '../languageModelReceipt'
import { readFileSync } from 'node:fs'
import { discoverGgufManifests, languageModelRepository, reviewedMatureOllamaTag } from '../languageModelDiscovery'
import {
  languageModelKey,
  languageModelResourceName,
  matchesLanguageModelResource,
} from '../../server/utils/languageModelIdentity'
import {
  CIVITAI_BASE_MODEL_FAMILIES,
  CIVITAI_BASE_MODELS,
  CIVITAI_DISCOVER_TYPES,
  CIVITAI_OTHER_BASE_MODEL_FAMILIES,
  CIVITAI_SUPPORTED_BASE_MODEL_FAMILIES,
  DOWNLOADABLE_RESOURCE_TYPES,
  civitaiBaseModelsForFamily,
  resourceTypeForCivitaiModelType,
} from '../resourceDownloads'

const discover = CIVITAI_DISCOVER_TYPES.map((entry) => [
  entry.resourceType,
  entry.civitaiType,
])
assert.deepEqual(discover, [
  ['LORA', 'LORA'],
  ['CHECKPOINT', 'Checkpoint'],
  ['EMBEDDING', 'TextualInversion'],
  ['HYPERNETWORK', 'Hypernetwork'],
  ['CONTROLNET', 'Controlnet'],
  ['VAE', 'VAE'],
  ['UPSCALER', 'Upscaler'],
])

for (const required of [
  'CHECKPOINT',
  'EMBEDDING',
  'LORA',
  'LYCORIS',
  'HYPERNETWORK',
  'CONTROLNET',
  'VAE',
  'TEXT_ENCODER',
  'DIFFUSION_MODEL',
  'LATENT_UPSCALER',
  'UPSCALER',
] as const) {
  assert.ok(
    DOWNLOADABLE_RESOURCE_TYPES.includes(required),
    `missing downloadable ResourceType ${required}`,
  )
}
for (const nonFile of ['API', 'URL', 'SAMPLER', 'LANGUAGE_MODEL']) {
  assert.equal(
    (DOWNLOADABLE_RESOURCE_TYPES as readonly string[]).includes(nonFile),
    false,
    `${nonFile} must not enter the binary download queue`,
  )
}

assert.equal(resourceTypeForCivitaiModelType('Checkpoint'), 'CHECKPOINT')
assert.equal(resourceTypeForCivitaiModelType('TextualInversion'), 'EMBEDDING')
assert.equal(resourceTypeForCivitaiModelType('LoCon'), 'LORA')
assert.equal(resourceTypeForCivitaiModelType('DoRA'), 'LORA')
assert.equal(resourceTypeForCivitaiModelType('Upscaler'), 'UPSCALER')
assert.equal(resourceTypeForCivitaiModelType('Workflow'), null)

assert.equal(
  new Set(CIVITAI_BASE_MODEL_FAMILIES.map((family) => family.id)).size,
  CIVITAI_BASE_MODEL_FAMILIES.length,
  'base-model family ids must be unique',
)
assert.equal(
  new Set(CIVITAI_BASE_MODELS).size,
  CIVITAI_BASE_MODELS.length,
  'exact Civitai base-model values must not be duplicated across families',
)
assert.equal(
  CIVITAI_BASE_MODEL_FAMILIES.length,
  14,
  'Discover should stay family-sized instead of regrowing into a version list',
)
assert.deepEqual(
  CIVITAI_SUPPORTED_BASE_MODEL_FAMILIES.map((family) => family.label),
  ['Krea 2', 'FLUX.2', 'SDXL', 'Pony', 'SD 1.5', 'Z-Image'],
)
assert.equal(
  CIVITAI_OTHER_BASE_MODEL_FAMILIES.some(
    (family) => String(family.label) === 'Krea 1',
  ),
  false,
  'Krea 1 is not a useful separate choice when Kind Robots runs Krea 2',
)

assert.deepEqual(civitaiBaseModelsForFamily('krea2'), ['Krea 2'])
assert.deepEqual(civitaiBaseModelsForFamily('zimage'), [
  'ZImageTurbo',
  'ZImageBase',
])
assert.ok(civitaiBaseModelsForFamily('sdxl').includes('SDXL 1.0'))
assert.ok(civitaiBaseModelsForFamily('sdxl').includes('SDXL Turbo'))
assert.ok(civitaiBaseModelsForFamily('flux2').includes('Flux.2 Klein 9B'))
assert.deepEqual(civitaiBaseModelsForFamily('SDXL 1.0'), ['SDXL 1.0'])
assert.deepEqual(civitaiBaseModelsForFamily('not-a-base'), [])

const browse = readFileSync('server/api/lora/browse.get.ts', 'utf8')
assert.ok(browse.includes('civitaiDiscoverType'))
assert.ok(browse.includes('resourceTypeForCivitaiModelType'))
assert.ok(browse.includes('civitaiBaseModelsForFamily'))
assert.ok(browse.includes("params.append('baseModels', baseModel)"))
assert.ok(browse.includes('query.baseFamily ?? query.baseModel'))
assert.ok(browse.includes('options.baseModels.includes(candidate.baseModel'))

const discoverUi = readFileSync('components/lora/lora-discover.vue', 'utf8')
assert.ok(discoverUi.includes('v-for="entry in CIVITAI_DISCOVER_TYPES"'))
assert.ok(
  discoverUi.includes(
    'v-for="family in CIVITAI_SUPPORTED_BASE_MODEL_FAMILIES"',
  ),
)
assert.ok(
  discoverUi.includes('v-for="family in CIVITAI_OTHER_BASE_MODEL_FAMILIES"'),
)
assert.ok(discoverUi.includes('optgroup label="✓ Supported here"'))
assert.ok(discoverUi.includes("params.set('baseFamily', baseFamily.value)"))
assert.ok(discoverUi.includes('type CivitaiDiscoverResourceType'))

const enqueue = readFileSync(
  'server/api/lora/download-request.post.ts',
  'utf8',
)
assert.ok(enqueue.includes('DOWNLOADABLE_RESOURCE_TYPES'))
assert.equal(enqueue.includes("const RESOURCE_TYPES = ["), false)

const statusRoute = readFileSync(
  'server/api/lora/download/index.get.ts',
  'utf8',
)
const retryRoute = readFileSync(
  'server/api/lora/download/[id]/retry.post.ts',
  'utf8',
)
const downloadStore = readFileSync(
  'stores/resourceDownloadsStore.ts',
  'utf8',
)
const downloadView = readFileSync(
  'components/resources/resource-downloads.vue',
  'utf8',
)
const resourceManager = readFileSync(
  'components/resources/resource-manager.vue',
  'utf8',
)

assert.ok(statusRoute.includes('requireAdminApiUser(event)'))
assert.ok(retryRoute.includes('requireAdminApiUser(event)'))
assert.ok(statusRoute.includes("setResponseHeader(event, 'Cache-Control', 'private, no-store')"))
assert.ok(statusRoute.includes("where: { status: { in: ['PENDING', 'CLAIMED'] } }"))
assert.ok(statusRoute.includes("status: { in: ['DONE', 'FAILED'] }"))
assert.ok(statusRoute.includes('take: HISTORY_PAGE_SIZE + 1'))
assert.ok(statusRoute.includes('nextBefore: hasMore'))
assert.ok(statusRoute.includes("groupBy({"))
assert.ok(statusRoute.includes('select: fields'))
assert.equal(statusRoute.includes('downloadUrl: true'), false)
assert.equal(statusRoute.includes('claimedBy: true'), false)

assert.ok(retryRoute.includes('retryFailedDownloadRequest(id)'))
assert.equal(retryRoute.includes('downloadRequest.update({'), false)
assert.ok(resourceManager.includes("'library' | 'discover' | 'downloads'"))
assert.ok(resourceManager.includes("key: 'downloads'"))
assert.ok(resourceManager.includes("<resource-downloads v-else"))
assert.ok(downloadStore.includes('/api/lora/download'))
assert.ok(downloadStore.includes('/retry'))
assert.ok(downloadStore.includes('hasLoadedOlder'))
assert.ok(downloadView.includes('clearInterval(refreshTimer)'))
assert.ok(downloadView.includes('if (!document.hidden)'))
assert.ok(downloadView.includes('downloads.loadMore()'))
assert.ok(downloadView.includes('downloads.retry(item.id)'))
assert.ok(downloadView.includes('class="kr-scroll min-h-0 flex-1'))
assert.equal(downloadView.includes('percent complete'), false)

const retryGuard = readFileSync(
  'server/utils/retryDownloadRequest.ts',
  'utf8',
)
const deleteRoute = readFileSync(
  'server/api/lora/download/[id]/index.delete.ts',
  'utf8',
)
const bulkRoute = readFileSync(
  'server/api/lora/download/failed.post.ts',
  'utf8',
)
assert.ok(retryGuard.includes("existing.status !== 'FAILED'"))
assert.ok(retryGuard.includes("status: { in: ['PENDING', 'CLAIMED'] }"))
assert.ok(retryGuard.includes("where: { id, status: 'FAILED', resourceId: null }"))
assert.ok(retryGuard.includes("status: 'PENDING'"))
assert.ok(retryGuard.includes('attempts: 0'))
assert.ok(retryGuard.includes('claimedAt: null'))
assert.ok(retryGuard.includes('error: null'))
assert.ok(retryGuard.includes('claimedBy: null'))
assert.ok(retryGuard.includes('updated.count !== 1'))
assert.ok(deleteRoute.includes('requireAdminApiUser(event)'))
assert.ok(deleteRoute.includes("status: { in: ['DONE', 'FAILED'] }"))
assert.ok(deleteRoute.includes('downloadRequest.deleteMany'))
assert.equal(deleteRoute.includes('resource.delete'), false)
assert.ok(bulkRoute.includes('requireAdminApiUser(event)'))
assert.ok(bulkRoute.includes('const MAX_BATCH = 50'))
assert.ok(bulkRoute.includes('new Set(ids).size !== ids.length'))
assert.ok(bulkRoute.includes("status: 'FAILED'"))
assert.ok(bulkRoute.includes('retryFailedDownloadRequest(id)'))
assert.ok(bulkRoute.includes('downloadRequest.deleteMany'))
assert.ok(downloadView.includes('visibleFailedIds'))
assert.ok(downloadView.includes('Confirm clear'))
assert.ok(downloadView.includes('Confirm delete'))
assert.ok(downloadView.includes('downloads.deleteRecord(id)'))
assert.ok(downloadView.includes('downloads.bulkFailed(operation, visibleFailedIds.value)'))
assert.ok(downloadStore.includes('async function bulkFailed('))
assert.ok(downloadStore.includes('async function deleteRecord('))
assert.equal(deleteRoute.includes('unlink('), false)
assert.equal(bulkRoute.includes('unlink('), false)

const schema = readFileSync('prisma/schema.prisma', 'utf8')
assert.match(schema, /enum ResourceType \{[^}]*\bLANGUAGE_MODEL\b/)
const claimRoute = readFileSync(
  'server/api/lora/download/claim.post.ts',
  'utf8',
)
assert.ok(
  claimRoute.includes('const legacyTypes = { in: [...DOWNLOADABLE_RESOURCE_TYPES] }'),
)
assert.equal(
  claimRoute.match(/resourceType: legacyTypes/g)?.length,
  3,
  'legacy reaper, candidate search and atomic claim must all be restricted',
)
const createResource = readFileSync('server/api/resources/create.ts', 'utf8')
const patchResource = readFileSync('server/api/resources/[id].patch.ts', 'utf8')
assert.ok(createResource.includes("entry.resourceType === 'LANGUAGE_MODEL'"))
assert.ok(patchResource.includes("body.resourceType === 'LANGUAGE_MODEL'"))
assert.ok(
  patchResource.includes("existingResource.resourceType === 'LANGUAGE_MODEL'"),
)

const metadata = {
  digest: 'a'.repeat(64),
  sizeBytes: 2_500_000_000,
  licenseId: 'apache-2.0',
  quantization: 'Q4_K_M',
}
const ollama = { kind: 'ollama', tag: 'qwen3:4b', ...metadata }
const gguf = {
  kind: 'gguf',
  repo: 'owner/model',
  revision: 'b'.repeat(40),
  filename: 'model-Q4_K_M.gguf',
  ...metadata,
}
assert.deepEqual(parseLanguageModelManifest(ollama), ollama)
assert.deepEqual(parseLanguageModelManifest(gguf), gguf)
for (const invalid of [
  { ...ollama, tag: 'qwen3:latest' },
  { ...ollama, tag: 'host/model:tag' },
  { ...ollama, tag: 'qwen3:4b\n' },
  { ...ollama, digest: 'a'.repeat(12) },
  { ...ollama, sizeBytes: 1.5 },
  { ...ollama, sizeBytes: true },
  { ...ollama, licenseId: 'unknown' },
  { ...ollama, quantization: '' },
  { ...ollama, url: 'http://localhost' },
  { ...gguf, revision: 'main' },
  { ...gguf, filename: '../model.gguf' },
  { ...gguf, filename: 'model.exe' },
  { ...gguf, repo: 'https://example.com/model' },
  { ...gguf, sizeBytes: 23 },
]) {
  assert.throws(() => parseLanguageModelManifest(invalid))
}
assert.ok(enqueue.includes("body.resourceType === 'LANGUAGE_MODEL'"))
assert.ok(enqueue.includes('if (!auth.isAdmin)'))
assert.ok(enqueue.includes('enqueueLanguageModel('))
assert.ok(schema.includes('languageModelKey'))
assert.ok(schema.includes('languageModelManifest'))
const languageQueue = readFileSync(
  'server/utils/enqueueLanguageModel.ts',
  'utf8',
)
assert.ok(languageQueue.includes("error.code !== 'P2002'"))
assert.ok(languageQueue.includes('existing.languageModelManifest !== serialized'))
const legacyComplete = readFileSync(
  'server/api/lora/download/[id]/complete.post.ts',
  'utf8',
)
assert.ok(legacyComplete.includes("existing.resourceType === 'LANGUAGE_MODEL'"))

const ollamaReceipt = {
  kind: 'ollama',
  digest: metadata.digest,
  sizeBytes: metadata.sizeBytes,
  tag: ollama.tag,
  quantization: metadata.quantization,
}
const ggufReceipt = {
  kind: 'gguf',
  digest: metadata.digest,
  sizeBytes: metadata.sizeBytes,
  path: `D:/language-models/gguf/${metadata.digest}.gguf`,
}
const om = parseLanguageModelManifest(ollama)
const gm = parseLanguageModelManifest(gguf)
assert.deepEqual(verifyLanguageModelReceipt(om, ollamaReceipt), {
  localPath: null,
  label: ollama.tag,
})
assert.deepEqual(verifyLanguageModelReceipt(gm, ggufReceipt), {
  localPath: ggufReceipt.path,
  label: gguf.filename,
})
for (const bad of [
  { ...ollamaReceipt, digest: 'b'.repeat(64) },
  { ...ollamaReceipt, sizeBytes: 1 },
  { ...ollamaReceipt, tag: 'qwen3:other' },
  { ...ollamaReceipt, quantization: 'Q8_0' },
  { ...ollamaReceipt, path: 'D:/untrusted' },
  ggufReceipt,
]) {
  assert.throws(() => verifyLanguageModelReceipt(om, bad))
}
assert.throws(() =>
  verifyLanguageModelReceipt(gm, { ...ggufReceipt, path: 'C:/unverified.gguf' }),
)
const leaseToken = '0a111111-1111-4111-8111-111111111111'
assert.deepEqual(
  languageModelLeaseWhere(42, leaseToken, new Date('2026-12-10T23:00:00Z')),
  {
    id: 42,
    resourceType: 'LANGUAGE_MODEL',
    status: 'CLAIMED',
    claimedBy: leaseToken,
    claimedAt: { gte: new Date('2026-12-10T22:40:00Z') },
  },
)

const key = languageModelKey(om)
assert.match(key, /^ollama:[a-f0-9]{64}$/)
assert.equal(languageModelResourceName(key), `language-model:${key}`)
assert.equal(languageModelKey({ ...om, digest: 'b'.repeat(64) }), key)
assert.notEqual(languageModelKey(parseLanguageModelManifest({
  ...ollama, tag: 'qwen3:8b',
})), key)
assert.equal(
  languageModelKey(parseLanguageModelManifest({ ...gguf, filename: 'other.gguf' })),
  languageModelKey(gm),
)
const registered = {
  resourceType: 'LANGUAGE_MODEL',
  hash: om.digest,
  localPath: null,
  description: JSON.stringify(om),
  isPublic: false,
  isActive: true,
}
assert.ok(matchesLanguageModelResource(registered, om))
for (const bad of [
  { ...registered, resourceType: 'LORA' },
  { ...registered, hash: 'b'.repeat(64) },
  { ...registered, localPath: 'D:/untrusted' },
  { ...registered, isPublic: true },
  { ...registered, isActive: false },
  { ...registered, description: '{}' },
]) {
  assert.equal(matchesLanguageModelResource(bad, om), false)
}
assert.equal(matchesLanguageModelResource(registered, gm), false)
assert.ok(matchesLanguageModelResource({
  ...registered,
  hash: gm.digest,
  description: JSON.stringify(gm),
  localPath: ggufReceipt.path,
}, gm))
assert.ok(languageQueue.includes("isolationLevel: 'Serializable'"))
assert.ok(languageQueue.includes('tx.resource.findUnique'))
assert.ok(languageQueue.includes('alreadyOwned: true'))
assert.ok(languageQueue.includes('matchesLanguageModelResource(owned, manifest)'))
assert.ok(retryGuard.includes('languageModelResourceName(existing.languageModelKey)'))

const repository = 'Qwen/Qwen3-8B-GGUF'
assert.equal(languageModelRepository(repository), repository)
assert.equal(languageModelRepository('another/model-GGUF'), 'another/model-GGUF')
assert.throws(() => languageModelRepository('publisher/../model'))
assert.throws(() => languageModelRepository('publisher/model?query=1'))
assert.throws(() => languageModelRepository('https://untrusted.invalid'))
const publisher = {
  id: repository,
  private: false,
  gated: false,
  disabled: false,
  pipeline_tag: 'text-generation',
  sha: 'b'.repeat(40),
  cardData: { license: 'apache-2.0' },
  siblings: [
    { rfilename: 'Qwen3-8B-Q4_K_M.gguf', size: 5_027_783_488,
      lfs: { sha256: 'a'.repeat(64), size: 5_027_783_488 } },
    { rfilename: 'nested/Qwen3-8B-Q4_K_M.gguf', size: 10, lfs: { size: 10 } },
    { rfilename: 'broken-Q8_0.gguf', size: 200, lfs: { size: 201 } },
    { rfilename: 'unknown.gguf', size: 200, lfs: { size: 200 } },
  ],
}
const found = discoverGgufManifests(repository, publisher)
assert.equal(found.length, 1)
assert.equal(found[0]?.digest, 'a'.repeat(64))
assert.equal(found[0]?.sizeBytes, 5_027_783_488)
assert.equal(found[0]?.quantization, 'Q4_K_M')
for (const bad of [
  { ...publisher, private: true },
  { ...publisher, gated: 'auto' },
  { ...publisher, id: 'other/model' },
  { ...publisher, sha: 'main' },
  { ...publisher, cardData: { license: 'unknown' } },
]) {
  assert.throws(() => discoverGgufManifests(repository, bad))
}
const languageDiscoveryRoute = readFileSync('server/api/lora/language-models.get.ts', 'utf8')
assert.ok(languageDiscoveryRoute.includes('requireAdminApiUser(event)'))
assert.ok(languageDiscoveryRoute.includes("redirect: 'error'"))
assert.ok(languageDiscoveryRoute.includes('MAX_METADATA_BYTES'))
assert.ok(languageDiscoveryRoute.includes('matchesLanguageModelResource'))
assert.equal(languageDiscoveryRoute.includes('claimedBy'), false)
assert.ok(resourceManager.includes('userStore.isAdmin'))
assert.ok(resourceManager.includes('resource-language-models'))

const registryPayload = {
  schemaVersion: 2,
  mediaType: 'application/vnd.docker.distribution.manifest.v2+json',
  config: {
    digest: 'sha256:' + 'c'.repeat(64),
    mediaType: 'application/vnd.docker.container.image.v1+json',
    size: 100,
  },
  layers: [
    {
      digest: 'sha256:' + 'a'.repeat(64),
      mediaType: 'application/vnd.ollama.image.model',
      size: 2500,
    },
    {
      digest: 'sha256:' + 'b'.repeat(64),
      mediaType: 'application/vnd.ollama.image.license',
      size: 20,
    },
  ],
}
const rawRegistry = Buffer.from(JSON.stringify(registryPayload))
const rawDigest = createHash('sha256').update(rawRegistry).digest('hex')
const reviewedFixture = {
  ...reviewedOllamaEntry('qwen3:4b'),
  manifestPrefix: rawDigest.slice(0, 12),
  modelPrefix: 'a'.repeat(12),
  licensePrefix: 'b'.repeat(12),
}
assert.deepEqual(
  parseReviewedOllamaManifest(reviewedFixture, rawRegistry, 'sha256:' + rawDigest),
  {
    kind: 'ollama', tag: 'qwen3:4b', digest: rawDigest,
    sizeBytes: 2620, licenseId: 'apache-2.0', quantization: 'Q4_K_M',
  },
)
for (const tag of ['qwen3:1.7b', 'qwen2.5:7b', 'mistral:7b', 'dolphin3:8b']) {
  assert.equal(reviewedOllamaEntry(tag).tag, tag)
}
assert.equal(reviewedOllamaEntry('llama2-uncensored:7b').quantization, 'Q4_0')
assert.equal(reviewedMatureOllamaTag('dolphin3:8b'), true)
assert.equal(reviewedMatureOllamaTag('llama2-uncensored:7b'), true)
assert.equal(reviewedMatureOllamaTag('qwen3:4b'), false)
assert.equal(parseLanguageModelManifest({
  ...parseReviewedOllamaManifest(reviewedFixture, rawRegistry, null),
  tag: 'qwen2.5:7b',
}).kind, 'ollama')
const multiLicenseRaw = Buffer.from(JSON.stringify({
  ...registryPayload,
  layers: [...registryPayload.layers, {
    digest: 'sha256:' + 'd'.repeat(64),
    mediaType: 'application/vnd.ollama.image.license',
    size: 10,
  }],
}))
const multiLicenseFixture = {
  ...reviewedFixture,
  manifestPrefix: createHash('sha256').update(multiLicenseRaw).digest('hex').slice(0, 12),
  additionalLicensePrefixes: ['d'.repeat(12)],
}
assert.equal(parseReviewedOllamaManifest(multiLicenseFixture, multiLicenseRaw, null).sizeBytes, 2630)
assert.throws(() => parseReviewedOllamaManifest({
  ...multiLicenseFixture,
  additionalLicensePrefixes: ['e'.repeat(12)],
}, multiLicenseRaw, null))
assert.throws(() => reviewedOllamaEntry('https://untrusted.invalid'))
assert.throws(() => parseReviewedOllamaManifest(reviewedOllamaEntry('qwen3:4b'), rawRegistry, null))
assert.throws(() => parseReviewedOllamaManifest(reviewedFixture, rawRegistry, 'sha256:' + '0'.repeat(64)))
assert.throws(() => parseReviewedOllamaManifest({ ...reviewedFixture, licensePrefix: '0'.repeat(12) }, rawRegistry, null))
assert.throws(() => parseReviewedOllamaManifest({ ...reviewedFixture, modelPrefix: '0'.repeat(12) }, rawRegistry, null))
const malformedRegistry = Buffer.from(JSON.stringify({
  ...registryPayload,
  layers: [{ ...registryPayload.layers[0], urls: ['https://untrusted.invalid'] }, registryPayload.layers[1]],
}))
assert.throws(() => parseReviewedOllamaManifest({
  ...reviewedFixture,
  manifestPrefix: createHash('sha256').update(malformedRegistry).digest('hex').slice(0, 12),
}, malformedRegistry, null))
assert.ok(languageDiscoveryRoute.includes('https://registry.ollama.ai/v2/library/'))
assert.ok(languageDiscoveryRoute.includes('reviewedOllamaEntry(query.tag)'))

console.log('Model download taxonomy contract: all checks passed')
