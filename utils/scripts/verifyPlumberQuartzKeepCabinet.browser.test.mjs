import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleCabinetFixture, openCabinet } from './arcadeCabinetFixture.mjs'

const batch = process.env.PLUMBER_ART_BATCH ?? 'quartz-keep'
const longDrop = batch === 'long-drop'
const neon = batch === 'neon-tiles'
const chimney = batch === 'chimney-chase'
const tea = batch === 'teahouse'
const laundry = batch === 'laundry'
const clock = batch === 'clock-spire'
const bazaar = batch === 'bazaar'
const pagoda = batch === 'pagoda'
const pump = batch === 'pump-archives'
const lamplight = batch === 'lamplight'
const reservoir = batch === 'reservoir'
const siphon = batch === 'siphon'
// t-084, t-085, t-090: the World 8 gallery and bastion and the sky orchard;
// t-087: the World 8 castle.
const courseBatches = {
  'curators-gallery': {
    course: "The Curator's Gallery",
    names: [
      'curators-gallery-halls',
      'curators-gallery-door-frame',
      'curators-gallery-plinth',
      'curators-gallery-restoration-studio',
    ],
  },
  'spillway-bastion': {
    course: 'Spillway Bastion',
    names: [
      'spillway-bastion-interior',
      'spillway-bastion-gatehouse',
      'spillway-bastion-curtain',
    ],
  },
  'spillway-ewer': {
    course: 'Spillway Bastion',
    names: ['spillway-bastion-ewer-idle', 'spillway-bastion-ewer-bow'],
  },
  'orchard-updraft': {
    course: 'Orchard Updraft',
    names: [
      'orchard-updraft-backdrop',
      'orchard-updraft-springfruit',
      'orchard-updraft-cloud-island',
      'orchard-updraft-bypass-valve',
    ],
  },
  // t-091, t-092, t-093: the upper sky.
  cloudwell: {
    course: 'Cloudwell',
    names: [
      'cloudwell-backdrop',
      'cloudwell-cloud-bank',
      'cloudwell-draught-vent',
      'cloudwell-well-rim',
    ],
  },
  'prism-rain': {
    course: 'Prism Rain',
    names: [
      'prism-rain-backdrop',
      'prism-rain-drop',
      'prism-rain-crystal-face',
      'prism-rain-bypass-valve',
    ],
  },
  headwater: {
    course: 'The Headwater',
    names: [
      'headwater-backdrop',
      'headwater-falls',
      'headwater-spring',
      'headwater-islet',
      'headwater-downstream-coda',
    ],
  },
  // The two powers without a course of their own: each is staged where the
  // campaign introduces it.
  'power-ups': {
    course: 'Ballast Boots and Bellows',
    names: ['ballast', 'bellows'],
  },
  'lantern-comet': {
    course: 'Lantern Comet',
    names: [
      'lantern-comet-backdrop',
      'lantern-comet-comet',
      'lantern-comet-barge',
      'lantern-comet-block',
    ],
  },
  valveheart: {
    course: 'Valveheart',
    names: [
      'valveheart-interior',
      'valveheart-gate-frame',
      'valveheart-gate-door',
      'valveheart-valve',
      'valveheart-teo-cell',
      'valveheart-outflow',
    ],
  },
}
const courseBatch = courseBatches[batch]
const legacyCourse = siphon
  ? 'The Sky Siphon'
  : reservoir
    ? 'Reservoir Assault'
    : lamplight
      ? 'Lamplight Rapids'
      : pump
        ? 'The Pump Archives'
        : pagoda
          ? 'Pagoda Keep'
          : bazaar
            ? 'Midnight Plumbing Bazaar'
            : laundry
              ? 'Laundry Line Leap'
              : clock
                ? 'Market Clock Spire'
                : tea
                  ? 'Paper Lantern Teahouse'
                  : chimney
                    ? 'Chimney Lantern Chase'
                    : neon
                      ? 'Neon Tiles'
                      : longDrop
                        ? 'The Long Drop'
                        : 'Quartz Keep'
