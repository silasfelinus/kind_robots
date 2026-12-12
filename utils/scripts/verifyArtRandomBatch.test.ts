// /utils/scripts/verifyArtRandomBatch.test.ts
//
// The contract behind "{character} running in {style}, batch 10":
// ten jobs, ten different characters, ten different styles, each carrying the
// LoRA weights it rolled -- and a replayable seed so that claim is checkable.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { format } from 'prettier'
import {
  verifyStoredFixedFacets,
  verifyStoredRandomReferences,
} from '../artReferenceClaim'
import { artReferenceVisibility } from '../artFacetPrompt'
import {
  dealWithoutReplacement,
  extractPlaceholderKeys,
  generateStructuredPromptVariants,
  normalizeVariantKey,
  parseVariantKey,
  seededRandom,
  type VariantPick,
} from '../../server/utils/promptVariants'
import {
  ART_RANDOM_OBJECT_OPTIONS,
  compactRandomArtPrompt,
  parseFixedArtObjectKey,
  fixedArtObjectKey,
} from '../artRandomOptions'
import {
  randomBatchBasePrompt,
  randomVariantVisibility,
  storedArtRandomReferenceMatches,
  withRandomBatchFacetBasePrompt,
} from '../artRandomBatch'

function loraPool(prefix: string, size: number): VariantPick[] {
  return Array.from({ length: size }, (_, index) => ({
    value: `${prefix}-trigger-${index + 1}`,
    kind: 'lora',
    sourceId: 1000 + index,
    label: `${prefix} ${index + 1}`,
    loraResourceId: 1000 + index,
    loraStrength: 0.8,
  }))
}

// Single-brace placeholders are opt-in, because A1111 prompts use braces too.
assert.deepEqual(extractPlaceholderKeys('{character} running in {style}'), [])
assert.deepEqual(
  extractPlaceholderKeys('{character} running in {style}', {
    allowSingleBrace: true,
  }),
  ['character', 'style'],
)
assert.deepEqual(
  extractPlaceholderKeys('{{style}} and {style}', { allowSingleBrace: true }),
  ['style'],
)

// A kind prefix survives normalization and splits cleanly.
assert.equal(normalizeVariantKey('LoRA:Character'), 'lora:character')
assert.deepEqual(parseVariantKey('lora:character'), {
  kind: 'lora',
  key: 'character',
})
assert.deepEqual(parseVariantKey('character'), { kind: null, key: 'character' })
assert.deepEqual(parseVariantKey(':leading'), { kind: null, key: ':leading' })

// Dealing without replacement: distinct until the pool runs out, then it
// cycles rather than clumping.
const deck = ['a', 'b', 'c']
const dealtExact = dealWithoutReplacement(deck, 3, seededRandom(7))
assert.deepEqual([...dealtExact].sort(), ['a', 'b', 'c'])

const dealtOver = dealWithoutReplacement(deck, 6, seededRandom(7))
assert.equal(dealtOver.length, 6)
assert.deepEqual([...dealtOver.slice(0, 3)].sort(), ['a', 'b', 'c'])
assert.deepEqual([...dealtOver.slice(3, 6)].sort(), ['a', 'b', 'c'])

// The headline case.
const characters = loraPool('hero', 12)
const styles = loraPool('brush', 12)
const pools: Record<string, VariantPick[]> = {
  character: characters,
  style: styles,
}

const batch = generateStructuredPromptVariants(
  '{character} running in {style}',
  10,
  (key) => pools[key],
  { allowSingleBrace: true, seed: 12345 },
)

assert.equal(batch.length, 10)

const rolledCharacters = batch.map((variant) => variant.picks.character!.value)
const rolledStyles = batch.map((variant) => variant.picks.style!.value)
assert.equal(
  new Set(rolledCharacters).size,
  10,
  'ten variants must roll ten different characters',
)
assert.equal(new Set(rolledStyles).size, 10, 'and ten different styles')

// The character slot is never filled from the style pool, and vice versa.
for (const value of rolledCharacters) assert.match(value, /^hero-trigger-/)
for (const value of rolledStyles) assert.match(value, /^brush-trigger-/)

