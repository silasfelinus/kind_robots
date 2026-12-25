// How WizBattle sits on a page. While a battle is on, the picture is the whole
// window, and the whole display where the browser lets it: nothing of the page
// round it shows, whatever that page has or grows later. When the battle ends,
// or somebody pauses it, the page is back as it was. Also the menu that a pause
// opens, and the settings in it.
import {
  ACTIONS,
  ACTION_NAMES,
  LEAPS,
  OPTIONS,
  RANGES,
  SIGHTS,
  SLIME_EFFECTS,
  SPOTS,
  keyName,
  rebind,
} from './wizOptions'
import type { Action, Ranged, WizOptions } from './wizOptions'
import './wizStage.css'

/** `between` is anywhere in WizBattle that is not a battle under way: the console, the lobby, the result. */
export type View = 'off' | 'between' | 'battle' | 'paused' | 'arranging'
export type StageHost = {
  options(): WizOptions
  change(options: WizOptions): void
  resume(): void
  end(): void
  leave(): void
  /** Lets somebody move the touch buttons about, and says when they are done. */
  arrange(on: boolean): void
}
const CARRY = 'viewport-fit=cover'

export class WizStage {
  view: View = 'off'
  private readonly stage: HTMLElement
  private readonly menu = make('section', 'wiz-ui wiz-pause')
  private readonly title = make('h2', '', 'Paused')
  private readonly line = make('p', '')
  private readonly end = make('button', '', 'End the match')
  private readonly sight = make('button', 'wiz-pause__view', '')
  private readonly settings = make('div', 'wiz-settings')
  private filled = false
  private awake: { release(): Promise<void> } | null = null
  private catching: ((event: KeyboardEvent) => void) | null = null
  private readonly undo: (() => void)[] = []
  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly host: StageHost,
    onLeftFullscreen: () => void,
  ) {
    this.stage = canvas.parentElement!
    const { menu } = this,
      words = make('div', 'wiz-pause__words'),
      row = make('div', 'wiz-pause__row')
    menu.setAttribute('aria-label', 'WizBattle, paused')
    menu.hidden = true
    const back = make('button', 'wiz-pause__go', 'Back to the battle'),
      more = make('button', '', 'Settings'),
      leave = make('button', '', 'Leave WizBattle'),
      fold = make('button', 'wiz-pause__fold', 'Show the page')
    back.addEventListener('click', () => host.resume())
    this.end.addEventListener('click', () => host.end())
    leave.addEventListener('click', () => host.leave())
    this.sight.addEventListener('click', () => {
      const now = host.options()
      host.change({ ...now, view: now.view === 'third' ? 'first' : 'third' })
      if (!this.settings.hidden) this.fillSettings()
      this.showSight()
    })
    more.setAttribute('aria-expanded', 'false')
    more.addEventListener('click', () => {
      const open = this.settings.hidden
      if (open) this.fillSettings()
      this.settings.hidden = !open
      more.setAttribute('aria-expanded', String(open))
    })
    // On a small screen the menu lies over the page that a pause has just brought back.
    fold.addEventListener('click', () => {
      const small = menu.classList.toggle('is-folded')
      fold.textContent = small ? 'Show the menu' : 'Show the page'
    })
    this.settings.hidden = true
    words.append(this.title, this.line)
    row.append(back, this.sight, more, this.end, leave, fold)
    menu.append(words, row, this.settings)
    this.stage.append(menu)
    const on = (type: string, act: () => void) => {
      document.addEventListener(type, act)
      this.undo.push(() => document.removeEventListener(type, act))
    }
    on('fullscreenchange', () => {
      const now = document.fullscreenElement === this.stage,
        had = this.filled
      this.filled = now
      if (had && !now && this.view === 'battle') onLeftFullscreen()
    })
    on('visibilitychange', () => {
      if (!document.hidden && this.view === 'battle') this.stayAwake(true)
    })
  }
  /** What goes over the picture beside the menu. */
  add(node: HTMLElement) {
    node.classList.add('wiz-ui')
    this.stage.append(node)
  }
  get size() {
    return {
      width: this.canvas.clientWidth || 1,
      height: this.canvas.clientHeight || 1,
    }
  }

  private showSight() {
    this.sight.textContent =
      this.host.options().view === 'third'
        ? 'Go to first person'
        : 'Go to third person'
  }
  show(
    view: View,
    why: { title: string; line: string; end: string } = {
      title: 'Paused',
      line: '',
      end: 'End the match',
    },
  ) {
    if (view === 'paused') {
      this.title.textContent = why.title
      this.line.textContent = why.line
      this.end.textContent = why.end
      this.showSight()
    }
    if (view === this.view) return
    const was = this.view,
      whole = view === 'battle' || view === 'arranging',
      { dataset } = document.documentElement
    this.view = view
    if (view === 'off') delete dataset.wizbattleView
    else dataset.wizbattleView = view
    this.menu.hidden = view !== 'paused'
    if (view !== 'paused') this.menu.classList.remove('is-folded')
    if (view === 'battle' || view === 'off') {
      this.settings.hidden = true
      this.catch(null)
    }
    if (whole === (was === 'battle' || was === 'arranging')) return
    // The picture reaches under the camera's notch only while it is all there is.
    const meta = document.querySelector<HTMLMetaElement>('meta[name=viewport]')
    if (meta)
      meta.content = whole
        ? meta.content + ', ' + CARRY
        : meta.content.replace(', ' + CARRY, '')
    if (whole) {
      // A dialog that was left open would keep every press for itself.
      for (const dialog of document.querySelectorAll<HTMLDialogElement>(
        'dialog[open]',
      ))
        dialog.close()
      if (view === 'battle') this.canvas.focus({ preventScroll: true })
    } else this.empty()
    this.stayAwake(whole)
  }
  /** Asks for the whole display. Browsers grant it only right after a press, and an iPhone never does: then the window is what there is. */
  fill() {
    if (
      this.filled ||
      !this.host.options().whole ||
      this.view !== 'battle' ||
      !this.stage.requestFullscreen
    )
      return
    void this.stage
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() => {
        if (this.view !== 'battle') {
          this.empty()
          return
        }
        void (
          screen.orientation as
            | (ScreenOrientation & { lock?: (to: string) => Promise<void> })
            | undefined
        )
          ?.lock?.('landscape')
          .catch(() => {
            /* a computer, or a tablet that is held as its owner likes */
          })
      })
      .catch(() => {
        /* the next press asks again */
      })
  }
  private empty() {
    if (document.fullscreenElement === this.stage)
      void document.exitFullscreen().catch(() => {})
    this.filled = false
  }
  /** Somebody aiming by controller or by turning the device touches no screen for minutes. */
  private stayAwake(on: boolean) {
    const lock = (
      navigator as Navigator & {
        wakeLock?: {
          request(kind: 'screen'): Promise<{ release(): Promise<void> }>
        }
      }
    ).wakeLock
    if (!on) {
      void this.awake?.release().catch(() => {})
      this.awake = null
      return
    }
    void lock
      ?.request('screen')
      .then((held) => {
        if (this.view === 'battle') this.awake = held
        else void held.release()
      })
      .catch(() => {})
  }

  // --- Settings -----------------------------------------------------------------
  private set(part: Partial<WizOptions>) {
    this.host.change({ ...this.host.options(), ...part })
  }
  private catch(then: ((event: KeyboardEvent) => void) | null) {
    if (this.catching)
      window.removeEventListener('keydown', this.catching, true)
    this.catching = then
    if (then) window.addEventListener('keydown', then, true)
  }
  private fillSettings() {
    const { settings } = this,
      o = this.host.options(),
      touch = matchMedia('(any-pointer: coarse)').matches,
      mouse = matchMedia('(any-pointer: fine)').matches || !touch
    this.catch(null)
    const group = (name: string, ...rows: HTMLElement[]) => {
      const box = make('fieldset', '')
      box.append(make('legend', '', name), ...rows)
      return box
    }
    const range = (key: Ranged, name: string, say: (v: number) => string) => {
      const label = make('label', ''),
        input = make('input', ''),
        now = make('output', '', say(o[key])),
        [low, high, step] = RANGES[key]
      input.type = 'range'
      input.min = String(low)
      input.max = String(high)
      input.step = String(step)
      input.value = String(o[key])
      input.name = 'wiz-' + key
      input.addEventListener('input', () => {
        this.set({ [key]: Number(input.value) })
        now.textContent = say(Number(input.value))
      })
      label.append(make('span', '', name), input, now)
      return label
    }
    const tick = (
      key: 'invert' | 'whole' | 'map' | 'calm' | 'help' | 'tilt',
      name: string,
    ) => {
      const label = make('label', 'is-tick'),
        input = make('input', '')
      input.type = 'checkbox'
      input.checked = o[key]
      input.name = 'wiz-' + key
      input.addEventListener('change', () => {
        if (key === 'tilt' && input.checked) askToTilt()
        this.set({ [key]: input.checked })
      })
      label.append(input, make('span', '', name))
      return label
    }
    const pick = <K extends 'view' | 'slime' | 'leaps'>(
      key: K,
      name: string,
      list: readonly WizOptions[K][],
      say: (v: WizOptions[K]) => string,
    ) => {
      const label = make('label', ''),
        select = make('select', '')
      select.name = 'wiz-' + key
      select.setAttribute('aria-label', name)
      list.forEach((v, i) => {
        const option = make('option', '', say(v))
        option.value = String(i)
        option.selected = v === o[key]
        select.append(option)
      })
      select.addEventListener('change', () =>
        this.set({ [key]: list[Number(select.value)]! }),
      )
      label.append(make('span', '', name), select)
      return label
    }
    const press = (name: string, act: () => void) => {
      const button = make('button', '', name)
      button.addEventListener('click', act)
      return button
    }
    const times = (v: number) => v.toFixed(2).replace(/0$/, '') + '×'
    const keys = make('div', 'wiz-keys')
    const listKeys = () => {
      const now = this.host.options()
      keys.replaceChildren(
        ...ACTIONS.map((action: Action) => {
          const button = make('button', '', keyName(now.keys[action])),
            label = make('div', '')
          button.setAttribute(
            'aria-label',
            ACTION_NAMES[action] +
              ': ' +
              keyName(now.keys[action]) +
              '. Press to change',
          )
          button.addEventListener('click', () => {
            button.textContent = 'Press a key'
            this.catch((event) => {
              event.preventDefault()
              event.stopPropagation()
              this.catch(null)
              if (event.code !== 'Escape')
                this.host.change(
                  rebind(this.host.options(), action, event.code),
                )
              listKeys()
            })
          })
          label.append(make('span', '', ACTION_NAMES[action]), button)
          return label
        }),
      )
    }
    listKeys()
    settings.replaceChildren(
      group(
        'View',
        pick('view', 'Seen in', SIGHTS, (v) =>
          v === 'third' ? 'Third person' : 'First person',
        ),
        range('back', 'Third person: how far behind', times),
        range('fov', 'Field of view', (v) => Math.round(v) + '°'),
        tick('whole', 'Use the whole display'),
        tick('map', 'Show the map'),
        pick(
          'slime',
          'Slime effects',
          SLIME_EFFECTS,
          (v) => ({ off: 'Off', low: 'Low', full: 'Full' })[v],
        ),
        tick('calm', 'Less motion: no bobbing, kick or stretching'),
        pick(
          'leaps',
          'Leaps, flights and tongues',
          LEAPS,
          (v) =>
            ({
              smooth: 'Show all of it',
              edges: 'Close the edges',
              steps: 'Still picture, in steps',
            })[v],
        ),
      ),
      ...(mouse
        ? [
            group(
              'Mouse and keys',
              range('mouse', 'Mouse speed', times),
              tick('invert', 'Up and down swapped'),
              keys,
            ),
          ]
        : []),
      ...(touch
        ? [
            group(
              'Touch',
              range('touch', 'Thumb speed', times),
              range('size', 'Button size', times),
              tick('tilt', 'Aim by turning the device too'),
              range('gyro', 'Turning speed', times),
              tick('help', 'A little help with aiming'),
              press('Move the buttons', () => this.host.arrange(true)),
            ),
          ]
        : []),
      group(
        'Controller',
        range('pad', 'Stick speed', times),
        ...(touch ? [] : [tick('help', 'A little help with aiming')]),
        ...(mouse ? [] : [tick('invert', 'Up and down swapped')]),
        make(
          'p',
          '',
          'RT shoots, A jumps, B or LT dashes, X or RB plants, Y changes weapon, LB is the weapon before it or, once grown, the tongue, a click of the right stick goes between first and third person, Start pauses.',
        ),
      ),
      press('Put everything back', () => {
        this.host.change({
          ...OPTIONS,
          keys: { ...OPTIONS.keys },
          spots: { ...SPOTS },
        })
        this.fillSettings()
      }),
    )
  }
  dispose() {
    this.show('off')
    this.catch(null)
    for (const undo of this.undo) undo()
    this.menu.remove()
  }
}

/** An iPhone asks its owner first, and only during a press. */
export function askToTilt() {
  const { requestPermission } =
    (
      globalThis as {
        DeviceMotionEvent?: { requestPermission?: () => Promise<string> }
      }
    ).DeviceMotionEvent ?? {}
  if (requestPermission)
    void requestPermission.call(DeviceMotionEvent).catch(() => {})
}
export function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = '',
) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  if (node instanceof HTMLButtonElement) node.type = 'button'
  return node
}
