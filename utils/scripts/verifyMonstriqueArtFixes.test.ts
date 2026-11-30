// MONSTRIQUE art fixes (conductor monstress-convention/t-009, Silas
// 2026-11-29: "Yes, fix those errors, for the norb one, do what makes the most
// sense").
//
// Delivered paintings with garbled lettering, a real dagger and a glazed
// mirror are retouched in place, and each retouch names its source ArtImage.
// The exhibit hall's lines count the five easels it paints. Norb's model sheet
// puts his magnifying lens over his RIGHT eye, as canonical krea2 Norb
// (ArtImage 280897) does, and Albina's says white before anything else.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'
import { CHAPTER_FIVE_ROOMS } from '../monstressConvention/chapterFive'
import { CHAPTER_SIX_ROOMS } from '../monstressConvention/chapterSix'
import { RETOUCHED_ART, ROOM_BACKDROPS } from '../monstrique/stageArt'
import { CHARACTER_MODELS } from '../monstrique/characterModels'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const committed = (src: string) => existsSync(new URL('public' + src, root))

const EXPECTED: Record<string, number> = {
  '/monstress-convention/rooms/couture-house.webp': 281775,
  '/monstress-convention/rooms/hot-tub.webp': 281780,
  '/monstress-convention/rooms/exhibit-hall.webp': 282005,
  '/monstress-convention/rooms/pack-dive-bar.webp': 282007,
  '/monstress-convention/rooms/hex-giggles-back.webp': 282023,
  '/monstress-convention/rooms/mansion-crypt.webp': 282024,
  '/monstress-convention/endings/miss-scapegoat.webp': 282030,
  '/monstress-convention/endings/ten-percent.webp': 282032,
}

assert.deepEqual(
  Object.fromEntries(RETOUCHED_ART.map((art) => [art.file, art.artImageId])),
  EXPECTED,
  'every retouched file names its source ArtImage',
)
const backdrops = Object.values(ROOM_BACKDROPS)
const plates = MONSTRESS_CONVENTION.endings.map((ending) => ending.art?.src)
for (const art of RETOUCHED_ART) {
  assert.ok(committed(art.file), art.file + ' is committed')
  assert.ok(art.retouch.length > 20, art.file + ' says what was retouched')
  const backdrop = backdrops.find((room) => room!.src === art.file)
  if (backdrop) assert.equal(backdrop.artImageId, art.artImageId, art.file)
  else assert.ok(plates.includes(art.file), art.file + ' is an ending plate')
}

const alt = (room: keyof typeof ROOM_BACKDROPS) => ROOM_BACKDROPS[room]!.alt
assert.match(alt('exhibit-hall'), /CARDS BOUGHT & SOLD/)
assert.match(alt('exhibit-hall'), /five framed sleeves on easels/)
assert.match(alt('pack-dive-bar'), /THE PACK REUNION/)
assert.match(alt('pack-dive-bar'), /3:10 POLICE, NOISE/)
assert.match(alt('couture-house'), /Night Creatures/)
assert.match(alt('hot-tub'), /MOTEL neon/)
assert.match(alt('hex-giggles-back'), /open at LOT 5 and a photograph/)
assert.match(alt('mansion-crypt'), /empty gilt mirror frame/)
const plateAlt = (id: string) =>
  String(
    MONSTRESS_CONVENTION.endings.find((ending) => ending.id === id)?.art?.alt,
  )
assert.match(plateAlt('miss-scapegoat'), /CORRECTION/)
assert.match(plateAlt('ten-percent'), /LAST CALL MOTEL/)

const chapterFive = read('utils/monstressConvention/chapterFive.ts')
assert.match(CHAPTER_FIVE_ROOMS['exhibit-hall'].caption, /five framed sleeves/)
assert.doesNotMatch(chapterFive, /seven framed sleeves|Seven sleeves/)
assert.match(chapterFive, /Seven albums and five easels/)
const chapterSix = read('utils/monstressConvention/chapterSix.ts')
assert.match(chapterSix, /mirror frame with no glass in it/)
assert.match(chapterSix, /The top one is open at a jewelled dagger/)
assert.ok(
  CHAPTER_SIX_ROOMS['mansion-crypt'].hotspots.some(
    (spot) => spot.id === 'crypt-frame',
  ),
)

const norb = CHARACTER_MODELS.norb.identity.join(' ')
assert.match(norb, /magnifying lens over his right eye/)
assert.match(norb, /on the left side of his face as we look at him/)
assert.doesNotMatch(norb, /left lens|left eye much larger|lens over his left/)

// Norb's whole sheet is the approved canon (Silas 2026-11-28 PT: "I'm ok
// working with the latest designs and running with them as the expected
// look"; krea2 Norb ArtImage 280897): a big round head, greying brown hair, a
// pink bulbous nose, stubble, the lens over his right eye, a hot-pink T-shirt,
// a charcoal jacket and yellow gloves, and no Quasimodo-era hump, buck teeth
// or comb-over anywhere he is described.
const norbModel = CHARACTER_MODELS.norb
const norbSheet = [
  norbModel.silhouette,
  ...norbModel.identity,
  norbModel.wardrobe,
  norbModel.acting,
  norbModel.caricature,
  norbModel.tags,
  norbModel.bio,
  ...norbModel.expressions.map((expression) => expression.prompt),
].join(' ')
for (const canon of [
  /big round head/,
  /brown hair greying at the temples/,
  /round bulbous pink nose/,
  /grey stubble/,
  /hot-pink (?:convention )?T-shirt/,
  /charcoal-grey suit jacket/,
  /yellow rubber gloves/,
])
  assert.match(norbSheet, canon, 'Norb canon: ' + canon.source)
assert.doesNotMatch(
  norbSheet,
  /hump|hunch|buck|comb.?over|bald|Quasimodo|Igor|Lorre|bulging|mismatched|misshapen|doorknob|froggy|galoshes/i,
  'nothing of the retired Quasimodo-era Norb',
)
for (const never of ['hump', 'buck teeth', 'comb-over'])
  assert.ok(
    norbModel.never.includes(never),
    'Norb is never drawn with ' + never,
  )
assert.ok(norbModel.never.includes('magnifying lens over his left eye'))
assert.ok(!norbModel.never.includes('matching eyes'), 'his eyes match')
assert.ok(norbModel.sprite.lens && norbModel.sprite.hairStyle === 'tousled')
assert.ok(!('hunch' in norbModel.sprite), 'his vector stand-in has no hump')
const norbText = [
  'utils/monstressConvention/prologue.ts',
  'utils/playbookKit/games/monstressConvention.ts',
].map(read)
for (const text of norbText)
  assert.doesNotMatch(
    text,
    /my hump|of hump|buck teeth|hunched torso/i,
    'player-facing text describes canonical Norb',
  )
assert.match(norbText[0]!, /Those are my shoulders, Iris/)
assert.match(norbText[0]!, /one eye the size of a saucer behind that lens/)

const albina = CHARACTER_MODELS.albina
assert.match(albina.identity.join(' '), /milk-white albino scales/)
assert.match(albina.identity.join(' '), /pink eyes/)
assert.ok(albina.never.includes('green or olive scales'))
assert.ok(albina.never.includes('yellow eyes'))

console.log(
  `Monstrique art fixes: ${RETOUCHED_ART.length} retouched paintings with source ArtImages, five easels, the empty crypt frame, Norb's right-eye lens and white Albina passed`,
)
