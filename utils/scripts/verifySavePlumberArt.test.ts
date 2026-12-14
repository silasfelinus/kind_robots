import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  BLUEBELL_GEN2_ART as DELIVERY_KEEPERS,
  BLUEBELL_KEEPER_KEYS,
  BONEYARD_DELIVERY_ART,
  BULWARK_DELIVERY_ART,
  COTTONGEAR_DELIVERY_CANDIDATES,
  ROD_RUN_DELIVERY_CANDIDATES,
  GONDOLA_DELIVERY_CANDIDATES,
  SILICA_DELIVERY_CANDIDATES,
  GLOWPIPE_DELIVERY_CANDIDATES,
  HALL_OF_HUMS_DELIVERY_CANDIDATES,
  STRONGMAN_DELIVERY_CANDIDATES,
  MIRROR_HALL_DELIVERY_CANDIDATES,
  RIGGING_DELIVERY_CANDIDATES,
  INN_DELIVERY_CANDIDATES,
  CALLIOPE_DELIVERY_CANDIDATES,
  CLOCKTOP_DELIVERY_CANDIDATES,
  ROPEWAY_DELIVERY_CANDIDATES,
  WINDMILL_DELIVERY_CANDIDATES,
  AIRSHIP_DELIVERY_CANDIDATES,
  THUNDER_DELIVERY_CANDIDATES,
  DRYDOCK_DELIVERY_ART,
  FOREMAN_DELIVERY_CANDIDATES,
  LANTERN_ORCHARD_DELIVERY_CANDIDATES,
  LAMPLIGHT_DELIVERY_CANDIDATES,
  PARADE_DELIVERY_CANDIDATES,
  KELPGLASS_DELIVERY_ART,
  LIGHTHOUSE_DELIVERY_ART,
  MOONPOOL_DELIVERY_ART,
  PLUMBER_DELIVERY_ART,
  WHARVES_MARKET_ART,
  UPSTREAM_SKY_DELIVERY_ART,
  parsePlumberKeeperKeys,
  plumberKeeperShareRelative,
} from '../arcade/games/savePlumberArtDelivery'
import {
  PLUMBER_ART,
  BONEYARD_ART,
  DRYDOCK_ART,
  drydockRollInterior,
  isDrydockHullCell,
  BLUEBELL_GEN2_ART,
  KELPGLASS_ART,
  CANOPY_ART,
  isCanopyPlankCell,
  isRodRunGirderCell,
  GONDOLA_ART,
  GONDOLA_BASKET,
  GONDOLA_BLADE_SPAR,
  GONDOLA_CODE,
  GONDOLA_WEATHERCOCK,
  GONDOLA_WINCH_FOCUS,
  gondolaArt,
  gondolaBackdropArt,
  gondolaBasketSprite,
  gondolaWeathercockSprite,
  gondolaWinchBackdrop,
  gondolaWinchCrop,
  ROD_RUN_ART,
  SILICA_ART,
  SILICA_CAVE_FADE,
  SILICA_CODE,
  SILICA_DRIP_BAND,
  SILICA_FACE_HEIGHT,
  SILICA_PRISM_HEIGHT,
  silicaArchSprite,
  silicaArt,
  silicaCaveFade,
  silicaDripBackdrop,
  silicaDripCrop,
  GLOWPIPE_ART,
  GLOWPIPE_CAVERN_FADE,
  GLOWPIPE_CODE,
  GLOWPIPE_LAMP_FOCUS,
  GLOWPIPE_MINE_FOCUS,
  GLOWPIPE_STONE_HEIGHT,
  glowpipeArt,
  glowpipeCavernFade,
  glowpipeLampBackdrop,
  glowpipeLampCrop,
  glowpipeMineBackdrop,
  glowpipePipeBox,
  HALL_OF_HUMS_ART,
  HALL_OF_HUMS_DOOR_HEIGHT,
  HALL_OF_HUMS_GALLERY_BAND,
  HALL_OF_HUMS_HAUNT_DROP,
  HALL_OF_HUMS_HAUNT_HEIGHT,
  HALL_OF_HUMS_ROOM_SHADE,
  HALL_OF_HUMS_WHISPER_SHADE,
  hallOfHumsArt,
  hallOfHumsDoorSprite,
  hallOfHumsGalleryTiles,
  hallOfHumsHauntSprite,
  hallOfHumsOrganBays,
  hallOfHumsRoomBackdrops,
  hallOfHumsWhisperBackdrop,
  hallOfHumsWhisperCrop,
  ROD_RUN_CODE,
  ROD_RUN_COIL_BAND,
  ROD_RUN_ROD_HEIGHT,
  rodRunArt,
  rodRunBackdropArt,
  rodRunCoilBackdrop,
  rodRunCoilCrop,
  rodRunGirderDraws,
  rodRunTransformerSprite,
  MOONPOOL_ART,
  LIGHTHOUSE_ART,
  WINDFALL_ART,
  LAMPLIGHT_ART,
  PARADE_ART,
  paradeFloatHullArt,
  COTTONGEAR_ART,
  COTTONGEAR_CODE,
  cottongearCarArt,
  cottongearCanopyArt,
  cottongearLoopBackdrop,
  cottongearTunnelInterior,
  coverCrop,
  STRONGMAN_ART,
  STRONGMAN_BACKDROP_BLEND,
  STRONGMAN_CODE,
  strongmanBackdrops,
  strongmanBigTopBackdrop,
  strongmanFunhousePanels,
  strongmanPropArt,
  strongmanTentCanopy,
  lamplightBackdropArt,
  lamplightGantrySpans,
  isLamplightCulvertCell,
  windfallBackdropArt,
  lighthouseInteriorArt,
  bluebellInteriorArt,
  isBoneyardHullCell,
  isKelpWreckCell,
  kelpBellInterior,
  bluebellSkyArt,
  drawBluebellFarSky,
  gen2VistaArt,
  keyOutBackground,
  keyedSprite,
  plumberHeroine,
  plumberSpritePocketArea,
  plumberSpriteKeyTolerance,
  MIRROR_HALL_ART,
  MIRROR_HALL_BACKDROP_ROWS,
  MIRROR_HALL_CODE,
  mirrorGalleryBackdrop,
  mirrorHallArt,
  mirrorHallBackdrop,
  RIGGING_ART,
  RIGGING_CODE,
  riggingArt,
  INN_ART,
  INN_FURNITURE_PIECES,
  INN_INTERIOR_BAND,
  INN_VANE_PIVOT,
  INN_WINDOW_PANE,
  INN_WINDOW_PANE_WIDTH,
  innArt,
  innBackdropArt,
  innBackdropBand,
  innFurnitureSprite,
  innTowerBackdrop,
  innWindowSprite,
  riggingPoleBackdrop,
  riggingTentBackdrop,
  CALLIOPE_ART,
  CALLIOPE_CODE,
  CALLIOPE_ORGAN_HEIGHT,
  CALLIOPE_ORGAN_PIPES,
  CALLIOPE_ORGAN_PIPE_BOTTOM,
  CALLIOPE_PISTON_DECK,
  calliopeArt,
  calliopeBackdropArt,
  calliopeOrganSprite,
  calliopePistonSprite,
  calliopeRoomBackdrops,
  CLOCKTOP_ART,
  CLOCKTOP_CODE,
  CLOCKTOP_FACE_HUB,
  CLOCKTOP_FACE_WIDTH,
  CLOCKTOP_GALLERY_BAND,
  CLOCKTOP_GONDOLA_RIM,
  clocktopArt,
  clocktopBackdropArt,
  clocktopFaceSprite,
  clocktopGalleryBackdrops,
  clocktopGondolaSprite,
  AIRSHIP_ART,
  AIRSHIP_CODE,
  AIRSHIP_HOOK_PLANK,
  airshipArt,
  airshipBackdropArt,
  airshipHoldBackdrop,
  airshipHookSprite,
  THUNDER_ART,
  THUNDER_CODE,
  THUNDER_GAUGE_HEIGHT,
  THUNDER_HOUSE_FOCUS,
  THUNDER_MAST_TIP,
  THUNDER_SKY_FADE,
  thunderArt,
  thunderHouseBackdrop,
  thunderHouseCrop,
  thunderMastSprite,
  thunderSkyFade,
  ROPEWAY_ART,
  WINDMILL_ART,
  WINDMILL_CLOUD_TOP,
  WINDMILL_CODE,
  WINDMILL_TOWER_BASE,
  windmillArt,
  windmillBackdropArt,
  windmillCloudSprite,
  windmillRoomBackdrops,
  windmillTowerSprite,
  ROPEWAY_CAR_ROOF,
  ROPEWAY_CODE,
  ROPEWAY_STATION_BOOTH_COLS,
  ropewayArt,
  ropewayBackdropArt,
  ropewayCarSprite,
  ropewayRoomBackdrops,
  ropewayStationBooth,
  plumberStageArt,
  plumberStageSlug,
  setPlumberHeroine,
  stagePlate,
  ROSE_CHAPEL_ART,
} from '../arcade/games/savePlumberArt'
import { createHeroine } from '../arcade/games/savePlumberHeroine'
import {
  CAMPAIGN,
  GONDOLA,
  GONDOLA_KEEP,
  LIGHTNING_ROD_RUN,
  ROD_RUN,
  SILICA_ARCH,
  SILICA_INSERT,
  SILICA_SPLICE,
  GLOW_FLOOR,
  GLOW_INSERT,
  GLOW_LAMP,
  GLOW_MINE,
  GLOW_SPLICE,
  GLOW_SPUR,
  HALL_OF_HUMS,
  HALL_OF_HUMS_NODE_ID,
  HUM,
  HUM_ROOMS,
  HUSH_CEILING_ROW,
  HUSH_FLOOR_ROW,
  hushRoomWidth,
  STRONGMAN_ALLEY,
  STRONGMAN_BIG_TOP,
  STRONGMAN_FINALE,
  STRONGMAN_NODE_ID,
  STRONGMAN_SIDESHOW_START,
  STRONGMAN_TENT,
  MIRROR_HALL,
  MIRROR_LOOP,
  BIG_TOP_RIGGING,
  BECALMED_INN,
  BECALMED_INN_NODE_ID,
  INN,
  RIGGING_POLE,
  RIGGING_TIERS,
  CALLIOPE_BELLOWS,
  CALLIOPE_KEEP,
  CALLIOPE_OFFBEAT,
  CLOCKTOP_BAY_WIDTH,
  CLOCKTOP_LOWER_BAYS,
  CLOCKTOP_SPLICE,
  CLOCKTOP_UPPER_BAYS,
  CLOCKTOP_WHEEL,
  ROPEWAY,
  ROPEWAY_HOME,
  WINDMILL,
  WINDMILL_PLATFORM,
  AIRSHIP,
  AIRSHIP_SORTING_YARD,
  THUNDER_EYE,
  THUNDER_HOUSE,
  THUNDER_SPLICE,
  WORLD_FIVE,
  WORLD_FOUR,
  COTTONGEAR_LOOP,
  COTTONGEAR_TUNNEL,
  DRYDOCK_KEEL,
  DRYDOCK_ROLL,
  KELP_BELL,
  KELP_WRECK,
  KELPGLASS_SHALLOWS,
  CANOPY_TREEHOUSES,
  LANTERN_BRIDGE,
  LAMPLIGHT_FLUME,
  LAMPLIGHT_UPPER,
  ROSE_CHAPEL_CACHE,
  TILE,
  chapelCourse,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { createSavePlumberPreview } from '../arcade/games/savePlumberPreview'
import { PLUMBER_WORLDS } from '../arcade/games/savePlumberWorlds'
import { bossStillFlipX } from '../arcade/games/savePlumberAnimations'
import { emptyInput } from '../arcade/types'

const stagePaths = PLUMBER_WORLDS.flatMap((world) =>
  world.stages.map((stage) => plumberStageArt(stage.code)),
)
assert.equal(stagePaths.length, 32)
assert.equal(new Set(stagePaths).size, 32)
for (const path of stagePaths)
  assert.match(
    path ?? '',
    /^\/images\/arcade\/save-the-plumber\/stages\/\d-\d-[a-z0-9-]+\.webp$/,
  )
assert.equal(
  plumberStageArt('1-1'),
  '/images/arcade/save-the-plumber/stages/1-1-rainy-courtyard.webp',
)
assert.equal(plumberStageSlug('The Pump Tower'), 'pump-tower')
assert.equal(
  plumberStageSlug('Midnight Plumbing Bazaar'),
  'midnight-plumbing-bazaar',
)
assert.equal(
  plumberStageArt('3-c'),
  '/images/arcade/save-the-plumber/stages/3-c-brass-chapel.webp',
)
assert.equal(stagePlate(plumberStageArt('3-c')!), null)
assert.equal(
  plumberStageArt('4-c'),
  '/images/arcade/save-the-plumber/stages/4-c-cobalt-chapel.webp',
)
assert.equal(
  plumberStageArt('6-c'),
  '/images/arcade/save-the-plumber/stages/6-c-rose-chapel.webp',
)
assert.equal(plumberStageArt('9-9'), null)
assert.equal(
  PLUMBER_ART.enemy('pumpbug'),
  '/images/arcade/save-the-plumber/enemies/pumpbug.webp',
)
assert.equal(
  PLUMBER_ART.boss('lady-spigot', 'tell'),
  '/images/arcade/save-the-plumber/bosses/lady-spigot-tell.webp',
)
assert.equal(
  PLUMBER_ART.tile(1),
  '/images/arcade/save-the-plumber/tiles/world-1-ground.webp',
)

// GEN2-ROUND-1 curated art must be selected without changing any other
// world's existing stage plate or breaking headless fallback.
assert.equal(bluebellSkyArt('1-1'), BLUEBELL_GEN2_ART.sky.path)
assert.equal(bluebellSkyArt('1-sluice'), BLUEBELL_GEN2_ART.sky.path)
assert.equal(bluebellSkyArt('1-h'), null)
assert.equal(bluebellSkyArt('2-1'), BLUEBELL_GEN2_ART.sky2.path)
assert.equal(bluebellSkyArt('2-3'), BLUEBELL_GEN2_ART.sky2.path)
assert.equal(
  bluebellSkyArt('2-4'),
  null,
  'Tidal Drydock fortress keeps its plate',
)
assert.equal(bluebellSkyArt('4-2'), BLUEBELL_GEN2_ART.sky4.path)
assert.equal(bluebellSkyArt('4-3'), null, 'Mirror Ticket Hall is interior')
assert.equal(BLUEBELL_GEN2_ART.sky2.image, 260697)
assert.equal(BLUEBELL_GEN2_ART.sky4.image, 260694)
assert.equal(bluebellSkyArt('3-1'), BLUEBELL_GEN2_ART.sky3.path)
assert.equal(bluebellSkyArt('3-2'), null, 'dark Rootcellar keeps its plate')
assert.equal(bluebellSkyArt('5-3'), BLUEBELL_GEN2_ART.sky5.path)
assert.equal(bluebellSkyArt('5-4'), null, 'fortress keeps its plate')
assert.equal(bluebellSkyArt('6-1'), BLUEBELL_GEN2_ART.sky6.path)
assert.equal(bluebellSkyArt('6-2'), null)
assert.equal(bluebellSkyArt('7-2'), BLUEBELL_GEN2_ART.sky7.path)
assert.equal(bluebellSkyArt('8-2'), null, 'Pump Archives is interior')
assert.equal(bluebellSkyArt('8-3'), BLUEBELL_GEN2_ART.sky8.path)
assert.equal(bluebellSkyArt('toString'), null)
assert.equal(gen2VistaArt('1-1'), BLUEBELL_GEN2_ART.vista.path)
for (let world = 2; world <= 8; world++) {
  const path = gen2VistaArt(`${world}-1`)
  assert.equal(
    path,
    `/images/arcade/save-the-plumber/vistas/world-${world}.webp`,
  )
  assert.equal(gen2VistaArt(`${world}-2`), null)
}
assert.equal(gen2VistaArt('constructor'), null)
assert.equal(BLUEBELL_GEN2_ART.vista8.image, 251346)
assert.equal(BLUEBELL_GEN2_ART.sky5.job, 43413)
{
  const images = Object.values(BLUEBELL_GEN2_ART).map((art) => art.image)
  const paths = Object.values(BLUEBELL_GEN2_ART).map((art) => art.path)
  assert.equal(new Set(images).size, images.length, 'one image per keeper')
  assert.equal(new Set(paths).size, paths.length, 'one path per keeper')
}
assert.equal(bluebellInteriorArt('1-h'), BLUEBELL_GEN2_ART.hush.path)
assert.equal(bluebellInteriorArt('1-c'), BLUEBELL_GEN2_ART.chapel.path)
assert.equal(bluebellInteriorArt('1-f'), BLUEBELL_GEN2_ART.fortress.path)
assert.equal(bluebellInteriorArt('1-4'), BLUEBELL_GEN2_ART.fortress.path)
assert.equal(bluebellInteriorArt('1-1'), null)
assert.equal(bluebellInteriorArt('2-h'), null)
assert.equal(
  bluebellInteriorArt('3-h'),
  '/images/arcade/save-the-plumber/props/cider-house-interior.webp',
)
assert.equal(bluebellInteriorArt('3-1'), null)
assert.equal(bluebellInteriorArt('3-2'), null)
assert.equal(stagePlate(PLUMBER_ART.prop('cider-house-interior')), null)
assert.equal(
  bluebellInteriorArt('3-f'),
  '/images/arcade/save-the-plumber/props/pressroom-keep-interior.webp',
)
assert.equal(stagePlate(PLUMBER_ART.prop('pressroom-keep-interior')), null)
assert.equal(bluebellInteriorArt('3-4'), null)
assert.equal(bluebellInteriorArt('3-windfall'), null)
for (const pose of ['idle', 'tell'] as const) {
  assert.equal(
    PLUMBER_ART.boss('old-pulpjaw', pose),
    `/images/arcade/save-the-plumber/bosses/old-pulpjaw-${pose}.webp`,
  )
  assert.equal(keyedSprite(PLUMBER_ART.boss('old-pulpjaw', pose)), null)
}
assert.deepEqual(MOONPOOL_ART, {
  masonry: '/images/arcade/save-the-plumber/tiles/moonpool-lock-masonry.webp',
  wheel: '/images/arcade/save-the-plumber/props/moonpool-lock-wheel.webp',
})
assert.equal(stagePlate(MOONPOOL_ART.masonry), null)
assert.equal(keyedSprite(MOONPOOL_ART.wheel), null)
assert.equal(lighthouseInteriorArt('2-h'), LIGHTHOUSE_ART.interior)
assert.equal(lighthouseInteriorArt('1-h'), null)
assert.equal(lighthouseInteriorArt('2-4'), null)
assert.deepEqual(LIGHTHOUSE_ART, {
  interior:
    '/images/arcade/save-the-plumber/props/lighthouse-hush-interior.webp',
  lens: '/images/arcade/save-the-plumber/props/lighthouse-fresnel-lens.webp',
})
assert.equal(stagePlate(LIGHTHOUSE_ART.interior), null)
assert.equal(keyedSprite(LIGHTHOUSE_ART.lens), null)
assert.equal(BLUEBELL_GEN2_ART.sky.image, 251324)
assert.equal(BLUEBELL_GEN2_ART.hush.image, 251373)
for (const art of Object.values(BLUEBELL_GEN2_ART)) {
  assert.match(art.path, /^\/images\/arcade\/save-the-plumber\/.+\.webp$/)
  assert.ok(art.job > 0 && art.image > 0)
  assert.equal(stagePlate(art.path), null)
}

{
  const slices: { x: number; y: number; height: number; alpha: number }[] = []
  let prior = 1
  const context = {
    globalAlpha: 1,
    save() {
      prior = this.globalAlpha
    },
    restore() {
      this.globalAlpha = prior
    },
    drawImage(
      _image: HTMLImageElement,
      x: number,
      _sy: number,
      _sw: number,
      _sh: number,
      _dx: number,
      y: number,
      _dw: number,
      height: number,
    ) {
      slices.push({ x, y, height, alpha: this.globalAlpha })
    },
  }
  const g = context as unknown as CanvasRenderingContext2D
  drawBluebellFarSky(g, null, 1, 480, 270)
  assert.equal(slices.length, 0, 'missing sky leaves the existing plate alone')
  const sky = { naturalWidth: 1344, naturalHeight: 768 } as HTMLImageElement
  drawBluebellFarSky(g, sky, 1, 480, 270)
  assert.equal(slices.length, 13)
  assert.ok(slices[0]!.x > 0, 'distant sky pans')
  assert.equal(slices[0]!.alpha, 1)
  assert.ok(slices[slices.length - 1]!.alpha < 0.1)
  assert.ok(slices.every((slice) => slice.y + slice.height <= 130))
  assert.equal(context.globalAlpha, 1, 'restores canvas state')
}

function sprite(width: number, height: number) {
  const data = new Uint8ClampedArray(width * height * 4).fill(255)
  const paint = (x: number, y: number, rgb: [number, number, number]) => {
    const i = (y * width + x) * 4
    data[i] = rgb[0]
    data[i + 1] = rgb[1]
    data[i + 2] = rgb[2]
  }
  for (let y = 6; y < 14; y++)
    for (let x = 5; x < 15; x++)
      paint(
        x,
        y,
        y === 6 || y === 13 || x === 5 || x === 14
          ? [20, 20, 30]
          : [183, 118, 150],
      )
  paint(9, 9, [255, 255, 255])
  return data
}
const data = sprite(20, 20)
const box = keyOutBackground(data, 20, 20)
assert.deepEqual(box, { left: 5, top: 6, right: 14, bottom: 13 })
assert.equal(data[3], 0, 'border background becomes transparent')
assert.equal(
  data[(9 * 20 + 9) * 4 + 3],
  255,
  'an enclosed white highlight survives',
)
assert.ok(data[(6 * 20 + 5) * 4 + 3]! > 0, 'the outline stays opaque')
assert.equal(
  keyOutBackground(new Uint8ClampedArray(16 * 4).fill(255), 4, 4),
  null,
)

// A spoked wheel leaves backdrop sealed between its spokes. Only art that
// asks for pocket keying loses it, and small highlights always survive.
function wheel(size: number) {
  const pixels = new Uint8ClampedArray(size * size * 4).fill(255)
  const paint = (x: number, y: number, rgb: [number, number, number]) => {
    const i = (y * size + x) * 4
    pixels[i] = rgb[0]
    pixels[i + 1] = rgb[1]
    pixels[i + 2] = rgb[2]
  }
  for (let y = 4; y < 20; y++)
    for (let x = 4; x < 20; x++) paint(x, y, [31, 58, 61])
  for (let y = 7; y < 11; y++)
    for (let x = 7; x < 11; x++) paint(x, y, [250, 251, 249])
  paint(15, 15, [255, 255, 255])
  paint(16, 15, [255, 255, 255])
  return pixels
}
const alphaAt = (pixels: Uint8ClampedArray, x: number, y: number) =>
  pixels[(y * 24 + x) * 4 + 3]
{
  const plain = wheel(24)
  const plainBox = keyOutBackground(plain, 24, 24)
  assert.equal(alphaAt(plain, 8, 8), 255, 'default keying keeps a spoke gap')
  const spoked = wheel(24)
  const spokedBox = keyOutBackground(spoked, 24, 24, undefined, 12)
  assert.deepEqual(spokedBox, plainBox, 'pockets never change the crop')
  assert.deepEqual(spokedBox, { left: 4, top: 4, right: 19, bottom: 19 })
  for (let y = 7; y < 11; y++)
    for (let x = 7; x < 11; x++)
      assert.equal(alphaAt(spoked, x, y), 0, `spoke gap ${x},${y} is clear`)
  assert.equal(alphaAt(spoked, 15, 15), 255, 'a two-pixel highlight survives')
  assert.equal(alphaAt(spoked, 16, 15), 255)
  assert.equal(alphaAt(spoked, 12, 12), 255, 'the wheel itself stays opaque')
  assert.equal(alphaAt(spoked, 0, 0), 0)
  const large = wheel(24)
  keyOutBackground(large, 24, 24, undefined, 17)
  assert.equal(alphaAt(large, 8, 8), 255, 'a gap under the area floor stays')
}

// Only Foreman Flange's two stills ask for pocket keying.
for (const keeper of Object.values(FOREMAN_DELIVERY_CANDIDATES))
  assert.equal(plumberSpritePocketArea(keeper.path), 12)
for (const src of [
  PLUMBER_ART.enemy('rivet-roller'),
  PLUMBER_ART.enemy('teacup-haunt'),
  PLUMBER_ART.boss('madame-pressure', 'idle'),
  PLUMBER_ART.anim('foreman-flange-attack'),
  BLUEBELL_GEN2_ART.fortress.path,
  'toString',
])
  assert.equal(plumberSpritePocketArea(src), 0)

assert.equal(
  stagePlate(plumberStageArt('1-1')!),
  null,
  'headless: no plate, fallback art',
)
assert.equal(keyedSprite(PLUMBER_ART.enemy('pumpbug')), null)

const kept = createHeroine(19)
setPlumberHeroine(kept)
assert.equal(plumberHeroine(), kept)

const game = createSavePlumberPreview({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
})
const input = emptyInput()
input.held.left = true
for (let frame = 0; frame < 20; frame++) game.update(input)
input.held.left = false
input.held.right = true
for (let frame = 0; frame < 60; frame++) game.update(input)
assert.equal(game.over, false)
assert.equal(game.lives, 3)

// Waterworks keyed sprites (conductor art/WATERWORKS-PROPS.yaml destinations); each
// replaces a code-drawn fallback only once the painted file actually loads.
for (const key of [
  'springfruit',
  'scale-plate-up',
  'scale-plate-down',
  'sluice-gate',
])
  assert.equal(
    PLUMBER_ART.prop(key),
    `/images/arcade/save-the-plumber/props/${key}.webp`,
  )
for (const pose of ['idle', 'puddle'])
  assert.equal(
    PLUMBER_ART.cast(`gurgle-${pose}`),
    `/images/arcade/save-the-plumber/cast/gurgle-${pose}.webp`,
  )

// Kelpglass Shallows painted cues (conductor art/KELPGLASS-SHALLOWS.yaml
// destinations): each keeps a code-drawn fallback, and each is pinned by
// exactly one reviewed opt-in delivery keeper (KELPGLASS_DELIVERY_ART below).
assert.deepEqual(KELPGLASS_ART, {
  kelp: '/images/arcade/save-the-plumber/tiles/kelpglass-glass-kelp.webp',
  wreckPlanks:
    '/images/arcade/save-the-plumber/tiles/kelpglass-wreck-planks.webp',
  airBell: '/images/arcade/save-the-plumber/props/kelpglass-air-bell.webp',
})
for (const src of Object.values(KELPGLASS_ART)) {
  assert.equal(stagePlate(src), null, 'headless: code-drawn kelp fallback')
  assert.equal(
    Object.values(PLUMBER_DELIVERY_ART).filter(
      (art) => (art.path as string) === src,
    ).length,
    1,
    'each Kelpglass slot has exactly one reviewed delivery keeper',
  )
}
{
  const kelp = parseStage(KELPGLASS_SHALLOWS)
  const bell = kelpBellInterior()
  assert.deepEqual(bell, {
    x: (KELP_BELL.left + 1) * TILE,
    y: (KELP_BELL.roof + 1) * TILE,
    w: 11 * TILE,
    h: 6 * TILE,
  })
  // The painted interior covers only the bell's dry pocket, framed by its
  // walls, roof and floor, so it never hides a solid gameplay cell.
  for (let row = bell.y / TILE; row < (bell.y + bell.h) / TILE; row++)
    for (let col = bell.x / TILE; col < (bell.x + bell.w) / TILE; col++)
      assert.equal(kelp.solid[row * kelp.cols + col], 0, `bell ${col},${row}`)
  for (let col = KELP_BELL.left; col <= KELP_BELL.right; col++)
    assert.notEqual(kelp.solid[KELP_BELL.roof * kelp.cols + col], 0)
  // Plank texture applies to the wreck's own blocks, nowhere else.
  const deck = KELP_WRECK.deck * kelp.cols + KELP_WRECK.left + 4
  assert.notEqual(kelp.solid[deck], 0)
  assert.ok(
    isKelpWreckCell(
      KELPGLASS_SHALLOWS.code,
      KELP_WRECK.left + 4,
      KELP_WRECK.deck,
    ),
  )
  for (const bulkhead of KELP_WRECK.bulkheads)
    assert.ok(
      isKelpWreckCell(KELPGLASS_SHALLOWS.code, bulkhead.col, bulkhead.top),
    )
  assert.ok(
    !isKelpWreckCell(KELPGLASS_SHALLOWS.code, KELP_BELL.left, KELP_BELL.roof),
  )
  assert.ok(!isKelpWreckCell(KELPGLASS_SHALLOWS.code, KELP_WRECK.left, 21))
  assert.ok(!isKelpWreckCell('2-1', KELP_WRECK.left + 4, KELP_WRECK.deck))
}

assert.deepEqual(BONEYARD_ART, {
  hull: '/images/arcade/save-the-plumber/tiles/boneyard-hull-planks.webp',
  nest: '/images/arcade/save-the-plumber/tiles/boneyard-nest-wicker.webp',
  ghostHull: '/images/arcade/save-the-plumber/tiles/boneyard-ghost-hull.webp',
})
for (const src of Object.values(BONEYARD_ART))
  assert.equal(stagePlate(src), null, 'headless: painted hull fallback')
// Hull planks plus the reviewed nest and ghost hull redos (2026-12-07 PT) land
// on the runtime slots the course loads; the rejected first renders do not.
assert.deepEqual(BONEYARD_DELIVERY_ART, {
  boneyardHull: { path: BONEYARD_ART.hull, job: 80990, image: 285736 },
  boneyardNest: { path: BONEYARD_ART.nest, job: 81362, image: 286618 },
  boneyardGhostHull: {
    path: BONEYARD_ART.ghostHull,
    job: 81363,
    image: 286619,
  },
})
for (const rejected of [80991, 80992])
  assert.ok(
    !Object.values(PLUMBER_DELIVERY_ART).some((art) => art.job === rejected),
    'rejected Boneyard renders are never delivery keepers',
  )
assert.ok(!parsePlumberKeeperKeys(undefined).includes('boneyardHull'))
assert.deepEqual(parsePlumberKeeperKeys(['boneyardHull']), ['boneyardHull'])
assert.equal(
  plumberKeeperShareRelative(BONEYARD_DELIVERY_ART.boneyardHull),
  'arcade/save-the-plumber/tiles/boneyard-hull-planks.webp',
)
// Kelpglass keepers land exactly on the runtime paths the course loads, and
// stay opt-in so the default background delivery set is unchanged.
assert.deepEqual(KELPGLASS_DELIVERY_ART, {
  kelpglassKelp: { path: KELPGLASS_ART.kelp, job: 80947, image: 285239 },
  kelpglassWreckPlanks: {
    path: KELPGLASS_ART.wreckPlanks,
    job: 80948,
    image: 285240,
  },
  kelpglassAirBell: { path: KELPGLASS_ART.airBell, job: 80949, image: 285241 },
})
for (const key of Object.keys(KELPGLASS_DELIVERY_ART))
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
assert.deepEqual(
  parsePlumberKeeperKeys(['kelpglassKelp', 'kelpglassAirBell']),
  ['kelpglassKelp', 'kelpglassAirBell'],
)
assert.equal(
  plumberKeeperShareRelative(KELPGLASS_DELIVERY_ART.kelpglassAirBell),
  'arcade/save-the-plumber/props/kelpglass-air-bell.webp',
)
assert.ok(isBoneyardHullCell('2-2', 21, 1))
assert.ok(isBoneyardHullCell('2-2', 95, 11))
assert.ok(!isBoneyardHullCell('2-2', 45, 1))
assert.ok(!isBoneyardHullCell('2-2', 21, 14))
assert.ok(!isBoneyardHullCell(KELPGLASS_SHALLOWS.code, 21, 1))

// The delivery route may only write pinned keepers to pinned paths.
assert.equal(DELIVERY_KEEPERS, BLUEBELL_GEN2_ART)
assert.deepEqual(parsePlumberKeeperKeys(undefined), BLUEBELL_KEEPER_KEYS)
assert.deepEqual(parsePlumberKeeperKeys(['sky', 'hush']), ['sky', 'hush'])
assert.deepEqual(parsePlumberKeeperKeys(['foremanIdle', 'foremanTell']), [
  'foremanIdle',
  'foremanTell',
])
assert.ok(!parsePlumberKeeperKeys(undefined).includes('foremanIdle'))
assert.ok(!parsePlumberKeeperKeys(undefined).includes('foremanTell'))
assert.equal(FOREMAN_DELIVERY_CANDIDATES.foremanIdle.job, 77542)
assert.equal(FOREMAN_DELIVERY_CANDIDATES.foremanTell.job, 77543)
assert.equal(FOREMAN_DELIVERY_CANDIDATES.foremanIdle.image, 280876)
assert.equal(FOREMAN_DELIVERY_CANDIDATES.foremanTell.image, 280877)
assert.equal(
  FOREMAN_DELIVERY_CANDIDATES.foremanIdle.path,
  PLUMBER_ART.boss('foreman-flange', 'idle'),
)
assert.equal(
  FOREMAN_DELIVERY_CANDIDATES.foremanTell.path,
  PLUMBER_ART.boss('foreman-flange', 'tell'),
)
assert.equal(
  plumberKeeperShareRelative(FOREMAN_DELIVERY_CANDIDATES.foremanTell),
  'arcade/save-the-plumber/bosses/foreman-flange-tell.webp',
)
// Floating Wharves market keepers: opt-in, pinned to the runtime prop keys.
assert.deepEqual(
  parsePlumberKeeperKeys(['marketStall', 'rainBarrelFull', 'rainBarrelEmpty']),
  ['marketStall', 'rainBarrelFull', 'rainBarrelEmpty'],
)
for (const key of Object.keys(WHARVES_MARKET_ART))
  assert.ok(!parsePlumberKeeperKeys(undefined).includes(key as never))
assert.deepEqual(
  Object.values(WHARVES_MARKET_ART).map((art) => [art.job, art.image]),
  [
    [80365, 284029],
    [80366, 284030],
    [80367, 284031],
  ],
)
assert.equal(
  WHARVES_MARKET_ART.marketStall.path,
  PLUMBER_ART.prop('wharves-market-stall'),
)
assert.equal(
  WHARVES_MARKET_ART.rainBarrelFull.path,
  PLUMBER_ART.prop('wharves-rain-barrel-full'),
)
assert.equal(
  WHARVES_MARKET_ART.rainBarrelEmpty.path,
  PLUMBER_ART.prop('wharves-rain-barrel-empty'),
)
assert.equal(
  plumberKeeperShareRelative(WHARVES_MARKET_ART.rainBarrelEmpty),
  'arcade/save-the-plumber/props/wharves-rain-barrel-empty.webp',
)
assert.equal(
  new Set(Object.values(PLUMBER_DELIVERY_ART).map((art) => art.path)).size,
  Object.keys(PLUMBER_DELIVERY_ART).length,
)
for (const bad of [
  [],
  ['sky', 'sky'],
  ['../etc'],
  ['__proto__'],
  ['constructor'],
  [1],
  'sky',
  Array(Object.keys(PLUMBER_DELIVERY_ART).length + 1).fill('sky'),
]) {
  assert.throws(() => parsePlumberKeeperKeys(bad))
}
assert.equal(
  plumberKeeperShareRelative(BLUEBELL_GEN2_ART.chapel),
  'arcade/save-the-plumber/level-types/valve-chapel.webp',
)
assert.throws(() =>
  plumberKeeperShareRelative({
    path: '/images/../secrets.webp',
    job: 1,
    image: 1,
  }),
)
assert.throws(() =>
  plumberKeeperShareRelative({
    path: '/images/other/x.webp',
    job: 1,
    image: 1,
  }),
)
{
  const route = readFileSync(
    new URL(
      '../../server/api/admin/save-the-plumber/art-deliver.post.ts',
      import.meta.url,
    ),
    'utf8',
  )
  assert.match(route, /requireAdminApiUser\(event\)/)
  assert.match(route, /curated !== true/)
  assert.match(route, /isMature: false/)
  assert.match(route, /fs\.link\(temporary, destination\)/)
  assert.doesNotMatch(route, /artJob\.create|artImage\.update|fs\.rename/)
}

assert.equal(
  bluebellInteriorArt('2-f'),
  '/images/arcade/save-the-plumber/props/bulwark-interior.webp',
)
assert.equal(bluebellInteriorArt('2-castle'), null)
assert.equal(
  PLUMBER_ART.prop('bulwark-barnacle-holds'),
  '/images/arcade/save-the-plumber/props/bulwark-barnacle-holds.webp',
)
for (const pose of ['idle', 'tell'] as const) {
  const path = PLUMBER_ART.boss('bosun-brine', pose)
  assert.equal(
    path,
    `/images/arcade/save-the-plumber/bosses/bosun-brine-${pose}.webp`,
  )
  assert.equal(keyedSprite(path), null)
}
// Bulwark keepers land exactly on the runtime paths the fort loads, and stay
// opt-in so the default background delivery set is unchanged.
assert.deepEqual(BULWARK_DELIVERY_ART, {
  bulwarkInterior: {
    path: bluebellInteriorArt('2-f'),
    job: 81556,
    image: 286967,
  },
  bulwarkBarnacleHolds: {
    path: PLUMBER_ART.prop('bulwark-barnacle-holds'),
    job: 81557,
    image: 286968,
  },
  bosunBrineIdle: {
    path: PLUMBER_ART.boss('bosun-brine', 'idle'),
    job: 81558,
    image: 286969,
  },
  bosunBrineTell: {
    path: PLUMBER_ART.boss('bosun-brine', 'tell'),
    job: 81559,
    image: 286970,
  },
})
for (const key of Object.keys(BULWARK_DELIVERY_ART))
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
assert.deepEqual(
  parsePlumberKeeperKeys(['bulwarkInterior', 'bosunBrineTell']),
  ['bulwarkInterior', 'bosunBrineTell'],
)
assert.equal(
  plumberKeeperShareRelative(BULWARK_DELIVERY_ART.bosunBrineIdle),
  'arcade/save-the-plumber/bosses/bosun-brine-idle.webp',
)
for (const art of Object.values(BULWARK_DELIVERY_ART))
  assert.equal(
    Object.values(PLUMBER_DELIVERY_ART).filter(
      (a) => (a.path as string) === art.path,
    ).length,
    1,
    'each Bulwark slot has exactly one reviewed delivery keeper',
  )
// Lighthouse, Moonpool and Drydock keepers (reviewed 2026-12-07 PT) land
// exactly on the runtime paths each course loads, stay opt-in, and each slot
// has exactly one keeper.
assert.deepEqual(LIGHTHOUSE_DELIVERY_ART, {
  lighthouseInterior: {
    path: LIGHTHOUSE_ART.interior,
    job: 81552,
    image: 286963,
  },
  lighthouseLens: { path: LIGHTHOUSE_ART.lens, job: 81553, image: 286964 },
})
assert.deepEqual(MOONPOOL_DELIVERY_ART, {
  moonpoolMasonry: { path: MOONPOOL_ART.masonry, job: 81554, image: 286965 },
  moonpoolWheel: { path: MOONPOOL_ART.wheel, job: 81555, image: 286966 },
})
assert.deepEqual(DRYDOCK_DELIVERY_ART, {
  drydockHull: { path: DRYDOCK_ART.hull, job: 81594, image: 286971 },
  drydockRoll: { path: DRYDOCK_ART.roll, job: 81595, image: 286972 },
})
for (const table of [
  BONEYARD_DELIVERY_ART,
  LIGHTHOUSE_DELIVERY_ART,
  MOONPOOL_DELIVERY_ART,
  DRYDOCK_DELIVERY_ART,
]) {
  for (const [key, art] of Object.entries(table)) {
    assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
    assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
    assert.equal(
      Object.values(PLUMBER_DELIVERY_ART).filter(
        (a) => (a.path as string) === art.path,
      ).length,
      1,
      `each ${key} slot has exactly one reviewed delivery keeper`,
    )
  }
}
assert.equal(
  plumberKeeperShareRelative(DRYDOCK_DELIVERY_ART.drydockRoll),
  'arcade/save-the-plumber/props/drydock-hull-roll-interior.webp',
)
assert.deepEqual(DRYDOCK_ART, {
  hull: '/images/arcade/save-the-plumber/tiles/drydock-hull-timbers.webp',
  roll: '/images/arcade/save-the-plumber/props/drydock-hull-roll-interior.webp',
})
for (const room of [DRYDOCK_KEEL, DRYDOCK_ROLL]) {
  assert.equal(isDrydockHullCell('2-4', room.left, room.roof), true)
  assert.equal(isDrydockHullCell('2-4', room.right, room.bottom), true)
  assert.equal(isDrydockHullCell('2-4', room.left - 1, room.roof), false)
  assert.equal(isDrydockHullCell('2-3', room.left, room.roof), false)
}
assert.deepEqual(drydockRollInterior(), {
  x: 265 * TILE,
  y: 15 * TILE,
  w: 9 * TILE,
  h: 8 * TILE,
})
assert.equal(stagePlate(DRYDOCK_ART.roll), null)

assert.equal(
  CANOPY_ART.planks,
  '/images/arcade/save-the-plumber/tiles/canopy-treehouse-planks.webp',
)
for (const house of CANOPY_TREEHOUSES) {
  for (const deck of [house.landing, house.branch, house.top]) {
    assert.equal(isCanopyPlankCell('3-3', deck.from, deck.row), true)
    assert.equal(isCanopyPlankCell('3-3', deck.to, deck.row), true)
    assert.equal(isCanopyPlankCell('3-2', deck.from, deck.row), false)
  }
}
for (const gap of LANTERN_BRIDGE.breaks) {
  assert.equal(isCanopyPlankCell('3-3', gap.from, LANTERN_BRIDGE.row), false)
  assert.equal(isCanopyPlankCell('3-3', gap.to, LANTERN_BRIDGE.row), false)
}
assert.equal(
  isCanopyPlankCell('3-3', LANTERN_BRIDGE.from, LANTERN_BRIDGE.row),
  true,
)
assert.equal(isCanopyPlankCell('3-3', 0, 0), false)
assert.equal(stagePlate(CANOPY_ART.planks), null)

// The Upstream Sky keeper: exact pinned Krea 2 source, opt-in delivery key.
assert.deepEqual(UPSTREAM_SKY_DELIVERY_ART, {
  upstreamSky: {
    path: '/images/arcade/save-the-plumber/level-types/upstream-sky.webp',
    job: 43441,
    image: 251350,
  },
})
assert.ok(!parsePlumberKeeperKeys(undefined).includes('upstreamSky'))
assert.deepEqual(parsePlumberKeeperKeys(['upstreamSky']), ['upstreamSky'])
assert.equal(
  plumberKeeperShareRelative(UPSTREAM_SKY_DELIVERY_ART.upstreamSky),
  'arcade/save-the-plumber/level-types/upstream-sky.webp',
)
assert.equal(
  stagePlate(UPSTREAM_SKY_DELIVERY_ART.upstreamSky.path),
  null,
  'headless: code-drawn Upstream Sky map fallback',
)

assert.deepEqual(WINDFALL_ART, {
  storm: '/images/arcade/save-the-plumber/props/windfall-ridge-storm.webp',
  cart: '/images/arcade/save-the-plumber/props/windfall-fruit-cart.webp',
})
assert.equal(windfallBackdropArt('3-windfall'), WINDFALL_ART.storm)
assert.equal(windfallBackdropArt('3-4'), null, 'castle keeps its own plate')
assert.equal(windfallBackdropArt('3-f'), null)
assert.equal(stagePlate(WINDFALL_ART.storm), null)
assert.equal(keyedSprite(WINDFALL_ART.cart), null)

// Rendered World 3 candidates are pinned but never included by default.
assert.deepEqual(LANTERN_ORCHARD_DELIVERY_CANDIDATES, {
  ciderHouseInterior: {
    path: '/images/arcade/save-the-plumber/props/cider-house-interior.webp',
    job: 81945,
    image: 288164,
  },
  pressroomInterior: {
    path: '/images/arcade/save-the-plumber/props/pressroom-keep-interior.webp',
    job: 81946,
    image: 288165,
  },
  pulpjawIdle: {
    path: '/images/arcade/save-the-plumber/bosses/old-pulpjaw-idle.webp',
    job: 81947,
    image: 288166,
  },
  pulpjawTell: {
    path: '/images/arcade/save-the-plumber/bosses/old-pulpjaw-tell.webp',
    job: 81948,
    image: 288167,
  },
  windfallStorm: {
    path: '/images/arcade/save-the-plumber/props/windfall-ridge-storm.webp',
    job: 81949,
    image: 288168,
  },
  windfallCart: {
    path: '/images/arcade/save-the-plumber/props/windfall-fruit-cart.webp',
    job: 81950,
    image: 288169,
  },
  carryLantern: {
    path: '/images/arcade/save-the-plumber/props/carry-lantern.webp',
    job: 81951,
    image: 288170,
  },
  rootcellarRoots: {
    path: '/images/arcade/save-the-plumber/tiles/rootcellar-roots.webp',
    job: 81952,
    image: 288171,
  },
  canopyPlanks: {
    path: '/images/arcade/save-the-plumber/tiles/canopy-treehouse-planks.webp',
    job: 81953,
    image: 288172,
  },
})
for (const [key, candidate] of Object.entries(
  LANTERN_ORCHARD_DELIVERY_CANDIDATES,
)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
}

assert.deepEqual(LAMPLIGHT_DELIVERY_CANDIDATES, {
  lamplightGantry: { path: LAMPLIGHT_ART.gantry, job: 82098, image: 288396 },
  lamplightCulvert: { path: LAMPLIGHT_ART.culvert, job: 82099, image: 288397 },
  lamplightFlume: { path: LAMPLIGHT_ART.flume, job: 82100, image: 288398 },
})
for (const [key, candidate] of Object.entries(LAMPLIGHT_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
}
assert.equal(lamplightBackdropArt('sky-1'), LAMPLIGHT_ART.flume)
assert.equal(lamplightBackdropArt('sky-2'), null)
assert.equal(stagePlate(LAMPLIGHT_ART.flume), null)
assert.equal(stagePlate(LAMPLIGHT_ART.culvert), null)
assert.equal(keyedSprite(LAMPLIGHT_ART.gantry), null)
assert.deepEqual(
  lamplightGantrySpans('sky-1'),
  LAMPLIGHT_UPPER.legs.flatMap((leg) =>
    leg.spans.map((col) => ({ col, row: leg.row - 2 })),
  ),
)
assert.deepEqual(lamplightGantrySpans('2-1'), [])
for (const segment of [...LAMPLIGHT_FLUME.turning, ...LAMPLIGHT_FLUME.slalom]) {
  for (const col of [segment.from, segment.to]) {
    assert.equal(
      isLamplightCulvertCell('sky-1', col, LAMPLIGHT_FLUME.roof),
      segment.kind === 'culvert',
    )
    assert.equal(
      isLamplightCulvertCell('sky-1', col, LAMPLIGHT_FLUME.roof + 1),
      false,
    )
    assert.equal(
      isLamplightCulvertCell('2-1', col, LAMPLIGHT_FLUME.roof),
      false,
    )
  }
}

assert.deepEqual(PARADE_DELIVERY_CANDIDATES, {
  paradeFloatHull: { path: PARADE_ART.hull, job: 82858, image: 289113 },
  paradeBandstandHull: {
    path: PARADE_ART.bandstand,
    job: 82859,
    image: 289114,
  },
  paradeBalloonHull: { path: PARADE_ART.balloon, job: 82860, image: 289115 },
  paradeStiltUpper: { path: PARADE_ART.stilt, job: 82861, image: 289116 },
  paradeInterior: { path: PARADE_ART.interior, job: 82862, image: 289117 },
})
for (const [key, candidate] of Object.entries(PARADE_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
}
assert.deepEqual(
  [0, 1, 2, 3, 4].map((i) => paradeFloatHullArt('4-1', i)),
  [
    PARADE_ART.hull,
    PARADE_ART.hull,
    PARADE_ART.bandstand,
    PARADE_ART.hull,
    PARADE_ART.balloon,
  ],
)
assert.equal(paradeFloatHullArt('4-2', 0), null)
assert.equal(paradeFloatHullArt('4-1', -1), null)
assert.equal(paradeFloatHullArt('4-1', 5), null)
assert.equal(keyedSprite(PARADE_ART.stilt), null)
assert.equal(keyedSprite(PARADE_ART.hull), null)
assert.equal(stagePlate(PARADE_ART.interior), null)

// Cottongear Coaster (stage 4-2): six rendered candidates, opt-in delivery.
assert.deepEqual(COTTONGEAR_DELIVERY_CANDIDATES, {
  cottongearCottonCar: {
    path: COTTONGEAR_ART.cottonCar,
    job: 82884,
    image: 289182,
  },
  cottongearSugarCar: {
    path: COTTONGEAR_ART.sugarCar,
    job: 82885,
    image: 289183,
  },
  cottongearTunnel: { path: COTTONGEAR_ART.tunnel, job: 82886, image: 289184 },
  cottongearBrokenLoop: {
    path: COTTONGEAR_ART.loop,
    job: 82887,
    image: 289185,
  },
  cottongearStationCanopy: {
    path: COTTONGEAR_ART.canopy,
    job: 82888,
    image: 289186,
  },
  cottongearSpunSugarCloud: {
    path: COTTONGEAR_ART.cloud,
    job: 82889,
    image: 289187,
  },
})
for (const [key, candidate] of Object.entries(COTTONGEAR_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn ride.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
assert.equal(COTTONGEAR_CODE, '4-2')
assert.equal(
  CAMPAIGN.find((stage) => stage.code === COTTONGEAR_CODE)?.name,
  'Cottongear Coaster',
)
assert.equal(cottongearCarArt('4-2', 0), COTTONGEAR_ART.cottonCar)
assert.equal(cottongearCarArt('4-2', 1), COTTONGEAR_ART.sugarCar)
assert.equal(cottongearCarArt('4-2', 2), null)
assert.equal(cottongearCarArt('4-2', -1), null)
assert.equal(cottongearCarArt('3-windfall', 0), null)
assert.equal(
  cottongearCanopyArt('4-2', 'COTTONGEAR STATION'),
  COTTONGEAR_ART.canopy,
)
assert.equal(cottongearCanopyArt('3-windfall', 'COTTONGEAR STATION'), null)
assert.equal(cottongearCanopyArt('4-2', 'ORCHARD STATION'), null)
{
  // The tunnel wall fills only open cells under the authored roof.
  const rows = CAMPAIGN.find((stage) => stage.code === COTTONGEAR_CODE)!.rows
  const tunnel = cottongearTunnelInterior()
  assert.equal(tunnel.x, COTTONGEAR_TUNNEL.from * TILE)
  assert.equal(tunnel.y, (Math.max(...COTTONGEAR_TUNNEL.roof) + 1) * TILE)
  assert.ok(tunnel.w > 0 && tunnel.h > 0)
  for (let row = tunnel.y / TILE; row < (tunnel.y + tunnel.h) / TILE; row++)
    for (let col = COTTONGEAR_TUNNEL.from; col <= COTTONGEAR_TUNNEL.to; col++)
      assert.ok(
        '.o+'.includes(rows[row]![col]!),
        `tunnel art over open cell ${col},${row}`,
      )
  for (const row of COTTONGEAR_TUNNEL.roof)
    assert.equal(rows[row]![COTTONGEAR_TUNNEL.from], '#')
  // The loop framework sits behind the apex jump window and Gear.
  const loop = cottongearLoopBackdrop()
  assert.ok(loop.x <= COTTONGEAR_LOOP.window.from * TILE)
  assert.ok(loop.x + loop.w >= (COTTONGEAR_LOOP.window.to + 1) * TILE)
  assert.ok(loop.y <= COTTONGEAR_LOOP.gear.row * TILE)
  assert.ok(loop.y >= 0)
}
// Cover crop never stretches: the source keeps the slot's aspect ratio.
for (const [iw, ih, w, h] of [
  [1344, 768, 49 * TILE, 5 * TILE],
  [1344, 768, 28 * TILE, 16 * TILE],
  [512, 512, 300, 100],
  [512, 512, 100, 300],
] as const) {
  const crop = coverCrop(iw, ih, w, h)
  assert.ok(Math.abs(crop.sw / crop.sh - w / h) < 1e-9)
  assert.ok(crop.sx >= 0 && crop.sy >= 0)
  assert.ok(crop.sx + crop.sw <= iw + 1e-9 && crop.sy + crop.sh <= ih + 1e-9)
}
assert.deepEqual(coverCrop(0, 10, 10, 10), { sx: 0, sy: 0, sw: 0, sh: 0 })

// Strongman Alley (stage 4-alley): nine rendered candidates, opt-in delivery.
assert.deepEqual(STRONGMAN_DELIVERY_CANDIDATES, {
  strongmanBackdrop: {
    path: STRONGMAN_ART.backdrop,
    job: 82863,
    image: 289118,
  },
  strongmanStrikerMast: { path: STRONGMAN_ART.mast, job: 83647, image: 289308 },
  strongmanSeesawPlank: {
    path: STRONGMAN_ART.plank,
    job: 82865,
    image: 289120,
  },
  strongmanSeesawPivot: {
    path: STRONGMAN_ART.pivot,
    job: 83648,
    image: 289309,
  },
  strongmanWeighInTent: { path: STRONGMAN_ART.tent, job: 82867, image: 289122 },
  strongmanBigTop: { path: STRONGMAN_ART.bigTop, job: 82868, image: 289123 },
  strongmanFinale: { path: STRONGMAN_ART.finale, job: 82869, image: 289124 },
  strongmanFunhouse: {
    path: STRONGMAN_ART.funhouse,
    job: 82870,
    image: 289125,
  },
  strongmanEncore: { path: STRONGMAN_ART.encore, job: 82871, image: 289126 },
})
assert.equal(new Set(Object.values(STRONGMAN_ART)).size, 9)
for (const [key, candidate] of Object.entries(STRONGMAN_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn course.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
assert.equal(STRONGMAN_CODE, STRONGMAN_ALLEY.code)
assert.equal(STRONGMAN_NODE_ID, '4-2')
assert.equal(strongmanPropArt(STRONGMAN_CODE), STRONGMAN_ART)
assert.equal(strongmanPropArt(COTTONGEAR_CODE), null)
assert.equal(strongmanBackdrops(COTTONGEAR_CODE, 10), null)
assert.equal(strongmanBackdrops(STRONGMAN_CODE, Number.NaN), null)
{
  // Backdrops follow the acts and crossfade only across each act boundary.
  const half = STRONGMAN_BACKDROP_BLEND / 2
  const finale = STRONGMAN_FINALE.start
  const encore = STRONGMAN_SIDESHOW_START
  assert.deepEqual(strongmanBackdrops(STRONGMAN_CODE, 0), {
    base: STRONGMAN_ART.backdrop,
    over: null,
    alpha: 0,
  })
  assert.deepEqual(strongmanBackdrops(STRONGMAN_CODE, finale), {
    base: STRONGMAN_ART.backdrop,
    over: STRONGMAN_ART.finale,
    alpha: 0.5,
  })
  assert.deepEqual(strongmanBackdrops(STRONGMAN_CODE, finale + half), {
    base: STRONGMAN_ART.finale,
    over: null,
    alpha: 0,
  })
  assert.deepEqual(strongmanBackdrops(STRONGMAN_CODE, encore), {
    base: STRONGMAN_ART.finale,
    over: STRONGMAN_ART.encore,
    alpha: 0.5,
  })
  assert.deepEqual(strongmanBackdrops(STRONGMAN_CODE, STRONGMAN_FINALE.cols), {
    base: STRONGMAN_ART.encore,
    over: null,
    alpha: 0,
  })
  let last = -1
  for (let col = finale - half; col < finale + half; col += 0.5) {
    const blend = strongmanBackdrops(STRONGMAN_CODE, col)!
    assert.ok(blend.alpha >= 0 && blend.alpha < 1 && blend.alpha > last)
    last = blend.alpha
  }
}
{
  const rows = STRONGMAN_ALLEY.rows
  // The Big Top plate sits behind the boots, tap, crate wall and Pearl cage.
  const bigTop = strongmanBigTopBackdrop()
  assert.ok(bigTop.x <= STRONGMAN_BIG_TOP.boots * TILE)
  assert.ok(bigTop.x + bigTop.w >= (STRONGMAN_BIG_TOP.cage.to + 1) * TILE)
  assert.ok(bigTop.y <= STRONGMAN_BIG_TOP.cage.top * TILE)
  assert.equal(bigTop.y + bigTop.h, STRONGMAN_BIG_TOP.tap.row * TILE)
  // The mirror hall panels tile exactly the hall's open cells.
  const { hall } = STRONGMAN_FINALE.funhouse
  const panels = strongmanFunhousePanels()
  assert.ok(panels.length > 1)
  assert.equal(panels[0]!.x, hall.from * TILE)
  assert.equal(panels.at(-1)!.x + panels.at(-1)!.w, (hall.to + 1) * TILE)
  panels.forEach((panel, i) => {
    assert.equal(panel.flip, i % 2 === 1)
    if (i > 0) assert.equal(panel.x, panels[i - 1]!.x + panels[i - 1]!.w)
    assert.ok(Math.abs(panel.w / panel.h - 16 / 9) < 0.35)
  })
  // Only the authored exit stairs stand inside the hall, drawn over the art.
  const stairs = STRONGMAN_FINALE.funhouse.stairs
  for (let row = hall.top; row <= hall.bottom; row++)
    for (let col = hall.from; col <= hall.to; col++)
      assert.ok(
        !'#Bc'.includes(rows[row]![col]!) ||
          stairs.some(
            (stair) => col >= stair.from && col <= stair.to && row >= stair.top,
          ),
        `mirror hall art over solid cell ${col},${row}`,
      )
  assert.equal(rows[hall.top - 1]![hall.from], '#')
  // The tent canopy spans the authored roof and never exceeds three tiles.
  for (const aspect of [0.5, 0.2, 2, 0, Number.NaN]) {
    const canopy = strongmanTentCanopy(aspect)
    assert.ok(canopy.x <= STRONGMAN_TENT.from * TILE)
    assert.ok(canopy.x + canopy.w >= (STRONGMAN_TENT.to + 1) * TILE)
    assert.ok(canopy.h > 0 && canopy.h <= TILE * 3)
    assert.ok(canopy.y + canopy.h > (STRONGMAN_TENT.roof + 1) * TILE)
    assert.ok(canopy.y + canopy.h < (STRONGMAN_TENT.roof + 2) * TILE)
  }
  for (let col = STRONGMAN_TENT.from; col <= STRONGMAN_TENT.to; col++)
    assert.equal(rows[STRONGMAN_TENT.roof]![col], 'B')
}

// Mirror Ticket Hall (stage 4-3): four reviewed keepers, opt-in delivery.
assert.deepEqual(MIRROR_HALL_DELIVERY_CANDIDATES, {
  mirrorReflectionHall: {
    path: MIRROR_HALL_ART.chamber,
    job: 83632,
    image: 289285,
  },
  mirrorCrackedFloor: {
    path: MIRROR_HALL_ART.floor,
    job: 83634,
    image: 289287,
  },
  mirrorGalleryLoop: {
    path: MIRROR_HALL_ART.gallery,
    job: 83635,
    image: 289288,
  },
  mirrorStandingFrame: {
    path: MIRROR_HALL_ART.mirror,
    job: 83636,
    image: 289289,
  },
})
assert.equal(new Set(Object.values(MIRROR_HALL_ART)).size, 4)
// Rejected booth 83633 / plate 83637 renders are never pinned to a slot.
for (const image of [289286, 289290])
  assert.ok(
    !Object.values(MIRROR_HALL_DELIVERY_CANDIDATES).some(
      (keeper) => keeper.image === image,
    ),
  )
for (const [key, candidate] of Object.entries(
  MIRROR_HALL_DELIVERY_CANDIDATES,
)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn hall.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// The standing mirror's sealed scrollwork pockets are keyed out.
assert.equal(plumberSpritePocketArea(MIRROR_HALL_ART.mirror), 12)
assert.equal(plumberSpritePocketArea(MIRROR_HALL_ART.floor), 0)
assert.equal(mirrorHallArt(MIRROR_HALL_CODE), MIRROR_HALL_ART)
assert.equal(mirrorHallArt(STRONGMAN_CODE), null)
{
  const stage = WORLD_FOUR.find((entry) => entry.code === MIRROR_HALL_CODE)!
  assert.equal(stage.mirrorHall, MIRROR_HALL)
  const rows = stage.rows
  // The chamber plate spans the whole hall above its floor and clears both
  // ledges; only ledges stand inside it, drawn over the art.
  const hall = mirrorHallBackdrop()
  assert.equal(hall.x, MIRROR_HALL.from * TILE)
  assert.equal(hall.x + hall.w, (MIRROR_HALL.to + 1) * TILE)
  assert.equal(hall.y + hall.h, MIRROR_HALL.floor * TILE)
  assert.equal(hall.h, MIRROR_HALL_BACKDROP_ROWS * TILE)
  for (const ledge of MIRROR_HALL.ledges) assert.ok(ledge.row * TILE > hall.y)
  const top = MIRROR_HALL.floor - MIRROR_HALL_BACKDROP_ROWS
  for (let row = top; row < MIRROR_HALL.floor; row++)
    for (let col = MIRROR_HALL.from; col <= MIRROR_HALL.to; col++)
      assert.ok(
        '.=K'.includes(rows[row]![col]!),
        `chamber cell ${col},${row} is ${rows[row]![col]}`,
      )
  // The gallery plate fills exactly the sealed loop's open interior.
  const gallery = mirrorGalleryBackdrop()
  assert.equal(gallery.x, (MIRROR_LOOP.start + 1) * TILE)
  assert.equal(
    gallery.x + gallery.w,
    (MIRROR_LOOP.start + MIRROR_LOOP.width - 1) * TILE,
  )
  assert.equal(gallery.y, (MIRROR_LOOP.top + 1) * TILE)
  assert.equal(gallery.y + gallery.h, MIRROR_LOOP.floor * TILE)
  assert.equal(rows[MIRROR_LOOP.top]![MIRROR_LOOP.start + 1], 'B')
  assert.equal(rows[MIRROR_LOOP.floor - 1]![MIRROR_LOOP.start], 'B')
  assert.equal(rows[MIRROR_LOOP.floor - 1]![MIRROR_LOOP.start + 1], '.')
}

// Silica Steps (stage 6-1): five reviewed keepers, opt-in delivery.
assert.deepEqual(SILICA_DELIVERY_CANDIDATES, {
  silicaCaveBackdrop: { path: SILICA_ART.cave, job: 83711, image: 289601 },
  silicaDripCave: { path: SILICA_ART.drip, job: 83712, image: 289602 },
  silicaCrystalFace: { path: SILICA_ART.face, job: 83713, image: 289603 },
  silicaPrism: { path: SILICA_ART.prism, job: 83714, image: 289604 },
  silicaQuartzArch: { path: SILICA_ART.arch, job: 83715, image: 289605 },
})
assert.equal(new Set(Object.values(SILICA_ART)).size, 5)
for (const [key, candidate] of Object.entries(SILICA_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  assert.equal(
    (PLUMBER_DELIVERY_ART as Record<string, unknown>)[key],
    candidate,
  )
  // Unloaded art always falls back to the code-drawn cave.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// The prism's ring cap encloses a keyed pocket.
assert.equal(plumberSpritePocketArea(SILICA_ART.prism), 1)
assert.equal(plumberSpritePocketArea(SILICA_ART.face), 0)
assert.equal(plumberSpritePocketArea(SILICA_ART.arch), 0)
assert.equal(plumberSpriteKeyTolerance(SILICA_ART.face), 46)
assert.equal(plumberSpriteKeyTolerance(SILICA_ART.prism), 80)
assert.equal(plumberSpriteKeyTolerance(SILICA_ART.arch), 110)
assert.equal(plumberSpriteKeyTolerance(SILICA_ART.cave), 46)
assert.equal(silicaArt(SILICA_CODE), SILICA_ART)
assert.equal(silicaArt('6-2'), null)
{
  const stage = CAMPAIGN.find((s) => s.code === SILICA_CODE)!
  const rows = stage.rows
  // The cavern fades in over the columns before the splice, holds over the
  // insert and fades out again into the Gen-1 finish.
  const end = SILICA_SPLICE + SILICA_INSERT
  assert.equal(silicaCaveFade('6-2', SILICA_SPLICE + 40), null)
  assert.equal(
    silicaCaveFade(SILICA_CODE, SILICA_SPLICE - SILICA_CAVE_FADE),
    null,
  )
  assert.equal(silicaCaveFade(SILICA_CODE, SILICA_SPLICE)?.alpha, 1)
  assert.equal(
    silicaCaveFade(SILICA_CODE, SILICA_SPLICE)?.over,
    SILICA_ART.cave,
  )
  assert.equal(silicaCaveFade(SILICA_CODE, end)?.alpha, 1)
  assert.equal(silicaCaveFade(SILICA_CODE, end + SILICA_CAVE_FADE), null)
  const half = silicaCaveFade(SILICA_CODE, SILICA_SPLICE - SILICA_CAVE_FADE / 2)
  assert.ok(half && half.alpha > 0.4 && half.alpha < 0.6)
  // The drip cave plate fills exactly the open space under the arch deck,
  // between its legs and above the cave floor.
  const { deck, cave, legs } = SILICA_ARCH
  const slot = silicaDripBackdrop()
  assert.equal(slot.x, cave.from * TILE)
  assert.equal(slot.x + slot.w, (cave.to + 1) * TILE)
  assert.equal(slot.y, (deck.row + 1) * TILE)
  assert.equal(slot.y + slot.h, cave.floor * TILE)
  assert.equal(rows[deck.row]![cave.from], 'B')
  assert.equal(rows[cave.floor]![cave.to], 'B')
  assert.equal(rows[cave.floor - 1]![cave.from - 1], 'B')
  assert.ok(legs.includes(cave.from - 1) && legs.includes(cave.to + 1))
  assert.equal(rows[cave.floor - 1]![cave.exit], 'E')
  // The crop stays inside the render's painted band at the slot's aspect.
  const crop = silicaDripCrop(1344, 768, slot.w, slot.h)
  const band = SILICA_DRIP_BAND
  assert.ok(crop.sx >= 1344 * band.left - 1e-9)
  assert.ok(crop.sx + crop.sw <= 1344 * band.right + 1e-9)
  assert.ok(crop.sy >= 768 * band.top - 1e-9)
  assert.ok(crop.sy + crop.sh <= 768 * band.bottom + 1e-9)
  assert.ok(Math.abs(crop.sw / crop.sh - slot.w / slot.h) < 1e-9)
  // The quartz arch stands on the deck, centred over the checkpoint flag.
  const box = silicaArchSprite(1.4)
  assert.equal(box.y + box.h, deck.row * TILE)
  assert.ok(
    Math.abs(box.x + box.w / 2 - (SILICA_ARCH.checkpoint + 0.5) * TILE) < 1e-9,
  )
  assert.equal(rows[deck.row - 1]![SILICA_ARCH.checkpoint], 'K')
  for (let col = Math.floor(box.x / TILE); col * TILE < box.x + box.w; col++)
    assert.equal(rows[deck.row]![col], 'B')
  // Faces and prisms keep to about a tile so the angle and lit glow read.
  assert.ok(SILICA_FACE_HEIGHT >= TILE && SILICA_FACE_HEIGHT <= 2 * TILE)
  assert.ok(SILICA_PRISM_HEIGHT >= 14 && SILICA_PRISM_HEIGHT <= 2 * TILE)
}

// Glowpipe Caverns (stage 6-2): five reviewed keepers, opt-in delivery.
assert.deepEqual(GLOWPIPE_DELIVERY_CANDIDATES, {
  glowpipeCavernsBackdrop: {
    path: GLOWPIPE_ART.cavern,
    job: 83721,
    image: 289624,
  },
  glowpipeLampRoom: { path: GLOWPIPE_ART.lamp, job: 83722, image: 289625 },
  glowpipeGlowpipe: { path: GLOWPIPE_ART.pipe, job: 83723, image: 289626 },
  glowpipeGlowstone: { path: GLOWPIPE_ART.stone, job: 83724, image: 289627 },
  glowpipeDeadGlowpipe: { path: GLOWPIPE_ART.dead, job: 83725, image: 289628 },
})
assert.equal(new Set(Object.values(GLOWPIPE_ART)).size, 5)
for (const [key, candidate] of Object.entries(GLOWPIPE_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  assert.equal(
    (PLUMBER_DELIVERY_ART as Record<string, unknown>)[key],
    candidate,
  )
  // Unloaded art always falls back to the code-drawn caverns.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
assert.equal(plumberSpritePocketArea(GLOWPIPE_ART.pipe), 0)
assert.equal(plumberSpritePocketArea(GLOWPIPE_ART.dead), 0)
assert.equal(plumberSpritePocketArea(GLOWPIPE_ART.stone), 0)
assert.equal(plumberSpriteKeyTolerance(GLOWPIPE_ART.pipe), 110)
assert.equal(plumberSpriteKeyTolerance(GLOWPIPE_ART.dead), 110)
assert.equal(plumberSpriteKeyTolerance(GLOWPIPE_ART.stone), 110)
assert.equal(plumberSpriteKeyTolerance(GLOWPIPE_ART.cavern), 46)
assert.equal(plumberSpriteKeyTolerance(GLOWPIPE_ART.lamp), 46)
assert.equal(glowpipeArt(GLOWPIPE_CODE), GLOWPIPE_ART)
assert.equal(glowpipeArt('6-1'), null)
{
  const stage = CAMPAIGN.find((s) => s.code === GLOWPIPE_CODE)!
  const rows = stage.rows
  // The cavern fades in before the splice, holds over the insert and fades
  // out into the Gen-1 finish.
  const end = GLOW_SPLICE + GLOW_INSERT
  assert.equal(glowpipeCavernFade('6-1', GLOW_SPLICE + 40), null)
  assert.equal(
    glowpipeCavernFade(GLOWPIPE_CODE, GLOW_SPLICE - GLOWPIPE_CAVERN_FADE),
    null,
  )
  assert.equal(glowpipeCavernFade(GLOWPIPE_CODE, GLOW_SPLICE)?.alpha, 1)
  assert.equal(
    glowpipeCavernFade(GLOWPIPE_CODE, GLOW_SPLICE)?.over,
    GLOWPIPE_ART.cavern,
  )
  assert.equal(glowpipeCavernFade(GLOWPIPE_CODE, end)?.alpha, 1)
  assert.equal(
    glowpipeCavernFade(GLOWPIPE_CODE, end + GLOWPIPE_CAVERN_FADE),
    null,
  )
  const half = glowpipeCavernFade(
    GLOWPIPE_CODE,
    GLOW_SPLICE - GLOWPIPE_CAVERN_FADE / 2,
  )
  assert.ok(half && half.alpha > 0.4 && half.alpha < 0.6)
  // The lamp room plate fills under the roof, wall to wall, to the floor.
  const { roof, walls } = GLOW_LAMP
  const lamp = glowpipeLampBackdrop()
  assert.equal(lamp.x, roof.from * TILE)
  assert.equal(lamp.x + lamp.w, (roof.to + 1) * TILE)
  assert.equal(lamp.y, (roof.row + 1) * TILE)
  assert.equal(lamp.y + lamp.h, GLOW_FLOOR * TILE)
  assert.equal(rows[roof.row]![roof.from], 'B')
  assert.equal(rows[roof.row]![roof.to], 'B')
  assert.equal(rows[roof.row - 1]![roof.from], '.')
  assert.equal(rows[GLOW_FLOOR]![roof.from], '#')
  assert.ok(walls.includes(roof.from) && walls.includes(roof.to))
  for (const col of walls) assert.equal(rows[roof.row + 1]![col], 'B')
  // The lower mine reuses it inside its walls, under its ceiling.
  const mine = glowpipeMineBackdrop()
  assert.equal(mine.x, (GLOW_MINE.left + 1) * TILE)
  assert.equal(mine.x + mine.w, (GLOW_MINE.left + GLOW_MINE.width - 1) * TILE)
  assert.equal(mine.y, (GLOW_MINE.top + 1) * TILE)
  assert.equal(mine.y + mine.h, GLOW_MINE.floor * TILE)
  assert.equal(rows[GLOW_MINE.top]![GLOW_MINE.left + 1], 'B')
  assert.equal(rows[GLOW_MINE.top + 1]![GLOW_MINE.left], 'B')
  assert.equal(rows[GLOW_MINE.top + 1]![GLOW_MINE.left + 1], '.')
  assert.equal(
    rows[GLOW_MINE.top + 1]![GLOW_MINE.left + GLOW_MINE.width - 1],
    'B',
  )
  // Both crops fill their slot's aspect from inside the render.
  for (const [slot, focus] of [
    [lamp, GLOWPIPE_LAMP_FOCUS],
    [mine, GLOWPIPE_MINE_FOCUS],
  ] as const) {
    const crop = glowpipeLampCrop(1344, 768, slot.w, slot.h, focus)
    assert.ok(crop.sx >= -1e-9 && crop.sx + crop.sw <= 1344 + 1e-9)
    assert.ok(crop.sy >= -1e-9 && crop.sy + crop.sh <= 768 + 1e-9)
    assert.ok(Math.abs(crop.sw / crop.sh - slot.w / slot.h) < 1e-9)
  }
  // Every glowpipe (and the dead one) fills its rows, centred on its column.
  const pipes = stage.glowpipes!
  assert.ok(pipes.length > 40)
  const dead = pipes.filter((p) => p.dead)
  assert.equal(dead.length, 1)
  assert.deepEqual(
    { col: dead[0]!.col, top: dead[0]!.top, bottom: dead[0]!.bottom },
    GLOW_SPUR.pipe,
  )
  for (const pipe of pipes) {
    const box = glowpipePipeBox(pipe, 0.3)
    assert.equal(box.y, pipe.top * TILE)
    assert.equal(box.y + box.h, (pipe.bottom + 1) * TILE)
    assert.ok(Math.abs(box.x + box.w / 2 - (pipe.col + 0.5) * TILE) < 1e-9)
  }
  assert.equal(glowpipePipeBox(pipes[0]!, NaN).w, 4 * TILE * 0.3)
  // The glowstone keeps to about a tile so it reads on its shelf.
  assert.ok(GLOWPIPE_STONE_HEIGHT >= 14 && GLOWPIPE_STONE_HEIGHT <= 2 * TILE)
}

// Hall of Hums (Hush House 6-h): four reviewed keepers, opt-in delivery; the
// rejected wallpaper shade (289692) is not a candidate.
assert.deepEqual(HALL_OF_HUMS_DELIVERY_CANDIDATES, {
  hallOfHumsGallery: {
    path: HALL_OF_HUMS_ART.gallery,
    job: 83726,
    image: 289688,
  },
  hallOfHumsOrganAlcove: {
    path: HALL_OF_HUMS_ART.organ,
    job: 83727,
    image: 289689,
  },
  hallOfHumsHummingDoor: {
    path: HALL_OF_HUMS_ART.door,
    job: 83728,
    image: 289690,
  },
  hallOfHumsChippedHaunt: {
    path: HALL_OF_HUMS_ART.haunt,
    job: 83729,
    image: 289691,
  },
})
assert.equal(new Set(Object.values(HALL_OF_HUMS_ART)).size, 4)
assert.ok(
  !Object.values(
    PLUMBER_DELIVERY_ART as Record<string, { job: number; image: number }>,
  ).some((keeper) => keeper.image === 289692 || keeper.job === 83730),
  'the rejected wallpaper shade is never delivered',
)
for (const [key, candidate] of Object.entries(
  HALL_OF_HUMS_DELIVERY_CANDIDATES,
)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  assert.equal(
    (PLUMBER_DELIVERY_ART as Record<string, unknown>)[key],
    candidate,
  )
  assert.ok(candidate.path.includes('/props/hall-of-hums-'))
  // Unloaded art always falls back to the code-drawn hall.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
assert.equal(plumberSpritePocketArea(HALL_OF_HUMS_ART.haunt), 12)
assert.equal(plumberSpritePocketArea(HALL_OF_HUMS_ART.door), 0)
assert.equal(plumberSpriteKeyTolerance(HALL_OF_HUMS_ART.door), 110)
assert.equal(plumberSpriteKeyTolerance(HALL_OF_HUMS_ART.haunt), 80)
assert.equal(plumberSpriteKeyTolerance(HALL_OF_HUMS_ART.gallery), 46)
assert.equal(plumberSpriteKeyTolerance(HALL_OF_HUMS_ART.organ), 46)
assert.equal(hallOfHumsArt(HALL_OF_HUMS_NODE_ID), HALL_OF_HUMS_ART)
assert.equal(hallOfHumsArt(BECALMED_INN_NODE_ID), null)
assert.equal(hallOfHumsArt('6-2'), null)
{
  assert.equal(HALL_OF_HUMS.code, HALL_OF_HUMS_NODE_ID)
  const rows = HALL_OF_HUMS.rows
  // Each room's plate fills wall to wall, under the ceiling, to the floor.
  const slots = hallOfHumsRoomBackdrops()
  assert.equal(slots.length, HUM_ROOMS.length)
  for (const [index, room] of HUM_ROOMS.entries()) {
    const slot = slots[index]!
    const width = hushRoomWidth(room)
    assert.equal(slot.x, (room.col + 1) * TILE)
    assert.equal(slot.x + slot.w, (room.col + width - 1) * TILE)
    assert.equal(slot.y, HUSH_CEILING_ROW * TILE)
    assert.equal(slot.y + slot.h, HUSH_FLOOR_ROW * TILE)
    assert.equal(rows[HUSH_CEILING_ROW - 1]![room.col + 1], 'B')
    assert.equal(rows[HUSH_FLOOR_ROW]![room.col + 1], 'B')
    assert.equal(rows[HUSH_CEILING_ROW]![room.col], 'B')
    assert.equal(rows[HUSH_CEILING_ROW]![room.col + width - 1], 'B')
    assert.equal(rows[HUSH_CEILING_ROW]![room.col + 1], '.')
    // The gallery band tiles the slot exactly, at full height, unstretched.
    const pieces = hallOfHumsGalleryTiles(1344, 768, slot)
    assert.ok(pieces.length >= 1)
    assert.equal(pieces[0]!.x, slot.x)
    let at = slot.x
    for (const piece of pieces) {
      assert.ok(Math.abs(piece.x - at) < 1e-6)
      at = piece.x + piece.w
      assert.equal(piece.y, slot.y)
      assert.equal(piece.h, slot.h)
      assert.equal(piece.sh, 768)
      assert.ok(
        Math.abs(piece.sx - 1344 * HALL_OF_HUMS_GALLERY_BAND.left) < 1e-9,
      )
      assert.ok(Math.abs(piece.sw / piece.sh - piece.w / piece.h) < 1e-9)
      assert.ok(
        piece.sx + piece.sw <= 1344 * HALL_OF_HUMS_GALLERY_BAND.right + 1e-6,
      )
    }
    assert.ok(Math.abs(at - (slot.x + slot.w)) < 1e-6)
  }
  assert.deepEqual(hallOfHumsGalleryTiles(0, 768, slots[0]!), [])
  // The long rooms repeat the band many times over.
  const long = slots[HUM.rooms.wallpaper]!
  assert.ok(hallOfHumsGalleryTiles(1344, 768, long).length > 15)
  // The whispering gallery's plate fills its dome, darker than the rooms.
  const dome = hallOfHumsWhisperBackdrop()
  const { whisper } = HUM
  assert.equal(dome.x, (whisper.left + 1) * TILE)
  assert.equal(dome.x + dome.w, (whisper.left + whisper.width - 1) * TILE)
  assert.equal(dome.y, (whisper.top + 1) * TILE)
  assert.equal(dome.y + dome.h, whisper.floor * TILE)
  assert.equal(rows[whisper.top]![whisper.left + 1], 'B')
  assert.equal(rows[whisper.top + 1]![whisper.left], 'B')
  assert.equal(rows[whisper.top + 1]![whisper.left + 1], '.')
  assert.equal(rows[whisper.floor]![whisper.left + 1], '#')
  const domeCrop = hallOfHumsWhisperCrop(1344, 768)
  assert.ok(Math.abs(domeCrop.sw / domeCrop.sh - dome.w / dome.h) < 1e-9)
  assert.ok(domeCrop.sx >= 1344 * HALL_OF_HUMS_GALLERY_BAND.left - 1e-9)
  assert.ok(
    domeCrop.sx + domeCrop.sw <= 1344 * HALL_OF_HUMS_GALLERY_BAND.right + 1e-9,
  )
  assert.ok(HALL_OF_HUMS_WHISPER_SHADE > HALL_OF_HUMS_ROOM_SHADE)
  assert.ok(HALL_OF_HUMS_ROOM_SHADE > 0 && HALL_OF_HUMS_WHISPER_SHADE < 1)
  // Two organ bays in the Organ Alcove, at full room height and unstretched:
  // one centred on the organ loft, one behind the mid checkpoint.
  const alcove = slots[HUM.rooms.organ]!
  const bays = hallOfHumsOrganBays(1344, 768)
  assert.equal(bays.length, 2)
  const { loft, checkpoint } = HUM.organ
  for (const bay of bays) {
    assert.equal(bay.y, alcove.y)
    assert.equal(bay.h, alcove.h)
    assert.ok(Math.abs(bay.sw / bay.sh - bay.w / bay.h) < 1e-9)
    assert.ok(bay.x >= alcove.x && bay.x + bay.w <= alcove.x + alcove.w)
  }
  assert.ok(
    Math.abs(
      bays[0]!.x + bays[0]!.w / 2 - ((loft.from + loft.to + 1) / 2) * TILE,
    ) < 1e-9,
  )
  assert.ok(
    Math.abs(bays[1]!.x + bays[1]!.w / 2 - (checkpoint + 0.5) * TILE) < 1e-9,
  )
  assert.equal(rows[HUSH_FLOOR_ROW - 1]![checkpoint], 'K')
  assert.equal(rows[loft.row]![loft.from], '=')
  // The bays do not overlap, and the loft bay spans the loft and its pipes.
  assert.ok(bays[0]!.x + bays[0]!.w < bays[1]!.x)
  assert.ok(bays[0]!.x <= loft.from * TILE)
  assert.ok(bays[0]!.x + bays[0]!.w >= (loft.to + 1) * TILE)
  assert.deepEqual(hallOfHumsOrganBays(1344, 0), [])
  // A painted door stands in its doorway; its leaf sits inside its frame.
  const door = hallOfHumsDoorSprite(100, 200, 0.65)
  assert.equal(door.h, HALL_OF_HUMS_DOOR_HEIGHT)
  assert.equal(door.y + door.h, 200)
  assert.ok(Math.abs(door.x + door.w / 2 - 100) < 1e-9)
  assert.ok(door.leaf.x > door.x && door.leaf.x + door.leaf.w < door.x + door.w)
  assert.ok(
    door.leaf.y > door.y && door.leaf.y + door.leaf.h <= door.y + door.h,
  )
  assert.equal(
    hallOfHumsDoorSprite(0, 0, NaN).w,
    HALL_OF_HUMS_DOOR_HEIGHT * 0.65,
  )
  // The door keeps the valve's height so the cues above it stay clear.
  assert.equal(HALL_OF_HUMS_DOOR_HEIGHT, 48)
  // The haunt: its chip on the rim mirrors with her facing.
  const right = hallOfHumsHauntSprite(100, 200, 1, 1.1)
  const left = hallOfHumsHauntSprite(100, 200, -1, 1.1)
  assert.equal(right.h, HALL_OF_HUMS_HAUNT_HEIGHT)
  assert.equal(right.y + right.h, 200 + HALL_OF_HUMS_HAUNT_DROP)
  assert.ok(Math.abs(right.x + right.w / 2 - 100) < 1e-9)
  assert.equal(right.flip, false)
  assert.equal(left.flip, true)
  assert.ok(Math.abs(right.chip.x - 100 - (100 - left.chip.x)) < 1e-9)
  assert.ok(right.chip.x > right.x && right.chip.x < right.x + right.w)
  assert.ok(right.chip.y >= right.y && right.chip.y < right.y + right.h / 4)
  assert.equal(
    hallOfHumsHauntSprite(0, 0, 1, 0).w,
    HALL_OF_HUMS_HAUNT_HEIGHT * 1.1,
  )
  assert.ok(
    HALL_OF_HUMS_HAUNT_HEIGHT >= 20 && HALL_OF_HUMS_HAUNT_HEIGHT <= 2 * TILE,
  )
}

// Rose Chapel (6-c): the reviewed crystal nave is the chapel's and its
// cache's backdrop, served at the stage path; unloaded, the World 6 plate.
assert.deepEqual(ROSE_CHAPEL_ART, {
  plate: '/images/arcade/save-the-plumber/stages/6-c-rose-chapel.webp',
  job: 79710,
  image: 283049,
})
assert.equal(plumberStageArt(ROSE_CHAPEL_CACHE.code), ROSE_CHAPEL_ART.plate)
assert.equal(chapelCourse(ROSE_CHAPEL_CACHE.code)?.name, 'Rose Chapel')
assert.equal(stagePlate(ROSE_CHAPEL_ART.plate), null)
assert.ok(
  !Object.values(PLUMBER_DELIVERY_ART).some(
    (keeper) => keeper.path === ROSE_CHAPEL_ART.plate,
  ),
  'the nave is delivered at its stage path, not as a keeper copy',
)

// Gondola Keep (stage 5-f): five reviewed keepers, opt-in delivery.
assert.deepEqual(GONDOLA_DELIVERY_CANDIDATES, {
  gondolaKeepSky: { path: GONDOLA_ART.sky, job: 83716, image: 289612 },
  gondolaKeepWinchRoom: { path: GONDOLA_ART.winch, job: 83717, image: 289613 },
  gondolaKeepWeathercock: {
    path: GONDOLA_ART.weathercock,
    job: 83718,
    image: 289614,
  },
  gondolaKeepGondola: { path: GONDOLA_ART.gondola, job: 83719, image: 289615 },
  gondolaKeepWindmillBlade: {
    path: GONDOLA_ART.blade,
    job: 83720,
    image: 289616,
  },
})
assert.equal(new Set(Object.values(GONDOLA_ART)).size, 5)
for (const [key, candidate] of Object.entries(GONDOLA_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  assert.ok(candidate.path.includes('/props/gondola-keep-'))
  // Unloaded art always falls back to the code-drawn keep.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
for (const path of [
  GONDOLA_ART.weathercock,
  GONDOLA_ART.gondola,
  GONDOLA_ART.blade,
])
  assert.equal(plumberSpritePocketArea(path), 1)
assert.equal(plumberSpritePocketArea(GONDOLA_ART.winch), 0)
assert.equal(plumberSpriteKeyTolerance(GONDOLA_ART.weathercock), 130)
assert.equal(plumberSpriteKeyTolerance(GONDOLA_ART.gondola), 80)
assert.equal(plumberSpriteKeyTolerance(GONDOLA_ART.blade), 100)
assert.equal(plumberSpriteKeyTolerance(GONDOLA_ART.sky), 46)
assert.equal(gondolaArt(GONDOLA_CODE), GONDOLA_ART)
assert.equal(gondolaArt('5-rod'), null)
assert.equal(gondolaBackdropArt(GONDOLA_CODE), GONDOLA_ART.sky)
assert.equal(gondolaBackdropArt('5-2'), null)
{
  assert.equal(GONDOLA_KEEP.code, GONDOLA_CODE)
  const rows = GONDOLA_KEEP.rows
  // The winch room plate fills exactly the room's open interior.
  const { winch, floor } = GONDOLA
  const slot = gondolaWinchBackdrop()
  assert.equal(slot.x, (winch.from + 1) * TILE)
  assert.equal(slot.x + slot.w, winch.wall * TILE)
  assert.equal(slot.y, (winch.ceiling + 1) * TILE)
  assert.equal(slot.y + slot.h, floor * TILE)
  assert.equal(rows[winch.ceiling]![winch.from + 1], 'B')
  assert.equal(rows[winch.ceiling + 1]![winch.from + 1], '.')
  assert.equal(rows[winch.ceiling]![winch.wall], 'B')
  // The crop keeps the slot's aspect and sits low on the drum and gears.
  const crop = gondolaWinchCrop(1344, 768, slot.w, slot.h)
  assert.ok(Math.abs(crop.sw / crop.sh - slot.w / slot.h) < 1e-9)
  assert.ok(crop.sy + crop.sh <= 768 + 1e-9)
  assert.ok(
    Math.abs(
      crop.sy -
        (768 - coverCrop(1344, 768, slot.w, slot.h).sh) * GONDOLA_WINCH_FOCUS,
    ) < 1e-9,
  )
  // The painted Weathercock: its pole on the pivot, the foot in the plate.
  const cock = gondolaWeathercockSprite(368 / 420)
  assert.equal(cock.h, GONDOLA_WEATHERCOCK.height)
  assert.ok(Math.abs(cock.x + GONDOLA_WEATHERCOCK.pole * cock.w) < 1e-9)
  assert.ok(cock.y < 0 && cock.y + cock.h > 0)
  // The painted gondola's rim is the car's deck; the rope meets the pulley.
  const car = { x: 98 * TILE, y: floor * TILE, w: 3 * TILE }
  const basket = gondolaBasketSprite(car, 451 / 253)
  assert.equal(basket.w, car.w)
  assert.ok(Math.abs(basket.y + GONDOLA_BASKET.rim * basket.h - car.y) < 1e-9)
  assert.ok(
    Math.abs(
      car.y - basket.rope - (basket.y + GONDOLA_BASKET.pulley * basket.h),
    ) < 1e-9,
  )
  // The rope stays under the rooms' bulkhead lintels (row 16).
  assert.ok(car.y - basket.rope > 16 * TILE)
  assert.ok(GONDOLA_BLADE_SPAR > 0.5 && GONDOLA_BLADE_SPAR < 1)
}

// Lightning Rod Run (stage 5-rod): five reviewed keepers, opt-in delivery.
assert.deepEqual(ROD_RUN_DELIVERY_CANDIDATES, {
  rodRunStormSky: { path: ROD_RUN_ART.sky, job: 83706, image: 289533 },
  rodRunCoilRoom: { path: ROD_RUN_ART.coil, job: 83707, image: 289534 },
  rodRunLightningRod: { path: ROD_RUN_ART.rod, job: 83708, image: 289535 },
  rodRunTransformer: {
    path: ROD_RUN_ART.transformer,
    job: 83709,
    image: 289536,
  },
  rodRunStormGirder: { path: ROD_RUN_ART.girder, job: 83710, image: 289537 },
})
assert.equal(new Set(Object.values(ROD_RUN_ART)).size, 5)
for (const [key, candidate] of Object.entries(ROD_RUN_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn towers.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// The girder's lattice diamonds are enclosed keyed pockets; the rod's glow,
// the transformer's outline and the diamonds key wider for their fringes.
assert.equal(plumberSpritePocketArea(ROD_RUN_ART.girder), 1)
assert.equal(plumberSpritePocketArea(ROD_RUN_ART.rod), 0)
assert.equal(plumberSpritePocketArea(ROD_RUN_ART.transformer), 0)
assert.equal(plumberSpriteKeyTolerance(ROD_RUN_ART.rod), 110)
assert.equal(plumberSpriteKeyTolerance(ROD_RUN_ART.transformer), 120)
assert.equal(plumberSpriteKeyTolerance(ROD_RUN_ART.girder), 120)
assert.equal(rodRunArt(ROD_RUN_CODE), ROD_RUN_ART)
assert.equal(rodRunArt('5-airship'), null)
assert.equal(rodRunBackdropArt(ROD_RUN_CODE), ROD_RUN_ART.sky)
assert.equal(rodRunBackdropArt('5-4'), null)
{
  assert.equal(LIGHTNING_ROD_RUN.code, ROD_RUN_CODE)
  const rows = LIGHTNING_ROD_RUN.rows
  // The coil room plate fills exactly the room's open interior.
  const { coil, landing, girders } = ROD_RUN
  const slot = rodRunCoilBackdrop()
  assert.equal(slot.x, (coil.left + 1) * TILE)
  assert.equal(slot.x + slot.w, (coil.left + coil.width - 1) * TILE)
  assert.equal(slot.y, (coil.top + 1) * TILE)
  assert.equal(slot.y + slot.h, coil.floor * TILE)
  assert.equal(rows[coil.top]![coil.left + 1], 'B')
  assert.equal(rows[coil.floor - 1]![coil.left], 'B')
  assert.equal(rows[coil.floor]![coil.exit], 'E')
  // The crop stays inside the render's painted band at the slot's aspect.
  const crop = rodRunCoilCrop(1344, 768, slot.w, slot.h)
  const band = ROD_RUN_COIL_BAND
  assert.ok(crop.sx >= 1344 * band.left - 1e-9)
  assert.ok(crop.sx + crop.sw <= 1344 * band.right + 1e-9)
  assert.ok(crop.sy >= 768 * band.top - 1e-9)
  assert.ok(crop.sy + crop.sh <= 768 * band.bottom + 1e-9)
  assert.ok(Math.abs(crop.sw / crop.sh - slot.w / slot.h) < 1e-9)
  // The painted rod's cone sits on the code-drawn tip, 38 px over its floor.
  assert.ok(ROD_RUN_ROD_HEIGHT > 38 && ROD_RUN_ROD_HEIGHT < 44)
  // The transformer stands on the landing between the tower wall and the
  // checkpoint flag.
  const [lower] = ROD_RUN.towers
  const box = rodRunTransformerSprite(243 / 267)
  assert.equal(box.y + box.h, landing.row * TILE)
  assert.ok(box.x >= (lower.east + 1) * TILE)
  assert.ok(box.x + box.w <= landing.checkpoint * TILE)
  for (let col = Math.floor(box.x / TILE); col * TILE < box.x + box.w; col++)
    assert.equal(rows[landing.row]![col], 'B')
  // The painted girders cover exactly the gallery's girder tiles, one tile
  // tall on the landing row; short girders keep both riveted end plates.
  for (let col = 0; col < LIGHTNING_ROD_RUN.rows[0]!.length; col++) {
    const girder = girders.some((g) => col >= g.from && col <= g.to)
    assert.equal(isRodRunGirderCell(col, landing.row), girder)
    if (girder) assert.equal(rows[landing.row]![col], 'B')
  }
  assert.equal(isRodRunGirderCell(girders[0]!.from, landing.row - 1), false)
  const draws = rodRunGirderDraws(256, 28)
  for (const girder of girders) {
    const left = girder.from * TILE
    const right = (girder.to + 1) * TILE
    const mine = draws.filter((d) => d.x >= left && d.x < right)
    assert.ok(mine.length >= 1)
    assert.equal(Math.min(...mine.map((d) => d.x)), left)
    assert.equal(Math.max(...mine.map((d) => d.x + d.w)), right)
    assert.equal(Math.min(...mine.map((d) => d.sx)), 0)
    assert.ok(Math.abs(Math.max(...mine.map((d) => d.sx + d.sw)) - 256) < 1e-9)
    for (const d of mine) {
      assert.equal(d.y, landing.row * TILE)
      assert.equal(d.h, TILE)
    }
  }
}

// Big Top Rigging (stage 4-rigging): five reviewed keepers, opt-in delivery.
assert.deepEqual(RIGGING_DELIVERY_CANDIDATES, {
  riggingBigTopInterior: { path: RIGGING_ART.tent, job: 83661, image: 289485 },
  riggingTentPoleInterior: {
    path: RIGGING_ART.pole,
    job: 83662,
    image: 289486,
  },
  riggingTrapezeBar: { path: RIGGING_ART.trapeze, job: 83663, image: 289487 },
  riggingTrampolineDrum: { path: RIGGING_ART.drum, job: 83664, image: 289489 },
  riggingCollapseCanvas: {
    path: RIGGING_ART.canvas,
    job: 83665,
    image: 289490,
  },
})
assert.equal(new Set(Object.values(RIGGING_ART)).size, 5)
for (const [key, candidate] of Object.entries(RIGGING_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn rigging.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// The trapeze bar's brass rope rings enclose keyed pockets.
assert.equal(plumberSpritePocketArea(RIGGING_ART.trapeze), 12)
assert.equal(plumberSpritePocketArea(RIGGING_ART.drum), 0)
assert.equal(plumberSpritePocketArea(RIGGING_ART.canvas), 1)
assert.equal(riggingArt(RIGGING_CODE), RIGGING_ART)
assert.equal(riggingArt(MIRROR_HALL_CODE), null)
{
  assert.equal(BIG_TOP_RIGGING.code, RIGGING_CODE)
  const rows = BIG_TOP_RIGGING.rows
  // The tent plate spans the five opening tiers above the sawdust floor.
  const tent = riggingTentBackdrop()
  assert.equal(tent.x, RIGGING_TIERS[0]!.from * TILE)
  assert.equal(tent.x + tent.w, (RIGGING_TIERS.at(-1)!.to + 1) * TILE)
  assert.equal(tent.y + tent.h, RIGGING_TIERS[0]!.floor * TILE)
  // The pole plate fills exactly the hollow pole's open shaft.
  const pole = riggingPoleBackdrop()
  assert.equal(pole.x, (RIGGING_POLE.start + 1) * TILE)
  assert.equal(
    pole.x + pole.w,
    (RIGGING_POLE.start + RIGGING_POLE.width - 1) * TILE,
  )
  assert.equal(pole.y, (RIGGING_POLE.top + 1) * TILE)
  assert.equal(pole.y + pole.h, RIGGING_POLE.floor * TILE)
  assert.equal(rows[RIGGING_POLE.top]![RIGGING_POLE.start + 1], 'B')
  assert.equal(rows[RIGGING_POLE.floor - 1]![RIGGING_POLE.start], 'B')
  assert.equal(rows[RIGGING_POLE.floor - 1]![RIGGING_POLE.start + 1], '.')
  assert.equal(tent.x + tent.w, RIGGING_POLE.start * TILE)
}

// The Becalmed Inn (stage 5-h): five reviewed keepers, opt-in delivery.
assert.deepEqual(INN_DELIVERY_CANDIDATES, {
  becalmedInnInterior: { path: INN_ART.interior, job: 83675, image: 289505 },
  becalmedInnBellTower: { path: INN_ART.tower, job: 83676, image: 289506 },
  becalmedInnWeathervane: { path: INN_ART.vane, job: 83677, image: 289507 },
  becalmedInnOpenWindow: { path: INN_ART.window, job: 83678, image: 289508 },
  becalmedInnFlyingFurniture: {
    path: INN_ART.furniture,
    job: 83679,
    image: 289509,
  },
})
assert.equal(new Set(Object.values(INN_ART)).size, 5)
for (const [key, candidate] of Object.entries(INN_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn inn.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// The window's pane, the chair's ladder back and the vane's tail seal pockets.
assert.equal(plumberSpritePocketArea(INN_ART.window), 12)
assert.equal(plumberSpritePocketArea(INN_ART.furniture), 12)
assert.equal(plumberSpritePocketArea(INN_ART.vane), 1)
assert.equal(plumberSpritePocketArea(INN_ART.interior), 0)
// Only the haloed props key wider; every other sprite keeps the default.
for (const path of [INN_ART.window, INN_ART.vane, INN_ART.furniture])
  assert.equal(plumberSpriteKeyTolerance(path), 110)
assert.equal(plumberSpriteKeyTolerance(INN_ART.tower), 46)
assert.equal(plumberSpriteKeyTolerance(RIGGING_ART.trapeze), 46)
assert.equal(innArt(BECALMED_INN_NODE_ID), INN_ART)
assert.equal(innArt(RIGGING_CODE), null)
assert.equal(innBackdropArt(BECALMED_INN_NODE_ID), INN_ART.interior)
assert.equal(innBackdropArt('5-3'), null)
// The letterboxed dining room draws from its painted band only.
assert.deepEqual(innBackdropBand(BECALMED_INN_NODE_ID), INN_INTERIOR_BAND)
assert.equal(innBackdropBand(RIGGING_CODE), null)
assert.ok(INN_INTERIOR_BAND.top > 0.1 && INN_INTERIOR_BAND.top < 0.2)
assert.ok(INN_INTERIOR_BAND.bottom > 0.75 && INN_INTERIOR_BAND.bottom < 0.85)
{
  assert.equal(BECALMED_INN.code, BECALMED_INN_NODE_ID)
  const rows = BECALMED_INN.rows
  // The tower plate fills exactly the bell tower's open room.
  const { tower } = INN
  const slot = innTowerBackdrop()
  assert.equal(slot.x, (tower.left + 1) * TILE)
  assert.equal(slot.x + slot.w, (tower.left + tower.width - 1) * TILE)
  assert.equal(slot.y, (tower.top + 1) * TILE)
  assert.equal(slot.y + slot.h, tower.floor * TILE)
  assert.equal(rows[tower.top]![tower.left + 1], 'B')
  assert.equal(rows[tower.floor - 1]![tower.left], 'B')
  assert.equal(rows[tower.floor]![tower.exit], 'E')
  // The open window's pane is centred on the two-tile window.
  const art = innWindowSprite(160, 176, 471 / 534)
  assert.ok(Math.abs(art.pane.w - INN_WINDOW_PANE_WIDTH) < 1e-9)
  assert.ok(Math.abs(art.pane.x + art.pane.w / 2 - (160 + TILE)) < 1e-9)
  assert.ok(Math.abs(art.pane.y + art.pane.h / 2 - (176 + TILE)) < 1e-9)
  assert.ok(INN_WINDOW_PANE.left < INN_WINDOW_PANE.right)
  assert.ok(INN_VANE_PIVOT.x > 0.4 && INN_VANE_PIVOT.x < 0.6)
  // The furniture sheet's three pieces do not overlap, left to right, and
  // each piece's standing surface lands on its flying deck's top.
  const { chair, table, dresser } = INN_FURNITURE_PIECES
  assert.ok(chair.right < table.left && table.right < dresser.left)
  const sheet = { width: 256, height: 93 }
  const flying = BECALMED_INN.wildwater!.stormIndoors!.furniture
  assert.deepEqual(
    flying.map((piece) => piece.kind),
    ['chair', 'table', 'dresser'],
  )
  for (const piece of flying) {
    const deck = { x: 320, y: 200, w: piece.w * TILE }
    const sprite = innFurnitureSprite(piece.kind, deck, sheet)
    const stand = INN_FURNITURE_PIECES[piece.kind].stand
    assert.ok(Math.abs(sprite.y + stand * sprite.h - deck.y) < 1e-9)
    assert.equal(sprite.x, deck.x)
    assert.equal(sprite.w, deck.w)
    assert.ok(sprite.sx >= 0 && sprite.sx + sprite.sw <= sheet.width + 1e-9)
  }
}

// Calliope Keep (stage 4-f): four reviewed keepers, opt-in delivery.
assert.deepEqual(CALLIOPE_DELIVERY_CANDIDATES, {
  calliopeOrganLoft: { path: CALLIOPE_ART.loft, job: 83680, image: 289510 },
  calliopeBellowsRoom: {
    path: CALLIOPE_ART.bellows,
    job: 83681,
    image: 289511,
  },
  calliopeOrganFront: { path: CALLIOPE_ART.organ, job: 83682, image: 289512 },
  calliopeBeatPiston: { path: CALLIOPE_ART.piston, job: 83683, image: 289513 },
})
assert.equal(new Set(Object.values(CALLIOPE_ART)).size, 4)
for (const [key, candidate] of Object.entries(CALLIOPE_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn keep.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
assert.equal(plumberSpritePocketArea(CALLIOPE_ART.organ), 12)
assert.equal(plumberSpritePocketArea(CALLIOPE_ART.piston), 12)
assert.equal(plumberSpritePocketArea(CALLIOPE_ART.loft), 0)
assert.equal(calliopeArt(CALLIOPE_CODE), CALLIOPE_ART)
assert.equal(calliopeArt(RIGGING_CODE), null)
assert.equal(calliopeBackdropArt(CALLIOPE_CODE), CALLIOPE_ART.loft)
assert.equal(calliopeBackdropArt('4-1'), null)
{
  assert.equal(CALLIOPE_KEEP.code, CALLIOPE_CODE)
  const rows = CALLIOPE_KEEP.rows
  // Each pipe-room plate fills exactly its room's open interior.
  const rooms = [CALLIOPE_BELLOWS, CALLIOPE_OFFBEAT]
  const slots = calliopeRoomBackdrops()
  assert.equal(slots.length, rooms.length)
  for (const [index, room] of rooms.entries()) {
    const slot = slots[index]!
    assert.equal(slot.x, (room.start + 1) * TILE)
    assert.equal(slot.x + slot.w, (room.start + room.width - 1) * TILE)
    assert.equal(slot.y, (room.top + 1) * TILE)
    assert.equal(slot.y + slot.h, room.floor * TILE)
    assert.equal(rows[room.top]![room.start + 1], 'B')
    assert.equal(rows[room.floor - 1]![room.start], 'B')
    assert.equal(rows[room.floor]![room.exit], 'E')
  }
  // The organ stands on the boss floor, centred on The Calliope.
  const organ = calliopeOrganSprite(400, 320, 1.61)
  assert.equal(organ.y + organ.h, 320)
  assert.equal(organ.h, CALLIOPE_ORGAN_HEIGHT)
  assert.ok(Math.abs(organ.x + organ.w / 2 - 400) < 1e-9)
  // Pipes run left (shortest) to right (tallest), inside the sprite.
  for (const [i, pipe] of CALLIOPE_ORGAN_PIPES.entries()) {
    assert.ok(pipe.left < pipe.right && pipe.right <= 1)
    assert.ok(pipe.top < CALLIOPE_ORGAN_PIPE_BOTTOM)
    if (i) assert.ok(pipe.top < CALLIOPE_ORGAN_PIPES[i - 1]!.top)
  }
  // The painted piston's striped deck is the platform's standing line and width.
  const platform = { x: 100, y: 200, w: TILE * 3 }
  const piston = calliopePistonSprite(platform, 0.4)
  assert.ok(
    Math.abs(piston.y + CALLIOPE_PISTON_DECK.top * piston.h - platform.y) <
      1e-9,
  )
  assert.equal(piston.x, platform.x)
  assert.equal(piston.w, platform.w)
}

// Clocktop Big Wheel (stage 4-4): four reviewed keepers, opt-in delivery.
assert.deepEqual(CLOCKTOP_DELIVERY_CANDIDATES, {
  clocktopWheelInterior: {
    path: CLOCKTOP_ART.interior,
    job: 83689,
    image: 289519,
  },
  clocktopClockworkGallery: {
    path: CLOCKTOP_ART.gallery,
    job: 83690,
    image: 289520,
  },
  clocktopGondola: { path: CLOCKTOP_ART.gondola, job: 83691, image: 289521 },
  clocktopClockFace: { path: CLOCKTOP_ART.face, job: 83692, image: 289522 },
})
assert.equal(new Set(Object.values(CLOCKTOP_ART)).size, 4)
for (const [key, candidate] of Object.entries(CLOCKTOP_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn castle.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// The gondola and face open to the border everywhere and key a little wider.
assert.equal(plumberSpritePocketArea(CLOCKTOP_ART.gondola), 0)
assert.equal(plumberSpritePocketArea(CLOCKTOP_ART.face), 0)
assert.equal(plumberSpriteKeyTolerance(CLOCKTOP_ART.gondola), 80)
assert.equal(plumberSpriteKeyTolerance(CLOCKTOP_ART.face), 80)
assert.equal(plumberSpriteKeyTolerance(CLOCKTOP_ART.interior), 46)
assert.equal(clocktopArt(CLOCKTOP_CODE), CLOCKTOP_ART)
assert.equal(clocktopArt(CALLIOPE_CODE), null)
assert.equal(clocktopBackdropArt(CLOCKTOP_CODE), CLOCKTOP_ART.interior)
assert.equal(clocktopBackdropArt('4-1'), null)
{
  const stage = WORLD_FOUR.find((def) => def.code === CLOCKTOP_CODE)!
  assert.equal(stage.name, 'Clocktop Big Wheel')
  assert.equal(stage.clockWheel, CLOCKTOP_WHEEL)
  // The gallery source band sits inside the render's dark letterbox bars.
  assert.ok(CLOCKTOP_GALLERY_BAND.top > 0.1 && CLOCKTOP_GALLERY_BAND.top < 0.12)
  assert.ok(
    CLOCKTOP_GALLERY_BAND.bottom > 0.88 && CLOCKTOP_GALLERY_BAND.bottom < 0.91,
  )
  // One gallery plate per bay, tiling both galleries and skipping the wheel.
  const slots = clocktopGalleryBackdrops(stage.rows.length)
  const bays = CLOCKTOP_LOWER_BAYS.length + CLOCKTOP_UPPER_BAYS.length
  assert.equal(slots.length, bays)
  const lowerEnd =
    CLOCKTOP_SPLICE + CLOCKTOP_LOWER_BAYS.length * CLOCKTOP_BAY_WIDTH
  assert.equal(lowerEnd, CLOCKTOP_WHEEL.insert)
  for (const [index, slot] of slots.entries()) {
    assert.equal(slot.w, CLOCKTOP_BAY_WIDTH * TILE)
    assert.equal(slot.y, 0)
    assert.equal(slot.h, stage.rows.length * TILE)
    assert.equal(slot.flip, index % 2 === 1)
    const col = slot.x / TILE
    assert.ok(
      col + CLOCKTOP_BAY_WIDTH <= CLOCKTOP_WHEEL.insert ||
        col >= CLOCKTOP_WHEEL.insert + CLOCKTOP_WHEEL.width,
    )
    if (index) assert.ok(slot.x >= slots[index - 1]!.x + slots[index - 1]!.w)
    // Each bay is a gallery bay: solid floor at row 21 under its first cell.
    assert.equal(stage.rows[21]![col], '#')
  }
  assert.equal(slots[0]!.x, CLOCKTOP_SPLICE * TILE)
  assert.equal(
    slots.at(-1)!.x + slots.at(-1)!.w,
    (CLOCKTOP_WHEEL.insert +
      CLOCKTOP_WHEEL.width +
      CLOCKTOP_UPPER_BAYS.length * CLOCKTOP_BAY_WIDTH) *
      TILE,
  )
  // The painted cup's rim is the gondola's standing line and width.
  const deck = { x: 100, y: 200, w: TILE * 3 }
  const gondola = clocktopGondolaSprite(deck, 1.64)
  assert.ok(
    Math.abs(gondola.y + CLOCKTOP_GONDOLA_RIM.top * gondola.h - deck.y) < 1e-9,
  )
  assert.equal(gondola.x, deck.x)
  assert.equal(gondola.w, deck.w)
  assert.ok(CLOCKTOP_GONDOLA_RIM.top > 0.4 && CLOCKTOP_GONDOLA_RIM.top < 0.5)
  // The dial centres on the wheel hub, inside the gondolas' orbit.
  const face = clocktopFaceSprite(1.15)
  const hubX = (CLOCKTOP_WHEEL.col + 0.5) * TILE
  const hubY = CLOCKTOP_WHEEL.row * TILE
  assert.ok(Math.abs(face.x + CLOCKTOP_FACE_HUB.x * face.w - hubX) < 1e-9)
  assert.ok(Math.abs(face.y + CLOCKTOP_FACE_HUB.y * face.h - hubY) < 1e-9)
  assert.equal(face.w, CLOCKTOP_FACE_WIDTH)
  assert.ok(face.w / 2 < CLOCKTOP_WHEEL.radiusX * TILE)
}

// Ropeway Home (stage 5-ropeway): four reviewed keepers, opt-in delivery.
assert.deepEqual(ROPEWAY_DELIVERY_CANDIDATES, {
  ropewayCliffHomes: { path: ROPEWAY_ART.cliff, job: 83666, image: 289491 },
  ropewayHomeInterior: {
    path: ROPEWAY_ART.interior,
    job: 83667,
    image: 289492,
  },
  ropewayCableCar: { path: ROPEWAY_ART.car, job: 83668, image: 289493 },
  ropewayCableStation: { path: ROPEWAY_ART.station, job: 83669, image: 289494 },
})
assert.equal(new Set(Object.values(ROPEWAY_ART)).size, 4)
for (const [key, candidate] of Object.entries(ROPEWAY_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn ropeway.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// The car's hanger arm and the booth's windows enclose keyed pockets.
assert.equal(plumberSpritePocketArea(ROPEWAY_ART.car), 12)
assert.equal(plumberSpritePocketArea(ROPEWAY_ART.station), 12)
assert.equal(plumberSpritePocketArea(ROPEWAY_ART.cliff), 0)
assert.equal(ropewayArt(ROPEWAY_CODE), ROPEWAY_ART)
assert.equal(ropewayArt(MIRROR_HALL_CODE), null)
assert.equal(ropewayBackdropArt(ROPEWAY_CODE), ROPEWAY_ART.cliff)
assert.equal(ropewayBackdropArt('5-1'), null)
{
  assert.equal(ROPEWAY_HOME.code, ROPEWAY_CODE)
  const rows = ROPEWAY_HOME.rows
  // Each room plate fills exactly its room's open interior.
  const rooms = ropewayRoomBackdrops()
  assert.equal(rooms.length, ROPEWAY.rooms.length)
  for (const [index, room] of ROPEWAY.rooms.entries()) {
    const slot = rooms[index]!
    assert.equal(slot.x, (room.left + 1) * TILE)
    assert.equal(slot.x + slot.w, (room.left + room.width - 1) * TILE)
    assert.equal(slot.y, (room.top + 1) * TILE)
    assert.equal(slot.y + slot.h, room.floor * TILE)
    assert.equal(rows[room.top]![room.left + 1], 'B')
    assert.equal(rows[room.floor - 1]![room.left], 'B')
    assert.equal(rows[room.floor]![room.exit], 'E')
  }
  // The booth stands on the station deck, inside its span.
  const booth = ropewayStationBooth(0.55)
  const { station } = ROPEWAY
  assert.equal(booth.w, ROPEWAY_STATION_BOOTH_COLS * TILE)
  assert.equal(booth.y + booth.h, station.row * TILE)
  assert.ok(booth.x >= station.from * TILE)
  assert.ok(booth.x + booth.w <= (station.to + 1) * TILE)
  assert.ok(booth.h > 0 && booth.h <= TILE * 6)
  for (let col = station.from; col <= station.to; col++)
    assert.ok('#=D'.includes(rows[station.row]![col]!))
  // The painted car's roof plate is the platform's standing line and width.
  const platform = { x: 100, y: 200, w: TILE * 3 }
  const car = ropewayCarSprite(platform, 1.45)
  assert.equal(car.y + ROPEWAY_CAR_ROOF.top * car.h, platform.y)
  assert.ok(Math.abs(car.w * ROPEWAY_CAR_ROOF.width - platform.w) < 1e-9)
  assert.equal(car.x + car.w / 2, platform.x + platform.w / 2)
}

// Windmill Platform (stage 5-windmill): five reviewed keepers, opt-in delivery.
assert.deepEqual(WINDMILL_DELIVERY_CANDIDATES, {
  windmillCountryBackdrop: {
    path: WINDMILL_ART.country,
    job: 83684,
    image: 289514,
  },
  windmillGearRoomInterior: {
    path: WINDMILL_ART.gearRoom,
    job: 83685,
    image: 289515,
  },
  windmillTower: { path: WINDMILL_ART.tower, job: 83686, image: 289516 },
  windmillSail: { path: WINDMILL_ART.sail, job: 83687, image: 289517 },
  cloudIsland: { path: WINDMILL_ART.cloud, job: 83688, image: 289518 },
})
assert.equal(new Set(Object.values(WINDMILL_ART)).size, 5)
for (const [key, candidate] of Object.entries(WINDMILL_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn windmills.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// The tower's balcony rail and the sail's lattice enclose tiny keyed gaps.
assert.equal(plumberSpritePocketArea(WINDMILL_ART.tower), 1)
assert.equal(plumberSpritePocketArea(WINDMILL_ART.sail), 1)
assert.equal(plumberSpritePocketArea(WINDMILL_ART.cloud), 0)
// Their purple outline halos key further out; everything else keeps 46.
assert.equal(plumberSpriteKeyTolerance(WINDMILL_ART.tower), 100)
assert.equal(plumberSpriteKeyTolerance(WINDMILL_ART.sail), 100)
assert.equal(plumberSpriteKeyTolerance(WINDMILL_ART.cloud), 80)
assert.equal(plumberSpriteKeyTolerance(WINDMILL_ART.country), 46)
assert.equal(plumberSpriteKeyTolerance(ROPEWAY_ART.car), 46)
assert.equal(windmillArt(WINDMILL_CODE), WINDMILL_ART)
assert.equal(windmillArt(ROPEWAY_CODE), null)
assert.equal(windmillBackdropArt(WINDMILL_CODE), WINDMILL_ART.country)
assert.equal(windmillBackdropArt('5-2'), null)
{
  assert.equal(WINDMILL_PLATFORM.code, WINDMILL_CODE)
  const rows = WINDMILL_PLATFORM.rows
  // Each room plate fills exactly its room's open interior.
  const rooms = windmillRoomBackdrops()
  assert.equal(rooms.length, WINDMILL.rooms.length)
  for (const [index, room] of WINDMILL.rooms.entries()) {
    const slot = rooms[index]!
    assert.equal(slot.x, (room.left + 1) * TILE)
    assert.equal(slot.x + slot.w, (room.left + room.width - 1) * TILE)
    assert.equal(slot.y, (room.top + 1) * TILE)
    assert.equal(slot.y + slot.h, room.floor * TILE)
    assert.equal(rows[room.top]![room.left + 1], 'B')
    assert.equal(rows[room.floor]![room.exit], 'E')
  }
  // The tower's stone base spans the tile tower on the floor, under the hub.
  const { tower, sails, floor, cloud } = WINDMILL
  const body = windmillTowerSprite(2.49)
  assert.ok(
    Math.abs(
      body.w * WINDMILL_TOWER_BASE - (tower.to - tower.from + 1) * TILE,
    ) < 1e-9,
  )
  assert.equal(body.y + body.h, floor * TILE)
  assert.equal(body.x + body.w / 2, sails.col * TILE)
  assert.ok(body.y < sails.row * TILE)
  // The cloud island's flat top is the cloud ledge's standing line.
  const island = windmillCloudSprite(0.35)
  assert.ok(
    Math.abs(island.y + WINDMILL_CLOUD_TOP * island.h - cloud.row * TILE) <
      1e-9,
  )
  assert.equal(island.x, cloud.from * TILE)
  assert.equal(island.w, (cloud.to - cloud.from + 1) * TILE)
  for (let col = cloud.from; col <= cloud.to; col++)
    assert.equal(rows[cloud.row]![col], '=')
}

// Thunder Station (stage 5-4, map node 5-castle): five reviewed keepers.
assert.deepEqual(THUNDER_DELIVERY_CANDIDATES, {
  thunderStationStormSky: { path: THUNDER_ART.sky, job: 83701, image: 289527 },
  thunderSignalHouseInterior: {
    path: THUNDER_ART.house,
    job: 83702,
    image: 289528,
  },
  thunderStormMast: { path: THUNDER_ART.mast, job: 83704, image: 289530 },
  thunderStormGauge: { path: THUNDER_ART.gauge, job: 83705, image: 289531 },
})
assert.equal(new Set(Object.values(THUNDER_ART)).size, 4)
for (const [key, candidate] of Object.entries(THUNDER_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  assert.equal(
    (PLUMBER_DELIVERY_ART as Record<string, unknown>)[key],
    candidate,
  )
  // Unloaded art always falls back to the code-drawn station.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// Admiral Gust keeps the game's established boss stills (idle and tell),
// authored facing right like the other world bosses; no Thunder slot
// replaces them, so his look matches the map, intros and cast.
assert.ok(
  !(Object.values(THUNDER_ART) as string[]).includes(
    PLUMBER_ART.boss('admiral-gust', 'idle'),
  ),
)
assert.equal(bossStillFlipX('Admiral Gust', -1), true)
assert.equal(bossStillFlipX('Admiral Gust', 1), false)
assert.equal(
  plumberSpriteKeyTolerance(PLUMBER_ART.boss('admiral-gust', 'idle')),
  46,
)
// Lattice and handwheel pockets key out; the haloed sprites key wider.
for (const path of [THUNDER_ART.mast, THUNDER_ART.gauge])
  assert.equal(plumberSpritePocketArea(path), 1)
assert.equal(plumberSpritePocketArea(THUNDER_ART.house), 0)
assert.equal(plumberSpriteKeyTolerance(THUNDER_ART.mast), 140)
assert.equal(plumberSpriteKeyTolerance(THUNDER_ART.gauge), 80)
assert.equal(plumberSpriteKeyTolerance(THUNDER_ART.sky), 46)
assert.equal(thunderArt(THUNDER_CODE), THUNDER_ART)
assert.equal(thunderArt('5-rod'), null)
assert.equal(thunderArt(AIRSHIP_CODE), null)
// The storm sky fades in over the approach's last columns and holds after.
assert.equal(
  thunderSkyFade(THUNDER_CODE, THUNDER_SPLICE - THUNDER_SKY_FADE),
  null,
)
assert.equal(thunderSkyFade(THUNDER_CODE, 10), null)
assert.deepEqual(thunderSkyFade(THUNDER_CODE, THUNDER_SPLICE), {
  over: THUNDER_ART.sky,
  alpha: 1,
})
assert.equal(thunderSkyFade(THUNDER_CODE, THUNDER_SPLICE - 8)!.alpha, 0.5)
assert.equal(thunderSkyFade(THUNDER_CODE, THUNDER_SPLICE + 300)!.alpha, 1)
assert.equal(thunderSkyFade('5-rod', THUNDER_SPLICE + 10), null)
{
  const station = WORLD_FIVE.find((stage) => stage.code === THUNDER_CODE)!
  assert.equal(station.name, 'Thunder Station')
  assert.deepEqual(station.wildwater!.tap, THUNDER_EYE.tap)
  const rows = station.rows
  const { walls, roof, mast, gear } = THUNDER_HOUSE
  // The interior plate fills the open room between the inner walls.
  const slot = thunderHouseBackdrop()
  assert.equal(slot.x, (walls[1]! + 1) * TILE)
  assert.equal(slot.x + slot.w, walls[2]! * TILE)
  assert.equal(slot.y, (roof.row + 1) * TILE)
  assert.equal(slot.y + slot.h, 21 * TILE)
  assert.equal(rows[roof.row]![walls[1]! + 1], 'B')
  assert.equal(rows[roof.row + 1]![walls[1]!], 'B')
  assert.equal(rows[roof.row + 1]![walls[2]!], 'B')
  assert.equal(rows[21]![walls[1]! + 1], '#')
  for (let row = roof.row + 1; row < 21; row++)
    for (let col = walls[1]! + 1; col < walls[2]!; col++)
      assert.ok('.oK'.includes(rows[row]![col]!), `room cell ${col},${row}`)
  // The taller render crops low enough to keep its lever frame, never past.
  const crop = thunderHouseCrop(1344, 768, slot.w, slot.h)
  assert.ok(Math.abs(crop.sw / crop.sh - slot.w / slot.h) < 1e-9)
  assert.ok(crop.sy > (768 - crop.sh) / 2 && crop.sy + crop.sh <= 768)
  assert.ok(THUNDER_HOUSE_FOCUS > 0.5 && THUNDER_HOUSE_FOCUS < 1)
  // The mast stands on the roof, centred on the ladder: its foot is hidden
  // in the roof row and its tip reaches the top of the stage.
  assert.equal(rows[mast.top]![mast.col], '|')
  assert.equal(rows[roof.row - 1]![mast.col], '|')
  assert.equal(rows[gear.row]![gear.col], '*')
  const art = thunderMastSprite(22 / 125)
  assert.ok(Math.abs(art.x + art.w / 2 - (mast.col + 0.5) * TILE) < 1e-9)
  assert.equal(art.y, THUNDER_MAST_TIP)
  assert.ok(
    art.y + art.h > roof.row * TILE && art.y + art.h < (roof.row + 1) * TILE,
  )
  // The storm gauge on the tap's floor stands taller than the plain valve.
  assert.equal(rows[THUNDER_EYE.tap.row]![THUNDER_EYE.tap.col], '#')
  assert.equal(rows[THUNDER_EYE.tap.row - 1]![THUNDER_EYE.tap.col], '.')
  assert.ok(THUNDER_GAUGE_HEIGHT > 24 && THUNDER_GAUGE_HEIGHT < 3 * TILE)
}

// Airship Sorting Yard (stage 5-airship): five reviewed keepers, opt-in delivery.
assert.deepEqual(AIRSHIP_DELIVERY_CANDIDATES, {
  airshipYardSky: { path: AIRSHIP_ART.sky, job: 83670, image: 289497 },
  airshipCargoHold: { path: AIRSHIP_ART.hold, job: 83671, image: 289498 },
  airshipSortingCrate: { path: AIRSHIP_ART.crate, job: 83672, image: 289499 },
  airshipGearParcel: { path: AIRSHIP_ART.parcel, job: 83673, image: 289500 },
  airshipCraneHook: { path: AIRSHIP_ART.hook, job: 83674, image: 289501 },
})
assert.equal(new Set(Object.values(AIRSHIP_ART)).size, 5)
for (const [key, candidate] of Object.entries(AIRSHIP_DELIVERY_CANDIDATES)) {
  assert.ok(!(parsePlumberKeeperKeys(undefined) as string[]).includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(
    plumberKeeperShareRelative(candidate),
    candidate.path.slice('/images/'.length),
  )
  // Unloaded art always falls back to the code-drawn yard.
  assert.equal(keyedSprite(candidate.path), null)
  assert.equal(stagePlate(candidate.path), null)
}
// The parcel's bow loops and the hook's chain link enclose keyed pockets.
assert.equal(plumberSpritePocketArea(AIRSHIP_ART.parcel), 12)
assert.equal(plumberSpritePocketArea(AIRSHIP_ART.hook), 12)
assert.equal(plumberSpritePocketArea(AIRSHIP_ART.crate), 0)
assert.equal(airshipArt(AIRSHIP_CODE), AIRSHIP_ART)
assert.equal(airshipArt(ROPEWAY_CODE), null)
assert.equal(airshipBackdropArt(AIRSHIP_CODE), AIRSHIP_ART.sky)
assert.equal(airshipBackdropArt('5-3'), null)
{
  assert.equal(AIRSHIP_SORTING_YARD.code, AIRSHIP_CODE)
  const rows = AIRSHIP_SORTING_YARD.rows
  // The hold plate fills exactly the hold's open interior.
  const { hold } = AIRSHIP
  const slot = airshipHoldBackdrop()
  assert.equal(slot.x, (hold.left + 1) * TILE)
  assert.equal(slot.x + slot.w, (hold.left + hold.width - 1) * TILE)
  assert.equal(slot.y, (hold.top + 1) * TILE)
  assert.equal(slot.y + slot.h, hold.floor * TILE)
  assert.equal(rows[hold.top]![hold.left + 1], 'B')
  assert.equal(rows[hold.floor - 1]![hold.left], 'B')
  assert.equal(rows[hold.floor]![hold.exit], 'E')
  // The painted hook's plank is the pallet's standing line and width.
  const platform = { x: 100, y: 200, w: TILE * 2 }
  const hook = airshipHookSprite(platform, 2.04)
  assert.ok(
    Math.abs(hook.y + AIRSHIP_HOOK_PLANK.top * hook.h - platform.y) < 1e-9,
  )
  assert.equal(hook.x, platform.x)
  assert.equal(hook.w, platform.w)
}

console.log(
  'Save the Plumber art: paths, background keying, heroine handoff and fallbacks verified',
)
