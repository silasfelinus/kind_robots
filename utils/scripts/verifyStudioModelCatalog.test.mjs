import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  parsePolyHavenModels,
  requestPolyHavenModels,
} from '../../server/utils/polyHavenStudioCatalog.ts'
import {
  STUDIO_CATALOG_PAGE_SIZE,
  filterStudioCatalog,
} from '../studioModelCatalog.ts'

test('keeps every eligible model, only trust provider thumbnail locations, and supports case-insensitive search', () => {
  const models = parsePolyHavenModels({
    ArmChair_01: {
      type: 2,
      name: 'Arm Chair 01',
      categories: ['furniture', 'seating'],
      tags: ['worn', 'gothic'],
      thumbnail_url:
        'https://cdn.polyhaven.com/asset_img/thumbs/ArmChair_01.png?width=256',
    },
    egg: {
      type: 2,
      name: 'An egg',
      category: 'Produce/Food',
      thumbnail_url: 'https://untrusted.test/asset_img/thumbs/egg.png',
    },
    wrong_image: {
      type: 2,
      name: 'Unrelated thumbnail',
      thumbnail_url: 'https://cdn.polyhaven.com/asset_img/thumbs/wrong.png',
    },
    '/outside': { type: 2, name: 'Broken ID' },
    texture: { type: 1, name: 'Texture' },
    ambient: { type: 0, name: 'HDRI' },
    ...Object.fromEntries(
      Array.from({ length: 50 }, (_, index) => [
        'extra_' + index,
        { type: 2, name: 'Extra model ' + index },
      ]),
    ),
  })
  assert.equal(models.length, 53)
  assert.ok(
    filterStudioCatalog(models, 'extra model', '').length >
      STUDIO_CATALOG_PAGE_SIZE,
  )
  assert.equal(models.find(({ id }) => id === 'egg').thumbnail, null)
  assert.equal(models.find(({ id }) => id === 'wrong_image').thumbnail, null)
  const [chair] = filterStudioCatalog(models, ' GOTHIC arm 01 ', 'seating')
  assert.equal(chair.sourceUrl, 'https://polyhaven.com/a/ArmChair_01')
  assert.match(chair.thumbnail, /^https:\/\/cdn\.polyhaven\.com\//)
  assert.equal(filterStudioCatalog(models, 'arm', 'Produce').length, 0)
})

test('requests official model-only catalog with app User-Agent and refuses bad, empty or unbounded responses', async () => {
  const result = await requestPolyHavenModels(async (url, init) => {
    assert.equal(url, 'https://api.polyhaven.com/assets?t=models')
    assert.match(init.headers['User-Agent'], /KindRobots.*kindrobots\.org/)
    assert.equal(init.redirect, 'error')
    return Response.json({ fern: { type: 2, name: 'Fern' } })
  })
  assert.deepEqual(
    result.map(({ id }) => id),
    ['fern'],
  )
  await assert.rejects(
    requestPolyHavenModels(async () => Response.json([])),
    /Invalid/,
  )
  await assert.rejects(
    requestPolyHavenModels(async () => Response.json({})),
    /No usable/,
  )
  await assert.rejects(
    requestPolyHavenModels(
      async () => new Response('x'.repeat(5 * 1024 * 1024)),
    ),
    /limit/,
  )
  await assert.rejects(
    requestPolyHavenModels(async () => new Response(null, { status: 503 })),
    /unavailable/,
  )
})
