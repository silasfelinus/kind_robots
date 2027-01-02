import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DECK_CATALOG_PAGE_SIZE,
  deckCatalogFilter,
  deckCatalogPage,
  parseDeckCatalogQuery,
} from '../../server/utils/holodeckDeckCatalog.ts'

test('the source and cursor are bounded and a viewer cannot be selected by query', () => {
  assert.deepEqual(parseDeckCatalogQuery({ source: 'bots' }), {
    source: 'bots',
    after: 0,
  })
  assert.deepEqual(
    parseDeckCatalogQuery({ source: 'dream-locations', after: '12' }),
    {
      source: 'dream-locations',
      after: 12,
    },
  )
  for (const query of [
    { source: 'all-dreams' },
    { source: 'scenarios', after: '2147483648' },
    { source: 'scenarios', after: '-2' },
    { source: 'scenarios', after: ['2', '5'] },
    { source: 'scenarios', actorId: '7' },
    { source: 'bots', includeMature: 'true' },
  ])
    assert.equal(parseDeckCatalogQuery(query), null)
})

test('the filtering predicate is public-only for guests and exact owner-or-public for each account', () => {
  const scope = { id: { gt: 6 }, isActive: true, isMature: false }
  assert.deepEqual(deckCatalogFilter(null, 6), { ...scope, isPublic: true })
  assert.deepEqual(deckCatalogFilter(3, 6), {
    ...scope,
    OR: [{ isPublic: true }, { userId: 3 }],
  })
  assert.deepEqual(deckCatalogFilter(7, 6), {
    ...scope,
    OR: [{ isPublic: true }, { userId: 7 }],
  })
})

test('the card wire carries ID and label only and advances across blank labels', () => {
  const rows = Array.from({ length: DECK_CATALOG_PAGE_SIZE + 1 }, (_, i) => ({
    id: i + 1,
    label: i ? ' ' : ' Example card ',
    secretNotes: 'Must never appear',
    userId: 99,
    imagePath: '/ignored',
  }))
  assert.deepEqual(deckCatalogPage(rows, 'scenarios', 8), {
    source: 'scenarios',
    actorId: 8,
    next: DECK_CATALOG_PAGE_SIZE,
    cards: [{ id: 1, label: 'Example card' }],
  })
  assert.equal(deckCatalogPage(rows.slice(0, 1), 'bots', null).next, null)
})
