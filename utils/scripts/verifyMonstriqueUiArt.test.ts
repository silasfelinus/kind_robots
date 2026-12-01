// MONSTRIQUE painted UI art (conductor monstress-convention t-029; Silas
// 2026-12-01 PT: "we need to generate real images for icons and portraits,
// no svg or low efforts"). Iris and Norb have a painted dialogue bust for
// every mood a line can be read in, the swap chip shows painted avatars, and
// every delivered verb, item, button, title-menu and evidence icon from
// UI-ICONS-R1 and UI-EVIDENCE-ICONS-R1 is a committed 128px transparent
// cut-out wired where its vector glyph was. Undelivered clues keep a
// fallback: the painted generic evidence icon, then the vector glyph.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import sharp from 'sharp'
import { EVIDENCE, ITEMS, type Verb } from '../monstressConvention/prologue'
import {
  CAST_PORTRAITS,
  IRIS_PORTRAIT_ART,
  IRIS_PORTRAIT_MOODS,
  NORB_PORTRAIT_ART,
  NORB_PORTRAIT_MOODS,
  RETOUCHED_ART,
  SPEAKER_MOODS,
  UI_ICON_ART,
  portraitFor,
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
assert.ok(uiIconArt('avatar:iris') && uiIconArt('avatar:norb'))
const clues = icons.filter(([key]) => key.startsWith('evidence:'))
assert.ok(clues.length >= 29, 'delivered clues are wired')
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

console.log(
  `Monstrique UI art: ${icons.length} painted icons and avatars, ${IRIS_PORTRAIT_MOODS.length} Iris and ${NORB_PORTRAIT_MOODS.length} Norb busts covering ${SPEAKER_MOODS.length} moods, berry lips and the Countess's laugh passed`,
)
