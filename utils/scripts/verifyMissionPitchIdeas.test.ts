import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  foldPitchText,
  normalizePitchMatchKind,
  normalizePitchSlug,
  screenPitchIdea,
} from '../missionPitchIdeaContract.js'
import {
  isVaultPitch,
  normalizeMissionEventInput,
  normalizeMissionPitch,
} from '../missionMetricsContract.js'

assert.equal(foldPitchText('  Wéstern!!  Cowboy '), 'western cowboy')

const ok = screenPitchIdea('  a   western\nshowdown ')
assert.deepEqual(ok, { ok: true, text: 'a western showdown', flagged: false })
assert.deepEqual(screenPitchIdea(''), { ok: false, reason: 'empty' })
assert.deepEqual(screenPitchIdea('x'.repeat(281)), {
  ok: false,
  reason: 'too-long',
})
assert.deepEqual(screenPitchIdea('see https://example.com'), {
  ok: false,
  reason: 'link',
})
assert.deepEqual(screenPitchIdea('my site example.com'), {
  ok: false,
  reason: 'link',
})
assert.deepEqual(screenPitchIdea('mail me at a@b.co'), {
  ok: false,
  reason: 'contact',
})
assert.deepEqual(screenPitchIdea('call 555 123 4567 now'), {
  ok: false,
  reason: 'contact',
})
assert.equal(screenPitchIdea('1950s diner with a jukebox').ok, true)

const flagged = screenPitchIdea(
  'western but ' + ['r', 'e', 't', 'a', 'r', 'd'].join(''),
)
assert.equal(flagged.ok && flagged.flagged, true)
const notFlagged = screenPitchIdea('fagioli cooking show')
assert.equal(notFlagged.ok && notFlagged.flagged, false)

assert.equal(normalizePitchSlug('Western'), 'western')
assert.equal(normalizePitchSlug('roaring-twenties'), 'roaring-twenties')
assert.equal(normalizePitchSlug('-bad'), null)
assert.equal(normalizePitchSlug('../etc'), null)
assert.equal(normalizePitchMatchKind('secret'), 'secret')
assert.equal(normalizePitchMatchKind('admin'), 'none')

assert.equal(isVaultPitch('vault-western'), true)
assert.equal(isVaultPitch('vault-'), false)
assert.equal(normalizeMissionPitch('vault-western'), 'vault-western')
assert.equal(normalizeMissionPitch('western'), 'other')
assert.equal(
  normalizeMissionEventInput({
    event: 'pitch_upvote',
    pitch: 'vault-roaring-twenties',
  })?.pitch,
  'vault-roaring-twenties',
)

const [util, post, unlocks, list, patch, events, schema, migration] =
  await Promise.all([
    readFile('server/utils/missionPitchIdeas.ts', 'utf8'),
    readFile('server/api/v1/mission/pitch-ideas.post.ts', 'utf8'),
    readFile('server/api/v1/mission/pitch-unlocks.get.ts', 'utf8'),
    readFile('server/api/v1/mission/pitch-ideas.get.ts', 'utf8'),
    readFile('server/api/v1/mission/pitch-ideas/[id].patch.ts', 'utf8'),
    readFile('server/api/v1/mission/events.post.ts', 'utf8'),
    readFile('prisma/mission-pitch.prisma', 'utf8'),
    readFile(
      'prisma/migrations/20261212070000_mission_pitch_ideas/migration.sql',
      'utf8',
    ),
  ])

assert.match(post, /assertPitchIdeaRateLimit/)
assert.match(post, /hasVaultKey/)
assert.match(util, /!input\.flagged/)
assert.match(util, /timingSafeEqual/)
assert.doesNotMatch(util, /getRequestIP|user-agent|userAgent/)
assert.match(unlocks, /listPitchUnlocks/)
assert.match(list, /requireAdminApiUser/)
assert.match(patch, /requireAdminApiUser/)
assert.match(events, /isVaultPitch/)
assert.match(events, /listPitchUnlocks/)
assert.match(schema, /model MissionPitchIdea/)
assert.match(schema, /model MissionPitchUnlock/)
assert.doesNotMatch(schema, /\buserId\b|\bipAddress\b/)
assert.match(migration, /CREATE TABLE `MissionPitchIdea`/)
assert.match(migration, /CREATE TABLE `MissionPitchUnlock`/)
assert.doesNotMatch(migration, /DROP|ALTER TABLE `(?!MissionPitch)/)

console.log('Mission pitch ideas contract verified.')
