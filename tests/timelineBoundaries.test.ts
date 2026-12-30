import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import {
  activeBoundaries,
  boundaryShard,
  boundaryYear,
  BOUNDARY_MAX_BYTES,
  type BoundaryRow,
} from '../utils/timelineOfEverything/boundaries'

const boundaries = (sourceYear: number) => {
  const shard = boundaryShard(sourceYear)!
  const file = readFileSync(
    new URL(
      `../public/timeline-of-everything/boundaries/v022/${shard}.bin`,
      import.meta.url,
    ),
  )
  assert.ok(file.byteLength < 200_000)
  const json = gunzipSync(file)
  assert.ok(json.byteLength <= BOUNDARY_MAX_BYTES)
  return activeBoundaries(
    JSON.parse(json.toString()) as BoundaryRow[],
    sourceYear,
  )
}

test('BCE labels map exactly, with no borrowed borders beyond source data', () => {
  assert.equal(boundaryYear(-3399 + 0.5), -3400)
  assert.equal(boundaryYear(0), -1)
  assert.equal(boundaryYear(1), 1)
  assert.equal(boundaryShard(boundaryYear(-3400)), null)
  assert.equal(boundaryShard(2025), null)
})

test('licensed atlas provides distinct ancient, early-modern and contemporary polity intervals', () => {
  const ancient = boundaries(-3000)
  const earlyModern = boundaries(1500)
  const contemporary = boundaries(2024)
  assert.ok(ancient.length > 0)
  assert.ok(earlyModern.length > ancient.length)
  assert.ok(contemporary.length > earlyModern.length)
  for (const [year, rows] of [
    [-3000, ancient],
    [1500, earlyModern],
    [2024, contemporary],
  ] as const) {
    for (const [from, to, rings] of rows) {
      assert.ok(from <= year && year <= to)
      for (const ring of rings) {
        assert.ok(ring.length >= 8 && ring.length % 2 === 0)
        assert.ok(
          ring.every(
            (n, i) =>
              Number.isInteger(n) && Math.abs(n) <= (i % 2 ? 9000 : 18000),
          ),
        )
        assert.deepEqual(ring.slice(0, 2), ring.slice(-2))
      }
    }
  }
})

test('every covered year resolves a bounded committed source shard', () => {
  const tested = new Set<number>()
  for (let year = -3400; year <= 2024; year++) {
    if (year === 0) continue
    const shard = boundaryShard(year)
    assert.notEqual(shard, null)
    if (tested.has(shard!)) continue
    tested.add(shard!)
    boundaries(year)
  }
})
