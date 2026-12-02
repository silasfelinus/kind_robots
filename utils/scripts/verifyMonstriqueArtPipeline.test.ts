import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { MONSTRESS_CONVENTION } from '../playbookKit/games/monstressConvention'
import {
  GENERAL_INTRO,
  MATURE_INTRO,
  MONSTRIQUE_GENERAL_SPEC,
  actionForAudience,
  roomForAudience,
  travelForAudience,
  type MonstriqueAudience,
} from '../monstressConvention/edition'
import {
  HOTEL_ROOMS,
  caseScore,
  maxScore,
  newCase,
  performAction,
  travel,
  type CaseState,
  type RoomId,
  type Verb,
} from '../monstressConvention/prologue'
import {
  ART_STYLES,
  composeCharacterPrompt,
  composeShotPrompt,
  loraDatasetPlan,
  type ArtStyleId,
} from '../monstrique/artStyles'
import {
  CHARACTER_IDS,
  CHARACTER_MODELS,
  LORA_DATASET_SHOTS,
  modelForHotspot,
  speakerOf,
} from '../monstrique/characterModels'
import {
  CUTSCENES,
  coldOpen,
  cutsceneTriggeredBy,
  cutscenesFor,
} from '../monstrique/cutscenes'
import {
  CAST_FIGURES,
  CAST_PORTRAITS,
  ROOM_BACKDROPS,
  STAGE_MARKS,
  backdropFor,
  figureFor,
  portraitFor,
  speakerMood,
} from '../monstrique/stageArt'
import {
  CHAPTER_TWO_ROOMS,
  CHAPTER_TWO_ROOM_IDS,
} from '../monstressConvention/chapterTwo'
import {
  CHAPTER_THREE_ROOMS,
  CHAPTER_THREE_ROOM_IDS,
} from '../monstressConvention/chapterThree'
import {
  CHAPTER_FOUR_ROOMS,
  CHAPTER_FOUR_ROOM_IDS,
} from '../monstressConvention/chapterFour'
import { CHAPTER_FIVE_ROOM_IDS } from '../monstressConvention/chapterFive'
import { CHAPTER_SIX_ROOM_IDS } from '../monstressConvention/chapterSix'
import { castRigFor } from '../monstrique/castRigs'
import { WALK_AREAS } from '../monstressConvention/navigation'

const styles = Object.keys(ART_STYLES) as ArtStyleId[]
const audiences: MonstriqueAudience[] = ['general', 'mature']

// Model sheets: adults, unique LoRA triggers, spoiler-free.
const triggers = new Set<string>()
for (const id of CHARACTER_IDS) {
  const model = CHARACTER_MODELS[id]
  assert.equal(model.id, id)
  assert.match(model.apparentAge, /adult|mature/i, id + ' is stated adult')
  assert.match(model.lora.trigger, /^mnstq_[a-z]+$/)
  assert.ok(!triggers.has(model.lora.trigger), 'unique trigger ' + id)
  triggers.add(model.lora.trigger)
  assert.ok(model.identity.length >= 3, id + ' has identity traits')
  assert.ok(model.sprite.height > 0.5 && model.sprite.height < 1.5)
  assert.equal(model.lora.status, 'dataset-needed')
}
assert.ok(
  CHARACTER_MODELS.norb.sprite.height < CHARACTER_MODELS.iris.sprite.height,
  'Norb is short',
)
assert.ok(
  CHARACTER_MODELS.norb.never.includes('handsome'),
  'Norb is never drawn handsome',
)
assert.ok(
  CHARACTER_MODELS.albina.never.includes('human face'),
  'Albina keeps crocodilian anatomy',
)
assert.doesNotMatch(
  JSON.stringify(CHARACTER_MODELS.draculina),
  /kill|murder|villain|culprit|guilty/i,
  'Draculina metadata carries no spoiler',
)
assert.doesNotMatch(
  JSON.stringify(CUTSCENES) + JSON.stringify(coldOpen('mature')),
  /draculina did|killer is|culprit/i,
  'cutscene scripts carry no spoiler',
)

// Every talkable engine character has a model sheet and a speaker tag.
for (const room of Object.values(HOTEL_ROOMS)) {
  for (const hotspot of room.hotspots) {
    if (!hotspot.verbs.includes('talk')) continue
    const model = modelForHotspot(hotspot.id)
    assert.ok(model, 'model sheet for talkable ' + hotspot.id)
  }
}
assert.equal(speakerOf('Norb: Do not touch that.')?.id, 'norb')
assert.equal(speakerOf('Dolores: Sweetie.')?.id, 'dolores')
assert.equal(speakerOf('Odette: Darling.')?.id, 'odette')
assert.equal(speakerOf('Iris pockets the purse.'), null)
assert.equal(speakerOf('You look at the sign.'), null)

