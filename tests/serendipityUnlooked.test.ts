import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  chatToolTurn,
  maybeToolQuestion,
  soundsOperational,
} from '../utils/serendipityChatTools'
import { folderQuestion } from '../utils/serendipityFolders'
import { claimsALook, lookAsked } from '../utils/serendipityUnlooked'

const projects = ['holodeck', 'kind-robots']
const reads = (input: string) =>
  chatToolTurn(input, { projects })?.reads.map(({ name }) => name) ?? null

test('a request for notes opens the files instead of reaching the chat model', () => {
  const asked =
    'Find the latest Holodeck build notes and summarize what’s blocking release.'
  assert.deepEqual(reads(asked), ['folder_files'])
  assert.ok(folderQuestion(asked, []).words.includes('holodeck'))
  for (const text of [
    'summarize my notes from burning man',
    'can you read the changelog',
    'Sabrina, pull up the roadmap please',
  ])
    assert.deepEqual(reads(text), ['folder_files'], text)
  assert.equal(
    chatToolTurn('find the build notes', { projects, namedOnly: true }),
    null,
  )
})

test('a look nothing can do is recognized, and ordinary talk is not', () => {
  for (const text of [
    'check my calendar for tomorrow',
    'whats blocking the holodeck release',
    'can you check the build',
    'any new emails?',
    'give me an update on the house',
  ])
    assert.equal(lookAsked(text), 'record', text)
  for (const text of [
    'read me a story',
    'find me a joke',
    'show me your tattoo',
    'check out my new hat',
    'get over here',
    'read this email: hi Bob, are we still on',
    'show me the code for a countdown',
    'give me a report on your day',
    'i love your notes',
    'did you sleep well',
  ])
    assert.equal(lookAsked(text), null, text)
})

test('a reply that claims a look is caught, and an honest one is not', () => {
  for (const reply of [
    'Sure thing! Based on what I read from the latest update, the main blockers are audio problems.',
    'I found your notes on Holodeck. The release is waiting on sound.',
    'According to the build report, two tests fail.',
    'I’ve just checked the project and it looks fine.',
  ])
    assert.ok(claimsALook(reply), reply)
  for (const reply of [
    'I haven’t looked at your files yet.',
    'I can check your files if you ask.',
    'I found the perfect dress!',
    'I read the last chapter twice and cried.',
    'Based on the way you talk, you need a nap.',
  ])
    assert.ok(!claimsALook(reply), reply)
})


test('ordinary named-project release questions use the scoped roadmap read', () => {
  for (const input of [
    "What's blocking Holodeck release?",
    'What is holding up the Holodeck build?',
    'Show me the Holodeck release blockers',
  ]) {
    const turn = chatToolTurn(input, { projects })
    assert.deepEqual(
      turn?.reads.map(({ name, arg }) => [name, arg]),
      [['project_status', 'holodeck']],
      input,
    )
  }
  assert.equal(
    chatToolTurn("What's blocking an unknown project?", { projects }),
    null,
  )
  assert.equal(
    chatToolTurn("What's blocking Holodeck release?", {
      projects,
      namedOnly: true,
    }),
    null,
  )
  assert.deepEqual(
    reads('Find the Holodeck release notes and summarize the blockers'),
    ['folder_files'],
  )
})

test('explicit unsupported lookups fail honestly without an extra model choice', () => {
  for (const input of [
    'Check my calendar for tomorrow',
    'Can you check the build?',
    'Find the latest emails',
  ]) {
    assert.equal(reads(input), null, input)
    assert.equal(maybeToolQuestion(input), false, input)
    assert.equal(soundsOperational(input), true, input)
  }
})
