// WizBattle under two thumbs. The left one gets a stick wherever it lands, the
// right one turns the view anywhere on its side, and every power has a button of
// its own beside the one that shoots. Each button also turns the view when a
// thumb slides off it, so nobody has to stop aiming to press something. Their
// places and size are their owner's to choose.
import { TOUCH_BUTTONS } from './wizOptions'
import type { Spot, TouchButton, WizOptions } from './wizOptions'
import { make } from './wizStage'

/** Pixels a thumb travels for a full push, and radians a pixel of looking is worth. */
const THROW = 52,
  TURN = 0.0044
/** `jump` from nought to one is a crouch or what is left in a tank; `dash` says what that button does as well. */
export type Dress = {
  jump: number
  dash: { label: string; ready: number }
  tongue: number | null
  plant: { label: string; ready: number } | null
  weapon: string | null
}
const NAMES: Readonly<Record<TouchButton, string>> = {
  fire: 'Shoot',
  jump: 'Jump',
  dash: 'Dash',
  plant: 'Plant',
  tongue: 'Tongue',
  weapon: 'Next weapon',
}
const SIGNS: Readonly<Record<TouchButton, string>> = {
  fire: '✹',
  jump: '⤒',
  dash: '»',
  plant: '✚',
  tongue: '∿',
  weapon: '⟳',
}