// Prompt composition across styles and editions.
for (const id of CHARACTER_IDS) {
  for (const style of styles) {
    const mature = composeCharacterPrompt({
      character: id,
      style,
      audience: 'mature',
      expression: 'smirk',
    })
    assert.ok(mature, `${id} renders in ${style} for mature`)
    assert.ok(mature.promptString.includes(CHARACTER_MODELS[id].lora.trigger))
    assert.match(mature.negativePrompt, /\bchild\b/)
    assert.match(mature.negativePrompt, /\bminor\b/)
    assert.equal(mature.isPublic, false)
    assert.equal(mature.projectSlug, 'monstress-convention')
    assert.deepEqual(mature.loras, [], 'no LoRA stacked before training')
    const general = composeCharacterPrompt({
      character: id,
      style,
      audience: 'general',
    })
    if (ART_STYLES[style].matureOnly || !CHARACTER_MODELS[id].general)
      assert.equal(general, null, `${id}/${style} withheld from general`)
    else {
      assert.ok(general)
      assert.equal(general.isMature, false)
    }
  }
}
assert.equal(ART_STYLES['adventure-2d'].medium, '2d')
assert.equal(ART_STYLES['cutscene-3d'].medium, '3d')

// Cutscenes: one script, any medium.
for (const audience of audiences) {
  const open = coldOpen(audience)
  const cards = audience === 'mature' ? MATURE_INTRO : GENERAL_INTRO
  assert.equal(open.shots.length, cards.length)
  open.shots.forEach((shot, index) => {
    assert.equal(shot.caption, cards[index]!.text)
    assert.equal(shot.title, cards[index]!.title)
  })
  for (const scene of [open, ...cutscenesFor(audience)]) {
    assert.ok(scene.shots.length > 0)
    for (const shot of scene.shots) {
      assert.ok(shot.camera.seconds > 0 && shot.camera.lensMm > 0)
      for (const style of [
        'adventure-2d',
        'cutscene-3d',
        'storyboard',
      ] as const) {
        const request = composeShotPrompt(shot, style, audience)
        assert.ok(request, `${shot.id} renders as ${style} for ${audience}`)
        assert.equal(request.isMature, false)
        assert.match(request.promptString, /every character an adult/)
        for (const slot of shot.cast) {
          assert.ok(
            request.promptString.includes(
              CHARACTER_MODELS[slot.character].lora.trigger,
            ),
          )
          if (slot.living && CHARACTER_MODELS[slot.character].sprite.ghost)
            assert.match(request.negativePrompt, /\bghost\b/)
        }
      }
      assert.equal(composeShotPrompt(shot, 'scrapbook-pinup', 'general'), null)
    }
    if (audience === 'general')
      assert.doesNotMatch(
        JSON.stringify(scene),
        /\bsex|prostitute|\bgin\b|frisky|kiss/i,
        scene.id + ' is general-safe',
      )
  }
}
assert.ok(cutscenesFor('mature').some((scene) => scene.id === 'cold-kiss'))
assert.ok(!cutscenesFor('general').some((scene) => scene.id === 'cold-kiss'))
assert.ok(CUTSCENES.every((scene) => scene.trigger !== null))

// LoRA datasets: neutral model sheets, captioned with the trigger.
for (const id of CHARACTER_IDS) {
  const plan = loraDatasetPlan(id)
  assert.equal(plan.length, LORA_DATASET_SHOTS.length)
  assert.equal(
    new Set(plan.map((entry) => entry.request.seed)).size,
    plan.length,
  )
  for (const entry of plan) {
    assert.ok(entry.caption.startsWith(CHARACTER_MODELS[id].lora.trigger + ','))
    assert.equal(entry.request.isMature, false)
    assert.match(entry.request.promptString, /model sheet/)
  }
}

// Sierra score, narrator quips, wrong-item jokes and cutscene triggers.
assert.equal(maxScore('mature'), 205)
assert.ok(maxScore('general') < 205)
assert.equal(caseScore(newCase()), 0)

function step(
  state: CaseState,
  audience: MonstriqueAudience,
  verb: Verb,
  target: string,
  extra: { topic?: string; item?: string } = {},
): CaseState {
  const result = actionForAudience(state, { verb, target, ...extra }, audience)
  assert.equal(result.changed, true, `${verb} ${target}: ${result.line}`)
  return result.state
}
function go(state: CaseState, audience: MonstriqueAudience, room: RoomId) {
  const result = travelForAudience(state, room, audience)
  assert.equal(result.changed, true, result.line)
  return result.state
}

