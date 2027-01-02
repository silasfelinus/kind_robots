import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import {
  combineStudioModelCatalogs,
  exactEidoverseOverlap,
} from '../../server/utils/combinedStudioModelCatalog.ts'
import { readEidoverseStudioModels } from '../../server/utils/eidoverseStudioCatalog.ts'
import { readEidoverseToolkitModels } from '../../server/utils/eidoverseToolkitStudioCatalog.ts'

const read = (name) =>
  readFile(new URL('../../server/utils/' + name, import.meta.url), 'utf8').then(
    JSON.parse,
  )
const worlds = await read('eidoverseCostumeSources.json')
const toolkit = await read('eidoverseToolkitManifest.json')
const duplicates = exactEidoverseOverlap(
  worlds.entries.filter(({ kind }) => kind === 'glb'),
  toolkit.models,
)
const collections = {
  'poly-haven': [
    {
      id: 'corn_cob_low',
      title: 'Corn',
      categories: [],
      tags: [],
      thumbnail: null,
      sourceUrl: 'https://polyhaven.com/a/corn_cob_low',
    },
  ],
  eidoverse: readEidoverseStudioModels(worlds),
  'eidoverse-toolkit': readEidoverseToolkitModels(toolkit),
}

test('joins whole sources without collapsing unrelated providers or duplicating exact Eidoverse files', () => {
  const result = combineStudioModelCatalogs(collections, duplicates)
  assert.equal(duplicates.size, 59)
  assert.equal(result.models.length, 140)
  assert.deepEqual(
    result.counts.map(({ listed, included }) => [listed, included]),
    [
      [1, 1],
      [59, 59],
      [139, 80],
    ],
  )
  const corn = result.models.filter(({ id }) => id === 'corn_cob_low')
  assert.equal(corn.length, 2)
  assert.deepEqual(
    corn.map(({ providers }) => providers),
    [['poly-haven'], ['eidoverse', 'eidoverse-toolkit']],
  )
})

test('preserves all available sources and marks unavailable ones, and never dedupes by title or path alone', () => {
  const result = combineStudioModelCatalogs(
    { ...collections, 'poly-haven': [] },
    duplicates,
    ['poly-haven'],
  )
  assert.equal(result.models.length, 139)
  assert.deepEqual(result.unavailable, ['poly-haven'])
  const [row] = toolkit.models
  assert.equal(
    exactEidoverseOverlap([row], [{ ...row, sha: 'a'.repeat(40) }]).size,
    0,
  )
  assert.equal(
    exactEidoverseOverlap([row], [{ ...row, bytes: row.bytes + 1 }]).size,
    0,
  )
  assert.equal(
    combineStudioModelCatalogs({ ...collections, eidoverse: [] }, duplicates)
      .models.length,
    140,
  )
})
