import assert from 'node:assert/strict'
import test from 'node:test'
import {
  CHAT_ART_DELAY_CHOICES,
  chatArtDelayHint,
  chatArtDelaySetting,
  chatArtDelayWindow,
  isChatArtDelayMinutes,
  textsAfterEnd,
  type CompanionTextRow,
} from '../chatArtDelay'

const start = new Date('2026-12-28T04:00:00Z')
const at = (minutes: number) => new Date(start.getTime() + minutes * 60_000)
const five = chatArtDelaySetting(null)
const sent = (minutes: number, model = 'qwen3:8b'): CompanionTextRow => ({
  model,
  status: 'DONE',
  createdAt: at(minutes - 1),
  finishedAt: at(minutes),
})
const asked = (minutes: number, model = 'qwen3:8b'): CompanionTextRow => ({
  model,
  status: 'PENDING',
  createdAt: at(minutes),
  finishedAt: null,
})
const group = (
  model: string,
  maxPriority: number,
  created: number,
  due: number | null = null,
) => ({
  model,
  maxPriority,
  oldestCreatedAt: at(created).toISOString(),
  earliestDeadlineAt: due === null ? null : at(due).toISOString(),
})

test('the delay is five minutes until someone picks another length or off', () => {
  assert.equal(five.minutes, 5)
  assert.equal(chatArtDelaySetting({ note: '0', pausedAt: null }).minutes, 0)
  assert.equal(chatArtDelaySetting({ note: '15', pausedAt: null }).minutes, 15)
  assert.equal(chatArtDelaySetting({ note: 'x', pausedAt: null }).minutes, 5)
  assert.ok(CHAT_ART_DELAY_CHOICES.every(isChatArtDelayMinutes))
  for (const bad of [-1, 3.5, 600, '5', null, undefined])
    assert.equal(isChatArtDelayMinutes(bad), false)
})

test('art waits from her text, and gets the GPU back when the time is up', () => {
  const window = chatArtDelayWindow([sent(0)], five, at(4))
  assert.deepEqual(window, { until: at(5), model: 'qwen3:8b' })
  assert.equal(chatArtDelayWindow([sent(0)], five, at(5)), null)
  assert.equal(chatArtDelayWindow([], five, at(0)), null)
  const off = { minutes: 0, endedAt: null }
  assert.equal(chatArtDelayWindow([sent(0)], off, at(1)), null)
})

test('a text during the wait starts it again; one that comes later does not', () => {
  const until = (text: CompanionTextRow, now: number) =>
    chatArtDelayWindow([sent(0), text], five, at(now))?.until
  assert.deepEqual(until(asked(4), 6), at(9))
  assert.equal(until(asked(6), 7), undefined)
  // Asking alone never holds art: the wait follows a text she sent.
  assert.equal(chatArtDelayWindow([asked(0)], five, at(1)), null)
})

test('Unpause art ends this wait and the next text starts a new one', () => {
  const ended = { minutes: 5, endedAt: at(2) }
  assert.equal(chatArtDelayWindow([sent(0)], ended, at(2)), null)
  // A reply already being written when art was unpaused does not take it back.
  const late = { ...sent(4), createdAt: at(1) }
  assert.deepEqual(textsAfterEnd([late], ended), [])
  assert.ok(chatArtDelayWindow([sent(6)], ended, at(7)))
})

test('the scheduler keeps her model, but never makes another chat wait for it', () => {
  const hint = (
    texts: CompanionTextRow[],
    groups: ReturnType<typeof group>[],
    now: number,
  ) =>
    chatArtDelayHint({
      window: chatArtDelayWindow(texts, five, at(now)),
      texts,
      groups,
      interactivePriority: 80,
      now: at(now),
    })
  assert.deepEqual(hint([sent(0)], [], 1), {
    model: 'qwen3:8b',
    expiresAt: at(1.5).toISOString(),
  })
  assert.equal(hint([sent(0)], [], 4.9)?.expiresAt, at(5).toISOString())
  assert.equal(hint([sent(0)], [], 5), null)
  // Sabrina answers on her own model, so a text to her moves the hint.
  assert.equal(
    hint([asked(2, 'llama2'), sent(0)], [group('llama2', 90, 2)], 2)?.model,
    'llama2',
  )
  // Whoever has waited longest is answered first.
  assert.equal(
    hint([sent(0)], [group('qwen3:8b', 90, 3), group('llama2', 90, 2)], 3)
      ?.model,
    'llama2',
  )
  // The first text of a chat loads the model once, not once per batch.
  assert.equal(
    hint([asked(0)], [group('qwen3:8b', 90, 0)], 1)?.model,
    'qwen3:8b',
  )
  assert.equal(hint([], [group('qwen3:8b', 90, 0)], 1), null)
  // Background text waits, unless it is nearly due.
  assert.equal(hint([sent(0)], [group('b', 0, 0, 60)], 1)?.model, 'qwen3:8b')
  assert.equal(hint([sent(0)], [group('b', 0, 0, 8)], 1), null)
})
