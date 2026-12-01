// MONSTRIQUE Chapters Five and Six painted onto the stage (conductor
// monstress-convention/t-009; rounds CH5-SIX-DECADES-R1 and
// CH6-LAST-CALL-AGAIN-R1, every cell isMature false).
//
// Eight painted rooms with walk floors, depth and door arrivals; every puzzle
// prop pinned to its painted prop; the cast on marks (Nyx and Albina rigged,
// Vixie and Hettie as cut-outs, the Countess reusing her Chapter Four rig in
// her crypt, invisible Marta behind her counter until she is heard); Siobhan
// rigged from her wolf-headed CH56-RERENDER-R1 A-pose, which is also her
// cut-out because all four of her stage figures came back human-faced; the
// six ending
// plates in both editions and on the ledger's printed front pages; and the
// crypt confrontation panel, which plays only once the Countess is unmasked.
// The confrontation panel and the Last Call plate are their CH56-RERENDER-R1
// re-renders, with Norb's magnifying lens over his right eye. Nothing here is
// mature art.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'
import {
  MONSTRIQUE_GENERAL_SPEC,
  roomForAudience,
} from '../monstressConvention/edition'
import {
  newChapterSix,
  type CaseState,
  type RoomId,
} from '../monstressConvention/prologue'
import {
  CHAPTER_FIVE_ENDING,
  CHAPTER_FIVE_ROOMS,
  CHAPTER_FIVE_ROOM_IDS,
} from '../monstressConvention/chapterFive'
import {
  CHAPTER_SIX_ENDINGS,
  CHAPTER_SIX_ROOMS,
  CHAPTER_SIX_ROOM_IDS,
} from '../monstressConvention/chapterSix'
import {
  WALK_AREAS,
  entryPoint,
  figureHeight,
  isWalkable,
} from '../monstressConvention/navigation'
import {
  CAST_FIGURES,
  CAST_PORTRAITS,
  MARTA_INVISIBLE_FIGURE,
  MARTA_INVISIBLE_PORTRAIT,
  ROOM_BACKDROPS,
  STAGE_MARKS,
  backdropFor,
  figureFor,
  martaInvisible,
  portraitFor,
} from '../monstrique/stageArt'
import { castRigFor } from '../monstrique/castRigs'
import { paintedFiles } from '../monstrique/rig'
import {
  CHARACTER_MODELS,
  modelForHotspot,
} from '../monstrique/characterModels'
import {
  CUTSCENES,
  cutsceneTriggeredBy,
  cutscenesFor,
} from '../monstrique/cutscenes'
import { MATURE_PANEL_SHOTS, cutscenePanel } from '../monstrique/cutscenePanels'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const committed = (src: string) => existsSync(new URL('public' + src, root))
const inside =
  (point: { x: number; y: number }) =>
  (rect: { x: number; y: number; w: number; h: number }) =>
    point.x >= rect.x &&
    point.x <= rect.x + rect.w &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.h

// Rooms: the delivered paintings, one per room, general-safe.
const ROOM_ART: Record<string, number> = {
  'exhibit-hall': 282005,
  'next-stage': 282006,
  'pack-dive-bar': 282007,
  'sewer-tunnel': 282008,
  'sewer-dressing-room': 282009,
  'hex-giggles': 282021,
  'hex-giggles-back': 282023,
  'mansion-crypt': 282024,
}
const LATE_ROOMS = [...CHAPTER_FIVE_ROOM_IDS, ...CHAPTER_SIX_ROOM_IDS]
assert.deepEqual([...LATE_ROOMS].sort(), Object.keys(ROOM_ART).sort())
for (const room of LATE_ROOMS) {
  const art = backdropFor(room)
  assert.ok(art, room + ' is painted')
  assert.equal(art.src, '/monstress-convention/rooms/' + room + '.webp')
  assert.equal(art.artImageId, ROOM_ART[room], room + ' ArtImage')
  assert.ok(committed(art.src), art.src + ' is committed')
  assert.doesNotMatch(art.alt, /culprit|killer|guilty|murder|vampire/i)
  const area = WALK_AREAS[room]
  assert.ok(area.depth && area.depth.near > area.depth.far, room + ' depth')
  assert.ok(
    area.floor.every((rect) => rect.y >= 66),
    room + ' floor stays on the painted ground',
  )
  assert.ok(isWalkable(room, area.entry), room + ' entry on the floor')
  for (const point of Object.values(area.entries ?? {}))
    assert.ok(isWalkable(room, point!), room + ' door arrival on the floor')
  assert.ok(figureHeight(room, 70) <= figureHeight(room, 96))
  for (const audience of ['general', 'mature'] as const)
    for (const hotspot of roomForAudience(room, audience).hotspots) {
      assert.ok(
        hotspot.x >= 2 && hotspot.x <= 98 && hotspot.y >= 14 && hotspot.y <= 92,
        room + '/' + hotspot.id + ' pip inside the painting',
      )
      const model = modelForHotspot(hotspot.id)
      if (model && model.id !== 'norb')
        assert.ok(STAGE_MARKS[hotspot.id], hotspot.id + ' stands on a mark')
    }
}
assert.equal(new Set(Object.values(ROOM_ART)).size, 8, 'eight distinct rooms')
assert.deepEqual(entryPoint('exhibit-hall', 'next-stage'), { x: 76, y: 72 })
assert.deepEqual(entryPoint('sewer-tunnel', 'sewer-dressing-room'), {
  x: 82,
  y: 84,
})
assert.deepEqual(entryPoint('hex-giggles', 'hex-giggles-back'), {
  x: 72,
  y: 76,
})

