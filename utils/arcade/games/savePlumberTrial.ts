/**
 * Save the Plumber time trials (conductor save-the-plumber t-108). A trial is
 * one course from a standing start: a new PlumberRun with a fixed seed, an
 * empty file, no power, no Gurgle and her Y special off, so every heroine
 * moves the same and only what the course gives her counts. She has one life
 * and no restarts from a flag.
 *
 * The run is recorded as the buttons of every tick. The server plays the same
 * buttons through the same PlumberRun and its own clock is the time that goes
 * on the board, so a time is never taken from the browser's word. That rules
 * out invented times and altered physics; it cannot tell a hand on a pad from
 * a program pressing the buttons.
 */
import type {
  ArcadeGameInstance,
  ArcadeGameOptions,
  InputFrame,
} from '../types'
import {
  makerReplayRandom,
  packMakerReplayFrame,
  unpackMakerReplayFrame,
} from './savePlumberMakerReplay'
import { formatMakerTime } from './savePlumberMakerTrial'
import { PlumberRun } from './savePlumberPreview'
import {
  PLUMBER_TIME_MAX_TICKS,
  plumberTimedCourse,
  plumberTimeRevision,
  type PlumberTimedCourse,
} from './savePlumberTimes'

/** How the cabinet asks for a trial (ArcadeGameOptions.plumberTrial). */
export type PlumberTrialRequest = {
  course: PlumberTimedCourse
  /** Her look only: heroines move alike in a trial. */
  heroine?: number
  /** The player's fastest trial of this course in ticks. */
  best?: number
}

/** A finished trial, handed to the store; it writes `note` for the results screen. */
export type PlumberTrialResult = {
  /** The board for the exit she actually left by. */
  course: PlumberTimedCourse
  revision: string
  ticks: number
  replay: string
  note: string
}

/** Two bits for each of ten buttons. */
const FRAME_BITS = 20
/** A run of equal ticks costs at least two bytes; no real run comes near this. */
export const PLUMBER_REPLAY_MAX_CHARS = 400_000

/** Runs of equal ticks as pairs of LEB128 numbers (buttons, count), in base64. */
export function encodePlumberReplay(frames: readonly number[]): string {
  const bytes: number[] = []
  const push = (value: number) => {
    let left = value
    while (left > 127) {
      bytes.push((left & 127) | 128)
      left >>>= 7
    }
    bytes.push(left)
  }
  for (let i = 0; i < frames.length;) {
    let end = i + 1
    while (end < frames.length && frames[end] === frames[i]) end++
    push(frames[i]!)
    push(end - i)
    i = end
  }
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

/** The recorded ticks, or null for anything malformed or longer than a trial can be. */
export function decodePlumberReplay(raw: unknown): number[] | null {
  if (
    typeof raw !== 'string' ||
    !raw ||
    raw.length > PLUMBER_REPLAY_MAX_CHARS ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)
  )
    return null
  let binary: string
  try {
    binary = atob(raw)
  } catch {
    return null
  }
  let at = 0
  const pull = (): number | null => {
    let value = 0
    for (let shift = 0; shift <= 21; shift += 7) {
      if (at >= binary.length) return null
      const byte = binary.charCodeAt(at++)
      value |= (byte & 127) << shift
      if (byte < 128) return value
    }
    return null
  }
  const frames: number[] = []
  while (at < binary.length) {
    const bits = pull()
    const count = pull()
    if (bits === null || count === null) return null
    if (bits >= 1 << FRAME_BITS || count < 1) return null
    if (frames.length + count > PLUMBER_TIME_MAX_TICKS) return null
    for (let i = 0; i < count; i++) frames.push(bits)
  }
  return frames.length ? frames : null
}

const SILENT: ArcadeGameOptions['sound'] = { play() {} }

type TrialLook = Partial<
  Pick<
    ArcadeGameOptions,
    'sound' | 'stillCamera' | 'highContrast' | 'largeText' | 'slowReading'
  >
>

/** The one starting state every trial of a course shares; `look` never changes how it plays. */
export function beginPlumberTrial(
  { course, heroine, best }: PlumberTrialRequest,
  look: TrialLook = {},
): PlumberRun {
  return new PlumberRun(
    {
      rng: makerReplayRandom('trial'),
      sound: look.sound ?? SILENT,
      demo: false,
      hiScore: 0,
      stillCamera: look.stillCamera,
      highContrast: look.highContrast,
      largeText: look.largeText,
      slowReading: look.slowReading,
    },
    { trial: { def: course.def, heroine, best } },
  )
}

export type PlumberTrialVerdict =
  { ok: true; ticks: number } | { ok: false; reason: string }

/** Ticks simulated between chances for other work, a few milliseconds each once warm. */
const JUDGE_SLICE = 300

/**
 * Play a recorded trial and say how long it took. It counts only when the
 * last recorded tick is the one that clears the course by the claimed exit.
 */
export async function judgePlumberTrial(
  course: PlumberTimedCourse,
  frames: readonly number[],
  rest: () => Promise<void> = async () => {},
): Promise<PlumberTrialVerdict> {
  const run = beginPlumberTrial({ course })
  for (let i = 0; i < frames.length; i++) {
    if (run.mode !== 'play')
      return {
        ok: false,
        reason:
          run.mode === 'clear'
            ? 'The run goes on after its finish.'
            : 'The run lost its life.',
      }
    run.update(unpackMakerReplayFrame(frames[i]!))
    if (i % JUDGE_SLICE === JUDGE_SLICE - 1) await rest()
  }
  if (run.mode !== 'clear')
    return { ok: false, reason: 'The run does not reach the finish.' }
  if (trialExit(course, run) !== course.exit)
    return { ok: false, reason: 'The run left by another exit.' }
  return { ok: true, ticks: run.courseTicks }
}

