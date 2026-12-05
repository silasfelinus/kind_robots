import './verifySpaceCouchAuthoredMatch.test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  SPACE_COUCH_EXPEDITION_CATALOG as catalog,
  EXPEDITION_CARD_FACES,
  EXPEDITION_ART_GAPS,
  EXPEDITION_CONTENT_VERSION,
} from '../gameOfCaptains/multiplayer/expeditionCatalog'

assert.equal(EXPEDITION_CONTENT_VERSION, 'prototype-1')
assert.deepEqual(
  Object.values(catalog).map((deck) => deck.length),
  [6, 12, 8, 12, 8, 12, 8, 10],
)
assert.equal(EXPEDITION_CARD_FACES.length, 76)
assert.equal(new Set(EXPEDITION_CARD_FACES.map((card) => card.id)).size, 76)
assert.equal(EXPEDITION_ART_GAPS.length, 10)
for (const card of EXPEDITION_CARD_FACES) {
  assert.match(card.id, /^[a-z0-9-]+$/)
  assert.ok(card.name && card.flavor && card.rules && card.provenance)
  if (card.art.kind === 'shipped')
    assert.ok(existsSync('public' + card.art.url), card.art.url)
  else if (card.art.kind === 'existing-slot')
    assert.ok(card.art.artImageId > 0 && card.art.key)
  else
    assert.ok(
      card.art.prompt && card.art.key.startsWith('multiplayer/modules/'),
    )
}
for (const deck of [catalog.planets, catalog.casinos, catalog.encounters]) {
  assert.ok(
    new Set(
      deck.map((card) =>
        [
          card.skill,
          card.difficulty,
          card.credits,
          card.prestige,
          card.hazardous,
        ].join(':'),
      ),
    ).size >=
      deck.length - 1,
  )
  assert.ok(
    deck.every(
      (card) => card.difficulty > 0 && card.credits >= 0 && card.prestige > 0,
    ),
  )
}
assert.ok(catalog.crew.every((card) => card.cost >= 3 && card.strength >= 2))
assert.ok(
  catalog.redshirts.every((card) => card.cost <= 2 && card.strength <= 2),
)
assert.equal(new Set(catalog.aliens.map((card) => card.trigger)).size, 3)
assert.equal(new Set(catalog.modules.map((card) => card.skill)).size, 4)
console.log(
  'Space Couch expedition: 76 authored cards, 66 existing art references, 10 explicit module art gaps.',
)