// Every puzzle prop sits on its painted prop.
const PROPS: Record<string, [number, number]> = {
  'hexblade-vitrine': [11, 46],
  'sign-out-sheet': [6, 24],
  'timeline-banner': [25, 28],
  'sleeve-wall': [49, 42],
  'deluxe-vinyl': [73, 45],
  'staff-door': [87, 36],
  'sound-desk': [14, 48],
  'photocard-wall': [71, 22],
  'rehearsal-board': [93, 34],
  'stage-mic': [52, 30],
  'set-list': [28, 30],
  'torn-sleeve': [62, 26],
  'tip-jar': [46, 46],
  'kennel-jukebox': [92, 62],
  'hatch-ladder': [17, 35],
  'sewer-bucket': [31, 72],
  'junction-box': [39, 42],
  'gator-stills': [64, 45],
  'star-door': [92, 45],
  'projector-chair': [9, 40],
  'cracked-mirror': [49, 35],
  gramophone: [66, 40],
  'contract-trunk': [83, 65],
  'costume-wall': [20, 26],
  'costume-order-book': [51, 53],
  'prop-drumsticks': [40, 78],
  'demo-tv': [63, 42],
  'vhs-bin': [68, 68],
  'fog-machine': [82, 69],
  'bead-curtain': [78, 35],
  'call-notepad': [15, 45],
  'wig-head': [47, 33],
  'order-spike': [64, 45],
  'auction-catalogues': [82, 62],
  'crypt-coffin': [58, 62],
  'edit-desk': [13, 60],
  'standing-invite': [90, 34],
  'crypt-phone': [80, 50],
  'crypt-frame': [63, 30],
}
const rooms = { ...CHAPTER_FIVE_ROOMS, ...CHAPTER_SIX_ROOMS }
const pinned = new Set<string>()
for (const room of Object.values(rooms))
  for (const hotspot of room.hotspots) {
    const prop = PROPS[hotspot.id]
    if (!prop) continue
    pinned.add(hotspot.id)
    assert.deepEqual([hotspot.x, hotspot.y], prop, hotspot.id)
  }
assert.equal(pinned.size, Object.keys(PROPS).length, 'every pin is a hotspot')

// The cast on marks: who stands on the floor is walked around.
const MARKED: Record<string, RoomId> = {
  'dolores-dealer': 'exhibit-hall',
  vixie: 'next-stage',
  siobhan: 'pack-dive-bar',
  nyx: 'pack-dive-bar',
  albina: 'sewer-dressing-room',
  hettie: 'hex-giggles',
  'countess-crypt': 'mansion-crypt',
}
for (const [hotspot, room] of Object.entries(MARKED)) {
  const mark = STAGE_MARKS[hotspot]!
  assert.ok(mark, hotspot + ' has a mark')
  assert.ok(
    rooms[room as keyof typeof rooms].hotspots.some((h) => h.id === hotspot),
  )
  if (WALK_AREAS[room].floor.some(inside(mark)))
    assert.ok(
      WALK_AREAS[room].blocked.some(inside(mark)),
      hotspot + ' is walked around',
    )
}
assert.ok(!isWalkable('next-stage', STAGE_MARKS.vixie!), 'Vixie is on stage')
assert.ok(!isWalkable('hex-giggles', STAGE_MARKS.hettie!), 'behind the till')
assert.ok((STAGE_MARKS.hettie!.cut ?? 0) > 0, 'the counter hides her feet')

