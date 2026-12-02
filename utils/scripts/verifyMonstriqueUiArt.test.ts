// MONSTRIQUE painted UI art (conductor monstress-convention t-029; Silas
// 2026-12-01 PT: "we need to generate real images for icons and portraits,
// no svg or low efforts"). Iris and Norb have a painted dialogue bust for
// every mood a line can be read in, the swap chip shows painted avatars, and
// every cell of the six UI ledgers (UI-PORTRAITS-R1 and R2, UI-ICONS-R1,
// UI-ICONS-R2, UI-EVIDENCE-ICONS-R1, UI-PLACES-AND-SCRAPBOOK-R1, mirrored in
// fixtures/monstriqueUiArtLedgers.json) is a committed file wired where its
// vector glyph or brief-only tile was: 128px icon cut-outs, 192px map places
// and 280x360 scrapbook pages. Vector glyphs remain only as code fallbacks.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import {
  EVIDENCE,
  HOTEL_ROOMS,
  ITEMS,
  type RoomId,
  type Verb,
} from '../monstressConvention/prologue'
import { LEDGER_PAGES } from '../monstressConvention/scrapbookLedger'
import {
  CAST_PORTRAITS,
  IRIS_PORTRAIT_ART,
  IRIS_PORTRAIT_MOODS,
  NORB_PORTRAIT_ART,
  NORB_PORTRAIT_MOODS,
  PLACE_ART,
  RETOUCHED_ART,
  SCRAPBOOK_ART,
  SPEAKER_MOODS,
  UI_ICON_ART,
  placeArt,
  portraitFor,
  scrapbookArt,
  speakerMood,
  uiIconArt,
} from '../monstrique/stageArt'
import { hotspotOptions } from '../monstrique/stageActions'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const publicPath = (src: string) => new URL('public' + src, root).pathname

// --- 1. Every wired file is committed at its game size --------------------

const icons = Object.entries(UI_ICON_ART)
assert.ok(icons.length >= 91, 'verbs, items, buttons, menu, clues, avatars')
for (const [key, art] of icons) {
  assert.ok(art, key)
  assert.ok(existsSync(publicPath(art.src)), art.src + ' is committed')
  assert.ok(art.artImageId > 283000, key + ' names its delivered ArtImage')
  const meta = await sharp(publicPath(art.src)).metadata()
  assert.equal(meta.format, 'webp', art.src)
  assert.equal(meta.width, 128, art.src)
  assert.equal(meta.height, 128, art.src)
  if (!key.startsWith('avatar:'))
    assert.ok(meta.hasAlpha, art.src + ' is a cut-out that sits on any tile')
}

for (const ids of [IRIS_PORTRAIT_ART, NORB_PORTRAIT_ART])
  for (const id of Object.values(ids))
    assert.ok(id >= 283647 && id <= 283663, 'a UI-PORTRAITS-R1 ArtImage')
const leads = { iris: IRIS_PORTRAIT_MOODS, norb: NORB_PORTRAIT_MOODS }
for (const [lead, moods] of Object.entries(leads)) {
  const set = CAST_PORTRAITS[lead as 'iris' | 'norb'] ?? {}
  assert.deepEqual(Object.keys(set).sort(), [...moods].sort(), lead)
  for (const portrait of Object.values(set)) {
    assert.ok(existsSync(publicPath(portrait.src)), portrait.src)
    const meta = await sharp(publicPath(portrait.src)).metadata()
    assert.equal(meta.width, 256, portrait.src)
    assert.equal(meta.height, 256, portrait.src)
  }
}
assert.ok(
  existsSync(
    publicPath('/monstress-convention/portraits/draculina-laughing.webp'),
  ),
)

// --- 2. Iris and Norb have a painted bust for every mood the game uses ---

for (const mood of SPEAKER_MOODS) {
  assert.match(portraitFor('iris', mood)?.src ?? '', /\/iris-[a-z-]+\.webp$/)
  assert.match(portraitFor('norb', mood)?.src ?? '', /\/norb-[a-z-]+\.webp$/)
}
const IRIS_FACE: Record<string, string> = {
  neutral: 'neutral',
  shock: 'double-take',
  smirk: 'sass',
  flirt: 'flirt',
  wistful: 'rueful',
  grudge: 'annoyed',
  disgust: 'disgust',
  brave: 'brave',
  curious: 'curious',
}
for (const [mood, face] of Object.entries(IRIS_FACE))
  assert.ok(portraitFor('iris', mood)?.src.endsWith('iris-' + face + '.webp'))
