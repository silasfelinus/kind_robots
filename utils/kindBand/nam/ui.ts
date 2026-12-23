// Herman's screens: where each button is and how it is painted. The same
// lacquer and gold as the rest of the band, with the lights turned down.
import type { HeroLevel } from '../hero/instruments'
import { SPEAKER_NAMES } from '../hero/nam/line'
import { MOVEMENTS } from '../hero/nam/night'
import type { BodyMove, NightResult } from '../hero/nam/night'
import type { Lamp } from '../hero/nam/scenes'
import type { Caption } from '../hero/nam/talk'
import { RECORDING_CREDITS } from '../hero/nam/recordings'
import { ENDINGS, UNSURE } from '../hero/nam/stakes'
import type { Build, StopReason } from '../hero/nam/stakes'
import { ENDING_NAMES } from '../hero/nam/words'
import { beatTime } from '../hero/tempo'
import type { Rect, SettingsView, UiButton } from '../ui/layout'
import {
  actPicture,
  albumCover,
  newsPicture,
  newsSheet,
  programmeCover,
  titlePicture,
} from './art'
import {
  CREAM,
  DISPLAY,
  GOLD,
  SOFT,
  TEXT,
  bar,
  drawButton,
  drawCover,
  fillWith,
  fit,
  gold,
  instrumentMark,
  marquee,
  outlined,
  panel,
  paragraph,
  plate,
  rule,
  say,
  starPath,
  wrap,
} from '../ui/paint'
import type { Ctx, HudPop } from '../ui/paint'
import type { AlbumView } from './album'

export type NamScreen =
  | 'loading'
  | 'title'
  | 'note'
  | 'programme'
  | 'album'
  | 'sound'
  | 'stakes'
  | 'play'
  /** An act has broken off. */
  | 'stopped'
  | 'paused'
  | 'results'

export type VoiceChoice = 'full' | 'device' | 'captions'

export type NamUi = {
  screen: NamScreen
  level: HeroLevel
  /** The movement chosen on the programme. */
  chosen: number
  best: Record<string, { stars: number; score: number }>
  soft: boolean
  voice: VoiceChoice
  /** Whether an act breaks off when it goes badly. */
  falls: boolean
  build: Build
  /** Whether his own room counts, or why it cannot. */
  room: 'off' | 'on' | 'asking' | 'refused'
  touch: boolean
  breathReady: boolean
  /** Between two acts: nothing to dodge, and that press moves him on. */
  between: boolean
  /** The note is being read on the way to the stage, not from a menu. */
  goingOn: boolean
  levels: SettingsView
  album: AlbumView
}

export type NamLayout = {
  width: number
  height: number
  tall: boolean
  unit: number
  panel: Rect | null
  detail: Rect | null
  /** Room for the small print. */
  notes: Rect | null
  buttons: UiButton[]
}

export const NIGHT = 'night'
export const nightKey = (id: string, level: HeroLevel) => `${id}:${level}`

function row(rect: Rect, count: number, gap: number): Rect[] {
  const w = (rect.w - gap * (count - 1)) / count
  return Array.from({ length: count }, (_, i) => ({
    x: rect.x + i * (w + gap),
    y: rect.y,
    w,
    h: rect.h,
  }))
}

/** What is mixed apart from what, and what each is called. */
const SOUNDS = [
  ['music', 'The orchestra'],
  ['instrument', 'The triangle'],
  ['voice', 'Sully'],
  ['crowd', 'Everything else'],
] as const

/** What he can settle about the night before it starts, or while it is held. */
const CHOICES = [
  {
    id: 'falls',
    name: 'If it goes wrong',
    options: [
      [
        'on',
        'The act stops',
        'An act that goes badly stops, to be tried again',
      ],
      ['off', 'He plays on', 'He plays on to the end, however it goes'],
    ],
  },
  {
    id: 'build',
    name: 'While he keeps time',
    options: [
      ['calm', 'Calm', 'The effects stay as they are'],
      ['builds', 'It builds', 'The effects grow while he keeps time'],
      ['blazes', 'It blazes', 'The effects grow faster, and all the way'],
    ],
  },
  {
    id: 'room',
    name: 'Your own room',
    options: [
      ['off', 'Never mind it', 'The microphone stays off'],
      ['on', 'Listen to it', 'Noise in your room counts in Not a Sound'],
    ],
  },
] as const
type ChoiceId = (typeof CHOICES)[number]['id']
const chosen = (ui: NamUi, group: ChoiceId): string =>
  group === 'falls'
    ? ui.falls
      ? 'on'
      : 'off'
    : group === 'build'
      ? ui.build
      : ui.room === 'on' || ui.room === 'asking'
        ? 'on'
        : 'off'
const choiceWords = (ui: NamUi, group: ChoiceId): string =>
  group === 'falls'
    ? ui.falls
      ? 'Miss too much and the orchestra stops. Make too much noise in the dark and Sully does. Then you go again.'
      : 'Nothing stops him. The night always reaches its last note.'
    : group === 'build'
      ? {
          calm: 'Everything looks as it always has.',
          builds: 'The longer you keep time, the brighter it all burns.',
          blazes: 'The same, sooner and further. Gentle still softens it.',
        }[ui.build]
      : ui.room === 'refused'
        ? 'There is no microphone, or the browser was told no. The scene works without it.'
        : ui.room === 'off'
          ? 'Sully can also listen to the room you are sitting in, if you let him.'
          : 'It is on only while Sully wants quiet, and only for how loud it is. Nothing is recorded, kept or sent. Best with headphones.'

const LEVELS = ['easy', 'medium', 'hard'] as const
const LEVEL_WORDS = {
  easy: ['Easy', 'Easy: one lane, fewer things to duck'],
  medium: ['Medium', 'Medium: two sides of the triangle'],
  hard: ['Hard', 'Hard: all three sides'],
} as const

