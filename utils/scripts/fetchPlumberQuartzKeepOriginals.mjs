// Trusted-main only: read the five pinned originals, never write
// production or expose the credential to the browser process.
// Candidate originals: this check does not grant a keeper verdict.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { fetchPinnedArtFile } from './fetchPinnedArtFile.mjs'

const batch = process.env.PLUMBER_ART_BATCH ?? 'quartz-keep'
assert.ok(
  [
    'quartz-keep',
    'long-drop',
    'long-drop-shaft-review',
    'neon-tiles',
    'chimney-chase',
    'teahouse',
    'laundry',
    'clock-spire',
    'bazaar',
    'pagoda',
    'pump-archives',
    'lamplight',
    'reservoir',
    'siphon',
    'curators-gallery',
    'spillway-bastion',
    'spillway-ewer',
    'orchard-updraft',
    'cloudwell',
    'prism-rain',
    'lantern-comet',
    'headwater',
    'valveheart',
    'power-ups',
  ].includes(batch),
)
const root =
  process.env.PLUMBER_ART_ORIGINALS ?? process.env.PLUMBER_QUARTZ_KEEP_ORIGINALS
const token = process.env.KR_API_TOKEN
assert.ok(root && token, 'Original-art audit requires its private inputs')
const origin = 'https://kindrobots.org'
const chimneyAssets = [
  ['chimney-chase-rooftop-backdrop', 83976, 290185],
  ['chimney-chase-bell-roof', 83978, 290285],
  ['chimney-chase-soot-crest', 83979, 290286],
  ['chimney-chase-rising-lantern', 83980, 290287],
  ['chimney-chase-flue-facade', 84022, 290311],
]
const teahouseAssets = [
  ['teahouse-paper-halls', 84082, 290382],
  ['teahouse-sliding-screen', 84077, 290367],
  ['teahouse-garden-pavilion', 84078, 290368],
  ['teahouse-shadow-cabinet', 84079, 290369],
  ['teahouse-whistle-kettle', 84080, 290370],
]
const laundryAssets = [
  ['laundry-line-rooftops', 84058, 290348],
  ['laundry-drying-loft', 84059, 290349],
  ['laundry-washing-line', 84060, 290350],
  ['laundry-floating-sail', 84061, 290351],
]
const clockAssets = [
  ['clock-spire-clock-face', 84062, 290352],
  ['clock-spire-minute-hand', 84063, 290353],
  ['clock-spire-hour-hand', 84064, 290354],
  ['clock-spire-bell-cage', 84065, 290355],
]
const bazaarAssets = [
  ['bazaar-lantern-row', 84098, 290383],
  ['bazaar-trade-stalls', 84067, 290357],
  ['bazaar-drain-grate', 84099, 290416],
  ['bazaar-folded-stall', 84069, 290359],
]
const pagodaAssets = [
  ['pagoda-keep-tiers', 84100, 290417],
  ['pagoda-kettle-vent', 84071, 290361],
  ['pagoda-bell-loft', 84072, 290362],
  ['pagoda-floating-teacup', 84073, 290363],
  ['pagoda-sir-steepwell-idle', 84074, 290364],
]
const pumpArchivesAssets = [
  ['pump-archives-stacks', 84459, 290639],
  ['pump-archives-power-booth', 84460, 290640],
  ['pump-archives-exhibit-frame', 84461, 290641],
  ['pump-archives-reading-room', 84462, 290642],
]
const lamplightAssets = [
  ['lamplight-gantry', 82098, 288396],
  ['lamplight-culvert', 82099, 288397],
  ['lamplight-flume', 84518, 291152],
]
const siphonAssets = [
  ['sky-siphon-interior', 84455, 290635],
  ['sky-siphon-halfway-valve', 84456, 290636],
  ['sky-siphon-piston-head', 84457, 290637],
  ['sky-siphon-window', 84458, 290638],
]
const reservoirAssets = [
  ['reservoir-dam-walk', 84451, 290631],
  ['reservoir-intake-grille', 84452, 290632],
  ['reservoir-pump-gallery', 84453, 290633],
  ['reservoir-beached-machinery', 84454, 290634],
]
// World 8 gallery and bastion, and the Upstream Sky orchard (t-084, t-085,
// t-090): reviewed in conductor CURATORS-GALLERY, SPILLWAY-BASTION and
// ORCHARD-UPDRAFT.yaml; the World 8 castle (t-087) in VALVEHEART.yaml.
const courseAssets = {
  'curators-gallery': [
    ['curators-gallery-halls', 84525, 290666],
    ['curators-gallery-door-frame', 84526, 290667],
    ['curators-gallery-plinth', 84527, 290668],
    ['curators-gallery-restoration-studio', 84528, 290669],
  ],
  'spillway-bastion': [
    ['spillway-bastion-interior', 84529, 290670],
    ['spillway-bastion-gatehouse', 84530, 290671],
    ['spillway-bastion-curtain', 84531, 290672],
  ],
  'spillway-ewer': [
    ['spillway-bastion-ewer-idle', 84617, 290714],
    ['spillway-bastion-ewer-bow', 84533, 290674],
  ],
  'orchard-updraft': [
    ['orchard-updraft-backdrop', 84534, 290675],
    ['orchard-updraft-springfruit', 84535, 290676],
    ['orchard-updraft-cloud-island', 84536, 290677],
    ['orchard-updraft-bypass-valve', 84537, 290678],
  ],
  // Upstream Sky (t-091, t-092, t-093): CLOUDWELL, PRISM-RAIN and
  // LANTERN-COMET.yaml.
  cloudwell: [
    ['cloudwell-backdrop', 84711, 290867],
    ['cloudwell-cloud-bank', 84712, 290868],
    ['cloudwell-draught-vent', 84713, 290869],
    ['cloudwell-well-rim', 84714, 290870],
  ],
  'prism-rain': [
    ['prism-rain-backdrop', 84719, 290875],
    ['prism-rain-drop', 84720, 290876],
    ['prism-rain-crystal-face', 84721, 290877],
    ['prism-rain-bypass-valve', 84722, 290878],
  ],
  headwater: [
    ['headwater-backdrop', 85169, 291333],
    ['headwater-falls', 85170, 291334],
    ['headwater-spring', 85171, 291335],
    ['headwater-islet', 85172, 291336],
    ['headwater-downstream-coda', 85173, 291337],
  ],
  'power-ups': [
    ['ballast', 85325, 291495],
    ['bellows', 85326, 291515],
  ],
  'lantern-comet': [
    ['lantern-comet-backdrop', 84715, 290871],
    ['lantern-comet-comet', 84716, 290872],
    ['lantern-comet-barge', 84717, 290873],
    ['lantern-comet-block', 84718, 290874],
  ],
  valveheart: [
    ['valveheart-interior', 84723, 290879],
    ['valveheart-gate-frame', 84724, 290880],
    ['valveheart-gate-door', 84725, 290881],
    ['valveheart-valve', 84726, 290882],
    ['valveheart-teo-cell', 84727, 290883],
    ['valveheart-outflow', 84728, 290884],
  ],
}
const legacyAssets =
  batch === 'siphon'
    ? siphonAssets
    : batch === 'reservoir'
      ? reservoirAssets
      : batch === 'lamplight'
        ? lamplightAssets
        : batch === 'pump-archives'
          ? pumpArchivesAssets
          : batch === 'pagoda'
            ? pagodaAssets
            : batch === 'bazaar'
              ? bazaarAssets
              : batch === 'laundry'
                ? laundryAssets
                : batch === 'clock-spire'
                  ? clockAssets
                  : batch === 'teahouse'
                    ? teahouseAssets
                    : batch === 'chimney-chase'
                      ? chimneyAssets
                      : batch === 'neon-tiles'
                        ? [
                            ['neon-tiles-rooftops-backdrop', 83865, 290115],
                            [
                              'neon-tiles-attic-laundries-interior',
                              83866,
                              290116,
                            ],
                            ['neon-tiles-noodle-awning', 83867, 290117],
                            ['neon-tiles-water-tank', 83868, 290118],
                            ['neon-tiles-lantern-string', 83869, 290119],
                          ]
                        : batch === 'long-drop'
                          ? [
                              ['long-drop-shaft', 83776, 290053],
                              ['long-drop-side-cave', 83742, 289878],
                              ['long-drop-crystal-floor', 83743, 289879],
                              ['long-drop-wind-vent', 83744, 289880],
                              ['long-drop-mid-ledge', 83745, 289881],
                            ]
                          : batch === 'long-drop-shaft-review'
                            ? [['long-drop-shaft-c2', 83776, 290053]]
                            : [
                                ['quartz-keep-backdrop', 83736, 289844],
                                ['quartz-keep-cutting-room', 83737, 289845],
                                ['quartz-keep-warden', 83738, 289846],
                                ['quartz-keep-ledge', 83739, 289847],
                                ['quartz-keep-bell', 83740, 289848],
                              ]
