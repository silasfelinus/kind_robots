// The rack in the Mutation Laboratory, without its paint: which buttons it has on
// every page, where they are, and what it says about whatever is pointed at. All
// of it comes out of the lists of mutations and combinations, so whatever is
// added to those is on the rack by itself. Pure, for the client and the tests.
import {
  LETTERS,
  SHELVES,
  STARTERS,
  codeOf,
  nameOf,
  readCode,
} from '../rules/builds'
import { MANNERS } from '../rules/lab'
import type { Manner } from '../rules/lab'
import {
  COMBOS,
  FAMILIES,
  MUTATIONS,
  WEAPONS,
  buildOf,
  comboOf,
  makes,
  mutationOf,
  partsOfCombo,
  ranksOf,
} from '../rules/mutations'
import type { Combo, ComboId, Family } from '../rules/mutations'

export const RACK = { width: 1536, height: 880 } as const
/** Under it, on a board of its own, so that looking about repaints no more than that. */
export const NOTE = { width: 1536, height: 156 } as const
const LEFT = 30,
  WIDE = RACK.width - LEFT * 2,
  GAP = 11,
  TOP = 198,
  TILE = { w: Math.floor((WIDE - GAP * 4) / 5), h: 118 },
  SHEET = 20
export type Tab = Family | 'combos' | 'builds'
export const TABS: readonly Tab[] = [
  ...(Object.keys(FAMILIES) as Family[]).filter((f) =>
    MUTATIONS.some((m) => m.family === f),
  ),
  'combos',
  'builds',
]
/** `code` is the keypad for whoever has no keyboard, and `three` the choice that ends a fall in the first lesson. */
export type Page = Tab | 'code' | 'three'
export type RackView = {
  page: Page
  sheet: number
  taken: readonly string[]
  undo: boolean
  manner: Manner
  tough: boolean
  found: readonly ComboId[]
  kept: readonly (string | null)[]
  offer: readonly string[]
  typed: string
  taught: boolean
  learning: boolean
}
export type RackButton = {
  id: string
  x: number
  y: number
  w: number
  h: number
}
const slot = (i: number, across = 1): Omit<RackButton, 'id'> => ({
  x: LEFT + (i % 5) * (TILE.w + GAP),
  y: TOP + Math.floor(i / 5) * (TILE.h + 10),
  w: TILE.w * across + GAP * (across - 1),
  h: TILE.h,
})
/** What hangs on a page: mutations of one kind, or combinations. */
const hung = (page: Page): readonly string[] =>
  page === 'combos'
    ? COMBOS.map((c) => c.id)
    : MUTATIONS.filter((m) => m.family === page).map((m) => m.id)
/** How many sheets a page has. With more than one, the last place on each leads to the next. */
export const sheets = (page: Page) => {
  const { length } = hung(page)
  return length <= SHEET ? 1 : Math.ceil(length / (SHEET - 1))
}
export function onSheet({ page, sheet }: Pick<RackView, 'page' | 'sheet'>) {
  const all = hung(page),
    n = sheets(page)
  return n === 1
    ? all
    : all.slice((sheet % n) * (SHEET - 1), ((sheet % n) + 1) * (SHEET - 1))
}
export const KEYS = [...LETTERS, ...'123456789'] as const

