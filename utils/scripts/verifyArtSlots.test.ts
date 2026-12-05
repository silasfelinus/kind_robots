// Art slots: many renders per slot, one chosen, true duplicates removable.
//
// Silas, 2026-11-11 PT: "support having multiple art sources for art ...
// manageable from a back end, so that the admin interfaces can choose a better
// choice. If the art is actually duplicated (same seed), they can be deleted."
// This pins what "the same picture" means and which copy survives a dedupe.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  choosableCandidates,
  normalizeSlotKey,
  normalizeVerdict,
  parseCandidateInputs,
  planDuplicates,
  renderFingerprint,
  slotNeedsReview,
  slotChoice,
  slotReviewState,
} from '../../server/utils/artSlotRules'
import { bestFitColumns } from '../artReviewLayout'

const base = {
  seed: 1196001,
  promptString: 'Union Millwright, a broad sandy-tan iguana engineer.',
  negativePrompt: null,
  checkpoint: 'krea2',
  sampler: 'euler',
  steps: 8,
  cfg: 1,
}

// Same picture: whitespace and case in the prompt do not matter.
const fp = renderFingerprint(base)
assert.ok(fp && fp.length === 64)
assert.equal(
  renderFingerprint({
    ...base,
    promptString: '  union   millwright, a broad sandy-tan IGUANA engineer. ',
  }),
  fp,
)
// A different seed, model or sampler setting is a different picture.
assert.notEqual(renderFingerprint({ ...base, seed: 1196002 }), fp)
assert.notEqual(renderFingerprint({ ...base, checkpoint: 'flux' }), fp)
assert.notEqual(renderFingerprint({ ...base, steps: 20 }), fp)
assert.notEqual(renderFingerprint({ ...base, negativePrompt: 'blurry' }), fp)
// No seed or no prompt: undecidable, never auto-removed.
assert.equal(renderFingerprint({ ...base, seed: null }), null)
assert.equal(renderFingerprint({ ...base, promptString: '  ' }), null)

const c = (
  id: number,
  artImageId: number,
  f: string | null,
  verdict = 'none',
) => ({
  id,
  artImageId,
  renderFingerprint: f,
  verdict,
})

// Oldest copy kept when nothing is chosen; distinct renders untouched.
assert.deepEqual(
  planDuplicates(
    [c(1, 30, 'a'), c(2, 10, 'a'), c(3, 20, 'a'), c(4, 40, 'b')],
    null,
  ),
  [{ renderFingerprint: 'a', keepArtImageId: 10, removeArtImageIds: [20, 30] }],
)
// The chosen image always survives.
assert.deepEqual(
  planDuplicates([c(1, 10, 'a'), c(2, 20, 'a')], 20)[0]?.keepArtImageId,
  20,
)
// A copy a game manifest uses is kept over an older one, and never removed.
assert.deepEqual(
  planDuplicates(
    [c(1, 10, 'a'), c(2, 20, 'a'), c(3, 30, 'a')],
    null,
    new Set([30, 20]),
  ),
  [{ renderFingerprint: 'a', keepArtImageId: 20, removeArtImageIds: [10] }],
)
// A liked copy beats an older unjudged one.
assert.equal(
  planDuplicates([c(1, 10, 'a'), c(2, 20, 'a', 'liked')], null)[0]
    ?.keepArtImageId,
  20,
)
// Already-removed duplicates and unfingerprinted renders are ignored.
assert.deepEqual(
  planDuplicates(
    [c(1, 10, 'a'), c(2, 20, 'a', 'duplicate'), c(3, 30, null), c(4, 40, null)],
    null,
  ),
  [],
)

