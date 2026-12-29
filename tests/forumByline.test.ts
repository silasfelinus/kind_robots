import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  compactScheduledBotBody,
  verifiedForumModelLabels,
} from '../utils/forumByline'

test('only a matching, terminal scheduler disclosure is hidden; vote credit remains', () => {
  const body = 'The station is open.'
  const footer =
    '_Auntie Pearl is an AI character made by silasfelinus. Written automatically by models on a home computer._'
  assert.equal(
    compactScheduledBotBody(body + '\n\n' + footer, 'Auntie Pearl'),
    body,
  )
  assert.equal(
    compactScheduledBotBody(body + '\n\n' + footer, 'Another person'),
    body + '\n\n' + footer,
  )
  assert.equal(
    compactScheduledBotBody(body + ' ' + footer, 'Auntie Pearl'),
    body + ' ' + footer,
  )
  assert.equal(
    compactScheduledBotBody(
      body + '\n\n' + footer + '\nA real ending.',
      'Auntie Pearl',
    ),
    body + '\n\n' + footer + '\nA real ending.',
  )
  const votes =
    '_Auntie Pearl is an AI character made by silasfelinus. Imagined and drawn automatically by models on a home computer. Picked from the open ideas with 3 votes._'
  assert.equal(
    compactScheduledBotBody(body + '\n\n' + votes, 'Auntie Pearl'),
    body + '\n\nPicked from the open ideas with 3 votes.',
  )
})

test('model label needs matching completed receipt, room, author bot and account', () => {
  const posts = [1, 2, 3, 4].map((id) => ({
    id,
    botId: 10,
    room: 'commons',
    userId: 72,
  }))
  const runs = [
    { postId: 1, botId: 10, room: 'commons', textJobId: 44 },
    { postId: 2, botId: 10, room: 'private', textJobId: 44 },
    { postId: 3, botId: 11, room: 'commons', textJobId: 44 },
    { postId: 4, botId: 10, room: 'commons', textJobId: 45 },
  ]
  assert.deepEqual(
    [
      ...verifiedForumModelLabels(posts, runs, [
        { id: 44, userId: 72, provider: 'ollama' },
        { id: 45, userId: 10, provider: 'anthropic' },
      ]),
    ],
    [[1, 'Ollama']],
  )
})
