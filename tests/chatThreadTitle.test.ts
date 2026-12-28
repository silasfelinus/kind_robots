import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  isUnnamedThread,
  parseSuggestedTitle,
  titleFromWords,
} from '../utils/chatThreadTitle'
import { parseChatThreadMetadata } from '../utils/chatThreadProject'

test('a naming answer becomes a title however a small model dresses it up', () => {
  for (const [raw, title] of [
    ['Getting to know Sabrina', 'Getting to know Sabrina'],
    ['Title: "Garden Plans"', 'Garden Plans'],
    ['Sure! Here is a title:\n\n"Garden Plans"', 'Garden Plans'],
    ['Here is a title for you: "Garden Plans"', 'Garden Plans'],
    ['**Garden plans.** [JOYFUL]', 'Garden plans'],
    ['<think>hmm</think>\nGarden plans', 'Garden plans'],
    ['[[thread-title: Garden plans]]', 'Garden plans'],
  ] as const)
    assert.equal(parseSuggestedTitle(raw), title, raw)
})

test('an answer that is no title is refused', () => {
  for (const raw of [
    '',
    '...',
    'I would be glad to help you come up with a good name for this chat',
    'mail@example.org',
  ])
    assert.equal(parseSuggestedTitle(raw), null, raw)
})

test('the opening words stand in when no title came back', () => {
  assert.equal(
    titleFromWords(['Hi! Tell me about the moon landing please, in detail.']),
    'Tell me about the moon landing…',
  )
  assert.equal(titleFromWords(['hey', 'garden plans']), 'Garden plans')
  assert.equal(titleFromWords(['👍']), null)
})

test('numbered placeholder titles count as unnamed, and a title can be cleared', () => {
  assert.equal(isUnnamedThread({ id: 12, title: 'Conversation 12' }), true)
  assert.equal(isUnnamedThread({ id: 12, title: null }), true)
  assert.equal(isUnnamedThread({ id: 12, title: 'Conversation 11' }), false)
  assert.deepEqual(parseChatThreadMetadata({ title: null }), {
    title: null,
    projectSlug: undefined,
  })
  assert.equal(parseChatThreadMetadata({ title: ' ' }), null)
})
