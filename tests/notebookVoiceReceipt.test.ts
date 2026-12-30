import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import {
  matchingVoiceSources,
  notebookVoiceReceipt,
} from '../server/utils/notebookVoiceReceipt'

test('receipt resolution keeps prior voice imports and does not associate an ordinary or foreign note', () => {
  const account = 7
  const origin = 23
  const digest = createHash('sha256')
    .update('notebook-voice:7:23')
    .digest('hex')
  assert.equal(
    notebookVoiceReceipt(account, origin).replaceAll('-', ''),
    digest.slice(0, 32),
  )
  const own = notebookVoiceReceipt(account, origin)
  const foreign = notebookVoiceReceipt(8, origin)
  const unrelated = 'c172ea01-93d9-42e9-8e85-431a983edf8d'
  assert.deepEqual(
    matchingVoiceSources(account, [own, foreign, unrelated], [origin, 24]),
    [{ threadId: origin, requestId: own }],
  )
  assert.deepEqual(matchingVoiceSources(account, [own], [24]), [])
})
