import assert from 'node:assert/strict'
import {
  alexandriaFailure,
  normalizeAlexandriaSnapshot,
} from '../alexandriaHealth'

const observedAt = '2026-12-17T20:00:00.000Z'
const now = Date.parse(observedAt)
const fixture = {
  observedAt,
  cpuPercent: 31.5,
  memory: { usedBytes: 40, totalBytes: 100 },
  pools: [{ name: 'array', usedBytes: 250, totalBytes: 500 }],
  containers: [
    {
      name: 'KindRobots',
      state: 'running',
      restarts: 0,
      health: 'healthy',
      environment: 'not included',
    },
  ],
  uptimeSeconds: 1000,
  activeAlarmCount: 0,
}
const live = normalizeAlexandriaSnapshot(fixture, now)
assert.equal(live.state, 'live')
assert.equal(live.snapshot?.cpuPercent, 31.5)
assert.equal(live.snapshot?.containers?.[0]?.restarts, 0)
assert.doesNotMatch(JSON.stringify(live), /environment|not included/)
assert.equal(normalizeAlexandriaSnapshot(fixture, now + 120001).state, 'stale')
assert.equal(normalizeAlexandriaSnapshot(fixture, now - 6000).snapshot, null)
assert.equal(
  normalizeAlexandriaSnapshot({ observedAt: 'invalid' }, now).state,
  'unavailable',
)
const unknown = normalizeAlexandriaSnapshot({ observedAt }, now)
assert.equal(unknown.state, 'partial')
assert.equal(unknown.snapshot?.cpuPercent, null)
assert.equal(unknown.snapshot?.containers, null)
assert.equal(unknown.snapshot?.activeAlarmCount, null)
assert.deepEqual(
  normalizeAlexandriaSnapshot({ ...fixture, containers: [] }, now).snapshot
    ?.containers,
  [],
)
assert.equal(
  normalizeAlexandriaSnapshot({ ...fixture, cpuPercent: 101 }, now).snapshot
    ?.cpuPercent,
  null,
)
assert.equal(
  normalizeAlexandriaSnapshot(
    { ...fixture, memory: { usedBytes: 101, totalBytes: 100 } },
    now,
  ).snapshot?.memory,
  null,
)
assert.equal(
  normalizeAlexandriaSnapshot(
    { ...fixture, pools: [...fixture.pools, ...fixture.pools] },
    now,
  ).snapshot?.pools,
  null,
)
assert.equal(
  normalizeAlexandriaSnapshot(
    { ...fixture, containers: Array(257).fill(fixture.containers[0]) },
    now,
  ).snapshot?.containers,
  null,
)
assert.equal(
  normalizeAlexandriaSnapshot(
    { ...fixture, containers: [{ name: 'test', state: 'not-a-state' }] },
    now,
  ).snapshot?.containers?.[0]?.state,
  'unknown',
)
assert.equal(
  normalizeAlexandriaSnapshot(
    { ...fixture, containers: [{ name: '/secret/path' }] },
    now,
  ).snapshot?.containers,
  null,
)
for (const state of ['unavailable', 'unauthorized', 'unconfigured'] as const) {
  assert.deepEqual(alexandriaFailure(state), { state, snapshot: null })
}
console.log('Alexandria snapshot normalization: ok')
