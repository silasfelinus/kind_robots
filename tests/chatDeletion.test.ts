import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  emptiedJob,
  sceneWithout,
  threadJobPrefixes,
} from '../utils/chatDeletion'
import { callJobKey } from '../utils/chatFriendCall'
import { replyJobKey } from '../utils/chatFriend'
import type { ChatScene } from '../utils/chatFriendEncounter'
import { replyDetailsFromJob } from '../utils/chatReplyDetails'

const scene: ChatScene = {
  location: { title: 'a pier', blurb: '', imagePath: null },
  vibe: { title: 'cozy', blurb: '', imagePath: null },
  hook: '',
  host: null,
  guest: null,
  handoff: {
    fromName: 'Sabrina',
    fromThreadId: 12,
    topic: 'the surprise party',
    lines: ['Silas: the party is Friday', 'Sabrina: I will wear red'],
  },
}

test('a thread owns its own jobs and no other thread’s', () => {
  const owns = (key: string) =>
    threadJobPrefixes(12).some((prefix) => key.startsWith(prefix))
  assert.ok(owns(replyJobKey(12, 90) + ':1'))
  assert.ok(owns(callJobKey(12, 90) + ':1'))
  assert.ok(!owns(replyJobKey(1, 290) + ':1'))
  assert.ok(!owns(replyJobKey(123, 90) + ':1'))
})

test('an emptied job keeps how it was written and none of the words', () => {
  const job = {
    status: 'DONE',
    model: 'qwen3:8b',
    provider: 'ollama',
    attempts: 1,
    createdAt: new Date(0),
    finishedAt: new Date(4000),
    provenance: null,
    request: JSON.stringify({
      messages: [{ role: 'user', content: 'private words' }],
      sealed: 'abc',
      maxTokens: 220,
    }),
    result: JSON.stringify({
      text: 'private answer',
      usage: { completionTokens: 9 },
      durationMs: 1000,
    }),
  }
  const emptied = { ...job, ...emptiedJob(job) }
  assert.ok(!/private|abc/.test(emptied.request + emptied.result))
  assert.deepEqual(
    replyDetailsFromJob(emptied, true),
    replyDetailsFromJob(job, true),
  )
  assert.deepEqual(emptiedJob({ request: 'not json', result: null }), {
    request: '{}',
    result: null,
  })
})

test('a walk-in forgets the lines of what was deleted', () => {
  assert.deepEqual(
    sceneWithout(scene, 12, 'the party\nis Friday')?.handoff?.lines,
    ['Sabrina: I will wear red'],
  )
  assert.equal(sceneWithout(scene, 12, 'something else'), null)
  assert.equal(sceneWithout(scene, 13, null), null)
  const gone = sceneWithout(scene, 12, null)?.handoff
  assert.deepEqual([gone?.lines, gone?.topic], [[], ''])
})
