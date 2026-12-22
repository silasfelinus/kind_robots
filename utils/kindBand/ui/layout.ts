// What is on screen in every menu and during play: which buttons exist and
// where. Pure arithmetic on a width and height, so the painter, the invisible
// real buttons laid over it (for keyboards and screen readers) and the tests
// all agree.
import { HERO_INSTRUMENTS, HERO_INSTRUMENT_IDS } from '../hero/instruments'
import type { HeroInstrumentId, HeroLevel } from '../hero/instruments'
import { setlistFor } from '../hero/songs'

export const RECORDING_ID = 'recording'
export const SPEEDS = [0.5, 0.75, 1] as const

export type Screen =
  | 'loading'
  | 'title'
  | 'setlist'
  | 'recording'
  | 'settings'
  | 'timing'
  | 'play'
  | 'paused'
  | 'results'

export type Rect = { x: number; y: number; w: number; h: number }

export type UiButton = Rect & {
  id: string
  label: string
  /** Read aloud when the painted label is not enough. */
  aria?: string
  kind:
    'primary' | 'plain' | 'choice' | 'song' | 'instrument' | 'icon' | 'gauge'
  active?: boolean
  disabled?: boolean
  detail?: string
}

export type SettingsView = {
  music: number
  instrument: number
  crowd: number
  /** Anyone who speaks. */
  voice: number
  nudge: number
  still: boolean
  picture: 'auto' | 'high' | 'medium' | 'low'
}

export type RecordingView = {
  name: string
  state: 'empty' | 'listening' | 'ready' | 'failed'
  progress: number
  message: string
  bpm: number
  nudge: number
  auditioning: boolean
}

export type UiState = {
  screen: Screen
  /** Where Settings goes back to. */
  from: Screen
  instrument: HeroInstrumentId
  songId: string
  level: HeroLevel
  speed: number
  settings: SettingsView
  recording: RecordingView
  best: Record<string, { stars: number; score: number }>
  grandeurReady: boolean
  /** Which page of the setlist shows; -1 finds the chosen song's own. */
  page: number
}

export type UiLayout = {
  width: number
  height: number
  /** Stacked for a phone held upright. */
  tall: boolean
  /** Size of one unit of type and spacing. */
  unit: number
  panel: Rect | null
  /** Where the chosen song is described. */
  detail: Rect | null
  buttons: UiButton[]
  /** The setlist page on show, when it runs to more than one. */
  page: number
}

export const bestKey = (songId: string, instrument: string, level: string) =>
  `${songId}:${instrument}:${level}`

const inset = (rect: Rect, by: number): Rect => ({
  x: rect.x + by,
  y: rect.y + by,
  w: rect.w - by * 2,
  h: rect.h - by * 2,
})

function row(rect: Rect, count: number, gap: number): Rect[] {
  const w = (rect.w - gap * (count - 1)) / count
  return Array.from({ length: count }, (_, i) => ({
    x: rect.x + i * (w + gap),
    y: rect.y,
    w,
    h: rect.h,
  }))
}

const centred = (
  width: number,
  height: number,
  w: number,
  h: number,
): Rect => ({
  x: (width - w) / 2,
  y: (height - h) / 2,
  w,
  h,
})

