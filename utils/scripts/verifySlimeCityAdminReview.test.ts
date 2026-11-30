import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CARDS, TEAMS } from '../slimeCity/prototypes'
import { buildSlimeReview, reviewCards } from '../slimeCity/adminReview'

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
assert.match(route, /await requireSlimeCityPreviewUser\(event\)/)
assert.match(route, /category: 'AGENT'/)
assert.match(route, /userId: owner.id/)
assert.match(route, /status: 'OPEN'/)
const splash = readFileSync('components/slime-city-splash.vue', 'utf8')
assert.match(splash, /userStore.isLoggedIn && userStore.isAdmin/)
const page = readFileSync('pages/admin/slime-city-review.vue', 'utf8')
assert.match(page, /userStore.isLoggedIn && userStore.isAdmin/)
console.log(
  'Slime City admin review catalog, note scope and access contract PASS',
)