const course = courseBatch?.course ?? legacyCourse
const chimneyNames = [
  'chimney-chase-rooftop-backdrop',
  'chimney-chase-bell-roof',
  'chimney-chase-soot-crest',
  'chimney-chase-rising-lantern',
  'chimney-chase-flue-facade',
]
const teaNames = [
  'teahouse-paper-halls',
  'teahouse-sliding-screen',
  'teahouse-garden-pavilion',
  'teahouse-shadow-cabinet',
  'teahouse-whistle-kettle',
]
const laundryNames = [
  'laundry-line-rooftops',
  'laundry-drying-loft',
  'laundry-washing-line',
  'laundry-floating-sail',
]
const clockNames = [
  'clock-spire-clock-face',
  'clock-spire-minute-hand',
  'clock-spire-hour-hand',
  'clock-spire-bell-cage',
]
const bazaarNames = [
  'bazaar-lantern-row',
  'bazaar-trade-stalls',
  'bazaar-drain-grate',
  'bazaar-folded-stall',
]
const pagodaNames = [
  'pagoda-keep-tiers',
  'pagoda-kettle-vent',
  'pagoda-bell-loft',
  'pagoda-floating-teacup',
  'pagoda-sir-steepwell-idle',
]
const pumpNames = [
  'pump-archives-stacks',
  'pump-archives-power-booth',
  'pump-archives-exhibit-frame',
  'pump-archives-reading-room',
]
const lamplightNames = [
  'lamplight-gantry',
  'lamplight-culvert',
  'lamplight-flume',
]
const siphonNames = [
  'sky-siphon-interior',
  'sky-siphon-halfway-valve',
  'sky-siphon-piston-head',
  'sky-siphon-window',
]
const reservoirNames = [
  'reservoir-dam-walk',
  'reservoir-intake-grille',
  'reservoir-pump-gallery',
  'reservoir-beached-machinery',
]
const legacyNames = siphon
  ? siphonNames
  : reservoir
    ? reservoirNames
    : lamplight
      ? lamplightNames
      : pump
        ? pumpNames
        : pagoda
          ? pagodaNames
          : bazaar
            ? bazaarNames
            : laundry
              ? laundryNames
              : clock
                ? clockNames
                : tea
                  ? teaNames
                  : chimney
                    ? chimneyNames
                    : neon
                      ? [
                          'neon-tiles-rooftops-backdrop',
                          'neon-tiles-attic-laundries-interior',
                          'neon-tiles-noodle-awning',
                          'neon-tiles-water-tank',
                          'neon-tiles-lantern-string',
                        ]
                      : longDrop
                        ? [
                            'long-drop-shaft',
                            'long-drop-side-cave',
                            'long-drop-crystal-floor',
                            'long-drop-wind-vent',
                            'long-drop-mid-ledge',
                          ]
                        : [
                            'quartz-keep-backdrop',
                            'quartz-keep-cutting-room',
                            'quartz-keep-warden',
                            'quartz-keep-ledge',
                            'quartz-keep-bell',
                          ]
const names = courseBatch?.names ?? legacyNames
const shots = courseBatch
  ? names.map((name) => ({ name }))
  : bazaar
    ? [
        { name: 'bazaar-lantern-row' },
        { name: 'bazaar-trade-stalls', label: 'MID · GURGLE' },
        { name: 'bazaar-drain-grate', label: 'REFUSED ALL' },
        { name: 'bazaar-folded-stall', label: 'MARKET FOLDS UP' },
      ]
    : longDrop ||
        neon ||
        chimney ||
        tea ||
        laundry ||
        clock ||
        pagoda ||
        pump ||
        lamplight ||
        reservoir ||
        siphon
      ? names.map((name) => ({ name }))
      : [
          { name: 'quartz-keep-backdrop' },
          { name: 'quartz-keep-cutting-room' },
          { name: 'quartz-keep-warden', cue: 'TILT · ECHO COMING' },
          { name: 'quartz-keep-ledge' },
          { name: 'quartz-keep-bell', peal: 'low', cue: 'LOW RING · JUMP' },
          { name: 'quartz-keep-bell', peal: 'high', cue: 'HIGH RING · DUCK' },
        ]
const sourceDir =
  process.env.PLUMBER_ART_ORIGINALS ?? process.env.PLUMBER_QUARTZ_KEEP_ORIGINALS
const output =
  process.env.PLUMBER_ART_CAPTURES ??
  process.env.PLUMBER_QUARTZ_KEEP_CAPTURES ??
  'test-results/plumber-quartz-keep/synthetic'
