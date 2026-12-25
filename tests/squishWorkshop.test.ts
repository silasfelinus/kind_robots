import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  DIALS,
  KIT_RATE,
  SOUNDS,
  parseRequest,
  parseVerdict,
  patterns,
  requestIssue,
  requestState,
  settingsOf,
  toneHertz,
  verdictIssue,
  type SavedVerdict,
} from '../utils/squishWorkshop/workshop'

const KIT = new URL('../public/holodeck/sets/squish-workshop/', import.meta.url)
const saved = (at: number, verdict: SavedVerdict['verdict']): SavedVerdict => {
  const sound = SOUNDS[at]!
  return {
    soundId: sound.id,
    soundVersion: 1,
    soundName: sound.name,
    verdict,
    comment: null,
    settings: settingsOf(sound),
    at: '2026-12-24T10:00:00.000Z',
  }
}

test('at least 24 sounds share one chromatic range, and their files are the ones listed', () => {
  assert.ok(SOUNDS.length >= 24)
  assert.equal(new Set(SOUNDS.map((s) => s.id)).size, SOUNDS.length)
  for (const sound of SOUNDS) {
    const file = readFileSync(new URL(sound.file, KIT))
    assert.equal(file.length, sound.bytes, sound.id)
    assert.equal(
      createHash('sha256').update(file).digest('hex'),
      sound.sha256,
      sound.id,
    )
    const notes = sound.keys.map(([note]) => note!)
    assert.equal(notes[0], 36, sound.id)
    assert.equal(notes.at(-1), 84, sound.id)
    for (let i = 1; i < notes.length; i++)
      assert.ok(notes[i]! - notes[i - 1]! <= 4, `${sound.id} has a gap`)
    for (const [, at, long] of sound.keys)
      assert.ok(at! > 0 && long! > KIT_RATE * 0.05, sound.id)
    parseVerdict({
      soundId: sound.id,
      verdict: 'preferred',
      settings: settingsOf(sound),
    })
  }
})

test('a choice needs a real sound, a real verdict and dials that are in range', () => {
  const settings = settingsOf(SOUNDS[0]!)
  const good = { soundId: SOUNDS[0]!.id, verdict: 'rejected', settings }
  assert.equal(parseVerdict(good).comment, null)
  assert.equal(
    parseVerdict({ ...good, comment: ' too wet ' }).comment,
    'too wet',
  )
  for (const bad of [
    { ...good, soundId: 'kazoo' },
    { ...good, verdict: 'meh' },
    { ...good, settings: { ...settings, pitch: 40 } },
    { ...good, settings: {} },
    { ...good, comment: 'x'.repeat(2001) },
    null,
  ])
    assert.throws(() => parseVerdict(bad))
  assert.equal(parseRequest({ text: ' a wet bassoon ' }), 'a wet bassoon')
  assert.throws(() => parseRequest({ text: ' ' }))
  assert.equal(Math.round(toneHertz(0)), 200)
  assert.equal(Math.round(toneHertz(1)), 12000)
  assert.equal(DIALS[0]!.key, 'pitch')
})

test('it compares only once there are three of each', () => {
  const some = [0, 1, 2].map((i) => saved(i, 'preferred'))
  assert.deepEqual(patterns(some), [])
  assert.ok(
    patterns([...some, ...[29, 30, 31].map((i) => saved(i, 'rejected'))])
      .length > 4,
  )
})

test('an issue quotes what was typed, and cannot ping anybody', () => {
  const comment = 'Like @someone chewing\n# not a heading'
  const { body } = verdictIssue(
    [{ ...saved(0, 'preferred'), comment }],
    '2026-12-24',
  )
  assert.ok(!body.includes('@someone'))
  assert.ok(body.includes('> # not a heading'))
  const request = { id: 7, text: 'a kazoo', issue: null, at: '' }
  assert.ok(requestIssue(request).body.includes('> a kazoo'))
  assert.equal(requestState(request).step, 'saved')
  assert.equal(requestState({ ...request, issue: 3 }).step, 'sent')
})
