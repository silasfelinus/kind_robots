// Every word WizBattle shows, painted on a few canvases: the three cards after a
// fall, the console that sets a match up and reads its result, and the little
// that somebody needs to know in the middle of one. Paint and hit boxes only;
// wizBattle.ts hangs them in the air. The same ones serve the page and a headset.
import type { Family, WeaponId } from '../rules/mutations'
import {
  COMBOS,
  FAMILIES,
  WEAPONS,
  buildOf,
  makes,
  mutationOf,
  ranksOf,
} from '../rules/mutations'
import { ARENAS } from '../rules/arena'
import { SKILLS, TARGETS, MOST_FIGHTERS } from '../rules/match'
import type { Planted, Skill, Target } from '../rules/match'
import { PATIENCES, TABLE_SETUP, parseTableSetup } from '../rules/wire'
import type {
  TableCard,
  TableSetup,
  TableView,
  WizRefusal,
} from '../rules/wire'
import { coatOf } from './wizBodies'
import { EDGES, LEAPS, SIGHTS, TURNS } from './wizOptions'
import type { View, WizOptions } from './wizOptions'

type Ctx = CanvasRenderingContext2D
export const LOUD = '"Arial Black", Impact, "Helvetica Neue", sans-serif',
  PLAIN = 'system-ui, "Segoe UI", Roboto, sans-serif',
  INK = '#120a1c',
  PAPER = '#fbf4dc',
  LIME = '#c8ff3a',
  HOT = '#ff3fa0'
export const CARDS = { width: 1536, height: 420, each: 512 } as const
export const CONSOLE = { width: 1280, height: 860 } as const
export const HUD = { width: 1024, height: 512 } as const
export const SHOUT = { width: 1024, height: 224 } as const

export function fit(
  c: Ctx,
  text: string,
  size: number,
  wide: number,
  weight = '900',
  face = LOUD,
) {
  do {
    c.font = `${weight} ${size}px ${face}`
    size -= 2
  } while (c.measureText(text).width > wide && size > 10)
}
/** How many rows some words need at this width, in the letters that are set. */
export function rowsOf(
  c: Pick<Ctx, 'measureText'>,
  text: string,
  wide: number,
) {
  let rows = 1,
    row = ''
  for (const word of text.split(' ')) {
    const next = row ? row + ' ' + word : word
    if (c.measureText(next).width > wide && row) {
      rows++
      row = word
    } else row = next
  }
  return rows
}
export function wrap(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  wide: number,
  line: number,
  most = 4,
) {
  let row = '',
    n = 0
  for (const word of text.split(' ')) {
    const next = row ? row + ' ' + word : word
    if (c.measureText(next).width > wide && row) {
      c.fillText(row, x, y + n++ * line)
      row = word
      if (n >= most) return
    } else row = next
  }
  c.fillText(row, x, y + n * line)
}
/** A shape cut by hand: no edge of it is quite straight. */
export function slab(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  pen = 8,
  lean = 6,
) {
  c.beginPath()
  c.moveTo(x + lean, y)
  c.lineTo(x + w, y + lean * 0.6)
  c.lineTo(x + w - lean * 0.8, y + h)
  c.lineTo(x, y + h - lean * 0.5)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  c.lineWidth = pen
  c.lineJoin = 'round'
  c.strokeStyle = INK
  c.stroke()
}
export const drips = (
  c: Ctx,
  x: number,
  y: number,
  w: number,
  color: string,
) => {
  c.fillStyle = color
  for (let i = 0; i < w / 34; i++) {
    const h = 10 + ((i * 37) % 29)
    c.beginPath()
    c.roundRect(x + i * 34 + 4, y - 4, 22, h, 11)
    c.fill()
  }
}

/** What a card is about, said again for anybody who cannot tell the colours apart. */
export const SIGN: Readonly<Record<Family, string>> = {
  rubber: '●',
  cinder: '▲',
  spore: '♣',
  bud: '♥',
  body: '■',
  move: '»',
  splice: '✚',
  weapon: '➤',
}
export function paintCards(
  c: Ctx,
  offer: readonly string[],
  taken: readonly string[],
  pointed: number | null,
  key: string,
  marks: readonly string[] = ['1', '2', '3'],
) {
  const { width, height, each } = CARDS,
    ranks = ranksOf(taken)
  c.clearRect(0, 0, width, height)
  offer.forEach((id, i) => {
    const m = mutationOf(id),
      family = FAMILIES[m.family],
      x = i * each + 14,
      on = pointed === i,
      w = each - 28,
      rank = (ranks.get(id) ?? 0) + 1
    slab(c, x, 14, w, height - 34, on ? '#fffdf2' : PAPER, on ? 16 : 9, 8)
    c.fillStyle = family.color
    c.beginPath()
    c.rect(x + 14, 26, w - 28, 116)
    c.fill()
    drips(c, x + 14, 142, w - 34, family.color)
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.fillStyle = INK
    fit(c, m.name.toUpperCase(), 54, w - 60)
    c.fillText(m.name.toUpperCase(), x + w / 2, 80)
    c.fillStyle = INK
    c.font = `800 25px ${PLAIN}`
    c.textAlign = 'left'
    c.fillText(SIGN[m.family] + ' ' + family.name, x + 34, 196)
    c.textAlign = 'right'
    c.fillText(
      m.weapon
        ? 'swappable'
        : rank > 1
          ? 'rank ' + rank + ' of ' + m.most
          : 'new',
      x + w - 34,
      196,
    )
    c.textAlign = 'left'
    c.font = `700 32px ${PLAIN}`
    // A long line is set smaller, never cut off.
    if (rowsOf(c, m.line, w - 68) <= 3)
      wrap(c, m.line, x + 34, 240, w - 68, 37, 3)
    else {
      c.font = `700 26px ${PLAIN}`
      wrap(c, m.line, x + 34, 236, w - 68, 29, 4)
    }
    // What it would set off with what they have.
    const combo = COMBOS.find(
      (k) =>
        !makes(k, (n) => ranks.has(n)) &&
        makes(k, (n) => n === id || ranks.has(n)),
    )
    slab(
      c,
      x + 28,
      height - 86,
      w - 56,
      48,
      combo ? HOT : on ? LIME : '#d9cfb2',
      5,
      3,
    )
    c.textAlign = 'center'
    c.fillStyle = combo ? '#ffffff' : INK
    const say = combo
      ? (key.includes('#') ? marks[i]! + ' FOR COMBO: ' : 'COMBO: ') +
        combo.name
      : key.replace('#', marks[i]!)
    fit(c, say, 28, w - 80, '900', LOUD)
    c.fillText(say, x + w / 2, height - 60)
  })
}

