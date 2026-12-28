import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  moodReaction,
  parseReaction,
  reactionNote,
} from '../utils/chatReactions'
import {
  NO_REPLY_DETAILS,
  replyDetailRows,
  replyDetailsFromJob,
} from '../utils/chatReplyDetails'

test('only the offered reactions are accepted, and null takes one back', () => {
  assert.equal(parseReaction({ reaction: '👍' }), '👍')
  assert.equal(parseReaction({ reaction: null }), null)
  for (const bad of [null, {}, { reaction: '👀' }, { reaction: 'nice' }])
    assert.equal(parseReaction(bad), undefined)
})

test('a strong mood becomes a reaction and a calm one does not', () => {
  assert.equal(moodReaction('LAUGHING'), '😂')
  assert.equal(moodReaction('NEUTRAL'), null)
  assert.equal(moodReaction(null), null)
})

test('the next reply hears about recent reactions only', () => {
  const old = { sender: 'PARTNER', content: 'Old', reaction: '👎' }
  const rows = [
    old,
    { sender: 'USER', content: 'a' },
    { sender: 'PARTNER', content: 'Lamp is\nfixed.', reaction: '👍' },
    { sender: 'USER', content: 'b', reaction: '😂' },
    { sender: 'PARTNER', content: 'ok' },
  ]
  assert.equal(
    reactionNote('Silas', rows),
    'Silas reacted to your recent texts without typing: 👍 (thumbs up) on "Lamp is fixed.".',
  )
  assert.equal(reactionNote('Silas', []), '')
})

test('reply details come from the job, and gaps are left out', () => {
  const at = new Date('2026-12-27T23:00:00Z')
  const job = {
    status: 'DONE',
    model: 'llama2-uncensored:7b',
    provider: 'ollama',
    attempts: 1,
    createdAt: at,
    finishedAt: new Date(at.getTime() + 12_000),
    request: JSON.stringify({ maxTokens: 2000, temperature: null }),
    result: JSON.stringify({
      usage: { promptTokens: 410, completionTokens: 60 },
      durationMs: 2000,
      finishReason: 'stop',
    }),
    provenance: null,
  }
  assert.deepEqual(replyDetailRows(replyDetailsFromJob(job, true)), [
    { label: 'Model', value: 'llama2-uncensored:7b' },
    { label: 'Time writing', value: '2.0 s (30.0 tokens/s)' },
    { label: 'Wait before that', value: '10 s' },
    { label: 'Reply tokens', value: '60 of 2,000 allowed' },
    { label: 'Tokens read', value: '410' },
    { label: 'Temperature', value: 'Model default' },
    { label: 'Engine', value: 'ollama' },
  ])
  const family = replyDetailsFromJob(job, false)
  assert.equal(family.model, null)
  assert.equal(family.engine, null)
  assert.deepEqual(
    replyDetailRows(
      replyDetailsFromJob({ ...job, finishedAt: null, result: '{}' }, false),
    ).map((row) => row.label),
    ['Temperature'],
  )
  assert.deepEqual(replyDetailRows(NO_REPLY_DETAILS), [])
})