export function namLayout(ui: NamUi, width: number, height: number): NamLayout {
  const tall = width < height * 0.95
  const unit = Math.max(
    11,
    Math.min(
      22,
      tall
        ? Math.min(width / 26, height / 46)
        : Math.min(width / 62, height / 36),
    ),
  )
  const gap = unit * 0.6
  const tap = Math.max(tall ? 40 : 34, unit * 2.6)
  const edge = Math.max(10, unit)
  const layout: NamLayout = {
    width,
    height,
    tall,
    unit,
    panel: null,
    detail: null,
    notes: null,
    buttons: [],
  }
  const add = (button: UiButton) => layout.buttons.push(button)
  const levels = (rect: Rect) =>
    row(rect, 3, gap).forEach((place, i) => {
      const level = LEVELS[i]!
      add({
        ...place,
        id: `level:${level}`,
        label: LEVEL_WORDS[level][0],
        aria: LEVEL_WORDS[level][1],
        kind: 'choice',
        active: ui.level === level,
      })
    })
  const centred = (w: number, h: number): Rect => {
    const rect = {
      x: (width - Math.min(width - edge * 2, w)) / 2,
      y: (height - Math.min(height - edge * 2, h)) / 2,
      w: Math.min(width - edge * 2, w),
      h: Math.min(height - edge * 2, h),
    }
    layout.panel = rect
    const by = unit * 1.4
    return {
      x: rect.x + by,
      y: rect.y + by,
      w: rect.w - by * 2,
      h: rect.h - by * 2,
    }
  }
  const start = Math.max(46, unit * 3.4)

  if (ui.screen === 'title') {
    const w = Math.min(width * 0.86, unit * 25)
    const x = (width - w) / 2
    const y = height - edge * 1.4 - tap * 3 - gap * 3 - start
    add({
      id: 'leave',
      label: 'Back',
      aria: 'Back to Kind Band',
      kind: 'icon',
      x: edge,
      y: edge,
      w: tap,
      h: tap,
    })
    add({
      id: 'go-on',
      label: 'Take the stage',
      kind: 'primary',
      x,
      y,
      w,
      h: start,
    })
    levels({ x, y: y + start + gap, w, h: tap })
    ;(
      [
        [
          ['to-programme', 'Programme'],
          ['to-album', 'Record'],
          ['to-sound', 'Sound'],
        ],
        [
          ['to-note', 'Before you go on'],
          ['to-stakes', 'How it goes'],
        ],
      ] as const
    ).forEach((line, i) =>
      row(
        { x, y: y + start + gap + (tap + gap) * (1 + i), w, h: tap },
        line.length,
        gap,
      ).forEach((place, k) => {
        const [id, label] = line[k]!
        add({ ...place, id, label, kind: 'plain' })
      }),
    )
  } else if (ui.screen === 'note') {
    const inner = centred(unit * 44, unit * (tall ? 43 : 33))
    const bottom = inner.y + inner.h
    const top = bottom - start - gap * 3 - unit * 1.1 - tap * 2
    const label = inner.w * (tall ? 0.24 : 0.2)
    const wide = { x: inner.x + label, w: inner.w - label, h: tap }
    row({ ...wide, y: top }, 2, gap).forEach((rect, i) =>
      add({
        ...rect,
        id: i ? 'soft:on' : 'soft:off',
        label: i ? 'Gentle' : 'Full',
        aria: i
          ? 'Gentle flashes and slow fades'
          : 'Full flashes and hard cuts',
        kind: 'choice',
        active: ui.soft === !!i,
      }),
    )
    row({ ...wide, y: top + tap + gap }, 3, gap).forEach((rect, i) => {
      const voice = (['full', 'device', 'captions'] as const)[i]!
      add({
        ...rect,
        id: `voice:${voice}`,
        label: ['Acted', 'Quick', 'Captions'][i]!,
        aria: [
          'Every voice recorded',
          'Every voice read by this device',
          'Captions only',
        ][i]!,
        kind: 'choice',
        active: ui.voice === voice,
      })
    })
    if (ui.goingOn)
      row(
        { x: inner.x, y: bottom - start, w: inner.w, h: start },
        2,
        gap,
      ).forEach((rect, i) =>
        add({
          ...rect,
          id: i ? 'start' : 'close-note',
          label: i ? 'Go on' : 'Not tonight',
          kind: i ? 'primary' : 'plain',
        }),
      )
    else
      add({
        id: 'close-note',
        label: 'Back',
        kind: 'primary',
        x: inner.x,
        y: bottom - start,
        w: inner.w,
        h: start,
      })
    layout.detail = {
      x: inner.x,
      y: inner.y,
      w: inner.w,
      h: top - inner.y - gap,
    }
  } else if (ui.screen === 'programme') {
    const inner = centred(unit * 56, unit * (tall ? 45 : 32))
    add({
      id: 'to-title',
      label: 'Back',
      kind: 'icon',
      x: inner.x,
      y: inner.y,
      w: tap,
      h: tap,
    })
    const top = inner.y + tap + gap * 1.4
    const bottom = inner.y + inner.h
    const list: Rect = {
      x: inner.x,
      y: top,
      w: tall ? inner.w : inner.w * 0.5 - gap,
      h: tall ? (bottom - top) * 0.56 : bottom - top,
    }
    const count = MOVEMENTS.length + 1
    const between = gap * 0.55
    const each = (list.h - between * (count - 1)) / count
    const songs = [
      { id: NIGHT, title: 'The whole night' },
      ...MOVEMENTS.map(({ id, song }) => ({ id, title: song.title })),
    ]
    songs.forEach((song, i) => {
      const best = ui.best[nightKey(song.id, ui.level)]
      add({
        id: `movement:${i - 1}`,
        label: song.title,
        detail: best ? '★'.repeat(best.stars) : '',
        aria: `${song.title}${best ? `, best ${best.stars} stars` : ''}`,
        kind: 'song',
        active: ui.chosen === i - 1,
        x: list.x,
        y: list.y + i * (each + between),
        w: list.w,
        h: each,
      })
    })
    const right: Rect = tall
      ? {
          x: inner.x,
          y: list.y + list.h + gap,
          w: inner.w,
          h: bottom - list.y - list.h - gap,
        }
      : {
          x: inner.x + inner.w * 0.5 + gap,
          y: top,
          w: inner.w * 0.5 - gap,
          h: bottom - top,
        }
    add({
      id: 'go-on',
      label: ui.chosen < 0 ? 'Take the stage' : 'Play this one',
      kind: 'primary',
      x: right.x,
      y: bottom - start,
      w: right.w,
      h: start,
    })
    levels({ x: right.x, y: bottom - start - gap - tap, w: right.w, h: tap })
    layout.detail = { ...right, h: right.h - start - tap - gap * 2 }
  } else if (ui.screen === 'album') {
    const inner = centred(unit * 56, unit * (tall ? 46 : 33))
    add({
      id: 'close-album',
      label: 'Back',
      kind: 'icon',
      x: inner.x,
      y: inner.y,
      w: tap,
      h: tap,
    })
    const top = inner.y + tap + gap * 1.4
    const bottom = inner.y + inner.h
    const left: Rect = tall
      ? { x: inner.x, y: top, w: inner.w, h: (bottom - top) * 0.42 }
      : { x: inner.x, y: top, w: inner.w * 0.46 - gap, h: bottom - top }
    const right: Rect = tall
      ? {
          x: inner.x,
          y: left.y + left.h + gap,
          w: inner.w,
          h: bottom - left.y - left.h - gap,
        }
      : {
          x: inner.x + inner.w * 0.46 + gap,
          y: top,
          w: inner.w * 0.54 - gap,
          h: bottom - top,
        }
    const { track, state } = ui.album
    const playing = state === 'playing'
    const controls = [
      ['album-skip:-1', 'Last', 'The piece before'],
      ['album-seek:-10', '−10 s', 'Back ten seconds'],
      [
        'album-toggle',
        playing ? 'Hold' : 'Play',
        playing ? 'Hold the record' : 'Play the record',
      ],
      ['album-seek:10', '+10 s', 'On ten seconds'],
      ['album-skip:1', 'Next', 'The next piece'],
    ] as const
    row(
      { x: left.x, y: left.y + left.h - tap, w: left.w, h: tap },
      controls.length,
      gap * 0.6,
    ).forEach((rect, i) => {
      const [id, label, aria] = controls[i]!
      add({
        ...rect,
        id,
        label,
        aria,
        kind: 'choice',
        active: id === 'album-toggle' ? playing : undefined,
      })
    })
    const notes = unit * (tall ? 6.4 : 6.6)
    const between = gap * 0.5
    const each =
      (right.h - notes - between * (MOVEMENTS.length - 1)) / MOVEMENTS.length
    MOVEMENTS.forEach(({ song }, i) =>
      add({
        id: `track:${i}`,
        label: `${i + 1}   ${song.title}`,
        aria: `Play ${song.title}. ${song.credit}`,
        kind: 'choice',
        active: state !== 'stopped' && track === i,
        x: right.x,
        y: right.y + i * (each + between),
        w: right.w,
        h: each,
      }),
    )
    layout.detail = { ...left, h: left.h - tap - gap }
    layout.notes = {
      x: right.x,
      y: right.y + right.h - notes + gap,
      w: right.w,
      h: notes - gap,
    }
  } else if (ui.screen === 'sound') {
    const line = Math.max(tap, unit * 2.8)
    const inner = centred(
      unit * 36,
      unit * 5 + tap + SOUNDS.length * (line + gap),
    )
    add({
      id: 'close-sound',
      label: 'Back',
      kind: 'icon',
      x: inner.x,
      y: inner.y,
      w: tap,
      h: tap,
    })
    const top = inner.y + tap + gap * 1.6
    const step = Math.min(line + gap, (inner.y + inner.h - top) / SOUNDS.length)
    SOUNDS.forEach(([id, name], i) => {
      const place = { y: top + i * step, w: tap, h: step - gap }
      add({
        ...place,
        id: `sound:${id}.down`,
        label: '−',
        aria: `${name} quieter`,
        kind: 'choice',
        x: inner.x + inner.w * 0.42,
      })
      add({
        ...place,
        id: `sound:${id}.up`,
        label: '+',
        aria: `${name} louder`,
        kind: 'choice',
        x: inner.x + inner.w - tap,
      })
    })
  } else if (ui.screen === 'stakes') {
    const each = tap + gap * 0.7 + unit * (tall ? 5.7 : 3.7)
    const inner = centred(unit * 46, unit * 3 + tap + each * CHOICES.length)
    add({
      id: 'close-stakes',
      label: 'Back',
      kind: 'icon',
      x: inner.x,
      y: inner.y,
      w: tap,
      h: tap,
    })
    const top = inner.y + tap + gap * 1.2
    const step = Math.min(each, (inner.y + inner.h - top) / CHOICES.length)
    const label = tall ? 0 : inner.w * 0.27
    CHOICES.forEach(({ id: group, options }, i) =>
      row(
        {
          x: inner.x + label,
          y: top + i * step + (tall ? unit * 1.5 : 0),
          w: inner.w - label,
          h: tap,
        },
        options.length,
        gap,
      ).forEach((place, k) => {
        const [value, name, aria] = options[k]!
        add({
          ...place,
          id: `${group}:${value}`,
          label: name,
          aria,
          kind: 'choice',
          active: chosen(ui, group) === value,
        })
      }),
    )
    layout.detail = { x: inner.x, y: top, w: inner.w, h: step }
  } else if (ui.screen === 'stopped') {
    const h = Math.max(tall ? 46 : 38, unit * 2.8)
    const high = unit * 11.6 + (h + gap) * 3
    const inner = centred(unit * 30, high)
    const p = layout.panel!
    // What Sully says goes under it.
    const up = Math.min(p.y - edge, unit * 3.4)
    p.y -= up
    inner.y -= up
    ;(
      [
        ['retry', 'Go again', 'primary'],
        ['play-on', 'Go again, and never stop', 'plain'],
        ['leave-night', 'Leave it there', 'plain'],
      ] as const
    ).forEach(([id, label, kind], i) =>
      add({
        id,
        label,
        kind,
        x: inner.x,
        y: inner.y + inner.h - (3 - i) * (h + gap) + gap,
        w: inner.w,
        h,
      }),
    )
  } else if (ui.screen === 'play') {
    const size = Math.max(40, unit * 2.6)
    add({
      id: 'pause',
      label: 'Pause',
      kind: 'icon',
      x: width - edge - size,
      y: edge,
      w: size,
      h: size,
    })
    const gauge = unit * (tall ? 6 : 6.6)
    const pads = ui.touch
    if (ui.between) {
      const high = Math.max(44, unit * 2.8)
      if (ui.breathReady)
        add({
          id: 'breathe',
          label: 'Go on',
          aria: 'Go on to the next part',
          kind: 'plain',
          x: width - edge - unit * 7,
          y: edge + size + gap,
          w: unit * 7,
          h: high,
        })
      return layout
    }
    const pad = Math.min(unit * 7, (width - edge * 4) / 3.1)
    add({
      id: 'breathe',
      label: 'Breathe',
      aria: ui.breathReady ? 'Breathe' : 'Breathe, not ready yet',
      kind: 'gauge',
      disabled: !ui.breathReady,
      x: edge,
      y: pads
        ? height * (tall ? 0.66 : 0.4) - gauge / 2
        : height - edge - gauge,
      w: gauge,
      h: gauge,
    })
    if (pads) {
      const y = height - edge - pad * 0.8
      const from = tall ? (width - pad * 3 - gap * 2) / 2 : edge
      ;(
        [
          ['body:left', 'Left', 'Lean left'],
          ['body:duck', 'Down', 'Get down'],
          ['body:right', 'Right', 'Lean right'],
        ] as const
      ).forEach(([id, label, aria], i) =>
        add({
          id,
          label,
          aria,
          kind: 'choice',
          x: from + i * (pad + gap),
          y,
          w: pad,
          h: pad * 0.8,
        }),
      )
    }
  } else if (ui.screen === 'paused') {
    const h = Math.max(tall ? 46 : 40, unit * 3)
    const inner = centred(unit * 27, unit * 8.6 + (h + gap) * 5)
    ;(
      [
        [['resume', 'Go on', 'primary']],
        [['restart', 'This part again', 'plain']],
        [
          ['to-sound', 'Sound', 'plain'],
          ['to-stakes', 'How it goes', 'plain'],
        ],
        [['to-note', 'Flashes and voice', 'plain']],
        [['quit', 'Leave the stage', 'plain']],
      ] as const
    ).forEach((line, i) =>
      row(
        {
          x: inner.x,
          y: inner.y + inner.h - (5 - i) * (h + gap) + gap,
          w: inner.w,
          h,
        },
        line.length,
        gap,
      ).forEach((place, k) => {
        const [id, label, kind] = line[k]!
        add({ ...place, id, label, kind })
      }),
    )
  } else if (ui.screen === 'results') {
    const inner = centred(unit * (tall ? 30 : 60), unit * (tall ? 44 : 32))
    const h = Math.max(46, unit * 3.2)
    row(
      { x: inner.x, y: inner.y + inner.h - h, w: inner.w, h },
      2,
      gap,
    ).forEach((rect, i) =>
      add({
        ...rect,
        id: i ? 'to-title' : 'again',
        label: i ? 'Go home' : 'Again',
        kind: i ? 'plain' : 'primary',
      }),
    )
    layout.detail = { ...inner, h: inner.h - h - gap * 1.5 }
  }
  return layout
}