for (const audience of audiences) {
  let s = newCase(7)
  s = step(s, audience, 'photograph', 'billboard')
  assert.equal(caseScore(s), 2)
  s = go(s, audience, 'front-office')
  s = step(s, audience, 'look', 'guest-ledger')
  s = step(s, audience, 'talk', 'marta')
  s = step(s, audience, 'ask', 'marta', { topic: 'room-access' })
  const bribe = actionForAudience(
    s,
    { verb: 'use', target: 'marta', item: 'motel-key' },
    audience,
  )
  assert.equal(bribe.changed, false)
  s = go(s, audience, 'balcony')
  s = go(s, audience, 'odette-room')
  const before = s
  s = step(s, audience, 'talk', 'odette-ghost')
  assert.equal(cutsceneTriggeredBy(before, s, audience)?.id, 'the-client')
  assert.equal(cutsceneTriggeredBy(s, s, audience), null, 'never replays')
  s = step(s, audience, 'take', 'odette-purse')
  s = go(s, audience, 'balcony')
  s = go(s, audience, 'front-office')
  const joke = actionForAudience(
    s,
    { verb: 'use', target: 'marta', item: 'odette-purse' },
    audience,
  )
  assert.equal(joke.changed, false)
  assert.match(joke.line, /Bribes go through the front desk/)
  const narrated = actionForAudience(
    s,
    { verb: 'take', target: 'guest-ledger' },
    audience,
  )
  assert.equal(narrated.changed, false)
  assert.match(narrated.line, /guest register/)
  assert.ok(caseScore(s) > 2)
}

const vendingGeneral = roomForAudience('ice-alcove', 'general')
assert.ok(!vendingGeneral.hotspots.some((h) => h.id === 'vending-machine'))
assert.ok(
  !roomForAudience('investigators-room', 'general').hotspots.some(
    (h) => h.id === 'bedspread',
  ),
)
let m = travel(newCase(), 'ice-alcove').state
const bought = performAction(m, { verb: 'use', target: 'vending-machine' })
assert.equal(bought.changed, true)
m = bought.state
assert.ok(m.inventory.includes('garlic-protection'))
assert.equal(caseScore(m), 3)
assert.equal(
  performAction(m, { verb: 'use', target: 'vending-machine' }).changed,
  false,
)
m = travel(m, 'balcony').state
m = travel(m, 'investigators-room').state
const garlic = performAction(m, {
  verb: 'use',
  target: 'nico',
  item: 'garlic-protection',
})
assert.match(garlic.line, /two layers of protection/)

// The scene stages the cast, plays cutscenes and shows the score.
const scene = readFileSync(
  new URL(
    '../../components/monstress-convention/monstress-convention-scene.vue',
    import.meta.url,
  ),
  'utf8',
)
assert.match(
  scene,
  /<MonstriqueCutscenePlayer[\s\S]*:director="!publicEdition"/,
)
assert.match(scene, /data-testid="monstrique-score"/)
assert.match(scene, /data-testid="monstrique-stage-cast"/)
assert.match(scene, /data-testid="monstrexx-cold-open"/)
assert.match(scene, /story\.activeCutscene/)

// Painted title splash: general art is static, mature art is server-gated.
const repoFile = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const splashRoute = repoFile('server/api/monstrique/splash.get.ts')
assert.match(splashRoute, /'Cache-Control', 'private, no-store'/)
assert.match(
  splashRoute,
  /auth\?\.kind === 'jwt' && viewerShowsMature\(auth\?\.user\)/,
)
assert.match(splashRoute, /isMature: true/)
assert.match(
  repoFile('server/utils/monstriqueSplash.ts'),
  /wide: 268798,\s+tall: 268801,/,
  'Silas approved the mature splash (2026-11-11)',
)
assert.doesNotMatch(splashRoute, /getQuery\(|readBody\(/)
const front = repoFile('components/monstrexx/monstrexx-front.vue')
assert.match(front, /data-testid="monstrique-splash"/)
assert.match(
  front,
  /audience\.value === 'mature' && Boolean\(publicStory\.matureSplash\)/,
)
assert.doesNotMatch(
  front,
  /<svg[\s\S]*viewBox="0 0 1440 860"/,
  'vector title scene retired',
)
for (const client of [
  front,
  repoFile('stores/monstriquePublicStore.ts'),
  repoFile('pages/play/monstrique.vue'),
  repoFile('pages/admin/monstrique.vue'),
])
  assert.doesNotMatch(client, /MONSTRIQUE_MATURE_SPLASH|monstriqueSplash'/)
for (const asset of ['splash-wide.webp', 'splash-tall.webp', 'hero.webp'])
  readFileSync(
    new URL('../../public/monstrique/front/' + asset, import.meta.url),
  )
assert.match(
  repoFile('content/channels/arcade/monstrique.md'),
  /^image: \/monstrique\/front\/hero\.webp$/m,
)

// Main-game standard item 6: every ending has its own painted plate, served
// as a static general-safe file in both editions' endings and on the ending
// card. lead-earned is the round monstrique-endings-2 repaint with the
// canonical faces (ArtImage 281122); fifth-hexblade is 281121 from the same
// round; Chapter Two's five-knives is 281136 (round monstrique-ch2-ending-1);
// Chapter Three's real-laguna is 281543 (round CH3-BRINE-BOTTOMS-R1);
// Chapter Four's on-camera is 281787 (round CH4-SILVER-BITE-R1); Chapter
// Five's little-miss-nobody is 282537 (ART-FIXES-R1) and Chapter Six's
// five front pages are 282028-282032 (CH6-LAST-CALL-AGAIN-R1). An ending
// added later keeps its brief and alt and no src until its queued plate is
// delivered, so the kit shows its image-shaped fallback.
const PLATES_QUEUED = new Set<string>([])
for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC])
  for (const ending of spec.endings) {
    const src = ending.art?.src
    if (PLATES_QUEUED.has(ending.id)) {
      assert.equal(src, undefined, ending.id + ' waits for its queued plate')
      assert.ok(ending.art.brief.length > 40, ending.id + ' brief')
      assert.ok((ending.art.alt ?? '').length > 20, ending.id + ' alt text')
      continue
    }
    assert.ok(src, spec.id + '/' + ending.id + ' has a plate')
    assert.match(src, /^\/monstress-convention\/endings\/[a-z-]+\.webp$/)
    assert.ok(
      existsSync(new URL('../../public' + src, import.meta.url)),
      src + ' is committed',
    )
    assert.ok((ending.art?.alt ?? '').length > 20, ending.id + ' alt text')
  }
for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC])
  for (const id of [
    'lead-earned',
    'fifth-hexblade',
    'five-knives',
    'real-laguna',
    'on-camera',
  ]) {
    const ending = spec.endings.find((entry) => entry.id === id)
    assert.equal(
      ending?.art?.src,
      '/monstress-convention/endings/' + id + '.webp',
      spec.id + '/' + id + ' shows its delivered plate',
    )
  }