await mkdir(output, { recursive: true })
const images = new Map()
for (const [i, name] of names.entries()) {
  if (sourceDir) {
    const bytes = await readFile(path.join(sourceDir, name + '.webp'))
    assert.equal((await sharp(bytes).metadata()).format, 'webp')
    images.set(name, bytes)
  } else {
    // Only the PR smoke test uses generated rectangles, never as game art.
    const w = 128
    const h = 96
    const pixels = Buffer.alloc(w * h * 3, 255)
    for (let y = 16; y < 80; y++)
      for (let x = 24; x < 104; x++) {
        const p = (y * w + x) * 3
        pixels[p] = 35 + i * 20
        pixels[p + 1] = 100
        pixels[p + 2] = 135
      }
    images.set(
      name,
      await sharp(pixels, {
        raw: { width: w, height: h, channels: 3 },
      })
        .webp()
        .toBuffer(),
    )
  }
}

const fixture = await bundleCabinetFixture({ realArcadeStore: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox'],
})
try {
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    const { page, context, errors } = await openCabinet(browser, fixture, {
      slug: 'save-the-plumber',
      width,
      height,
      routes: [
        [
          /\/images\/arcade\/save-the-plumber\/(props|tiles)\/(ballast|bellows|(?:quartz-keep|long-drop|neon-tiles|chimney-chase|teahouse|laundry|clock-spire|bazaar|pagoda|pump-archives|lamplight|reservoir|sky-siphon|curators-gallery|spillway-bastion|orchard-updraft|cloudwell|prism-rain|lantern-comet|headwater|valveheart)-[a-z-]+)\.webp$/,
          (route) => {
            const name = new URL(route.request().url()).pathname
              .split('/')
              .at(-1)
              .replace(/\.webp$/, '')
            const bytes = images.get(name)
            return route.fulfill(
              bytes
                ? { contentType: 'image/webp', body: bytes }
                : { status: 404, body: '' },
            )
          },
        ],
      ],
    })
    try {
      await page.evaluate((names) => {
        // Follow the two offscreen canvases used for chroma keying. Only a
        // visible draw in the cabinet counts, never the decode or key pass.
        const sources = new WeakMap()
        const proto = CanvasRenderingContext2D.prototype
        const draw = proto.drawImage
        const fillText = proto.fillText
        const createPattern = proto.createPattern
        const fillRect = proto.fillRect
        const patterns = new WeakMap()
        const visible = (ctx, x, y) => {
          if (!ctx.canvas.closest('#cabinet') || !ctx.globalAlpha) return false
          const point = new DOMPoint(x, y).matrixTransform(ctx.getTransform())
          return (
            point.x >= 0 &&
            point.x < ctx.canvas.width &&
            point.y >= 0 &&
            point.y < ctx.canvas.height
          )
        }
        window.__quartzDraws = {}
        window.__quartzLabels = new Set()
        proto.drawImage = function (image, ...args) {
          const result = draw.call(this, image, ...args)
          const name =
            image instanceof HTMLImageElement
              ? new URL(image.src, location.href).pathname
                  .split('/')
                  .at(-1)
                  .replace(/\.webp$/, '')
              : sources.get(image)
          if (!names.includes(name)) return result
          if (!this.canvas.closest('#cabinet')) sources.set(this.canvas, name)
          const [x, y, w = image.width, h = image.height] =
            args.length === 8 ? args.slice(4) : args
          if (w && h && visible(this, x + w / 2, y + h / 2))
            window.__quartzDraws[name] = { tilted: this.getTransform().b !== 0 }
          return result
        }
        // Tile textures reach the cabinet as a repeating fill, not a draw.
        proto.createPattern = function (image, ...rest) {
          const pattern = createPattern.call(this, image, ...rest)
          const name = sources.get(image)
          if (pattern && names.includes(name)) patterns.set(pattern, name)
          return pattern
        }
        proto.fillRect = function (x, y, w, h) {
          const name =
            this.fillStyle instanceof CanvasPattern
              ? patterns.get(this.fillStyle)
              : undefined
          if (name && w && h && visible(this, x + w / 2, y + h / 2))
            window.__quartzDraws[name] = { tilted: false }
          return fillRect.call(this, x, y, w, h)
        }
        proto.fillText = function (label, x, y, ...rest) {
          if (visible(this, x, y)) window.__quartzLabels.add(label)
          return fillText.call(this, label, x, y, ...rest)
        }
      }, names)
      await page.keyboard.press('Enter')
      await page.waitForFunction(() =>
        (window.__plumbers ?? []).some((entry) => !entry.demo),
      )
      for (const shot of shots) {
        // Staged rendering checks only. The separate Quartz Keep gameplay
        // verifier drives the full route with actual input frames.
        await page.evaluate(({ name, peal }) => {
          const game = window.__plumbers
            .filter((entry) => !entry.demo)
            .at(-1).game
          game.mode = 'map'
          const node = name.startsWith('curators-gallery-')
            ? '8-h'
            : name.startsWith('spillway-bastion-')
              ? '8-f'
              : name.startsWith('orchard-updraft-')
                ? 'sky-2'
                : name.startsWith('cloudwell-')
                  ? 'sky-3'
                  : name.startsWith('prism-rain-')
                    ? 'sky-4'
                    : name.startsWith('lantern-comet-')
                      ? 'sky-5'
                      : name.startsWith('headwater-')
                        ? 'sky-6'
                        : name.startsWith('valveheart-')
                          ? '8-castle'
                          : name === 'ballast'
                            ? '4-2'
                            : name === 'bellows'
                              ? '5-2'
                              : null
          if (node) {
            // savePlumberCuratorsGallery.ts: 224-column rooms on floor row 21
            // with the left door painting at column 5, the sculpture hall's
            // pennant at 1008 and the restoration studio from 2688 (floor 20).
            // savePlumberSpillwayBastion.ts: the start floor (row 21), the
            // gatehouse pennant (175, floor 11) and the curtain over 287-292
            // at the foot (floor 19). savePlumberOrchardUpdraft.ts: the start
            // bank (row 17), the Gear springfruit's island (row 17), the
            // lowest cloud's slab (380-394, top 17) and the Bypass Valve on
            // the ledge beneath it (386, row 22). savePlumberCloudwell.ts:
            // the first well's floor (row 104) with its vent at 53, the first
            // baffle (row 61) and the tap (272, row 72). savePlumberPrismRain.ts:
            // the start bank, the rain lanes from 484 and the crystal cave
            // (floor 29). savePlumberLanternComet.ts: the chase's first barge
            // (135, row 16) and the Test's crate (838, row 19). savePlumberHeadwater.ts: the
            // first pool (row 232), the last cliff's fall, the source (985, row
            // 24) and a perch of the Test (829, row 50).
            game.mapNodeId = node
            game.mapWalk = null
            game.mapRevealTimer = 0
            game.updateMap({ pressed: { a: true }, held: {} })
            // savePlumberValveheart.ts keeps the castle's stage code, 8-4: the
            // first artery (540, row 57), the heart gate's pennant (486, row
            // 57), the valve hall (1047, row 21), Teo's cell beneath it (1046,
            // row 42) and the outflow (1417, row 57).
            const code =
              { '8-castle': '8-4', '4-2': '4-alley', '5-2': '5-windmill' }[
                node
              ] ?? node
            if (game.stage?.code !== code)
              throw new Error('Incorrect course fixture')
            game.mode = 'play'
            game.update = () => {}
            game.highContrast = false
            game.foes = []
            if (name.startsWith('spillway-bastion-ewer-')) {
              // Undercurator Ewer stands in his arena at the keep's end; a
              // recovering Ewer shows the bow, a waiting one the idle pose.
              if (game.boss?.name !== 'Undercurator Ewer')
                throw new Error('Missing Undercurator Ewer')
              game.locked = true
              game.ewerTrick = -1
              game.boss.state = name.endsWith('-bow') ? 'recover' : 'wait'
              game.hero.x = game.boss.home - 6 * 16
              game.hero.y = game.boss.floor - 20
              game.camera = game.cameraTarget()
              game.cameraY = game.cameraTargetY()
              window.__quartzDraws = {}
              window.__quartzLabels.clear()
              return
            }
            if (name === 'ballast' || name === 'bellows') {
              // Beside the course's first pickup, already carrying the power
              // with a second in reserve: all three places it is drawn.
              const pickup = game.pickups.find((entry) => entry.kind === name)
              if (!pickup) throw new Error('Missing ' + name + ' pickup')
              game.power = name
              game.reserve = name
              game.hero.x = pickup.x - 40
              game.hero.y = pickup.y - 12
              game.camera = game.cameraTarget()
              game.cameraY = game.cameraTargetY()
              window.__quartzDraws = {}
              window.__quartzLabels.clear()
              return
            }
            if (name === 'valveheart-valve') {
              if (!game.boss) throw new Error('Missing Lady Spigot')
              game.locked = true
            }
            const [col, row] = {
              'curators-gallery-halls': [112, 21],
              'curators-gallery-door-frame': [12, 21],
              'curators-gallery-plinth': [1008, 21],
              'curators-gallery-restoration-studio': [2698, 20],
              'spillway-bastion-interior': [12, 21],
              'spillway-bastion-gatehouse': [175, 11],
              'spillway-bastion-curtain': [296, 19],
              'orchard-updraft-backdrop': [20, 17],
              'orchard-updraft-springfruit': [540, 17],
              'orchard-updraft-cloud-island': [387, 17],
              'orchard-updraft-bypass-valve': [383, 22],
              'cloudwell-backdrop': [12, 104],
              'cloudwell-cloud-bank': [160, 61],
              'cloudwell-draught-vent': [50, 104],
              'cloudwell-well-rim': [268, 72],
              'prism-rain-backdrop': [12, 26],
              'prism-rain-drop': [494, 18],
              'prism-rain-crystal-face': [408, 29],
              'prism-rain-bypass-valve': [420, 29],
              'lantern-comet-backdrop': [12, 20],
              'lantern-comet-comet': [135, 16],
              'lantern-comet-barge': [135, 16],
              'lantern-comet-block': [835, 20],
              'headwater-backdrop': [45, 232],
              'headwater-falls': [625, 110],
              'headwater-spring': [985, 24],
              'headwater-islet': [829, 50],
              'headwater-downstream-coda': [1000, 24],
              'valveheart-interior': [540, 57],
              'valveheart-gate-frame': [486, 57],
              'valveheart-gate-door': [486, 57],
              'valveheart-valve': [1047, 21],
              'valveheart-teo-cell': [1046, 42],
              'valveheart-outflow': [1417, 57],
            }[name]
            if (name === 'prism-rain-drop') {
              game.wildwaterActive = true
              game.splitRain(game.wildwater.rainSplits)
            }
            // The cave's lit prism opens its door and shows the valve.
            if (name === 'prism-rain-bypass-valve')
              for (const lock of game.prismLocks) lock.open = true
            // A comet of the chase passes over the barge at this tick.
            if (name === 'lantern-comet-comet') game.tick = 700
            game.hero.x = (col + 0.5) * 16
            game.hero.y = row * 16 - 20
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            // Clearing the course turns to Downstream's closing page.
            if (name === 'headwater-downstream-coda') game.nextStage('normal')
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          const drop = name.startsWith('long-drop-')
          const neon = name.startsWith('neon-tiles-')
          const chimney = name.startsWith('chimney-chase-')
          const tea = name.startsWith('teahouse-')
          const laundry = name.startsWith('laundry-')
          const clock = name.startsWith('clock-spire-')
          const bazaar = name.startsWith('bazaar-')
          const pagoda = name.startsWith('pagoda-')
          const pump = name.startsWith('pump-archives-')
          const lamplight = name.startsWith('lamplight-')
          const reservoir = name.startsWith('reservoir-')
          const siphon = name.startsWith('sky-siphon-')
          game.mapNodeId = siphon
            ? '8-3'
            : reservoir
              ? '8-1'
              : lamplight
                ? 'sky-1'
                : pump
                  ? '8-2'
                  : pagoda
                    ? '7-f'
                    : bazaar
                      ? '7-3'
                      : laundry
                        ? '7-4'
                        : clock
                          ? '7-castle'
                          : tea
                            ? '7-h'
                            : chimney
                              ? '7-2'
                              : neon
                                ? '7-1'
                                : drop
                                  ? '6-4'
                                  : '6-f'
          game.mapWalk = null
          game.mapRevealTimer = 0
          game.updateMap({ pressed: { a: true }, held: {} })
          if (
            siphon
              ? game.stage?.code !== '8-3'
              : reservoir
                ? game.stage?.code !== '8-1'
                : lamplight
                  ? game.stage?.code !== 'sky-1'
                  : pump
                    ? game.stage?.code !== '8-2'
                    : pagoda
                      ? game.stage?.code !== '7-f' ||
                        game.boss?.name !== 'Sir Steepwell'
                      : bazaar
                        ? game.stage?.code !== '7-3'
                        : laundry
                          ? game.stage?.code !== '7-laundry'
                          : clock
                            ? game.stage?.code !== '7-4'
                            : tea
                              ? game.stage?.code !== '7-h'
                              : chimney
                                ? game.stage?.code !== '7-2'
                                : neon
                                  ? game.stage?.code !== '7-1'
                                  : drop
                                    ? game.stage?.code !== '6-drop'
                                    : game.stage?.code !== '6-f' ||
                                      game.boss?.name !== 'The Echo Warden'
          )
            throw new Error('Incorrect course fixture')
          game.mode = 'play'
          game.update = () => {}
          game.highContrast = false
          game.foes = []
          if (siphon) {
            // savePlumberSkySiphon.ts: chamber 3's floor (row 123), the
            // halfway valve flag (739, 99), the first piston chamber's floor
            // (row 159) and the upper updraft under its ceiling window.
            const [col, row] = {
              'sky-siphon-interior': [650, 123],
              'sky-siphon-halfway-valve': [741, 99],
              'sky-siphon-piston-head': [506, 159],
              'sky-siphon-window': [848, 62],
            }[name]
            game.hero.x = (col + 0.5) * 16
            game.hero.y = row * 16 - 20
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (reservoir) {
            // savePlumberLevels.ts RESERVOIR_*: the inherited spine ends at
            // column 404; the grille flag stands at 1170 and the sealed pump
            // gallery spans columns 1175-1221 between rows 2 and 10; the
            // Reservoir Empties basin drains columns 99-119 to a row 23 bed.
            const focus = (col, row) => {
              game.hero.x = (col + 0.5) * 16
              game.hero.y = row * 16 - 20
            }
            if (name === 'reservoir-intake-grille') {
              focus(1170, 21)
            } else if (name === 'reservoir-pump-gallery') {
              focus(1198, 10)
            } else if (name === 'reservoir-beached-machinery') {
              if (!game.wildwater?.drain) throw new Error('Missing drain')
              game.wildwaterActive = true
              focus(109, 23)
            } else {
              focus(480, 19)
            }
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (lamplight) {
            // savePlumberLevels.ts: the first upper raft leg's gantry spans
            // column 336 two rows above its water (row 19); the Turning
            // Pool's first low culvert roof covers columns 979-994 above the
            // flume surface (row 21). The flume backdrop shows from the start.
            const focus = (col, row) => {
              game.hero.x = (col + 0.5) * 16
              game.hero.y = row * 16 - 20
            }
            if (name === 'lamplight-gantry') focus(337, 19)
            else if (name === 'lamplight-culvert') focus(986, 21)
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (pump) {
            // savePlumberLevels.ts 8-2: the start floor (row 21), the
            // Springstep booth at 65 (floor 17), the exhibit doors 255-263
            // and the reading room 247-254 (floor 17).
            const [col, row] = {
              'pump-archives-stacks': [40, 21],
              'pump-archives-power-booth': [62, 17],
              'pump-archives-exhibit-frame': [259, 17],
              'pump-archives-reading-room': [250, 17],
            }[name]
            game.hero.x = (col + 0.5) * 16
            game.hero.y = row * 16 - 20
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (pagoda) {
            // savePlumberPagoda.ts: five 112-column tiers (floors 21-13); the
            // bell loft spans columns 467-476 above floor row 7.
            const focus = (col, row) => {
              game.hero.x = (col + 0.5) * 16
              game.hero.y = row * 16 - 20
            }
            if (name === 'pagoda-kettle-vent') {
              const vent = game.vents[0]
              if (!vent) throw new Error('Missing kettle vent')
              game.hero.x = vent.x + 24
              game.hero.y = vent.y - 20
            } else if (name === 'pagoda-bell-loft') {
              focus(471, 7)
            } else if (name === 'pagoda-floating-teacup') {
              const tea = game.wildwater.steeping
              if (!tea) throw new Error('Missing Steeping')
              game.wildwaterActive = true
              game.floatTeaCups(tea)
              focus(tea.cups[0].col + 1, tea.bottom - 1)
            } else if (name === 'pagoda-sir-steepwell-idle') {
              if (!game.boss) throw new Error('Missing Sir Steepwell')
              game.locked = true
              game.hero.x = game.boss.home - 6 * 16
              game.hero.y = game.boss.floor - 20
            } else {
              focus(30, 21)
            }
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (bazaar) {
            // BAZAAR_SPINE = fourteen 96-column bays; vendor and drain
            // coordinates are relative to the retained Gen-1 street.
            const spine = 14 * 96
            const focus = (col, row) => {
              game.hero.x = (col + 0.5) * 16
              game.hero.y = row * 16 - 20
            }
            if (name === 'bazaar-trade-stalls') {
              focus(spine + 165, 14)
            } else if (name === 'bazaar-drain-grate') {
              game.bazaarRoad = null
              focus(spine + 278, 16)
            } else if (name === 'bazaar-folded-stall') {
              const folds = game.wildwater.marketFolds
              if (!folds) throw new Error('Missing Market Folds Up')
              game.wildwaterActive = true
              focus((folds.from + folds.to) / 2, 10)
            } else {
              focus(52, 17)
            }
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (laundry) {
            if (name === 'laundry-drying-loft') {
              const room = game.pipeRooms[0]
              if (!room) throw new Error('Missing drying loft')
              game.hero.x = (room.left + room.right) / 2
              game.hero.y = room.bottom - 32
              if (!game.activePipeRoom) throw new Error('Not inside loft')
            } else if (name === 'laundry-floating-sail') {
              const sail = game.wildwater.washdayWind.sails[0]
              const x = (sail.col + 0.5) * 16
              const y = sail.row * 16 + 10
              game.wildwaterActive = true
              game.springs.push({
                x,
                y,
                squash: 0,
                sail: { baseY: y, phase: 0 },
              })
              game.hero.x = x
              game.hero.y = y - 30
            } else {
              // First rooftop gap, with a one-way washing line at row 17.
              game.hero.x = 42 * 16
              game.hero.y = 20 * 16 - 20
            }
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (clock) {
            if (name === 'clock-spire-bell-cage') {
              if (!game.boss) throw new Error('Missing Umbrella Dragon')
              game.locked = true
              game.hero.x = game.boss.home
              game.hero.y = game.boss.floor - 20
            } else {
              const mechanism = game.wildwater.clockHands
              if (!mechanism) throw new Error('Missing clock hands')
              game.hero.x = (mechanism.col + 0.5) * 16
              game.hero.y = mechanism.row * 16 - 20
              if (name !== 'clock-spire-clock-face') {
                game.wildwaterActive = true
                game.startClockHands(mechanism)
                for (const deck of game.platforms.filter((p) => p.clockHand)) {
                  const pos = game.platformAt(deck, game.tick + 45)
                  deck.x = pos.x
                  deck.y = pos.y
                }
              }
            }
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (tea) {
            const roomName = {
              'teahouse-paper-halls': 'Lantern Foyer',
              'teahouse-sliding-screen': 'Lantern Foyer',
              'teahouse-garden-pavilion': 'Garden Pavilion',
              'teahouse-shadow-cabinet': 'Shadow Cabinet',
              'teahouse-whistle-kettle': 'Whistling Screen',
            }[name]
            const index = game.mazeRooms.findIndex(
              (room) => room.name === roomName,
            )
            if (index < 0) throw new Error('Missing Teahouse room')
            const room = game.mazeRooms[index]
            const col =
              room.col +
              room.entry +
              (name === 'teahouse-shadow-cabinet'
                ? 8.5
                : name === 'teahouse-whistle-kettle'
                  ? -3.5
                  : 0.5)
            game.hushRoom = index
            game.hero.x = col * 16
            game.hero.y = 21 * 16 - 20
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (chimney) {
            const chase = game.sootChaseDef
            if (!chase) throw new Error('Missing chimney chase definition')
            const focus = (col, row) => {
              game.hero.x = (col + 0.5) * 16
              game.hero.y = row * 16 - 20
            }
            if (name === 'chimney-chase-bell-roof') {
              focus(chase.bell, 15)
            } else if (name === 'chimney-chase-flue-facade') {
              focus(chase.from + 40, 10)
            } else if (name === 'chimney-chase-rising-lantern') {
              const swarm = game.wildwater.lanternsFly[0]
              game.wildwaterActive = true
              focus(swarm.col, 14)
            } else {
              focus(chase.from + 12, 21)
              if (name === 'chimney-chase-soot-crest') game.sootTideY = 19 * 16
            }
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (neon) {
            // Stage columns from savePlumberLevels.ts: rooftops from 430 in
            // 40-column modules on roof row 21; the attic laundries chamber
            // spans columns 550-570, rows 2-10. The draw wait below fails on
            // any slot that is not actually painted on screen.
            const [col, row] = {
              'neon-tiles-rooftops-backdrop': [530, 21],
              'neon-tiles-attic-laundries-interior': [560, 10],
              'neon-tiles-noodle-awning': [477, 21],
              'neon-tiles-water-tank': [559, 21],
              'neon-tiles-lantern-string': [455, 21],
            }[name]
            game.hero.x = (col + 0.5) * 16
            game.hero.y = row * 16 - 20
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          if (drop) {
            if (name === 'long-drop-shaft') {
              game.hero.x = 28 * 16
              game.hero.y = 12 * 16 - 20
            } else if (name === 'long-drop-mid-ledge') {
              const flag = game.checkpoints[0]
              game.hero.x = flag.x
              game.hero.y = flag.y - 20
            } else if (name === 'long-drop-crystal-floor') {
              const floor = game.brittleFloors[0]
              game.hero.x = ((floor.from + floor.to) / 2) * 16
              game.hero.y = floor.row * 16 - 20
            } else {
              game.hero.x = 86 * 16
              game.hero.y = 25 * 16 - 20
            }
            game.camera = game.cameraTarget()
            game.cameraY = game.cameraTargetY()
            window.__quartzDraws = {}
            window.__quartzLabels.clear()
            return
          }
          const { tap, pearl } = game.wildwater
          const focus = (col) => {
            game.hero.x = (col + 0.5) * 16
            game.hero.y = tap.row * 16 - 20
          }
          if (name === 'quartz-keep-cutting-room') {
            focus(tap.col + 5)
          } else if (name === 'quartz-keep-warden') {
            focus(game.echoWardenDef.gate + 6)
            game.locked = true
            game.boss.state = 'tell'
            game.tick = 8
          } else if (name === 'quartz-keep-ledge') {
            focus(pearl.col - 5)
            game.wildwaterActive = true
            game.crystalSeeds.push({ col: pearl.col, row: tap.row })
            game.growCrystals()
            if (game.crystalCells.size !== 4)
              throw new Error('Missing growth ledge')
          } else if (peal) {
            const bell = game.echoBells.find(
              (b) => b.peal.length === 1 && b.peal[0] === peal,
            )
            focus(bell.col - 6)
            game.tick = bell.period * 2 - bell.phase - 15
          } else {
            focus(game.prismLocks[0].def.prisms[0].shot.from + 1)
          }
          game.camera = game.cameraTarget()
          game.cameraY = game.cameraTargetY()
          window.__quartzDraws = {}
          window.__quartzLabels.clear()
        }, shot)
        await page.waitForFunction(
          ({ name }) => window.__quartzDraws[name],
          shot,
        )
        if (shot.label) {
          await page.waitForFunction(
            (label) => window.__quartzLabels.has(label),
            shot.label,
          )
        }
        if (shot.cue) {
          const state = await page.evaluate(
            ({ name, cue }) => ({
              tilted: window.__quartzDraws[name].tilted,
              labelled: window.__quartzLabels.has(cue),
            }),
            shot,
          )
          assert.deepEqual(state, { tilted: true, labelled: true }, shot.cue)
        }
        const label = shot.peal ? shot.name + '-' + shot.peal : shot.name
        const png = await page.locator('#cabinet canvas').screenshot({
          path: path.join(output, `${width}x${height}-${label}.png`),
        })
        const sha = createHash('sha256').update(png).digest('hex')
        if (process.env.PLUMBER_ART_REVIEW_THUMBS) {
          // Reviewers without artifact access read the capture from the log.
          const preview = (
            await sharp(png)
              .resize({ width: 640, height: 640, fit: 'inside' })
              .jpeg({ quality: 80 })
              .toBuffer()
          ).toString('base64')
          const key = `${width}x${height}-${label}`
          for (let i = 0; i < preview.length; i += 4000)
            console.log(
              `REVIEW ${key} ${i / 4000} ${preview.slice(i, i + 4000)}`,
            )
        }
        console.log(
          `${course} ${width}x${height} ${label} canvas sha256=${sha}`,
        )
      }
      const bounds = await page.locator('#cabinet canvas').boundingBox()
      assert.ok(bounds && bounds.width > 0 && bounds.height > 0)
      assert.ok(bounds.x >= -1 && bounds.x + bounds.width <= width + 1)
      assert.ok(bounds.y >= -1 && bounds.y + bounds.height <= height + 1)
      assert.deepEqual(errors, [])
      console.log(
        `${course} ${width}x${height}: ${sourceDir ? 'original' : 'synthetic'} ${names.length} assets drawn`,
      )
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
