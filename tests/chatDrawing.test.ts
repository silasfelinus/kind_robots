import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  chatDrawing,
  claimsPicture,
  drawingAsk,
  drawingLabel,
  drawingPrompt,
  drawingRefusal,
  drawingSize,
  namedSubject,
  surpriseSubject,
} from '../utils/chatDrawing'

const drawn = (text: string) => {
  const ask = drawingAsk(text)
  return ask?.kind === 'draw' ? ask.subject : (ask?.kind ?? null)
}

test('an ordinary request for a picture is heard, in the words it was asked', () => {
  const cases: [string, string][] = [
    ['draw me a red fox in the snow', 'a red fox in the snow'],
    ['Draw a dragon!', 'a dragon'],
    ['hey Serendipity, can you draw me a cat please?', 'a cat'],
    ['Could you paint a stormy sea for me?', 'a stormy sea'],
    ['send me a picture of a mermaid in Venice', 'a mermaid in Venice'],
    ['make an image of two robots dancing', 'two robots dancing'],
    ['generate a picture of a purple castle', 'a purple castle'],
    [
      'create me a watercolor painting of a fox',
      'watercolor painting of a fox',
    ],
    ['i want a picture of a haunted diner', 'a haunted diner'],
    ['Can I get an image of a slime king?', 'a slime king'],
    ['i want you to draw a wizard', 'a wizard'],
    ['draw a picture of a frog on a unicycle', 'a frog on a unicycle'],
    ['I’m so bored, draw me a llama', 'a llama'],
    ['Love it! Now draw me an owl.', 'an owl'],
    [
      'Draw me a cat. It should be orange. Thanks!',
      'a cat. It should be orange',
    ],
    ['Draw me a cat. How was your day?', 'a cat'],
    ['send me a picture of you riding a dragon', 'you riding a dragon'],
    ['draw yourself as a pirate', 'yourself as a pirate'],
    ['send me a selfie', 'a selfie of yourself'],
    ['show me a picture of a glass city', 'a glass city'],
    ['draw a card game between ghosts', 'a card game between ghosts'],
    ['draw me a tarot card', 'a tarot card'],
  ]
  for (const [text, subject] of cases) assert.equal(drawn(text), subject, text)
})

test('talk that only mentions drawing starts nothing', () => {
  for (const text of [
    'draw a bath',
    'draw up a plan for tomorrow',
    'draw the line somewhere',
    'draw attention to it',
    "don't draw anything",
    'did you draw this?',
    'how do you draw a cat?',
    'i want to draw a cat',
    'I used to draw a lot',
    'my kid can draw a dragon',
    'paint the fence',
    'draw a card',
    'show me photos of the beach trip',
    'show me a picture of our wedding',
    'send me a picture of my kids',
    'do we have pictures from last summer?',
    'any photos of grandma?',
    'is my picture done?',
    'what is stuck in the art queue?',
    'download the movie Dune',
    'make me a sandwich',
    'show me the download queue',
    'give me a summary of the news',
    'i got a new portrait of the president on my wall',
    'make it happen',
    'thanks, that is a nice picture',
  ])
    assert.equal(drawingAsk(text)?.kind ?? null, null, text)
})

test('asking whether she can draw, or for nothing in particular', () => {
  for (const text of [
    'can you draw?',
    'Can you generate art?',
    'hey sabrina, can you make pictures',
    'do you draw?',
    'can you send me pictures here?',
    'draw me',
    'make me some art',
  ])
    assert.equal(drawingAsk(text)?.kind, 'what', text)
  assert.deepEqual(drawingAsk('draw me something'), {
    kind: 'surprise',
    extra: '',
  })
  assert.deepEqual(drawingAsk('surprise me with a picture'), {
    kind: 'surprise',
    extra: '',
  })
  assert.deepEqual(drawingAsk('draw something spooky'), {
    kind: 'surprise',
    extra: 'spooky',
  })
  assert.equal(drawingAsk('draw me as a wizard')?.kind, 'viewer')
  assert.equal(drawingAsk('draw a picture of me and you')?.kind, 'viewer')
})

