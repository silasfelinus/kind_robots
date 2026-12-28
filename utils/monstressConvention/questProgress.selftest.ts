import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MONSTRIQUE_QUESTS } from '../quests/books/monstrique'
import { claimQuest, questBookProblems } from '../quests/engine'
import { questBookBySlug } from '../quests/registry'
import { parseAccountSave } from './accountSave'
import { HOTEL_ROOMS, newCase, travel } from './prologue'
import {
  applyMonstriqueQuestAction,
  mergeMonstriqueQuests,
  readMonstriqueQuests,
} from './questProgress'

const now = new Date()
const book = MONSTRIQUE_QUESTS

test('registers a complete Monstrique quest book', () => {
  assert.equal(questBookBySlug('monstress-convention'), book)
  assert.deepEqual(questBookProblems(book), [])
  assert.deepEqual(
    [book.daily.length, book.weekly.length, book.evergreen.length],
    [4, 4, 5],
  )
})

test('real travel and new case discoveries count once, unchanged facts do not repeat', () => {
  const start = newCase()
  const first = HOTEL_ROOMS[start.room].exits[0]!
  const walked = travel(start, first)
  assert.equal(walked.changed, true)
  const clean = readMonstriqueQuests(null, now)
  const transit = applyMonstriqueQuestAction(clean, start, walked.state, now)
  assert.equal(transit.daily.counts['location-changed'], 1)
  assert.equal(
    applyMonstriqueQuestAction(transit, walked.state, walked.state, now),
    transit,
  )
  const caseWithEvidence = {
    ...walked.state,
    evidence: ['clue', 'clue'],
    inventory: ['item'],
    deductions: ['deduction'],
  }
  const found = applyMonstriqueQuestAction(
    transit,
    walked.state,
    caseWithEvidence,
    now,
  )
  assert.equal(found.evergreen.counts['clue-noted'], 1)
  assert.equal(found.weekly.counts['item-pocketed'], 1)
  assert.equal(found.daily.counts['deduction-noted'], 1)
  assert.equal(
    applyMonstriqueQuestAction(found, caseWithEvidence, caseWithEvidence, now),
    found,
  )
})

test('same remote and local claim does not duplicate stars on conflict or reload', () => {
  const start = newCase()
  const ready = applyMonstriqueQuestAction(
    readMonstriqueQuests(null, now),
    start,
    { ...start, evidence: ['clue'] },
    now,
  )
  const claimed = claimQuest(book, ready, 'ever-lead', now)
  assert.equal(claimed.stars, 2)
  const synced = mergeMonstriqueQuests(claimed.state, claimed.state, now)
  assert.equal(synced.stars, 2)
  assert.equal(claimQuest(book, synced, 'ever-lead', now).stars, 0)
  assert.equal(
    mergeMonstriqueQuests(ready, synced, now).evergreen.counts['clue-noted'],
    1,
  )
})

test('older account copies remain readable and quest scope is carried by each edition save', () => {
  const old = {
    version: 1,
    savedAt: now.toISOString(),
    case: newCase(),
    kit: null,
    runs: [],
  }
  assert.equal(parseAccountSave(old, 'general')?.questProgress, undefined)
  const progress = readMonstriqueQuests(null, now)
  progress.evergreen.counts = { 'clue-noted': 3, 'private-unknown-metric': 100 }
  const saved = parseAccountSave({ ...old, questProgress: progress }, 'mature')
  assert.equal(saved?.questProgress?.evergreen.counts['clue-noted'], 3)
  assert.equal(
    saved?.questProgress?.evergreen.counts['private-unknown-metric'],
    undefined,
  )
  assert.equal(parseAccountSave(old, 'general')?.questProgress, undefined)
})