// The review queue. Silas, 2026-12-04 PT: "auto shows all options side by side
// ... clicking an option automatically advances to the next ... candidates with
// only one image ... should be auto cleared."
const r = (
  artImageId: number,
  createdAt: string,
  verdict = 'none',
  isActive = true,
) => ({ artImageId, createdAt, verdict, isActive })
const unchosen = { selectedArtImageId: null, selectedAt: null }
const pair = [r(10, '2026-11-12T00:00:00Z'), r(20, '2026-11-13T00:00:00Z')]
// One render is no choice: the slot clears itself, chosen or not.
assert.equal(slotReviewState(unchosen, [pair[0]!]), 'nothing-to-choose')
assert.equal(slotReviewState(unchosen, []), 'nothing-to-choose')
// Recycled, duplicate and rejected renders are not choices either.
for (const spent of [
  r(20, '2026-11-13T00:00:00Z', 'duplicate'),
  r(20, '2026-11-13T00:00:00Z', 'rejected'),
  r(20, '2026-11-13T00:00:00Z', 'none', false),
]) {
  assert.equal(
    slotReviewState(unchosen, [pair[0]!, spent]),
    'nothing-to-choose',
  )
  assert.deepEqual(choosableCandidates([pair[0]!, spent]), [pair[0]])
}
// Two or more with nothing chosen needs a person.
assert.equal(slotReviewState(unchosen, pair), 'needs-choice')
// One choice is one decision (Silas, 2026-12-04 PT: "we should not have two
// selections. one choice, one decision, that's all that's needed"). A person's
// choice selects the render and marks it liked together, and settles the slot ...
const chosen = { selectedArtImageId: 10, selectedAt: '2026-11-14T00:00:00Z' }
const decided = [r(10, '2026-11-12T00:00:00Z', 'liked'), pair[1]!]
assert.equal(slotReviewState(chosen, decided), 'chosen')
assert.equal(
  slotReviewState({ selectedArtImageId: 10, selectedAt: null }, decided),
  'chosen',
)
// ... until a render arrives after it,
assert.equal(
  slotReviewState(chosen, [...decided, r(30, '2026-11-15T00:00:00Z')]),
  'new-renders',
)
// or the chosen image is recycled or rejected while other choices remain.
for (const gone of [
  r(10, '2026-11-12T00:00:00Z', 'liked', false),
  r(10, '2026-11-12T00:00:00Z', 'rejected'),
])
  assert.equal(
    slotReviewState(chosen, [
      gone,
      r(20, '2026-11-13T00:00:00Z'),
      r(30, '2026-11-13T00:00:00Z'),
    ]),
    'needs-choice',
  )
// A render a machine selected as a default is nobody's decision: the slot
// still needs a person, with or without a later render, and a like on some
// other render does not decide it either.
assert.equal(slotReviewState(chosen, pair), 'needs-choice')
assert.equal(
  slotReviewState(chosen, [...pair, r(30, '2026-11-15T00:00:00Z')]),
  'needs-choice',
)
assert.equal(
  slotReviewState(chosen, [pair[0]!, r(20, '2026-11-13T00:00:00Z', 'liked')]),
  'needs-choice',
)
// With one render there is still nothing to choose between.
assert.equal(slotReviewState(chosen, [pair[0]!]), 'nothing-to-choose')
assert.deepEqual(
  (['nothing-to-choose', 'needs-choice', 'new-renders', 'chosen'] as const).map(
    slotNeedsReview,
  ),
  [false, true, true, false],
)

// The stage picks the column count that shows the renders largest.
const desktop = { width: 1380, height: 650 }
const phone = { width: 342, height: 540 }
assert.equal(bestFitColumns({ count: 2, aspect: 16 / 9, ...desktop }), 2)
assert.equal(bestFitColumns({ count: 2, aspect: 16 / 9, ...phone }), 1)
assert.equal(bestFitColumns({ count: 2, aspect: 2 / 3, ...phone }), 2)
assert.equal(bestFitColumns({ count: 3, aspect: 2 / 3, ...desktop }), 3)
assert.equal(bestFitColumns({ count: 6, aspect: 16 / 9, ...desktop }), 3)
assert.equal(bestFitColumns({ count: 1, aspect: 1, ...desktop }), 1)
assert.equal(bestFitColumns({ count: 4, aspect: 1, width: 0, height: 0 }), 2)

