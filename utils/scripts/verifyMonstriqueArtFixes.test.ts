// MONSTRIQUE art fixes (conductor monstress-convention/t-009, Silas
// 2026-11-29: "Yes, fix those errors, for the norb one, do what makes the most
// sense", and 2026-11-30: "Yes on retouches").
//
// Delivered paintings with garbled lettering, a real dagger and a glazed
// mirror are retouched in place, and each retouch names its source ArtImage.
// The exhibit hall's lines count the five easels it paints. Norb's model sheet
// puts his magnifying lens over his RIGHT eye, as canonical krea2 Norb
// (ArtImage 280897) does, and Albina's says white before anything else.
//
// The crypt confrontation panel's mirror frame is empty too, and no lips are
// painted black: Iris wears berry on the Last Call plate, Cleo deep plum and
// the Countess red on every dialogue mood, and the rig cutter repaints the
// Countess's black-painted upper lip on her rest mouth.
//
// ART-FIXES-R1 re-renders: Albina is milk-white with pink eyes on her
// cut-out, her four dialogue moods and every rig part (A-pose 282535 and
// head sheet 282536; her expression sheet is 282534). Her stage figure
// re-render (282533) came back pale green with a yellow eye, so her cut-out
// is the white A-pose until a reviewed r3 lands. Little Miss Nobody is
// 282537, with Iris bare-handed and Norb's lens over his right eye. The
// Countess's cut-out (her rig's fallback) and Iris on that plate have their
// dark lips recoloured too. The leads keep painted-lid blinks, and Norb's
// lids are his skin rather than a grey from his lens rim.
//
// ART-FIXES-R2: Albina's stage figure r3 (282992) is milk-white and fully
// reptilian, so it is her cut-out, with its yellow eye recoloured pink.
// Siobhan's r4 (282993) is a human face with wolf ears for the fourth time,
// so her cut-out is her wolf-headed A-pose (282288), the painting her rig is
// cut from. Neither is queued again.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'
import { CHAPTER_FIVE_ROOMS } from '../monstressConvention/chapterFive'
import { CHAPTER_SIX_ROOMS } from '../monstressConvention/chapterSix'
import {
  CAST_FIGURES,
  CAST_PORTRAITS,
  PLACE_ART,
  RETOUCHED_ART,
  ROOM_BACKDROPS,
  SCRAPBOOK_ART,
  UI_ICON_ART,
} from '../monstrique/stageArt'
import { castRigFor } from '../monstrique/castRigs'
import { GENERAL_CUTSCENE_PANELS } from '../monstrique/cutscenePanels'
import { CHARACTER_MODELS } from '../monstrique/characterModels'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const committed = (src: string) => existsSync(new URL('public' + src, root))

