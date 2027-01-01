import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { test } from 'node:test'
import {
  COLLECTIONS,
  covers,
  ELEMENTS,
  FAMILIARS,
  familiarsOf,
  FIGURES,
  figuresOf,
  freshProgress,
  fullAlcoves,
  labArt,
  mergeProgress,
  readProgress,
  SECRETS,
  secretProblems,
  secretsDue,
  secretsFound,
  SPELLS,
  spellStrength,
} from '../utils/alchemyLab'
import { layoutLab } from '../utils/alchemyLabStage/layout'

const EVERYTHING = new Set(ELEMENTS.map(({ id }) => id))

test('every secret can be reached, kept and read', () => {
  assert.deepEqual(secretProblems(), [])
  assert.equal(new Set(SECRETS.map(({ id }) => id)).size, SECRETS.length)
  for (const { name, clue, note } of SECRETS) {
    assert.ok(clue.length > 20 && note.length > 20)
    assert.ok(!clue.toLowerCase().includes(name.toLowerCase()), name)
  }
  const progress = freshProgress()
  for (const { id } of SECRETS) progress.secrets[id] = 5
  const read = readProgress(JSON.parse(JSON.stringify(progress)))
  assert.equal(secretsFound(read).length, SECRETS.length)
  const other = { ...freshProgress(), secrets: { burp: 3 } }
  const both = mergeProgress(read, other)
  assert.equal(both.secrets.burp, 3, 'the first time is the one that counts')
  assert.ok(covers(both, other))
})

test('silence is remembered without forgetting the volumes', () => {
  const progress = freshProgress()
  progress.settings = {
    value: { ...progress.settings.value, music: 0.3, muted: true },
    at: 9,
  }
  const { value } = readProgress(JSON.parse(JSON.stringify(progress))).settings
  assert.equal(value.muted, true)
  assert.equal(value.music, 0.3)
  const old = JSON.parse(JSON.stringify(freshProgress()))
  delete old.settings.value.muted
  assert.equal(readProgress(old).settings.value.muted, false)
})

test('the sky, the company and the shelves follow what has been found', () => {
  assert.deepEqual(
    figuresOf(new Set(['moon'])).map(({ id }) => id),
    ['moon'],
  )
  assert.deepEqual(secretsDue(new Set(['moon'])), [])
  assert.deepEqual(secretsDue(EVERYTHING), ['sky'])
  assert.deepEqual(familiarsOf(new Set(['cat', 'fire'])), ['cat'])
  assert.equal(familiarsOf(EVERYTHING).length, FAMILIARS.length)
  assert.deepEqual(fullAlcoves(new Set(COLLECTIONS[3]!.elementIds)), [3])
  for (const { id, stars, lines } of FIGURES) {
    for (const [x, y] of stars) assert.ok(Math.hypot(x, y) < 1.3, id)
    for (const line of lines)
      for (const end of line) assert.ok(stars[end], `${id} joins nothing`)
  }
})

test('a spell comes in, holds, and is gone', () => {
  for (const { spell, seconds } of Object.values(SPELLS)) {
    assert.equal(spellStrength(spell, 0), 0)
    assert.equal(spellStrength(spell, seconds / 2), 1)
    assert.equal(spellStrength(spell, seconds), 0)
  }
})

test('everything on the wall and the floor has a place of its own', () => {
  for (const [width, height] of [
    [320, 560],
    [390, 700],
    [430, 860],
    [768, 940],
    [360, 640],
    [412, 800],
    [600, 900],
    [844, 330],
    [932, 380],
    [1024, 700],
    [1280, 640],
    [1440, 820],
    [2560, 1300],
  ] as const) {
    const plan = layoutLab(width, height)
    const { portrait, hearth, words, pot, waiting } = plan
    const name = `${width}x${height}`
    const boxes = [
      ['portrait', portrait],
      ...Object.entries(plan.company).map(([id, { x, y, r }]) => [
        id,
        { left: x - r, top: y - r, right: x + r, bottom: y + r },
      ]),
      ...waiting.map(({ x, y, r }, n) => [
        `waiting ${n}`,
        { left: x - r, top: y - r, right: x + r, bottom: y + r },
      ]),
    ] as [string, typeof portrait][]
    for (const [id, box] of boxes) {
      assert.ok(box.right - box.left >= 24, `${name} ${id} too small to tap`)
      assert.ok(box.left >= hearth.left - 1, `${name} ${id} left`)
      assert.ok(box.right <= hearth.right + 1, `${name} ${id} right`)
      assert.ok(box.top >= hearth.top - 1, `${name} ${id} top`)
      assert.ok(box.bottom <= words.top + 2, `${name} ${id} on the words`)
      for (const [other, its] of boxes)
        if (other !== id)
          assert.ok(
            box.right <= its.left + 1 ||
              its.right <= box.left + 1 ||
              box.bottom <= its.top + 1 ||
              its.bottom <= box.top + 1,
            `${name} ${id} on ${other}`,
          )
    }
    for (const { x, y, r } of Object.values(plan.company))
      assert.ok(
        Math.hypot(x - pot.x, y - pot.y) > pot.r * 0.9 + r * 0.4,
        `${name} in the cauldron`,
      )
  }
})

test('the pictures on the wall have been painted', () => {
  for (const name of [
    'chamber',
    ...[0, 1, 2, 3, 4].map((n) => `portrait-${n}`),
    ...FAMILIARS.map(({ id }) => `familiar-${id}`),
  ])
    assert.ok(existsSync(`public${labArt(name)}`), name)
})
