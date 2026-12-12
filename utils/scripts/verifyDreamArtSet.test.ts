import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildDreamArtSetChunks, normalizeDreamArtSet } from '../dreamArtSet'

const raw = {
  version: 1,
  requestKey: 'set-1',
  engine: 'krea2',
  count: 50,
  prompt: 'A portrait of {object:character} in {facet:style}',
  seed: 418,
}
const input = normalizeDreamArtSet(raw)
assert.equal(input.isPublic, false)
assert.equal(input.isMature, false)
const pool = Array.from({ length: 50 }, (_, i) => ({
  kind: 'character',
  sourceId: i + 1,
  value: 'character ' + (i + 1),
  isPublic: true,
  isMature: false,
}))
const style = {
  kind: 'facet',
  sourceId: 70,
  value: 'ink wash',
  isPublic: true,
  isMature: false,
}
const resolve = (key: string) => (key === 'object:character' ? pool : [style])
const first = buildDreamArtSetChunks(input, resolve, [], 0)
assert.deepEqual(
  first.map((chunk) => chunk.images.length),
  [25, 25],
)
const images = first.flatMap((chunk) => chunk.images)
assert.equal(new Set(images.map((image) => image.ordinal)).size, 50)
assert.equal(new Set(images.map((image) => image.seed)).size, 50)
assert.equal(
  new Set(images.map((image) => image.selections['object:character']?.sourceId))
    .size,
  50,
)
assert.deepEqual(first, buildDreamArtSetChunks(input, resolve, [], 0))
assert.equal(
  buildDreamArtSetChunks(
    normalizeDreamArtSet({ ...raw, count: 10 }),
    resolve,
    [],
    0,
  )[0]?.images.length,
  10,
)
assert.throws(() => normalizeDreamArtSet({ ...raw, count: 51 }))
assert.throws(() => normalizeDreamArtSet({ ...raw, engine: 'comfy' }))
assert.throws(() => normalizeDreamArtSet({ ...raw, engine: 'openai' }))
assert.throws(() => normalizeDreamArtSet({ ...raw, plan: [] }))
assert.throws(() => buildDreamArtSetChunks(input, () => [], [], 0))
assert.throws(() =>
  buildDreamArtSetChunks(
    normalizeDreamArtSet({ ...raw, isPublic: true }),
    () => [{ ...style, isPublic: false }],
    [],
    0,
  ),
)
assert.throws(() =>
  buildDreamArtSetChunks(input, () => [{ ...style, isMature: true }], [], 0),
)
const route = readFileSync(
  'server/api/daily-dream-studio/art-sets/index.post.ts',
  'utf8',
)
assert.ok(route.includes('requireDailyDreamMember(event)'))
assert.ok(route.includes('private, no-store'))
assert.ok(route.includes('userId_requestKey'))
assert.ok(route.includes('update: {}'))
assert.ok(!route.includes('prisma.artJob.create'))
const planner = readFileSync('server/utils/dreamArtSetPlan.ts', 'utf8')
assert.ok(planner.includes('buildArtRandomPools(keys,'))
assert.ok(planner.includes('resolveArtFacetSelection'))
assert.ok(planner.includes('resolveRandomCheckpointFamily'))
console.log('Dream Studio art-set plan contract passed.')