const EXPECTED: Record<string, number> = {
  '/monstress-convention/rooms/convention-center.webp': 284151,
  '/monstress-convention/rooms/city-map.webp': 280964,
  '/monstress-convention/rooms/couture-house.webp': 281775,
  '/monstress-convention/rooms/hot-tub.webp': 281780,
  '/monstress-convention/rooms/exhibit-hall.webp': 282005,
  '/monstress-convention/rooms/pack-dive-bar.webp': 282007,
  '/monstress-convention/rooms/hex-giggles-back.webp': 282023,
  '/monstress-convention/rooms/mansion-crypt.webp': 282024,
  '/monstress-convention/endings/miss-scapegoat.webp': 282030,
  '/monstress-convention/endings/ten-percent.webp': 282032,
  '/monstress-convention/cutscenes/last-call-again/confrontation-1.webp': 282289,
  '/monstress-convention/endings/last-call.webp': 282290,
  '/monstress-convention/endings/little-miss-nobody.webp': 282537,
  '/monstress-convention/cast/draculina.webp': 281783,
  '/monstress-convention/cast/albina.webp': 282992,
  '/monstress-convention/cast/siobhan.webp': 282288,
  '/monstress-convention/portraits/cleo-neutral.webp': 281782,
  '/monstress-convention/portraits/cleo-deadpan.webp': 281782,
  '/monstress-convention/portraits/cleo-laughing.webp': 281782,
  '/monstress-convention/portraits/cleo-annoyed.webp': 281782,
  '/monstress-convention/portraits/draculina-neutral.webp': 281784,
  '/monstress-convention/portraits/draculina-deadpan.webp': 281784,
  '/monstress-convention/portraits/draculina-double-take.webp': 281784,
  '/monstress-convention/portraits/iris-neutral.webp': 283647,
  '/monstress-convention/portraits/iris-sass.webp': 283648,
  '/monstress-convention/portraits/iris-laughing.webp': 283649,
  '/monstress-convention/portraits/iris-double-take.webp': 283650,
  '/monstress-convention/portraits/iris-annoyed.webp': 283651,
  '/monstress-convention/portraits/iris-rueful.webp': 283652,
  '/monstress-convention/portraits/iris-curious.webp': 283653,
  '/monstress-convention/portraits/iris-brave.webp': 283654,
  '/monstress-convention/portraits/iris-flirt.webp': 283655,
  '/monstress-convention/portraits/iris-disgust.webp': 283656,
  '/monstress-convention/ui/avatar-iris.webp': 283665,
  '/monstress-convention/ui/evidence/call-sheet.webp': 283752,
  '/monstress-convention/ui/evidence/prop-invoice.webp': 283750,
  '/monstress-convention/ui/items/invoice-sheet.webp': 283681,
  '/monstress-convention/ui/items/comeback-invite.webp': 283687,
  '/monstress-convention/ui/items/plastic-fangs.webp': 283678,
  '/monstress-convention/ui/evidence/lookalike-contract.webp': 283774,
  '/monstress-convention/ui/evidence/tour-insert.webp': 283786,
  '/monstress-convention/ui/evidence/roadshow-program.webp': 283791,
  '/monstress-convention/ui/evidence/tape-dubbed.webp': 283800,
  '/monstress-convention/ui/evidence/shade-accounts.webp': 283784,
  '/monstress-convention/ui/evidence/harker-file-3.webp': 283779,
  '/monstress-convention/ui/evidence/harker-file-2.webp': 283770,
  '/monstress-convention/ui/evidence/standing-invite.webp': 283807,
  '/monstress-convention/ui/evidence/deluxe-insert.webp': 283794,
  '/monstress-convention/ui/places/exhibit-hall.webp': 283839,
  '/monstress-convention/ui/places/sewer-dressing-room.webp': 283843,
  '/monstress-convention/ui/scrapbook/deal-tour-insert.webp': 283873,
  '/monstress-convention/ui/scrapbook/deal-drums.webp': 283877,
  '/monstress-convention/ui/scrapbook/deal-prop-invoice.webp': 283867,
  '/monstress-convention/ui/scrapbook/deal-roadshow.webp': 283875,
  '/monstress-convention/ui/scrapbook/deal-deluxe-insert.webp': 283874,
  '/monstress-convention/ui/items/fish-stick-box.webp': 283682,
  '/monstress-convention/ui/evidence/lagoon-lass.webp': 283773,
  '/monstress-convention/ui/scrapbook/deal-lagoon-lass.webp': 283870,
}

assert.deepEqual(
  Object.fromEntries(RETOUCHED_ART.map((art) => [art.file, art.artImageId])),
  EXPECTED,
  'every retouched file names its source ArtImage',
)
const backdrops = Object.values(ROOM_BACKDROPS)
const plates = MONSTRESS_CONVENTION.endings.map((ending) => ending.art?.src)
const panels = Object.values(GENERAL_CUTSCENE_PANELS)
const portraits = Object.values(CAST_PORTRAITS).flatMap((moods) =>
  Object.values(moods ?? {}).map((portrait) => portrait!.src),
)
const figures = Object.values(CAST_FIGURES)
const icons = [
  ...Object.values(UI_ICON_ART),
  ...Object.values(PLACE_ART),
  ...Object.values(SCRAPBOOK_ART),
]
for (const art of RETOUCHED_ART) {
  assert.ok(committed(art.file), art.file + ' is committed')
  assert.ok(art.retouch.length > 20, art.file + ' says what was retouched')
  const backdrop = backdrops.find((room) => room!.src === art.file)
  const figure = figures.find((cast) => cast!.src === art.file)
  const icon = icons.find((ui) => ui!.src === art.file)
  if (backdrop) assert.equal(backdrop.artImageId, art.artImageId, art.file)
  else if (figure) assert.equal(figure.artImageId, art.artImageId, art.file)
  else if (icon) assert.equal(icon.artImageId, art.artImageId, art.file)
  else
    assert.ok(
      plates.includes(art.file) ||
        panels.includes(art.file) ||
        portraits.includes(art.file),
      art.file +
        ' is a cut-out, an ending plate, a cutscene panel or a portrait',
    )
}

