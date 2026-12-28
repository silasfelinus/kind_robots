import { posthumousPortrait } from '../shiftingDesks/posthumousArt'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  choosePosthumous,
  openPosthumousFile,
  POSTHUMOUS_AFFAIRS,
  posthumousCallbacks,
  posthumousChoices,
  posthumousSourceFromArchive,
  posthumousSourceFromRun,
  readPosthumousSidecar,
  savePosthumousProgress,
  type PosthumousProgress,
} from '../shiftingDesks/posthumousAffairs'
import { emptyRewardArchive, receiptFor } from '../shiftingDesks/rewards'
import {
  ENDINGS,
  isHarmful,
  METERS,
  METER_LIMITS,
  newRun,
  type RunState,
} from '../shiftingDesks/rules'

const stamp = '2026-12-27T21:09:00.000Z'
const ordinary: RunState = {
  ...newRun('posthumous:fixture', 'intern'),
  status: 'eliminated',
}
const filed = receiptFor(ordinary, stamp)!
const archive = { ...emptyRewardArchive(), runs: [filed] }
const secret = { ...ordinary, flags: ['wearing-a-dead-mans-badge'] }

test('only a filed ordinary ending opens the route; legacy aids stay unavailable', () => {
  assert.equal(ENDINGS.length, 11)
  assert.equal(posthumousSourceFromRun(ordinary, emptyRewardArchive()), null)
  assert.equal(posthumousSourceFromRun(secret, archive), null)
  assert.equal(posthumousSourceFromArchive(receiptFor(secret, stamp)!), null)
  const legacy = posthumousSourceFromArchive({
    ...filed,
    id: ordinary.seed + ':position-eliminated',
  })!
  assert.equal(legacy.seed, ordinary.seed)
  assert.deepEqual(Object.values(legacy.aids), [false, false])
  const live = posthumousSourceFromRun(
    { ...ordinary, societyStatus: 'betrayed', mutationUsed: true },
    archive,
  )!
  assert.deepEqual(Object.values(live.aids), [false, false])
  const fresh = posthumousSourceFromRun(
    {
      ...ordinary,
      favorUsed: false,
      mutationUsed: false,
      societyStatus: 'active',
    },
    archive,
  )!
  assert.deepEqual(Object.values(fresh.aids), [true, true])
})

test('all 1,152 legal paths are harmful, deterministic, bounded and isolated', () => {
  const before = JSON.stringify([ordinary, archive])
  const flags = POSTHUMOUS_AFFAIRS.callbacks.map((row) => row.flag)
  let paths = 0
  const reached = new Set<string>()
  for (let mask = 0; mask < 16; mask++) {
    for (let aids = 0; aids < 4; aids++) {
      const source = posthumousSourceFromArchive({
        ...filed,
        flags: flags.filter((_, i) => !!(mask & (1 << i))),
      })!
      source.aids = {
        'unused-society-favor': !!(aids & 1),
        'unused-mutation': !!(aids & 2),
      }
      const walk = (progress: PosthumousProgress) => {
        if (progress.receipt) {
          paths++
          reached.add(progress.receipt.outcomeId)
          assert.equal(progress.trail.length, 3)
          assert.equal(progress.burdens.length, 3)
          assert.equal(
            choosePosthumous(progress, 'exit-interview', 'accept-deletion'),
            progress,
          )
          const restored = readPosthumousSidecar(
            savePosthumousProgress(progress, [progress.receipt]),
          )!
          assert.deepEqual(restored.progress, progress)
          assert.deepEqual(restored.receipts, [progress.receipt])
          return
        }
        const scene = progress.sceneId!
        const available = posthumousChoices(progress)
        assert.ok(available.filter((row) => !row.lockedReason).length >= 2)
        assert.equal(
          posthumousCallbacks(progress).length,
          POSTHUMOUS_AFFAIRS.callbacks.filter(
            (item) => item.scene === scene && source.flags.includes(item.flag),
          ).length,
        )
        for (const choice of available) {
          assert.equal(isHarmful(choice.effect), true)
          const next = choosePosthumous(progress, scene, choice.id)
          if (choice.lockedReason) {
            assert.equal(next, progress)
            continue
          }
          assert.notEqual(next, progress)
          assert.equal(choosePosthumous(next, scene, choice.id), next)
          assert.equal(next.meters.successors, 0)
          for (const meter of METERS) {
            const { min, max } = METER_LIMITS[meter]
            assert.ok(next.meters[meter] >= min && next.meters[meter] <= max)
          }
          if (choice.consume) assert.equal(next.aids[choice.consume], false)
          walk(next)
        }
      }
      walk(openPosthumousFile(source))
    }
  }
  assert.equal(paths, 1152)
  assert.deepEqual(
    [...reached].sort(),
    POSTHUMOUS_AFFAIRS.outcomes.map((item) => item.id).sort(),
  )
  assert.equal(JSON.stringify([ordinary, archive]), before)
})

test('sidecar restore rejects malformed trails and rebuilds edited derived fields', () => {
  const source = posthumousSourceFromArchive(filed)!
  const first = openPosthumousFile(source)
  assert.equal(
    choosePosthumous(first, 'waiting-room', 'invent-a-choice'),
    first,
  )
  const second = choosePosthumous(first, 'waiting-room', 'certify-memory')
  const save = savePosthumousProgress(second)
  assert.equal(readPosthumousSidecar({ ...save, version: 2 }), null)
  assert.equal(readPosthumousSidecar({ ...save, trail: ['call-favor'] }), null)
  assert.equal(
    readPosthumousSidecar({ ...save, trail: [...save.trail, 'call-favor'] }),
    null,
  )
  assert.equal(
    readPosthumousSidecar({
      ...save,
      source: { ...source, endingId: 'posthumous-affairs' },
    }),
    null,
  )
  assert.deepEqual(
    readPosthumousSidecar({
      ...save,
      meters: { successors: 99 },
      burdens: ['fake'],
      receiptTrails: [['invalid']],
    }),
    { version: 1, progress: second, receipts: [] },
  )
})

test('all six authored portrait slots map to distinct approved images', () => {
  const slots = [
    ...POSTHUMOUS_AFFAIRS.scenes.map((scene) => scene.id),
    ...POSTHUMOUS_AFFAIRS.outcomes.map((outcome) => outcome.id),
  ]
  const images = slots.map(posthumousPortrait)
  assert.equal(slots.length, 6)
  assert.equal(new Set(images).size, 6)
  for (const image of images)
    assert.match(
      image ?? '',
      /^https:\/\/media\.acrocatranch\.com\/images\/generated\/2026\/12\/artimage-291(?:489|49[0-4])-[a-f0-9]+\.webp$/,
    )
  assert.equal(posthumousPortrait('posthumous-affairs'), null)
  assert.equal(posthumousPortrait('toString'), null)
})
