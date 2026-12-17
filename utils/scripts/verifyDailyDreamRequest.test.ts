import assert from 'node:assert/strict'
import {
  dailyDreamGalleryCategory,
  dailyDreamGalleryNearEnd,
  dailyDreamGallerySelectionState,
  mergeDailyDreamGalleryPage,
} from '../dailyDreamGalleryPaging'
import {
  dailyDreamRecipeRollForSelection,
  normalizeDailyDreamRecipeSlots,
  resolveDailyDreamRecipeRolls,
  type DailyDreamRecipeResolver,
} from '../dailyDreamRecipe'
import { readFileSync } from 'node:fs'
import { composeDailyDreamRecipeInput } from '../dailyDreamRecipeComposer'
import {
  parseDreamWorkshopAction,
  workshopFeedbackCounts,
} from '../dailyDreamWorkshopFeedback'
import {
  dailyDreamCanEditQueued,
  dailyDreamSameQueuedShape,
  dailyDreamQueueNeighbor,
  parseDailyDreamSwap,
} from '../dailyDreamQueueEdit'
import {
  dailyDreamQueueControls,
  dailyDreamCurrentPitches,
} from '../dailyDreamQueueUi'
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  dreamCardRelativePath,
  readDreamCardBytes,
} from '../../server/utils/dreamStudioCardBytes'
import {
  DREAM_STUDIO_CARD_ART,
  dreamStudioCardArt,
  dreamStudioCardArtUrl,
  dreamStudioCardReceiptMatches,
} from '../dreamStudioCardArt'
import {
  dailyDreamSharedCard,
  dailyDreamSharedWhere,
} from '../dailyDreamShared'
import {
  dailyDreamReferenceSlots,
  dailyDreamInputWithOutputModel,
  dailyDreamReviewModelSnapshot,
  readDailyDreamStoredInput,
  storeDailyDreamRandomSelections,
} from '../dailyDreamStoredInput'
import {
  dailyDreamDefaultReferenceKind,
  dailyDreamOutputLabel,
  dailyDreamReferenceLabel,
  effectiveDailyDreamFacetIds,
  normalizeDailyDreamDraft,
  normalizeDailyDreamInput,
  normalizeDailyDreamReferences,
} from '../dailyDreamRequest'

assert.deepEqual(
  (['Dream Vibe', 'Location', 'Character', 'Reward', 'Scenario'] as const).map(
    dailyDreamDefaultReferenceKind,
  ),
  ['vibe', 'location', 'character', 'reward', 'scenario'],
)
assert.equal(dailyDreamOutputLabel('Dream Vibe'), 'Dream')
assert.equal(dailyDreamOutputLabel('Location'), 'Location')
assert.equal(dailyDreamReferenceLabel('vibe'), 'Dream')
assert.equal(dailyDreamReferenceLabel('dream'), 'All Dreams')
assert.equal(dailyDreamDefaultReferenceKind(), 'character')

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

assert.deepEqual(result.input.sharedReferences, [])
assert.deepEqual(result.input.outputs[0]?.references, [])
const fixed = { mode: 'fixed', kind: 'character', id: 123 }
const random = { mode: 'random', kind: 'location' }
const referenced = normalizeDailyDreamInput({
  ...input,
  sharedReferences: [fixed, fixed, random],
  outputs: [{ ...input.outputs[0], references: [random] }],
})
assert.deepEqual(referenced.sharedReferences, [fixed, random])
assert.deepEqual(referenced.outputs[0]?.references, [random])
for (const bad of [
  { mode: 'fixed', kind: 'location', id: 0 },
  { mode: 'fixed', kind: 'character', id: '123' },
  { mode: 'fixed', kind: 'project', id: 2147483648 },
  { mode: 'random', kind: 'location', id: 123 },
  { mode: 'random', kind: 'user' },
  { ...fixed, isPublic: true },
  { ...fixed, prompt: 'forged text' },
]) {
  assert.throws(() => normalizeDailyDreamReferences([bad]))
}
assert.throws(() =>
  normalizeDailyDreamReferences(Array.from({ length: 13 }, () => fixed)),
)
assert.throws(() =>
  normalizeDailyDreamInput({
    ...input,
    outputs: Array.from({ length: 5 }, (_, i) => ({
      key: 'output-' + i,
      kind: 'Character',
      references: Array.from({ length: 10 }, (_, id) => ({
        mode: 'fixed',
        kind: 'character',
        id: id + 1,
      })),
    })),
  }),
)
assert.deepEqual(normalizeDailyDreamInput(referenced), referenced)