// Pixels: inside each mouth box, lipstick (red over green, blue over green:
// berry, plum or red, never brown skin) outnumbers near-black paint.
const pixels = async (
  file: string,
  box: [number, number, number, number],
  half = false,
) => {
  const { data, info } = await sharp(new URL('public' + file, root).pathname)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const [left, top, width, height] = box
  let lip = 0
  let black = 0
  let red = 0
  let blue = 0
  for (let y = top; y < top + (half ? height / 2 : height); y++)
    for (let x = left; x < left + width; x++) {
      const i = (y * info.width + x) * 4
      const [r, g, b, a] = [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!]
      if (a < 160) continue
      if (r >= g + 50 && b >= g + 10) lip++
      if (r + g + b < 120) black++
      red += r
      blue += b
    }
  return { lip, black, red, blue, info }
}
const LIPS: [string, [number, number, number, number]][] = [
  ['/monstress-convention/endings/last-call.webp', [428, 372, 55, 34]],
  ['/monstress-convention/portraits/cleo-neutral.webp', [50, 180, 50, 20]],
  ['/monstress-convention/portraits/cleo-deadpan.webp', [44, 190, 36, 24]],
  ['/monstress-convention/portraits/cleo-laughing.webp', [40, 163, 55, 10]],
  ['/monstress-convention/portraits/cleo-annoyed.webp', [50, 197, 36, 22]],
  ['/monstress-convention/portraits/draculina-neutral.webp', [80, 200, 50, 30]],
  ['/monstress-convention/portraits/draculina-deadpan.webp', [78, 196, 20, 28]],
  [
    '/monstress-convention/portraits/draculina-double-take.webp',
    [92, 188, 30, 12],
  ],
  ['/monstress-convention/cast/draculina.webp', [176, 158, 44, 25]],
  ['/monstress-convention/endings/little-miss-nobody.webp', [461, 227, 17, 8]],
]
for (const [file, box] of LIPS) {
  const { lip, black } = await pixels(file, box)
  assert.ok(lip > black * 2, file + ' lips are lipstick, not black paint')
}
const rest = '/monstress-convention/rig/draculina/mouth-rest.webp'
const restSize = await sharp(new URL('public' + rest, root).pathname).metadata()
const restTop = await pixels(
  rest,
  [0, 0, restSize.width!, restSize.height!],
  true,
)
assert.ok(restTop.lip > restTop.black, 'the Countess’s rest upper lip is red')
const cutter = read('scripts/cut_monstrique_rig_parts.py')
assert.equal(
  cutter.match(/'ink_lips':/g)?.length,
  1,
  'only the Countess repaints a black-painted lip',
)
assert.match(cutter, /def repaint_ink_lips/)
const glass = await pixels(
  '/monstress-convention/cutscenes/last-call-again/confrontation-1.webp',
  [245, 140, 85, 180],
)
assert.ok(
  glass.red > glass.blue * 1.15,
  'the confrontation mirror frame holds warm stone, not blue-grey glass',
)
assert.match(CHARACTER_MODELS.iris.identity.join(' '), /bold berry lipstick/)
assert.match(CHARACTER_MODELS.cleo.wardrobe, /deep plum lipstick/)
assert.match(CHARACTER_MODELS.draculina.wardrobe, /red lipstick/)
for (const id of ['iris', 'cleo', 'draculina'] as const)
  assert.ok(CHARACTER_MODELS[id].never.includes('black lipstick'), id)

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

