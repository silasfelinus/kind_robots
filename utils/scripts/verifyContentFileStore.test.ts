// /utils/scripts/verifyContentFileStore.test.ts
//
// Slime Radio segments and Mandarin clips live on the media share, not in
// database blobs (Silas, 2026-12-12: audio and anything else produced as
// Content goes beside the images, moved automatically).
//
// Pins: contentFileStore writes, verifies, reads back and removes inside the
// share only; without a share it stores nothing, so callers keep the bytes in
// the row; the writers and readers for both tables use it; and the backfill
// endpoint and runner cover both tables.
//
//   npx tsx utils/scripts/verifyContentFileStore.test.ts
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import {
  contentTag,
  readContentFile,
  removeContentFile,
  storeContentFile,
} from '../../server/utils/contentFileStore.js'

const source = (file: string) =>
  readFileSync(resolve(process.cwd(), file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

const bytes = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4, 5, 6, 7, 8])
const savedPath = process.env.IMAGES_PATH

/* -- no share: nothing stored ---------------------------------------------- */

delete process.env.IMAGES_PATH
assert.equal(await storeContentFile('audio/mandarin/x.mp3', bytes), null)

process.env.IMAGES_PATH = join(tmpdir(), 'kr-content-missing-share-root')
assert.equal(
  await storeContentFile('audio/mandarin/x.mp3', bytes),
  null,
  'a share root that does not exist is not durable storage',
)

/* -- with a share ---------------------------------------------------------- */

const root = mkdtempSync(join(tmpdir(), 'kr-content-'))
process.env.IMAGES_PATH = root
try {
  assert.match(contentTag(bytes), /^[a-f0-9]{8}$/)

  const relative = `audio/slime-radio/segment-7-${contentTag(bytes)}.wav`
  const served = await storeContentFile(relative, bytes)
  assert.equal(served, `/images/${relative}`)
  assert.ok(existsSync(join(root, relative)))

  const back = await readContentFile(served)
  assert.ok(back && Buffer.compare(back, Buffer.from(bytes)) === 0)
  assert.equal(await readContentFile('/api/art/images/1/file'), null)
  assert.equal(await readContentFile('/images/../../etc/passwd'), null)

  assert.equal(
    await storeContentFile('../outside.wav', bytes),
    null,
    'never writes outside the share',
  )
  assert.equal(
    await storeContentFile('audio/empty.wav', new Uint8Array()),
    null,
  )

  await removeContentFile('/images/generated/keep.png')
  await removeContentFile(served)
  assert.equal(existsSync(join(root, relative)), false)
  await removeContentFile(served) // already gone: still no throw
} finally {
  rmSync(root, { recursive: true, force: true })
  if (savedPath === undefined) delete process.env.IMAGES_PATH
  else process.env.IMAGES_PATH = savedPath
}

/* -- schema: blobs may be null once a file holds them ---------------------- */

for (const [file, model] of [
  ['prisma/slime-radio.prisma', 'SlimeRadioAudio'],
  ['prisma/mandarin.prisma', 'MandarinAudioAsset'],
] as const) {
  const schema = readFileSync(resolve(process.cwd(), file), 'utf8')
  const block = schema.slice(schema.indexOf(`model ${model} {`))
  const body = block.slice(0, block.indexOf('\n}'))
  assert.match(body, /audioData\s+Bytes\?\s+@db\.MediumBlob/, model)
  assert.match(body, /filePath\s+String\?\s+@db\.VarChar\(512\)/, model)
}

/* -- writers and readers --------------------------------------------------- */

const radio = source('server/utils/slimeRadio.ts')
assert.match(radio, /storeContentFile\(\s*`audio\/slime-radio\/segment-/)
assert.match(radio, /audioData = filePath \? null : Buffer\.from\(wav\)/)
assert.match(radio, /removeContentFile\(previous\.filePath\)/)

const mandarin = source('server/utils/mandarinAudio.ts')
assert.match(mandarin, /storeContentFile\(`audio\/mandarin\/\$\{id\}\.mp3`/)
assert.match(mandarin, /audioData: filePath \? null : audioData/)

assert.match(
  source('server/api/slime-radio/[id]/audio.get.ts'),
  /readContentFile\(audio\.filePath\)/,
)
assert.match(
  source('server/api/mandarin/audio/[id].get.ts'),
  /readContentFile\(asset\.filePath\)/,
)

/* -- backfill covers both tables ------------------------------------------- */

const endpoint = source('server/api/admin/art-media/offload-batch.post.ts')
assert.match(
  endpoint,
  /body\.source === 'radio' \|\| body\.source === 'mandarin'/,
)
assert.match(endpoint, /moveContentBlobBatch\(/)

const backfill = source('server/utils/contentBlobBackfill.ts')
assert.match(
  backfill,
  /slimeRadioAudio\.updateMany\(\{\s*where: \{ entryId: row\.entryId, audioData: \{ not: null \} \}/,
)
assert.match(
  backfill,
  /mandarinAudioAsset\.updateMany\(\{\s*where: \{ id: row\.id, audioData: \{ not: null \} \}/,
)

const runner = readFileSync(
  resolve(process.cwd(), 'scripts/offload-art-media.sh'),
  'utf8',
)
for (const name of ["source: 'art'", "source: 'radio'", "source: 'mandarin'"]) {
  assert.ok(runner.includes(name), `runner loops over ${name}`)
}

console.log('content file store: ok')
