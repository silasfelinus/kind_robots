import assert from 'node:assert/strict'
import { planDailyDreamRecipeChain } from '../dailyDreamRecipeChain'

const taxonomies = ['GENRE', 'ANIMAL']
const text = { lane: 'text', provider: 'agent' }
const image = { lane: 'image', engine: 'comfy', checkpointId: 41 }
const mesh = { lane: 'mesh', profileKey: 'benchmark-approved' }
const scene = { lane: 'scene', profileKey: 'holodeck' }
const source = (key: string) => ({ from: 'source', key })
const prior = (key: string) => ({ from: 'step', key })

function plan(sources: unknown[], steps: unknown[]) {
  return planDailyDreamRecipeChain({ version: 1, sources, steps }, taxonomies)
}

const characters = {
  key: 'characters',
  mode: 'selected',
  kind: 'character',
  ids: [9, 7, 12],
}
const sheets = {
  key: 'sheets',
  operation: 'character-sheet',
  subject: source('characters'),
  profile: image,
  variants: 4,
}
const sheetPlan = plan([characters], [sheets])
assert.equal(sheetPlan.maxArtifacts, 12)
assert.equal(sheetPlan.steps[0]?.artifact.type, 'character-sheet')
assert.deepEqual(sheetPlan.steps[0]?.sourceKeys, ['characters'])
assert.deepEqual(
  planDailyDreamRecipeChain(sheetPlan.recipe, taxonomies),
  sheetPlan,
)
assert.deepEqual(sheetPlan.recipe.sources[0], characters)
assert.equal(sheetPlan.steps[0]?.capability, 'character-reference-image')

const random = {
  key: 'characters',
  mode: 'random',
  kind: 'character',
  count: 2,
}
const pitch = {
  key: 'pitch',
  operation: 'pitch',
  subject: source('characters'),
  profile: text,
  pitchesPerSource: 5,
  review: { maxSelectedPerInput: 2 },
  ingredients: [
    { key: 'animal', type: 'facet', mode: 'random', taxonomy: 'ANIMAL' },
    { key: 'phrase', type: 'phrase', text: 'vampire hunter' },
  ],
}
const create = {
  key: 'create',
  operation: 'materialize',
  subject: prior('pitch'),
  profile: text,
}
const references = {
  key: 'ref',
  operation: 'reference-image',
  subject: prior('create'),
  profile: image,
}
const model = {
  key: 'model',
  operation: 'mesh',
  subject: prior('ref'),
  profile: mesh,
}
const modelPlan = plan([random], [pitch, create, references, model])
assert.equal(modelPlan.steps[0]?.producedMaxItems, 10)
assert.equal(modelPlan.steps[0]?.maxItems, 4)
assert.equal(modelPlan.steps[0]?.reviewRequired, true)
assert.equal(modelPlan.steps[1]?.inputMaxItems, 4)
assert.equal(modelPlan.steps[3]?.artifact.type, 'mesh')
assert.equal(modelPlan.steps[3]?.capability, 'validated-static-glb')
assert.equal(modelPlan.maxArtifacts, 22)
assert.deepEqual(modelPlan.steps[3]?.sourceKeys, ['characters'])
assert.deepEqual(modelPlan.recipe.steps[0]?.ingredients, pitch.ingredients)

const location = { key: 'location', mode: 'fixed', kind: 'location', id: 21 }
const scenePlan = {
  key: 'plan',
  operation: 'scene-plan',
  subject: source('location'),
  profile: text,
}
const world = {
  key: 'world',
  operation: 'walkable-scene',
  subject: prior('plan'),
  assets: [prior('model')],
  profile: scene,
}
const worldPlan = plan(
  [random, location],
  [pitch, create, references, model, scenePlan, world],
)
assert.equal(worldPlan.steps[5]?.artifact.type, 'scene')
assert.equal(worldPlan.steps[5]?.maxItems, 1)
assert.equal(worldPlan.maxArtifacts, 24)
assert.deepEqual(worldPlan.steps[5]?.sourceKeys, ['location', 'characters'])
assert.deepEqual(worldPlan.steps[5]?.dependencies, [
  prior('plan'),
  prior('model'),
])

const approved = {
  key: 'approved',
  mode: 'approved-pitches',
  kind: 'character',
  ids: [51, 52],
}
assert.equal(
  plan([approved], [{ ...create, subject: source('approved') }]).maxArtifacts,
  2,
)
for (const bad of [
  { ...characters, ids: [1, 1] },
  { ...characters, ids: [0] },
  { ...characters, ids: [1.5] },
  { ...characters, ids: [] },
  { ...characters, ids: [2147483648] },
  { ...random, count: 101 },
  { ...random, count: 0 },
  { ...random, count: null },
  { ...random, mode: 'shell' },
  { ...random, command: 'no' },
])
  assert.throws(() => plan([bad], [sheets]))

for (const bad of [
  { ...sheets, operation: '__proto__' },
  { ...sheets, operation: 'shell' },
  { ...sheets, profile: text },
  { ...sheets, profile: { lane: 'image', engine: 'krea2' } },
  { ...sheets, profile: { ...image, path: 'model' } },
  { ...sheets, profile: { ...image, checkpointId: -1 } },
  { ...sheets, subject: prior('sheets') },
  { ...sheets, subject: source('missing') },
  { ...sheets, variants: 0 },
  { ...sheets, variants: 21 },
  { ...sheets, pitchesPerSource: 1 },
  { ...sheets, review: { maxSelectedPerInput: 5 } },
  { ...sheets, assets: [source('characters')] },
  {
    ...sheets,
    ingredients: [
      { key: 'bad', type: 'facet', mode: 'random', taxonomy: 'MISSING' },
    ],
  },
])
  assert.throws(() => plan([characters], [bad]))

assert.throws(() => plan([characters], [sheets, sheets]))
assert.throws(() => plan([characters, characters], [sheets]))
assert.throws(() => plan([characters], [{ ...sheets, key: 'characters' }]))
assert.throws(() => plan([characters], [create, pitch]))
assert.throws(() => plan([random], [{ ...pitch, review: undefined }, create]))
assert.throws(() => plan([random], [{ ...pitch, pitchesPerSource: 6 }]))
assert.throws(() =>
  plan([location], [{ ...sheets, subject: source('location') }]),
)
assert.throws(() =>
  plan(
    [random, location],
    [scenePlan, { ...world, assets: [source('characters')] }],
  ),
)
assert.throws(() =>
  plan(
    [random, location],
    [
      pitch,
      create,
      references,
      model,
      scenePlan,
      { ...world, assets: [prior('model'), prior('model')] },
    ],
  ),
)
assert.throws(() =>
  plan(
    [random],
    [
      pitch,
      {
        ...create,
        profile: { lane: 'text', provider: 'local', profileKey: '../../model' },
      },
    ],
  ),
)
assert.throws(() =>
  planDailyDreamRecipeChain(
    { version: 2, sources: [characters], steps: [sheets] },
    taxonomies,
  ),
)
assert.throws(() =>
  planDailyDreamRecipeChain(
    { version: 1, sources: [characters], steps: [sheets], script: 'no' },
    taxonomies,
  ),
)

const big = { ...random, count: 100 }
assert.throws(() =>
  plan(
    [big],
    [
      { ...pitch, review: { maxSelectedPerInput: 5 } },
      { ...create, variants: 20 },
      { ...sheets, subject: prior('create'), variants: 20 },
    ],
  ),
)

console.log(
  'Dream Studio typed recipe source, operation and dependency contracts passed.',
)