export class WizTouch {
  readonly root = make('div', 'wiz-touch')
  readonly pause = make('button', 'wiz-touch__pause', 'II')
  /** First or third person. */
  readonly view = make('button', 'wiz-touch__pause is-view', '')
  private readonly knob = make('div', 'wiz-touch__knob')
  private readonly ring = make('div', 'wiz-touch__ring')
  private readonly buttons = {} as Record<TouchButton, HTMLButtonElement>
  private readonly bar = make('div', 'wiz-touch__bar')
  private walker: { id: number; x: number; y: number } | null = null
  private readonly lookers = new Map<
    number,
    { x: number; y: number; button: TouchButton | null }
  >()
  private dragged: {
    id: number
    button: TouchButton
    dx: number
    dy: number
  } | null = null
  private wear = ''
  private arranging = false
  move: [number, number] = [0, 0]
  private turned: [number, number] = [0, 0]
  private readonly held = new Set<TouchButton>()
  /** Pressed since the last look, for whatever happens once a press. */
  private readonly once = new Set<TouchButton>()
  /** `press` is any touch at all: the moment to ask the browser for things it gives only then. */
  constructor(
    private readonly options: () => WizOptions,
    private readonly host: {
      spot(button: TouchButton, at: Spot): void
      pause(): void
      view(): void
      press(): void
      done(): void
      reset(): void
    },
  ) {
    const { root } = this
    root.hidden = true
    root.setAttribute('aria-label', 'Touch controls')
    this.ring.append(this.knob)
    root.append(this.ring)
    for (const b of TOUCH_BUTTONS) {
      const node = (this.buttons[b] = make(
        'button',
        'wiz-touch__button is-' + b,
      ))
      node.setAttribute('aria-label', NAMES[b])
      node.dataset.button = b
      node.append(make('b', '', SIGNS[b]), make('span', '', NAMES[b]))
      root.append(node)
    }
    const done = make('button', '', 'Done'),
      back = make('button', '', 'Put them back')
    done.addEventListener('click', () => host.done())
    back.addEventListener('click', () => {
      host.reset()
      this.place()
    })
    this.bar.append(
      make('p', '', 'Drag each button to where your thumb wants it.'),
      done,
      back,
    )
    this.bar.hidden = true
    root.append(this.bar)
    root.append(make('p', 'wiz-turn', 'Turn it sideways to see more'))
    this.pause.setAttribute('aria-label', 'Pause')
    this.pause.hidden = true
    this.pause.addEventListener('click', () => host.pause())
    this.view.hidden = true
    this.view.addEventListener('click', () => host.view())
    root.addEventListener('pointerdown', (event) => this.down(event))
    root.addEventListener('pointermove', (event) => this.moved(event))
    for (const type of [
      'pointerup',
      'pointercancel',
      'lostpointercapture',
    ] as const)
      root.addEventListener(type, (event) => this.up(event))
    root.addEventListener('contextmenu', (event) => event.preventDefault())
  }
  /** Pixels at the left that the camera's notch takes. */
  get inset() {
    return this.root.offsetLeft || 0
  }
  private get unit() {
    const u = Number.parseFloat(getComputedStyle(this.buttons.jump).width)
    return Number.isFinite(u) && u > 0 ? u : 64
  }
  show(on: boolean, arranging = false) {
    if (this.root.hidden === !on && this.arranging === arranging) return
    this.arranging = arranging
    this.root.hidden = !on
    this.bar.hidden = !arranging
    this.root.classList.toggle('is-arranging', arranging)
    if (on) this.place()
    this.drop()
  }
  /** Everything where its owner put it, as far as that is still on the screen. */
  place() {
    const { size, spots } = this.options()
    this.root.style.setProperty('--size', String(size))
    for (const b of TOUCH_BUTTONS) {
      this.buttons[b].style.setProperty('--right', String(spots[b][0]))
      this.buttons[b].style.setProperty('--up', String(spots[b][1]))
    }
  }
  /** What the button for it leads to. */
  sees(third: boolean) {
    const say = third ? '1st' : '3rd'
    if (this.view.textContent !== say) {
      this.view.textContent = say
      this.view.setAttribute(
        'aria-label',
        third ? 'Go to first person' : 'Go to third person',
      )
    }
  }
  drop() {
    this.walker = null
    this.lookers.clear()
    this.held.clear()
    this.once.clear()
    this.move = [0, 0]
    this.turned = [0, 0]
    this.dragged = null
    this.ring.classList.remove('is-held')
    this.knob.style.transform = ''
  }
  private buttonOf(event: PointerEvent) {
    return (
      (event.target as HTMLElement).closest?.(
        '[data-button]',
      ) as HTMLElement | null
    )?.dataset.button as TouchButton | undefined
  }
  private down(event: PointerEvent) {
    const button = this.buttonOf(event),
      { width, left, height, top } = this.root.getBoundingClientRect()
    if (!button && (event.target as HTMLElement).closest('button')) return
    event.preventDefault()
    try {
      this.root.setPointerCapture(event.pointerId)
    } catch {
      /* gone already */
    }
    if (this.arranging) {
      if (button) {
        const at = this.buttons[button].getBoundingClientRect()
        this.dragged = {
          id: event.pointerId,
          button,
          dx: at.left + at.width / 2 - event.clientX,
          dy: at.top + at.height / 2 - event.clientY,
        }
      }
      return
    }
    if (button) {
      this.held.add(button)
      this.once.add(button)
      this.buttons[button].classList.add('is-down')
    } else if (!this.walker && event.clientX - left < width * 0.42) {
      const x = Math.max(70, event.clientX - left),
        y = Math.min(height - 70, event.clientY - top)
      this.walker = { id: event.pointerId, x: x + left, y: y + top }
      this.ring.classList.add('is-held')
      this.ring.style.left = x + 'px'
      this.ring.style.top = y + 'px'
      this.walk(event)
      return
    }
    this.lookers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      button: button ?? null,
    })
  }
  private walk(event: PointerEvent) {
    const w = this.walker!,
      dx = event.clientX - w.x,
      dy = event.clientY - w.y,
      far = Math.hypot(dx, dy),
      k = far > THROW ? THROW / far : 1
    this.knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`
    this.move = far < 7 ? [0, 0] : [(dx * k) / THROW, (-dy * k) / THROW]
  }
  private moved(event: PointerEvent) {
    if (this.dragged?.id === event.pointerId) {
      const { button, dx, dy } = this.dragged,
        { right, bottom, width, height } = this.root.getBoundingClientRect(),
        u = this.unit
      const in_ = (v: number, most: number) =>
        Math.round(Math.max(0.5, Math.min(most / u - 0.5, v / u)) * 100) / 100
      this.host.spot(button, [
        in_(right - event.clientX - dx, width),
        in_(bottom - event.clientY - dy, height),
      ])
      this.place()
      return
    }
    if (this.walker?.id === event.pointerId) {
      this.walk(event)
      return
    }
    const thumb = this.lookers.get(event.pointerId)
    if (!thumb) return
    this.turned[0] += (event.clientX - thumb.x) * TURN
    this.turned[1] -= (event.clientY - thumb.y) * TURN
    thumb.x = event.clientX
    thumb.y = event.clientY
  }
  private up(event: PointerEvent) {
    if (event.type === 'pointerup') this.host.press()
    if (this.dragged?.id === event.pointerId) this.dragged = null
    if (this.walker?.id === event.pointerId) {
      this.walker = null
      this.move = [0, 0]
      this.ring.classList.remove('is-held')
      this.ring.style.left = this.ring.style.top = ''
      this.knob.style.transform = ''
    }
    const thumb = this.lookers.get(event.pointerId)
    if (!thumb) return
    this.lookers.delete(event.pointerId)
    if (
      thumb.button &&
      ![...this.lookers.values()].some((t) => t.button === thumb.button)
    ) {
      this.held.delete(thumb.button)
      this.buttons[thumb.button].classList.remove('is-down')
    }
  }
  /** What the thumbs have asked for since the last frame. */
  read() {
    const { once, held, turned } = this,
      on = (b: TouchButton) => held.has(b) || once.has(b),
      read = {
        move: this.move,
        look: turned,
        fire: on('fire'),
        jump: on('jump'),
        dash: on('dash'),
        plant: on('plant'),
        tongue: on('tongue'),
        weapon: once.has('weapon'),
        busy: !!this.walker || this.lookers.size > 0,
      }
    this.turned = [0, 0]
    once.clear()
    return read
  }
  /** What each button does just now, and how far it is from doing it again. */
  dress(d: Dress) {
    const wear = JSON.stringify(d)
    if (wear === this.wear) return
    this.wear = wear
    const { buttons } = this,
      ready = (b: TouchButton, k: number) => {
        buttons[b].style.setProperty('--ready', String(k))
        buttons[b].classList.toggle('is-ready', k >= 1)
      }
    ready('fire', 1)
    ready('jump', d.jump)
    ready('dash', d.dash.ready)
    buttons.dash.lastElementChild!.textContent = d.dash.label
    buttons.plant.hidden = !d.plant
    buttons.tongue.hidden = d.tongue === null
    if (d.tongue !== null) ready('tongue', d.tongue)
    buttons.weapon.hidden = !d.weapon
    if (d.plant) {
      buttons.plant.lastElementChild!.textContent = d.plant.label
      ready('plant', d.plant.ready)
    }
    if (d.weapon) {
      buttons.weapon.lastElementChild!.textContent = d.weapon
      ready('weapon', 1)
    }
  }
  dispose() {
    this.root.remove()
    this.pause.remove()
    this.view.remove()
  }
}