export function rackButtons(v: RackView): RackButton[] {
  const out: RackButton[] = [{ id: 'close', x: 1296, y: 22, w: 210, h: 78 }],
    n = TABS.length,
    tab = (WIDE - 8 * (n - 1)) / n
  if (v.page === 'three')
    return v.offer.map((_, i) => ({
      id: 'three:' + i,
      x: LEFT + (i * (WIDE + 20)) / 3,
      y: TOP - 70,
      w: (WIDE - 40) / 3,
      h: 560,
    }))
  TABS.forEach((t, i) =>
    out.push({
      id: 'tab:' + t,
      x: LEFT + i * (tab + 8),
      y: 116,
      w: tab,
      h: 66,
    }),
  )
  if (v.page === 'code') {
    out.push({ id: 'use', ...slot(3) }, { id: 'tab:builds', ...slot(4) })
    KEYS.forEach((key, i) => out.push({ id: 'key:' + key, ...pad(i) }))
    out.push({ id: 'erase', ...pad(KEYS.length) })
  } else if (v.page === 'builds') {
    STARTERS.slice(0, 10).forEach((_, i) =>
      out.push({ id: 'load:' + i, ...slot(i) }),
    )
    for (let i = 0; i < SHELVES; i++) {
      const at = slot(10 + i),
        full = !!v.kept[i]
      if (full) out.push({ id: 'shelf:' + i, ...at, w: at.w - 104 })
      out.push({
        id: 'keep:' + i,
        ...at,
        ...(full ? { x: at.x + at.w - 98, w: 98 } : {}),
      })
    }
    out.push({ id: 'copy', ...slot(18) }, { id: 'type', ...slot(19) })
  } else {
    const ranks = ranksOf(v.taken),
      list = onSheet(v)
    list.forEach((id, i) => {
      const at = slot(i),
        some = v.page !== 'combos' && ranks.has(id)
      // Taking one off is a button of its own beside the one that adds, never on top of it.
      out.push({
        id: (v.page === 'combos' ? 'combo:' : 'grow:') + id,
        ...at,
        w: some ? at.w - 78 : at.w,
      })
      if (some)
        out.push({ id: 'lose:' + id, ...at, x: at.x + at.w - 72, w: 72 })
    })
    if (sheets(v.page) > 1) out.push({ id: 'more', ...slot(SHEET - 1) })
  }
  const row = (
    y: number,
    ...list: readonly (readonly [id: string, w: number])[]
  ) => {
    let x = LEFT
    for (const [id, w] of list) {
      if (id) out.push({ id, x, y, w, h: 66 })
      x += w + 10
    }
  }
  row(
    716,
    ['', 240],
    ...MANNERS.map((m) => ['manner:' + m, 222] as const),
    ['tough', 222],
    ['reset', 288],
  )
  row(
    796,
    ['undo', 200],
    ['clear', 260],
    ['surprise', 340],
    ['lesson', 360],
    ['leave', 276],
  )
  return out
}
function pad(i: number) {
  const w = (WIDE - 9 * 8) / 10
  return {
    x: LEFT + (i % 10) * (w + 8),
    y: TOP + (Math.floor(i / 10) + 1) * (TILE.h + 10),
    w,
    h: TILE.h,
  }
}
export const rackAt = (v: RackView, x: number, y: number) =>
  rackButtons(v).find(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
  ) ?? null

/** What setting something off would take, in the colours of the families it takes it from. */
export const hintOf = (combo: Combo): Family[] =>
  combo.needs.map(
    (need) => mutationOf(typeof need === 'string' ? need : need[0]!).family,
  )
/** The mutations that are missing for a combination. */
export const missing = (combo: Combo, taken: readonly string[]) =>
  combo.needs.flatMap((need) =>
    typeof need === 'string'
      ? taken.includes(need)
        ? []
        : [need]
      : need.some((n) => taken.includes(n))
        ? []
        : [need[0]!],
  )
/** Which combinations one more of this would set off. */
export const setsOff = (id: string, taken: readonly string[]) => {
  const has = new Set(taken)
  return COMBOS.filter(
    (c) =>
      !makes(c, (n) => has.has(n)) && makes(c, (n) => n === id || has.has(n)),
  )
}

export type Says = { title: string; line: string; extra: string; hot: boolean }
const list = (words: readonly string[]) =>
  words.length < 2
    ? words.join('')
    : words.slice(0, -1).join(', ') + ' and ' + words.at(-1)
