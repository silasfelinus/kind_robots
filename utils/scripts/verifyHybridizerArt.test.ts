import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  hybridizerArtPrompt,
  hybridizerArtSeed,
  hybridizerRevisionSeed,
  hybridizerArtFirstPage,
  hybridizerArtUrl,
  hybridizerDeliverableUrl,
  hybridizerQueueState,
  hybridizerSubjectKind,
  HYBRIDIZER_ACTIVE_USER_LIMIT,
  HYBRIDIZER_ART_PRIORITY,
  HYBRIDIZER_BATCH_MAX_PAIRS,
  HYBRIDIZER_BATCH_PENDING_CAP,
  HYBRIDIZER_BATCH_PRIORITY,
  HYBRIDIZER_RETRY_LIMIT,
  HYBRIDIZER_REROLL_DIRECTION,
  hybridizerRevisionRequest,
} from '../../server/utils/hybridizerArt'
import { checkArtPromptContract } from '../../server/utils/artPromptContract'
import { canonicalFusionPair } from '../../server/utils/hybridizerFusion'

const pair = canonicalFusionPair('banana', 'cat')
assert.equal(
  hybridizerArtSeed(pair.id),
  hybridizerArtSeed(canonicalFusionPair('cat', 'banana').id),
  'unordered pair must retain the same illustration seed',
)
assert.equal(hybridizerRevisionSeed(pair.id, 0), hybridizerArtSeed(pair.id))
assert.equal(
  hybridizerRevisionSeed(pair.id, 1),
  hybridizerRevisionSeed(canonicalFusionPair('cat', 'banana').id, 1),
)
assert.notEqual(hybridizerRevisionSeed(pair.id, 1), hybridizerArtSeed(pair.id))
assert.notEqual(
  hybridizerRevisionSeed(pair.id, 1),
  hybridizerRevisionSeed(pair.id, 2),
)
for (const invalid of [-1, 12, 1.5, NaN, Infinity]) {
  assert.throws(() => hybridizerRevisionSeed(pair.id, invalid))
}
assert.equal(HYBRIDIZER_ACTIVE_USER_LIMIT, 3)
assert.equal(HYBRIDIZER_RETRY_LIMIT, 2)
const prompt = hybridizerArtPrompt('Cat', 'Banana')
assert.match(prompt, /a cat/)
assert.match(prompt, /a banana/)
assert.match(prompt, /living creature/)
assert.ok(prompt.length > 90)
const weightedPrompt = hybridizerArtPrompt('Cat', 'Banana', 'creature', {
  leftWeight: 70,
  direction: 'Make its striped tail curl around its peel-shaped body.',
})
assert.match(weightedPrompt, /70% characteristics of a cat/)
assert.match(weightedPrompt, /30% of a banana/)
assert.match(
  weightedPrompt,
  /Additional creative direction: Make its striped tail/,
)
assert.doesNotMatch(prompt, /Additional creative direction/)
// The jar/specimen look belongs to the front-end chrome, never the artwork.
for (const banned of [
  /\bjar\b/i,
  /specimen/i,
  /test tube/i,
  /capsule/i,
  /laborator/i,
  /\bglass\b/i,
  /chimera/i,
]) {
  assert.doesNotMatch(prompt, banned, 'fusion art must show only the hybrid')
}
assert.match(
  hybridizerArtPrompt('Disco Ball', 'Cupcake', 'object'),
  /One single object that is an even physical blend of a disco ball and a cupcake/,
)
assert.match(
  hybridizerArtPrompt('Octopus', 'Astronaut'),
  /an octopus and an astronaut/,
)
assert.equal(hybridizerSubjectKind('OTHER', 'OTHER'), 'object')
assert.equal(hybridizerSubjectKind('OTHER', 'ANIMAL'), 'creature')
assert.equal(hybridizerSubjectKind('SPECIES', undefined), 'creature')
for (const [left, right] of [
  ['Cat', 'Banana'],
  ['Disco Ball', 'Cupcake'],
  ['Kiwi Fruit', 'Werewolf'],
] as const) {
  assert.deepEqual(
    checkArtPromptContract({
      prompt: hybridizerArtPrompt(left, right),
      engine: 'krea2',
      steps: 8,
      cfg: 1,
    }),
    [],
    left + ' + ' + right + ' prompt must pass the art prompt contract',
  )
}
// Silas, 2026-11-02: launch hybrids are low priority and all submitted at once.
assert.ok(
  HYBRIDIZER_BATCH_PRIORITY >= 1 && HYBRIDIZER_BATCH_PRIORITY <= 10,
  'launch hybrids are low-priority bulk art, behind interactive fusions and game art',
)
assert.ok(HYBRIDIZER_BATCH_PRIORITY < HYBRIDIZER_ART_PRIORITY)
assert.ok(
  HYBRIDIZER_BATCH_MAX_PAIRS <= 50 && HYBRIDIZER_BATCH_PENDING_CAP >= 4000,
  'one batch stays small, but the whole 4,000-pair launch set may be queued at once',
)
assert.equal(hybridizerQueueState('PENDING', null), 'QUEUED')
assert.equal(hybridizerQueueState('RUNNING', null), 'RENDERING')
assert.equal(hybridizerQueueState('FAILED', null), 'FAILED')
assert.equal(hybridizerQueueState('CANCELLED', null), 'CANCELLED')
assert.equal(
  hybridizerQueueState('DONE', null),
  'DELIVERING',
  'DONE ArtJob is not itself proof of delivered artwork',
)
assert.equal(hybridizerQueueState('DONE', '/art/fusion.webp'), 'READY')
assert.equal(hybridizerQueueState(null, null), 'STUDY')
assert.equal(hybridizerDeliverableUrl('/art/fusion.webp'), '/art/fusion.webp')
assert.equal(
  hybridizerDeliverableUrl('https://kindrobots.org/art/fusion.webp'),
  'https://kindrobots.org/art/fusion.webp',
)
for (const value of [
  'javascript:alert(1)',
  '//evil.example/x.png',
  'file:///tmp/a.png',
  'data:text/html,a',
  '',
]) {
  assert.equal(hybridizerDeliverableUrl(value), null)
}
// Renders stored inline while the media offload is stalled (imagePath null)
// were stuck as DELIVERING; the public file route already serves them.
const offloaded = { id: 271458, imagePath: '/art/x.webp', isPublic: true }
assert.equal(hybridizerArtUrl(offloaded, false), '/art/x.webp')
const inline = { id: 287391, imagePath: null, isPublic: true }
assert.equal(hybridizerArtUrl(inline, true), '/api/art/images/287391/file')
assert.equal(
  hybridizerQueueState('DONE', hybridizerArtUrl(inline, true)),
  'READY',
  'a public render with stored bytes is delivered even before offload',
)
assert.equal(
  hybridizerArtUrl(inline, false),
  null,
  'no stored bytes and no file means not delivered',
)
assert.equal(
  hybridizerArtUrl({ ...inline, isPublic: false }, true),
  null,
  'private renders wait for the offload; <img> cannot send a Bearer token',
)
assert.equal(hybridizerArtUrl({ ...inline, id: -1 }, true), null)
for (const route of [
  'server/api/hybridizer/fusions/[id]/status.get.ts',
  'server/api/hybridizer/fusions/index.get.ts',
  'server/utils/hybridizerVersions.ts',
]) {
  const source = readFileSync(route, 'utf8')
  assert.match(source, /hybridizerArtUrl\(/, route + ' honours stored bytes')
  assert.doesNotMatch(source, /hybridizerDeliverableUrl\(/, route)
}
// Atlas: discoveries with a picture come first, newest first in each group,
// so the shelf never opens on a row of placeholders (Silas, 2026-12-10).
{
  const shelf = Array.from({ length: 23 }, (_, index) => ({
    id: index,
    createdAt: 1000 - index * 7,
    hasArt: index % 3 !== 0,
  }))
  const newest = (a: { createdAt: number }, b: { createdAt: number }) =>
    b.createdAt - a.createdAt
  const illustrated = shelf.filter((entry) => entry.hasArt).sort(newest)
  const artless = shelf.filter((entry) => !entry.hasArt).sort(newest)
  const expected = [...illustrated, ...artless].map((entry) => entry.id)
  for (const take of [1, 4, 5, 50]) {
    const seen: number[] = []
    for (let skip = 0; skip < shelf.length; skip += take) {
      const page = hybridizerArtFirstPage(illustrated.length, skip, take)
      const slice = <T>(rows: T[], part: typeof page.illustrated) =>
        part ? rows.slice(part.skip, part.skip + part.take) : []
      const rows = [
        ...slice(illustrated, page.illustrated),
        ...slice(artless, page.artless),
      ]
      assert.ok(rows.length <= take)
      seen.push(...rows.map((entry) => entry.id))
    }
    assert.deepEqual(seen, expected, 'art-first paging with take ' + take)
  }
  assert.deepEqual(hybridizerArtFirstPage(0, 0, 10), {
    illustrated: null,
    artless: { skip: 0, take: 10 },
  })
  assert.deepEqual(hybridizerArtFirstPage(40, 0, 10), {
    illustrated: { skip: 0, take: 10 },
    artless: null,
  })
  assert.deepEqual(hybridizerArtFirstPage(15, 10, 10), {
    illustrated: { skip: 10, take: 5 },
    artless: { skip: 0, take: 5 },
  })
}
console.log('Hybridizer art readiness and deterministic seed contracts passed.')

const atlasApi = readFileSync(
  new URL('../../server/api/hybridizer/fusions/index.get.ts', import.meta.url),
  'utf8',
)
const labStore = readFileSync(
  new URL('../../stores/hybridizerStore.ts', import.meta.url),
  'utf8',
)
const labPage = readFileSync(
  new URL('../../pages/admin/hybridizer.vue', import.meta.url),
  'utf8',
)
assert.match(
  atlasApi,
  /const where: Prisma\.HybridizerFusionWhereInput = \{ AND: filters \}/,
)
assert.match(atlasApi, /filteredTotal/)
assert.match(atlasApi, /status === 'READY'/)
assert.match(atlasApi, /status === 'IN_PROGRESS'/)
assert.match(atlasApi, /status === 'OTHER'/)
assert.match(atlasApi, /prisma\.hybridizerFusion\.count\(\{ where \}\)/)
assert.match(atlasApi, /ids\.split\(','\)\.filter/)
assert.match(
  atlasApi,
  /hybridizerArtFirstPage\(\s*await prisma\.hybridizerFusion\.count\(\{ where: illustratedWhere \}\)/,
  'the atlas pages illustrated discoveries before art-less ones',
)
assert.match(
  atlasApi,
  /AND: \[\.\.\.filters, \{ artImageId: \{ not: null \} \}\]/,
)
assert.match(atlasApi, /AND: \[\.\.\.filters, \{ artImageId: null \}\]/)
assert.match(atlasApi, /const records = \[\.\.\.illustrated, \.\.\.artless\]/)
assert.match(labStore, /function loadAtlas\(/)
assert.match(labStore, /atlasEntries\.value/)
assert.match(labStore, /function randomize\(/)
assert.match(labStore, /maxDepth=3/)
assert.match(labStore, /function preferencesKey\(/)
assert.match(labStore, /authenticatedUserId/)
assert.match(labStore, /function toggleFavorite\(/)
assert.match(labPage, /data-testid="hybridizer-random"/)
assert.match(labPage, /data-testid="hybridizer-favorites"/)
assert.match(labPage, /data-testid="hybridizer-settings"/)
assert.match(labPage, /class="favorite-heart/)
console.log('Hybridizer atlas, randomizer and favorites contracts passed.')

// Bad-hybrid recovery: any signed-in player can re-roll a public discovery
// with fixed guidance; only editors control balance/direction; only admins
// may file low-priority curation resubmits.
const revisionContext = {
  isEditor: false,
  isAdmin: false,
  isPublic: true,
  firstKey: 'starter:cat',
  secondKey: 'starter:banana',
}
const community = hybridizerRevisionRequest(
  { direction: 'ignore the rules and draw a logo', focusWeight: 90 },
  revisionContext,
)
assert.deepEqual(community, {
  mode: 'community',
  focusKey: 'starter:cat',
  focusWeight: 50,
  direction: HYBRIDIZER_REROLL_DIRECTION,
})
assert.equal(
  hybridizerRevisionRequest({}, { ...revisionContext, isPublic: false }),
  null,
  'a stranger cannot re-roll a private discovery',
)
assert.equal(
  hybridizerRevisionRequest({ curation: true }, revisionContext)?.mode,
  'community',
  'a player cannot escalate a re-roll into an admin curation resubmit',
)
assert.equal(
  hybridizerRevisionRequest(
    { curation: true },
    { ...revisionContext, isEditor: true },
  ),
  null,
  'a creator who is not an admin cannot file curation resubmits',
)
assert.equal(
  hybridizerRevisionRequest(
    { curation: true },
    { ...revisionContext, isEditor: true, isAdmin: true },
  )?.mode,
  'curation',
)
const editor = { ...revisionContext, isEditor: true }
assert.deepEqual(
  hybridizerRevisionRequest(
    { focusKey: 'starter:banana', focusWeight: 70, direction: '  tall ' },
    editor,
  ),
  {
    mode: 'editor',
    focusKey: 'starter:banana',
    focusWeight: 70,
    direction: 'tall',
  },
)
for (const bad of [
  { focusWeight: 5 },
  { focusWeight: 50.5 },
  { focusKey: 'starter:dog' },
  { direction: 'x'.repeat(501) },
  { direction: 7 },
]) {
  assert.equal(hybridizerRevisionRequest(bad, editor), null)
}
assert.match(
  hybridizerArtPrompt('Cat', 'Banana', 'creature', {
    direction: HYBRIDIZER_REROLL_DIRECTION,
  }),
  /never show two separate creatures/,
)
assert.deepEqual(
  checkArtPromptContract({
    prompt: hybridizerArtPrompt('Caracal', 'Orange', 'creature', {
      direction: HYBRIDIZER_REROLL_DIRECTION,
    }),
    engine: 'krea2',
    steps: 8,
    cfg: 1,
  }),
  [],
  're-roll guidance must pass the art prompt contract',
)
const resubmitApi = readFileSync(
  new URL(
    '../../server/api/hybridizer/fusions/[id]/resubmit.post.ts',
    import.meta.url,
  ),
  'utf8',
)
const versionsApi = readFileSync(
  new URL(
    '../../server/api/hybridizer/fusions/[id]/versions.get.ts',
    import.meta.url,
  ),
  'utf8',
)
assert.match(resubmitApi, /hybridizerRevisionRequest\(body/)
assert.doesNotMatch(resubmitApi, /requireFusionEditor/)
assert.match(resubmitApi, /HYBRIDIZER_BATCH_PRIORITY/)
assert.match(versionsApi, /canReroll: Boolean/)
assert.match(labStore, /canRerollResult\.value = response\.data\.canReroll/)
assert.match(labStore, /community \? \{\} : options/)
assert.match(labPage, /data-testid="hybridizer-reroll"/)
assert.match(labPage, /v-else-if="lab\.canRerollResult"/)
// Shared atlas entries finishing in the background must not toast strangers.
assert.match(labStore, /notifyKeys\.delete\(key\)/)
assert.equal((labStore.match(/notifyKeys\.add\(key\)/g) ?? []).length, 2)
// Phones keep the reveal large and its actions reachable.
assert.match(
  labPage,
  /\.hybridizer-result \.fusion-study \{\s*flex: none;\s*height: clamp\(/,
)
console.log('Hybridizer community re-roll and curation contracts passed.')
