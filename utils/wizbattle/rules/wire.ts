// What travels between a page and the room service when several people play one
// match. The room service runs the match; a page sends what its buttons ask for
// and is sent what has changed since the last time. What a fighter or a shot is
// made of is not written down here: whatever the rules keep about them goes
// along, so a new mutation, or one that is gone, needs nothing in this file.
// Pure, and used by both ends, so they agree on what a message is.
import { CART, COMBOS, MUTATIONS, WEAPONS } from './mutations'
import { MOVES } from './moves'
import {
  FLOOD,
  PACE,
  ROUND,
  SKILLS,
  TARGETS,
  WIZ_VERSION,
  still,
} from './match'
import type { Input, Match, Skill, Target, WizEvent } from './match'
import type { WeaponId } from './mutations'

/** Counted up whenever a message here changes its shape. */
const SPEECH = 3
/** Both ends must play by the same rules: a page from before an update is told to load again. */
export const RULES = (() => {
  let h = 2166136261
  for (const c of JSON.stringify([
    WIZ_VERSION,
    SPEECH,
    MUTATIONS,
    WEAPONS,
    COMBOS,
    PACE,
    ROUND,
    FLOOD,
    CART,
    MOVES,
  ]))
    h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return WIZ_VERSION + '-' + (h >>> 0).toString(36)
})()

export const PATIENCES = [10, 20, 40, 0] as const
export type Patience = (typeof PATIENCES)[number]
/** What somebody plays on: a headset, or a screen of any size with keys, thumbs or a controller. */
export const DEVICES = ['screen', 'headset'] as const
export type Device = (typeof DEVICES)[number]
/** Who a match is open to. */
export const OPEN_TO = ['any', 'headset', 'screen'] as const
export type OpenTo = (typeof OPEN_TO)[number]
export const fits = (open: OpenTo, device: Device) =>
  open === 'any' || open === device
/** What whoever opened a match decides. `bots` fill up; the rest is people. */
export type TableSetup = {
  target: Target
  bots: number
  skill: Skill
  patience: Patience
  open: OpenTo
}
export const TABLE_SETUP: TableSetup = {
  target: 5,
  bots: 2,
  skill: 'normal',
  patience: 20,
  open: 'any',
}
export type TablePerson = {
  id: number
  name: string
  coat: number
  here: boolean
  device: Device
}
/** A match as everybody in it sees it before, between and after its rounds. `host` and `you` are people's ids. */
export type TableView = {
  id: string
  host: number
  you: number
  setup: TableSetup
  phase: 'lobby' | 'match' | 'over'
  people: TablePerson[]
}
/** A match as somebody looking for one sees it. */
export type TableCard = {
  id: string
  host: string
  people: number
  bots: number
  target: Target
  phase: TableView['phase']
  round: number
  full: boolean
  open: OpenTo
}

export type WizSend =
  | { type: 'open'; setup: TableSetup; coat: number; device: Device }
  | { type: 'join'; table: string; coat: number; device: Device }
  /** Somebody has put a headset on, or taken it off. */
  | { type: 'device'; device: Device }
  | { type: 'set'; setup: TableSetup }
  | { type: 'coat'; coat: number }
  | { type: 'start' }
  | { type: 'end' }
  | { type: 'leave' }
  | { type: 'pick'; round: number; choice: number }
  /** Steps in order; `seq` is the last one's number and `view` the step of the match its owner was looking at. */
  | { type: 'in'; round: number; seq: number; view: number; steps: Input[] }
export type WizRefusal =
  | 'gone'
  | 'full'
  | 'busy'
  | 'host-only'
  | 'lonely'
  | 'headset-only'
  | 'screen-only'
export type WizTell =
  | { type: 'hall'; tables: TableCard[] }
  | { type: 'table'; table: TableView | null }
  | {
      type: 'match'
      me: number
      arena: string
      target: Target
      patience: number
    }
  | { type: 'no'; why: WizRefusal }
  /** `ack` is the last of this person's steps acted on, `spare` how many more are in hand, and `body` where that left them (x, y, z and their speed) to the last digit: a hair's breadth decides whether somebody slides along a wall. */
  | { type: 'see'; ack: number; spare: number; body: number[]; frame: Frame }