// Albina's art, pixel by pixel: milk-white scales (near-neutral light
// pixels), no olive-green scales, and pink rather than yellow eyes.
const palette = async (file: string) => {
  const { data } = await sharp(new URL('public' + file, root).pathname)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const count = { white: 0, olive: 0, pink: 0, yellow: 0 }
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!]
    if (a < 160) continue
    const spread = Math.max(r, g, b) - Math.min(r, g, b)
    if (r > 200 && g > 200 && b > 190 && spread < 30) count.white++
    if (r - b >= 35 && g - b >= 35 && r + g + b < 600) count.olive++
    if (r >= g + 40 && b >= g + 10) count.pink++
    if (r >= b + 60 && g >= b + 50) count.yellow++
  }
  return count
}
const albinaArt = [
  '/monstress-convention/cast/albina.webp',
  ...['neutral', 'weary', 'laughing', 'double-take'].map(
    (mood) => '/monstress-convention/portraits/albina-' + mood + '.webp',
  ),
  ...['head', 'torso', 'hips'].map(
    (part) => '/monstress-convention/rig/albina/' + part + '.webp',
  ),
]
for (const file of albinaArt) {
  const { white, olive } = await palette(file)
  assert.ok(white > olive * 50, file + ' paints Albina milk-white, not olive')
}
const albinaEyes = await palette(
  '/monstress-convention/rig/albina/eyes-open.webp',
)
assert.equal(albinaEyes.yellow, 0, 'Albina’s rig eyes are not yellow')
assert.ok(albinaEyes.pink > 20, 'Albina’s rig eyes are pink')
assert.equal(CAST_FIGURES.albina?.artImageId, 282992, 'her white r3 figure')
assert.match(CAST_FIGURES.albina!.alt, /milk-white albino alligator/)
assert.doesNotMatch(CAST_FIGURES.albina!.alt, /yellow|green|olive/)
const albinaCutoutEye = async () => {
  const { data } = await sharp(
    new URL('public/monstress-convention/cast/albina.webp', root).pathname,
  )
    .extract({ left: 430, top: 114, width: 28, height: 16 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  let pink = 0
  let yellow = 0
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
    if (r >= g + 40 && b >= g + 10) pink++
    if (r >= b + 50 && g >= b + 40) yellow++
  }
  return { pink, yellow }
}
const cutoutEye = await albinaCutoutEye()
assert.equal(cutoutEye.yellow, 0, 'Albina’s cut-out eye is not yellow')
assert.ok(cutoutEye.pink > 20, 'Albina’s cut-out eye is pink')
assert.equal(
  CAST_FIGURES.siobhan?.artImageId,
  282288,
  'Siobhan’s cut-out is her wolf-headed A-pose',
)
assert.equal(castRigFor('siobhan')?.seed, CAST_FIGURES.siobhan?.artImageId)
assert.match(CAST_FIGURES.siobhan!.alt, /wolf’s head/)
assert.equal(castRigFor('albina')?.seed, 282535)
assert.equal(castRigFor('albina')?.signature, 'diva-fling')
assert.match(cutter, /albina +A-pose ArtImage 282535, head sheet 282536/)
assert.equal(
  cutter.match(/'iris': \{'from'/g)?.length,
  1,
  'only Albina repaints an iris',
)
assert.equal(
  cutter.match(/'offset':/g)?.length,
  1,
  'only Albina offsets a cell',
)
assert.match(cutter, /def recolor_iris/)
const albinaRig = 'public/monstress-convention/rig/albina/'
assert.notDeepEqual(
  readFileSync(new URL(albinaRig + 'eyes-blink.webp', root)),
  readFileSync(new URL(albinaRig + 'eyes-open.webp', root)),
  'Albina blinks on painted lids',
)
assert.match(plateAlt('little-miss-nobody'), /bare-handed Iris/)

// The leads' blinks are painted lids (their sheets' eyes-shut cells came back
// open-eyed). Norb's close on his own skin, through the lens tint on his
// magnified eye, rather than on a grey sampled from the lens rim.
const lids = async (file: string) => {
  const { data } = await sharp(new URL('public' + file, root).pathname)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  let skin = 0
  let grey = 0
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!]
    if (a < 160) continue
    if (r >= g + 25 && r >= b + 40 && r > 170) skin++
    if (Math.abs(r - g) < 18 && Math.abs(g - b) < 18 && r > 110 && r < 225)
      grey++
  }
  return { skin, grey }
}
for (const lead of ['iris', 'norb']) {
  const { skin, grey } = await lids(
    '/monstress-convention/rig/' + lead + '/eyes-blink.webp',
  )
  assert.ok(skin > grey * 3, lead + ' blinks on skin-coloured lids')
}
const norbEyes = cutter.slice(cutter.indexOf("'norb': {"))
assert.match(norbEyes, /'lid_tint': \{'probe'/)
assert.match(norbEyes, /'lid_c': \(502, 218\), 'lid_r': \(10, 16\)/)
assert.equal(cutter.match(/'lid_tint':/g)?.length, 1, 'only Norb tints a lid')

// The convention center's headshots are Cleo's canonical portrait: her
// blue-and-gold nemes fills the big frame where a black-bobbed human woman was
// (her painted bob was about 2,000 near-black pixels of this box).
const headshot = async () => {
  const { data } = await sharp(
    new URL('public/monstress-convention/rooms/convention-center.webp', root)
      .pathname,
  )
    .extract({ left: 912, top: 402, width: 66, height: 98 })
    .raw()
    .toBuffer({ resolveWithObject: true })
  let nemesBlue = 0
  let bob = 0
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
    if (b > r + 40 && b > g + 20) nemesBlue++
    if (r + g + b < 60) bob++
  }
  return { nemesBlue, bob }
}
const cleoHeadshot = await headshot()
assert.ok(cleoHeadshot.nemesBlue > 150, 'Cleo’s nemes on her headshot')
assert.ok(cleoHeadshot.bob < 1200, 'no black bob on Cleo’s headshot')

