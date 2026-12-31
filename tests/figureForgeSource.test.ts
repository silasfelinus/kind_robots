import { readFile } from 'node:fs/promises'
import { vettedFictionalFigureSource } from '../server/utils/figureForgeSource'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { normalizeFigureForgeSource } from '../server/utils/figureForgeSource'

const fixture = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: '#cca050' },
  })

const dataUrl = (bytes: Buffer) =>
  `data:image/jpeg;base64,${bytes.toString('base64')}`

test('normalizes synthetic JPEGs and strips EXIF before worker staging', async () => {
  const image = await fixture(128, 64)
    .jpeg()
    .withMetadata({ orientation: 1 })
    .toBuffer()
  assert.ok((await sharp(image).metadata()).exif)
  const result = await normalizeFigureForgeSource(dataUrl(image))
  const info = await sharp(
    Buffer.from(result.slice('data:image/jpeg;base64,'.length), 'base64'),
  ).metadata()
  assert.equal(info.format, 'jpeg')
  assert.equal(info.width, 128)
  assert.equal(info.height, 64)
  assert.equal(info.exif, undefined)
})

test('rejects malformed, spoofed, wide, and over-pixel-cap references', async () => {
  await assert.rejects(() =>
    normalizeFigureForgeSource('data:image/jpeg;base64,/9j/4A=='),
  )
  await assert.rejects(() =>
    normalizeFigureForgeSource('https://example.test/reference.jpg'),
  )
  for (const bytes of [
    await fixture(2, 2).png().toBuffer(),
    await fixture(1025, 8).jpeg().toBuffer(),
    await fixture(1025, 1025).jpeg().toBuffer(),
  ])
    await assert.rejects(() => normalizeFigureForgeSource(dataUrl(bytes)))
})

test('arbitrary PNGs and unverified URLs do not become anatomy sources', async () => {
  await assert.rejects(
    vettedFictionalFigureSource('data:image/png;base64,iVBORw0KGgo=', 'front'),
    /Unapproved/,
  )
  await assert.rejects(
    vettedFictionalFigureSource('https://example.com/file.png', 'front'),
    /Unapproved/,
  )
})

test(
  'approved Debbie original normalizes to distinct source views without retaining metadata',
  { skip: !process.env.FIGURE_FICTIONAL_FIXTURE },
  async () => {
    const file = await readFile(process.env.FIGURE_FICTIONAL_FIXTURE!)
    const source = 'data:image/png;base64,' + file.toString('base64')
    const views = await Promise.all(
      ['front', 'back', 'right'].map((view) =>
        vettedFictionalFigureSource(source, view as 'front' | 'back' | 'right'),
      ),
    )
    assert.equal(new Set(views).size, 3)
    for (const jpeg of views) {
      const meta = await sharp(
        Buffer.from(jpeg.split(',')[1]!, 'base64'),
      ).metadata()
      assert.equal(meta.format, 'jpeg')
      assert.equal(meta.height, 1024)
      assert.equal(meta.exif, undefined)
    }
    const changed = Buffer.from(file)
    changed[100] = changed[100]! ^ 1
    await assert.rejects(
      vettedFictionalFigureSource(
        'data:image/png;base64,' + changed.toString('base64'),
        'front',
      ),
      /Unapproved/,
    )
  },
)