export type Setup = { target: Target; bots: number; skill: Skill; coat: number }
export type Button = { id: string; x: number; y: number; w: number; h: number }
export type Row = {
  name: string
  coat: number
  score: number
  splats: number
  best: number
  taken: readonly string[]
  you: boolean
}
export const DEFAULT_SETUP: Setup = {
  target: 5,
  bots: 4,
  skill: 'normal',
  coat: 0,
}
export function parseSetup(raw: unknown): Setup {
  const row = raw && typeof raw === 'object' ? (raw as Partial<Setup>) : {}
  return {
    target: TARGETS.includes(row.target as Target)
      ? (row.target as Target)
      : DEFAULT_SETUP.target,
    bots:
      Number.isInteger(row.bots) && row.bots! >= 1 && row.bots! <= 7
        ? row.bots!
        : DEFAULT_SETUP.bots,
    skill: SKILLS.includes(row.skill as Skill)
      ? (row.skill as Skill)
      : DEFAULT_SETUP.skill,
    coat:
      Number.isInteger(row.coat) && row.coat! >= 0 && row.coat! < 8
        ? row.coat!
        : DEFAULT_SETUP.coat,
  }
}
/** What this visitor last opened a match with. */
export function keptTable(raw: unknown): TableSetup {
  try {
    return parseTableSetup(raw)
  } catch {
    return { ...TABLE_SETUP }
  }
}
export type ConsolePage = 'setup' | 'hall' | 'lobby' | 'result' | 'fit'
/** On every page of it: how this visitor likes to see and handle things. */
const FIT: Button = { id: 'fit', x: 1020, y: 44, w: 190, h: 84 }
/** The console's buttons, for whoever draws them and whoever points at them. `rows` is how many open matches the hall shows. */
export function consoleButtons(page: ConsolePage, rows = 0): Button[] {
  if (page === 'fit')
    return [
      ...SIGHTS.map((_, i) => ({
        id: 'sight-' + i,
        x: 420 + i * 402,
        y: 182,
        w: 384,
        h: 64,
      })),
      ...TURNS.map((_, i) => ({
        id: 'turn-' + i,
        x: 420 + i * 161,
        y: 258,
        w: 148,
        h: 64,
      })),
      ...EDGES.map((_, i) => ({
        id: 'edges-' + i,
        x: 420 + i * 268,
        y: 334,
        w: 250,
        h: 64,
      })),
      ...LEAPS.map((_, i) => ({
        id: 'leaps-' + i,
        x: 420 + i * 268,
        y: 410,
        w: 250,
        h: 64,
      })),
      ...['calm', 'seated', 'wrist'].flatMap((id, n) =>
        [0, 1].map((i) => ({
          id: id + '-' + i,
          x: 420 + i * 402,
          y: 486 + n * 76,
          w: 384,
          h: 64,
        })),
      ),
      { id: 'done', x: 60, y: 728, w: 1160, h: 98 },
    ]
  return [...pageButtons(page, rows), FIT]
}
function pageButtons(
  page: Exclude<ConsolePage, 'fit'>,
  rows: number,
): Button[] {
  if (page === 'hall')
    return [
      ...Array.from({ length: rows }, (_, i) => ({
        id: 'table-' + i,
        x: 60,
        y: 206 + i * 116,
        w: 1160,
        h: 100,
      })),
      { id: 'open', x: 60, y: 706, w: 560, h: 116 },
      { id: 'back', x: 646, y: 706, w: 300, h: 116 },
      { id: 'leave', x: 972, y: 706, w: 248, h: 116 },
    ]
  // In somebody's own room there is a button to ask friends over, between the other two; `rows` says so.
  if (page === 'lobby')
    return [
      ...TARGETS.map((t, i) => ({
        id: 'target-' + t,
        x: 420 + i * 202,
        y: 184,
        w: 186,
        h: 52,
      })),
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((n, i) => ({
        id: 'bots-' + n,
        x: 420 + i * 100,
        y: 244,
        w: 86,
        h: 52,
      })),
      ...SKILLS.map((s, i) => ({
        id: 'skill-' + s,
        x: 420 + i * 268,
        y: 304,
        w: 250,
        h: 52,
      })),
      ...PATIENCES.map((p, i) => ({
        id: 'patience-' + p,
        x: 420 + i * 202,
        y: 364,
        w: 186,
        h: 52,
      })),
      ...Array.from({ length: 8 }, (_, i) => ({
        id: 'coat-' + i,
        x: 420 + i * 100,
        y: 424,
        w: 84,
        h: 52,
      })),
      ...SIGHTS.map((v, i) => ({
        id: 'view-' + v,
        x: 420 + i * 402,
        y: 484,
        w: 384,
        h: 52,
      })),
      { id: 'start', x: 60, y: 720, w: rows ? 510 : 830, h: 104 },
      ...(rows ? [{ id: 'invite', x: 596, y: 720, w: 304, h: 104 }] : []),
      {
        id: 'out',
        x: 916 + (rows ? 10 : 0),
        y: 720,
        w: rows ? 294 : 304,
        h: 104,
      },
    ]
  if (page === 'result')
    return [
      { id: 'again', x: 60, y: 724, w: 470, h: 96 },
      { id: 'setup', x: 556, y: 724, w: 370, h: 96 },
      { id: 'leave', x: 952, y: 724, w: 268, h: 96 },
    ]
  return [
    ...TARGETS.map((t, i) => ({
      id: 'target-' + t,
      x: 420 + i * 202,
      y: 196,
      w: 186,
      h: 76,
    })),
    ...[1, 2, 3, 4, 5, 6, 7].map((n, i) => ({
      id: 'bots-' + n,
      x: 420 + i * 114,
      y: 288,
      w: 100,
      h: 76,
    })),
    ...SKILLS.map((s, i) => ({
      id: 'skill-' + s,
      x: 420 + i * 268,
      y: 380,
      w: 250,
      h: 76,
    })),
    ...Array.from({ length: 8 }, (_, i) => ({
      id: 'coat-' + i,
      x: 420 + i * 100,
      y: 472,
      w: 84,
      h: 76,
    })),
    ...SIGHTS.map((v, i) => ({
      id: 'view-' + v,
      x: 420 + i * 402,
      y: 564,
      w: 384,
      h: 76,
    })),
    { id: 'start', x: 60, y: 706, w: 416, h: 116 },
    { id: 'people', x: 496, y: 706, w: 270, h: 116 },
    { id: 'lab', x: 786, y: 706, w: 270, h: 116 },
    { id: 'leave', x: 1076, y: 706, w: 144, h: 116 },
  ]
}
export const buttonAt = (page: ConsolePage, x: number, y: number, rows = 0) =>
  consoleButtons(page, rows).find(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
  )?.id ?? null
const chosen = (id: string, s: Setup & { patience?: number; open?: string }) =>
  id === 'open-' + s.open ||
  id === 'target-' + s.target ||
  id === 'bots-' + s.bots ||
  id === 'skill-' + s.skill ||
  id === 'coat-' + s.coat ||
  id === 'patience-' + s.patience

