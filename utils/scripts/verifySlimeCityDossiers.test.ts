// CHARACTER DOSSIERS (Silas, 2026-12-12): every Slime City character gets a
// distinct personality, voice and backstory, plus look and scene notes the
// art pipeline can paint from. Coverage, names and art-safe wording.
import assert from 'node:assert/strict'
import { CARDS } from '../slimeCity/prototypes'
import { FUSED_FORM_CARDS } from '../slimeCity/fusionCards'
import { CLASH_EVOLUTIONS } from '../slimeCity/clashEvolutions'
import {
  SLIME_CITY_CARD_DOSSIERS,
  SLIME_CITY_DOSSIERS,
  SLIME_CITY_STORY_DOSSIERS,
  slimeCityDossier,
} from '../slimeCity/dossiers'

const characters = [...CARDS, ...FUSED_FORM_CARDS].filter(
  (card) => card.kind === 'creature' || CLASH_EVOLUTIONS[card.id]?.base,
)

for (const card of characters) {
  const dossier = slimeCityDossier(card.id)
  assert.ok(dossier, 'dossier for ' + card.id)
  assert.equal(
    dossier.name,
    CLASH_EVOLUTIONS[card.id]?.base ?? card.name,
    card.id + ' dossier uses the level one name',
  )
}

const characterIds = new Set(characters.map((card) => card.id))
for (const dossier of SLIME_CITY_CARD_DOSSIERS)
  assert.ok(
    characterIds.has(dossier.id),
    'card dossier matches a card ' + dossier.id,
  )
for (const dossier of SLIME_CITY_STORY_DOSSIERS)
  assert.ok(dossier.id.startsWith('story:'), 'story id ' + dossier.id)

const ids = SLIME_CITY_DOSSIERS.map((d) => d.id)
assert.equal(new Set(ids).size, ids.length, 'unique dossier ids')
const voices = SLIME_CITY_DOSSIERS.map((d) => d.voice)
assert.equal(new Set(voices).size, voices.length, 'every voice line differs')
const storyNames = SLIME_CITY_STORY_DOSSIERS.map((d) => d.name)
assert.equal(new Set(storyNames).size, storyNames.length, 'unique story names')

const limits = {
  role: 60,
  personality: 240,
  voice: 130,
  wants: 180,
  backstory: 520,
  look: 340,
} as const
const promptTraps =
  /\b(silhouettes?|posters?|frames?|comic panel|book cover|album cover)\b/i
const minorWords =
  /\b(child|children|kid|kids|teen|teens|teenager|girl|boy|schoolgirl|loli)\b/i

for (const dossier of SLIME_CITY_DOSSIERS) {
  for (const [field, max] of Object.entries(limits)) {
    const text = dossier[field as keyof typeof limits]
    assert.ok(text.trim(), dossier.id + ' ' + field + ' is written')
    assert.ok(text.length <= max, dossier.id + ' ' + field + ' fits')
  }
  assert.equal(dossier.quirks.length, 3, dossier.id + ' has three quirks')
  assert.equal(dossier.scenes.length, 3, dossier.id + ' has three scenes')
  for (const quirk of dossier.quirks)
    assert.ok(quirk.trim() && quirk.length <= 100, dossier.id + ' quirk fits')
  for (const scene of dossier.scenes)
    assert.ok(scene.trim() && scene.length <= 240, dossier.id + ' scene fits')
  assert.ok(
    !minorWords.test([dossier.look, ...dossier.scenes].join(' ')),
    dossier.id + ' art notes describe adults',
  )
  assert.ok(
    !promptTraps.test([dossier.look, ...dossier.scenes].join(' ')),
    dossier.id + ' art notes avoid words the art queue rejects',
  )
}

console.log(
  `slime city dossiers ok: ${SLIME_CITY_CARD_DOSSIERS.length} card characters, ${SLIME_CITY_STORY_DOSSIERS.length} story characters`,
)
