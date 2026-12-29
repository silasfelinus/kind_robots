import assert from 'node:assert/strict'
import test from 'node:test'
import {
  choicesForModel,
  choicesState,
  choicesText,
  parseChoices,
  pickedModelChoice,
  readChoices,
  serializeChoices,
  withoutOpenChoices,
  type ChatChoices,
} from '../utils/chatChoices'
import { cleanReply } from '../utils/chatFriend'
import {
  mediaAnswer,
  mediaOfferChoices,
  type MediaChoice,
} from '../utils/serendipityMediaRequest'

const read = (raw: string) => {
  const { content, choices } = readChoices(cleanReply(raw).content)
  return choices
    ? [choices.question, ...choices.options.map(({ label }) => label)]
    : content
}

test('answers are read however the chat model lays them out', () => {
  const asked: [string, string[]][] = [
    [
      'What’s for dinner?\nCHOICES: tacos | ramen | pizza\n[JOYFUL]',
      ['What’s for dinner?', 'tacos', 'ramen', 'pizza'],
    ],
    [
      'CHOICES: comedy | horror  \nWhat’s your vibe tonight? [JOYFUL]',
      ['What’s your vibe tonight?', 'comedy', 'horror'],
    ],
    [
      'Board game or a walk?\nCHOICES: the game | a walk  \nLAUGHING',
      ['Board game or a walk?', 'the game', 'a walk'],
    ],
    [
      'Which one? **CHOICES:** "Red." | *Blue* | Other',
      ['Which one?', 'Red', 'Blue'],
    ],
    [
      'Pick a moon!\nChoices:\n1. Titan\n2) Europa\n- Io\nTake your time.',
      ['Pick a moon!\nTake your time.', 'Titan', 'Europa', 'Io'],
    ],
    ['Tea?\nCHOICES: Yes, please | No', ['Tea?', 'Yes, please', 'No']],
    [
      'Tea?\nCHOICES: green, black, or mint',
      ['Tea?', 'green', 'black', 'mint'],
    ],
    [
      'Which name do you like?\nA) Bolt\nB) Whiskers',
      ['Which name do you like?', 'Bolt', 'Whiskers'],
    ],
  ]
  for (const [raw, expected] of asked)
    assert.deepEqual(read(raw), expected, raw)
})

test('anything else stays a plain text without the mark', () => {
  const plain: [string, string][] = [
    ['Want tacos?\nCHOICES: tacos', 'Want tacos?'],
    ['Hm.\nCHOICES:', 'Hm.'],
    ['You have two choices: stay or go.', 'You have two choices: stay or go.'],
    ['Pack these:\n- rope\n- tent', 'Pack these:\n- rope\n- tent'],
    [
      `Which?\nCHOICES: ${'a'.repeat(90)} | short`,
      `Which?\n${'a'.repeat(90)}, short`,
    ],
  ]
  for (const [raw, expected] of plain) assert.equal(read(raw), expected, raw)
})

const dinner: ChatChoices = {
  question: 'Dinner?',
  options: [{ label: 'Tacos' }, { label: 'Ramen' }],
  from: 'model',
}

test('the saved text spells the answers out and comes back whole', () => {
  assert.equal(choicesText(dinner), 'Dinner?\n1. Tacos\n2. Ramen')
  assert.equal(choicesForModel(dinner), 'Dinner?\nCHOICES: Tacos | Ramen')
  assert.deepEqual(parseChoices(serializeChoices(dinner)), dinner)
  for (const raw of [null, '', '{', '{"question":"x"}', '[]'])
    assert.equal(parseChoices(raw), null)
})

test('a reply still being written never shows the mark', () => {
  for (const tail of ['', '\nCH', '\nCHOICES', '\nCHOICES: Tacos | Ra'])
    assert.equal(withoutOpenChoices('Dinner?' + tail), 'Dinner?')
})

test('the next text answers a question, and code’s own question lapses', () => {
  const asked = { id: 5, sender: 'PARTNER', content: 'Dinner?' }
  const later = { id: 6, sender: 'PARTNER', content: 'Here’s your fox.' }
  const says = (content: string) => ({ id: -1, sender: 'USER', content })
  assert.deepEqual(choicesState([asked, later], 5, dinner), {
    open: true,
    picked: null,
  })
  assert.deepEqual(choicesState([asked, says('Ramen')], 5, dinner), {
    open: false,
    picked: 1,
  })
  assert.deepEqual(choicesState([asked, says('Soup')], 5, dinner), {
    open: false,
    picked: null,
  })
  const offer: ChatChoices = { ...dinner, from: 'tool' }
  assert.equal(choicesState([asked], 5, offer).open, true)
  assert.equal(choicesState([asked, later], 5, offer).open, false)
})

test('only words her chat model wrote count as hers', () => {
  assert.equal(pickedModelChoice(dinner, 'Tacos'), true)
  assert.equal(pickedModelChoice(dinner, 'Tacos and ramen'), false)
  assert.equal(pickedModelChoice({ ...dinner, from: 'tool' }, 'Tacos'), false)
  assert.equal(pickedModelChoice(null, 'Tacos'), false)
})

test('a tap on an offer sends an answer the request step already reads', () => {
  const film: MediaChoice = {
    kind: 'film',
    id: '1',
    title: 'Dune',
    year: '2021',
    by: '',
    seasons: [],
  }
  const says = (choices: MediaChoice[]) =>
    mediaOfferChoices(choices)!.options.map(({ say }) => mediaAnswer(say!))
  assert.deepEqual(says([film]), ['yes', 'no'])
  assert.deepEqual(says([film, { ...film, year: '1984' }]), [
    { pick: 1 },
    { pick: 2 },
    'no',
  ])
  assert.match(mediaOfferChoices([film])!.question, /Dune \(2021\), film/)
})