export function uiLayout(
  state: UiState,
  width: number,
  height: number,
): UiLayout {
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
  const layout: UiLayout = {
    width,
    height,
    tall,
    unit,
    panel: null,
    detail: null,
    buttons: [],
    page: 0,
  }
  const add = (button: UiButton) => layout.buttons.push(button)
  const edge = Math.max(10, unit)

  if (state.screen === 'title') {
    const w = Math.min(width * 0.86, unit * 24)
    const h = Math.max(48, unit * 3.6)
    const x = (width - w) / 2
    const low = Math.max(48, unit * 3.4)
    const nam = state.instrument === 'triangle'
    const y =
      height - edge * 1.6 - h - low - gap - (nam ? Math.max(40, low) + gap : 0)
    if (nam)
      add({
        id: 'visit:nam',
        label: 'Nam Edition',
        aria: 'Triangle Hero: Nam Edition, one night at Carnegie Hall',
        kind: 'plain',
        x,
        y: y + h + gap,
        w,
        h: Math.max(40, low),
      })
    const foot = height - edge * 1.6 - low
    add({
      id: 'to-setlist',
      label: 'Take the stage',
      kind: 'primary',
      x,
      y,
      w,
      h,
    })
    // The heroes themselves, then the settings.
    const ready = HERO_INSTRUMENT_IDS.filter((id) => HERO_INSTRUMENTS[id].ready)
    const dial = low
    row({ x, y: foot, w: w - dial - gap, h: low }, ready.length, gap).forEach(
      (rect, i) => {
        const instrument = HERO_INSTRUMENTS[ready[i]!]
        add({
          ...rect,
          id: `instrument:${instrument.id}`,
          label: instrument.label,
          aria: instrument.game,
          kind: 'instrument',
          active: state.instrument === instrument.id,
        })
      },
    )
    add({
      id: 'to-settings',
      label: 'Settings',
      kind: 'icon',
      x: x + w - dial,
      y: foot,
      w: dial,
      h: low,
    })
  } else if (state.screen === 'setlist') {
    const panel = centred(
      width,
      height,
      Math.min(width - edge * 2, unit * 58),
      Math.min(height - edge * 2, unit * (tall ? 47 : 33)),
    )
    layout.panel = panel
    const inner = inset(panel, unit * (tall ? 0.9 : 1.3))
    const head = tap
    add({
      id: 'to-title',
      label: 'Back',
      aria: 'Back to the title',
      kind: 'icon',
      x: inner.x,
      y: inner.y,
      w: tap,
      h: head,
    })
    add({
      id: 'to-settings',
      label: 'Settings',
      kind: 'icon',
      x: inner.x + inner.w - tap,
      y: inner.y,
      w: tap,
      h: head,
    })
    const instruments = row(
      {
        x: inner.x,
        y: inner.y + head + gap,
        w: inner.w,
        h: unit * (tall ? 4.4 : 4.2),
      },
      4,
      gap,
    )
    HERO_INSTRUMENT_IDS.forEach((id, i) => {
      const instrument = HERO_INSTRUMENTS[id]
      add({
        ...instruments[i]!,
        id: `instrument:${id}`,
        label: instrument.label,
        detail: instrument.ready ? '' : 'In rehearsal',
        aria: instrument.ready
          ? `Play the ${instrument.label.toLowerCase()}`
          : `${instrument.game}, in rehearsal`,
        kind: 'instrument',
        active: state.instrument === id,
        disabled: !instrument.ready,
      })
    })
    const top = instruments[0]!.y + instruments[0]!.h + gap * 1.4
    const bottom = inner.y + inner.h
    const songs = [
      ...setlistFor(state.instrument).map((song) => ({
        id: song.id,
        title: song.title,
      })),
      { id: RECORDING_ID, title: 'Bring your own recording' },
    ]
    const recording = state.songId === RECORDING_ID
    const choices = tap * 0.92
    const start = Math.max(46, unit * 3.4)
    let list: Rect
    let controls: Rect
    if (tall) {
      const need = choices * 2 + start + gap * 2.4
      const rest = bottom - top - need
      const detail = Math.min(unit * 6.2, rest * 0.3)
      list = { x: inner.x, y: top, w: inner.w, h: rest - detail - gap }
      layout.detail = {
        x: inner.x,
        y: top + list.h + gap * 0.6,
        w: inner.w,
        h: detail,
      }
      controls = { x: inner.x, y: bottom - need, w: inner.w, h: need }
    } else {
      const left = inner.w * 0.5
      list = { x: inner.x, y: top, w: left - gap, h: bottom - top }
      const x = inner.x + left + gap
      const w = inner.w - left - gap
      const need = choices * 2 + start + gap * 2.6
      controls = { x, y: bottom - need, w, h: need }
      layout.detail = { x, y: top, w, h: bottom - top - need - gap }
    }
    const between = gap * 0.55
    const least = tall ? 36 : 30
    const fits = Math.max(3, Math.floor((list.h + between) / (least + between)))
    const paged = songs.length > fits
    const size = paged ? fits - 1 : songs.length
    const pages = Math.ceil(songs.length / size)
    const chosen = songs.findIndex((song) => song.id === state.songId)
    layout.page = paged
      ? state.page < 0
        ? Math.floor(Math.max(0, chosen) / size)
        : state.page % pages
      : 0
    const rows = paged ? fits : songs.length
    const each = (list.h - between * (rows - 1)) / rows
    if (paged)
      add({
        id: 'more-songs',
        label: `More songs (${layout.page + 1} of ${pages})`,
        aria: `More songs, page ${layout.page + 1} of ${pages}`,
        kind: 'plain',
        x: list.x,
        y: list.y + (rows - 1) * (each + between),
        w: list.w,
        h: each,
      })
    songs
      .slice(layout.page * size, (layout.page + 1) * size)
      .forEach((song, i) => {
        const best = state.best[bestKey(song.id, state.instrument, state.level)]
        add({
          id: `song:${song.id}`,
          label: song.title,
          detail: best ? '★'.repeat(best.stars) : '',
          aria: `${song.title}${best ? `, best ${best.stars} stars` : ''}`,
          kind: 'song',
          active: state.songId === song.id,
          x: list.x,
          y: list.y + i * (each + between),
          w: list.w,
          h: each,
        })
      })
    row({ ...controls, h: choices }, 3, gap).forEach((rect, i) => {
      const level = (['easy', 'medium', 'hard'] as const)[i]!
      add({
        ...rect,
        id: `level:${level}`,
        label: ['Easy', 'Medium', 'Hard'][i]!,
        aria: [
          'Easy: one lane, play anywhere',
          'Medium: two lanes',
          'Hard: all three lanes',
        ][i]!,
        kind: 'choice',
        active: state.level === level,
      })
    })
    row(
      { ...controls, y: controls.y + choices + gap, h: choices },
      3,
      gap,
    ).forEach((rect, i) => {
      const speed = SPEEDS[i]!
      add({
        ...rect,
        id: `speed:${speed}`,
        label: ['Half speed', 'Three quarter', 'Full speed'][i]!,
        kind: 'choice',
        active: recording ? speed === 1 : state.speed === speed,
        disabled: recording && speed !== 1,
      })
    })
    add({
      id: recording ? 'to-recording' : 'start',
      label: recording ? 'Choose your song' : 'Raise the curtain',
      kind: 'primary',
      x: controls.x,
      y: bottom - start,
      w: controls.w,
      h: start,
    })
  } else if (state.screen === 'recording') {
    const panel = centred(
      width,
      height,
      Math.min(width - edge * 2, unit * 38),
      Math.min(height - edge * 2, unit * (tall ? 38 : 31)),
    )
    layout.panel = panel
    const inner = inset(panel, unit * 1.3)
    add({
      id: 'to-setlist',
      label: 'Back',
      aria: 'Back to the setlist',
      kind: 'icon',
      x: inner.x,
      y: inner.y,
      w: tap,
      h: tap,
    })
    const { recording } = state
    const start = Math.max(46, unit * 3.4)
    const bottom = inner.y + inner.h
    if (recording.state === 'ready') {
      const lines = [
        [
          { id: 'beats:half', label: 'Half the beats' },
          { id: 'beats:double', label: 'Twice the beats' },
          { id: 'beats:shift', label: 'One beat later' },
        ],
        [
          {
            id: 'nudge:-10',
            label: 'Earlier',
            aria: 'Your part ten milliseconds earlier',
          },
          { id: 'audition', label: recording.auditioning ? 'Stop' : 'Hear it' },
          {
            id: 'nudge:10',
            label: 'Later',
            aria: 'Your part ten milliseconds later',
          },
        ],
      ]
      const block = lines.length * (tap + gap) + start + gap + tap
      lines.forEach((line, i) =>
        row(
          {
            x: inner.x,
            y: bottom - block + i * (tap + gap),
            w: inner.w,
            h: tap,
          },
          3,
          gap,
        ).forEach((rect, j) =>
          add({
            ...rect,
            kind: 'choice',
            ...line[j]!,
            active: line[j]!.id === 'audition' && recording.auditioning,
          }),
        ),
      )
      add({
        id: 'start',
        label: 'Raise the curtain',
        kind: 'primary',
        x: inner.x,
        y: bottom - start - tap - gap * 0.4,
        w: inner.w,
        h: start,
      })
      const [other, forget] = row(
        { x: inner.x, y: bottom - tap * 0.9, w: inner.w, h: tap * 0.9 },
        2,
        gap,
      )
      add({ ...other!, id: 'open-file', label: 'Another song', kind: 'plain' })
      add({
        ...forget!,
        id: 'forget-file',
        label: 'Forget this one',
        kind: 'plain',
      })
      layout.detail = {
        x: inner.x,
        y: inner.y + tap + gap,
        w: inner.w,
        h: bottom - block - inner.y - tap - gap * 2,
      }
    } else {
      layout.detail = {
        x: inner.x,
        y: inner.y + tap + gap,
        w: inner.w,
        h: inner.h - tap - start - gap * 3,
      }
      add({
        id: 'open-file',
        label:
          recording.state === 'listening'
            ? 'Listening'
            : 'Open a song from this device',
        kind: 'primary',
        disabled: recording.state === 'listening',
        x: inner.x,
        y: bottom - start,
        w: inner.w,
        h: start,
      })
    }
  } else if (state.screen === 'settings') {
    const rows = 6
    const line = Math.max(tap, unit * 2.7)
    const panel = centred(
      width,
      height,
      Math.min(width - edge * 2, unit * 36),
      Math.min(height - edge * 2, unit * 5 + tap + rows * (line + gap)),
    )
    layout.panel = panel
    const inner = inset(panel, unit * 1.3)
    add({
      id: 'close-settings',
      label: 'Back',
      kind: 'icon',
      x: inner.x,
      y: inner.y,
      w: tap,
      h: tap,
    })
    const top = inner.y + tap + gap * 1.6
    const step = Math.min(line + gap, (inner.y + inner.h - top) / rows)
    const { settings } = state
    const label = inner.w * 0.42
    const stepper = (
      i: number,
      name: string,
      id: string,
      down: string,
      up: string,
    ) => {
      const y = top + i * step
      add({
        id: `${id}:down`,
        label: '−',
        aria: `${name} ${down}`,
        kind: 'choice',
        x: inner.x + label,
        y,
        w: tap,
        h: step - gap,
      })
      add({
        id: `${id}:up`,
        label: '+',
        aria: `${name} ${up}`,
        kind: 'choice',
        x: inner.x + inner.w - tap,
        y,
        w: tap,
        h: step - gap,
      })
    }
    stepper(0, 'Orchestra', 'music', 'quieter', 'louder')
    stepper(1, 'Your instrument', 'instrument-level', 'quieter', 'louder')
    stepper(2, 'The house', 'crowd', 'quieter', 'louder')
    const wide = { x: inner.x + label, w: inner.w - label }
    row({ ...wide, y: top + 3 * step, h: step - gap }, 2, gap).forEach(
      (rect, i) =>
        add({
          ...rect,
          id: i ? 'still:on' : 'still:off',
          label: i ? 'Calm' : 'Full',
          aria: i ? 'Calm motion' : 'Full motion',
          kind: 'choice',
          active: settings.still === !!i,
        }),
    )
    row({ ...wide, y: top + 4 * step, h: step - gap }, 4, gap * 0.6).forEach(
      (rect, i) => {
        const picture = (['auto', 'high', 'medium', 'low'] as const)[i]!
        add({
          ...rect,
          id: `picture:${picture}`,
          label: ['Auto', 'High', 'Mid', 'Low'][i]!,
          aria: `Picture ${picture}`,
          kind: 'choice',
          active: settings.picture === picture,
        })
      },
    )
    add({
      ...wide,
      id: 'to-timing',
      label: `Set timing (${settings.nudge > 0 ? '+' : ''}${settings.nudge} ms)`,
      kind: 'plain',
      y: top + 5 * step,
      h: step - gap,
    })
  } else if (state.screen === 'timing') {
    const panel = centred(
      width,
      height,
      Math.min(width - edge * 2, unit * 34),
      Math.min(height - edge * 2, unit * 27),
    )
    layout.panel = panel
    const inner = inset(panel, unit * 1.3)
    add({
      id: 'close-timing',
      label: 'Back',
      kind: 'icon',
      x: inner.x,
      y: inner.y,
      w: tap,
      h: tap,
    })
    const bottom = inner.y + inner.h
    const start = unit * 7
    add({
      id: 'timing-tap',
      label: 'Tap on the click',
      kind: 'primary',
      x: inner.x,
      y: bottom - start,
      w: inner.w,
      h: start,
    })
    const adjust = row(
      { x: inner.x, y: bottom - start - gap - tap, w: inner.w, h: tap },
      3,
      gap,
    )
    add({ ...adjust[0]!, id: 'timing:-10', label: '−10 ms', kind: 'choice' })
    add({ ...adjust[1]!, id: 'timing:0', label: 'Reset', kind: 'choice' })
    add({ ...adjust[2]!, id: 'timing:10', label: '+10 ms', kind: 'choice' })
    layout.detail = {
      x: inner.x,
      y: inner.y + tap + gap,
      w: inner.w,
      h: bottom - start - tap - gap * 3 - inner.y - tap,
    }
  } else if (state.screen === 'play') {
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
    const gauge = unit * (tall ? 6.2 : 7.4)
    add({
      id: 'unleash',
      label: 'Grandeur',
      aria: state.grandeurReady
        ? 'Unleash Grandeur'
        : 'Grandeur, still filling',
      kind: 'gauge',
      disabled: !state.grandeurReady,
      x: edge,
      y: tall ? unit * 9.5 : height - edge - gauge * 0.98,
      w: gauge,
      h: gauge * 0.98,
    })
  } else if (state.screen === 'paused') {
    const h = Math.max(46, unit * 3.2)
    const panel = centred(
      width,
      height,
      Math.min(width - edge * 2, unit * 26),
      unit * 8 + (h + gap) * 4,
    )
    layout.panel = panel
    const inner = inset(panel, unit * 1.5)
    ;(
      [
        ['resume', 'Resume', 'primary'],
        ['restart', 'From the top', 'plain'],
        ['to-settings', 'Settings', 'plain'],
        ['quit', 'Leave the stage', 'plain'],
      ] as const
    ).forEach(([id, label, kind], i) =>
      add({
        id,
        label,
        kind,
        x: inner.x,
        y: inner.y + inner.h - (4 - i) * (h + gap) + gap,
        w: inner.w,
        h,
      }),
    )
  } else if (state.screen === 'results') {
    const panel = centred(
      width,
      height,
      Math.min(width - edge * 2, unit * (tall ? 30 : 46)),
      Math.min(height - edge * 2, unit * (tall ? 34 : 31)),
    )
    layout.panel = panel
    const inner = inset(panel, unit * 1.4)
    const h = Math.max(46, unit * 3.2)
    const [again, list] = row(
      { x: inner.x, y: inner.y + inner.h - h, w: inner.w, h },
      2,
      gap,
    )
    add({ ...again!, id: 'restart', label: 'Encore', kind: 'primary' })
    add({ ...list!, id: 'to-setlist', label: 'Setlist', kind: 'plain' })
    layout.detail = {
      x: inner.x,
      y: inner.y,
      w: inner.w,
      h: inner.h - h - gap * 1.5,
    }
  }
  return layout
}