// ----------------------------------------------------------------- painting

export type NamHud = {
  score: number
  combo: number
  multiplier: number
  grandeur: number
  breathing: boolean
  ready: boolean
  nerve: number
  /** How sure of him the orchestra is. */
  orchestra: number
  /** How much the trees have heard, while he has to be quiet. */
  noise: number | null
  /** The microphone is on, and his own room counts. */
  listening: boolean
  /** How many steps brighter it burns for keeping time. */
  step: number
  /** The house is waiting for one more. */
  asked: boolean
  progress: number
  elapsed: number
  title: string
  credit: string
  place: string
  pops: readonly HudPop[]
  /** What somebody is saying. */
  caption: Caption | null
  /** Under his breath, in the middle of the picture. */
  thought: Caption | null
  move: {
    move: BodyMove
    /** 1 when it is first asked for, 0 when it has to be done. */
    wait: number
    held: boolean
    key: string
  } | null
  hints: readonly { x: number; y: number; key: string; name: string }[]
  hintFade: number
  count: number
  still: boolean
}

export type NamResults = {
  result: NightResult
  title: string
  review: readonly [string, string]
  record: boolean
  whole: boolean
  /** How many of the ways it can end have been seen, this one included. */
  endings: number
  age: number
}

export type NamPaint = {
  ui: NamUi
  layout: NamLayout
  time: number
  hover: string
  progress: number
  loading: string
  failure: string
  hud: NamHud | null
  /** The one small light when the rest are down. */
  lamp: Lamp | null
  results: NamResults | null
  /** Why the act broke off. */
  stopped: { why: StopReason; title: string } | null
  still: boolean
}