const assets = courseAssets[batch] ?? legacyAssets
await mkdir(root, { recursive: true })
for (const [name, job, image] of assets) {
  const response = await fetch(origin + '/api/art/queue/' + job, {
    headers: { Authorization: 'Bearer ' + token },
    redirect: 'error',
    signal: AbortSignal.timeout(60000),
  })
  assert.equal(response.status, 200, 'Pinned job is readable')
  const payload = await response.json()
  const record = payload.data?.job ?? payload.data
  assert.equal(record?.id, job)
  assert.equal(record?.status, 'DONE')
  assert.equal(record?.artImageId, image)
  const source = await fetchPinnedArtFile(origin, image, token)
  assert.equal(source.status, 200, 'Pinned original is readable')
  const bytes = Buffer.from(await source.arrayBuffer())
  assert.ok(bytes.length > 0 && bytes.length < 20 * 1024 * 1024)
  const meta = await sharp(bytes).metadata()
  assert.ok(meta.width >= 400 && meta.height >= 250)
  assert.ok((meta.pages ?? 1) === 1)
  await writeFile(
    path.join(root, name + '.webp'),
    await sharp(bytes).webp({ quality: 82, effort: 5 }).toBuffer(),
    { flag: 'wx' },
  )
  console.log(`Read original ${job}/${image}: ${meta.width}x${meta.height}`)
  if (process.env.PLUMBER_ART_REVIEW_THUMBS) {
    // Reviewers without media access read this JPEG preview from the log.
    const preview = (
      await sharp(bytes)
        .resize({ width: 768, height: 768, fit: 'inside' })
        .jpeg({ quality: 82 })
        .toBuffer()
    ).toString('base64')
    for (let i = 0; i < preview.length; i += 4000)
      console.log(`REVIEW ${name} ${i / 4000} ${preview.slice(i, i + 4000)}`)
  }
}
