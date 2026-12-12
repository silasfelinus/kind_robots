import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  COMPACT_ART_ENTITY_TYPES,
  COMPACT_ART_PROMPT_MAX,
  compactArtIdentityCandidate,
  compactArtBatchReferenceBudget,
  compactArtReferenceAllowance,
  compactArtReferenceBudget,
  randomCheckpointBudgetFamily,
  compactArtReferenceClause,
  isCompactArtEntityType,
  normalizeCompactArtPrompt,
} from '../compactArtPrompt'
import { composeArtPromptWithFacets } from '../artFacetPrompt'

assert.equal(normalizeCompactArtPrompt(null), null)
assert.equal(normalizeCompactArtPrompt('  '), null)
assert.equal(normalizeCompactArtPrompt('  silver\n   fox  '), 'silver fox')
assert.equal(normalizeCompactArtPrompt('x'.repeat(280))?.length, 280)
assert.equal(normalizeCompactArtPrompt('🦊'.repeat(280)), '🦊'.repeat(280))
assert.throws(() => normalizeCompactArtPrompt('🦊'.repeat(281)))
assert.throws(() => normalizeCompactArtPrompt({ prompt: 'fox' }))
assert.throws(() => normalizeCompactArtPrompt(undefined))
assert.equal(isCompactArtEntityType('resource'), false)
assert.equal(isCompactArtEntityType('character'), true)
assert.equal(compactArtIdentityCandidate('Zuzu', []), null)
assert.equal(compactArtIdentityCandidate('Zuzu', ['zuzu']), null)
assert.equal(
  compactArtIdentityCandidate('Zuzu', ['fox', 'ronin', 'FOX', null]),
  'Zuzu, fox, ronin',
)
assert.equal(
  compactArtIdentityCandidate('Zuzu', ['x'.repeat(500), 'fox']),
  'Zuzu, fox',
)
const candidate = compactArtIdentityCandidate('x'.repeat(90), [
  'y'.repeat(90),
  'z'.repeat(90),
  'w'.repeat(90),
])
assert.ok(candidate && [...candidate].length <= COMPACT_ART_PROMPT_MAX)

const schema = readFileSync('prisma/schema.prisma', 'utf8')
const migration = readFileSync(
  'prisma/migrations/20261210235500_compact_catalog_art_prompts/migration.sql',
  'utf8',
)
for (const type of COMPACT_ART_ENTITY_TYPES) {
  const model = type[0]!.toUpperCase() + type.slice(1)
  const block = schema.match(
    new RegExp('model ' + model + ' \\{[\\s\\S]*?\\n\\}'),
  )
  if (!block) throw new Error(`Missing schema model: ${model}`)
  assert.match(block[0], /artPrompt\s+String\?\s+@db.Text/)
  assert.match(block[0], /compactArtPrompt\s+String\?\s+@db.VarChar\(280\)/)
  assert.ok(
    migration.includes(
      'ALTER TABLE `' +
        model +
        '` ADD COLUMN `compactArtPrompt` VARCHAR(280) NULL;',
    ),
  )
}
console.log('Compact catalog art prompt contracts passed.')

const manager = readFileSync('components/art/entity-art-manager.vue', 'utf8')
const editor = readFileSync(
  'components/art/compact-art-prompt-editor.vue',
  'utf8',
)
const store = readFileSync('stores/compactArtPromptStore.ts', 'utf8')
assert.ok(manager.includes('<compact-art-prompt-editor'))
assert.ok(manager.includes('isCompactArtEntityType(props.entityType)'))
assert.ok(manager.includes('props.entity.userId === userStore.userId'))
assert.ok(manager.includes('userStore.showMature'))
assert.ok(editor.includes('@submit.prevent="save"'))
assert.ok(editor.includes('useCompactArtPromptStore'))
assert.ok(editor.includes("emit('saved', value)"))
assert.ok(store.includes("method: 'PATCH'"))
assert.ok(store.includes('!response.success'))