const schema = readFileSync('prisma/schema.prisma', 'utf8')
assert.match(schema, /model DailyDreamRequest \{/)
assert.match(schema, /@@unique\(\[userId, requestKey\]\)/)
const policy = readFileSync('server/utils/dailyDreamRequests.ts', 'utf8')
assert.ok(policy.includes("userHasRole(auth.user, 'FAMILY')"))
assert.ok(policy.includes('viewerShowsMature(auth.user)'))
assert.ok(policy.includes('loadFacetCatalogEntries'))
assert.ok(policy.includes('assertDailyDreamReferences('))
assert.ok(policy.includes('!draft.isPublic || entry.isPublic'))
const references = readFileSync('server/utils/dailyDreamReferences.ts', 'utf8')
assert.ok(references.includes('visibilityWhere('))
assert.ok(references.includes('scope.isPublic ? { isPublic: true }'))
assert.ok(references.includes('includeMature ? {} : { isMature: false }'))
assert.ok(
  references.includes('scope.isMature && viewerShowsMature(scope.user)'),
)
assert.ok(references.includes("dreamType: 'LOCATION'"))
assert.ok(references.includes("dreamType: 'PITCH'"))
assert.ok(references.includes('fixedIds.some((id) => !found.has(id))'))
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
assert.ok(studio.includes('sharedReferences: sharedReferences.value'))
assert.ok(studio.includes('references: [...(output.references ?? [])]'))
assert.ok(studio.includes('No generation has been scheduled.'))
assert.ok(studio.includes('epoch !== accountEpoch'))
assert.ok(store.includes("method: existing ? 'PATCH' : 'POST'"))
assert.ok(store.includes('!result.success'))

assert.deepEqual(effectiveDailyDreamFacetIds([4, 7], [7, 2]), [4, 7, 2])
assert.deepEqual(effectiveDailyDreamFacetIds([], []), [])
assert.ok(studio.includes('v-model="sharedReferences"'))
assert.ok(studio.includes('output.references = $event'))
assert.ok(studio.includes('effectiveDailyDreamFacetIds('))
assert.ok(studio.includes(':allow-artwork-request="false"'))
assert.ok(studio.includes('remainingReferences'))
const referenceRoute = readFileSync(
  'server/api/daily-dream-studio/references.get.ts',
  'utf8',
)
assert.ok(referenceRoute.includes('requireDailyDreamMember(event)'))
assert.ok(referenceRoute.includes('private, no-store'))
assert.ok(referenceRoute.includes('viewerShowsMature(auth.user)'))
assert.ok(references.includes('await dailyDreamReferenceWhere(kind, scope)'))
// Art shows when public and non-mature, or the viewer's own (mature only
// with the viewer's adult preference).
assert.ok(references.includes('export function dailyDreamReferenceImageUrl('))
assert.ok(references.includes('image.isPublic'))
assert.ok(references.includes('image.isMature'))
assert.ok(references.includes('scope.isMature'))
const referencePicker = readFileSync(
  'components/dreams/daily-dream-reference-picker.vue',
  'utf8',
)
assert.ok(referencePicker.includes('DAILY_DREAM_MAX_REFERENCES'))
assert.ok(referencePicker.includes('kind.value = defaultKind.value'))
assert.ok(studio.includes(':output-kind="output.kind"'))
assert.ok(referencePicker.includes("mode: 'random'"))
assert.ok(referencePicker.includes("mode: 'fixed'"))
assert.ok(referencePicker.includes('epoch !== requestEpoch'))
assert.ok(referencePicker.includes('requests.referenceArtwork('))
assert.ok(referencePicker.includes('artController?.abort()'))
assert.ok(referencePicker.includes('URL.revokeObjectURL(url)'))
assert.ok(referencePicker.includes(':reload-key="artReloadKey"'))
assert.ok(referencePicker.includes('@open="inspect"'))
assert.ok(referencePicker.includes('@scroll.passive="loadMoreOnScroll"'))
assert.ok(
  referencePicker.includes('previousFocus?.focus({ preventScroll: true })'),
)
assert.ok(referencePicker.includes('nextAfter.value !== after'))
assert.ok(referencePicker.includes('search.value.trim() !== loadedSearch'))
assert.ok(
  referencePicker.includes('if (epoch === requestEpoch) loadMoreOnScroll()'),
)
assert.ok(referencePicker.includes('browserTrigger.value?.focus'))
const mergedGalleryPage = mergeDailyDreamGalleryPage(
  [{ id: 1 }, { id: 2 }],
  [{ id: 2 }, { id: 3 }, { id: 3 }],
  2,
  3,
)
assert.deepEqual(mergedGalleryPage, {
  items: [{ id: 1 }, { id: 2 }, { id: 3 }],
  nextAfter: 3,
})
assert.equal(mergeDailyDreamGalleryPage([], [], 3, 3).nextAfter, null)
assert.equal(mergeDailyDreamGalleryPage([], [], 3, 2).nextAfter, null)
assert.equal(mergeDailyDreamGalleryPage([], [], 3, null).nextAfter, null)
assert.ok(
  dailyDreamGalleryNearEnd({
    scrollHeight: 100,
    scrollTop: 0,
    clientHeight: 400,
  }),
)
assert.ok(
  !dailyDreamGalleryNearEnd({
    scrollHeight: 1000,
    scrollTop: 0,
    clientHeight: 400,
  }),
)
assert.ok(
  !dailyDreamGalleryNearEnd({ scrollHeight: 0, scrollTop: 0, clientHeight: 0 }),
)
assert.equal(dailyDreamGalleryCategory('GENRE', ['ANIMAL', 'STYLE']), null)
assert.equal(dailyDreamGalleryCategory('GENRE', ['GENRE', 'STYLE']), 'GENRE')
assert.ok(references.includes('loadFacetCatalogEntries('))
const facetPicker = readFileSync(
  'components/art/art-facet-selector.vue',
  'utf8',
)
assert.ok(facetPicker.includes('selectedTaxonomy'))
assert.ok(
  facetPicker.includes('filteredMatches.value.slice(0, visibleCount.value)'),
)
assert.ok(!facetPicker.includes('.slice(0, 14)'))
assert.ok(!facetPicker.includes('perGroupCap'))
assert.ok(store.includes("Authorization: 'Bearer ' + token"))
assert.ok(store.includes('viewer === userStore.authenticatedUserId'))
assert.ok(store.includes('token === userStore.token'))
const referenceArt = readFileSync('utils/dailyDreamReferenceArt.ts', 'utf8')
assert.ok(referenceArt.includes('const CONCURRENCY = 3'))
assert.ok(referenceArt.includes('urls.filter(isDreamReferenceFile)'))
assert.ok(referenceArt.includes('response.status !== 429'))
assert.ok(referenceArt.includes('if (!signal.aborted) receive(url, blob)'))

// Random selections are server-only and must exactly cover the original slots.
const randomSlots = dailyDreamReferenceSlots(referenced).filter(
  (slot) => slot.reference.mode === 'random',
)
assert.deepEqual(
  randomSlots.map((slot) => slot.key),
  ['shared:location:random', 'output:vibe:location:random'],
)
const pins = { 'shared:location:random': 31, 'output:vibe:location:random': 44 }
const stored = storeDailyDreamRandomSelections(referenced, pins)
assert.deepEqual(readDailyDreamStoredInput(stored), {
  input: referenced,
  randomIds: pins,
})
assert.deepEqual(readDailyDreamStoredInput(referenced), {
  input: referenced,
  randomIds: null,
})
assert.throws(() => normalizeDailyDreamInput(stored))
assert.throws(() => storeDailyDreamRandomSelections(referenced, {}))
assert.throws(() =>
  storeDailyDreamRandomSelections(referenced, { ...pins, other: 1 }),
)
assert.throws(() =>
  storeDailyDreamRandomSelections(referenced, {
    ...pins,
    'shared:location:random': 0,
  }),
)

const studioPage = readFileSync('content/daily-dream-studio.md', 'utf8')
const studioTab = readFileSync(
  'content/channels/projects/daily-dream-studio.md',
  'utf8',
)
const directory = readFileSync(
  'components/home/home-visitor-directory.vue',
  'utf8',
)
assert.match(studioPage, /^title: Dream Studio$/m)
assert.match(studioTab, /^label: Dream Studio$/m)
assert.match(studioTab, /^title: Dream Studio$/m)
assert.match(studioTab, /^route: \/daily-dream-studio$/m)
assert.match(studioTab, /^tabKey: daily-dream-studio$/m)
// Owner direction 2026-12-17: Dream Studio left the homepage highlights; its
// route and channel tab above remain the supported entry points.
assert.doesNotMatch(directory, /title: 'Dream Studio'/)
assert.ok(!studio.includes('Daily Dream Studio'))
assert.ok(studio.includes('draft.schedule.etaDay'))
assert.ok(studio.includes('draft.schedule.providerState.replaceAll'))
assert.match(studio, /watch\(\s*canCreate,/)

const sharedRow = {
  id: 42,
  status: 'QUEUED',
  isPublic: true,
  isMature: false,
  submittedAt: new Date('2026-12-12T07:00:00Z'),
  input: { sharedDirection: 'private direction' },
  leaseToken: 'private lease',
  Outputs: [
    { kind: 'Character', status: 'PENDING', selectionComment: 'private' },
  ],
}
assert.deepEqual(dailyDreamSharedCard(sharedRow, false), {
  id: 42,
  status: 'QUEUED',
  isMature: false,
  submittedAt: '2026-12-12T07:00:00.000Z',
  by: null,
  direction: 'private direction',
  outputs: [
    {
      kind: 'Character',
      status: 'PENDING',
      pitches: [],
      chosenPitchId: null,
      creation: null,
    },
  ],
})
assert.ok(
  !JSON.stringify(dailyDreamSharedCard(sharedRow, false)).includes(
    'private lease',
  ),
)
assert.equal(
  dailyDreamSharedCard({ ...sharedRow, isPublic: false }, true),
  null,
)
assert.equal(
  dailyDreamSharedCard({ ...sharedRow, isMature: true }, false),
  null,
)
assert.equal(
  dailyDreamSharedCard({ ...sharedRow, status: 'DRAFT' }, true),
  null,
)
assert.equal(
  dailyDreamSharedCard({ ...sharedRow, status: 'CANCELLED' }, true),
  null,
)
assert.equal(
  dailyDreamSharedCard({ ...sharedRow, submittedAt: null }, true),
  null,
)
assert.ok(dailyDreamSharedCard({ ...sharedRow, isMature: true }, true))
assert.deepEqual(dailyDreamSharedWhere(false), {
  isPublic: true,
  submittedAt: { not: null },
  status: {
    in: [
      'QUEUED',
      'PITCHING',
      'AWAITING_SELECTION',
      'QUEUED_FOR_CREATION',
      'MATERIALIZING',
      'RENDERING',
      'DELIVERED',
      'FAILED',
    ],
  },
  User: { isActive: true },
  isMature: false,
})
assert.ok(!('isMature' in dailyDreamSharedWhere(true)))
const sharedRoute = readFileSync(
  'server/api/daily-dream-studio/requests/shared.get.ts',
  'utf8',
)
assert.ok(sharedRoute.includes('requireDailyDreamMember(event)'))
assert.ok(sharedRoute.includes('viewerShowsMature(auth.user)'))
assert.ok(sharedRoute.includes('private, no-store'))
assert.ok(sharedRoute.includes('dailyDreamSharedWhere(showMature)'))
assert.ok(!sharedRoute.includes('include:'))
assert.ok(studio.includes('<daily-dream-shared-workshop'))
const workshop = readFileSync(
  'components/dreams/daily-dream-shared-workshop.vue',
  'utf8',
)
assert.ok(workshop.includes('epoch !== requestEpoch'))
assert.ok(workshop.includes("flush: 'sync'"))

assert.equal(Object.keys(DREAM_STUDIO_CARD_ART).length, 5)
assert.equal(
  new Set(Object.values(DREAM_STUDIO_CARD_ART).map((card) => card.imageId))
    .size,
  5,
)
assert.equal(
  dreamStudioCardArtUrl('Character'),
  '/api/daily-dream-studio/card-art/character',
)
assert.equal(dreamStudioCardArt('289190'), undefined)
assert.equal(dreamStudioCardArt('../character'), undefined)
const commissioned = DREAM_STUDIO_CARD_ART.Character
const commissionedJob = {
  id: commissioned.jobId,
  artImageId: commissioned.imageId,
  projectSlug: 'daily-dream-studio',
  status: 'DONE',
}
const commissionedImage = {
  id: commissioned.imageId,
  isActive: true,
  isMature: false,
  isPublic: false,
}
assert.ok(
  dreamStudioCardReceiptMatches(
    commissioned,
    commissionedJob,
    commissionedImage,
  ),
)
for (const patch of [
  { isActive: false },
  { isMature: true },
  { isMature: null },
  { isPublic: true },
  { id: 1 },
]) {
  assert.ok(
    !dreamStudioCardReceiptMatches(commissioned, commissionedJob, {
      ...commissionedImage,
      ...patch,
    }),
  )
}
for (const patch of [
  { status: 'RUNNING' },
  { artImageId: 1 },
  { projectSlug: 'other' },
]) {
  assert.ok(
    !dreamStudioCardReceiptMatches(
      commissioned,
      { ...commissionedJob, ...patch },
      commissionedImage,
    ),
  )
}
const composerMedia = readFileSync(
  'server/api/daily-dream-studio/card-art/[kind].get.ts',
  'utf8',
)
assert.ok(composerMedia.includes('private, no-store'))
assert.ok(composerMedia.includes("userHasRole(auth.user, 'FAMILY')"))
assert.ok(composerMedia.includes('dreamStudioCardReceiptMatches'))
assert.ok(!composerMedia.includes('sendRedirect'))
assert.match(
  composerMedia,
  /where: \{\s*id: card\.imageId,\s*isPublic: false,\s*isMature: false,\s*isActive: true,/,
)
assert.doesNotMatch(composerMedia, /prisma\.artImage\.(?:update|upsert)/)
assert.ok(studio.includes('<dream-studio-output-card-art'))
const composerCard = readFileSync(
  'components/dreams/dream-studio-output-card-art.vue',
  'utf8',
)
assert.ok(composerCard.includes('fallbackFailed'))
assert.ok(composerCard.includes('dreamStudioCardArtUrl(props.kind)'))

assert.equal(
  dreamCardRelativePath('/images/generated/2026/12/card.webp'),
  'generated/2026/12/card.webp',
)
for (const value of [
  null,
  'https://other.example/card.webp',
  '/images/../secret.png',
  '/images/%2e%2e/secret.png',
  '/images/a.png?x=1',
  '/images//a.webp',
  '/images/a.svg',
]) {
  assert.equal(dreamCardRelativePath(value), null)
}
assert.ok(
  composerMedia.includes(
    'await readDreamCardBytes(image, getImageStorageRoot())',
  ),
)
assert.ok(composerMedia.includes('updatedAt: image.updatedAt'))
assert.ok(studio.includes('data-testid="dream-studio-compose-actions"'))
assert.ok(studio.includes('kr-pane-scroll max-h-full min-h-0 flex-1'))
assert.ok(studio.includes('kr-panes'))
const contentHost = readFileSync('pages/[...slug].vue', 'utf8')
assert.match(
  contentHost,
  /contentPath === '\/daily-dream-studio'\s*\? \{ overflow: 'clip'/,
)
assert.ok(studio.includes(':kind="kind"'))
async function verifyComposerBytes() {
  const temp = await mkdtemp(path.join(tmpdir(), 'dream-card-'))
  try {
    const root = path.join(temp, 'images')
    await mkdir(root)
    const bytes = Buffer.from('test media fixture')
    await writeFile(path.join(root, 'card.webp'), bytes)
    assert.deepEqual(
      await readDreamCardBytes(
        { imageData: null, imagePath: '/images/card.webp' },
        root,
      ),
      bytes,
    )
    assert.deepEqual(
      await readDreamCardBytes(
        {
          imageData: 'data:image/png;base64,' + bytes.toString('base64'),
          imagePath: null,
        },
        root,
      ),
      bytes,
    )
    await writeFile(path.join(temp, 'outside.webp'), bytes)
    await symlink(
      path.join(temp, 'outside.webp'),
      path.join(root, 'escape.webp'),
    )
    assert.equal(
      await readDreamCardBytes(
        { imageData: null, imagePath: '/images/escape.webp' },
        root,
      ),
      null,
    )
    assert.equal(
      await readDreamCardBytes(
        { imageData: null, imagePath: '/images/missing.webp' },
        root,
      ),
      null,
    )
    assert.equal(
      await readDreamCardBytes(
        { imageData: 'not valid base64!', imagePath: null },
        root,
      ),
      null,
    )
  } finally {
    await rm(temp, { recursive: true, force: true })
  }
}
void verifyComposerBytes().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

assert.equal(dailyDreamQueueControls('DRAFT', 3).edit, true)
assert.equal(dailyDreamQueueControls('QUEUED', 3).cancel, true)
assert.equal(dailyDreamQueueControls('PITCHING', 3).cancel, false)
assert.equal(dailyDreamQueueControls('RENDERING', 3).retry, false)
assert.equal(dailyDreamQueueControls('FAILED', 3).retry, true)
assert.equal(dailyDreamQueueControls('QUEUED_FOR_CREATION', 0).review, false)
assert.equal(dailyDreamQueueControls('QUEUED_FOR_CREATION', 3).review, true)
const rounds = [
  { id: 1, round: 1, ordinal: 1 },
  { id: 4, round: 2, ordinal: 2 },
  { id: 3, round: 2, ordinal: 1 },
]
assert.deepEqual(
  dailyDreamCurrentPitches({
    status: 'READY',
    pitchRound: 2,
    Pitches: rounds,
  }).map((p) => p.id),
  [3, 4],
)
assert.deepEqual(
  dailyDreamCurrentPitches({
    status: 'RENDERING',
    pitchRound: 2,
    Pitches: rounds,
  }),
  [],
)
assert.ok(studio.includes('<daily-dream-pitch-review'))
assert.match(
  studio,
  /requests\.selectPitch\(\s*draft,\s*output,\s*pitchId,\s*comment,\s*imageModel,?\s*\)/,
)
assert.ok(studio.includes('requests.revisePitchReview(draft, action)'))
assert.ok(studio.includes('requests.retry(draft)'))
assert.ok(studio.includes('requests.reroute(draft, next)'))
const pitchReview = readFileSync(
  'components/dreams/daily-dream-pitch-review.vue',
  'utf8',
)
assert.ok(pitchReview.includes('dailyDreamCurrentPitches(output)'))
assert.ok(pitchReview.includes('props.viewerKey'))
assert.ok(pitchReview.includes('comments.value = {}'))
assert.ok(
  readFileSync(
    'server/api/daily-dream-studio/requests/index.get.ts',
    'utf8',
  ).includes('private, no-store'),
)

const queuedInput = normalizeDailyDreamInput({
  ...input,
  outputs: input.outputs,
})
const queuedRow = {
  status: 'QUEUED',
  attempts: 0,
  input: queuedInput,
  Outputs: queuedInput.outputs.map(() => ({
    pitchRound: 0,
    entityId: null,
    selectedPitchId: null,
  })),
}
assert.ok(dailyDreamCanEditQueued(queuedRow))
assert.ok(!dailyDreamCanEditQueued({ ...queuedRow, attempts: 1 }))
assert.ok(!dailyDreamCanEditQueued({ ...queuedRow, status: 'PITCHING' }))
assert.ok(
  dailyDreamSameQueuedShape(queuedInput, {
    ...queuedInput,
    sharedDirection: 'new direction',
  }),
)
assert.ok(
  !dailyDreamSameQueuedShape(queuedInput, { ...queuedInput, pitchCount: 0 }),
)
assert.deepEqual(parseDailyDreamSwap({ otherId: 2, otherRevision: 3 }), {
  otherId: 2,
  otherRevision: 3,
})
assert.throws(() =>
  parseDailyDreamSwap({ otherId: 2, otherRevision: 3, queuePosition: 1 }),
)
const laneRow = {
  id: 2,
  userId: 7,
  status: 'QUEUED',
  provider: 'agent',
  queuePosition: 2,
  input: queuedInput,
}
const lane = [
  { ...laneRow, id: 1, queuePosition: 1 },
  { ...laneRow, id: 3, queuePosition: 3 },
  { ...laneRow, id: 4, userId: 8, queuePosition: 1 },
]
assert.equal(dailyDreamQueueNeighbor(laneRow, lane, 'earlier')?.id, 1)
assert.equal(dailyDreamQueueNeighbor(laneRow, lane, 'later')?.id, 3)
assert.equal(
  dailyDreamQueueNeighbor({ ...laneRow, status: 'PITCHING' }, lane, 'earlier'),
  undefined,
)
assert.ok(studio.includes('requests.submit(result)'))
assert.ok(studio.includes('requests.swap(draft, other)'))
const queueEditServer = readFileSync(
  'server/utils/dailyDreamQueueEdit.ts',
  'utf8',
)
assert.ok(queueEditServer.includes('Claims: { none: {} }'))
assert.ok(queueEditServer.includes('dailyDreamSameQueuedShape'))
assert.ok(queueEditServer.includes('dailyDreamDraftWhere(auth)'))
assert.ok(queueEditServer.includes("isolationLevel: 'Serializable'"))
assert.ok(!queueEditServer.includes('deleteMany'))

assert.deepEqual(parseDreamWorkshopAction({ action: 'vote', vote: -1 }), {
  action: 'vote',
  vote: -1,
})
assert.deepEqual(
  parseDreamWorkshopAction({ action: 'reaction', reaction: null }),
  { action: 'reaction', reaction: null },
)
assert.deepEqual(
  parseDreamWorkshopAction({
    action: 'comment',
    commentKey: 'unique-1',
    body: ' Hello ',
  }),
  { action: 'comment', commentKey: 'unique-1', body: 'Hello' },
)
assert.throws(() => parseDreamWorkshopAction({ action: 'vote', vote: 2 }))
assert.throws(() =>
  parseDreamWorkshopAction({ action: 'vote', vote: 1, userId: 1 }),
)
assert.throws(() =>
  parseDreamWorkshopAction({
    action: 'comment',
    commentKey: 'unique-1',
    body: 'x'.repeat(1001),
  }),
)
assert.throws(() =>
  parseDreamWorkshopAction({ action: 'reaction', reaction: 'UNKNOWN' }),
)
const feedbackCounts = workshopFeedbackCounts([
  { vote: 1, reaction: 'LOVED', count: 3 },
  { vote: -1, reaction: 'LOVED', count: 2 },
  { vote: 0, reaction: null, count: 4 },
])
assert.equal(feedbackCounts.up, 3)
assert.equal(feedbackCounts.down, 2)
assert.equal(feedbackCounts.reactions.LOVED, 5)
const feedbackServer = readFileSync(
  'server/utils/dailyDreamWorkshopFeedback.ts',
  'utf8',
)
assert.ok(
  feedbackServer.includes(
    'dailyDreamSharedWhere(viewerShowsMature(auth.user))',
  ),
)
assert.ok(feedbackServer.includes('requestId_userId_commentKey'))
assert.ok(feedbackServer.includes('requestId_userId:'))
assert.ok(feedbackServer.includes("isolationLevel: 'Serializable'"))
assert.ok(!feedbackServer.includes('dailyDreamRequest.update'))
assert.ok(!feedbackServer.includes('dailyDreamOutput.update'))
for (const method of ['get', 'post']) {
  const source = readFileSync(
    'server/api/daily-dream-studio/requests/[id]/feedback.' + method + '.ts',
    'utf8',
  )
  assert.ok(source.includes('requireDailyDreamMember(event)'))
  assert.ok(source.includes('private, no-store'))
}
const workshopFeedback = readFileSync(
  'components/dreams/daily-dream-workshop-feedback.vue',
  'utf8',
)
assert.ok(workshopFeedback.includes('current !== epoch'))
assert.ok(workshopFeedback.includes('crypto.randomUUID()'))
assert.ok(workshopFeedback.includes('feedback.value = null'))

const recipeTaxonomies = ['ANIMAL', 'GENRE']
const vampireRecipe = [
  { key: 'animal', type: 'facet', mode: 'random', taxonomy: 'ANIMAL' },
  { key: 'occupation', type: 'phrase', text: 'vampire hunter' },
  { key: 'genre-a', type: 'facet', mode: 'random', taxonomy: 'GENRE' },
  { key: 'genre-b', type: 'facet', mode: 'random', taxonomy: 'GENRE' },
  { key: 'anthro', type: 'facet', mode: 'fixed', id: 99 },
]
assert.equal(
  normalizeDailyDreamRecipeSlots(vampireRecipe, recipeTaxonomies).length,
  5,
)
assert.throws(() =>
  normalizeDailyDreamRecipeSlots(
    [vampireRecipe[0], vampireRecipe[0]],
    recipeTaxonomies,
  ),
)
assert.throws(() =>
  normalizeDailyDreamRecipeSlots(
    [{ key: 'x', type: 'facet', mode: 'random', taxonomy: 'FAKE' }],
    recipeTaxonomies,
  ),
)
assert.throws(() =>
  normalizeDailyDreamRecipeSlots(
    [{ key: 'x', type: 'phrase', text: '  ' }],
    recipeTaxonomies,
  ),
)

let recipeDraw = 0
const revokedRecipeIds = new Set<number>()
const resolveRecipe: DailyDreamRecipeResolver = async (slot, options) => {
  const pool = (
    slot.type === 'facet' && slot.mode === 'random'
      ? slot.taxonomy === 'ANIMAL'
        ? [1, 2, 3, 4, 5]
        : [21, 22, 23, 24, 99]
      : [99]
  ).filter((id) => !revokedRecipeIds.has(id))
  if (options.pinnedId !== undefined) {
    if (!pool.includes(options.pinnedId)) throw new Error('Unavailable')
    return options.pinnedId
  }
  const unused = pool.filter((id) => !options.excludedIds.includes(id))
  const eligible = unused.length ? unused : pool
  if (!eligible.length) throw new Error('Empty pool')
  return eligible[recipeDraw++ % eligible.length]!
}
const recipeArgs = {
  outputKey: 'vampire',
  round: 1,
  pitchCount: 5,
  shared: [vampireRecipe[0], vampireRecipe[1]],
  output: vampireRecipe.slice(2),
  taxonomies: recipeTaxonomies,
  resolve: resolveRecipe,
}
const recipeRolls = await resolveDailyDreamRecipeRolls(recipeArgs)
assert.equal(recipeDraw, 15)
assert.deepEqual(
  recipeRolls.map((roll) => roll.ordinal),
  [1, 2, 3, 4, 5],
)
assert.equal(new Set(recipeRolls.map((roll) => roll.selections[0]!.id)).size, 5)
for (const roll of recipeRolls) {
  assert.equal(roll.selections.length, 4)
  assert.equal(roll.selections[3]!.id, 99)
  assert.notEqual(roll.selections[1]!.id, roll.selections[2]!.id)
  assert.notEqual(roll.selections[1]!.id, 99)
  assert.notEqual(roll.selections[2]!.id, 99)
}
assert.deepEqual(
  await resolveDailyDreamRecipeRolls({ ...recipeArgs, pinned: recipeRolls }),
  recipeRolls,
)
assert.equal(recipeDraw, 15)
assert.deepEqual(
  dailyDreamRecipeRollForSelection(recipeRolls, 'vampire', 1, 3),
  recipeRolls[2],
)
await assert.rejects(() =>
  resolveDailyDreamRecipeRolls({
    ...recipeArgs,
    round: 2,
    pinned: recipeRolls,
  }),
)
const regenerated = await resolveDailyDreamRecipeRolls({
  ...recipeArgs,
  round: 2,
})
assert.equal(regenerated[0]!.round, 2)
assert.equal(recipeDraw, 30)
const direct = await resolveDailyDreamRecipeRolls({
  ...recipeArgs,
  round: 0,
  pitchCount: 0,
})
assert.equal(direct.length, 1)
assert.equal(direct[0]!.ordinal, 0)
revokedRecipeIds.add(recipeRolls[0]!.selections[0]!.id)
await assert.rejects(() =>
  resolveDailyDreamRecipeRolls({ ...recipeArgs, pinned: recipeRolls }),
)
revokedRecipeIds.clear()
await assert.rejects(() =>
  resolveDailyDreamRecipeRolls({ ...recipeArgs, pinned: recipeRolls.slice(1) }),
)
const tampered = structuredClone(recipeRolls)
tampered[0]!.selections[3]!.id = 100
await assert.rejects(() =>
  resolveDailyDreamRecipeRolls({ ...recipeArgs, pinned: tampered }),
)
const repeatedResource = await resolveDailyDreamRecipeRolls({
  ...recipeArgs,
  pitchCount: 1,
  shared: [],
  output: [
    { key: 'one', type: 'resource', mode: 'random', kind: 'location' },
    { key: 'two', type: 'resource', mode: 'random', kind: 'location' },
  ],
  resolve: async (_slot, options) => (options.excludedIds.includes(7) ? 8 : 7),
})
assert.deepEqual(
  repeatedResource[0]!.selections.map(({ id }) => id),
  [7, 8],
)

const recipeRequest = normalizeDailyDreamInput({
  version: 2,
  provider: 'local',
  pitchCount: 5,
  sharedIngredients: vampireRecipe.slice(0, 2),
  outputs: [
    { key: 'vampire', kind: 'Character', ingredients: vampireRecipe.slice(2) },
  ],
})
assert.equal(recipeRequest.version, 2)
assert.equal(recipeRequest.sharedIngredients?.length, 2)
assert.equal(recipeRequest.outputs[0]?.ingredients?.length, 3)
assert.deepEqual(normalizeDailyDreamInput(recipeRequest), recipeRequest)
assert.throws(() => normalizeDailyDreamInput({ ...recipeRequest, version: 1 }))
assert.throws(() =>
  normalizeDailyDreamInput({
    ...recipeRequest,
    sharedReferences: [{ mode: 'random', kind: 'location' }],
  }),
)
const storedRecipe = storeDailyDreamRandomSelections(
  recipeRequest,
  {},
  { vampire: recipeRolls },
)
assert.deepEqual(readDailyDreamStoredInput(storedRecipe).recipeRolls, {
  vampire: recipeRolls,
})
assert.deepEqual(readDailyDreamStoredInput(storedRecipe).input, recipeRequest)
assert.throws(() => normalizeDailyDreamInput(storedRecipe))
assert.throws(() =>
  storeDailyDreamRandomSelections(
    recipeRequest,
    {},
    { vampire: recipeRolls.slice(1) },
  ),
)
assert.throws(() =>
  storeDailyDreamRandomSelections(recipeRequest, {}, { vampire: tampered }),
)
assert.throws(() =>
  normalizeDailyDreamInput({
    ...recipeRequest,
    sharedIngredients: [
      { key: 'bogus', type: 'facet', mode: 'random', taxonomy: 'NOT_REAL' },
    ],
  }),
)

const composerV1 = composeDailyDreamRecipeInput({
  ...referenced,
  sharedIngredients: [],
  outputs: referenced.outputs.map((output) => ({ ...output, ingredients: [] })),
})
assert.deepEqual(composerV1, referenced)
const composerV2 = composeDailyDreamRecipeInput({
  ...recipeRequest,
  sharedReferences: [{ mode: 'random', kind: 'location' }],
})
assert.equal(composerV2.version, 2)
assert.deepEqual(composerV2.sharedReferences, [])
assert.equal(composerV2.sharedIngredients?.at(-1)?.type, 'resource')
assert.deepEqual(composeDailyDreamRecipeInput(composerV2), composerV2)
assert.deepEqual(composeDailyDreamRecipeInput(recipeRequest), recipeRequest)
assert.ok(studio.includes('<daily-dream-recipe-editor'))
assert.ok(studio.includes('composeDailyDreamRecipeInput('))
assert.ok(studio.includes('draft.input.sharedIngredients'))
assert.ok(studio.includes('output.ingredients ?? []'))
const recipeEditor = readFileSync(
  'components/dreams/daily-dream-recipe-editor.vue',
  'utf8',
)
assert.ok(recipeEditor.includes('DAILY_DREAM_RECIPE_TAXONOMIES'))
assert.ok(recipeEditor.includes('crypto.randomUUID()'))
assert.ok(recipeEditor.includes('+ Random Facet'))
assert.ok(recipeEditor.includes('+ Random resource'))
assert.ok(pitchReview.includes('store.pitchIngredients(request.id)'))
const recipeLabelsRoute = readFileSync(
  'server/api/daily-dream-studio/requests/[id]/pitch-ingredients.get.ts',
  'utf8',
)
assert.ok(recipeLabelsRoute.includes('requireDailyDreamMember(event)'))
assert.ok(recipeLabelsRoute.includes('private, no-store'))

const modelInput = normalizeDailyDreamInput({
  ...input,
  sharedImageModel: { engine: 'comfy', checkpointId: 17 },
  outputs: input.outputs.map((output) => ({
    ...output,
    imageModel: { engine: 'krea2' },
  })),
})
assert.deepEqual(modelInput.sharedImageModel, {
  engine: 'comfy',
  checkpointId: 17,
})
assert.deepEqual(modelInput.outputs[0]?.imageModel, { engine: 'krea2' })
assert.throws(() =>
  normalizeDailyDreamInput({
    ...modelInput,
    sharedImageModel: { engine: 'comfy', checkpointId: 17, path: 'evil' },
  }),
)
const modelDigests = Object.fromEntries(
  modelInput.outputs.map((output) => [output.key, 'a'.repeat(64)]),
)
const modelStored = storeDailyDreamRandomSelections(
  modelInput,
  {},
  undefined,
  modelDigests,
)
assert.deepEqual(
  readDailyDreamStoredInput(modelStored).imageModelDigests,
  modelDigests,
)
assert.throws(() => normalizeDailyDreamInput(modelStored))
assert.throws(() =>
  storeDailyDreamRandomSelections(modelInput, {}, undefined, {
    invalid: 'a'.repeat(64),
  }),
)

const imagePicker = readFileSync(
  'components/dreams/daily-dream-image-model-picker.vue',
  'utf8',
)
assert.ok(imagePicker.includes('/api/daily-dream-studio/image-models?'))
assert.ok(imagePicker.includes('request !== epoch'))
assert.ok(studio.includes('v-model="sharedImageModel"'))
assert.ok(studio.includes('v-model="output.imageModel"'))

const modelTarget = modelInput.outputs[0]!.key
const reviewOverride = { engine: 'comfy' as const, checkpointId: 99 }
const changedModel = readDailyDreamStoredInput(
  dailyDreamReviewModelSnapshot(
    modelStored,
    modelTarget,
    reviewOverride,
    'b'.repeat(64),
  ),
)
assert.deepEqual(changedModel.input.outputs[0]?.imageModel, reviewOverride)
assert.equal(changedModel.imageModelDigests?.[modelTarget], 'b'.repeat(64))
assert.deepEqual(
  changedModel.input.outputs.slice(1),
  modelInput.outputs.slice(1),
)
for (const output of modelInput.outputs.slice(1))
  assert.equal(
    changedModel.imageModelDigests?.[output.key],
    modelDigests[output.key],
  )
assert.deepEqual(changedModel.randomIds, {})
const inheritedModel = readDailyDreamStoredInput(
  dailyDreamReviewModelSnapshot(modelStored, modelTarget, null, 'c'.repeat(64)),
)
assert.equal(inheritedModel.input.outputs[0]?.imageModel, undefined)
assert.deepEqual(
  inheritedModel.input.sharedImageModel,
  modelInput.sharedImageModel,
)
assert.throws(() =>
  dailyDreamReviewModelSnapshot(
    modelStored,
    modelTarget,
    { engine: 'krea2' },
    'b'.repeat(64),
  ),
)
assert.throws(() =>
  dailyDreamReviewModelSnapshot(
    modelStored,
    modelTarget,
    reviewOverride,
    undefined,
  ),
)
assert.throws(() => dailyDreamInputWithOutputModel(modelInput, 'missing', null))
const pinnedReviewModel = readDailyDreamStoredInput(
  dailyDreamReviewModelSnapshot(
    storedRecipe,
    'vampire',
    reviewOverride,
    'd'.repeat(64),
  ),
)
assert.deepEqual(pinnedReviewModel.recipeRolls, { vampire: recipeRolls })
assert.deepEqual(
  pinnedReviewModel.input.sharedIngredients,
  recipeRequest.sharedIngredients,
)
assert.ok(pitchReview.includes('stagedModels[key(request, output)]'))
assert.ok(pitchReview.includes('stagedModels.value = {}'))

const implicitReviewInput = normalizeDailyDreamInput({
  ...input,
  outputs: input.outputs.map((output, i) =>
    i === 0 ? { ...output, imageModel: reviewOverride } : output,
  ),
})
const implicitReviewStored = storeDailyDreamRandomSelections(
  implicitReviewInput,
  {},
  undefined,
  { [modelTarget]: 'a'.repeat(64) },
)
const removedModel = readDailyDreamStoredInput(
  dailyDreamReviewModelSnapshot(
    implicitReviewStored,
    modelTarget,
    null,
    undefined,
  ),
)
assert.equal(removedModel.input.outputs[0]?.imageModel, undefined)
assert.equal(removedModel.imageModelDigests, undefined)

assert.deepEqual(dailyDreamGallerySelectionState(false, 0, 3, 12), {
  canBrowse: true,
  canAdd: false,
})
assert.deepEqual(dailyDreamGallerySelectionState(false, 5, 12, 12), {
  canBrowse: true,
  canAdd: false,
})
assert.deepEqual(dailyDreamGallerySelectionState(false, 5, 11, 12), {
  canBrowse: true,
  canAdd: true,
})
assert.deepEqual(dailyDreamGallerySelectionState(true, 5, 0, 12), {
  canBrowse: false,
  canAdd: false,
})
assert.ok(referencePicker.includes('!selectionState.value.canBrowse'))
assert.ok(referencePicker.includes('!selectionState.canBrowse'))
assert.ok(referencePicker.includes('Selection full'))
assert.ok(referencePicker.includes('previousFocus?.isConnected'))
const facetSelection = readFileSync(
  'components/art/art-facet-selector.vue',
  'utf8',
)
assert.ok(facetSelection.includes('watch(categories,'))
assert.ok(facetSelection.includes('watch(inspectedFacet,'))
assert.ok(
  facetSelection.includes(
    'watch([open, filteredMatches, visibleCount, inspectedFacetId]',
  ),
)
assert.ok(facetSelection.includes('if (!canAddFacet.value) return'))