// Each variant carries the weights it rolled, not just the words.
for (const variant of batch) {
  assert.equal(variant.loraPicks.length, 2)
  assert.deepEqual(
    variant.loraPicks.map((pick) => pick.resourceId).sort((a, b) => a - b),
    [variant.picks.character!.sourceId!, variant.picks.style!.sourceId!].sort(
      (a, b) => a - b,
    ),
  )
  for (const pick of variant.loraPicks) assert.equal(pick.strength, 0.8)
  assert.match(
    variant.promptUsed,
    /^hero-trigger-\d+ running in brush-trigger-\d+$/,
  )
  assert.deepEqual(variant.unresolvedKeys, [])
}

// Same seed, same batch. This is what makes "ten different characters" a
// checkable claim rather than an assertion about Math.random.
const replay = generateStructuredPromptVariants(
  '{character} running in {style}',
  10,
  (key) => pools[key],
  { allowSingleBrace: true, seed: 12345 },
)
assert.deepEqual(
  replay.map((variant) => variant.promptUsed),
  batch.map((variant) => variant.promptUsed),
)

const different = generateStructuredPromptVariants(
  '{character} running in {style}',
  10,
  (key) => pools[key],
  { allowSingleBrace: true, seed: 999 },
)
assert.notDeepEqual(
  different.map((variant) => variant.promptUsed),
  batch.map((variant) => variant.promptUsed),
)

assert.deepEqual(
  randomVariantVisibility(
    {
      selections: {
        character: {
          value: 'adult-character',
          kind: 'lora',
          sourceId: 44,
          isMature: true,
        },
      },
    },
    { isMature: false, isPublic: true },
  ),
  { isMature: true, isPublic: false },
)
assert.deepEqual(
  randomVariantVisibility(
    { selections: { style: { value: 'safe-style', isMature: false } } },
    { isMature: true, isPublic: true },
  ),
  { isMature: true, isPublic: true },
)
assert.deepEqual(
  randomVariantVisibility(
    { selections: { style: { value: 'safe-style' } } },
    { isMature: false, isPublic: true },
  ),
  { isMature: false, isPublic: true },
)

// A pool smaller than the batch still fills the batch, evenly.
const scarce = generateStructuredPromptVariants(
  '{character} in {style}',
  6,
  (key) => (key === 'character' ? loraPool('hero', 2) : styles),
  { allowSingleBrace: true, seed: 4 },
)
assert.equal(scarce.length, 6)
const scarceCounts = new Map<string, number>()
for (const variant of scarce) {
  const value = variant.picks.character!.value
  scarceCounts.set(value, (scarceCounts.get(value) ?? 0) + 1)
}
assert.deepEqual([...scarceCounts.values()].sort(), [3, 3])

// Lenient mode leaves an unbacked placeholder alone instead of failing the
// whole batch -- a prompt may legitimately contain braces we do not own.
const lenient = generateStructuredPromptVariants(
  '{character} holding a {gizmo}',
  2,
  (key) => pools[key],
  { allowSingleBrace: true, lenient: true, seed: 3 },
)
assert.equal(lenient.length, 2)
for (const variant of lenient) {
  assert.match(variant.promptUsed, /holding a \{gizmo\}$/)
  assert.deepEqual(variant.unresolvedKeys, ['gizmo'])
  assert.equal(variant.loraPicks.length, 1)
}

// Strict mode still refuses, so the challenge center keeps its loud failure.
assert.throws(
  () => generateStructuredPromptVariants('{{gizmo}}', 2, () => undefined, {}),
  /No random pool found for placeholder "gizmo"/,
)

// A placeholder whose normalized key differs from its written form is still
// substituted. Rebuilding a regex from the normalized key silently emitted the
// literal placeholder to the renderer.
const awkward = generateStructuredPromptVariants(
  'a {{ Sci-Fi_Weapons }} scene',
  1,
  () => [{ value: 'railgun' }],
  {},
)
assert.equal(awkward[0]!.promptUsed, 'a railgun scene')

// A batch with no placeholders at all is a plain repeat, not an error.
const plain = generateStructuredPromptVariants(
  'a quiet lighthouse',
  3,
  () => undefined,
  { allowSingleBrace: true, lenient: true },
)
assert.equal(plain.length, 3)
for (const variant of plain) {
  assert.equal(variant.promptUsed, 'a quiet lighthouse')
  assert.deepEqual(variant.loraPicks, [])
}