// Figures, portraits and rigs.
const FIGURES = {
  nyx: 282011,
  albina: 282992,
  siobhan: 282288,
  vixie: 282013,
  hettie: 282025,
}
for (const [id, artImageId] of Object.entries(FIGURES)) {
  const who = id as keyof typeof FIGURES
  const figure = figureFor(who)
  assert.ok(figure, id + ' has a painted cut-out')
  assert.equal(figure.src, '/monstress-convention/cast/' + id + '.webp')
  assert.equal(figure.artImageId, artImageId)
  assert.ok(committed(figure.src))
  assert.ok(CHARACTER_MODELS[who].general, id + ' is in the general edition')
  assert.ok(portraitFor(who)?.src.endsWith(id + '-neutral.webp'))
}
assert.ok(castRigFor('nyx') && castRigFor('albina'), 'Nyx and Albina rigged')
assert.equal(castRigFor('vixie'), null, 'Vixie is a static cut-out')
assert.equal(castRigFor('hettie'), null, 'Hettie is a static cut-out')
assert.ok(castRigFor('draculina'), 'the Countess reuses her Chapter Four rig')
assert.equal(modelForHotspot('countess-crypt')?.id, 'draculina')
// Siobhan: her CH56-RERENDER-R1 A-pose (282288) has her furry wolf head, so
// she stands on her mark as a rig cut from it and her wolf head sheet
// (282017), blinking on painted lids. All four of her stage figures (282010,
// 282287, 282627 and ART-FIXES-R2's 282993) came back human-faced, which her
// sheet forbids, so her cut-out, and so her rig's fallback, is that same
// wolf-headed A-pose. Her portrait is her wolf head sheet.
assert.ok(CHARACTER_MODELS.siobhan.never.includes('human face with ears only'))
const siobhan = castRigFor('siobhan')
assert.ok(siobhan, 'Siobhan is rigged')
assert.equal(siobhan.seed, 282288, 'cut from the wolf-headed A-pose')
assert.equal(
  CAST_FIGURES.siobhan?.artImageId,
  siobhan.seed,
  'her cut-out is the wolf-headed A-pose her rig is cut from',
)
for (const humanFaced of [282010, 282287, 282627, 282993])
  assert.ok(
    Object.values(CAST_FIGURES).every(
      (figure) => figure!.artImageId !== humanFaced,
    ),
    humanFaced + ' is a human-faced Siobhan and never a cut-out',
  )
assert.equal(siobhan.signature, 'headbang')
assert.ok(siobhan.clips.headbang, 'her signature move is a clip')
assert.deepEqual(
  Object.keys(STAGE_MARKS).filter(
    (id) => modelForHotspot(id)?.id === 'siobhan',
  ),
  ['siobhan'],
)
const siobhanRig = 'public/monstress-convention/rig/siobhan/'
assert.notDeepEqual(
  readFileSync(new URL(siobhanRig + 'eyes-blink.webp', root)),
  readFileSync(new URL(siobhanRig + 'eyes-open.webp', root)),
  'Siobhan blinks on painted lids',
)
for (const file of paintedFiles(siobhan)) assert.ok(committed(file), file)
assert.match(
  read('scripts/cut_monstrique_rig_parts.py'),
  /siobhan +A-pose ArtImage 282288, head sheet 282017/,
)
assert.ok(portraitFor('siobhan')?.src.endsWith('siobhan-neutral.webp'))
assert.deepEqual(
  Object.keys(CAST_PORTRAITS.albina ?? {}).sort(),
  ['double-take', 'laughing', 'neutral', 'weary'],
  'Albina’s four-head sheet is four dialogue moods',
)
assert.ok(portraitFor('albina', 'wistful')?.src.endsWith('albina-weary.webp'))
assert.ok(portraitFor('albina', 'shock')?.src.endsWith('double-take.webp'))
assert.ok(portraitFor('albina', 'smirk')?.src.endsWith('albina-laughing.webp'))
assert.deepEqual(
  Object.keys(CAST_PORTRAITS.draculina ?? {}).sort(),
  ['deadpan', 'double-take', 'laughing', 'neutral'],
  'the Countess is never sly before her unmasking, crypt included: sweet, bored, delighted or laughing, never scheming',
)
assert.ok(
  portraitFor('draculina', 'smirk')?.src.endsWith('draculina-laughing.webp'),
  'her darling-and-honey lines get the delighted laugh (UI-PORTRAITS-R1)',
)

// Invisible Marta: Chapter Six until she is heard, then her own rig.
const six = newChapterSix()
assert.ok(martaInvisible(six), 'invisible when Chapter Six opens')
assert.ok(!martaInvisible({ ...six, flags: [...six.flags, 'marta-visible'] }))
assert.ok(!martaInvisible({ ...six, chapter: 5 }), 'visible before Chapter Six')
assert.equal(MARTA_INVISIBLE_FIGURE.artImageId, 282026)
assert.ok(committed(MARTA_INVISIBLE_FIGURE.src))
assert.ok(committed(MARTA_INVISIBLE_PORTRAIT.src))
assert.ok(STAGE_MARKS.marta?.cut, 'her counter hides the empty hem')
const scene = read(
  'components/monstress-convention/monstress-convention-scene.vue',
)
assert.match(scene, /martaInvisible\(story\.value\.state\)/)
assert.match(scene, /invisible\s*\?\s*MARTA_INVISIBLE_FIGURE/)