function frame(
  c: Ctx,
  head: string,
  line: string,
  pointed: string | null = null,
  fit_ = 'SETTINGS',
) {
  const { width, height } = CONSOLE
  c.clearRect(0, 0, width, height)
  slab(c, 14, 14, width - 28, height - 28, '#241633', 14, 12)
  c.fillStyle = LIME
  c.fillRect(30, 28, width - 62, 128)
  drips(c, 30, 156, width - 70, LIME)
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  c.fillStyle = INK
  fit(c, head, 88, 600)
  c.fillText(head, 60, 94)
  c.textAlign = 'right'
  c.font = `italic 700 26px ${PLAIN}`
  wrapRight(c, line, width - 284, 77, 330)
  if (fit_) button(c, FIT, fit_, false, pointed === 'fit')
}
/** Two lines, or three smaller ones: never cut off. */
function wrapRight(c: Ctx, text: string, x: number, y: number, wide: number) {
  if (rowsOf(c, text, wide) <= 2) wrap(c, text, x, y, wide, 33, 2)
  else {
    c.font = `italic 700 23px ${PLAIN}`
    wrap(c, text, x, y - 13, wide, 28, 4)
  }
}
function button(
  c: Ctx,
  b: Button,
  label: string,
  on: boolean,
  hot: boolean,
  fill = '#4a3560',
) {
  slab(
    c,
    b.x,
    b.y,
    b.w,
    b.h,
    on ? LIME : hot ? '#7a5a9c' : fill,
    hot ? 10 : 6,
    4,
  )
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = on ? INK : '#ffffff'
  fit(c, label, Math.min(46, b.h * 0.5), b.w - 24)
  c.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 2)
}
function paintCoat(
  c: Ctx,
  b: Button,
  which: number,
  hot: boolean,
  on: boolean,
) {
  const coat = coatOf(which)
  slab(c, b.x, b.y, b.w, b.h, coat.skin, hot ? 10 : 6, 4)
  c.fillStyle = coat.trunks
  c.fillRect(b.x + 12, b.y + b.h * 0.62, b.w - 26, b.h * 0.21)
  if (on) {
    c.lineWidth = 7
    c.strokeStyle = '#ffffff'
    c.strokeRect(b.x + 8, b.y + 8, b.w - 18, b.h - 18)
  }
}
const SEEN: Readonly<Record<View, string>> = {
  first: 'FIRST PERSON',
  third: 'THIRD PERSON',
}
const REFUSED: Readonly<Record<WizRefusal, string>> = {
  gone: 'That one has just closed.',
  full: 'That one is full.',
  busy: 'No room for another match. Join one of these.',
  'host-only': 'Only whoever opened the match can do that.',
  lonely: 'Nobody to fight yet: add a bot, or wait for somebody.',
  'headset-only': 'That one is for headsets only.',
  'screen-only': 'That one is for screens only, not headsets.',
}
/** The open matches of this room, or why there are none to see. */
export function paintHall(
  c: Ctx,
  tables: readonly TableCard[],
  line: 'out' | 'off' | 'calling' | 'on' | 'refused' | 'old',
  refusal: WizRefusal | null,
  pointed: string | null,
  keys: boolean,
  enter = keys,
) {
  frame(
    c,
    'JOIN A GAME',
    'Anybody signed in can join. Bots fill in.',
    pointed,
    keys ? 'SETTINGS' : 'COMFORT',
  )
  const on = line === 'on',
    say = refusal
      ? REFUSED[refusal]
      : on
        ? tables.length
          ? ''
          : 'Nobody has opened a match yet. Open one, and send a friend the link.'
        : {
            out: 'Sign in to Kind Robots first, then come back here.',
            off: 'Calling the arena.',
            calling: 'Calling the arena.',
            refused:
              'Your sign-in has run out. Sign in again to play with people.',
            old: 'WizBattle was updated. Load the page again to play with people.',
          }[line]
  c.fillStyle = refusal ? '#ff9ad0' : '#cdbfe0'
  c.textAlign = 'center'
  c.font = `700 32px ${PLAIN}`
  if (say)
    wrap(c, say, CONSOLE.width / 2, tables.length ? 681 : 390, 900, 42, 3)
  for (const b of pageButtons('hall', tables.length)) {
    const [kind, value] = b.id.split('-'),
      hot = pointed === b.id
    if (kind !== 'table') {
      button(
        c,
        b,
        kind === 'open'
          ? enter && !tables.length
            ? 'OPEN A MATCH  (Enter)'
            : 'OPEN A MATCH'
          : kind === 'back'
            ? 'MATCH SETUP'
            : 'LEAVE',
        false,
        hot && (kind !== 'open' || on),
        kind === 'open' ? (on ? HOT : '#3a2a4c') : undefined,
      )
      continue
    }
    const t = tables[Number(value)]!
    slab(c, b.x, b.y, b.w, b.h, hot ? '#7a5a9c' : '#4a3560', hot ? 10 : 6, 4)
    c.textAlign = 'left'
    c.fillStyle = '#ffffff'
    fit(
      c,
      t.host + (t.host.endsWith('s') ? '\u2019' : '\u2019s') + ' match',
      44,
      560,
    )
    c.fillText(
      t.host + (t.host.endsWith('s') ? '\u2019' : '\u2019s') + ' match',
      b.x + 34,
      b.y + 52,
    )
    c.font = `700 27px ${PLAIN}`
    c.fillStyle = PAPER
    c.fillText(
      `${t.people} ${t.people === 1 ? 'person' : 'people'}, ${t.bots} ${t.bots === 1 ? 'bot' : 'bots'}`,
      b.x + 620,
      b.y + 34,
    )
    c.fillStyle = '#cdbfe0'
    c.fillText(
      (t.target ? 'First to ' + t.target : 'Endless') +
        (t.phase === 'match' ? ', round ' + t.round : '') +
        (t.open === 'any'
          ? ''
          : t.open === 'headset'
            ? ', headsets'
            : ', screens'),
      b.x + 620,
      b.y + 70,
    )
    c.textAlign = 'right'
    c.font = `900 36px ${LOUD}`
    c.fillStyle = t.full ? '#cdbfe0' : LIME
    c.fillText(t.full ? 'FULL' : 'JOIN', b.x + b.w - 36, b.y + 52)
  }
}
/** For whoever may ask friends to this room: what the button says, and what to tell them. */
export type FriendsLine = { label: string; line: string }
/** Round one match before it begins, or between two: what whoever opened it has set, and who is in. */
export function paintLobby(
  c: Ctx,
  table: TableView,
  refusal: WizRefusal | null,
  view: View,
  pointed: string | null,
  keys: boolean,
  enter = keys,
  friends: FriendsLine | null = null,
) {
  const host = table.host === table.you,
    me = table.people.find((p) => p.id === table.you),
    boss = table.people.find((p) => p.id === table.host)?.name ?? 'Nobody',
    setup = { ...table.setup, coat: me?.coat ?? 0 }
  frame(
    c,
    host ? 'YOUR MATCH' : boss.toUpperCase(),
    friends?.line
      ? friends.line
      : host
        ? 'Anybody signed in can join, and so can whoever has the link.'
        : 'This one is theirs. You choose who you are.',
    pointed,
    keys ? 'SETTINGS' : 'COMFORT',
  )
  c.textAlign = 'left'
  c.fillStyle = PAPER
  c.font = `800 33px ${PLAIN}`
  for (const [label, y] of [
    ['Rounds to win', 211],
    ['Bots', 271],
    ['They are', 331],
    ['Slowest choice', 391],
    ['You are', 451],
    ['You see it in', 511],
  ] as const)
    c.fillText(label, 66, y)
  for (const b of pageButtons('lobby', friends ? 1 : 0)) {
    if (b.id === 'invite') {
      button(c, b, friends!.label, false, pointed === b.id, '#1f7f96')
      continue
    }
    const [kind, value] = b.id.split('-'),
      hot =
        pointed === b.id &&
        (host || kind === 'coat' || kind === 'out' || kind === 'view'),
      on = chosen(b.id, setup)
    if (kind === 'view') {
      button(c, b, SEEN[value as View], value === view, hot)
      continue
    }
    if (kind === 'coat') {
      paintCoat(c, b, Number(value), hot, on)
      if (table.people.some((p) => p.coat === Number(value) && p !== me)) {
        c.fillStyle = '#120a1cb0'
        c.fillRect(b.x + 6, b.y + 6, b.w - 14, b.h - 14)
      }
      continue
    }
    const label =
      kind === 'target'
        ? value === '0'
          ? 'ENDLESS'
          : value!
        : kind === 'patience'
          ? value === '0'
            ? 'NO HURRY'
            : value + ' S'
          : kind === 'open'
            ? { any: 'EVERYBODY', headset: 'HEADSETS', screen: 'SCREENS' }[
                value!
              ]!
            : kind === 'start'
              ? host
                ? enter
                  ? 'EVERYBODY IN  (Enter)'
                  : 'EVERYBODY IN'
                : 'WAITING FOR ' + boss.toUpperCase()
              : kind === 'out'
                ? 'STEP OUT'
                : value!.toUpperCase()
    button(
      c,
      b,
      label,
      on,
      hot,
      kind === 'start'
        ? host
          ? HOT
          : '#3a2a4c'
        : host || kind === 'out'
          ? undefined
          : '#3a2a4c',
    )
  }
  if (refusal) {
    c.textAlign = 'center'
    c.fillStyle = '#ff9ad0'
    c.font = `700 30px ${PLAIN}`
    c.fillText(REFUSED[refusal], CONSOLE.width / 2, 650)
    return
  }
  table.people.slice(0, MOST_FIGHTERS).forEach((p, i) => {
    const x = 74 + (i % 4) * 290,
      y = 622 + Math.floor(i / 4) * 52,
      coat = coatOf(p.coat)
    c.fillStyle = coat.skin
    c.beginPath()
    c.arc(x + 14, y, 17, 0, 7)
    c.fill()
    c.lineWidth = 5
    c.strokeStyle = INK
    c.stroke()
    c.textAlign = 'left'
    c.fillStyle = p.here ? (p.id === table.you ? LIME : '#ffffff') : '#8a7aa0'
    const name =
      (p.id === table.you ? 'You' : p.name) +
      (p.device === 'headset' ? ' (VR)' : '')
    fit(c, name, 28, 232, '800', PLAIN)
    c.fillText(name, x + 42, y)
  })
}
export function paintSetup(
  c: Ctx,
  setup: Setup,
  view: View,
  pointed: string | null,
  keys: boolean,
  enter = keys,
) {
  frame(
    c,
    'WIZBATTLE',
    'Choose your rounds and bots, then start or host.',
    pointed,
    keys ? 'SETTINGS' : 'COMFORT',
  )
  c.textAlign = 'left'
  c.fillStyle = PAPER
  c.font = `800 36px ${PLAIN}`
  for (const [label, y] of [
    ['Rounds to win', 235],
    ['Bot opponents', 327],
    ['They are', 419],
    ['You are', 511],
    ['You see it in', 603],
  ] as const)
    c.fillText(label, 66, y)
  for (const b of pageButtons('setup', 0)) {
    const [kind, value] = b.id.split('-')
    if (kind === 'coat') {
      paintCoat(c, b, Number(value), pointed === b.id, chosen(b.id, setup))
      continue
    }
    if (kind === 'view') {
      button(c, b, SEEN[value as View], value === view, pointed === b.id)
      continue
    }
    const label =
      kind === 'target'
        ? value === '0'
          ? 'ENDLESS'
          : value!
        : kind === 'start'
          ? enter
            ? 'START NOW  (Enter)'
            : 'START NOW'
          : kind === 'people'
            ? 'HOST LOBBY'
            : kind === 'lab'
              ? 'LABORATORY'
              : kind === 'leave'
                ? 'LEAVE'
                : (value!.toUpperCase?.() ?? b.id)
    button(
      c,
      b,
      label,
      chosen(b.id, setup),
      pointed === b.id,
      kind === 'start'
        ? HOT
        : kind === 'people'
          ? '#1f7f96'
          : kind === 'lab'
            ? '#5b8a10'
            : undefined,
    )
  }
  c.textAlign = 'left'
  c.font = `600 25px ${PLAIN}`
  c.fillStyle = '#cdbfe0'
  const where = ARENAS[0]!.name + ': ' + ARENAS[0]!.line
  fit(c, where, 26, CONSOLE.width - 130, '700', PLAIN)
  c.fillText(where, 66, 682)
}
export function paintResult(
  c: Ctx,
  won: boolean,
  winner: string | null,
  rows: readonly Row[],
  seconds: number,
  pointed: string | null,
  keys: boolean,
  among: 'host' | 'guest' | null = null,
  enter = keys,
) {
  frame(
    c,
    won ? 'YOU WON' : winner ? 'YOU LOST' : 'CALLED OFF',
    winner
      ? won
        ? 'The sponsors would like a word.'
        : winner + ' would like to thank the drain.'
      : 'Nobody was ahead. Nobody was hurt. Lies, both.',
    pointed,
    keys ? 'SETTINGS' : 'COMFORT',
  )
  c.font = `800 25px ${PLAIN}`
  c.fillStyle = '#cdbfe0'
  c.textAlign = 'left'
  c.fillText('Contestant', 130, 204)
  c.textAlign = 'center'
  c.fillText('Rounds', 556, 204)
  c.fillText('Splats', 664, 204)
  c.fillText('Best', 770, 204)
  c.textAlign = 'left'
  c.fillText('Turned into', 850, 204)
  const high = Math.min(64, 480 / Math.max(1, rows.length))
  rows.forEach((row, i) => {
    const y = 252 + i * high,
      coat = coatOf(row.coat)
    if (row.you) {
      c.fillStyle = '#4a3560'
      c.fillRect(48, y - high / 2 + 2, CONSOLE.width - 100, high - 4)
    }
    c.fillStyle = coat.skin
    c.beginPath()
    c.arc(88, y, high * 0.33, 0, 7)
    c.fill()
    c.lineWidth = 5
    c.strokeStyle = INK
    c.stroke()
    c.fillStyle = '#ffffff'
    c.textAlign = 'left'
    fit(c, row.name, 34, 370, '800', PLAIN)
    c.fillText(row.name, 130, y)
    c.textAlign = 'center'
    c.font = `900 36px ${LOUD}`
    c.fillStyle = LIME
    c.fillText(String(row.score), 560, y)
    c.fillStyle = '#ffffff'
    c.font = `800 32px ${PLAIN}`
    c.fillText(String(row.splats), 660, y)
    c.fillText(String(row.best), 770, y)
    c.textAlign = 'left'
    const top =
      [...ranksOf(row.taken)]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([id, n]) => mutationOf(id).name + (n > 1 ? ' ×' + n : ''))
        .join(', ') || 'Nothing. Not once.'
    c.fillStyle = PAPER
    fit(c, top, 26, 370, '600', PLAIN)
    c.fillText(top, 850, y)
  })
  c.fillStyle = '#cdbfe0'
  c.font = `600 24px ${PLAIN}`
  c.textAlign = 'right'
  c.fillText(
    Math.floor(seconds / 60) +
      ' min ' +
      String(Math.floor(seconds % 60)).padStart(2, '0') +
      ' s on air',
    CONSOLE.width - 60,
    700,
  )
  for (const b of pageButtons('result', 0))
    button(
      c,
      b,
      b.id === 'again'
        ? among === 'guest'
          ? 'WAITING FOR THE HOST'
          : enter
            ? 'AGAIN  (Enter)'
            : 'AGAIN'
        : b.id === 'setup'
          ? among
            ? 'WHO IS IN'
            : 'SETTINGS'
          : 'LEAVE',
      false,
      pointed === b.id && !(among === 'guest' && b.id === 'again'),
      b.id === 'again' ? (among === 'guest' ? '#3a2a4c' : HOT) : undefined,
    )
}

