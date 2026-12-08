import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CARDS, TEAMS } from '../slimeCity/prototypes'
import {
  buildSlimeReview,
  filterReviewStatus,
  parseClearedCards,
  reviewCards,
  setCardCleared,
} from '../slimeCity/adminReview'

assert.equal(reviewCards('all', 'all').length, CARDS.length)
for (const faction of [...TEAMS.map((team) => team.id), 'mercenary'] as const) {
  for (const kind of ['creature', 'spell', 'trap', 'equipment'] as const) {
    assert.deepEqual(
      reviewCards(faction, kind),
      CARDS.filter((card) => card.team === faction && card.kind === kind),
    )
  }
}

const card = CARDS[0]!
const another = CARDS[1]!
const checked = setCardCleared([], card.id, true)
assert.deepEqual(setCardCleared(checked, card.id, true), [card.id])
assert.deepEqual(setCardCleared(checked, card.id, false), [])
assert.deepEqual(setCardCleared(checked, 'invalid-id', true), checked)
assert.deepEqual(
  parseClearedCards(
    JSON.stringify([card.id, card.id, another.id, 'invalid', 123]),
  ),
  [card.id, another.id],
)
assert.deepEqual(parseClearedCards('broken JSON'), [])
assert.deepEqual(parseClearedCards('{}'), [])
assert.deepEqual(parseClearedCards(null), [])
const cleared = new Set(checked)
assert.deepEqual(filterReviewStatus(CARDS, cleared, 'cleared'), [card])
assert.equal(
  filterReviewStatus(CARDS, cleared, 'uncleared').length,
  CARDS.length - 1,
)
assert.deepEqual(filterReviewStatus(CARDS, cleared, 'all'), CARDS)

for (const level of ['all', 1, 2, 3] as const) {
  const review = buildSlimeReview({ cardId: card.id, level, note: 'Fix art' })
  assert.ok(review)
  assert.ok(review.description.includes('Card ID: ' + card.id))
  assert.ok(review.description.includes('Fix art'))
}
assert.ok(buildSlimeReview({ cardId: null, level: 'all', note: 'General' }))
assert.equal(
  buildSlimeReview({ cardId: null, level: 2, note: 'General' }),
  null,
)
assert.equal(buildSlimeReview({ cardId: 'invalid', level: 1, note: 'x' }), null)
assert.equal(buildSlimeReview({ cardId: card.id, level: 4, note: 'x' }), null)
assert.equal(buildSlimeReview({ cardId: card.id, level: 1, note: ' ' }), null)
assert.equal(
  buildSlimeReview({ cardId: card.id, level: 1, note: 'x'.repeat(6001) }),
  null,
)

const route = readFileSync('server/api/slime-city/admin-review.post.ts', 'utf8')
assert.match(route, /await requireSlimeCityAdmin\(event\)/)
assert.match(route, /category: 'AGENT'/)
assert.match(route, /userId: owner.id/)
assert.match(route, /status: 'OPEN'/)
const launcher = readFileSync('pages/admin/slime-city.vue', 'utf8')
assert.match(
  launcher,
  /lab\.view === 'home' &&\s+userStore\.isLoggedIn &&\s+userStore\.isAdmin/,
)
assert.match(launcher, /data-testid="slime-admin-review-link"/)
const page = readFileSync('pages/admin/slime-city-review.vue', 'utf8')
assert.match(page, /userStore.isLoggedIn && userStore.isAdmin/)
assert.match(page, /type="checkbox"/)
assert.match(page, /review.toggleCleared/)
// Silas, 2026-12-08 PT: uncleared by default, one card per screen with no
// scrolling list, and the filters in the page header.
assert.match(page, /const status = ref<ReviewStatus>\('uncleared'\)/)
assert.doesNotMatch(page, /overflow-y-auto|Show 16 more|PAGE_SIZE/)
assert.match(
  page,
  /<header-page-bar[^>]*>[\s\S]*data-testid="slime-review-faction"[\s\S]*data-testid="slime-review-status"[\s\S]*<\/header-page-bar>/,
)
assert.match(
  page,
  /const card = computed\(\(\) => filtered\.value\[index\.value\]/,
)
assert.match(page, /\.review-cards \{[^}]*container-type: size;/)
const store = readFileSync('stores/slimeCityAdminReview.ts', 'utf8')
assert.match(store, /localStorage.setItem\(storageKey/)
assert.match(store, /slime-city:review-cleared:v1:/)
const noteForm = readFileSync('components/slime-city-review-note.vue', 'utf8')
assert.match(noteForm, /@submit.prevent="review.submit\(cardId, level\)"/)
assert.doesNotMatch(noteForm, /navigateTo|router\.push|window\.location/)
console.log(
  'Slime City admin review catalog, note scope and access contract PASS',
)