assert.ok(
  !MONSTRESS_CONVENTION.endings.some((ending) => ending.id === 'reckless'),
  'the retired reckless ending stays out of the kit',
)
assert.match(
  repoFile('components/monstress-convention/monstress-convention-scene.vue'),
  /data-testid="monstrique-ending-plate"[\s\S]*?:src="endingPlate\.src"/,
)
assert.match(
  repoFile('components/monstress-convention/monstress-convention-scene.vue'),
  /<img\s+v-if="endingPlate"/,
  'an ending without a delivered plate renders no image',
)

// t-017: Chapter 1 painted rooms and cut-out cast (round CH1-CAST-AND-MOTEL-R1,
// ArtImages 280900-280911, all general-safe) replace the vector stage art;
// SVG survives only as the missing-art fallback. t-022: Chapter 2's six
// rooms, Francesca, Clem and Dee Dee (round CH2-BEACH-HEX-R1, ArtImages
// 281126-281135, all general-safe) join them. t-023: Chapter 3's seven rooms
// and four stage figures (round CH3-BRINE-BOTTOMS-R1, ArtImages
// 281531-281542, is_mature false) follow. t-009: Chapter 4's six rooms and
// four stage figures (round CH4-SILVER-BITE-R1, ArtImages 281775-281786,
// is_mature false) follow; its mature hot-tub panel (281774) never does.
const CHAPTER_ONE_ART = { low: 280900, high: 280911 }
const CHAPTER_TWO_ART = { low: 281126, high: 281135 }
const CHAPTER_THREE_ART = { low: 281531, high: 281542 }
const CHAPTER_FOUR_ART = { low: 281775, high: 281786 }
const LATE_CHAPTER_ART = { low: 282005, high: 282026 }
const ART_FIXES_ART = { low: 282533, high: 282537 }
const deliveredArt = (id: number) =>
  (id >= LATE_CHAPTER_ART.low && id <= LATE_CHAPTER_ART.high) ||
  (id >= ART_FIXES_ART.low && id <= ART_FIXES_ART.high) ||
  id === 282288 ||
  id === 282992 ||
  // The Midnight City map, CH1-CITY-AND-CONVENTION-R1 (t-012), and the
  // convention center's re-render, R2 (ArtJob 80626).
  id === 280964 ||
  id === 284151 ||
  (id >= CHAPTER_ONE_ART.low && id <= CHAPTER_ONE_ART.high) ||
  (id >= CHAPTER_TWO_ART.low && id <= CHAPTER_TWO_ART.high) ||
  (id >= CHAPTER_THREE_ART.low && id <= CHAPTER_THREE_ART.high) ||
  (id >= CHAPTER_FOUR_ART.low && id <= CHAPTER_FOUR_ART.high)
const painted = Object.keys(ROOM_BACKDROPS) as RoomId[]
assert.deepEqual(
  painted.sort(),
  [
    'balcony',
    'city-map',
    'convention-center',
    ...CHAPTER_TWO_ROOM_IDS,
    ...CHAPTER_THREE_ROOM_IDS,
    ...CHAPTER_FOUR_ROOM_IDS,
    ...CHAPTER_FIVE_ROOM_IDS,
    ...CHAPTER_SIX_ROOM_IDS,
    'front-office',
    'ice-alcove',
    'investigators-room',
    'motel-exterior',
    'neighbor-room',
    'odette-room',
  ].sort(),
)
const publicFile = (src: string) =>
  existsSync(new URL('../../public' + src, import.meta.url))