export type Status = {
  health: number
  most: number
  plates: number
  weapon: WeaponId
  weapons: readonly WeaponId[]
  dash: number
  guard: boolean
  /** What the button for the dash does just now, how ready a tongue is and how full a tank, for whoever has either. */
  dashes: string
  tongue: number | null
  fuel: number | null
  /** What the next press plants and how ready it is, and whether to name keys or a headset's buttons. */
  plant: { kind: Planted; ready: number } | null
  press: { dash: string; plant: string; tongue: string; look: string }
  /** In the Laboratory there are no rounds: how hard it hits, and what to do next. */
  lab: { rate: number; best: number; line: string } | null
  /** Under two thumbs the buttons say the rest themselves. */
  bare: boolean
  round: number
  left: number
  watching: string | null
  waiting: string | null
  score: number
  place: number
  of: number
  leader: { name: string; score: number; coat: number } | null
  coat: number
  seconds: number
  feed: readonly { text: string; you: boolean }[]
  taken: readonly string[]
}
/** Health as goo in a trough, with the plates over it. */
function goo(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  s: Pick<Status, 'health' | 'most' | 'plates'>,
) {
  const share = Math.max(0, Math.min(1, s.health / s.most))
  c.fillStyle = INK
  c.fillRect(x, y, w, h)
  c.fillStyle = share > 0.5 ? LIME : share > 0.25 ? '#ffb52e' : '#ff3b4a'
  c.fillRect(x + 6, y + 6, (w - 12) * share, h - 12)
  c.fillStyle = '#ffffff66'
  c.fillRect(x + 6, y + 6, (w - 12) * share, h * 0.17)
  if (s.plates > 0) {
    c.fillStyle = '#cfd4ff'
    c.fillRect(x + 6, y + 6, (w - 12) * Math.min(1, s.plates / 100), h * 0.24)
  }
  c.textAlign = 'left'
  c.font = `900 ${Math.round(h * 0.66)}px ${LOUD}`
  c.fillStyle = '#ffffff'
  c.lineWidth = 8
  c.lineJoin = 'round'
  c.strokeStyle = INK
  const hp = String(Math.max(0, Math.ceil(s.health)))
  c.strokeText(hp, x + 18, y + h / 2 + 2)
  c.fillText(hp, x + 18, y + h / 2 + 2)
}
/** What is left to burn. */
function tank(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fuel: number | null,
) {
  if (fuel === null) return
  c.fillStyle = INK
  c.fillRect(x, y, w, h)
  c.fillStyle = fuel > 0.25 ? '#ff8a1f' : '#ff3b4a'
  c.fillRect(x + 3, y + 3, (w - 6) * fuel, h - 6)
}
const LICK = '#ff7aa8'
/** Two strips on one sheet: scores and news on top, yourself below. */
export function paintHud(c: Ctx, s: Status) {
  const { width } = HUD
  c.clearRect(0, 0, HUD.width, HUD.height)
  c.textBaseline = 'middle'
  slab(c, 292, 12, 440, 78, '#241633e8', 7, 6)
  if (s.lab) paintMeter(c, s.lab)
  else {
    c.textAlign = 'center'
    c.font = `900 46px ${LOUD}`
    c.fillStyle = LIME
    c.fillText(String(s.score), 372, 53)
    c.fillStyle = '#ffffff'
    c.font = `800 26px ${PLAIN}`
    c.fillText('round ' + s.round, 512, 38)
    c.font = `700 23px ${PLAIN}`
    c.fillStyle = s.left === 2 ? '#ffd23f' : '#cdbfe0'
    c.fillText(s.left > 1 ? s.left + ' left' : 'one left', 512, 68)
    if (s.leader) {
      c.fillStyle = coatOf(s.leader.coat).skin
      c.font = `900 46px ${LOUD}`
      c.fillText(String(s.leader.score), 652, 53)
    }
  }
  c.font = `700 25px ${PLAIN}`
  c.textAlign = 'center'
  const above = s.lab
    ? s.lab.line
    : s.waiting
      ? 'Waiting for ' + s.waiting + ' to choose'
      : s.watching
        ? 'Watching ' + s.watching + '. ' + s.press.look + ' for somebody else.'
        : ''
  if (above) {
    const text = above,
      w = c.measureText(text).width
    c.fillStyle = LIME
    c.fillRect(width / 2 - w / 2 - 12, 100, w + 24, 31)
    c.fillStyle = INK
    c.fillText(text, width / 2, 116)
  }
  s.feed.slice(above ? -3 : -4).forEach((line, n) => {
    const i = n + (above ? 1 : 0)
    const w = c.measureText(line.text).width
    c.fillStyle = line.you ? '#ff3fa0dd' : '#120a1caa'
    c.fillRect(width / 2 - w / 2 - 12, 100 + i * 34, w + 24, 31)
    c.fillStyle = '#ffffff'
    c.fillText(line.text, width / 2, 116 + i * 34)
  })
  // Below: health in goo, plates over it, and what is ready.
  const y = 384,
    wide = 560
  if (s.bare) {
    slab(c, 232, 372, 560, 132, '#241633d0', 9, 8)
    goo(c, 252, 392, 520, 58, s)
    tank(c, 252, 449, 520, 11, s.fuel)
    c.textAlign = 'center'
    fit(c, WEAPONS[s.weapon].name, 32, 500)
    c.fillStyle = PAPER
    c.fillText(WEAPONS[s.weapon].name, 512, 477)
    return
  }
  slab(c, 18, y - 60, 988, 176, '#241633e0', 9, 8)
  goo(c, 40, y - 40, wide, 58, s)
  tank(c, 40, y + 20, wide, 14, s.fuel)
  c.textAlign = 'right'
  fit(c, WEAPONS[s.weapon].name, 34, 370)
  c.fillStyle = PAPER
  c.fillText(WEAPONS[s.weapon].name, 986, y - 24)
  if (s.weapons.length > 1) {
    c.font = `700 22px ${PLAIN}`
    c.fillStyle = '#cdbfe0'
    c.fillText(s.weapons.length + ' weapons', 986, y + 8)
  }
  let x = 40
  // Each with the button for it: what somebody has is no use to them if they cannot find it.
  for (const [button, label, k, w] of [
    [s.press.dash, s.dashes, s.dash, 206],
    [
      s.press.plant,
      s.plant ? PLANTED[s.plant.kind] : '',
      s.plant?.ready ?? null,
      236,
    ],
    [s.press.tongue, 'TONGUE', s.tongue, 208],
    ['', 'GUARD', s.guard ? 1 : null, 130],
  ] as const) {
    if (k === null) continue
    const plants = w === 236,
      licks = w === 208,
      on = k >= 1,
      tag = button ? (button.length > 1 ? 84 : 52) : 0
    slab(c, x, y + 38, w, 56, INK, 4, 3)
    c.fillStyle = on ? (plants ? LIME : licks ? LICK : '#48ecf2') : '#5a4a76'
    c.fillRect(x + 7 + tag, y + 45, (w - 16 - tag) * Math.min(1, k), 40)
    c.textAlign = 'center'
    if (tag) {
      c.fillStyle = PAPER
      c.fillRect(x + 7, y + 45, tag - 5, 40)
      c.fillStyle = INK
      fit(c, button, button.length > 1 ? 21 : 34, tag - 12)
      c.fillText(button, x + 5 + tag / 2, y + 67)
    }
    c.fillStyle = on ? INK : '#ffffff'
    fit(c, label, plants ? 30 : 24, w - tag - 26)
    c.fillText(label, x + tag + (w - tag) / 2, y + 67)
    x += w + 12
  }
  // Everything grown so far, a dot for each, in the colour of its family.
  c.textAlign = 'left'
  s.taken
    .slice(-Math.min(9, Math.max(0, Math.floor((996 - x) / 30))))
    .forEach((id, i) => {
      const { family } = mutationOf(id)
      c.fillStyle = FAMILIES[family].color
      c.beginPath()
      c.arc(980 - i * 30, y + 66, 12, 0, 7)
      c.fill()
      c.lineWidth = 3
      c.strokeStyle = INK
      c.stroke()
    })
}
/** What a build does, in the place where a match has its score. */
function paintMeter(c: Ctx, { rate, best }: NonNullable<Status['lab']>) {
  c.textAlign = 'center'
  c.fillStyle = LIME
  fit(c, String(Math.round(rate)), 44, 122)
  c.fillText(String(Math.round(rate)), 372, 52)
  c.font = `800 28px ${PLAIN}`
  c.fillStyle = '#ffffff'
  c.fillText('damage a second', 580, 37)
  c.font = `800 27px ${PLAIN}`
  c.fillStyle = '#ffd23f'
  c.fillText('best ' + Math.round(best), 580, 68)
}
export const PLANTED: Readonly<Record<Planted, string>> = {
  turret: 'TURRET',
  cube: 'CUBE',
  mine: 'MINE',
  trap: 'TRAP',
}
/** On the wrist that does not shoot: health, the round, what is ready, and below them, for whoever looks at it, everything they have turned into. */
export const WRIST = { width: 512, height: 640, top: 292 } as const
export function paintWrist(c: Ctx, s: Status, open: boolean) {
  const { width, height, top } = WRIST
  c.clearRect(0, 0, width, height)
  c.textBaseline = 'middle'
  slab(c, 8, 8, width - 18, top - 18, '#241633f2', 10, 8)
  goo(c, 28, 28, width - 58, 92, s)
  tank(c, 28, 121, width - 58, 13, s.fuel)
  const line = s.lab
    ? s.lab.line || Math.round(s.lab.rate) + ' damage a second'
    : s.waiting
      ? 'Waiting for ' + s.waiting
      : 'Round ' + s.round + ', ' + (s.left > 1 ? s.left + ' left' : 'one left')
  c.textAlign = 'left'
  // In the Laboratory there is no score, and all of that room is for what to do next.
  if (s.lab) {
    c.fillStyle = '#ffffff'
    c.font = `800 30px ${PLAIN}`
    if (rowsOf(c, line, 440) > 2) c.font = `800 23px ${PLAIN}`
    const rows = rowsOf(c, line, 440)
    wrap(c, line, 34, rows > 1 ? 138 : 152, 440, rows > 2 ? 22 : 31, 3)
  } else {
    fit(c, line, 34, 310, '800', PLAIN)
    c.fillStyle = s.left === 2 ? '#ffd23f' : '#ffffff'
    c.fillText(line, 34, 152)
  }
  c.textAlign = 'right'
  c.font = `900 46px ${LOUD}`
  c.fillStyle = LIME
  const mine = String(s.score)
  if (s.leader && !s.lab) {
    const theirs = String(s.leader.score)
    c.fillStyle = coatOf(s.leader.coat).skin
    c.fillText(theirs, 478, 154)
    const w = c.measureText(theirs).width
    c.fillStyle = '#cdbfe0'
    c.fillText(':', 478 - w - 6, 150)
    c.fillStyle = LIME
    c.fillText(mine, 478 - w - 30, 154)
  } else if (!s.lab) c.fillText(mine, 478, 154)
  let x = 28
  const many = 1 + (s.plant ? 1 : 0) + (s.tongue === null ? 0 : 1)
  for (const [n, [button, label, k]] of (
    [
      [s.press.dash, s.dashes, s.dash],
      [
        s.press.plant,
        s.plant ? PLANTED[s.plant.kind] : '',
        s.plant?.ready ?? null,
      ],
      [s.press.tongue, 'LICK', s.tongue],
    ] as const
  ).entries()) {
    if (k === null) continue
    const w = many === 1 ? 452 : many === 2 ? 220 : [166, 148, 114][n]!,
      tag = button.length > 1 ? (many > 2 ? 72 : 88) : many > 2 ? 44 : 58,
      on = k >= 1
    slab(c, x, 188, w, 74, INK, 4, 3)
    c.fillStyle = on ? ['#48ecf2', LIME, LICK][n]! : '#5a4a76'
    c.fillRect(x + 7 + tag, 195, (w - 16 - tag) * Math.min(1, k), 58)
    c.textAlign = 'center'
    c.fillStyle = PAPER
    c.fillRect(x + 7, 195, tag - 5, 58)
    c.fillStyle = INK
    fit(c, button, button.length > 1 ? 26 : 42, tag - 12)
    c.fillText(button, x + 5 + tag / 2, 226)
    c.fillStyle = on ? INK : '#ffffff'
    fit(c, label, 32, w - tag - 24)
    c.fillText(label, x + tag + (w - tag) / 2, 226)
    x += w + 12
  }
  if (!open) return
  slab(c, 8, top, width - 18, height - top - 12, '#241633f2', 10, 8)
  c.textAlign = 'left'
  fit(c, WEAPONS[s.weapon].name, 34, 440)
  c.fillStyle = PAPER
  c.fillText(
    WEAPONS[s.weapon].name +
      (s.weapons.length > 1 ? ' +' + (s.weapons.length - 1) : ''),
    32,
    top + 34,
  )
  const news = s.feed.at(-1)
  if (news) {
    fit(c, news.text, 26, 440, '700', PLAIN)
    c.fillStyle = news.you ? '#ff8cc8' : '#cdbfe0'
    c.fillText(news.text, 32, height - 34)
  }
  const grown = [...ranksOf(s.taken)].reverse(),
    shown = grown.slice(0, 12),
    two = shown.length > 6
  if (!shown.length) {
    c.font = `700 30px ${PLAIN}`
    c.fillStyle = '#cdbfe0'
    c.fillText('Nothing grown yet', 32, top + 84)
  }
  shown.forEach(([id, rank], i) => {
    const m = mutationOf(id),
      at = [
        two ? 28 + (i % 2) * 230 : 28,
        top + 80 + (two ? Math.floor(i / 2) : i) * 40,
      ] as const
    c.fillStyle = FAMILIES[m.family].color
    c.beginPath()
    c.arc(at[0] + 14, at[1], 13, 0, 7)
    c.fill()
    c.lineWidth = 4
    c.strokeStyle = INK
    c.stroke()
    c.fillStyle = '#ffffff'
    const text =
      m.name +
      (rank > 1 ? ' \u00d7' + rank : '') +
      (i === 11 && grown.length > 12
        ? ', and ' + (grown.length - 12) + ' more'
        : '')
    fit(c, text, 29, two ? 190 : 420, '700', PLAIN)
    c.fillText(text, at[0] + 36, at[1] + 1)
  })
}
const LEAPS_SAY = ['ALL OF IT', 'DARK EDGES', 'STILL STEPS'] as const
/** The console's page of comfort, for somebody in a headset. */
export function paintFit(c: Ctx, o: WizOptions, pointed: string | null) {
  frame(
    c,
    'COMFORT',
    'Kept on this device. The rules stay the same.',
    pointed,
    '',
  )
  c.textAlign = 'left'
  c.fillStyle = PAPER
  c.font = `800 33px ${PLAIN}`
  for (const [label, y] of [
    ['You see it in', 215],
    ['Turning', 291],
    ['Dark edges', 367],
    ['Leaps and flights', 443],
    ['Motion', 519],
    ['You are', 595],
    ['Wrist display', 671],
  ] as const)
    c.fillText(label, 66, y)
  for (const b of consoleButtons('fit')) {
    const [kind, n] = b.id.split('-'),
      i = Number(n),
      turn = TURNS[i]!
    const [label, on] =
      kind === 'sight'
        ? [['FIRST PERSON', 'THIRD, ON A TABLE'][i]!, o.view === SIGHTS[i]]
        : kind === 'turn'
          ? [
              typeof turn === 'number'
                ? turn + '\u00b0'
                : turn === 'slow'
                  ? 'SMOOTH'
                  : 'FASTER',
              o.turn === turn,
            ]
          : kind === 'edges'
            ? [['OFF', 'A LITTLE', 'A LOT'][i]!, o.edges === EDGES[i]]
            : kind === 'leaps'
              ? [LEAPS_SAY[i]!, o.leaps === LEAPS[i]]
              : kind === 'calm'
                ? [['ALL OF IT', 'LESS'][i]!, o.calm === (i === 1)]
                : kind === 'seated'
                  ? [['STANDING', 'SITTING'][i]!, o.seated === (i === 1)]
                  : kind === 'wrist'
                    ? [
                        ['REGULAR', 'LARGE'][i]!,
                        (o.wrist === 'large') === (i === 1),
                      ]
                    : ['DONE', false]
    button(c, b, label, on, pointed === b.id, kind === 'done' ? HOT : undefined)
  }
}
/** The button that plants, and what it plants: over the hand that has it, until its owner has used it. */
export const TIP = { width: 512, height: 128 } as const
export function paintTip(
  c: Ctx,
  button: string,
  kind: Planted,
  ready: boolean,
) {
  c.clearRect(0, 0, TIP.width, TIP.height)
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  slab(c, 8, 10, 494, 106, ready ? LIME : '#5a4a76', 9, 7)
  c.beginPath()
  c.arc(70, 63, 42, 0, 7)
  c.fillStyle = INK
  c.fill()
  c.fillStyle = '#ffffff'
  c.font = `900 56px ${LOUD}`
  c.fillText(button, 70, 67)
  const text = ready ? 'PLANT ' + PLANTED[kind] : PLANTED[kind] + '\u2026'
  c.fillStyle = ready ? INK : '#ffffff'
  fit(c, text, 50, 350)
  c.fillText(text, 306, 66)
}
export function paintShout(c: Ctx, text: string, line: string, color: string) {
  c.clearRect(0, 0, SHOUT.width, SHOUT.height)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  fit(c, text, 118, SHOUT.width - 70, 'italic 900')
  c.lineWidth = 26
  c.strokeStyle = INK
  c.strokeText(text, SHOUT.width / 2, 84)
  c.fillStyle = color
  c.fillText(text, SHOUT.width / 2, 84)
  if (line) {
    fit(c, line, 40, SHOUT.width - 80, '800', PLAIN)
    c.lineWidth = 12
    c.strokeText(line, SHOUT.width / 2, 184)
    c.fillStyle = '#ffffff'
    c.fillText(line, SHOUT.width / 2, 184)
  }
}
/** Who pays for all this. */
export const POSTERS = [
  ['DEATH', 'is just your next mutation', '#c8ff3a'],
  ['MEAT EXCHANGE LOANS', 'Still attached? Still collateral.', '#ffb52e'],
  ['NINE LIVES CLINIC', 'Eight used? Ask about a tenth.', '#38e8ff'],
  ['THE DRIP', 'Now with less water', '#ff7ad0'],
  ['WIZBATTLE', 'Live from under your street', '#ff3fa0'],
  ['SPARE PARTS', 'Yours. Probably.', '#b06cff'],
  ['PIPE DREAMS', 'We buy used drains', '#9fe01c'],
  ['UNDERGLOOP', 'Please do not drink the arena', '#ffd23f'],
] as const
export const POSTER_SHEET = {
  width: 1024,
  height: 1024,
  columns: 2,
  rows: 4,
} as const
export function paintPosters(c: Ctx) {
  POSTERS.forEach(([name, line, color], i) => {
    const x = (i % 2) * 512,
      y = Math.floor(i / 2) * 256
    c.fillStyle = INK
    c.fillRect(x, y, 512, 256)
    c.fillStyle = color
    c.fillRect(x + 10, y + 10, 492, 236)
    c.fillStyle = '#00000022'
    for (let k = 0; k < 9; k++) {
      c.beginPath()
      c.moveTo(x + 256, y + 128)
      c.arc(x + 256, y + 128, 330, k * 0.7, k * 0.7 + 0.33)
      c.fill()
    }
    c.fillStyle = INK
    c.fillRect(x, y, 512, 10)
    c.fillRect(x, y + 246, 512, 10)
    c.fillRect(x, y, 10, 256)
    c.fillRect(x + 502, y, 10, 256)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    fit(c, name, 84, 460)
    c.lineJoin = 'round'
    c.lineWidth = 16
    c.strokeStyle = INK
    c.strokeText(name, x + 256, y + 104)
    c.fillStyle = '#ffffff'
    c.fillText(name, x + 256, y + 104)
    c.fillStyle = INK
    fit(c, line, 34, 450, '800', PLAIN)
    c.fillText(line, x + 256, y + 192)
  })
}
/** The board over the gate, and under it on the same sheet the arrow that says where it is. */
export const GATE_SIGN = { width: 1024, height: 512, board: 320 } as const
export function paintGate(c: Ctx) {
  const { width, board: height } = GATE_SIGN
  c.clearRect(0, 0, width, GATE_SIGN.height)
  slab(c, 14, 14, width - 28, height - 60, LIME, 18, 12)
  drips(c, 40, height - 52, width - 80, LIME)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  fit(c, 'WIZBATTLE', 168, width - 110, 'italic 900')
  c.lineWidth = 26
  c.strokeStyle = INK
  c.strokeText('WIZBATTLE', width / 2, 112)
  c.fillStyle = HOT
  c.fillText('WIZBATTLE', width / 2, 112)
  c.fillStyle = INK
  fit(
    c,
    'Death is just your next mutation. Walk in.',
    40,
    width - 120,
    '800',
    PLAIN,
  )
  c.fillText('Death is just your next mutation. Walk in.', width / 2, 222)
  slab(c, 14, height + 12, width - 28, 150, HOT, 16, 10)
  c.fillStyle = '#ffffff'
  c.textAlign = 'left'
  fit(c, 'WIZBATTLE', 108, 700, 'italic 900')
  c.fillText('WIZBATTLE', 54, height + 90)
  c.beginPath()
  c.moveTo(770, height + 66)
  c.lineTo(880, height + 66)
  c.lineTo(880, height + 34)
  c.lineTo(972, height + 88)
  c.lineTo(880, height + 142)
  c.lineTo(880, height + 110)
  c.lineTo(770, height + 110)
  c.closePath()
  c.fill()
}
/** The same two parts for the Laboratory's own door: its board, and the arrow over the stage, the other way. */
export function paintLabGate(c: Ctx) {
  const { width, board: height } = GATE_SIGN,
    name = 'MUTATION LABORATORY',
    line = 'Every power there is. No match, no waiting. Walk in.'
  c.clearRect(0, 0, width, GATE_SIGN.height)
  slab(c, 14, 14, width - 28, height - 60, HOT, 18, 12)
  drips(c, 40, height - 52, width - 80, HOT)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  fit(c, name, 168, width - 110, 'italic 900')
  c.lineWidth = 22
  c.strokeStyle = INK
  c.strokeText(name, width / 2, 112)
  c.fillStyle = LIME
  c.fillText(name, width / 2, 112)
  c.fillStyle = '#ffffff'
  fit(c, line, 40, width - 120, '800', PLAIN)
  c.fillText(line, width / 2, 222)
  slab(c, 14, height + 12, width - 28, 150, LIME, 16, 10)
  c.fillStyle = INK
  c.textAlign = 'right'
  fit(c, 'LABORATORY', 108, 700, 'italic 900')
  c.fillText('LABORATORY', width - 54, height + 90)
  c.beginPath()
  for (const [x, y] of [
    [770, 66],
    [880, 66],
    [880, 34],
    [972, 88],
    [880, 142],
    [880, 110],
    [770, 110],
  ] as const)
    c.lineTo(width - x, height + y)
  c.closePath()
  c.fill()
}
/** What somebody elsewhere in the room is shown when a match is opened. */
export const INVITE = { width: 1024, height: 384 } as const
export function paintInvite(c: Ctx, host: string) {
  const { width, height } = INVITE
  c.clearRect(0, 0, width, height)
  slab(c, 14, 14, width - 28, height - 30, '#241633', 14, 12)
  c.fillStyle = LIME
  c.fillRect(30, 28, width - 62, 104)
  drips(c, 30, 132, width - 70, LIME)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = INK
  fit(c, 'WIZBATTLE', 84, width - 120, 'italic 900')
  c.fillText('WIZBATTLE', width / 2, 82)
  c.fillStyle = '#ffffff'
  fit(c, host + ' has opened a match', 52, width - 120, '800', PLAIN)
  c.fillText(host + ' has opened a match', width / 2, 226)
  c.fillStyle = HOT
  c.font = `900 40px ${LOUD}`
  c.fillText('POINT HERE AND PULL TO JOIN', width / 2, 304)
}
export const QUIT = { width: 512, height: 128 } as const
/** Over the head of a person, so that friends find each other. */
export const TAG = { width: 384, height: 72 } as const
export function paintTag(c: Ctx, name: string, coat: number) {
  c.clearRect(0, 0, TAG.width, TAG.height)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  fit(c, name, 46, TAG.width - 30, '900', LOUD)
  c.lineWidth = 12
  c.strokeStyle = INK
  c.strokeText(name, TAG.width / 2, 38)
  c.fillStyle = coatOf(coat).skin
  c.fillText(name, TAG.width / 2, 38)
}
export function paintQuit(c: Ctx, pointed: boolean, label = 'END THE MATCH') {
  c.clearRect(0, 0, QUIT.width, QUIT.height)
  slab(
    c,
    10,
    12,
    QUIT.width - 20,
    QUIT.height - 26,
    pointed ? HOT : '#4a3560',
    9,
    5,
  )
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = '#ffffff'
  fit(c, label, 46, QUIT.width - 60)
  c.fillText(label, QUIT.width / 2, 62)
}
/** Everything a build adds up to, for support and the tests. */
export const summary = (taken: readonly string[]) => {
  const b = buildOf(taken)
  return { combos: b.combos, weapons: b.weapons }
}
