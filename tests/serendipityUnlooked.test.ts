import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chatToolTurn } from '../utils/serendipityChatTools'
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
