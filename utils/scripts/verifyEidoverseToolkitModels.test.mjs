import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { readEidoverseToolkitModels } from '../../server/utils/eidoverseToolkitStudioCatalog.ts'

const manifest = JSON.parse(
  await readFile(
    new URL(
      '../../server/utils/eidoverseToolkitManifest.json',
      import.meta.url,
    ),
    'utf8',
  ),
)
test('retains all official Toolkit model-directory items without conflating the Worlds fork', async () => {
  const models = readEidoverseToolkitModels(manifest)
  assert.equal(models.length, 139)
  assert.equal(models.filter((model) => model.thumbnail).length, 98)
  assert.equal(new Set(models.map((model) => model.id)).size, 139)
  const worlds = JSON.parse(
    await readFile(
      new URL(
        '../../server/utils/eidoverseCostumeSources.json',
        import.meta.url,
      ),
      'utf8',
    ),
  ).entries.filter((entry) => entry.kind === 'glb')
  assert.equal(worlds.length, 59)
  assert.ok(
    worlds.every((entry) =>
      manifest.models.some(
        (model) =>
          model.path === entry.path &&
          model.sha === entry.sha &&
          model.bytes === entry.bytes,
      ),
    ),
  )
  assert.ok(
    models.every(
      (model) =>
        model.sourceUrl.startsWith(
          'https://github.com/SkyeShark/eidoverse-video/blob/' +
            manifest.commit +
            '/eidoverse/assets/models/',
        ) && model.sourceUrl.endsWith('.glb'),
    ),
  )
  const plant = models.find((model) => model.id === 'houseplants--basil')
  assert.equal(plant.title, 'Basil')
  assert.deepEqual(plant.categories, ['houseplants'])
  assert.equal(plant.thumbnail, null)
  const scene = models.find((model) => model.id === 'ocean_human')
  assert.ok(
    scene.thumbnail.endsWith(
      '/eidoverse/assets/models/ocean_human_preview.jpg',
    ),
  )
})
test('rejects ambiguous references and leaves thumbnail gaps honest', () => {
  const model = manifest.models.find((m) => m.preview)
  assert.throws(
    () =>
      readEidoverseToolkitModels({
        ...manifest,
        commit: 'main',
      }),
    /pin/,
  )
  assert.throws(
    () =>
      readEidoverseToolkitModels({
        ...manifest,
        models: [
          { ...model, path: 'eidoverse/assets/models/../vrms/avatar.glb' },
        ],
      }),
    /model entry/,
  )
  assert.throws(
    () =>
      readEidoverseToolkitModels({
        ...manifest,
        models: [
          {
            ...model,
            preview: {
              ...model.preview,
              path: 'https://example.test/asset_preview.jpg',
            },
          },
        ],
      }),
    /thumbnail/,
  )
  assert.throws(
    () =>
      readEidoverseToolkitModels({
        ...manifest,
        models: [model, model],
      }),
    /Duplicate/,
  )
})