// Repeated placeholders resolve to one value per variant.
const repeated = generateStructuredPromptVariants(
  '{character} meets {character}',
  1,
  (key) => pools[key],
  { allowSingleBrace: true, seed: 2 },
)
const [left, right] = repeated[0]!.promptUsed.split(' meets ')
assert.equal(left, right)
assert.equal(repeated[0]!.loraPicks.length, 1)

// Random object buttons are source-explicit, so an object roll can never
// silently become a LoRA or Facet when those pools happen to share a name.
assert.deepEqual(
  ART_RANDOM_OBJECT_OPTIONS.map((option) => option.placeholder),
  [
    'object:character',
    'object:scenario',
    'object:reward',
    'object:dream',
    'object:location',
    'object:bot',
    'object:project',
  ],
)

assert.equal(fixedArtObjectKey('character', 123), 'object:character:123')
assert.throws(() => fixedArtObjectKey('character', 0))
assert.deepEqual(parseFixedArtObjectKey('object:character:123'), {
  type: 'character',
  id: 123,
})
for (const key of [
  'object:character',
  'object:character:0',
  'object:character:01',
  'object:character:2147483648',
  'object:unknown:5',
  'object:character:5:6',
  'facet:character:5',
]) {
  assert.equal(parseFixedArtObjectKey(key), null)
}
const fixedCharacter: VariantPick = {
  kind: 'character',
  sourceId: 123,
  value: 'silver fox, violet scarf',
  label: 'Zuzu',
}
const fixedBatch = generateStructuredPromptVariants(
  '{object:character:123} visits {object:scenario}',
  3,
  (key) =>
    key === 'object:character:123'
      ? [fixedCharacter]
      : [{ value: 'forest' }, { value: 'tavern' }, { value: 'library' }],
  { allowSingleBrace: true, seed: 123 },
)
assert.ok(
  fixedBatch.every(
    (variant) => variant.picks['object:character:123']?.sourceId === 123,
  ),
)
assert.equal(new Set(fixedBatch.map((variant) => variant.promptUsed)).size, 3)

// The art generator's Facet draft carries the author's undecorated prompt in
// workflow metadata. Randomization must start there, then rewrite that carrier
// per variant. Otherwise /api/art/enqueue prefers the stale literal template
// and jobs render/store "{lora:character} {lora:action}" even though the LoRA
// weights themselves changed.
const facetWorkflow = {
  __kindRobotsFacetSelection: {
    facetIds: [17, 23],
    basePromptString: '{lora:character} {lora:action}',
  },
}
assert.equal(
  randomBatchBasePrompt(
    '{lora:character} {lora:action}, Facet direction: ink wash',
    facetWorkflow,
  ),
  '{lora:character} {lora:action}',
)
const rewrittenFacetWorkflow = withRandomBatchFacetBasePrompt(
  facetWorkflow,
  'heroTrigger runningTrigger',
)!
assert.deepEqual(rewrittenFacetWorkflow.__kindRobotsFacetSelection, {
  facetIds: [17, 23],
  basePromptString: 'heroTrigger runningTrigger',
})
assert.equal(
  facetWorkflow.__kindRobotsFacetSelection.basePromptString,
  '{lora:character} {lora:action}',
  'rewriting a randomized variant must not mutate the generator draft',
)
assert.equal(
  randomBatchBasePrompt('plain prompt', { untouched: true }),
  'plain prompt',
)
assert.deepEqual(
  withRandomBatchFacetBasePrompt({ untouched: true }, 'variant'),
  { untouched: true },
)

// Random batches use the compact identity, never the original long prompt.
const verboseArtPrompt =
  'A luminous brass automaton on a rain-dark stage. '.repeat(20)
const compact = compactRandomArtPrompt('Clockwork Friend', verboseArtPrompt)
assert.ok(compact.startsWith('A luminous brass automaton'))
assert.ok(compact.length <= 280)
assert.equal(
  compactRandomArtPrompt('Clockwork Friend', null),
  'Clockwork Friend',
)

