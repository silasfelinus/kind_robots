import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  InvalidRuntimeMeshQuery,
  runtimeMeshCatalogPage,
} from '../server/utils/runtimeMeshCatalogPage.ts'

const allow = async () => undefined
const runtime = { bytes: 256, sha256: 'a'.repeat(64), triangles: 16 }
const rows = Array.from({ length: 50 }, (_, index) => ({ id: 50 - index }))
const read = async ({
  id,
  before,
  take,
}: {
  id?: number
  before?: number
  take: number
}) =>
  rows
    .filter((row) =>
      id === undefined ? row.id < (before ?? 51) : row.id === id,
    )
    .slice(0, take)

test('runtime catalogue denies before any data access, even for an exact ID', async () => {
  const deny = async () => {
    throw new Error('Admin required')
  }
  for (const query of [{}, { id: '5' }, { before: '27' }])
    await assert.rejects(
      runtimeMeshCatalogPage(
        query,
        deny,
        async () => assert.fail(),
        () => assert.fail(),
      ),
      /Admin required/,
    )
})

test('sparse bounded windows advance without leaking unreviewed, private or oversized assets', async () => {
  const candidate = ({ id }: { id: number }) =>
    id % 5 === 0 && id > 26
      ? null // no reviewed catalogue entry
      : {
          id,
          title: id > 26 ? 'not for the room' : 'reviewed ' + id,
          eligible: id <= 26 || id % 2 === 1,
          runtime:
            id <= 26
              ? runtime
              : id % 3 === 0
                ? { ...runtime, triangles: 10001 }
                : { ...runtime, bytes: 16 * 1024 * 1024 + 1 },
          path: 'never emit source file details',
        }
  const first = await runtimeMeshCatalogPage(
    {},
    allow,
    async (window) => {
      assert.equal(window.take, 25)
      return read(window)
    },
    candidate,
  )
  assert.deepEqual(first, { data: [], next: 27 })
  const second = await runtimeMeshCatalogPage(
    { before: String(first.next) },
    allow,
    read,
    candidate,
  )
  assert.equal(second.data.length, 24)
  assert.equal(second.next, 3)
  assert.deepEqual(second.data[0], { id: 26, title: 'reviewed 26', runtime })
  const third = await runtimeMeshCatalogPage(
    { before: String(second.next) },
    allow,
    read,
    candidate,
  )
  assert.deepEqual(
    third.data.map((row) => row.id),
    [2, 1],
  )
  assert.equal(third.next, null)
  const exact = await runtimeMeshCatalogPage(
    { id: '2' },
    allow,
    async (window) => {
      assert.equal(window.take, 1)
      return read(window)
    },
    candidate,
  )
  assert.deepEqual(exact, {
    data: [{ id: 2, title: 'reviewed 2', runtime }],
    next: null,
  })
})

test('SQL Int overflow and malformed positions are rejected before reading', async () => {
  for (const query of [
    { id: '2147483648' },
    { before: '2147483648' },
    { before: ['50', '25'] },
    { before: '50', id: '5' },
  ])
    await assert.rejects(
      runtimeMeshCatalogPage(
        query,
        allow,
        async () => assert.fail(),
        () => assert.fail(),
      ),
      InvalidRuntimeMeshQuery,
    )
})
