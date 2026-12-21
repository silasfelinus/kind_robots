import assert from 'node:assert/strict'
import {
  PORTABLE_MODELS,
  SpeechSegmenter,
  cleanTranscript,
  downsample,
  portableModelFor,
} from '../portableSpeech'

const frame = (level: number, length = 512) =>
  Float32Array.from({ length }, (_, index) => (index % 2 ? level : -level))

assert.equal(downsample(new Float32Array(48_000), 48_000).length, 16_000)
assert.equal(downsample(new Float32Array(44_100), 44_100).length, 16_000)
assert.equal(downsample(new Float32Array(10), 0).length, 0)

const segmenter = new SpeechSegmenter({ silenceMs: 300 })
const events = []
for (let index = 0; index < 20; index++)
  events.push(...segmenter.feed(frame(0.001)))
assert.equal(events.length, 0, 'room noise is not speech')
for (let index = 0; index < 30; index++)
  events.push(...segmenter.feed(frame(0.2)))
assert.equal(events[0]?.kind, 'speech')
for (let index = 0; index < 12; index++)
  events.push(...segmenter.feed(frame(0.001)))
const phrase = events.find((event) => event.kind === 'phrase')
assert.ok(phrase && phrase.kind === 'phrase', 'quiet ends the phrase')
assert.ok(phrase.samples.length > 30 * 512, 'phrase keeps the speech')
assert.ok(phrase.speechMs >= 900)

const click = new SpeechSegmenter()
for (let index = 0; index < 4; index++) click.feed(frame(0.3))
assert.equal(click.flush(), null, 'a click is dropped')

const tapped = new SpeechSegmenter()
for (let index = 0; index < 20; index++) tapped.feed(frame(0.3))
assert.equal(tapped.flush()?.kind, 'phrase', 'a tap on Send keeps the words')

assert.equal(cleanTranscript(' [BLANK_AUDIO] '), '')
assert.equal(cleanTranscript('(music) ♪♪'), '')
assert.equal(cleanTranscript(' Thanks for watching! ', 600), '')
assert.equal(
  cleanTranscript('Thanks for watching!', 4000),
  'Thanks for watching!',
)
assert.equal(cleanTranscript(' Hello   Serendipity. '), 'Hello Serendipity.')
assert.equal(cleanTranscript(42), '')

const quest =
  'Mozilla/5.0 (X11; Linux x86_64; Quest 2) AppleWebKit/537.36 OculusBrowser/36.0 Chrome/132 Safari/537.36'
assert.equal(portableModelFor(quest, 8), PORTABLE_MODELS.small)
assert.equal(portableModelFor('iPad Safari', 6), PORTABLE_MODELS.standard)
assert.equal(portableModelFor('Android phone', 4), PORTABLE_MODELS.small)

console.log('portable speech helpers ok')
