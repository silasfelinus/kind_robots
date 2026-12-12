import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import {
  PLUMBER_CINEMATICS,
  PLUMBER_TITLE_PERFORMANCE,
  plumberCinematicClip,
  plumberCinematicPoster,
  plumberMenuMotion,
} from '../arcade/games/savePlumberCinematics'

// Save the Plumber painted cutscene loops (conductor save-the-plumber t-026,
// GEN2-CLIPS-1): the four reviewed WAN loops ship as WebM, MP4 and a poster,
// the manifest pins their sources, and the story, finale and credits draw the
// loop with the still plate as fallback and calm motion held still.

const root = 'public/save-the-plumber/cinematics'
const manifest = JSON.parse(readFileSync(`${root}/cinematics.json`, 'utf8'))
const sources: Record<string, [number, number]> = {
  'intro-discovery': [43383, 251358],
  'intro-capture': [43384, 251359],
  'finale-reversal': [43385, 251360],
  'credits-vista': [43386, 251361],
}

assert.equal(manifest.status, 'reviewed', 'only a reviewed manifest ships')
assert.deepEqual(
  Object.keys(manifest.clips).sort(),
  [...PLUMBER_CINEMATICS].sort(),
  'the runtime list matches the shipped manifest',
)
for (const key of PLUMBER_CINEMATICS) {
  const clip = manifest.clips[key]
  assert.deepEqual(
    [clip.artJobId, clip.artImageId],
    sources[key],
    `${key} is pinned to its DONE WAN source`,
  )
  assert.ok(clip.encodedFrames >= 16, `${key} encodes real motion`)
  for (const extension of ['mp4', 'webm', 'webp']) {
    const asset = clip.assets[extension]
    const path = `${root}/${asset.file}`
    assert.ok(existsSync(path), `${key}.${extension} ships`)
    const bytes = readFileSync(path)
    assert.equal(bytes.length, asset.bytes, `${key}.${extension} size`)
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      asset.sha256,
      `${key}.${extension} matches the reviewed export`,
    )
  }
  assert.equal(plumberCinematicClip(key), `/save-the-plumber/cinematics/${key}`)
  assert.equal(
    plumberCinematicPoster(key),
    `/save-the-plumber/cinematics/${key}.webp`,
  )
}
assert.equal(plumberCinematicClip('finale-open-tap'), null)
assert.equal(plumberCinematicPoster('finale-open-tap'), null)

const preview = readFileSync(
  new URL('../arcade/games/savePlumberPreview.ts', import.meta.url),
  'utf8',
)
for (const call of [
  'this.cutsceneArt(panel.art)',
  "this.cutsceneArt(ending.plate) ?? this.cutsceneArt('finale-reversal')",
  "this.cutsceneArt('credits-vista')",
])
  assert.ok(preview.includes(call), `draws through cutsceneArt: ${call}`)
const cutscene = preview.slice(
  preview.indexOf('cutsceneArt(key: string)'),
  preview.indexOf('private renderStory('),
)
assert.match(cutscene, /if \(this\.stillCamera\) pauseLoopingVideo\(\)/)
assert.match(cutscene, /!this\.stillCamera \? loopingVideo\(clip\)/)
assert.match(cutscene, /stagePlate\(PLUMBER_ART\.cutscene\(key\)\)/)

const art = readFileSync(
  new URL('../arcade/games/savePlumberArt.ts', import.meta.url),
  'utf8',
)
assert.match(
  art,
  /if \(activeVideo\) videos\.get\(activeVideo\)\?\.pause\(\)/,
  'only one motion loop plays at a time',
)

console.log(`Save the Plumber cinematics: ${PLUMBER_CINEMATICS.length} loops`)

const titleRoot = '/save-the-plumber/cinematics/title-performance'
assert.equal(
  plumberMenuMotion('title', 4, 1, null),
  '/save-the-plumber/maps/world-1',
)
assert.equal(plumberMenuMotion('title', 4, 1, titleRoot), titleRoot)
assert.equal(
  plumberMenuMotion('story', 4, 0, titleRoot),
  plumberCinematicClip('intro-discovery'),
)
assert.equal(
  plumberMenuMotion('story', 4, 1, titleRoot),
  plumberCinematicClip('intro-capture'),
)
assert.equal(
  plumberMenuMotion('story', 4, 2, titleRoot),
  '/save-the-plumber/maps/world-8',
)
assert.equal(
  plumberMenuMotion('worlds', 4, 0, titleRoot),
  '/save-the-plumber/maps/world-4',
)
assert.equal(
  plumberMenuMotion('settings', 4, 0, titleRoot),
  '/save-the-plumber/maps/world-1',
)

const titleManifest = `public${titleRoot}.json`
assert.equal(
  existsSync(titleManifest),
  PLUMBER_TITLE_PERFORMANCE !== null,
  'title motion is enabled only alongside its reviewed delivery manifest',
)
if (PLUMBER_TITLE_PERFORMANCE !== null) {
  assert.equal(PLUMBER_TITLE_PERFORMANCE, titleRoot)
  const delivery = JSON.parse(readFileSync(titleManifest, 'utf8'))
  assert.equal(delivery.status, 'reviewed')
  assert.equal(delivery.fps, 16)
  assert.ok(delivery.encodedFrames >= 32)
  assert.equal(delivery.sources.length, 2)
  const [outbound, back] = delivery.sources
  assert.notEqual(outbound.artImageId, back.artImageId)
  assert.equal(outbound.sourceImageId, back.lastImageId)
  assert.equal(outbound.lastImageId, back.sourceImageId)
  assert.notEqual(outbound.sourceImageId, outbound.lastImageId)
  for (const extension of ['mp4', 'webm', 'webp']) {
    const asset = delivery.assets[extension]
    assert.equal(asset.file, `title-performance.${extension}`)
    const bytes = readFileSync(`public${titleRoot}.${extension}`)
    assert.equal(bytes.length, asset.bytes)
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256)
  }
}

const page = readFileSync(
  new URL('../../pages/play/save-the-plumber.vue', import.meta.url),
  'utf8',
)
assert.equal((page.match(/<video\b/g) ?? []).length, 1)
assert.match(page, /v-if="!reducedMotion && !arcade.stillCamera"/)
assert.match(page, /:key="clipRoot"/)
assert.match(page, /@playing="playingClip = clipRoot"/)
assert.match(page, /'opacity-0': playingClip !== clipRoot/)
assert.match(page, /@error="playingClip = null"/)
assert.match(
  page,
  /'plumber-motion--title': clipRoot === PLUMBER_TITLE_PERFORMANCE/,
  'title motion is flagged for its own crop',
)
assert.match(
  page,
  /@media \(max-height: 520px\) and \(orientation: landscape\) \{\s*\/\*[^*]*\*\/\s*\.plumber-motion--title \.plumber-motion-image,\s*\.plumber-motion--title \.plumber-motion-video \{\s*object-position: center 12%;/,
  'short landscape title crop keeps Pip in frame',
)