function fields(
  value: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value) ||
    Object.keys(value).length !== keys.length ||
    keys.some((key) => !Object.hasOwn(value, key))
  )
    throw Error('Invalid WizBattle message')
  return value as Record<string, unknown>
}
const whole = (value: unknown, low: number, high: number): number => {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < low ||
    value > high
  )
    throw Error('Invalid WizBattle number')
  return value
}
const one = <T>(value: unknown, list: readonly T[]): T => {
  if (!list.includes(value as T)) throw Error('Invalid WizBattle choice')
  return value as T
}
export const parseTableId = (value: unknown): string => {
  if (typeof value !== 'string' || !/^[a-z0-9]{8}$/.test(value))
    throw Error('Invalid WizBattle match')
  return value
}
export function parseTableSetup(value: unknown): TableSetup {
  const row = fields(value, ['target', 'bots', 'skill', 'patience', 'open'])
  return {
    target: one(row.target, TARGETS),
    bots: whole(row.bots, 0, 7),
    skill: one(row.skill, SKILLS),
    patience: one(row.patience, PATIENCES),
    open: one(row.open, OPEN_TO),
  }
}
export const MOST_STEPS = 24
export function parseWizSend(value: unknown): WizSend {
  const type = (value as { type?: unknown } | null)?.type
  switch (type) {
    case 'open': {
      const m = fields(value, ['type', 'setup', 'coat', 'device'])
      return {
        type,
        setup: parseTableSetup(m.setup),
        coat: whole(m.coat, 0, 7),
        device: one(m.device, DEVICES),
      }
    }
    case 'join': {
      const m = fields(value, ['type', 'table', 'coat', 'device'])
      return {
        type,
        table: parseTableId(m.table),
        coat: whole(m.coat, 0, 7),
        device: one(m.device, DEVICES),
      }
    }
    case 'device':
      return {
        type,
        device: one(fields(value, ['type', 'device']).device, DEVICES),
      }
    case 'set':
      return {
        type,
        setup: parseTableSetup(fields(value, ['type', 'setup']).setup),
      }
    case 'coat':
      return { type, coat: whole(fields(value, ['type', 'coat']).coat, 0, 7) }
    case 'start':
    case 'end':
    case 'leave':
      fields(value, ['type'])
      return { type }
    case 'pick': {
      const m = fields(value, ['type', 'round', 'choice'])
      return {
        type,
        round: whole(m.round, 1, 1e6),
        choice: whole(m.choice, 0, 2),
      }
    }
    case 'in': {
      const m = fields(value, ['type', 'round', 'seq', 'view', 'steps'])
      if (
        !Array.isArray(m.steps) ||
        !m.steps.length ||
        m.steps.length > MOST_STEPS
      )
        throw Error('Invalid WizBattle steps')
      return {
        type,
        round: whole(m.round, 1, 1e6),
        seq: whole(m.seq, m.steps.length, 1e9),
        view: whole(m.view, 0, 1e9),
        steps: m.steps.map(unpackInput),
      }
    }
  }
  throw Error('Invalid WizBattle message')
}

// One step's input as a short row of whole numbers. A page acts on what comes
// out of the packing too, not on what went in, so that both ends do the same.
const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[]
const near = (v: number, k: number) =>
  Math.max(-20000, Math.min(20000, Math.round(v * k))) || 0
export type PackedInput = number[]
export function packInput(i: Input): PackedInput {
  return [
    near(i.move[0], 100),
    near(i.move[1], 100),
    near(Math.atan2(Math.sin(i.yaw), Math.cos(i.yaw)), 5000),
    near(i.pitch, 5000),
    ...i.aim.map((v) => near(v, 5000)),
    ...i.muzzle.map((v) => near(v, 1000)),
    (i.fire ? 1 : 0) |
      (i.jump ? 2 : 0) |
      (i.dash ? 4 : 0) |
      (i.deploy ? 8 : 0) |
      (i.tongue ? 16 : 0),
    i.weapon ? WEAPON_IDS.indexOf(i.weapon) + 1 : 0,
    near(i.nudge[0], 5000),
    near(i.nudge[1], 5000),
  ]
}
export function unpackInput(row: unknown): Input {
  if (
    !Array.isArray(row) ||
    row.length !== 14 ||
    row.some(
      (v) =>
        typeof v !== 'number' || !Number.isInteger(v) || Math.abs(v) > 20000,
    )
  )
    throw Error('Invalid WizBattle input')
  const [mx, mz, yaw, pitch, ax, ay, az, ux, uy, uz, held, weapon, nx, nz] =
    row as number[]
  return {
    ...still(),
    move: [mx! / 100, mz! / 100],
    yaw: yaw! / 5000,
    pitch: pitch! / 5000,
    aim: [ax! / 5000, ay! / 5000, az! / 5000],
    muzzle: [ux! / 1000, uy! / 1000, uz! / 1000],
    fire: !!(held! & 1),
    jump: !!(held! & 2),
    dash: !!(held! & 4),
    deploy: !!(held! & 8),
    tongue: !!(held! & 16),
    weapon: WEAPON_IDS[weapon! - 1] ?? null,
    nudge: [nx! / 5000, nz! / 5000],
  }
}