function trialExit(course: PlumberTimedCourse, run: PlumberRun) {
  return course.exit === 'cache' ? 'cache' : run.clearedExit
}

const W = 480
const H = 270
const READY_TICKS = 90
const RETRY_TICKS = 45

/** The cabinet's time trial: ready, run, then the result, again and again. */
export class PlumberTrialRun implements ArcadeGameInstance {
  readonly score = 0
  readonly over = false
  readonly unranked = true
  readonly scoreBoard = null
  phase: 'ready' | 'run' | 'lost' | 'done' = 'ready'
  result: PlumberTrialResult | null = null
  /** The time this result beat, or 0 for a first finish. */
  beaten: number | null = null
  private run: PlumberRun
  private frames: number[] = []
  private timer = READY_TICKS
  private best: number
  private finished: PlumberTrialResult[] = []

  constructor(
    private readonly options: ArcadeGameOptions,
    private readonly request: PlumberTrialRequest,
  ) {
    this.best = request.best ?? 0
    this.run = this.fresh()
  }

  get level() {
    return this.run.level
  }
  get lives() {
    return 1
  }
  get music() {
    return this.run.music
  }
  get musicScene() {
    return this.run.musicScene
  }

  setStillCamera(still: boolean) {
    this.options.stillCamera = still
    this.run.setStillCamera(still)
  }

  /** Trials finished since the cabinet last asked. */
  drainTrials(): PlumberTrialResult[] {
    return this.finished.splice(0)
  }

  private fresh(): PlumberRun {
    return beginPlumberTrial({ ...this.request, best: this.best }, this.options)
  }

  /** Start over from the first tick; nothing of the last attempt is kept. */
  private restart() {
    this.run = this.fresh()
    this.frames = []
    this.result = null
    this.beaten = null
    this.phase = 'ready'
    this.timer = RETRY_TICKS
  }

  update(input: InputFrame) {
    if (this.phase !== 'ready' && input.pressed.y) {
      this.options.sound.play('blip')
      return this.restart()
    }
    switch (this.phase) {
      case 'ready':
        if (--this.timer <= 0) {
          this.phase = 'run'
          this.options.sound.play('start')
        }
        return
      case 'run':
        return this.record(input)
      case 'lost':
        if (this.run.modeTimer > 1) this.run.update(unpackMakerReplayFrame(0))
        else this.restart()
        return
      case 'done':
        if (this.run.modeTimer > 1) this.run.update(unpackMakerReplayFrame(0))
        else if (input.pressed.a) this.restart()
    }
  }

  private record(input: InputFrame) {
    const bits = packMakerReplayFrame(input)
    this.frames.push(bits)
    this.run.update(unpackMakerReplayFrame(bits))
    if (this.run.mode === 'clear') this.finish()
    else if (
      this.run.mode !== 'play' ||
      this.frames.length >= PLUMBER_TIME_MAX_TICKS
    )
      this.phase = 'lost'
  }

  private finish() {
    this.phase = 'done'
    const { course } = this.request
    const left =
      plumberTimedCourse(course.node, trialExit(course, this.run)) ?? course
    const ticks = this.run.courseTicks
    this.result = {
      course: left,
      revision: plumberTimeRevision(left),
      ticks,
      replay: encodePlumberReplay(this.frames),
      note: '',
    }
    if (left.key === course.key && (!this.best || ticks < this.best)) {
      this.beaten = this.best
      this.best = ticks
    }
    this.finished.push(this.result)
  }

  render(g: CanvasRenderingContext2D) {
    this.run.render(g)
    if (this.phase === 'ready') {
      const { course } = this.request
      this.panel(g, course.name.toUpperCase(), 'READY', [
        'One life. No powers carried in. Y starts over.',
      ])
    } else if (this.phase === 'done' && this.result) {
      const { course, ticks, note } = this.result
      const lines = [
        this.beaten === null
          ? course.key === this.request.course.key
            ? `YOUR BEST ${formatMakerTime(this.best)}`
            : 'TIMED ON THIS EXIT’S OWN BOARD'
          : this.beaten
            ? `NEW BEST, ${formatMakerTime(this.beaten - ticks)} FASTER`
            : 'YOUR FIRST TIME HERE',
        note || 'A  RUN AGAIN',
      ]
      this.panel(
        g,
        course.exit === 'secret'
          ? 'SECRET EXIT'
          : course.exit === 'cache'
            ? 'CACHE CLEAR'
            : 'COURSE CLEAR',
        formatMakerTime(ticks),
        note ? [...lines, 'A  RUN AGAIN'] : lines,
      )
    } else if (this.phase === 'lost')
      this.panel(g, 'RUN LOST', 'FROM THE TOP', [])
  }

  private panel(
    g: CanvasRenderingContext2D,
    title: string,
    main: string,
    lines: string[],
  ) {
    const height = 62 + lines.length * 16
    const top = (H - height) / 2
    g.save()
    g.fillStyle = 'rgba(12, 28, 40, 0.86)'
    g.beginPath()
    g.roundRect(W / 2 - 140, top, 280, height, 10)
    g.fill()
    g.textAlign = 'center'
    const write = (text: string, y: number, size: number, color: string) => {
      g.font = `900 ${size}px "Lilita One", system-ui, sans-serif`
      g.fillStyle = color
      g.fillText(text, W / 2, y, 264)
    }
    write(title, top + 20, 12, '#ffd98a')
    write(main, top + 48, 28, '#fff4dc')
    lines.forEach((line, i) => write(line, top + 68 + i * 16, 11, '#d6f2ee'))
    g.restore()
  }
}