for (const room of painted) {
  const art = ROOM_BACKDROPS[room]!
  assert.match(art.src, /^\/monstress-convention\/rooms\/[a-z0-9-]+\.webp$/)
  assert.ok(publicFile(art.src), art.src + ' is committed')
  assert.ok(art.alt.length > 40, room + ' backdrop alt text')
  assert.ok(deliveredArt(art.artImageId), room + ' backdrop is delivered art')
  for (const audience of audiences)
    for (const hotspot of roomForAudience(room, audience).hotspots) {
      assert.ok(
        hotspot.x >= 2 && hotspot.x <= 98 && hotspot.y >= 14 && hotspot.y <= 92,
        room + '/' + hotspot.id + ' pip sits inside the painting safe area',
      )
      const model = modelForHotspot(hotspot.id)
      if (model && model.id !== 'norb')
        assert.ok(
          STAGE_MARKS[hotspot.id],
          hotspot.id + ' stands on a mark in a painted room',
        )
    }
}
// The convention center's first painting (280966) put male monsters on a
// monster-women franchise's banner and men's headshots on Cleo's table, so it
// was never wired; its re-render (284151) is, and every room is now painted.
assert.equal(ROOM_BACKDROPS['convention-center']?.artImageId, 284151)
assert.equal(painted.length, Object.keys(HOTEL_ROOMS).length)
for (const [id, figure] of Object.entries(CAST_FIGURES)) {
  assert.match(figure.src, /^\/monstress-convention\/cast\/[a-z]+\.webp$/)
  assert.ok(publicFile(figure.src), figure.src + ' is committed')
  assert.ok(figure.alt.length > 30, id + ' figure alt text')
  assert.ok(deliveredArt(figure.artImageId), id + ' figure is delivered art')
  assert.ok(figure.width > 0 && figure.height > figure.width)
  assert.ok(
    CHARACTER_MODELS[id as keyof typeof CHARACTER_MODELS].hotspots.some(
      (hotspot) => STAGE_MARKS[hotspot],
    ),
    id + ' has a stage mark',
  )
}
assert.ok(!CAST_FIGURES.iris && !CAST_FIGURES.norb)

// Chapter Two stage art: every room painted, each prop pip on its painted
// prop, the three witnesses standing on marks, the same files in both
// editions (the general edition only hides hotspots, never swaps art).
const chapterTwoProps: Record<string, [number, number]> = {
  'reel-can': [85, 56],
  'sleeve-case': [72, 34],
  'invoice-spike': [36, 42],
  'five-blueprint': [27, 22],
  'knife-case': [37, 58],
}
for (const room of CHAPTER_TWO_ROOM_IDS) {
  const art = backdropFor(room)
  assert.ok(art, room + ' is painted')
  assert.equal(art.src, '/monstress-convention/rooms/' + room + '.webp')
  assert.ok(art.artImageId >= 281126 && art.artImageId <= 281131)
  for (const hotspot of CHAPTER_TWO_ROOMS[room].hotspots) {
    const prop = chapterTwoProps[hotspot.id]
    if (prop) assert.deepEqual([hotspot.x, hotspot.y], prop, hotspot.id)
  }
  const general = roomForAudience(room, 'general').hotspots.map((h) => h.id)
  const mature = roomForAudience(room, 'mature').hotspots.map((h) => h.id)
  assert.ok(
    general.every((id) => mature.includes(id)),
    room + ' editions',
  )
}
assert.ok(
  !roomForAudience('drive-in', 'general').hotspots.some(
    (hotspot) => hotspot.id === 'convertible',
  ),
  'the back-seat convertible stays mature-only',
)
for (const id of ['francesca', 'clem', 'deedee'] as const) {
  const figure = figureFor(id)
  assert.ok(figure, id + ' stands on stage as a cut-out')
  assert.equal(figure.src, '/monstress-convention/cast/' + id + '.webp')
  assert.ok(STAGE_MARKS[id], id + ' has a mark')
  assert.ok(
    CHARACTER_MODELS[id].general,
    id + ' appears in the general edition',
  )
  assert.ok(portraitFor(id)?.src.endsWith(id + '-neutral.webp'))
}
assert.equal(
  portraitFor('francesca', 'smirk')?.src.endsWith('francesca-laughing.webp'),
  true,
)
assert.equal(
  portraitFor('francesca', 'recoil')?.src.endsWith('francesca-annoyed.webp'),
  true,
)
assert.equal(
  portraitFor('francesca', 'wistful')?.src.endsWith('francesca-rueful.webp'),
  true,
)
assert.equal(speakerMood('francesca', 'I remember 1964.'), 'wistful')

