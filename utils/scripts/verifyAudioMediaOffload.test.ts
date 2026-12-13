// /utils/scripts/verifyAudioMediaOffload.test.ts
//
// Songs and voice clips leave the database for the media share, and the share
// can play them back.
//
// Silas, 2026-12-12: "Audio files should be stored off the server, in the same
// kindrobots directory as we do images ... The movement should be automatic."
// Until then audio jobs were skipped by the completion offload, and the encoder
// could not have written them anyway, so 645 ACE-Step songs (1.76 GB) collected
// in ArtImage.imageData in two days.
//
// Pins: where audio lands, that the completion route no longer skips audio,
// that the song upload route offloads, and that /images answers byte ranges,
// which Safari needs before it will play an <audio> source at all.
//
//   npx tsx utils/scripts/verifyAudioMediaOffload.test.ts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { parseByteRange } from '../../server/utils/byteRange.js'
import { resolveAudioFilePath } from '../../server/utils/artImageFilePath.js'

const source = (file: string) =>
  readFileSync(resolve(process.cwd(), file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

/* -- placement ------------------------------------------------------------- */

const placed = resolveAudioFilePath(
  289001,
  'mp3',
  'a1b2c3d4',
  new Date(Date.UTC(2026, 11, 12)),
)
assert.equal(placed.relative, 'audio/2026/12/artimage-289001-a1b2c3d4.mp3')
assert.equal(placed.filed, false)
assert.match(
  placed.relative.split('/').pop() || '',
  /^artimage-(\d+)-/,
  'the /images route gates private art on the artimage-<id>- prefix',
)

/* -- automatic: completion and upload both offload audio ------------------- */

const complete = source('server/api/art/queue/[id]/complete.post.ts')
assert.ok(
  !/offloadTargets\s*=\s*isAudioJob/.test(complete),
  'complete.post.ts must not skip the offload for audio jobs',
)
assert.ok(/offloadArtImageBytes\(targetId\)/.test(complete))

const upload = source('server/api/music-video/[id]/song-upload.post.ts')
assert.ok(
  /offloadArtImageBytes\(image\.id\)/.test(upload),
  'an uploaded song must leave the database the same way a rendered one does',
)

const offload = source('server/utils/artImageOffload.ts')
assert.ok(/resolveAudioFilePath\(/.test(offload))

/* -- serving: audio types and byte ranges ---------------------------------- */

const route = source('server/routes/images/[...path].get.ts')
for (const ext of ['.mp3', '.wav', '.ogg', '.flac', '.m4a']) {
  assert.ok(route.includes(`'${ext}'`), `/images must send a type for ${ext}`)
}
assert.ok(/parseByteRange\(/.test(route))
assert.ok(/'Accept-Ranges', 'bytes'/.test(route))

assert.equal(parseByteRange(undefined, 1000), null)
assert.deepEqual(parseByteRange('bytes=0-', 1000), { start: 0, end: 999 })
assert.deepEqual(parseByteRange('bytes=0-1', 1000), { start: 0, end: 1 })
assert.deepEqual(parseByteRange('bytes=500-2000', 1000), {
  start: 500,
  end: 999,
})
assert.deepEqual(parseByteRange('bytes=-100', 1000), { start: 900, end: 999 })
assert.deepEqual(parseByteRange('bytes=-5000', 1000), { start: 0, end: 999 })
assert.equal(parseByteRange('bytes=1000-', 1000), 'unsatisfiable')
assert.equal(parseByteRange('bytes=5-2', 1000), 'unsatisfiable')
assert.equal(parseByteRange('bytes=-0', 1000), 'unsatisfiable')
assert.equal(parseByteRange('bytes=0-1,5-9', 1000), null)
assert.equal(parseByteRange('items=0-1', 1000), null)

console.log(
  '✅ Audio offload: songs land under audio/ with hashed names, completion ' +
    'and upload both move them, and /images serves audio with byte ranges.',
)
