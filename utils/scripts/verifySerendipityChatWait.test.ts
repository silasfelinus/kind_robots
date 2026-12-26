import assert from 'node:assert/strict'
import test from 'node:test'
import { CHAT_ART_HOLD_MS, chatArtHoldState } from '../chatArtHold'
import {
  chatFailureLine,
  chatPollDelay,
  chatProblemLine,
  chatWaitLine,
  isChatWait,
  SERENDIPITY_CHAT_WAIT_MS,
} from '../serendipityChatReceipt'
import { CHAT_WORKER_GRACE_MS, chatWorkerWait } from '../serendipityWorkerWait'
import { mouthDrawingLine, mouthDrawingState } from '../serendipityMouthArt'
import { githubOperationsAllowlist } from '../../server/utils/serendipityGithubReadiness'

const now = new Date('2026-12-22T04:00:00Z')

test('a chat turn outlives a long render', () => {
  assert.ok(SERENDIPITY_CHAT_WAIT_MS >= 30 * 60_000)
  assert.match(chatWaitLine('picture', 'Serendipity', 0), /as soon as/)
  assert.match(chatWaitLine('art-paused', 'Sabrina', 0), /resumed/)
  assert.equal(chatWaitLine(null, 'Serendipity', 5000), '')
  assert.notEqual(chatWaitLine(null, 'Serendipity', 30_000), '')
  assert.equal(isChatWait('something'), false)
  assert.equal(chatPollDelay('CLAIMED', 600_000), 1100)
  assert.equal(chatPollDelay('PENDING', 600_000), 3000)
})

test('a lost reply says what happened, never the worker’s own words', () => {
  const lines = [
    'TextJob deadline passed before completion.',
    'TextJob lease expired on its final attempt.',
    'Local text generation failed',
    null,
    'Home engine problem: Ollama release not verified',
  ].map(chatFailureLine)
  assert.equal(new Set(lines).size, 5)
  for (const line of lines) {
    assert.match(line, /Send it again/)
    assert.doesNotMatch(line, /TextJob|lease|attempt/i)
  }
})

test('the chat hold ends by itself and by hand', () => {
  const row = { paused: true, pausedBy: 'silas', pausedAt: now }
  assert.equal(chatArtHoldState(row, now).held, true)
  assert.equal(
    chatArtHoldState(row, new Date(now.getTime() + CHAT_ART_HOLD_MS)).held,
    false,
  )
  assert.equal(chatArtHoldState({ ...row, paused: false }, now).held, false)
  assert.equal(chatArtHoldState(null, now).held, false)
})

test('mouth drawings say where they are', () => {
  assert.equal(mouthDrawingState(undefined), 'missing')
  assert.equal(
    mouthDrawingState({ status: 'DONE', artImageId: null }),
    'failed',
  )
  assert.equal(
    mouthDrawingLine(['drawn', 'waiting', 'waiting']),
    '1 drawn, 2 waiting in the Art Queue',
  )
})

test('GitHub repositories default to the owner’s own and stay overridable', () => {
  assert.deepEqual(githubOperationsAllowlist(undefined), [
    'silasfelinus/kind_robots',
    'silasfelinus/conductor',
    'silasfelinus/holodeck',
  ])
  assert.deepEqual(githubOperationsAllowlist('a/b'), ['a/b'])
})

test('the page says what keeps the home computer from answering', () => {
  const uptime = CHAT_WORKER_GRACE_MS * 10
  const worker = {
    live: true,
    models: ['qwen3:4b'],
    gpu: { state: 'art', reason: null as string | null },
    lastTurnAt: new Date(now.getTime() - 5000) as Date | null,
  }
  const wait = (change: object, up = uptime) =>
    chatWorkerWait([{ ...worker, ...change }], 'qwen3:4b', up, now)
  const hold = (reason: string) => wait({ gpu: { state: 'hold', reason } })

  assert.equal(wait({}), null)
  assert.equal(chatWorkerWait([], null, uptime, now), 'away')
  assert.equal(wait({ live: false }), 'away')
  // A server that just started has heard from nobody yet.
  assert.equal(chatWorkerWait([], null, 1000, now), null)
  // The heartbeat goes on after the job loop stops asking for work.
  const old = new Date(now.getTime() - CHAT_WORKER_GRACE_MS - 1)
  assert.equal(wait({ lastTurnAt: old }), 'stalled')
  assert.equal(wait({ lastTurnAt: null }), 'stalled')
  assert.equal(wait({ lastTurnAt: null }, 1000), null)
  // These are the relay scheduler's own words (Conductor gpu_scheduler.py).
  assert.equal(hold('insufficient free VRAM after ComfyUI /free'), 'gpu-full')
  assert.equal(hold('GPU lease held by another consumer'), 'gpu-busy')
  assert.equal(hold('ComfyUI busy at the boundary'), 'gpu-busy')
  assert.equal(hold('waiting for model inventory'), 'model-offline')
  assert.equal(
    wait({ gpu: { state: 'quarantined', reason: 'x' } }),
    'gpu-stuck',
  )
  assert.equal(wait({ gpu: { state: 'text', reason: null } }), null)
  assert.equal(wait({ models: ['other'] }), 'model-missing')

  for (const reason of ['away', 'stalled', 'gpu-full', 'gpu-busy'] as const) {
    assert.equal(isChatWait(reason), true)
    assert.match(chatProblemLine(reason, 'Sabrina'), /Sabrina/)
    assert.equal(chatWaitLine(reason, 'Sabrina', 5000), '')
    assert.match(chatWaitLine(reason, 'Sabrina', 30_000), /Sabrina/)
  }
})