// --- What has changed ------------------------------------------------------------
const LISTS = [
  'fighters',
  'shots',
  'mines',
  'turrets',
  'puddles',
  'holes',
  'cubes',
  'traps',
  'slabs',
  'echoes',
] as const
type ListName = (typeof LISTS)[number]
type Row = Record<string, unknown>
/** Everything of a match that may be seen, in whole thousandths. The dice, the seed and what the bots are thinking stay with the room service. */
export type Sight = { all: Row } & Record<ListName, Map<number, Row>>
export type Frame = {
  t: number
  /** Nothing here leans on an earlier frame. */
  whole?: true
  all?: Row
  /** What is new or different of each, and which are gone. */
  up?: Partial<Record<ListName, [number, Row][]>>
  off?: Partial<Record<ListName, number[]>>
  events?: [number, WizEvent][]
}
const PRIVATE = new Set([
  'seed',
  'dice',
  'brains',
  'trail',
  'nextId',
  'version',
  'tick',
  'late',
  ...LISTS,
])
/** The rules' own notes on a fighter: nothing a page does leans on them. */
const unsaid = ({ ready, ...row }: Row): Row => row
function round(value: unknown): unknown {
  if (typeof value === 'number')
    return Number.isInteger(value) ? value : Math.round(value * 1000) / 1000
  if (Array.isArray(value)) return value.map(round)
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [key, round(v)]),
    )
  return value
}
export function sightOf(match: Match, more: Row = {}): Sight {
  const { state } = match,
    all: Row = { ...more }
  for (const [key, value] of Object.entries(state))
    if (!PRIVATE.has(key)) all[key] = round(value)
  const sight = { all } as Sight
  for (const list of LISTS)
    sight[list] = new Map(
      (state[list] as { id: number }[]).map((row) => [
        row.id,
        round(list === 'fighters' ? unsaid(row as Row) : row) as Row,
      ]),
    )
  return sight
}
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => same(v, b[i]))
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = Object.keys(a)
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => same((a as Row)[key], (b as Row)[key]))
    )
  }
  return false
}
function changes(was: Row | undefined, now: Row): Row | null {
  if (!was) return now
  let out: Row | null = null
  for (const key in now)
    if (!same(was[key], now[key])) (out ??= {})[key] = now[key]
  return out
}
export function frameOf(
  was: Sight | null,
  now: Sight,
  tick: number,
  events: [number, WizEvent][],
): Frame {
  const frame: Frame = { t: tick },
    all = changes(was?.all, now.all)
  if (!was) frame.whole = true
  if (all) frame.all = all
  for (const list of LISTS) {
    const up: [number, Row][] = [],
      off: number[] = []
    for (const [id, row] of now[list]) {
      const what = changes(was?.[list].get(id), row)
      if (what) up.push([id, what])
    }
    if (was)
      for (const id of was[list].keys()) if (!now[list].has(id)) off.push(id)
    if (up.length) (frame.up ??= {})[list] = up
    if (off.length) (frame.off ??= {})[list] = off
  }
  if (events.length)
    frame.events = events.map(([t, e]) => [t, round(e) as WizEvent])
  return frame
}
/** The next sight after a frame. Rows that did not change are the same ones. */
export function follow(was: Sight | null, frame: Frame): Sight | null {
  if (!frame.whole && !was) return null
  const base = frame.whole ? null : was,
    sight = { all: { ...base?.all, ...frame.all } } as Sight
  for (const list of LISTS) {
    const rows = new Map(base?.[list])
    for (const id of frame.off?.[list] ?? []) rows.delete(id)
    for (const [id, what] of frame.up?.[list] ?? [])
      rows.set(id, { ...rows.get(id), ...what })
    sight[list] = rows
  }
  return sight
}

/** Text from the room service, as something a page can use. It runs the same code, so this only catches what is cut short or of another kind. */
export function parseWizTell(value: unknown): WizTell {
  const m = value as WizTell | null
  if (!m || typeof m !== 'object') throw Error('Invalid WizBattle message')
  if (m.type === 'hall' && Array.isArray(m.tables)) return m
  if (
    m.type === 'table' &&
    (m.table === null ||
      (typeof m.table?.id === 'string' && Array.isArray(m.table.people)))
  )
    return m
  if (
    m.type === 'match' &&
    Number.isInteger(m.me) &&
    typeof m.arena === 'string'
  )
    return m
  if (m.type === 'no' && typeof m.why === 'string') return m
  if (
    m.type === 'see' &&
    Number.isInteger(m.ack) &&
    Number.isInteger(m.spare) &&
    Array.isArray(m.body) &&
    Number.isInteger(m.frame?.t)
  )
    return m
  throw Error('Invalid WizBattle message')
}
