import assert from 'node:assert/strict'
import test from 'node:test'
import {
  keepLoadedModel,
  SMART_QUEUE_MAX_BYPASS,
} from '../../server/utils/artJobQueueAffinity'
import {
  artFinishLabel,
  artJobClock,
  artJobWork,
  artTimeLabel,
  artTimeLeftLabel,
  checkArtClock,
  drawingOrder,
  estimateArtQueue,
  latestBatch,
  type ArtJobTiming,
  type FinishedArtJob,
  type QueuedArtJob,
} from '../artQueueEstimate'

const SECOND = 1000
const now = Date.parse('2026-12-28T20:00:00Z')
const still: ArtJobTiming = { model: 'krea', work: 8, kind: 'krea|still' }
const clip: ArtJobTiming = { model: 'wan', work: 800, kind: 'wan|clip' }

function finished(timing: ArtJobTiming, seconds: number[], gap = 0) {
  let at = now
  return seconds.map((took, index): FinishedArtJob => {
    const finishedAt = at
    const startedAt = finishedAt - took * SECOND
    at = startedAt - gap * SECOND
    return { ...timing, id: 1000 - index, startedAt, finishedAt }
  })
}

function waiting(id: number, over: Partial<QueuedArtJob> = {}): QueuedArtJob {
  return {
    id,
    priority: 0,
    first: false,
    source: '1|dreams',
    createdAt: now - 3_600_000 + id * SECOND,
    affinity: 'krea+lora',
    modelKey: 'krea',
    timing: still,
    ...over,
  }
}

const relayOrder = (jobs: QueuedArtJob[], loaded: QueuedArtJob | null = null) =>
  drawingOrder(
    jobs,
    loaded,
    (next, last) => (last ? (keepLoadedModel(next, last)?.index ?? 0) : 0),
    SMART_QUEUE_MAX_BYPASS + 1,
  )

test('a clip and a still are each timed by their own kind', () => {
  const clock = artJobClock([
    ...finished(still, [100, 120, 140]),
    ...finished(clip, [1700, 1800, 1900]),
  ])
  assert.equal(clock.seconds(still), 120)
  assert.equal(clock.seconds(clip), 1800)
})

test('one job that sat through a restart does not move the average', () => {
  const clock = artJobClock(finished(still, [100, 120, 40_000, 140]))
  assert.equal(clock.seconds(still), 120)
})

test('a new size borrows its model, and a new model is never guessed', () => {
  const clock = artJobClock(finished(still, [100, 100, 100]))
  const twice = { model: 'krea', work: 16, kind: 'krea|large' }
  const vast = { model: 'krea', work: 800, kind: 'krea|vast' }
  assert.equal(clock.seconds(twice), 200)
  assert.equal(clock.seconds(vast), null)
  assert.equal(clock.seconds(clip), null)
  assert.equal(artJobClock(finished(still, [100, 100])).seconds(still), null)
})

test('the latest batch is what was queued together last, from one source', () => {
  const old = waiting(1, { createdAt: now - 7_200_000 })
  const other = waiting(11, { source: '1|holodeck' })
  const batch = latestBatch([old, waiting(10), other, waiting(12)])
  assert.deepEqual(
    batch.map((job) => job.id),
    [12, 10],
  )
  assert.deepEqual(latestBatch([]), [])
})

test('priority comes first, then the loaded model, then age', () => {
  const flux = { affinity: 'flux', modelKey: 'flux' }
  const jobs = [
    waiting(1, flux),
    waiting(2),
    waiting(3, flux),
    waiting(4, { ...flux, priority: 100 }),
    waiting(5, { priority: -20 }),
    waiting(6, { first: true, priority: -100 }),
  ]
  assert.deepEqual(
    relayOrder(jobs, waiting(0)).map((job) => job.id),
    [6, 4, 1, 3, 2, 5],
  )
  assert.equal(relayOrder(jobs).length, jobs.length)
})

test('a model run cannot reach past the claim route limit', () => {
  const jobs = Array.from({ length: 40 }, (_, index) =>
    waiting(index + 1, { affinity: `a${index}`, modelKey: `m${index}` }),
  )
  jobs[30] = waiting(31)
  assert.equal(relayOrder(jobs, waiting(0))[0]!.id, 1)
  jobs[24] = waiting(25)
  assert.equal(relayOrder(jobs, waiting(0))[0]!.id, 25)
})