// Chapter Three stage art (t-023): seven rooms from round CH3-BRINE-BOTTOMS-R1,
// the puzzle props pinned to their painted props, Laguna, Delta, Cherie and
// Coral on marks, Laguna's expression sheet as four dialogue moods, and one
// set of files for both editions. The brood are scenery only: no child has a
// model sheet, a figure, a portrait or a mark.
const chapterThreeProps: Record<string, [number, number]> = {
  'gold-records': [46, 44],
  'chest-freezer': [14, 40],
  'statement-coasters': [35, 50],
  'guitar-case': [57, 46],
  'pawn-case': [48, 60],
  'pawn-ledger': [65, 47],
  'route-map': [53, 27],
  airboat: [60, 50],
  'bar-tv': [42, 16],
  'tabloid-board': [25, 40],
  'crypt-sleeve': [16, 34],
  'mirror-wall': [76, 24],
  'dressing-drawer': [44, 63],
  'gill-wigs': [76, 28],
}
const chapterThreeArt = new Map<string, number>()
for (const room of CHAPTER_THREE_ROOM_IDS) {
  const art = backdropFor(room)
  assert.ok(art, room + ' is painted')
  assert.equal(art.src, '/monstress-convention/rooms/' + room + '.webp')
  assert.ok(art.artImageId >= 281531 && art.artImageId <= 281537)
  chapterThreeArt.set(room, art.artImageId)
  for (const hotspot of CHAPTER_THREE_ROOMS[room].hotspots) {
    const prop = chapterThreeProps[hotspot.id]
    if (prop) assert.deepEqual([hotspot.x, hotspot.y], prop, hotspot.id)
  }
  const general = roomForAudience(room, 'general').hotspots.map((h) => h.id)
  const mature = roomForAudience(room, 'mature').hotspots.map((h) => h.id)
  assert.ok(
    general.every((id) => mature.includes(id)),
    room + ' editions',
  )
}
assert.equal(new Set(chapterThreeArt.values()).size, 7, 'seven distinct rooms')
assert.equal(
  Object.keys(chapterThreeProps).length,
  Object.keys(chapterThreeProps).filter((id) =>
    CHAPTER_THREE_ROOM_IDS.some((room) =>
      CHAPTER_THREE_ROOMS[room].hotspots.some((hotspot) => hotspot.id === id),
    ),
  ).length,
  'every pinned prop is a Chapter Three hotspot',
)
const chapterThreeCast = {
  laguna: 281538,
  delta: 281540,
  cherie: 281541,
  coral: 281542,
} as const
for (const [id, artImageId] of Object.entries(chapterThreeCast)) {
  const figure = figureFor(id as keyof typeof chapterThreeCast)
  assert.ok(figure, id + ' stands on stage as a cut-out')
  assert.equal(figure.src, '/monstress-convention/cast/' + id + '.webp')
  assert.equal(figure.artImageId, artImageId)
  assert.ok(STAGE_MARKS[id], id + ' has a mark')
  assert.ok(
    CHARACTER_MODELS[id as keyof typeof chapterThreeCast].general,
    id + ' appears in the general edition',
  )
  assert.match(
    CHARACTER_MODELS[id as keyof typeof chapterThreeCast].apparentAge,
    /adult/,
  )
  assert.ok(
    portraitFor(id as keyof typeof chapterThreeCast)?.src.endsWith(
      id + '-neutral.webp',
    ),
  )
}
assert.deepEqual(
  Object.keys(CAST_PORTRAITS.laguna ?? {}).sort(),
  ['annoyed', 'laughing', 'neutral', 'weary'],
  'Laguna’s four-head sheet is four dialogue moods',
)
assert.equal(
  portraitFor('laguna', 'smirk')?.src.endsWith('laguna-laughing.webp'),
  true,
)
assert.equal(
  portraitFor('laguna', 'wistful')?.src.endsWith('laguna-weary.webp'),
  true,
)
assert.equal(
  portraitFor('laguna', 'grudge')?.src.endsWith('laguna-annoyed.webp'),
  true,
)
assert.equal(
  portraitFor('francesca', 'wistful')?.src.endsWith('francesca-rueful.webp'),
  true,
  'Francesca keeps her rueful look',
)
assert.equal(speakerMood('laguna', 'Zero dollars in royalties.'), 'grudge')
for (const id of Object.keys(CHARACTER_MODELS))
  assert.doesNotMatch(
    id,
    /tadpole|froglet|tween|teen|kid|child|brood/,
    'the brood never gets a model sheet',
  )
for (const id of Object.keys(CAST_FIGURES))
  assert.ok(id in CHARACTER_MODELS, id + ' figure belongs to a model sheet')