const NOTE = [
  'This is one man’s night. Herman is playing the triangle at Carnegie Hall, and part of him is still in Vietnam.',
  'There is gunfire, shellfire and a village burning. You will see no people, and nobody is killed. You can lean, duck, hide and play. The worst that can happen is that the music stops, and you go again.',
] as const
export const HELP_LINE =
  'If this is close to home: in the US, veterans and anyone who loves one can call 988 and press 1, at any hour.'

function drawTitle(c: Ctx, input: NamPaint) {
  const { width, height, unit, tall, buttons } = input.layout
  const cx = width / 2
  const painting = titlePicture(tall)
  if (painting) fillWith(c, painting, { x: 0, y: 0, w: width, h: height })
  const shade = c.createLinearGradient(0, 0, 0, height)
  shade.addColorStop(0, 'rgba(4,3,4,0.8)')
  shade.addColorStop(0.4, 'rgba(4,3,4,0.12)')
  shade.addColorStop(0.66, 'rgba(4,3,4,0.14)')
  shade.addColorStop(1, 'rgba(4,3,4,0.86)')
  c.fillStyle = shade
  c.fillRect(0, 0, width, height)
  let y = unit * (tall ? 7 : 3)
  say(c, 'T R I A N G L E   H E R O', cx, y, unit * 1.3, {
    align: 'center',
    color: SOFT,
    width: width * 0.7,
  })
  y += unit * (tall ? 4.2 : 4.4)
  const size = marquee(
    c,
    'Nam Edition',
    cx,
    y,
    unit * (tall ? 4.9 : 6.6),
    width * 0.92,
  )
  y += size * 0.8
  const main = buttons.find((button) => button.kind === 'primary')
  const foot = main ? main.y - unit * 1.8 : height - unit * 8
  // The wide painting hangs its triangle just here, so it needs no rule.
  if (foot - y > unit * 2 && (tall || !painting))
    rule(c, cx, y, Math.min(width * 0.7, unit * 26), unit)
  outlined(
    c,
    'One night at Carnegie Hall. Some of it in 1968.',
    cx,
    foot,
    Math.min(unit * 1.4, (width * 0.9) / 22),
    CREAM,
    'center',
    TEXT,
    '700',
  )
}

function drawNote(c: Ctx, input: NamPaint) {
  const { layout } = input
  const { unit, buttons } = layout
  const d = layout.detail!
  const cx = d.x + d.w / 2
  marquee(c, 'Before you go on', cx, d.y + unit * 1.2, unit * 2.2, d.w * 0.94)
  let y = d.y + unit * 3.4
  for (const line of NOTE)
    y +=
      paragraph(c, line, d.x, y, unit * 1.08, d.w, { color: CREAM, lines: 7 }) +
      unit * 0.7
  paragraph(c, HELP_LINE, d.x, y, unit * 0.96, d.w, { lines: 4 })
  for (const [id, text] of [
    ['soft:off', 'Flashes'],
    ['voice:full', 'Voices'],
  ] as const) {
    const at = buttons.find((button) => button.id === id)!
    say(c, text, d.x, at.y + at.h / 2, unit * 1.08, {
      width: at.x - d.x - unit * 0.5,
    })
  }
}

function drawProgramme(c: Ctx, input: NamPaint) {
  const { layout, ui } = input
  const { unit } = layout
  const p = layout.panel!
  const back = layout.buttons[0]!
  marquee(
    c,
    "Tonight's programme",
    p.x + p.w / 2,
    back.y + back.h / 2,
    unit * 2.1,
    p.w - back.w * 2 - unit * 4,
  )
  const d = layout.detail!
  const movement = MOVEMENTS[ui.chosen]
  plate(c, d, unit * 0.5)
  c.fillStyle = 'rgba(0,0,0,0.32)'
  c.fill()
  const pad = unit * 0.9
  const poster = movement ? actPicture(movement.id) : programmeCover()
  const posterHeight = Math.min(d.h - pad * 1.4, d.w * 0.63)
  const posterWidth = poster ? (posterHeight * 2) / 3 : 0
  if (poster)
    drawCover(
      c,
      poster,
      {
        x: d.x + d.w - posterWidth - pad * 0.7,
        y: d.y + pad * 0.7,
        w: posterWidth,
        h: posterHeight,
      },
      unit * 0.4,
      Math.max(1.4, unit * 0.1),
      gold(c, d.y, d.h),
    )
  const room = d.w - pad * 2 - (poster ? posterWidth + unit * 0.4 : 0)
  let y = d.y + pad + unit * 0.7
  say(c, movement?.song.title ?? 'The whole night', d.x + pad, y, unit * 1.6, {
    family: DISPLAY,
    width: room,
  })
  y += unit * 1.6
  say(
    c,
    movement?.place ?? 'Six pieces, played straight through',
    d.x + pad,
    y,
    unit * 0.95,
    { color: GOLD, width: room },
  )
  y += unit * 1.1
  const blurb =
    movement?.song.blurb ??
    'From the first polite ting to the last cannon, with everything he remembers in between.'
  // Beside a poster the words are narrow, so they shrink before they spill.
  let print = unit * 1.02
  for (; print > unit * 0.84; print *= 0.95) {
    c.font = `400 ${print}px ${TEXT}`
    if (y + wrap(c, blurb, room).length * print * 1.36 < d.y + d.h) break
  }
  y += paragraph(c, blurb, d.x + pad, y, print, room, {
    color: SOFT,
    lines: poster ? 6 : 4,
  })
  if (movement) {
    const { credit, tempo, beats } = movement.song
    const line = `${credit} · ${clockOf(beatTime(tempo, beats))}`
    c.font = `400 ${unit * 0.86}px ${TEXT}`
    const rows = Math.min(2, wrap(c, line, room).length)
    const top = d.y + d.h - pad * 0.5 - rows * unit * 1.17
    if (y < top)
      paragraph(c, line, d.x + pad, top, unit * 0.86, room, { lines: 2 })
  }
}

const clockOf = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** The record itself: it turns while it plays. */
function drawDisc(c: Ctx, x: number, y: number, r: number, turn: number) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.arc(0, 0, r, 0, Math.PI * 2)
  c.fillStyle = '#0b0809'
  c.fill()
  c.lineWidth = Math.max(0.6, r * 0.006)
  c.strokeStyle = 'rgba(255,236,205,0.1)'
  for (let i = 0; i < 9; i++) {
    c.beginPath()
    c.arc(0, 0, r * (0.44 + i * 0.06), 0, Math.PI * 2)
    c.stroke()
  }
  c.rotate(turn)
  const shine = c.createLinearGradient(-r, -r, r, r)
  shine.addColorStop(0.3, 'rgba(255,240,215,0)')
  shine.addColorStop(0.5, 'rgba(255,240,215,0.14)')
  shine.addColorStop(0.7, 'rgba(255,240,215,0)')
  c.beginPath()
  c.arc(0, 0, r, 0, Math.PI * 2)
  c.fillStyle = shine
  c.fill()
  c.beginPath()
  c.arc(0, 0, r * 0.36, 0, Math.PI * 2)
  c.fillStyle = '#7d1a28'
  c.fill()
  instrumentMark(c, 'triangle', 0, 0, r * 0.2, gold(c, -r * 0.2, r * 0.4))
  c.restore()
}

