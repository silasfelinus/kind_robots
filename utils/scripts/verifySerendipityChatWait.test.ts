import assert from 'node:assert/strict'
import test from 'node:test'
import { CHAT_ART_HOLD_MS, chatArtHoldState } from '../chatArtHold'
import {
  chatPollDelay,
  chatWaitLine,
  isChatWait,
  SERENDIPITY_CHAT_WAIT_MS,
} from '../serendipityChatReceipt'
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
