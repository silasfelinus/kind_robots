// What somebody has set about how WizBattle is seen and handled on this device:
// keys, aim, field of view, touch buttons and headset comfort. None of it
// changes the rules, and all of it stays in this browser. Pure, so that whatever
// was kept, by hand or by an older page, comes out as something usable.
export const OPTIONS_KEY = 'wizbattle.options.v1'

export const ACTIONS = [
  'ahead',
  'back',
  'left',
  'right',
  'jump',
  'dash',
  'plant',
  'tongue',
  'weapon',
  'fire',
  'end',
  'view',
] as const
export type Action = (typeof ACTIONS)[number]
export const ACTION_NAMES: Readonly<Record<Action, string>> = {
  ahead: 'Forward',
  back: 'Back',
  left: 'Left',
  right: 'Right',
  jump: 'Jump',
  dash: 'Dash',
  plant: 'Plant',
  tongue: 'Tongue, once grown',
  weapon: 'Next weapon',
  fire: 'Shoot',
  end: 'End the match',
  view: 'First or third person',
}
/** The first of each can be changed; the others always work, unless somebody gives them something else to do. */
const KEYS: Readonly<Record<Action, readonly string[]>> = {
  ahead: ['KeyW'],
  back: ['KeyS'],
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['Space'],
  dash: ['ShiftLeft', 'ShiftRight'],
  plant: ['KeyE', 'KeyQ'],
  tongue: ['KeyC'],
  weapon: ['KeyR'],
  fire: ['KeyF'],
  end: ['KeyG'],
  view: ['KeyV'],
}
/** Keys with work of their own: the mutations and weapons, the arrows, and the way out. */
const TAKEN =
  /^(?:Digit|Numpad)\d$|^Arrow|^(?:Escape|Tab|Enter|NumpadEnter|KeyX|MetaLeft|MetaRight|ContextMenu|F\d+)$/
export const bindable = (code: string) =>
  /^[A-Za-z][A-Za-z0-9]{1,24}$/.test(code) && !TAKEN.test(code)

export const TOUCH_BUTTONS = [
  'fire',
  'jump',
  'dash',
  'plant',
  'tongue',
  'weapon',
] as const
export type TouchButton = (typeof TOUCH_BUTTONS)[number]
/** Middles, in button widths from the right-hand edge and from the bottom. */
export type Spot = [right: number, up: number]
export const SPOTS: Readonly<Record<TouchButton, Spot>> = {
  fire: [1.45, 1.35],
  dash: [3, 0.75],
  jump: [2.8, 2.25],
  plant: [1.35, 2.95],
  tongue: [2.45, 3.5],
  weapon: [0.62, 4.05],
}

export const TURNS = [30, 45, 90, 'slow', 'fast'] as const
export type Turn = (typeof TURNS)[number]
export const EDGES = ['off', 'light', 'strong'] as const
export type Edges = (typeof EDGES)[number]
export const SLIME_EFFECTS = ['off', 'low', 'full'] as const
export type SlimeEffects = (typeof SLIME_EFFECTS)[number]
export function slimeStrength(mode: SlimeEffects, reduced: boolean): number {
  return mode === 'off' ? 0 : mode === 'full' && !reduced ? 1 : 0.24
}
/** What a leap, a tongue or a jetpack does to the view: takes it along, does so with its edges closed, or leaves it still and moves it in cuts (wizSteady.ts). */
export const LEAPS = ['smooth', 'edges', 'steps'] as const
export type Leaps = (typeof LEAPS)[number]
/** Through the mutant's own eyes, or from behind it (wizThird.ts). */
export const SIGHTS = ['first', 'third'] as const
export type View = (typeof SIGHTS)[number]
export type WizOptions = {
  view: View
  /** How far behind, 1 being the usual. */
  back: number
  /** Degrees from side to side on a screen of 16 by 9. */
  fov: number
  /** How fast each way of aiming turns, 1 being the usual. */
  mouse: number
  touch: number
  pad: number
  gyro: number
  invert: boolean
  keys: Record<Action, string>
  /** Take the whole display, and not only the window. */
  whole: boolean
  map: boolean
  /** No bobbing, no kick, no widening view, fewer sparks, and eyes that stay at one height. */
  calm: boolean
  slime: SlimeEffects
  leaps: Leaps
  /** Thumbs get a little help near somebody they can see. */
  help: boolean
  tilt: boolean
  size: number
  spots: Record<TouchButton, Spot>
  turn: Turn
  edges: Edges
  seated: boolean
  wrist: 'regular' | 'large'
}
export const OPTIONS: WizOptions = {
  view: 'first',
  back: 1,
  fov: 92,
  mouse: 1,
  touch: 1,
  pad: 1,
  gyro: 1,
  invert: false,
  keys: Object.fromEntries(ACTIONS.map((a) => [a, KEYS[a][0]!])) as Record<
    Action,
    string
  >,
  whole: true,
  map: true,
  calm: false,
  slime: 'low',
  leaps: 'edges',
  help: true,
  tilt: false,
  size: 1,
  spots: { ...SPOTS },
  turn: 45,
  edges: 'off',
  seated: false,
  wrist: 'regular',
}
export const RANGES = {
  fov: [70, 115, 1],
  back: [0.7, 1.7, 0.05],
  mouse: [0.2, 3, 0.05],
  touch: [0.2, 3, 0.05],
  pad: [0.2, 3, 0.05],
  gyro: [0.2, 3, 0.05],
  size: [0.7, 1.6, 0.05],
} as const
export type Ranged = keyof typeof RANGES