function drawAlbum(c: Ctx, input: NamPaint) {
  const { layout, ui } = input
  const { unit, tall } = layout
  const { album } = ui
  const p = layout.panel!
  const back = layout.buttons[0]!
  marquee(
    c,
    'The record',
    p.x + p.w / 2,
    back.y + back.h / 2,
    unit * 2.1,
    p.w - back.w * 2 - unit * 4,
  )
  const d = layout.detail!
  const { song } = MOVEMENTS[album.track]!
  const words = unit * 5.6
  const r = tall
    ? Math.min(d.h * 0.48, d.w * 0.2)
    : Math.min(d.w * 0.4, (d.h - words) * 0.48)
  const cx = tall ? d.x + r : d.x + d.w / 2
  const cy = tall ? d.y + d.h / 2 : d.y + r
  const turn = input.still ? 0 : album.time * 1.9
  const cover = albumCover()
  if (cover) {
    // The disc stands a third of the way out of its sleeve.
    const side = r * 1.51
    drawDisc(c, cx - r + side * 0.85, cy, side * 0.47, turn)
    drawCover(
      c,
      cover,
      { x: cx - r, y: cy - side / 2, w: side, h: side },
      unit * 0.2,
      1,
      'rgba(242,192,99,0.55)',
    )
  } else drawDisc(c, cx, cy, r, turn)
  const left = tall ? d.x + r * 2 + unit * 1.2 : d.x
  const width = d.x + d.w - left
  let y = tall ? d.y + d.h / 2 - unit * 2.4 : d.y + d.h - words + unit * 0.8
  say(c, song.title, left, y, unit * 1.5, { family: DISPLAY, width })
  y += unit * 1.5
  const line = {
    stopped: song.credit,
    playing: song.credit,
    held: song.credit,
    fetching: 'Fetching the record',
    missing: 'It would not play. Check the connection and try again.',
  }[album.state]
  say(c, line, left, y, unit * 0.92, { color: GOLD, width })
  y += unit * 1.3
  bar(
    c,
    { x: left, y, w: width, h: unit * 0.5 },
    album.length ? Math.min(1, album.time / album.length) : 0,
  )
  y += unit * 1.4
  say(c, clockOf(album.time), left, y, unit * 0.86, { color: SOFT })
  if (album.length)
    say(c, clockOf(album.length), left + width, y, unit * 0.86, {
      color: SOFT,
      align: 'right',
    })
  const n = layout.notes!
  const { performance, sources } = RECORDING_CREDITS
  paragraph(
    c,
    `${performance} Herman on triangle. ${sources
      .map(({ what, by, license }) => `${what}: ${by} (${license}).`)
      .join(' ')}`,
    n.x,
    n.y + unit * 0.5,
    unit * 0.76,
    n.w,
    { color: SOFT, lines: 6 },
  )
}

function drawSound(c: Ctx, input: NamPaint) {
  const { layout, ui } = input
  const { unit, buttons } = layout
  const p = layout.panel!
  const back = buttons[0]!
  marquee(
    c,
    'Sound',
    p.x + p.w / 2,
    back.y + back.h / 2,
    unit * 2.2,
    p.w - back.w * 2 - unit * 3,
  )
  for (const [id, name] of SOUNDS) {
    const a = buttons.find((button) => button.id === `sound:${id}.down`)!
    const b = buttons.find((button) => button.id === `sound:${id}.up`)!
    const y = a.y + a.h / 2
    say(c, name, back.x, y, unit * 1.08, { width: a.x - back.x - unit * 0.6 })
    bar(
      c,
      {
        x: a.x + a.w + unit * 0.7,
        y: y - unit * 0.42,
        w: b.x - a.x - a.w - unit * 1.4,
        h: unit * 0.84,
      },
      ui.levels[id] / 1.2,
    )
  }
}

const ARROWS: Record<BodyMove, number> = {
  left: Math.PI,
  right: 0,
  duck: Math.PI / 2,
  under: Math.PI / 2,
}
const MOVE_WORDS: Record<BodyMove, string> = {
  left: 'Lean left',
  right: 'Lean right',
  duck: 'Get down',
  under: 'Go under',
}

function drawMove(c: Ctx, hud: NamHud, input: NamPaint) {
  const { move } = hud
  if (!move) return
  const { width, height, unit, tall } = input.layout
  const side = move.move === 'left' ? -1 : move.move === 'right' ? 1 : 0
  const x = width / 2 + side * Math.min(width * 0.34, unit * 19)
  const y = side
    ? height * 0.42
    : height * (tall ? 0.72 : input.ui.touch ? 0.66 : 0.83)
  const r = unit * 2.3
  const near = 1 - move.wait
  const color = move.held ? '#9ff5b4' : near > 0.7 ? '#ff5a3c' : '#ffc04a'
  c.save()
  c.globalAlpha = Math.min(1, near * 4)
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = 'rgba(10,5,5,0.72)'
  c.fill()
  c.lineWidth = unit * 0.2
  c.strokeStyle = color
  c.stroke()
  // The ring closes on the moment.
  if (!move.held) {
    c.beginPath()
    c.arc(x, y, r * (1 + move.wait * 1.5), 0, Math.PI * 2)
    c.lineWidth = unit * 0.13
    c.stroke()
  }
  c.translate(x, y)
  c.rotate(ARROWS[move.move])
  c.beginPath()
  c.moveTo(-r * 0.5, -r * 0.18)
  c.lineTo(r * 0.02, -r * 0.18)
  c.lineTo(r * 0.02, -r * 0.5)
  c.lineTo(r * 0.62, 0)
  c.lineTo(r * 0.02, r * 0.5)
  c.lineTo(r * 0.02, r * 0.18)
  c.lineTo(-r * 0.5, r * 0.18)
  c.closePath()
  c.fillStyle = color
  c.fill()
  c.restore()
  c.save()
  c.globalAlpha = Math.min(1, near * 4)
  outlined(
    c,
    move.held ? 'Stay there' : MOVE_WORDS[move.move],
    x,
    y - r * 1.55,
    unit * 1.5,
    color,
    'center',
    TEXT,
    '700',
  )
  if (move.key && !move.held)
    outlined(
      c,
      `Hold ${move.key}`,
      x,
      y + r * 1.45,
      unit * 0.95,
      CREAM,
      'center',
      TEXT,
      '700',
    )
  c.restore()
}

function drawBreath(c: Ctx, button: UiButton, hud: NamHud, time: number) {
  const { x, y, w, h } = button
  const cx = x + w / 2
  const cy = y + h * 0.42
  const r = w * 0.33
  const lit = hud.ready || hud.breathing
  const swell = lit && !hud.still ? 1 + 0.05 * Math.sin(time * 2.4) : 1
  c.save()
  c.beginPath()
  c.arc(cx, cy, r * 1.16 * swell, 0, Math.PI * 2)
  c.fillStyle = 'rgba(10,6,6,0.7)'
  c.fill()
  c.lineWidth = w * 0.04
  c.strokeStyle = lit ? '#ffe2a0' : 'rgba(242,192,99,0.5)'
  if (lit) {
    c.shadowColor = 'rgba(255,214,130,0.9)'
    c.shadowBlur = w * 0.18
  }
  c.stroke()
  c.shadowBlur = 0
  c.beginPath()
  c.arc(cx, cy, r * swell, 0, Math.PI * 2)
  c.clip()
  const level = Math.min(1, hud.grandeur)
  const fill = c.createLinearGradient(0, cy - r, 0, cy + r)
  fill.addColorStop(0, '#fff2cc')
  fill.addColorStop(1, '#c9812a')
  c.fillStyle = fill
  c.fillRect(cx - r * 1.2, cy + r * 1.1 - r * 2.2 * level, r * 2.4, r * 2.4)
  c.fillStyle = 'rgba(255,255,255,0.45)'
  c.fillRect(cx - r * 1.2, cy - 0.75, r * 2.4, 1.5)
  c.restore()
  say(c, 'Breathe', cx, y + h * 0.92, w * (lit ? 0.17 : 0.14), {
    align: 'center',
    weight: '700',
    color: lit ? '#ffe9b8' : SOFT,
    width: w,
  })
}

