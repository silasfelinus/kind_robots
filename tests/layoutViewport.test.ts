import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  keyboardPan,
  layoutViewportHeight,
  watchLayoutViewportHeight,
} from '../utils/layoutViewport'

test('the shell never grows past the page, whatever the visual viewport says', () => {
  assert.equal(layoutViewportHeight(1056, { height: 1056, scale: 1.517 }), 1056)
  assert.equal(layoutViewportHeight(1056, { height: 644, scale: 1 }), 644)
  assert.equal(layoutViewportHeight(1056, { height: 528, scale: 2 }), 1056)
  assert.equal(layoutViewportHeight(1056, null), 1056)
})

test('only a keyboard counts as a pan, not a pinch zoom', () => {
  assert.equal(
    keyboardPan(1056, { height: 644, scale: 1, offsetTop: 411 }),
    411,
  )
  assert.equal(keyboardPan(1056, { height: 528, scale: 2, offsetTop: 300 }), 0)
  assert.equal(keyboardPan(1056, { height: 1056, scale: 1, offsetTop: 0 }), 0)
})

function field(bottom: () => number) {
  return {
    parentElement: null,
    getBoundingClientRect: () => ({ bottom: bottom() }),
  }
}

function fakePage(obeysScroll: boolean, fixedField = false) {
  const style = new Map<string, string>()
  const visual = Object.assign(new EventTarget(), {
    height: 1056,
    scale: 1,
    offsetTop: 0,
  })
  const view = Object.assign(new EventTarget(), {
    innerHeight: 1056,
    visualViewport: visual,
    screen: { orientation: new EventTarget() },
    document: Object.assign(new EventTarget(), {
      activeElement: field(() =>
        fixedField ? 1040 : parseInt(style.get('--kr-layout-height') ?? '0'),
      ),
      documentElement: {
        clientHeight: 1056,
        getBoundingClientRect: () => ({ top: 0 }),
        style: {
          getPropertyValue: (name: string) => style.get(name) ?? '',
          setProperty: (name: string, value: string) => style.set(name, value),
          removeProperty: (name: string) => style.delete(name),
        },
      },
    }),
    scrollTo: () => {
      if (obeysScroll) visual.offsetTop = 0
    },
    requestAnimationFrame: (run: () => void) => (run(), 1),
    cancelAnimationFrame: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {},
  })
  const stop = watchLayoutViewportHeight(view as unknown as Window)
  return { style, visual, stop }
}

test('opening the iPad keyboard shrinks the shell and undoes the slide', () => {
  const { style, visual, stop } = fakePage(true)
  assert.equal(style.get('--kr-layout-height'), '1056px')
  Object.assign(visual, { height: 644, offsetTop: 411 })
  visual.dispatchEvent(new Event('scroll'))
  assert.equal(visual.offsetTop, 0)
  assert.equal(style.get('--kr-layout-height'), '644px')
  assert.equal(style.get('--kr-layout-top'), '0px')
  Object.assign(visual, { height: 1056 })
  visual.dispatchEvent(new Event('resize'))
  assert.equal(style.get('--kr-layout-height'), '1056px')
  stop()
  assert.equal(style.size, 0)
})

test('when the browser keeps the slide, the shell moves to meet it', () => {
  const { style, visual, stop } = fakePage(false)
  Object.assign(visual, { height: 644, offsetTop: 411 })
  visual.dispatchEvent(new Event('resize'))
  assert.equal(style.get('--kr-layout-top'), '411px')
  Object.assign(visual, { height: 1056, offsetTop: 0 })
  visual.dispatchEvent(new Event('resize'))
  assert.equal(style.get('--kr-layout-top'), '0px')
  stop()
})

test('a slide that a fixed sheet still needs is left alone', () => {
  const { style, visual, stop } = fakePage(true, true)
  Object.assign(visual, { height: 644, offsetTop: 411 })
  visual.dispatchEvent(new Event('scroll'))
  assert.equal(visual.offsetTop, 411)
  assert.equal(style.get('--kr-layout-top'), '0px')
  stop()
})
