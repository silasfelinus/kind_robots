import assert from 'node:assert/strict'
import {
  buildVtReview,
  parseReviewedIds,
  vtCharacterCards,
  vtReviewCatalog,
  vtReviewPools,
  VT_REVIEW_NOTE_LIMIT,
  VT_REVIEW_PREFIX,
} from '../villainTactics/review'
import { VT_SIGNATURES } from '../villainTactics/roster'

for (const signature of VT_SIGNATURES) {
  const cards = vtCharacterCards(signature)
  const ids = cards.map((entry) => entry.card.id)
  for (const prefix of [
    'sig-',
    'origin-',
    'finisher-',
    'partner-',
    'crew-',
    'bond-',
  ])
    assert.ok(
      ids.some((id) => id.startsWith(prefix) && id.includes(signature)),
      `${signature} kit includes its ${prefix} card`,
    )
  assert.ok(cards.every((entry) => entry.card.owner === signature))
}
const pools = vtReviewPools()
assert.equal(pools.length, 14, 'six origin and eight affinity pools')
assert.ok(pools.every((pool) => pool.cards.length === 4))
assert.ok(
  pools
    .filter((pool) => pool.kind === 'origin')
    .every((pool) => pool.extras.length === 1),
)
assert.ok(
  pools
    .filter((pool) => pool.kind === 'affinity')
    .every((pool) => pool.extras.length === 4),
)
const catalog = vtReviewCatalog()
assert.ok(catalog.size > 48 * 6, 'catalog covers every kit and pool')

const general = buildVtReview({
  subject: 'general',
  id: null,
  level: 'all',
  note: ' More bunnies. ',
})
assert.equal(general?.title, VT_REVIEW_PREFIX + ' General feedback')
assert.match(general!.description, /Conductor project: villain-tactics/)
assert.match(general!.description, /More bunnies\.$/)

const character = buildVtReview({
  subject: 'character',
  id: 'accident-fire',
  level: 'all',
  note: 'Make him older.',
})
assert.match(character!.title, /Backdraft · character/)
assert.match(character!.description, /Signature: accident-fire/)

const card = buildVtReview({
  subject: 'card',
  id: 'pool-origin-tech-scheme',
  level: 2,
  note: 'L2 is dull.',
})
assert.match(card!.title, /Hack the Grid · Level 2/)
assert.match(card!.description, /Card ID: pool-origin-tech-scheme/)

for (const bad of [
  null,
  [],
  { subject: 'general', id: null, level: 1, note: 'x' },
  { subject: 'character', id: 'nobody', level: 'all', note: 'x' },
  { subject: 'character', id: 'accident-fire', level: 2, note: 'x' },
  { subject: 'card', id: 'not-a-card', level: 'all', note: 'x' },
  { subject: 'card', id: 'sig-accident-fire', level: 4, note: 'x' },
  { subject: 'card', id: 'sig-accident-fire', level: 'all', note: '   ' },
  {
    subject: 'card',
    id: 'sig-accident-fire',
    level: 'all',
    note: 'x'.repeat(VT_REVIEW_NOTE_LIMIT + 1),
  },
  { subject: 'villain', id: null, level: 'all', note: 'x' },
])
  assert.equal(
    buildVtReview(bad),
    null,
    `rejects ${JSON.stringify(bad)?.slice(0, 60)}`,
  )

assert.deepEqual(parseReviewedIds('["a","a","b",3]'), ['a', 'b'])
assert.deepEqual(parseReviewedIds('{oops'), [])
console.log(
  `Villain Tactics cast bible checks passed (${catalog.size} reviewable cards).`,
)