test('the latest batch waits for the jobs drawn before it', () => {
  const past = finished(still, Array(10).fill(100), 20)
  const earlier = [1, 2, 3].map((id) => waiting(id, { source: '1|other' }))
  const batch = [10, 11].map((id) => waiting(id))
  const running = {
    ...waiting(4, { source: '1|other' }),
    startedAt: now - 40 * SECOND,
  }
  const run = (order: QueuedArtJob[]) =>
    estimateArtQueue({ running: [running], order, finished: past, now })
  const behind = run(relayOrder([...earlier, ...batch]))
  assert.equal(behind.batch?.seconds, 60 + 5 * 120)
  assert.equal(behind.batch?.ahead, 4)
  const promoted = run(
    relayOrder([
      ...earlier,
      ...batch.map((job) => ({ ...job, priority: 100 })),
    ]),
  )
  assert.equal(promoted.batch?.seconds, 60 + 2 * 120)
  assert.equal(promoted.all.seconds, 60 + 5 * 120)
})

test('jobs with no history are counted apart, and too many hide the time', () => {
  const past = finished(still, Array(10).fill(100))
  const run = (order: QueuedArtJob[]) =>
    estimateArtQueue({ running: [], order, finished: past, now }).all
  const some = run([waiting(1), waiting(2), waiting(3, { timing: clip })])
  assert.deepEqual(some, { jobs: 3, seconds: 200, unknown: 1 })
  const most = run([
    waiting(1),
    waiting(2, { timing: clip }),
    waiting(3, { timing: clip }),
  ])
  assert.deepEqual(most, { jobs: 3, seconds: null, unknown: 2 })
  const mixed = [1, 2, 3, 4].map((id) => waiting(id, { source: '1|other' }))
  const behind = estimateArtQueue({
    running: [],
    order: [...mixed, waiting(9, { timing: clip })],
    finished: past,
    now,
  })
  assert.deepEqual(behind.batch, {
    jobs: 1,
    seconds: null,
    unknown: 1,
    ahead: 4,
  })
  assert.equal(behind.all.seconds, 400)
  assert.deepEqual(run([]), { jobs: 0, seconds: 0, unknown: 0 })
})

test('the check guesses the newest jobs only from older ones', () => {
  const past = finished(still, [
    ...(Array(30).fill(200) as number[]),
    ...(Array(30).fill(100) as number[]),
  ])
  assert.deepEqual(checkArtClock(past), { jobs: 30, guessed: 3000, took: 6000 })
  assert.equal(checkArtClock(past.slice(0, 30)), null)
})

test('a job says how much there is to draw in its workflow or its payload', () => {
  const workflow = {
    1: {
      class_type: 'EmptyLatentImage',
      inputs: { width: 1024, height: 512, batch_size: 1 },
    },
    2: { class_type: 'KSampler', inputs: { steps: 8, model: ['3', 0] } },
  }
  assert.equal(artJobWork({ width: 1, workflow })?.work, 1024 * 512 * 8)
  const video = {
    1: { inputs: { width: 640, height: 480, length: 81 } },
    2: { inputs: { steps: 20 } },
  }
  assert.equal(artJobWork({ workflow: video })?.work, 640 * 480 * 81 * 20)
  assert.equal(
    artJobWork({ width: 512, height: 512, steps: 10 })?.work,
    512 * 512 * 10,
  )
  assert.equal(artJobWork({ promptString: 'Private forum' }), null)
})

test('times read plainly, and a stopped queue gives no clock time', () => {
  assert.deepEqual([20, 600, 1500, 7800, 50_400, 183_600].map(artTimeLabel), [
    'under a minute',
    '10 min',
    '25 min',
    '2 h 10 min',
    '14 h',
    '2 days 3 h',
  ])
  const noon = new Date(2026, 11, 28, 12, 0)
  assert.match(artFinishLabel(7800, noon), /^2:10/)
  assert.match(artFinishLabel(86_400, noon), /^Tue 12:00/)
  assert.equal(artFinishLabel(2 * 86_400, noon), 'Wed')
  assert.equal(artFinishLabel(8 * 86_400, noon), 'Jan 5')
  const left = { jobs: 4, seconds: 7800, unknown: 0 }
  assert.match(artTimeLeftLabel(left, null, noon), /^about 2 h 10 min, 2:10/)
  assert.equal(
    artTimeLeftLabel(left, 'chat-hold', noon),
    'about 2 h 10 min of drawing',
  )
  assert.equal(
    artTimeLeftLabel({ ...left, unknown: 1 }, 'call', noon),
    'at least 2 h 10 min of drawing',
  )
  assert.equal(
    artTimeLeftLabel({ ...left, seconds: null }, null, noon),
    'too few past jobs to tell',
  )
})