/**
 * Where each is hung, across and down. The exit sign is over the one in the
 * hall, however wide the screen is, and becomes the moon.
 */
const LAMPS: Record<Lamp, { x: number; y: number; r: number; color: string }> =
  {
    standby: { x: 0.24, y: 0.36, r: 0.35, color: '#ff4a36' },
    exit: { x: 0.304, y: 0.272, r: 1.3, color: '#5dff9b' },
    moon: { x: 0.304, y: 0.272, r: 1.3, color: '#e6f0ff' },
    road: { x: 0.57, y: 0.52, r: 0.5, color: '#ff9a3c' },
    bulb: { x: 0.66, y: 0.36, r: 0.5, color: '#ffe2ae' },
  }

function drawLamp(c: Ctx, input: NamPaint) {
  const { lamp, layout, time, hud } = input
  if (!lamp) return
  const { width, height, unit } = layout
  const { color, ...at } = LAMPS[lamp]
  const aside = (at.x - 0.5) * height * 1.78
  const most = width * 0.3
  const x = width / 2 + Math.max(-most, Math.min(most, aside))
  const y = at.y * height
  const r = at.r * unit
  c.save()
  if (lamp === 'road' && !hud?.still)
    c.globalAlpha = 0.8 + 0.2 * Math.sin(time * 11) * Math.sin(time * 27)
  const wide = unit * 7
  const glow = c.createRadialGradient(x, y, r * 0.5, x, y, wide)
  glow.addColorStop(0, `${color}88`)
  glow.addColorStop(0.3, `${color}2a`)
  glow.addColorStop(1, `${color}00`)
  c.fillStyle = glow
  c.fillRect(x - wide, y - wide, wide * 2, wide * 2)
  if (lamp === 'bulb') {
    c.fillStyle = 'rgba(120,96,66,0.7)'
    c.fillRect(x - unit * 0.07, y + r, unit * 0.14, height * 0.34)
  }
  c.fillStyle = color
  if (lamp === 'exit')
    say(c, 'EXIT', x, y, unit * 1.3, { align: 'center', weight: '700', color })
  else {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

/** What an act needs to be seen, and a scene between two of them does not. */
function drawStanding(c: Ctx, input: NamPaint, hud: NamHud) {
  const { layout } = input
  const { width, height, unit, tall, buttons } = layout
  const edge = Math.max(10, unit)
  const pause = buttons.find((button) => button.id === 'pause')!
  outlined(
    c,
    hud.score.toLocaleString('en-US'),
    edge,
    edge + unit * 1.1,
    unit * 2.3,
    gold(c, edge, unit * 2.2),
    'left',
  )
  if (hud.multiplier > 1 || hud.combo > 1)
    outlined(
      c,
      `${hud.multiplier}×   ${hud.combo} in a row${hud.step ? '   ' + '✦'.repeat(hud.step) : ''}`,
      edge,
      edge + unit * 3.2,
      unit * 1.1,
      hud.breathing ? '#ffe9b8' : CREAM,
      'left',
      TEXT,
      '700',
    )

  const wide = Math.min(unit * 14, width * 0.3)
  const right = pause.x - unit * 0.8
  const meter = (
    y: number,
    level: number,
    tones: readonly [string, string, string],
    words: string,
    worried: boolean,
  ) => {
    const g = c.createLinearGradient(right - wide, 0, right, 0)
    tones.forEach((tone, i) => g.addColorStop(i / 2, tone))
    bar(c, { x: right - wide, y, w: wide, h: unit * 0.7 }, level, g)
    c.save()
    if (worried && !hud.still)
      c.globalAlpha = 0.72 + 0.28 * Math.sin(input.time * 5)
    outlined(
      c,
      words,
      right,
      y + unit * 1.45,
      unit * 0.95,
      worried ? '#ffb08a' : CREAM,
      'right',
      TEXT,
      '700',
    )
    c.restore()
  }
  const { orchestra, noise, nerve } = hud
  meter(
    pause.y + unit * 0.1,
    orchestra,
    ['#6d2a24', '#c9812a', '#ffe9b8'],
    orchestra < UNSURE
      ? 'The orchestra is losing you'
      : orchestra < 0.55
        ? 'The orchestra is unsure'
        : orchestra < 0.9
          ? 'The orchestra is with you'
          : 'The orchestra adores you',
    orchestra < UNSURE,
  )
  const second = pause.y + unit * 2.5
  if (noise === null)
    meter(
      second,
      nerve,
      ['#2c3f4a', '#5f8c94', '#d9f2ea'],
      nerve < 0.25
        ? 'Shaking'
        : nerve < 0.5
          ? 'Holding on'
          : nerve < 0.8
            ? 'Steady'
            : 'Steady as steel',
      false,
    )
  else
    meter(
      second,
      noise,
      ['#4f8f5c', '#d9a53a', '#ff4a2c'],
      noise < 0.35
        ? hud.listening
          ? 'Noise: your room counts too'
          : 'Noise: hardly any'
        : noise < 0.75
          ? 'Noise: too much'
          : 'Noise: they can hear you',
      noise >= 0.75,
    )
  c.fillStyle = 'rgba(255,240,215,0.2)'
  c.fillRect(right - wide, pause.y - 3, wide, 2)
  c.fillStyle = CREAM
  c.fillRect(
    right - wide,
    pause.y - 3,
    wide * Math.min(1, Math.max(0, hud.progress)),
    2,
  )

  const breath = buttons.find((button) => button.id === 'breathe')
  if (breath) drawBreath(c, breath, hud, input.time)
  drawMove(c, hud, input)

  if (hud.hintFade > 0.01) {
    c.save()
    c.globalAlpha = hud.hintFade
    for (const hint of hud.hints) {
      const size = unit * 1.5
      if (hint.key) {
        plate(
          c,
          {
            x: hint.x - size * 0.85,
            y: hint.y - size * 0.75,
            w: size * 1.7 * Math.max(1, hint.key.length * 0.42),
            h: size * 1.5,
          },
          size * 0.24,
        )
        c.fillStyle = 'rgba(12,7,8,0.86)'
        c.fill()
        c.lineWidth = 1.4
        c.strokeStyle = GOLD
        c.stroke()
        say(
          c,
          hint.key,
          hint.x -
            size * 0.85 +
            size * 0.85 * Math.max(1, hint.key.length * 0.42),
          hint.y,
          size * 0.8,
          { align: 'center', weight: '700' },
        )
      } else
        outlined(
          c,
          hint.name,
          hint.x,
          hint.y,
          size * 0.75,
          CREAM,
          'center',
          TEXT,
          '700',
        )
    }
    c.restore()
  }

  for (const pop of hud.pops) {
    const life = pop.age / 0.8
    if (life >= 1) continue
    c.save()
    c.globalAlpha = Math.min(1, (1 - life) * 2.2)
    outlined(
      c,
      pop.text,
      pop.x,
      pop.y - life * unit * 2,
      unit *
        (pop.tone === 'perfect' ? 1.5 : 1.25) *
        (1 + 0.4 * Math.exp(-pop.age * 18)),
      pop.tone === 'miss'
        ? '#b9aaa6'
        : pop.tone === 'gold'
          ? '#ffe08a'
          : pop.tone === 'perfect'
            ? '#fffaf0'
            : pop.color,
      'center',
    )
    c.restore()
  }

  if (hud.elapsed < 4) {
    c.save()
    c.globalAlpha =
      Math.min(1, hud.elapsed * 2) *
      Math.min(1, Math.max(0, (4 - hud.elapsed) * 1.4))
    const y = height * (tall ? 0.2 : 0.17)
    const size = marquee(
      c,
      hud.title,
      width / 2,
      y,
      unit * (tall ? 2.6 : 3.2),
      width * 0.8,
    )
    outlined(
      c,
      hud.place,
      width / 2,
      y + size * 1.05,
      unit * 1.15,
      CREAM,
      'center',
      TEXT,
      '700',
    )
    outlined(
      c,
      hud.credit,
      width / 2,
      y + size * 1.05 + unit * 1.6,
      unit * 0.95,
      SOFT,
      'center',
      TEXT,
    )
    c.restore()
  }
}

function drawHud(c: Ctx, input: NamPaint) {
  const { hud, layout, ui } = input
  if (!hud) return
  const { width, height, unit, tall, buttons } = layout
  if (!ui.between) drawStanding(c, input, hud)
  if (hud.asked)
    outlined(
      c,
      'Once more',
      width / 2,
      height * 0.24,
      unit * 2,
      '#ffe9b8',
      'center',
    )
  if (hud.caption) {
    const { who, text, age, loud } = hud.caption
    const name = SPEAKER_NAMES[who]
    const pads = ui.touch ? buttons.find((b) => b.id === 'body:right') : null
    // Beside the pads on a phone held sideways, above them on one held up.
    const from = pads && !tall ? pads.x + pads.w : 0
    const middle = (from + width) / 2
    const size = unit * (text.length > 48 && tall ? 1.2 : loud ? 1.6 : 1.32)
    const y =
      (pads && tall ? pads.y : height) - unit * (pads && tall ? 2.2 : 2.6)
    c.save()
    c.globalAlpha = Math.min(1, age * 8)
    c.font = `700 ${unit * 0.98}px ${TEXT}`
    const before = c.measureText(name).width + unit * 1.8
    c.font = `700 ${size}px ${TEXT}`
    const long = Math.min(
      (width - from) * 0.94,
      c.measureText(text).width + before + unit,
    )
    // Too long for a phone held up: it goes on another line.
    const rows = wrap(c, text, long - before - unit * 0.5)
    const top = y - (rows.length - 1) * size * 1.25
    plate(
      c,
      {
        x: middle - long / 2,
        y: top - size * 0.95,
        w: long,
        h: y - top + size * 1.9,
      },
      unit * 0.3,
    )
    c.fillStyle = 'rgba(6,5,6,0.74)'
    c.fill()
    const left = middle - long / 2 + unit * 0.9
    say(c, name, left, top, unit * 0.98, { color: GOLD, weight: '700' })
    rows.forEach((row, i) =>
      say(c, row, middle - long / 2 + before, top + i * size * 1.25, size, {
        weight: '700',
        color: loud ? '#fff6e2' : CREAM,
        width: long - before - unit * 0.5,
      }),
    )
    c.restore()
  }
  if (hud.thought) {
    const { who, text, age } = hud.thought
    const y = height * (tall ? 0.3 : 0.27)
    c.save()
    c.globalAlpha =
      Math.min(1, age * 1.6) *
      Math.min(1, Math.max(0, (4.2 - age) * 1.2)) *
      0.95
    c.font = `italic 400 ${unit * 1.5}px Georgia, serif`
    outlined(
      c,
      text,
      width / 2,
      y,
      Math.min(unit * 1.4, (width * 0.9) / (text.length * 0.46)),
      '#ffeccb',
      'center',
      'Georgia, "Times New Roman", serif',
      'italic 400',
    )
    say(c, SPEAKER_NAMES[who], width / 2, y - unit * 1.7, unit * 0.86, {
      align: 'center',
      color: GOLD,
      weight: '700',
    })
    c.restore()
  }
  if (hud.count > 0)
    marquee(c, String(hud.count), width / 2, height * 0.42, unit * 6, width)
}

const INK = '#241a14'
/** The name over the page. Kind words from a friend are not in any paper. */
function masthead(friends: boolean, by: string): [string, string] {
  if (friends) return ['Heard in the lobby', by]
  const [paper = '', where = ''] = by.split(', ')
  return [paper, where && where[0]!.toUpperCase() + where.slice(1)]
}

/** The morning paper: its picture, and its words in real type. */
function drawPage(
  c: Ctx,
  rect: Rect,
  stars: number,
  friends: boolean,
  [quote, by]: readonly [string, string],
  unit: number,
) {
  const { x, y, w, h } = rect
  if (h < unit * 6) return
  const cx = x + w / 2
  const pad = unit * 0.9
  const wide = w - pad * 2
  c.save()
  c.translate(cx, y + h / 2)
  c.rotate(-0.008)
  c.translate(-cx, -y - h / 2)
  c.shadowColor = 'rgba(0,0,0,0.6)'
  c.shadowBlur = unit
  c.fillStyle = '#e6dcc6'
  c.fillRect(x, y, w, h)
  c.shadowBlur = 0
  const sheet = newsSheet()
  if (sheet) fillWith(c, sheet, rect)
  const [paper, where] = masthead(friends, by)
  let top = y + pad + unit * 0.6
  say(c, paper, cx, top, unit * 1.75, {
    family: DISPLAY,
    align: 'center',
    color: INK,
    width: wide,
  })
  top += unit * 1.35
  c.fillStyle = INK
  c.fillRect(x + pad, top, wide, Math.max(1.5, unit * 0.12))
  c.fillRect(x + pad, top + unit * 0.24, wide, 1)
  top += unit * 0.7
  const size = fit(c, quote, TEXT, unit * 1.35, wide * 2.7, '700')
  const lines = wrap(c, quote, wide).length
  const words = lines * size * 1.2 + (where ? unit * 1.5 : unit * 0.3)
  const room = y + h - pad - top - words - unit * 0.7
  const image = newsPicture(stars)
  if (image && room > unit * 3.4) {
    const high = Math.min(room, wide * 0.72)
    const frame = { x: x + pad, y: top, w: wide, h: high }
    c.save()
    c.globalCompositeOperation = 'multiply'
    fillWith(c, image, frame)
    c.restore()
    c.lineWidth = 1
    c.strokeStyle = INK
    c.strokeRect(frame.x, frame.y, frame.w, frame.h)
    top += high + unit * 0.7
  } else top += Math.max(0, room * 0.4)
  paragraph(c, quote, cx, top, size, wide, {
    align: 'center',
    color: INK,
    weight: '700',
    leading: 1.2,
    lines: 5,
  })
  if (where)
    say(c, where, cx, top + words - unit * 0.6, unit * 0.86, {
      align: 'center',
      color: '#5c4636',
      width: wide,
    })
  c.restore()
}

function drawResults(c: Ctx, input: NamPaint) {
  const { layout, results } = input
  if (!results) return
  const { unit, tall } = layout
  const all = layout.detail!
  const { result, age } = results
  const named = results.whole || result.ending === 'curtain'
  const help = results.whole ? unit * 3.6 : 0
  const top = unit * (named ? 18.2 : 14.4)
  const page: Rect = tall
    ? {
        x: all.x,
        y: all.y + top,
        w: all.w,
        h: all.h - top - help,
      }
    : { x: all.x, y: all.y, w: all.w * 0.44, h: all.h }
  const d: Rect = tall
    ? all
    : { ...all, x: page.x + page.w + unit * 1.6, w: all.w * 0.56 - unit * 1.6 }
  const cx = d.x + d.w / 2
  const tallest = unit * (results.whole ? 21.2 : named ? 17.2 : 13.5)
  let y = d.y + unit * 0.9 + (tall ? 0 : Math.max(0, (d.h - tallest) * 0.4))
  say(c, results.title, cx, y, unit * 1.1, {
    align: 'center',
    color: SOFT,
    width: d.w,
  })
  if (named) {
    y += unit * 1.95
    say(c, ENDING_NAMES[result.ending], cx, y, unit * 1.6, {
      family: DISPLAY,
      align: 'center',
      color: GOLD,
      width: d.w,
    })
    y += unit * 1.6
    say(
      c,
      `Ending ${results.endings} of ${ENDINGS.length} found`,
      cx,
      y,
      unit * 0.8,
      { align: 'center', color: SOFT, width: d.w },
    )
  }
  y += unit * 2.7
  const r = unit * 1.6
  for (let i = 0; i < 5; i++) {
    const born = Math.min(1, Math.max(0, (age - 0.35 - i * 0.28) / 0.3))
    const x = cx + (i - 2) * r * 2.35
    starPath(c, x, y, r)
    c.fillStyle = 'rgba(255,236,205,0.1)'
    c.fill()
    c.lineWidth = 1.2
    c.strokeStyle = 'rgba(242,192,99,0.4)'
    c.stroke()
    if (i >= result.stars || born <= 0) continue
    starPath(c, x, y, r * born * (1 + Math.sin(born * Math.PI) * 0.45))
    c.fillStyle = gold(c, y - r, r * 2)
    c.fill()
  }
  y += r + unit * 1.9
  const shown = Math.round(
    result.score * Math.min(1, Math.max(0, (age - 0.4) / 1.3)),
  )
  say(c, shown.toLocaleString('en-US'), cx, y, unit * 2.4, {
    align: 'center',
    weight: '700',
  })
  if (results.record && age > 1.8)
    say(c, 'His best night yet', cx, y + unit * 2, unit * 0.95, {
      align: 'center',
      color: GOLD,
    })
  y += unit * (results.record ? 3.8 : 2.6)
  const stats = [
    ['Accuracy', `${Math.round(result.accuracy * 100)}%`],
    ['Best run', String(result.bestCombo)],
    ['Got clear', String(result.clears)],
    ['Flinched', String(result.flinches)],
  ] as const
  const each = d.w / 4
  stats.forEach(([name, value], i) => {
    const x = d.x + each * (i + 0.5)
    say(c, value, x, y, unit * 1.3, { align: 'center', weight: '700' })
    say(c, name, x, y + unit * 1.3, unit * 0.82, {
      align: 'center',
      color: SOFT,
      width: each * 0.94,
    })
  })
  const friends = result.stars < 2 && result.ending !== 'curtain'
  drawPage(c, page, result.stars, friends, results.review, unit)
  if (results.whole)
    paragraph(
      c,
      HELP_LINE,
      cx,
      tall ? page.y + page.h + unit * 0.8 : y + unit * 3.4,
      unit * 0.82,
      d.w * 0.94,
      { align: 'center', lines: 4 },
    )
}

function drawStakes(c: Ctx, input: NamPaint) {
  const { layout, ui } = input
  const { unit, buttons, tall } = layout
  const p = layout.panel!
  const d = layout.detail!
  const back = buttons[0]!
  marquee(
    c,
    'How it goes',
    p.x + p.w / 2,
    back.y + back.h / 2,
    unit * 2.2,
    p.w - back.w * 2 - unit * 3,
  )
  CHOICES.forEach(({ id, name, options }, i) => {
    const first = buttons.find((b) => b.id === `${id}:${options[0][0]}`)!
    const top = d.y + i * d.h
    if (tall) say(c, name, d.x, top + unit * 0.6, unit * 1.02, { width: d.w })
    else
      say(c, name, d.x, first.y + first.h / 2, unit * 1.05, {
        width: first.x - d.x - unit * 0.6,
      })
    paragraph(
      c,
      choiceWords(ui, id),
      first.x,
      first.y + first.h + unit * 0.95,
      unit * 0.88,
      d.x + d.w - first.x,
      { color: SOFT, lines: tall ? 3 : 2 },
    )
  })
}

const STOPPED: Record<StopReason, readonly [string, string]> = {
  noise: [
    'They heard that',
    'Ring only what is written, right on time. Otherwise, not a sound.',
  ],
  orchestra: [
    'The orchestra stopped',
    'They stay with you for as long as you play what is written.',
  ],
}
function drawStopped(c: Ctx, input: NamPaint) {
  const { layout, stopped } = input
  if (!stopped) return
  const { unit } = layout
  const p = layout.panel!
  const cx = p.x + p.w / 2
  const [title, words] = STOPPED[stopped.why]
  say(c, stopped.title, cx, p.y + unit * 1.7, unit * 0.95, {
    align: 'center',
    color: SOFT,
    width: p.w - unit * 3,
  })
  marquee(c, title, cx, p.y + unit * 3.9, unit * 2.3, p.w - unit * 3)
  paragraph(c, words, cx, p.y + unit * 6.4, unit * 1, p.w - unit * 4, {
    align: 'center',
    color: CREAM,
    lines: 2,
  })
}

/** The small picture beside a line of the programme. */
const buttonPicture = (id: string) => {
  const movement = MOVEMENTS[Number(id.split(':')[1])]
  return movement ? actPicture(movement.id) : programmeCover()
}

export function paintNam(c: Ctx, input: NamPaint) {
  const { layout, ui } = input
  const { width, height, unit } = layout
  c.clearRect(0, 0, width, height)
  c.save()
  const { screen } = ui
  const live = screen === 'play' || screen === 'stopped'
  if (live || screen === 'results') drawLamp(c, input)
  if (live) drawHud(c, input)
  if (screen === 'stopped') {
    panel(c, layout.panel!, unit)
    drawStopped(c, input)
  } else if (!live) {
    if (ui.screen !== 'title' && ui.screen !== 'loading') {
      c.fillStyle = 'rgba(5,3,4,0.5)'
      c.fillRect(0, 0, width, height)
    }
    if (layout.panel) panel(c, layout.panel, unit)
    if (ui.screen === 'title') drawTitle(c, input)
    else if (ui.screen === 'loading') {
      c.fillStyle = '#070405'
      c.fillRect(0, 0, width, height)
      drawTitle(c, input)
      if (!titlePicture(layout.tall))
        instrumentMark(
          c,
          'triangle',
          width / 2,
          height * 0.5,
          unit * 3,
          gold(c, height * 0.5 - unit * 3, unit * 6),
        )
      const w = Math.min(width * 0.7, unit * 22)
      bar(
        c,
        { x: (width - w) / 2, y: height - unit * 4.6, w, h: unit * 0.8 },
        input.progress,
      )
      say(
        c,
        input.failure || input.loading,
        width / 2,
        height - unit * 2.6,
        unit * 1.05,
        { align: 'center', width: width * 0.88 },
      )
    } else if (ui.screen === 'note') drawNote(c, input)
    else if (ui.screen === 'programme') drawProgramme(c, input)
    else if (ui.screen === 'album') drawAlbum(c, input)
    else if (ui.screen === 'sound') drawSound(c, input)
    else if (ui.screen === 'stakes') drawStakes(c, input)
    else if (ui.screen === 'paused') {
      const p = layout.panel!
      marquee(
        c,
        'A breath',
        p.x + p.w / 2,
        p.y + unit * 2.8,
        unit * 2.5,
        p.w - unit * 3,
      )
      say(c, 'The hall will wait.', p.x + p.w / 2, p.y + unit * 5, unit, {
        align: 'center',
        color: SOFT,
        width: p.w - unit * 3,
      })
    } else if (ui.screen === 'results') drawResults(c, input)
  }
  for (const button of layout.buttons)
    if (button.kind !== 'gauge')
      drawButton(c, button, { ...input, coverOf: buttonPicture })
  c.restore()
}