const realLaguna = MONSTRESS_CONVENTION.endings.find(
  (ending) => ending.id === 'real-laguna',
)
const generalLaguna = MONSTRIQUE_GENERAL_SPEC.endings.find(
  (ending) => ending.id === 'real-laguna',
)
assert.equal(
  realLaguna?.art.src,
  '/monstress-convention/endings/real-laguna.webp',
)
assert.equal(generalLaguna?.art.src, realLaguna?.art.src)
assert.equal(generalLaguna?.art.alt, realLaguna?.art.alt)

// Chapter Four stage art (t-009): six rooms from round CH4-SILVER-BITE-R1,
// every puzzle prop pinned to its painted prop, Cleo, the Countess, Vespa and
// Blobzo on marks (Vespa and Blobzo up to their shoulders in the tub), Cleo's
// and the Countess's expression sheets as dialogue moods, the On Camera plate
// in both editions, and one set of files for both editions. Spoiler rule: the
// Countess's portraits are sweet, bored or delighted, never sly; her sheet's
// fang-peeking smirk is not wired before the Chapter Six unmasking.
const chapterFourProps: Record<string, [number, number]> = {
  'night-creatures-sleeve': [12, 30],
  'cosmetics-counter': [18, 72],
  'garment-steamer': [87, 52],
  mannequins: [55, 45],
  'costume-archive': [10, 40],
  'order-book': [68, 70],
  'greasepaint-wall': [88, 40],
  telegram: [62, 20],
  'cutting-table': [40, 55],
  'empty-frames': [31, 36],
  'calling-cards': [91, 80],
  'fan-letters': [61, 63],
  'bell-pull': [88, 62],
  'alibi-monitor': [18, 32],
  'tape-shelf': [40, 22],
  'silver-bite-sleeve': [87, 30],
  'screening-projector': [68, 37],
  'portrait-vanity': [65, 40],
  'foundation-jars': [66, 77],
  'photo-board': [90, 40],
  'fashion-archive': [18, 35],
  'jewel-coffin': [89, 85],
  tub: [35, 70],
  'headshot-board': [14, 50],
  'ice-cooler': [75, 60],
  'motel-stairs': [76, 24],
}
const chapterFourArt = new Map<string, number>()
for (const room of CHAPTER_FOUR_ROOM_IDS) {
  const art = backdropFor(room)
  assert.ok(art, room + ' is painted')
  assert.equal(art.src, '/monstress-convention/rooms/' + room + '.webp')
  assert.ok(art.artImageId >= 281775 && art.artImageId <= 281780)
  chapterFourArt.set(room, art.artImageId)
  for (const hotspot of CHAPTER_FOUR_ROOMS[room].hotspots) {
    const prop = chapterFourProps[hotspot.id]
    if (prop) assert.deepEqual([hotspot.x, hotspot.y], prop, hotspot.id)
  }
  const general = roomForAudience(room, 'general').hotspots.map((h) => h.id)
  const mature = roomForAudience(room, 'mature').hotspots.map((h) => h.id)
  assert.ok(
    general.every((id) => mature.includes(id)),
    room + ' editions',
  )
}
assert.equal(new Set(chapterFourArt.values()).size, 6, 'six distinct rooms')
assert.equal(
  Object.keys(chapterFourProps).length,
  Object.keys(chapterFourProps).filter((id) =>
    CHAPTER_FOUR_ROOM_IDS.some((room) =>
      CHAPTER_FOUR_ROOMS[room].hotspots.some((hotspot) => hotspot.id === id),
    ),
  ).length,
  'every pinned prop is a Chapter Four hotspot',
)
const chapterFourCast = {
  cleo: 281781,
  draculina: 281783,
  vespa: 281785,
  blobzo: 281786,
} as const
for (const [id, artImageId] of Object.entries(chapterFourCast)) {
  const who = id as keyof typeof chapterFourCast
  const figure = figureFor(who)
  assert.ok(figure, id + ' has a painted cut-out')
  assert.equal(figure.src, '/monstress-convention/cast/' + id + '.webp')
  assert.equal(figure.artImageId, artImageId)
  assert.ok(STAGE_MARKS[id], id + ' has a mark')
  assert.ok(castRigFor(who), id + ' stands on stage as a rig')
  assert.ok(CHARACTER_MODELS[who].general, id + ' is in the general edition')
  assert.match(CHARACTER_MODELS[who].apparentAge, /adult|mature|woman/)
  assert.ok(portraitFor(who)?.src.endsWith(id + '-neutral.webp'))
}
for (const id of ['vespa', 'blobzo'] as const) {
  const mark = STAGE_MARKS[id]!
  assert.ok(mark.cut && mark.cut >= 0.4, id + ' sits in the tub')
  assert.ok(
    WALK_AREAS['hot-tub'].blocked.some(
      (rect) =>
        mark.x >= rect.x &&
        mark.x <= rect.x + rect.w &&
        mark.y >= rect.y &&
        mark.y <= rect.y + rect.h,
    ),
    id + ' stands inside the tub, off the walkable deck',
  )
}
assert.deepEqual(
  Object.keys(CAST_PORTRAITS.cleo ?? {}).sort(),
  ['annoyed', 'deadpan', 'laughing', 'neutral'],
  'Cleo’s four-head sheet is four dialogue moods',
)
assert.equal(
  portraitFor('cleo', 'grudge')?.src.endsWith('cleo-annoyed.webp'),
  true,
)
assert.equal(
  portraitFor('cleo', 'deduce')?.src.endsWith('cleo-deadpan.webp'),
  true,
)
assert.equal(
  portraitFor('cleo', 'smirk')?.src.endsWith('cleo-laughing.webp'),
  true,
)
assert.deepEqual(
  Object.keys(CAST_PORTRAITS.draculina ?? {}).sort(),
  ['deadpan', 'double-take', 'laughing', 'neutral'],
  'the Countess is sweet, bored or delighted; never sly before Chapter Six',
)
assert.equal(
  portraitFor('draculina', 'smirk')?.src.endsWith('draculina-laughing.webp'),
  true,
  'the Countess laughs with delight at her darling-and-honey lines',
)
for (const mood of ['neutral', 'grudge', 'wistful'])
  assert.equal(
    portraitFor('draculina', mood)?.src.endsWith('draculina-neutral.webp'),
    true,
    'the Countess smiles sweetly when ' + mood,
  )