/** What the strip under the rack says about a button, or about the build when nothing is pointed at. */
export function saysOf(v: RackView, id: string | null): Says {
  const [kind, what = ''] = id
    ? [id.slice(0, (id + ':').indexOf(':')), id.slice(id.indexOf(':') + 1)]
    : ['']
  const say = (title: string, line: string, extra = '', hot = false): Says => ({
      title,
      line,
      extra,
      hot,
    }),
    has = new Set(v.taken)
  if (kind === 'grow' || kind === 'lose' || kind === 'three') {
    const m = mutationOf(kind === 'three' ? v.offer[Number(what)]! : what),
      rank = ranksOf(v.taken).get(m.id) ?? 0,
      off = setsOff(m.id, v.taken)
    if (kind === 'lose')
      return say(m.name, 'One rank less.', 'You have ' + rank + ' of ' + m.most)
    if (off.length && kind === 'grow')
      return say(
        m.name,
        m.line,
        off.some((c) => v.found.includes(c.id))
          ? 'Sets off ' +
              list(off.filter((c) => v.found.includes(c.id)).map((c) => c.name))
          : 'With what you have, this sets something off',
        true,
      )
    const parts = COMBOS.filter((c) => partsOfCombo(c).includes(m.id)),
      hidden = parts.filter((c) => !v.found.includes(c.id)).length
    const after =
      m.after && !m.after.some((a) => has.has(a))
        ? 'A match offers it only after ' +
          list(m.after.slice(0, 2).map((a) => mutationOf(a).name)) +
          (m.after.length > 2 ? ' or the like' : '')
        : ''
    return say(
      m.name,
      m.line,
      rank >= m.most
        ? 'As far as it goes'
        : after ||
            (hidden
              ? hidden +
                (hidden === 1 ? ' combo' : ' combos') +
                ' with it still to find'
              : ''),
    )
  }
  if (kind === 'combo') {
    const combo = comboOf(what as ComboId),
      known = v.found.includes(combo.id)
    return known
      ? say(
          combo.name,
          combo.line,
          makes(combo, (n) => has.has(n))
            ? 'On'
            : 'Press to grow ' +
                list(missing(combo, v.taken).map((n) => mutationOf(n).name)),
        )
      : say(
          'Not found yet',
          'It takes ' +
            list(hintOf(combo).map((f) => 'one from ' + FAMILIES[f].name)) +
            '.',
          'Grow the right ones together and it has a name',
        )
  }
  if (kind === 'load') {
    const s = STARTERS[Number(what)]!
    return say(
      s.name,
      s.line,
      list([...new Set(s.taken)].slice(0, 4).map((n) => mutationOf(n).name)) +
        (new Set(s.taken).size > 4 ? ', and more' : ''),
    )
  }
  if (kind === 'shelf') {
    const read = readCode(v.kept[Number(what)])
    return 'taken' in read
      ? say(
          nameOf(read.taken),
          'Put it on, as you kept it.',
          v.kept[Number(what)]!,
        )
      : say('Empty', '')
  }
  if (kind === 'keep')
    return say(
      v.kept[Number(what)] ? 'Keep over this one' : 'Keep what you have on',
      'In this browser, for the next time.',
      nameOf(v.taken),
    )
  const words: Record<string, readonly [string, string]> = {
    undo: ['Undo', 'What you had before the last change.'],
    clear: ['Take it all off', 'Back to a pistol and two feet.'],
    surprise: ['Surprise me', 'Nine ranks of anything at all.'],
    reset: [
      'Put the room straight',
      'Everything planted or flying is gone, and the dummies are back. What you have grown stays on.',
    ],
    lesson: [
      'The first lesson',
      'Walk, shoot, climb, go down, grow something, use it.',
    ],
    leave: [
      'Leave',
      'Back to the console. Your build is still here next time.',
    ],
    close: ['Close', 'And try it out.'],
    tough: [
      'Tough dummies',
      'They take six times as much, so that you see it add up.',
    ],
    copy: ['Copy the code', 'Send it to a friend. It is the whole build.'],
    type: ['Use a code', 'Somebody sent you one.'],
    use: ['Put it on', 'If the code is right.'],
    more: ['More of these', 'The next sheet.'],
    'manner:still': ['They stand there', 'And take it.'],
    'manner:moving': ['They walk to and fro', 'And jump now and then.'],
    'manner:shooting': [
      'They shoot back',
      'If you go down, you are back in a moment with everything on.',
    ],
  }
  const found = words[id ?? ''] ?? words[kind!]
  if (found) return say(...found)
  if (v.page === 'three')
    return say(
      'One of three',
      'In a match, everybody but the winner of a round picks one. Take whichever sounds worst.',
    )
  const build = buildOf(v.taken)
  return say(
    nameOf(v.taken),
    v.taken.length
      ? v.taken.length +
          (v.taken.length === 1 ? ' rank' : ' ranks') +
          ', ' +
          build.combos.length +
          (build.combos.length === 1 ? ' combo' : ' combos') +
          ', ' +
          build.weapons.map((w) => WEAPONS[w].name).join(', ')
      : 'Everything there is hangs here. Press one to grow it, and again for more of it.',
    build.combos.length
      ? list(build.combos.slice(0, 4).map((c) => comboOf(c).name)) +
          (build.combos.length > 4
            ? ' and ' + (build.combos.length - 4) + ' more'
            : '')
      : v.taken.length
        ? codeOf(v.taken).slice(0, 60)
        : '',
  )
}
