import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  keyboardPan,
  keyboardRoom,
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

function fakePage(obeysScroll: boolean, fixedField = false, width = 834) {
  const style = new Map<string, string>()
  const attributes = new Map<string, string>()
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
        clientWidth: width,
        setAttribute: (name: string, value: string) =>
          attributes.set(name, value),
        removeAttribute: (name: string) => attributes.delete(name),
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
    getComputedStyle: () => ({ overflowY: 'visible', position: 'static' }),
    setTimeout: () => 1,
    clearTimeout: () => {},
  })
  const stop = watchLayoutViewportHeight(view as unknown as Window)
  return { style, attributes, visual, stop }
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

test('a field the smaller page would cut off keeps the page and the slide', () => {
  const { style, visual, stop } = fakePage(true, true)
  Object.assign(visual, { height: 644, offsetTop: 411 })
  visual.dispatchEvent(new Event('scroll'))
  assert.equal(visual.offsetTop, 411)
  assert.equal(style.get('--kr-layout-top'), '0px')
  assert.equal(style.get('--kr-layout-height'), '1056px')
  stop()
})

test('only a wide page with little left above the keyboard is short of room', () => {
  const landscape = { width: 1194, height: 697 }
  assert.equal(keyboardRoom(landscape, { height: 270, scale: 1 }), 'short')
  assert.equal(keyboardRoom(landscape, { height: 640, scale: 1 }), 'none')
  assert.equal(keyboardRoom(landscape, { height: 270, scale: 2 }), 'none')
  const portrait = { width: 834, height: 1056 }
  assert.equal(keyboardRoom(portrait, { height: 644, scale: 1 }), 'tall')
  const phone = { width: 390, height: 760 }
  assert.equal(keyboardRoom(phone, { height: 400, scale: 1 }), 'tall')
})

test('a landscape keyboard leaves the page full size and says what is visible', () => {
  const { style, attributes, visual, stop } = fakePage(true, true, 1400)
  Object.assign(visual, { height: 270, offsetTop: 411 })
  visual.dispatchEvent(new Event('resize'))
  assert.equal(attributes.get('data-kr-keyboard'), 'short')
  assert.equal(style.get('--kr-layout-height'), '1056px')
  assert.equal(style.get('--kr-visible-height'), '270px')
  assert.equal(visual.offsetTop, 411)
  Object.assign(visual, { height: 1056, offsetTop: 0 })
  visual.dispatchEvent(new Event('resize'))
  assert.equal(attributes.size, 0)
  assert.equal(style.has('--kr-visible-height'), false)
  stop()
})