const row = (raw: unknown) =>
  raw && typeof raw === 'object' && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {}
const between = (raw: unknown, low: number, high: number, other: number) =>
  typeof raw === 'number' && Number.isFinite(raw)
    ? Math.min(high, Math.max(low, raw))
    : other
const flag = (raw: unknown, other: boolean) =>
  typeof raw === 'boolean' ? raw : other
export function parseOptions(raw: unknown): WizOptions {
  const o = row(raw),
    kept = row(o.keys),
    put = row(o.spots),
    keys = {} as Record<Action, string>,
    used = new Set<string>()
  // No key does two things: whoever comes first has it, and the other goes back to its own, or to nothing.
  for (const a of ACTIONS) {
    const code = kept[a]
    if (typeof code === 'string' && bindable(code) && !used.has(code)) {
      keys[a] = code
      used.add(code)
    }
  }
  for (const a of ACTIONS)
    if (!keys[a]) {
      keys[a] = KEYS[a].find((code) => !used.has(code)) ?? ''
      if (keys[a]) used.add(keys[a])
    }
  const ranged = Object.fromEntries(
    (Object.keys(RANGES) as Ranged[]).map((k) => [
      k,
      between(o[k], RANGES[k][0], RANGES[k][1], OPTIONS[k]),
    ]),
  ) as Record<Ranged, number>
  return {
    ...ranged,
    view: o.view === 'third' ? 'third' : 'first',
    keys,
    invert: flag(o.invert, false),
    whole: flag(o.whole, true),
    map: flag(o.map, true),
    calm: flag(o.calm, false),
    slime: SLIME_EFFECTS.includes(o.slime as SlimeEffects)
      ? (o.slime as SlimeEffects)
      : OPTIONS.slime,
    leaps: LEAPS.includes(o.leaps as Leaps)
      ? (o.leaps as Leaps)
      : OPTIONS.leaps,
    help: flag(o.help, true),
    tilt: flag(o.tilt, false),
    spots: Object.fromEntries(
      TOUCH_BUTTONS.map((b) => {
        const at = put[b]
        return [
          b,
          Array.isArray(at) && at.length === 2
            ? [
                between(at[0], 0.4, 40, SPOTS[b][0]),
                between(at[1], 0.4, 40, SPOTS[b][1]),
              ]
            : [...SPOTS[b]],
        ]
      }),
    ) as Record<TouchButton, Spot>,
    turn: TURNS.includes(o.turn as Turn) ? (o.turn as Turn) : OPTIONS.turn,
    edges: EDGES.includes(o.edges as Edges)
      ? (o.edges as Edges)
      : OPTIONS.edges,
    seated: flag(o.seated, false),
    wrist: o.wrist === 'large' ? 'large' : 'regular',
  }
}
/** Gives an action another key. Whatever had that key before gets the old one in exchange. */
export function rebind(
  options: WizOptions,
  action: Action,
  code: string,
): WizOptions {
  if (!bindable(code)) return options
  const keys = { ...options.keys },
    other = ACTIONS.find((a) => a !== action && keys[a] === code)
  if (other) keys[other] = keys[action]
  keys[action] = code
  return { ...options, keys }
}
/** What a key does, if anything: what it was given, or else what it always did as long as nobody took it for something else. */
export function actionOf(options: WizOptions, code: string): Action | null {
  return (
    ACTIONS.find((a) => options.keys[a] === code) ??
    ACTIONS.find((a) => KEYS[a].indexOf(code) > 0) ??
    null
  )
}
/** A key as it is printed on a keyboard. */
export function keyName(code: string) {
  if (!code) return 'none'
  const named: Record<string, string> = {
    Space: 'SPACE',
    ShiftLeft: 'SHIFT',
    ShiftRight: 'SHIFT',
    ControlLeft: 'CTRL',
    ControlRight: 'CTRL',
    AltLeft: 'ALT',
    AltRight: 'ALT',
    CapsLock: 'CAPS',
    Backspace: 'BACKSPACE',
  }
  return (
    named[code] ??
    code
      .replace(/^Key/, '')
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toUpperCase()
  )
}
/** The camera's angle from top to bottom, in radians. A screen on end keeps at least two thirds of what the sides show. */
export function lensOf(fov: number, aspect: number) {
  const wide = Math.tan((fov * Math.PI) / 360),
    tall = (wide * 9) / 16
  return (
    2 *
    Math.atan(
      Math.min(1.6, Math.max(tall, (wide * 0.55) / Math.max(0.3, aspect))),
    )
  )
}