assert.equal(
  compactArtReferenceClause('Zuzu', 'silver fox, violet scarf', null),
  'silver fox, violet scarf',
)
assert.equal(compactArtReferenceClause('Zuzu', null), 'Zuzu')
assert.equal(compactArtReferenceClause('title', null, 'canonical'), 'canonical')
assert.equal([...compactArtReferenceClause('🦊'.repeat(400), null)].length, 280)
assert.equal(compactArtReferenceClause('abcdefgh', null, null, 3), 'abc')
assert.equal(compactArtReferenceAllowance(240, 10), 22)
assert.ok(
  compactArtReferenceBudget('comfy', 'sd15') <
    compactArtReferenceBudget('flux'),
)
const basePrompt = 'A fox walks through a tavern'
const facets = [
  {
    id: 1,
    title: 'Bar',
    taxonomy: 'SETTING',
    artPrompt: 'never copy this long prompt',
    compactArtPrompt: 'moonlit tavern',
  },
  {
    id: 2,
    title: 'Sloth',
    taxonomy: 'SPECIES',
    artPrompt: 'never copy this either',
    canonicalValue: 'sloth',
  },
  {
    id: 3,
    title: 'Sloth duplicate',
    taxonomy: 'SPECIES',
    canonicalValue: 'SLOTH',
  },
]
assert.equal(
  composeArtPromptWithFacets(basePrompt, facets),
  'A fox walks through a tavern, Facet direction: sloth, moonlit tavern',
)
assert.ok(
  composeArtPromptWithFacets(
    basePrompt,
    Array.from({ length: 50 }, (_, i) => ({
      id: i,
      title: String(i) + ' ' + 'x'.repeat(280),
      taxonomy: 'OTHER',
    })),
  ).length <=
    basePrompt.length + 2 + compactArtReferenceBudget(),
)
const pools = readFileSync('server/utils/artRandomPools.ts', 'utf8')
assert.ok(!pools.includes('artPrompt: true'))
assert.ok(pools.includes('row.compactArtPrompt'))
assert.ok(pools.includes('facet.compactArtPrompt'))
const selection = readFileSync('server/utils/artFacetSelection.ts', 'utf8')
assert.ok(selection.includes('compactArtPrompt: entry.compactArtPrompt'))
const randomize = readFileSync('server/api/art/randomize.post.ts', 'utf8')
assert.ok(
  randomize.includes(
    'randomCheckpointBudgetFamily(requestedEngine, checkpointFamily)',
  ),
)

// Fixed/random placeholders and selected Facets share the same allowance.
for (const budget of [240, 360, 480]) {
  const { referenceMaxChars, facetBudget } = compactArtBatchReferenceBudget(
    budget,
    3,
    2,
  )
  const references = [
    'x'.repeat(referenceMaxChars),
    'y'.repeat(referenceMaxChars),
    'z'.repeat(referenceMaxChars),
  ].join(', ')
  const composed = composeArtPromptWithFacets(
    references,
    [
      { id: 1, title: 'a'.repeat(280), taxonomy: 'OTHER' },
      { id: 2, title: 'b'.repeat(280), taxonomy: 'OTHER' },
    ],
    facetBudget,
  )
  assert.ok(composed.length <= budget)
  assert.ok(composed.includes('Facet direction: '))
  assert.equal(compactArtBatchReferenceBudget(budget, 0, 2).facetBudget, budget)
}
assert.equal(compactArtBatchReferenceBudget(240, 2, 0).referenceMaxChars, 119)
assert.equal(composeArtPromptWithFacets('base', facets, 0), 'base')
assert.ok(randomize.includes('normalizeArtFacetIds(body?.facetIds).length'))
const enqueue = readFileSync('server/api/art/enqueue.post.ts', 'utf8')
assert.ok(enqueue.includes('requestedFacets.facetBudget'))
const artStore = readFileSync('stores/artStore.ts', 'utf8')
assert.ok(artStore.includes('randomBatchFacetIds(base.workflow)'))
assert.ok(artStore.includes('plan.facetBudget'))

assert.equal(randomCheckpointBudgetFamily('comfy', 'unknown'), 'sd15')
assert.equal(randomCheckpointBudgetFamily('sdxl-img2img', 'archive'), 'sd15')
assert.equal(randomCheckpointBudgetFamily('a1111', 'unknown'), 'sd15')
assert.equal(randomCheckpointBudgetFamily('comfy', 'sdxl'), 'sdxl')
assert.equal(randomCheckpointBudgetFamily('krea2', 'unknown'), 'unknown')
const checkpointAuthority = readFileSync(
  'server/utils/artRandomCheckpoint.ts',
  'utf8',
)
assert.ok(checkpointAuthority.includes('detectCheckpointFamily'))
assert.ok(checkpointAuthority.includes('visibilityWhere'))
assert.ok(checkpointAuthority.includes("resourceType: 'CHECKPOINT'"))
assert.ok(randomize.includes('await resolveRandomCheckpointFamily('))
assert.ok(
  readFileSync('server/utils/artRandomReferenceReplay.ts', 'utf8').includes(
    'replay.checkpointFamily !== checkpointFamily',
  ),
)