// Ending plates: delivered, general-safe, the same in both editions, and on
// the ledger only once that front page is printed.
const PLATES: Record<string, number> = {
  'little-miss-nobody': 282537,
  'last-call': 282290,
  'miss-somebody': 282029,
  'miss-scapegoat': 282030,
  'headline-too-early': 282031,
  'ten-percent': 282032,
}
assert.deepEqual(
  Object.keys(PLATES).sort(),
  [CHAPTER_FIVE_ENDING, ...CHAPTER_SIX_ENDINGS].sort(),
)
for (const id of Object.keys(PLATES))
  for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC]) {
    const ending = spec.endings.find((entry) => entry.id === id)
    assert.equal(
      ending?.art.src,
      '/monstress-convention/endings/' + id + '.webp',
    )
    assert.ok(committed(ending!.art.src!))
    assert.doesNotMatch(
      ending!.art.alt ?? '',
      /culprit|killer|guilty|Countess|vampire/i,
    )
  }
const ledger = read('components/monstrique/monstrique-scrapbook-ledger.vue')
assert.match(
  ledger,
  /art: kit\.isUnlocked\('endings', id\)\s*\?\s*MONSTRESS_CONVENTION\.endings/,
  'a front page shows its plate only once printed',
)
assert.match(ledger, /v-if="front\.open && front\.art\?\.src"/)

// The crypt confrontation: general, painted, and only at the unmasking.
const crypt = CUTSCENES.find((entry) => entry.id === 'last-call-again')!
assert.ok(crypt, 'the confrontation is a cutscene')
assert.equal(crypt.trigger, 'countess-unmasked')
assert.equal(crypt.matureOnly, false)
assert.deepEqual(
  crypt.shots.map((shot) => shot.id),
  ['confrontation-1'],
)
assert.equal(
  cutscenePanel('confrontation-1', 'general', null),
  '/monstress-convention/cutscenes/last-call-again/confrontation-1.webp',
)
assert.ok(committed(cutscenePanel('confrontation-1', 'general', null)!))
assert.ok(!MATURE_PANEL_SHOTS.includes('confrontation-1'))
assert.ok(cutscenesFor('general').includes(crypt))
assert.equal(
  (
    read('utils/monstressConvention/chapterSix.ts').match(
      /add\(next\.flags, 'countess-unmasked'\)/g,
    ) ?? []
  ).length,
  1,
  'one unmasking sets the flag',
)
const before: CaseState = newChapterSix()
const pressed = { ...before, flags: [...before.flags, 'pressed-the-door'] }
for (const audience of ['general', 'mature'] as const) {
  assert.equal(cutsceneTriggeredBy(before, pressed, audience), null)
  const unmasked = { ...before, flags: [...before.flags, 'countess-unmasked'] }
  assert.equal(cutsceneTriggeredBy(before, unmasked, audience)?.id, crypt.id)
  assert.equal(cutsceneTriggeredBy(unmasked, unmasked, audience), null)
}

// The confrontation panel and the Last Call plate are the CH56-RERENDER-R1
// re-renders (282289, 282290) of 282027 and 282028: the same scenes with
// Norb's magnifying lens over his right eye. The panel still plays only at the
// unmasking (above), and neither shows the Countess before it.
assert.match(read('utils/monstrique/cutscenePanels.ts'), /ArtImage 282289/)
const lastCall = MONSTRESS_CONVENTION.endings.find((e) => e.id === 'last-call')
assert.match(String(lastCall?.art.alt), /Iris and Norb bump elbows/)
assert.doesNotMatch(String(lastCall?.art.alt), /Countess|Draculina/)

// Nothing here is mature art.
for (const src of [
  ...LATE_ROOMS.map((room) => ROOM_BACKDROPS[room]!.src),
  ...Object.keys(FIGURES).map((id) => CAST_FIGURES[id as 'nyx']!.src),
  MARTA_INVISIBLE_FIGURE.src,
  ...paintedFiles(siobhan),
  cutscenePanel('confrontation-1', 'general', null)!,
])
  assert.doesNotMatch(src, /mature|tub-1|281774/, src + ' is general art')

console.log(
  'Monstrique Chapters Five and Six art: 8 rooms, ' +
    pinned.size +
    ' pinned props, ' +
    Object.keys(MARKED).length +
    ' marks, cut-outs, rigs, invisible Marta, 6 plates and the crypt confrontation passed',
)