assert.equal(
  portraitFor('draculina', 'shock')?.src.endsWith('draculina-double-take.webp'),
  true,
)
for (const portrait of Object.values(CAST_PORTRAITS.draculina ?? {}))
  assert.doesNotMatch(portrait.alt, /sly|scheming|guilty|sinister|smirk/i)
assert.doesNotMatch(
  CAST_FIGURES.draculina?.alt ?? '',
  /sly|scheming|guilty|sinister|smirk|culprit|killer/i,
)
for (const spec of [MONSTRESS_CONVENTION, MONSTRIQUE_GENERAL_SPEC]) {
  const onCamera = spec.endings.find((ending) => ending.id === 'on-camera')
  assert.equal(
    onCamera?.art.src,
    '/monstress-convention/endings/on-camera.webp',
  )
  assert.doesNotMatch(onCamera?.art.alt ?? '', /culprit|killer|guilty/i)
}
for (const path of [
  ...Object.values(ROOM_BACKDROPS).map((art) => art!.src),
  ...Object.values(CAST_FIGURES).map((art) => art!.src),
])
  assert.doesNotMatch(path, /mature|tub-1|281774/, path + ' is general art')

for (const [id, set] of Object.entries(CAST_PORTRAITS)) {
  assert.ok(set.neutral, id + ' has a neutral portrait')
  for (const portrait of Object.values(set)) {
    assert.ok(publicFile(portrait.src), portrait.src + ' is committed')
    assert.ok(portrait.alt.length > 0)
  }
}
for (const mark of Object.values(STAGE_MARKS))
  assert.ok(mark.x > 0 && mark.x < 100 && mark.y > 0 && mark.y <= 100)
assert.equal(
  portraitFor('odette', 'shock')?.src.endsWith('double-take.webp'),
  true,
)
assert.equal(
  portraitFor('violet', 'smirk')?.src.endsWith('laughing.webp'),
  true,
)
assert.equal(
  portraitFor('marta', 'shock')?.src.endsWith('marta-neutral.webp'),
  true,
)
assert.equal(
  portraitFor('iris', 'neutral')?.src,
  '/monstress-convention/portraits/iris-neutral.webp',
  'Iris has a painted bust (UI-PORTRAITS-R1, t-029)',
)
assert.equal(
  portraitFor('pip', 'neutral')?.src,
  '/monstress-convention/portraits/pip-neutral.webp',
  'Pip has a painted bust for his scrapbook page (UI-PORTRAITS-R2, t-012)',
)
assert.match(
  scene,
  /v-if="backdrop"[\s\S]*?:src="backdrop\.src"[\s\S]*?:alt="backdrop\.alt"[\s\S]*?<svg\s+v-else[\s\S]*?data-testid="monstrique-room-fallback"/,
  'painted backdrop first, SVG only as the fallback',
)
for (const room of painted)
  assert.doesNotMatch(
    scene,
    new RegExp("story\\.state\\.room === '" + room + "'"),
    room + ' no longer carries hand-drawn SVG',
  )
assert.match(
  scene,
  /data-testid="monstrique-stage-figure"[\s\S]*?:src="actor\.figure\.src"/,
)
assert.match(scene, /:portrait="speakerPortrait"/)
assert.match(
  repoFile('components/monstrique/monstrique-stage-caption.vue'),
  /v-if="portrait"[\s\S]*?:src="portrait\.src"/,
)

console.log(
  'Monstrique art pipeline: model sheets, multi-style prompts, LoRA datasets, dual-medium cutscenes, score and narrator passed',
)
