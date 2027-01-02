import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

const data = JSON.parse(
  await readFile(
    new URL('../ual2MotionPreviews.json', import.meta.url),
    'utf8',
  ),
)

test('pins the free UAL2 Standard archive and previews each genuine clip on the sampled rig', () => {
  assert.equal(
    data.archiveSha256,
    'ec0e40d6d78fe9aaad59e322f40865a8675c22f0745e291622e54520391a9217',
  )
  assert.match(data.modelSha256, /^[a-f0-9]{64}$/)
  assert.equal(data.jointCount, 65)
  assert.equal(data.clips.length, 43)
  assert.equal(new Set(data.clips.map(({ name }) => name)).size, 43)
  assert.ok(
    data.edges.flat().every((joint) => joint < data.previewJoints.length),
  )
  const stride = data.previewJoints.length * 2
  for (const clip of data.clips) {
    const positions = Buffer.from(clip.xy, 'base64')
    assert.equal(positions.length, clip.frames * stride, clip.name)
    assert.ok(
      positions.every((position) => position < data.viewSize),
      clip.name,
    )
    if (clip.name !== 'A_TPose' && clip.frames > 1)
      assert.ok(
        new Set(
          Array.from({ length: clip.frames }, (_, i) =>
            positions.subarray(i * stride, (i + 1) * stride).toString('hex'),
          ),
        ).size > 1,
        clip.name,
      )
  }
})