const NORB_FACE: Record<string, string> = {
  neutral: 'neutral',
  recoil: 'recoil',
  deduce: 'deduce',
  shock: 'double-take',
  curious: 'unblinking',
}
for (const [mood, face] of Object.entries(NORB_FACE))
  assert.ok(portraitFor('norb', mood)?.src.endsWith('norb-' + face + '.webp'))
const usedFaces = new Set(
  SPEAKER_MOODS.flatMap((mood) => [
    portraitFor('iris', mood)?.src,
    portraitFor('norb', mood)?.src,
  ]),
)
assert.ok(usedFaces.size >= 14, 'the leads change face with the line')

assert.equal(speakerMood('norb', 'Do not touch that. Germs.'), 'recoil')
assert.equal(speakerMood('norb', 'Good heavens!'), 'shock')
assert.equal(speakerMood('norb', 'Which means the ice came first.'), 'deduce')
assert.equal(speakerMood('norb', 'And where were you at midnight?'), 'curious')
assert.equal(speakerMood('norb', 'Room 207.'), 'neutral')
assert.equal(speakerMood('iris', 'Well, aren’t you cute.'), 'flirt')
assert.equal(speakerMood('iris', 'Ew, that’s gross.'), 'disgust')
assert.equal(speakerMood('iris', 'Stand back, Norb.'), 'brave')
assert.equal(speakerMood('iris', 'What’s in the can?'), 'curious')

