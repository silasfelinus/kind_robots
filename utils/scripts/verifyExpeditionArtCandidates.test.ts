import assert from 'node:assert/strict'
import {
  EXPEDITION_ART_GAPS,
  EXPEDITION_CARD_FACES,
} from '../gameOfCaptains/multiplayer/expeditionCatalog'
import { COUCH_EXPEDITION_ART_IDS } from '../gameOfCaptains/multiplayer/expeditionPaintings'
import {
  EXPEDITION_CANDIDATE_JOBS,
  expeditionCandidateInventory,
} from '../gameOfCaptains/multiplayer/expeditionArtCandidates'

// The inventory keeps every commissioned slot: curated keepers now
// resolve as existing slots (Pip and Lumen from CURATION-REDO-3), so no gaps remain.
const delivered = Object.keys(COUCH_EXPEDITION_ART_IDS)
const gaps = EXPEDITION_ART_GAPS.flatMap((card) =>
  card.art.kind === 'needed' ? [card.art.key] : [],
)
assert.deepEqual(gaps, [])
assert.deepEqual(
  Object.keys(EXPEDITION_CANDIDATE_JOBS).sort(),
  [...delivered, ...gaps].sort(),
)
for (const key of delivered)
  assert.ok(
    EXPEDITION_CARD_FACES.some(
      (card) =>
        card.art.kind === 'existing-slot' &&
        card.art.key === key &&
        card.art.artImageId === COUCH_EXPEDITION_ART_IDS[key],
    ),
    key,
  )
assert.equal(new Set(Object.values(EXPEDITION_CANDIDATE_JOBS)).size, 29)
// Nine Grand Tour planets have their own painting, distinct from the shared
// Classic Solo reveal plates; the gravity refund office awaits its reroll.
const planetCards = EXPEDITION_CARD_FACES.filter(
  (card) =>
    card.art.kind === 'existing-slot' &&
    card.art.key.startsWith('multiplayer/planets/'),
)
assert.equal(planetCards.length, 9)
assert.equal(
  new Set(
    planetCards.map((card) =>
      card.art.kind === 'existing-slot' ? card.art.artImageId : 0,
    ),
  ).size,
  9,
)
const rows = expeditionCandidateInventory(
  [
    {
      id: 81601,
      projectSlug: 'game-of-captains',
      status: 'DONE',
      artImageId: 287167,
    },
    {
      id: 81602,
      projectSlug: 'other-project',
      status: 'DONE',
      artImageId: 287168,
    },
    {
      id: 81603,
      projectSlug: 'game-of-captains',
      status: 'RUNNING',
      artImageId: 287169,
    },
    {
      id: 81604,
      projectSlug: 'game-of-captains',
      status: 'DONE',
      artImageId: 287170,
    },
  ],
  (id) => (id === 287167 ? '/private-fixture' : null),
)
assert.deepEqual(rows['multiplayer/modules/pocket-theater'], {
  jobId: 81601,
  status: 'DONE',
  artImageId: 287167,
  src: '/private-fixture',
})
for (const key of ['war-room', 'infirmary', 'shield-booster']) {
  const row = rows['multiplayer/modules/' + key]!
  assert.equal(row.src, null)
  assert.equal(row.artImageId, null)
}
assert.equal(rows['multiplayer/modules/war-room']!.status, 'UNAVAILABLE')
console.log(
  'Space Couch: exact private art candidate inventory and missing-image boundaries verified.',
)
