import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CARDS, TEAMS } from '../slimeCity/prototypes'
import { PACK_WAVE_IDS } from '../slimeCity/mythicCards'
import {
  SLIME_CITY_ART,
  slimeArtId,
  slimeCardArtId,
} from '../slimeCity/artManifest'

// slime-city/t-012 player handoff: reconcile the art manifest against the
// 300-card catalog. A card that renders without a painting, an image that is
// borrowed by two different slots, or an evolution key for a card that no
// longer exists would each ship as a visible defect.

// 1. Every catalog card has its own base painting. The pack waves (the t-080
// mythic wave and the fusion parts) are the one exception while its art ledger renders: a wave card without a
// painting shows its crew art in an image-shaped slot until it lands, and
// once it lands it is held to every check below.
const cardIds = new Set(CARDS.map((card) => card.id))
assert.equal(cardIds.size, CARDS.length, 'card ids are unique')
const awaitingArt = new Set(
  CARDS.filter(
    (card) =>
      PACK_WAVE_IDS.has(card.id) && slimeArtId('cards', card.id) === null,
  ).map((card) => card.id),
)
const illustrated = CARDS.filter((card) => !awaitingArt.has(card.id))
assert.equal(
  CARDS.length - PACK_WAVE_IDS.size,
  300,
  'CLASH catalog keeps all 300 core card ids',
)
for (const card of illustrated) {
  assert.ok(
    slimeArtId('cards', card.id) !== null,
    card.id + ' has base card art',
  )
}

// 2. Every manifest id is a positive integer and no ArtImage is reused by two
// slots (a borrowed painting reads as the wrong card or scene).
const owner = new Map<number, string>()
for (const [group, ids] of Object.entries(SLIME_CITY_ART)) {
  for (const [slug, id] of Object.entries(ids as Record<string, number>)) {
    const slot = group + '/' + slug
    assert.ok(Number.isInteger(id) && id > 0, slot + ' is a real ArtImage id')
    assert.equal(
      owner.get(id),
      undefined,
      `ArtImage ${id} is used by both ${owner.get(id)} and ${slot}`,
    )
    owner.set(id, slot)
  }
}

// 3. Every evolution painting belongs to a real card stage.
for (const key of Object.keys(SLIME_CITY_ART.evolutions)) {
  const match = /^(.+)@(2|3|3b)$/.exec(key)
  const cardId = match?.[1]
  if (!cardId) assert.fail(key + ' names a stage @2, @3 or @3b')
  assert.ok(cardIds.has(cardId), key + ' names a catalog card')
}

// 4. Every card at every level and branch resolves to some painting; never
// null, never another card's art.
const ownSlots = (id: string) =>
  new Set([
    'cards/' + id,
    'evolutions/' + id + '@2',
    'evolutions/' + id + '@3',
    'evolutions/' + id + '@3b',
  ])
for (const card of illustrated) {
  const slots = ownSlots(card.id)
  for (const level of [1, 2, 3]) {
    for (const pick of [0, 1]) {
      const art = slimeCardArtId(card.id, level, pick)
      assert.ok(art !== null, `${card.id} L${level}/${pick} has art`)
      assert.ok(
        slots.has(owner.get(art) ?? ''),
        `${card.id} L${level}/${pick} uses its own painting`,
      )
    }
  }
}

// 5. Evolution coverage ratchet. These cards still show an earlier stage's
// painting at L2/L3 until their evolution renders are delivered and curated.
// The numbers may only go down: lower a baseline when art lands.
const PENDING_EVOLUTION_ART_BASELINE: Record<string, number> = {
  catgirls: 0,
  bloodfairies: 0,
  ironjaw: 0,
  riot: 0,
  undertow: 0,
  exchange: 0,
  mercenary: 0,
}
const pending: Record<string, string[]> = {}
for (const card of CARDS.filter((c) => !PACK_WAVE_IDS.has(c.id))) {
  const team = String((card as { team?: string }).team ?? 'none')
  const missing =
    slimeArtId('evolutions', card.id + '@2') === null ||
    slimeArtId('evolutions', card.id + '@3') === null
  if (missing) (pending[team] ??= []).push(card.id)
}
for (const team of Object.keys(pending)) {
  assert.ok(
    team in PENDING_EVOLUTION_ART_BASELINE,
    team + ' is a known crew in the evolution art baseline',
  )
}
let total = 0
for (const [team, baseline] of Object.entries(PENDING_EVOLUTION_ART_BASELINE)) {
  const count = pending[team]?.length ?? 0
  total += count
  assert.ok(
    count <= baseline,
    `${team} lost evolution art: ${count} pending > baseline ${baseline}`,
  )
}
// 5. t-112: every crew's signature power has its own painting, and the VS
// power button, its dialog and the crew select show it instead of card art.
assert.equal(Object.keys(SLIME_CITY_ART.powers).length, TEAMS.length)
for (const team of TEAMS) {
  assert.ok(
    slimeArtId('powers', team.id) !== null,
    team.id + ' has a signature power painting',
  )
}
{
  const read = (file: string) =>
    readFileSync(new URL('../../components/' + file, import.meta.url), 'utf8')
  const lobby = read('slime-city-vs.vue')
  assert.match(lobby, /slimeArtId\('powers', lab\.activeTeam\)/)
  assert.doesNotMatch(lobby, /powerCards/)
  assert.equal(lobby.match(/:image-id="powerImage"/g)?.length, 2)
  assert.match(
    read('slime-city-crew-select.vue'),
    /data-testid="slime-crew-power">[\s\S]*?slimeArtId\('powers', preview\.id\)/,
  )
}

console.log(
  `Slime City art coverage verified: 300/300 core base cards, ${owner.size} unique ArtImages, ` +
    `${300 - total}/300 cards with L2 and L3 paintings (${total} pending); ` +
    `pack waves awaiting art: ${awaitingArt.size}/${PACK_WAVE_IDS.size}`,
)