const randomizerUi = readFileSync(
  'components/art/art-batch-randomizer.vue',
  'utf8',
)
assert.ok(randomizerUi.includes('placeholder: `lora:${placeholder}`'))
assert.ok(
  randomizerUi.includes('placeholder: `facet:${taxonomy.toLowerCase()}`'),
)
assert.ok(randomizerUi.includes('ART_RANDOM_OBJECT_OPTIONS'))
assert.ok(!randomizerUi.includes('Write {character} running in {style}'))

assert.ok(randomizerUi.includes('artStore.generationBatchSize'))
assert.ok(randomizerUi.includes('artStore.setGenerationBatchSize(value)'))
assert.ok(!randomizerUi.includes('rollAndQueue'))
assert.ok(!randomizerUi.includes('Roll &amp; queue'))

const generatorUi = readFileSync('components/art/art-generator.vue', 'utf8')
assert.ok(generatorUi.includes('promptHasRandomPlaceholders'))
assert.ok(generatorUi.includes('usesBatchQueue'))
assert.ok(generatorUi.includes('artStore.enqueueRandomizedArtBatch'))
assert.ok(generatorUi.includes('batch: artStore.generationBatchSize'))

const artStoreSource = readFileSync('stores/artStore.ts', 'utf8')
assert.ok(artStoreSource.includes('generationBatchSize: 1'))
assert.ok(artStoreSource.includes('function setGenerationBatchSize'))
assert.ok(artStoreSource.includes('randomBatchBasePrompt('))
assert.ok(artStoreSource.includes('withRandomBatchFacetBasePrompt('))
assert.ok(artStoreSource.includes('showMature: showMature.value'))
assert.ok(artStoreSource.includes('randomVariantVisibility(variant, base)'))
assert.ok(artStoreSource.includes('isMature: visibility.isMature'))
assert.ok(artStoreSource.includes('isPublic: visibility.isPublic'))

