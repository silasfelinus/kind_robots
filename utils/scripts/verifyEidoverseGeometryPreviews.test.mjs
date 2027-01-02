import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { readEidoverseToolkitModels } from '../../server/utils/eidoverseToolkitStudioCatalog.ts'
import { readEidoverseStudioModels } from '../../server/utils/eidoverseStudioCatalog.ts'
import { createEidoverseGeometryPreviews } from '../../server/utils/eidoverseGeometryPreviews.ts'

const data = (file) =>
  readFile(new URL('../../server/utils/' + file, import.meta.url), 'utf8').then(
    JSON.parse,
  )
const toolkit = await data('eidoverseToolkitManifest.json')
const worlds = await data('eidoverseCostumeSources.json')
const receipt = await data('eidoverseGeometryPreviews.json')
const geometry = createEidoverseGeometryPreviews(receipt.items)

test('all 41 local thumbnails pin verified source bytes and leave 98 upstream thumbnails intact', async () => {
  assert.equal(receipt.sourceCommit, toolkit.commit)
  assert.equal(receipt.items.length, 41)
  const modeled = readEidoverseToolkitModels(toolkit, geometry)
  assert.equal(modeled.length, 139)
  assert.equal(modeled.filter((item) => item.thumbnail).length, 139)
  assert.equal(
    modeled.filter((item) => item.previewKind === 'geometry').length,
    37,
  )
  assert.equal(
    modeled.filter((item) => item.previewKind === 'geometry-detail').length,
    4,
  )
  for (const item of receipt.items) {
    const shape = toolkit.models.find(
      (model) =>
        model.path
          .slice('eidoverse/assets/models/'.length, -4)
          .replaceAll('/', '--') === item.id,
    )
    assert.equal(shape.preview, null)
    assert.equal(shape.sha, item.modelBlob)
    const file = await readFile(
      new URL(
        '../../public/holodeck/catalog/eidoverse-toolkit/' + item.id + '.webp',
        import.meta.url,
      ),
    )
    assert.equal(file.subarray(0, 4).toString(), 'RIFF')
    assert.equal(file.subarray(8, 12).toString(), 'WEBP')
    assert.equal(file.length, item.bytes)
    assert.equal(
      createHash('sha256').update(file).digest('hex'),
      item.previewSha256,
    )
    assert.equal(geometry(item.id, '0'.repeat(40)), null)
  }
  const production = readEidoverseStudioModels(worlds, geometry)
  assert.equal(production.filter((item) => item.thumbnail).length, 59)
  assert.deepEqual(
    production.filter((item) => item.previewKind).map((item) => item.id),
    ['corn_cob_low'],
  )
})
