import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  normalizeDailyDreamDraft,
  normalizeDailyDreamInput,
} from '../dailyDreamRequest'

const input = {
  version: 1,
  provider: 'local',
  pitchCount: 3,
  sharedDirection: ' cosmic horror ',
  sharedFacetIds: [7, 4, 7],
  outputs: [
    { key: 'vibe', kind: 'Dream Vibe' },
    { key: 'bar', kind: 'Location', facetIds: [2] },
    { key: 'sloth', kind: 'Character', direction: 'lawful good' },
  ],
}
const result = normalizeDailyDreamDraft({ input })
assert.equal(result.isPublic, false)
assert.equal(result.isMature, false)
assert.equal(result.input.provider, 'local')
assert.equal(result.input.outputs.length * result.input.pitchCount, 9)
assert.deepEqual(result.input.sharedFacetIds, [4, 7])
assert.equal(result.input.sharedDirection, 'cosmic horror')
assert.equal(
  normalizeDailyDreamInput({ ...input, pitchCount: 0 }).pitchCount,
  0,
)
assert.throws(() => normalizeDailyDreamDraft({ input, isMature: 'false' }))
assert.throws(() => normalizeDailyDreamDraft({ input, status: 'DELIVERED' }))
assert.throws(() => normalizeDailyDreamInput({ ...input, provider: 'auto' }))
assert.throws(() => normalizeDailyDreamInput({ ...input, pitchCount: 6 }))
assert.throws(() => normalizeDailyDreamInput({ ...input, outputs: [] }))
assert.throws(() =>
  normalizeDailyDreamInput({
    ...input,
    outputs: [input.outputs[0], input.outputs[0]],
  }),
)
assert.throws(() =>
  normalizeDailyDreamInput({ ...input, sharedFacetIds: ['7'] }),
)
assert.throws(() =>
  normalizeDailyDreamInput({ ...input, sharedDirection: 'x'.repeat(2001) }),
)

const schema = readFileSync('prisma/schema.prisma', 'utf8')
assert.match(schema, /model DailyDreamRequest \{/)
assert.match(schema, /@@unique\(\[userId, requestKey\]\)/)
const policy = readFileSync('server/utils/dailyDreamRequests.ts', 'utf8')
assert.ok(policy.includes("userHasRole(auth.user, 'FAMILY')"))
assert.ok(policy.includes('viewerShowsMature(auth.user)'))
assert.ok(policy.includes('loadFacetCatalogEntries'))
const patch = readFileSync(
  'server/api/daily-dream-studio/requests/[id].patch.ts',
  'utf8',
)
assert.ok(patch.includes("revision, status: 'DRAFT'"))
assert.ok(patch.includes('dailyDreamDraftWhere(auth)'))
console.log('Daily Dream request draft contracts passed.')

const studio = readFileSync('components/dreams/daily-dream-studio.vue', 'utf8')
const store = readFileSync('stores/dailyDreamRequestStore.ts', 'utf8')
assert.ok(studio.includes('useDailyDreamRequestStore'))
assert.ok(studio.includes('v-model="sharedFacetIds"'))
assert.ok(studio.includes('v-model="output.facetIds"'))
assert.ok(studio.includes('No generation has been scheduled.'))
assert.ok(studio.includes('epoch !== accountEpoch'))
assert.ok(store.includes("method: existing ? 'PATCH' : 'POST'"))
assert.ok(store.includes('!result.success'))
