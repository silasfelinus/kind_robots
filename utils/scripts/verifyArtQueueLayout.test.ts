import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeQueueLayout } from '../artQueueLayout'

test('an existing Art/Text preference keeps its choices and gains the new default panels', () => {
  assert.deepEqual(normalizeQueueLayout({ text: true, art: false }), {
    panels: {
      text: true,
      art: false,
      active: true,
      groups: true,
      finished: true,
    },
    sizes: { textHeight: 40, finishedWidth: 40 },
  })
})

test('the layout accepts all panels hidden and bounds sizes from storage', () => {
  assert.deepEqual(
    normalizeQueueLayout({
      text: false,
      art: false,
      active: false,
      groups: false,
      finished: false,
      textHeight: -15,
      finishedWidth: 100,
    }),
    {
      panels: {
        text: false,
        art: false,
        active: false,
        groups: false,
        finished: false,
      },
      sizes: { textHeight: 25, finishedWidth: 65 },
    },
  )
})

test('unusable stored choices fall back to safe defaults', () => {
  assert.deepEqual(
    normalizeQueueLayout({
      text: 0,
      art: 'false',
      textHeight: 52.7,
      finishedWidth: NaN,
    }),
    {
      panels: {
        text: false,
        art: true,
        active: true,
        groups: true,
        finished: true,
      },
      sizes: { textHeight: 53, finishedWidth: 40 },
    },
  )
  assert.deepEqual(
    normalizeQueueLayout(null),
    normalizeQueueLayout('legacy bad value'),
  )
})