// Input validation.
assert.equal(
  normalizeSlotKey(' slime-city/evolutions/union-millwright@2 '),
  'slime-city/evolutions/union-millwright@2',
)
for (const bad of ['', 'has space', 'x'.repeat(301), '/leading-slash']) {
  assert.throws(
    () => normalizeSlotKey(bad),
    (e: { statusCode?: number }) => e.statusCode === 400,
  )
}
assert.equal(normalizeVerdict('Liked'), 'liked')
assert.throws(
  () => normalizeVerdict('selected'),
  (e: { statusCode?: number }) => e.statusCode === 400,
)
const parsed = parseCandidateInputs([
  {
    slotKey: 'ruler-hooked:characters/druid-sela',
    projectSlug: 'Ruler-Hooked',
    artImageId: '269379',
    source: 'conductor-request',
    selectIfEmpty: true,
  },
])
assert.equal(parsed[0]?.artImageId, 269379)
assert.equal(parsed[0]?.projectSlug, 'ruler-hooked')
assert.equal(parsed[0]?.selectIfEmpty, true)
assert.throws(
  () => parseCandidateInputs([]),
  (e: { statusCode?: number }) => e.statusCode === 400,
)
assert.throws(
  () =>
    parseCandidateInputs([
      { slotKey: 'a', artImageId: 1, source: 'somewhere' },
    ]),
  (e: { statusCode?: number }) => e.statusCode === 400,
)

// What Conductor reads back to deliver a choice (Silas, 2026-12-04 PT: "Yes on
// the conductor step that reads my choices"): the chosen render, whether a
// person approved it, and the slot's other choosable renders.
const choiceCandidate = (
  artImageId: number,
  artJobId: number | null,
  verdict = 'none',
  isActive = true,
) => ({
  artImageId,
  artJobId,
  source: 'conductor-ledger',
  sourceRef: `projects/demo/art/ROUND-1.yaml#hero@lane-${artImageId}`,
  verdict,
  createdAt: '2026-12-01T00:00:00Z',
  isActive,
})
const chosenSlot = {
  slotKey: 'demo/hero',
  projectSlug: 'demo',
  label: 'Hero',
  selectedArtImageId: 20,
  selectedAt: '2026-12-04T00:00:00Z',
}
const read = slotChoice(chosenSlot, [
  choiceCandidate(10, 110),
  choiceCandidate(20, 120, 'liked'),
  choiceCandidate(30, 130, 'rejected'),
  choiceCandidate(40, 140, 'duplicate'),
  choiceCandidate(50, 150, 'none', false),
])
assert.equal(read.artImageId, 20)
assert.equal(read.artJobId, 120)
assert.equal(read.sourceRef, 'projects/demo/art/ROUND-1.yaml#hero@lane-20')
assert.equal(read.approved, true)
assert.equal(read.available, true)
assert.deepEqual(read.others, [{ artImageId: 10, artJobId: 110 }])
assert.equal(read.reviewState, 'chosen')
// A render that arrives after the choice reopens it: not settled, not delivered.
assert.equal(
  slotChoice(chosenSlot, [
    choiceCandidate(10, 110),
    choiceCandidate(20, 120, 'liked'),
    { ...choiceCandidate(60, 160), createdAt: '2026-12-05T00:00:00Z' },
  ]).reviewState,
  'new-renders',
)
assert.equal(
  slotChoice(chosenSlot, [choiceCandidate(20, 120, 'liked')]).reviewState,
  'nothing-to-choose',
)
// A machine's default selection is not a person's decision: it is not
// approved, and the slot is still waiting for one.
const machineDefault = slotChoice(chosenSlot, [
  choiceCandidate(10, 110),
  choiceCandidate(20, 120),
])
assert.equal(machineDefault.approved, false)
assert.equal(machineDefault.reviewState, 'needs-choice')
// A chosen render that was recycled or rejected leaves nothing to deliver.
for (const gone of [
  choiceCandidate(20, 120, 'none', false),
  choiceCandidate(20, 120, 'rejected'),
]) {
  const lost = slotChoice(chosenSlot, [choiceCandidate(10, 110), gone])
  assert.equal(lost.available, false)
  assert.deepEqual(lost.others, [{ artImageId: 10, artJobId: 110 }])
}
assert.equal(
  slotChoice(chosenSlot, [choiceCandidate(10, 110)]).available,
  false,
)
assert.equal(slotChoice(chosenSlot, [choiceCandidate(10, 110)]).artJobId, null)