// Each enqueue gets an independently keyed, dismissible announcement. Chained
// batches must clear the old success before the next request and block another
// click while the queue is accepting the new batch.
assert.ok(artStoreSource.includes('generationMessageSequence: number'))
assert.ok(artStoreSource.includes('generationMessageSequence: 0'))
assert.ok(artStoreSource.includes('state.generationMessageSequence += 1'))
assert.ok(generatorUi.includes(':key="artStore.generationMessageSequence"'))
assert.ok(generatorUi.includes('aria-label="Dismiss generation notice"'))
assert.ok(generatorUi.includes('@click="artStore.clearGenerationMessage"'))
assert.ok(generatorUi.includes('aria-live="polite"'))
assert.ok(generatorUi.includes('name="generation-notice"'))
assert.ok(generatorUi.includes('prefers-reduced-motion: reduce'))
assert.ok(generatorUi.includes('const submittingBatch = ref(false)'))
assert.ok(generatorUi.includes('submittingBatch.value = true'))
assert.ok(generatorUi.includes('submittingBatch.value = false'))
assert.ok(generatorUi.includes('!submittingBatch.value &&'))
assert.ok(
  generatorUi.includes("if (submittingBatch.value) return 'Queueing batch…'"),
)
assert.match(
  generatorUi,
  /if \(isBatch\) \{\s+submittingBatch\.value = true\s+artStore\.clearGenerationMessage\(\)/,
)
assert.match(generatorUi, /finally \{\s+submittingBatch\.value = false\s+\}/)

const poolSource = readFileSync('server/utils/artRandomPools.ts', 'utf8')
assert.ok(poolSource.includes("source: 'object'"))
assert.ok(poolSource.includes('isMature: row.isMature'))
assert.ok(poolSource.includes('isMature: facet.isMature'))
assert.ok(poolSource.includes('facet.compactArtPrompt'))
assert.ok(poolSource.includes('loadObjectPool(fixed.type, options, fixed.id)'))
assert.ok(poolSource.includes(': { id: fixedId }'))
assert.ok(poolSource.includes('visibilityWhere('))
assert.ok(poolSource.includes('isPublic: row.isPublic === true'))
assert.ok(poolSource.includes('Selected catalog reference is unavailable.'))
assert.equal(
  [...poolSource.matchAll(/\.\.\.where,\s*\.\.\.fixedFilter/g)].length,
  6,
)
assert.ok(poolSource.includes('await artObjectReferenceWhere(source, options)'))
assert.ok(
  poolSource.includes(
    "facetTaxonomiesForKey(entry.key, entry.kind === 'facet')",
  ),
)

const formattedRandomOptions = await format(
  readFileSync('utils/artRandomOptions.ts', 'utf8'),
  {
    parser: 'typescript',
    semi: false,
    singleQuote: true,
    tabWidth: 2,
    useTabs: false,
    printWidth: 80,
  },
)
console.log('PRETTIER_ART_RANDOM_OPTIONS_START')
console.log(formattedRandomOptions)
console.log('PRETTIER_ART_RANDOM_OPTIONS_END')

const fixedPicker = readFileSync(
  'components/art/art-fixed-reference-picker.vue',
  'utf8',
)
const fixedCatalog = readFileSync('server/utils/artFixedReferences.ts', 'utf8')
const fixedRoute = readFileSync(
  'server/api/art/fixed-references.get.ts',
  'utf8',
)
assert.ok(randomizerUi.includes('<art-fixed-reference-picker'))
assert.ok(randomizerUi.includes('@select="insertPlaceholder"'))
assert.ok(fixedPicker.includes('useArtFixedReferenceStore'))
assert.ok(fixedPicker.includes('fixedArtObjectKey(item.type, item.id)'))
assert.ok(fixedPicker.includes('nextAfter !== null'))
assert.ok(fixedCatalog.includes('isPublic: true'))
assert.ok(fixedCatalog.includes('isMature: false'))
assert.ok(fixedCatalog.includes('isActive: true'))
assert.ok(fixedCatalog.includes('image.isPublic !== true'))
assert.ok(fixedCatalog.includes('image.isMature !== false'))
assert.ok(!fixedCatalog.includes('artPrompt: true'))
assert.ok(fixedRoute.includes('getOptionalApiUser(event)'))
assert.ok(fixedRoute.includes('private, no-store'))

console.log('Randomized art batch contract verified.')

const replaySource = readFileSync(
  'server/utils/artRandomReferenceReplay.ts',
  'utf8',
)
assert.ok(replaySource.includes('buildArtRandomPools(keys,'))
assert.ok(replaySource.includes('pick.sourceId === selection.sourceId'))
assert.ok(replaySource.includes('viewerShowsMature(user, replay.showMature)'))
assert.ok(replaySource.includes('normalizePrompt(variant.promptUsed)'))
const enqueueSource = readFileSync('server/api/art/enqueue.post.ts', 'utf8')
assert.match(
  enqueueSource,
  /payload\.randomReferenceProvenance\s*=\s*randomReferences\.provenance/,
)
assert.ok(
  artStoreSource.includes('randomReferenceReplay: variant.referenceReplay'),
)
assert.deepEqual(
  randomVariantVisibility(
    { selections: { private: { value: 'fox', isPublic: false } } },
    { isPublic: true },
  ),
  { isPublic: false, isMature: false },
)

assert.ok(
  fixedCatalog.includes('export async function artObjectReferenceWhere'),
)
assert.ok(
  fixedCatalog.includes('viewerShowsMature(viewer.user, viewer.showMature)'),
)
assert.ok(fixedRoute.includes("query.scope === 'visible'"))
assert.ok(fixedRoute.includes("showMature: query.showMature === 'true'"))
assert.ok(fixedPicker.includes('userStore.authenticatedUserId'))
assert.ok(fixedPicker.includes('clearPage()'))
assert.ok(artStoreSource.includes('randomBatchViewerEpoch'))

const storedPick = {
  kind: 'character',
  sourceId: 123,
  value: 'silver fox',
  isPublic: true,
  isMature: false,
}
assert.ok(storedArtRandomReferenceMatches(storedPick, storedPick))
assert.ok(!storedArtRandomReferenceMatches(storedPick, undefined))
for (const change of [
  { kind: 'dream' },
  { sourceId: 124 },
  { value: 'different clause' },
  { isPublic: false },
  { isMature: true },
  { isPublic: undefined },
]) {
  assert.ok(
    !storedArtRandomReferenceMatches(storedPick, {
      ...storedPick,
      ...change,
    }),
  )
}
assert.ok(replaySource.includes('userIsAdmin(owner)'))
assert.ok(replaySource.includes('viewerShowsMature(owner)'))
assert.ok(replaySource.includes('fixedArtObjectKey(kind, id)'))
const claimSource = readFileSync('server/api/art/queue/claim.post.ts', 'utf8')
assert.match(
  claimSource,
  /await revalidateArtRandomJobReferences\(\s*payloadForGate,\s*candidate.userId,?\s*\)/,
)

const denied = (): never => {
  throw new Error('Reference unavailable')
}
const privatePick = { ...storedPick, sourceId: 124, isPublic: false }
const maturePick = {
  ...storedPick,
  kind: 'facet',
  sourceId: 125,
  isMature: true,
}
const storedSelections = {
  'object:character:123': storedPick,
  'object:character': privatePick,
  'facet:style': maturePick,
}
const accessible = new Map([
  [123, storedPick],
  [124, privatePick],
  [125, maturePick],
])
const resolve = async ({ id }: { id: number }) => accessible.get(id)
const initial = await verifyStoredRandomReferences(
  storedSelections,
  resolve,
  denied,
)
assert.deepEqual(initial, [storedPick, privatePick, maturePick])
assert.deepEqual(
  artReferenceVisibility({ isPublic: true, isMature: false }, initial),
  { isPublic: false, isMature: true },
)
// A retry uses the exact same saved picks, but current access may differ.
accessible.delete(124)
await assert.rejects(
  verifyStoredRandomReferences(storedSelections, resolve, denied),
  /Reference unavailable/,
)
accessible.set(124, privatePick)
accessible.delete(125)
await assert.rejects(
  verifyStoredRandomReferences(storedSelections, resolve, denied),
  /Reference unavailable/,
)
accessible.set(125, { ...maturePick, value: 'changed compact clause' })
await assert.rejects(
  verifyStoredRandomReferences(storedSelections, resolve, denied),
  /Reference unavailable/,
)
await assert.rejects(
  verifyStoredRandomReferences(
    storedSelections,
    async () => {
      throw new Error('database offline')
    },
    denied,
  ),
  /database offline/,
)
await assert.rejects(
  verifyStoredRandomReferences(
    { invalid: { ...storedPick, sourceId: -1 } },
    async () => {
      throw new Error('resolver should not run')
    },
    denied,
  ),
  /Reference unavailable/,
)
const fixedFacet = {
  id: 17,
  title: 'Moonlit tavern',
  taxonomy: 'SETTING',
  compactArtPrompt: 'amber windows, rain-dark timber',
  isPublic: false,
  isMature: false,
}
assert.deepEqual(verifyStoredFixedFacets([fixedFacet], [fixedFacet], denied), [
  fixedFacet,
])
assert.throws(
  () => verifyStoredFixedFacets([fixedFacet], [], denied),
  /Reference unavailable/,
)
for (const change of [
  { isPublic: true },
  { isMature: true },
  { taxonomy: 'GENRE' },
  { compactArtPrompt: 'new direction' },
]) {
  assert.throws(
    () =>
      verifyStoredFixedFacets(
        [fixedFacet],
        [{ ...fixedFacet, ...change }],
        denied,
      ),
    /Reference unavailable/,
  )
}
assert.throws(
  () =>
    verifyStoredFixedFacets(
      [{ ...fixedFacet, isPublic: undefined, isMature: undefined }],
      [],
      denied,
    ),
  /Reference unavailable/,
)
assert.match(
  claimSource,
  /await revalidateArtFixedJobFacets\(\s*payloadForGate,\s*candidate.userId,?\s*\)/,
)
assert.ok(claimSource.includes('if (validatingReferences)'))
assert.ok(
  claimSource.indexOf('await revalidateArtFixedJobFacets(') <
    claimSource.indexOf('const claimTime = new Date()'),
)
const fixedSelection = readFileSync('server/utils/artFacetSelection.ts', 'utf8')
assert.ok(
  fixedSelection.includes(
    'verifyStoredFixedFacets(snapshots, current, invalid)',
  ),
)
assert.ok(fixedSelection.includes('userId: userId!'))

assert.deepEqual(parseFixedArtObjectKey('object:location:123'), {
  type: 'location',
  id: 123,
})
assert.equal(fixedArtObjectKey('location', 123), 'object:location:123')