test('the last picture can be asked for again, with a change', () => {
  assert.deepEqual(drawingAsk('draw it again'), { kind: 'again', change: '' })
  assert.deepEqual(drawingAsk('draw that again but at night'), {
    kind: 'again',
    change: 'at night',
  })
  assert.deepEqual(drawingAsk('another one'), {
    kind: 'again',
    change: '',
    loose: true,
  })
  assert.deepEqual(drawingAsk('make it blue please'), {
    kind: 'again',
    change: 'blue',
    loose: true,
  })
})

test('she is drawn the way her portraits show her', () => {
  const subject = namedSubject('you riding a dragon', 'serendipity')
  assert.equal(subject, 'Serendipity riding a dragon')
  assert.match(drawingPrompt(subject), /platinum-white forelock/)
  assert.doesNotMatch(drawingPrompt(subject), /burgundy velvet/)
  assert.match(
    drawingPrompt(namedSubject('yourself and Serendipity', 'sabrina')),
    /violet and teal[\s\S]*burgundy velvet/,
  )
  assert.equal(drawingPrompt('a red fox'), 'a red fox')
  assert.deepEqual(drawingSize('a red fox'), { width: 1024, height: 1024 })
  assert.equal(drawingSize(subject).height, 1248)
})

test('some pictures are never started from chat', () => {
  for (const subject of [
    'a nude woman',
    'a sexy witch',
    'Taylor Swift topless',
    'a schoolgirl in lingerie',
    'a nude beach',
    'my boss as a pig',
    'my ex being beaten',
    'John Smith crying like a baby',
    'a man killing himself',
  ])
    assert.ok(drawingRefusal(subject), subject)
  for (const subject of [
    'a red fox in the snow',
    'my wife as a queen',
    'a pig in a suit',
    'a skeleton band playing at midnight',
    'Serendipity riding a dragon',
    'a comic strip about robots',
  ])
    assert.equal(drawingRefusal(subject), null, subject)
})

test('a picture shows how far it is, and says so when it is not coming', () => {
  assert.equal(
    chatDrawing({ status: 'PENDING' }, false, 'held').state,
    'waiting',
  )
  assert.match(
    chatDrawing({ status: 'PENDING' }, false, 'held').line,
    /Resume art/,
  )
  assert.equal(
    chatDrawing({ status: 'RUNNING' }, false, 'soon').state,
    'drawing',
  )
  assert.equal(chatDrawing({ status: 'DONE' }, false, 'soon').state, 'done')
  assert.equal(chatDrawing({ status: 'FAILED' }, false, 'soon').state, 'failed')
  assert.match(
    chatDrawing({ status: 'CANCELLED' }, false, 'soon').line,
    /cancelled/,
  )
  assert.equal(chatDrawing(null, false, 'soon').state, 'failed')
  assert.equal(chatDrawing(null, true, 'soon').state, 'done')
})

test('a promised picture that nobody started is noticed', () => {
  for (const text of [
    "Sure! I'm drawing a picture of a fox for you now.",
    'Here’s the image you asked for!',
    'Let me create that illustration for you.',
    'Give me a minute. I will send you a picture.',
    '*sends a picture of a sunset*',
    '[image of a cat]',
    "I've just generated an image of a robot.",
  ])
    assert.ok(claimsPicture(text), text)
  for (const text of [
    'Would you like me to draw you a picture?',
    'I love that picture you sent.',
    'If you want, I can draw a picture.',
    'That sounds like a lovely painting.',
    'I can’t send pictures from here.',
    'Here is the plan for tomorrow.',
  ])
    assert.equal(claimsPicture(text), false, text)
})

test('her words stay short and any surprise is a real scene', () => {
  assert.ok(drawingLabel('a fox '.repeat(100)).length <= 142)
  assert.match(surpriseSubject(3, 'spooky'), /, spooky$/)
  assert.ok(surpriseSubject(-7, ''))
})