// Removal is the Recycle Bin (restorable), never a hard delete.
const util = readFileSync('server/utils/artSlots.ts', 'utf8')
assert.match(util, /recycleArtImage\(artImageId, options\.actor\)/)
assert.doesNotMatch(util, /artImage\.delete\(/)
// Curation routes are admin/server-key only; the chosen-art read is the one public route.
for (const route of [
  'server/api/art/slots/index.get.ts',
  'server/api/art/slots/review.get.ts',
  'server/api/art/slots/choices.get.ts',
  'server/api/art/slots/candidates/index.post.ts',
  'server/api/art/slots/candidates/[id].patch.ts',
  'server/api/art/slots/[id]/select.post.ts',
  'server/api/art/slots/dedupe.post.ts',
]) {
  assert.match(readFileSync(route, 'utf8'), /assertCurator\(auth\)/, route)
}
// The migration is additive only.
const sql = readFileSync(
  'prisma/migrations/20261112020000_art_slots/migration.sql',
  'utf8',
)
for (const statement of sql
  .replace(/^--.*$/gm, '')
  .split(';')
  .map((part) => part.trim())
  .filter(Boolean)) {
  assert.match(
    statement,
    /^(CREATE TABLE `Art(Slot|Candidate)`|ALTER TABLE `ArtCandidate` ADD CONSTRAINT)/,
    statement.slice(0, 60),
  )
}

// The queue is built from the shared rule, and only a person's choice on the
// page approves: the select route passes `approve` through, defaulting to off.
assert.match(util, /slotReviewState\(slot, candidatesBySlot/)
assert.match(util, /choosableCandidates\(/)
assert.match(util, /approve = false/)
// The read-back lists chosen slots only, and leaves advert posters to their studio.
assert.match(
  util,
  /slotChoices[\s\S]*?selectedArtImageId: \{ not: null \}[\s\S]*?startsWith: ADVERT_SLOT_PREFIX/,
)
assert.match(
  readFileSync('server/api/art/slots/[id]/select.post.ts', 'utf8'),
  /body\?\.approve === true/,
)
const store = readFileSync('stores/artSlotStore.ts', 'utf8')
assert.match(store, /\/api\/art\/slots\/review\?/)
// Every way a person chooses is the whole decision: Browse's Use and Review's
// pick both select and approve in the one request, and show it once it is saved.
const selectCalls = store.split('/select`').slice(1)
assert.equal(selectCalls.length, 2)
for (const call of selectCalls) {
  const body = call.slice(0, call.indexOf('catch (error)'))
  assert.match(body, /approve: true/)
  assert.match(body, /markChosen\(slot, candidate\)/)
}
// The slot then has one liked render, on the page as in the database.
assert.match(
  store,
  /function markChosen[\s\S]*?other\.verdict = 'none'[\s\S]*?candidate\.verdict = 'liked'/,
)
assert.match(
  util,
  /if \(approve\) \{[\s\S]*?updateMany\(\{\s*where: \{ slotId, verdict: 'liked', NOT: \{ id: candidate\.id \} \},\s*data: \{ verdict: 'none' \}/,
)
// A pick moves on at once; the choice is stored only after the server agrees.
assert.ok(
  store.indexOf('stepReview(1)') <
    store.indexOf(
      'markChosen(slot, candidate)',
      store.indexOf('async function pick('),
    ),
)
const page = readFileSync('pages/admin/art-slots.vue', 'utf8')
for (const marker of [
  'data-testid="art-slots-review"',
  'data-testid="art-slots-review-key"',
  'data-testid="art-slots-review-stage"',
  'data-testid="art-slots-review-skip"',
  'data-testid="art-slots-review-back"',
  'data-testid="art-slots-view-browse"',
  '@click="pickCandidate(candidate)"',
  'DOUBLE_CLICK_GUARD_MS',
])
  assert.ok(page.includes(marker), marker)
assert.doesNotMatch(page, /\$fetch|localStorage/)
// Browse has no second step: no separate like, and Use stays available on an
// automatic pick so one click confirms it.
assert.doesNotMatch(page, /aria-label="Like"|kind-icon:heart/)
assert.match(
  page,
  /isSaving \|\| !candidate\.isActive \|\| isChosen\(slot, candidate\)/,
)
assert.match(page, /'Chosen' : 'Auto pick'/)

console.log('art slots: ok')
