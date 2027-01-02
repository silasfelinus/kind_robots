import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

for (const library of [
  {
    file: 'ual1MotionPreviews.json',
    hash: '18ff1a7215f4852b320203e8aaf02a1578b5c8eef9027fbaedfcedc7b85a3ac2',
    joints: 53,
    clips: 46,
    still: new Set([
      'A_TPose',
      'Pistol_Aim_Down',
      'Pistol_Aim_Neutral',
      'Pistol_Aim_Up',
    ]),
  },
  {
    file: 'ual2MotionPreviews.json',
    hash: 'ec0e40d6d78fe9aaad59e322f40865a8675c22f0745e291622e54520391a9217',
    joints: 65,
    clips: 43,
    still: new Set(['A_TPose']),
  },
]) {
  const data = JSON.parse(
    await readFile(new URL('../' + library.file, import.meta.url), 'utf8'),
  )
  test('pins every original clip from ' + library.file, () => {
    assert.equal(data.archiveSha256, library.hash)
    assert.match(data.modelSha256, /^[a-f0-9]{64}$/)
    assert.equal(data.jointCount, library.joints)
    assert.equal(data.clips.length, library.clips)
    assert.equal(
      new Set(data.clips.map(({ name }) => name)).size,
      library.clips,
    )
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
      assert.equal(
        new Set(
          Array.from({ length: clip.frames }, (_, i) =>
            positions.subarray(i * stride, (i + 1) * stride).toString('hex'),
          ),
        ).size > 1,
        !library.still.has(clip.name),
        clip.name,
      )
    }
  })
}