// Lips are canon: Iris berry, never black paint (as verifyMonstriqueArtFixes).
const IRIS_LIPS: [string, [number, number, number, number]][] = [
  ['/monstress-convention/ui/avatar-iris.webp', [55, 101, 27, 14]],
  ['/monstress-convention/portraits/iris-annoyed.webp', [109, 163, 36, 19]],
  ['/monstress-convention/portraits/iris-brave.webp', [122, 172, 41, 21]],
  ['/monstress-convention/portraits/iris-curious.webp', [104, 150, 32, 27]],
  ['/monstress-convention/portraits/iris-disgust.webp', [110, 190, 49, 23]],
  ['/monstress-convention/portraits/iris-double-take.webp', [98, 168, 39, 23]],
  ['/monstress-convention/portraits/iris-flirt.webp', [112, 152, 35, 19]],
  ['/monstress-convention/portraits/iris-laughing.webp', [100, 179, 51, 32]],
  ['/monstress-convention/portraits/iris-neutral.webp', [105, 182, 50, 21]],
  ['/monstress-convention/portraits/iris-rueful.webp', [120, 174, 42, 18]],
  ['/monstress-convention/portraits/iris-sass.webp', [113, 179, 43, 25]],
]
for (const [file, [left, top, width, height]] of IRIS_LIPS) {
  const { data, info } = await sharp(publicPath(file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  let berry = 0
  let black = 0
  for (let y = top; y < top + height; y++)
    for (let x = left; x < left + width; x++) {
      const i = (y * info.width + x) * 4
      const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!]
      if (r >= g + 50 && b >= g + 10) berry++
      if (r + g + b < 120) black++
    }
  assert.ok(berry > black * 2, file + ' lips are berry, not black paint')
  assert.ok(
    RETOUCHED_ART.some((art) => art.file === file),
    file + ' records its lip retouch',
  )
}

// --- 3. Every delivered icon is wired where its glyph was ----------------

const VERBS: Verb[] = [
  'walk',
  'look',
  'talk',
  'take',
  'use',
  'photograph',
  'ask',
  'flirt',
]
for (const verb of VERBS) assert.ok(uiIconArt('verb:' + verb), verb)
for (const item of Object.keys(ITEMS))
  assert.ok(uiIconArt('item:' + item), item)
for (const name of [
  'new-game',
  'continue',
  'trailer',
  'settings',
  'scrapbook',
  'achievements',
  'chapter-two',
  'chapter-three',
  'chapter-four',
  'chapter-five',
  'chapter-six',
])
  assert.ok(uiIconArt('menu:' + name), name)
for (const name of [
  'swap',
  'notebook',
  'map',
  'exits',
  'title',
  'close',
  'chat',
  'hunch',
  'hotspot',
  'use-held',
  'hang-out',
  'romance-yes',
  'romance-no',
  'topic',
  'deduction-norb',
  'deduction-reactive',
  'deduction-link',
  'filed',
  'unfiled',
  'locked',
  'score',
  'evidence',
  'graces',
  'rebuffs',
])
  assert.ok(uiIconArt('button:' + name), name)
assert.ok(uiIconArt('button:bag'), 'the Inventory button (UI-ICONS-R2)')
assert.ok(uiIconArt('avatar:iris') && uiIconArt('avatar:norb'))
const clues = icons.filter(([key]) => key.startsWith('evidence:'))
assert.equal(
  clues.length,
  Object.keys(EVIDENCE).length,
  'every clue has its painted icon',
)
for (const [key] of clues)
  assert.ok(EVIDENCE[key.slice('evidence:'.length)], key + ' is a real clue')

const scene = read(
  'components/monstress-convention/monstress-convention-scene.vue',
)
const front = read('components/monstrexx/monstrexx-front.vue')
const popover = read('components/monstrique/monstrique-stage-popover.vue')
assert.match(scene, /uiIconArt\('avatar:' \+ lead\) \?\? portraitFor\(lead\)/)
assert.match(scene, /art\('evidence:' \+ clue\) \?\? art\('button:evidence'\)/)
assert.match(scene, /data-testid="monstrique-clue-art"/)
assert.match(scene, /art\('button:hotspot'\)/)
assert.match(scene, /art\('button:score'\)/)
assert.match(scene, /art\('menu:new-game'\)/)
assert.match(scene, /moodOfLine\(speaker\.value/)
assert.match(
  front,
  /\.mx-sheet-art \{[^}]*width: 2\.75rem;[^}]*height: 2\.75rem;/,
  'the sheet header icon keeps its size',
)
assert.match(front, /class="mx-sheet-art"/)
for (const name of ['new-game', 'continue', 'trailer', 'chapter-six'])
  assert.match(front, new RegExp("menuArt\\('" + name + "'\\)"))
assert.match(popover, /uiIconArt\('button:close'\)/)
for (const css of [/\.mc-button-art \{[^}]*object-fit: contain/])
  assert.match(scene, css, 'cut-outs are never cropped')

const [yes, no] = hotspotOptions({
  hotspot: { id: 'x', verbs: [] },
  held: null,
  heldLabel: '',
  romance: [
    { answer: 'yes', label: 'Yes' },
    { answer: 'no', label: 'No' },
  ],
  friendship: false,
  chips: [],
  topicLabel: (topic) => topic,
  otherActor: 'Norb',
})
assert.equal(yes?.art, uiIconArt('button:romance-yes')?.src)
assert.equal(no?.art, uiIconArt('button:romance-no')?.src)

// Vector glyphs stay only as the fallback behind painted art.
assert.match(scene, /v-if="clueArt\(clue\)"[\s\S]*?<Icon\s+v-else/)

// --- 4. Map places and scrapbook pages (UI-PLACES-AND-SCRAPBOOK-R1) ------

for (const room of Object.keys(HOTEL_ROOMS) as RoomId[]) {
  const art = placeArt(room)
  assert.ok(art, room + ' has a painted map place')
  assert.ok(existsSync(publicPath(art.src)), art.src)
  const meta = await sharp(publicPath(art.src)).metadata()
  assert.equal(meta.format, 'webp', art.src)
  assert.equal(meta.width, 192, art.src)
  assert.equal(meta.height, 192, art.src)
  assert.ok(meta.hasAlpha, art.src + ' is a cut-out')
}
assert.equal(Object.keys(PLACE_ART).length, Object.keys(HOTEL_ROOMS).length)

const unpainted = LEDGER_PAGES.filter((page) => !page.character)
assert.equal(unpainted.length, 31, 'eras, secrets and deals')
for (const page of unpainted) {
  const art = scrapbookArt(page.id)
  assert.ok(art, page.id + ' has a painted scrapbook page')
  const meta = await sharp(publicPath(art.src)).metadata()
  assert.equal(meta.format, 'webp', art.src)
  assert.equal(meta.width, 280, art.src)
  assert.equal(meta.height, 360, art.src)
}
assert.equal(Object.keys(SCRAPBOOK_ART).length, unpainted.length)
const noPortrait = LEDGER_PAGES.filter(
  (page) => page.character && !portraitFor(page.character),
).map((page) => page.id)
assert.deepEqual(
  noPortrait,
  [],
  'every cast page shows a painted portrait, Pip included (UI-PORTRAITS-R2)',
)
const reveal = scrapbookArt('ledger-secret-unmasked')!
assert.doesNotMatch(reveal.src + reveal.alt, /dracul|countess/i)

const ledger = read('components/monstrique/monstrique-scrapbook-ledger.vue')
assert.match(
  ledger,
  /if \(!kit\.isUnlocked\('moments', page\.id\)\) return \{ brief: page\.title \}/,
  'a page shows its painting only once it is earned',
)
assert.match(ledger, /scrapbookArt\(page\.id\)/)
assert.match(scene, /placeArt\(room\)\?\.src \?\? art\('button:' \+ button\)/)
assert.match(scene, /roomArt\(exit, 'exits'\)/)
assert.match(scene, /roomArt\(shortcut, 'map'\)/)
assert.match(scene, /buttonArt\('bag'\)/)

// Albina is milk-white on her roadshow program, not the green krea2 painted.
for (const file of [
  '/monstress-convention/ui/evidence/roadshow-program.webp',
  '/monstress-convention/ui/scrapbook/deal-roadshow.webp',
]) {
  const { data, info } = await sharp(publicPath(file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  let green = 0
  for (let i = 0; i < info.width * info.height * 4; i += 4)
    if (data[i + 1]! > data[i]! + 10 && data[i + 1]! > data[i + 2]! + 40)
      green++
  assert.ok(green < info.width * info.height * 0.004, file + ' gator is white')
}

// --- 5. Every cell of the six UI ledgers is a committed, wired asset -------

type LedgerCell = { key: string; artImageId: number; asset: string }
const ledgers = JSON.parse(
  read('utils/scripts/fixtures/monstriqueUiArtLedgers.json'),
) as Record<string, LedgerCell[]>
const LEDGER_SIZES: Record<string, number> = {
  'UI-PORTRAITS-R1': 20,
  'UI-ICONS-R1': 60,
  'UI-ICONS-R2': 1,
  'UI-EVIDENCE-ICONS-R1': 71,
  'UI-PLACES-AND-SCRAPBOOK-R1': 67,
  'UI-PORTRAITS-R2': 1,
}
assert.deepEqual(
  Object.fromEntries(
    Object.entries(ledgers).map(([name, cells]) => [name, cells.length]),
  ),
  LEDGER_SIZES,
)
const wired = new Map<string, number>()
for (const art of [
  ...Object.values(UI_ICON_ART),
  ...Object.values(PLACE_ART),
  ...Object.values(SCRAPBOOK_ART),
])
  if (art) wired.set(art.src, art.artImageId)
const busts = new Set<string>()
for (const set of Object.values(CAST_PORTRAITS))
  for (const portrait of Object.values(set ?? {})) busts.add(portrait.src)
for (const mood of IRIS_PORTRAIT_MOODS)
  wired.set(
    '/monstress-convention/portraits/iris-' + mood + '.webp',
    IRIS_PORTRAIT_ART[mood],
  )
for (const mood of NORB_PORTRAIT_MOODS)
  wired.set(
    '/monstress-convention/portraits/norb-' + mood + '.webp',
    NORB_PORTRAIT_ART[mood],
  )
let cells = 0
for (const [name, rows] of Object.entries(ledgers))
  for (const cell of rows) {
    cells++
    assert.ok(cell.artImageId > 283000, name + ' ' + cell.key + ' delivered')
    assert.ok(existsSync(publicPath(cell.asset)), cell.asset + ' is committed')
    if (wired.has(cell.asset))
      assert.equal(wired.get(cell.asset), cell.artImageId, cell.key)
    else assert.ok(busts.has(cell.asset), cell.key + ' is wired')
  }
assert.equal(cells, 220)

for (const art of RETOUCHED_ART.filter((art) =>
  art.file.startsWith('/monstress-convention/ui/'),
)) {
  assert.ok(existsSync(publicPath(art.file)), art.file)
  assert.equal(wired.get(art.file), art.artImageId, art.file + ' source')
}

// --- 6. No shipped screen falls back to a glyph where art was queued -------

const SCREENS = [
  'components/monstress-convention/monstress-convention-scene.vue',
  'components/monstrexx/monstrexx-front.vue',
  'components/monstrique/monstrique-stage-popover.vue',
  'components/monstrique/monstrique-stage-caption.vue',
  'components/monstrique/monstrique-scrapbook-ledger.vue',
  'components/monstrique/monstrique-album-archive.vue',
  'utils/monstrique/stageActions.ts',
]
const PREFIX: Record<string, string> = {
  art: '',
  uiIconArt: '',
  buttonArt: 'button:',
  menuArt: 'menu:',
}
let literal = 0
for (const file of SCREENS) {
  const source = read(file)
  for (const match of source.matchAll(
    /\b(art|uiIconArt|buttonArt|menuArt)\('([a-z-]+(?::[a-z-]+)?)'\)/g,
  )) {
    literal++
    const key = PREFIX[match[1]!] + match[2]!
    assert.ok(uiIconArt(key), file + ' asks for painted ' + key)
  }
}
assert.ok(literal >= 40, 'the screens ask for their painted art by name')

console.log(
  `Monstrique UI art: ${cells} ledger cells wired, ${icons.length} painted icons and avatars, ${Object.keys(PLACE_ART).length} map places, ${Object.keys(SCRAPBOOK_ART).length} scrapbook pages, ${IRIS_PORTRAIT_MOODS.length} Iris and ${NORB_PORTRAIT_MOODS.length} Norb busts covering ${SPEAKER_MOODS.length} moods, berry lips and the Countess's laugh passed`,
)