// The Lagoon Lass mascot is Laguna's own fish face (pink fins, teal head),
// not the green-skinned human pin-up the icons came back with: every box face
// shows her salmon-pink fins (the pin-ups had 2 to 26 such pixels, the
// retouches 65 to 235), and the pin-up's pale green skin (440 to 1470 pixels
// a box) is gone; Laguna's own head keeps under 200.
const mascot = async (file: string, box: [number, number, number, number]) => {
  const [left, top, width, height] = box
  const { data } = await sharp(new URL('public' + file, root).pathname)
    .extract({ left, top, width, height })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  let fin = 0
  let pinUpSkin = 0
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i]!, data[i + 1]!, data[i + 2]!, data[i + 3]!]
    if (a < 160) continue
    if (r > 170 && g >= 95 && g <= 175 && b >= 95 && b <= 180 && r - g > 35)
      fin++
    if (g > 150 && g > r + 25 && g > b + 15) pinUpSkin++
  }
  return { fin, pinUpSkin }
}
const MASCOTS: [string, [number, number, number, number]][] = [
  ['/monstress-convention/ui/items/fish-stick-box.webp', [44, 30, 66, 80]],
  ['/monstress-convention/ui/evidence/lagoon-lass.webp', [24, 44, 40, 56]],
  ...(
    [
      [43, 31, 42, 46],
      [104, 29, 42, 46],
      [60, 85, 44, 54],
      [126, 82, 44, 54],
      [1, 150, 50, 56],
      [77, 144, 46, 56],
      [148, 140, 44, 52],
    ] as [number, number, number, number][]
  ).map(
    (box) =>
      ['/monstress-convention/ui/scrapbook/deal-lagoon-lass.webp', box] as [
        string,
        [number, number, number, number],
      ],
  ),
]
for (const [file, box] of MASCOTS) {
  const { fin, pinUpSkin } = await mascot(file, box)
  assert.ok(fin >= 50, `${file} ${box.join(',')} shows Laguna’s pink fins`)
  assert.ok(
    pinUpSkin < 200,
    `${file} ${box.join(',')} keeps none of the pin-up’s green skin`,
  )
}

console.log(
  `Monstrique art fixes: ${RETOUCHED_ART.length} retouched paintings with source ArtImages, five easels, the empty crypt frames, canonical lipstick, Norb's right-eye lens, white, pink-eyed Albina, wolf-headed Siobhan and fish-faced Lagoon Lass boxes passed`,
)
