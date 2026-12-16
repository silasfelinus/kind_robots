// MONSTRIQUE polish from the t-012 playthrough report (2026-12-02): the docked
// caption never covers a hotspot, the site header follows the chapter in play,
// and the settings "Dashboard icon" pin is a 44px touch target.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CHAPTER_HEADLINES } from '../monstressConvention/chapterHeadlines'
import { roomForAudience } from '../monstressConvention/edition'
import { HOTEL_ROOMS, type RoomId } from '../monstressConvention/prologue'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const scene = read(
  'components/monstress-convention/monstress-convention-scene.vue',
)

// 1. Caption clearance. While a line is docked, every hotspot's top is capped
// at a ceiling that keeps the whole button above the caption; the caption's
// height is measured live, so a long line lifts low pins further and folding
// the caption drops them back.
assert.match(
  scene,
  /--pin-ceiling: calc\(\s*100cqh - var\(--world-top\) - var\(--caption-clear, 0px\) - var\(--pin-reach\)\s*\)/,
)
assert.match(scene, /top: 'min\(' \+ hotspot\.y \+ '%, var\(--pin-ceiling\)\)'/)
assert.match(scene, /:style="hotspotStyle\(hotspot\)"/)
assert.match(scene, /:style="\{ '--caption-clear': captionClear \+ 'px' \}"/)
assert.match(scene, /ref="captionDock"\s+class="mc-caption-dock"/)
assert.match(scene, /new ResizeObserver\(\(\) => measureCaptionClear\(dock\)\)/)
assert.match(
  scene,
  /--world-top: calc\(\s*min\(0px, 100cqh - var\(--world-h\)\) \+ max\(0px, \(100cqh - var\(--world-h\)\) \/ 2\)\s*\);/,
)
assert.match(scene, /top: var\(--world-top\);/)
assert.match(scene, /--pin-reach: 2\.5rem;/)
assert.match(
  scene,
  /@container \(max-width: 36rem\) \{[\s\S]*?\.mc-world \{\s*--pin-reach: 1\.6rem;/,
)

// The same geometry, modelled: stage, HUD and the tallest docked caption as
// measured at 390, 768 and 1440 (a three-sentence line; the caption scrolls
// beyond that). Every pin of every room in both editions clears the caption,
// and no lifted pin rises under the HUD.
const REM = 16
const VIEWPORTS = {
  390: { w: 334, h: 649, hud: 85, caption: 214, names: false },
  768: { w: 683, h: 803, hud: 70, caption: 186, names: true },
  1440: { w: 1307, h: 637, hud: 74, caption: 211, names: true },
} as const
const PIP = 2.75 * REM
const BUTTON_WITH_NAME = 71.25
let pins = 0
let lifted = 0
for (const [width, view] of Object.entries(VIEWPORTS)) {
  const worldW = Math.min(view.w / 0.5, (view.h * 1.75) / 0.94)
  const worldH = worldW / 1.75
  const worldTop =
    Math.min(0, view.h - worldH) + Math.max(0, (view.h - worldH) / 2)
  const reach = (view.names ? 2.5 : 1.6) * REM
  const half = (view.names ? BUTTON_WITH_NAME : PIP) / 2
  assert.ok(reach >= half, `${width}: the reach covers half a button`)
  const ceiling = view.h - worldTop - view.caption - reach
  for (const id of Object.keys(HOTEL_ROOMS) as RoomId[])
    for (const audience of ['general', 'mature'] as const)
      for (const hotspot of roomForAudience(id, audience).hotspots) {
        pins++
        const natural = (hotspot.y / 100) * worldH
        const centre = worldTop + Math.min(natural, ceiling)
        const where = `${width} ${audience} ${id} ${hotspot.id}`
        assert.ok(
          centre + half <= view.h - view.caption + 0.5,
          where + ' clears the docked caption',
        )
        if (natural > ceiling) {
          lifted++
          assert.ok(
            centre - PIP / 2 >= view.hud,
            where + ' is lifted above the caption, not under the HUD',
          )
        }
      }
}
assert.ok(pins > 900, `${pins} pins modelled`)
assert.ok(lifted > 0, 'some low pins are lifted')
assert.ok(
  HOTEL_ROOMS['ice-alcove'].hotspots.some(
    (hotspot) => hotspot.id === 'sewer-hatch' && hotspot.y >= 85,
  ),
  'the ice alcove sewer hatch, the pin the report found covered, is modelled',
)

// 2. The header follows the chapter in play and gives nothing away.
const chapters = Object.entries(CHAPTER_HEADLINES)
assert.equal(chapters.length, 6)
assert.deepEqual(
  chapters.map(([, headline]) => headline.title),
  [
    'The Last Call',
    'Beach Hex',
    'Brine Bottoms',
    'Silver Bite',
    'Six Decades of Screams',
    'Last Call Again',
  ],
)
for (const [chapter, { title, subtitle }] of chapters) {
  assert.ok(subtitle.length > 20 && subtitle.length <= 60, chapter + ' tagline')
  assert.doesNotMatch(
    title + ' ' + subtitle,
    /draculina|countess|vampire|killer|murderer|culprit|unmask|marta/i,
    chapter + ' spoils nothing',
  )
}
assert.match(
  read('content/channels/arcade/monstrique.md'),
  /subtitle: Two ghost witnesses\. One suspicious motel\./,
)
assert.equal(
  CHAPTER_HEADLINES[1].subtitle,
  'Two ghost witnesses. One suspicious motel.',
)
const pageStore = read('stores/pageStore.ts')
assert.match(pageStore, /function setHeadline\(/)
assert.match(
  pageStore,
  /function clearHeadline\(path: string\): void \{\s*if \(headline\.value\?\.path === path\) headline\.value = null/,
)
assert.match(pageStore, /function headlineFor\(/)
const channelSelect = read('components/navigation/channel-select.vue')
assert.match(
  channelSelect,
  // Gated until mount so the server header and hydration agree (global-ui t-034).
  /const liveHeadline = computed\(\(\) =>\s*pageStoreLive\.value \? pageStore\.headlineFor\(route\.path\) : null,?\s*\)/,
)
assert.match(channelSelect, /liveHeadline\.value\?\.title \?\?/)
assert.match(channelSelect, /liveHeadline\.value\?\.subtitle \?\?/)
assert.match(scene, /CHAPTER_HEADLINES\[chapterOf\(story\.value\.state\)\]/)
assert.match(
  scene,
  /pageStore\.setHeadline\(\{ path: headlinePath, \.\.\.headline \}\)/,
)
assert.match(
  scene,
  /onBeforeUnmount\(\(\) => pageStore\.clearHeadline\(headlinePath\)\)/,
)

// 3. The shared settings pin is a 44px touch target everywhere it is used.
assert.match(
  read('components/navigation/game-header-pin.vue'),
  /<button[^>]*\sclass="min-h-11"/,
)

console.log(
  `MONSTRIQUE polish: ${pins} pins clear the docked caption at 390, 768 and 1440 (${lifted} lifted, none under the HUD), six spoiler-free chapter headlines and a 44px dashboard pin passed`,
)
