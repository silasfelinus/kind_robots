// The hero games in the browser: screens, input, the audio clock and the show,
// tied together. The page hands it two canvases and somewhere to save; the
// buttons it lists are real ones the page lays over the painted ones.
import { HERO_INSTRUMENTS, soundingLane } from './hero/instruments'
import type { HeroInstrumentId, HeroLevel } from './hero/instruments'
import { heroSong, setlistFor } from './hero/songs'
import type { HeroSong } from './hero/songs'
import { chartForBeats, chartForSong } from './hero/chart'
import type { HeroChart } from './hero/chart'
import { GRANDEUR_READY, HeroRun } from './hero/run'
import { beatTime, timeBeat } from './hero/tempo'
import { findBeats, MAX_RECORDING_SECONDS, recount } from './hero/beats'
import type { FoundBeats } from './hero/beats'
import { HeroSynth } from './hero/synth'
import { StageClock } from './hero/stage-clock'
import { ShowView } from './stage/view'
import type { PictureQuality } from './stage/view'
import { bestKey, RECORDING_ID, uiLayout } from './ui/layout'
import type {
  Screen,
  SettingsView,
  UiButton,
  UiLayout,
  UiState,
} from './ui/layout'
import { paintUi } from './ui/paint'
import type { HudPop, HudView, ResultView } from './ui/paint'
import {
  LOADING_LINES,
  longRestReview,
  praise,
  restWords,
  reviewFor,
  strayWord,
  streakBanner,
  unleashWords,
} from './ui/words'
import { WebGLRenderer } from 'three'
import { DEFAULT_SAVE } from './save'
import type { KeptRecording, KindBandSave } from './save'

export type KindBandShow = 'hero' | 'nam'

export type KindBandHost = {
  stage: HTMLCanvasElement
  overlay: HTMLCanvasElement
  saved: KindBandSave
  onButtons(buttons: readonly UiButton[], screen: Screen): void
  onSave(save: KindBandSave): void
  /** Opens the device's file picker. */
  pickFile(): void
  keepRecording(recording: KeptRecording): void
  forgetRecording(): void
  /** Off to another show, or back to this one. */
  visit(show: KindBandShow): void
  /** Fetches one of the recordings made for a show. */
  loadSound(file: string): Promise<ArrayBuffer>
  /** Read out by screen readers. */
  announce(text: string): void
}

const LEAD: Record<HeroLevel, number> = { easy: 2.3, medium: 1.9, hard: 1.6 }
const LANE_KEYS: Record<string, number> = {
  KeyA: 0,
  KeyS: 1,
  KeyD: 2,
  KeyJ: 0,
  KeyK: 1,
  KeyL: 2,
  ArrowLeft: 0,
  ArrowDown: 1,
  ArrowRight: 2,
}
const HINT_KEYS = ['A', 'S', 'D']
/** Standard gamepad: X or left, A or down, B or right. */
const PAD_LANES: Record<number, number> = {
  2: 0,
  14: 0,
  0: 1,
  13: 1,
  1: 2,
  15: 2,
}
const TAP_BPM = 100
const FINALE_SECONDS = 3
/** Between two bounces of a held rake. */
const RATTLE_SECONDS = 0.085

type Show = {
  chart: HeroChart
  run: HeroRun
  song: HeroSong | null
  bars: number[]
  title: string
  ended: number
  hits: number
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))

export class KindBandGame {
  private readonly host: KindBandHost
  private readonly context: AudioContext
  private readonly synth: HeroSynth
  private readonly clock: StageClock
  private readonly paint: CanvasRenderingContext2D
  private view: ShowView | null = null
  private readonly state: UiState
  private layout: UiLayout
  private size = { width: 1, height: 1, ratio: 1 }
  private show: Show | null = null
  private results: ResultView | null = null
  private recording: {
    file: Blob
    buffer: AudioBuffer
    grid: FoundBeats
  } | null = null
  private pops: HudPop[] = []
  private banner: HudView['banner'] = null
  private hover = ''
  private focus = ''
  private failure = ''
  private poster = 2.5
  private progress = 0
  private frameId = 0
  private last = 0
  private songTime = 0
  private age = 0
  private shownScore = 0
  private bedAt = 0
  private coughAt = 0
  private attractAt = 2
  private resuming = 0
  private slow = 0
  private tier: PictureQuality = 'high'
  private padHeld = new Set<number>()
  /** Keys, fingers and buttons still down, and the lane each is on. */
  private readonly holding = new Map<string, number>()
  private rattleAt = 0
  private taps: number[] = []
  private clickFrom = 0
  private clicks = 0
  private auditionBeat = -1
  private auditionEnd = 0
  private uiKey = ''
  private closed = false

  constructor(host: KindBandHost) {
    this.host = host
    const { saved } = host
    const instrument = HERO_INSTRUMENTS[saved.instrument]?.ready
      ? saved.instrument
      : 'triangle'
    this.state = {
      screen: 'loading',
      from: 'title',
      instrument,
      songId: heroSong(saved.songId) ? saved.songId : 'mountain-king',
      level: saved.level,
      speed: saved.speed,
      settings: { ...DEFAULT_SAVE.settings, ...saved.settings },
      recording: {
        name: '',
        state: 'empty',
        progress: 0,
        message: '',
        bpm: 0,
        nudge: 0,
        auditioning: false,
      },
      best: { ...saved.best },
      grandeurReady: false,
      page: -1,
    }
    this.paint = host.overlay.getContext('2d')!
    this.context = new AudioContext({ latencyHint: 'interactive' })
    this.synth = new HeroSynth(this.context)
    this.clock = new StageClock(this.context, this.synth)
    this.layout = uiLayout(this.state, 1, 1)
    this.applySettings()
  }

  // ------------------------------------------------------------- opening
  async open() {
    this.last = performance.now()
    this.frameId = requestAnimationFrame(this.frame)
    const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
    await breathe()
    try {
      this.tier = this.startingTier()
      const renderer = new WebGLRenderer({
        canvas: this.host.stage,
        antialias: false,
        powerPreference: 'high-performance',
      })
      if (this.closed) return renderer.dispose()
      this.view = new ShowView(renderer, this.tier)
      this.view.resize(this.size.width, this.size.height, this.size.ratio)
      this.dress()
    } catch {
      this.failure =
        'This browser could not open the stage. It needs WebGL 2 graphics.'
      this.host.announce(this.failure)
      return
    }
    for (const done of this.synth.prepare()) {
      this.progress = done
      await breathe()
      if (this.closed) return
    }
    this.go('title')
  }

  private startingTier(): PictureQuality {
    const { picture } = this.state.settings
    if (picture !== 'auto') return picture
    return window.matchMedia('(pointer: coarse)').matches ? 'medium' : 'high'
  }

  resize(width: number, height: number, ratio: number) {
    if (width < 1 || height < 1) return
    this.size = { width, height, ratio }
    const { overlay } = this.host
    const dense = Math.min(2, ratio)
    overlay.width = Math.round(width * dense)
    overlay.height = Math.round(height * dense)
    this.paint.setTransform(dense, 0, 0, dense, 0, 0)
    this.view?.resize(width, height, ratio)
    this.relayout()
  }

  dispose() {
    this.closed = true
    cancelAnimationFrame(this.frameId)
    this.clock.stop()
    this.view?.dispose()
    this.view?.renderer.dispose()
    this.view = null
    void this.context.close()
  }

  // ------------------------------------------------------------- screens
  private go(screen: Screen) {
    if (this.state.recording.auditioning) this.stopAudition()
    this.state.screen = screen
    this.state.page = -1
    this.holding.clear()
    this.focus = ''
    this.hover = ''
    this.relayout()
  }
  private relayout() {
    this.state.grandeurReady =
      !!this.show &&
      !this.show.run.unleashed &&
      this.show.run.grandeur >= GRANDEUR_READY
    this.layout = uiLayout(this.state, this.size.width, this.size.height)
    const key = this.state.screen + JSON.stringify(this.layout.buttons)
    if (key === this.uiKey) return
    this.uiKey = key
    this.host.onButtons(this.layout.buttons, this.state.screen)
  }
  private save() {
    const { instrument, songId, level, speed, settings, best } = this.state
    this.host.onSave({
      instrument,
      songId,
      level,
      speed,
      settings: { ...settings },
      best: { ...best },
      nam: this.host.saved.nam,
    })
  }
  private lanes() {
    return this.state.level === 'easy'
      ? [1]
      : this.state.level === 'medium'
        ? [0, 2]
        : [0, 1, 2]
  }
  private dress() {
    this.view?.setShow(
      this.state.instrument,
      this.state.songId,
      this.show?.chart.lanes ?? this.lanes(),
    )
  }
  private applySettings() {
    const { settings } = this.state
    this.synth.setLevels(settings.music, settings.instrument, settings.crowd)
    this.clock.setRecordingLevel(settings.music)
    this.clock.nudge = settings.nudge / 1000
  }
  private wake() {
    if (
      this.context.state === 'suspended' &&
      this.state.screen !== 'paused' &&
      !this.resuming
    )
      void this.context.resume()
  }

  setHover(id: string) {
    this.hover = id
  }

  press(id: string) {
    const button = this.layout.buttons.find((b) => b.id === id)
    if (!button || button.disabled) return
    this.wake()
    const { state } = this
    const [verb = '', value = ''] = id.split(':')
    const inMenu = state.screen !== 'play' && state.screen !== 'paused'
    if (
      inMenu &&
      id !== 'start' &&
      id !== 'timing-tap' &&
      this.context.state === 'running' &&
      !state.recording.auditioning
    )
      this.synth.strike(
        verb === 'instrument' ? (value as HeroInstrumentId) : state.instrument,
        1,
        0.45,
      )
    switch (verb) {
      case 'to-title':
        return this.go('title')
      case 'visit':
        return this.host.visit(value as KindBandShow)
      case 'to-setlist':
        this.leaveShow()
        return this.go('setlist')
      case 'to-recording':
        return this.go('recording')
      case 'to-settings':
        state.from = state.screen
        return this.go('settings')
      case 'close-settings':
        this.save()
        return this.go(state.from)
      case 'to-timing':
        this.taps = []
        this.clicks = 0
        this.clickFrom = this.context.currentTime + 0.4
        if (state.from === 'paused') void this.context.resume()
        return this.go('timing')
      case 'close-timing':
        this.save()
        if (state.from === 'paused') void this.context.suspend()
        return this.go('settings')
      case 'timing-tap':
        return this.tap(performance.now())
      case 'timing':
        state.settings.nudge =
          value === '0'
            ? 0
            : clamp(state.settings.nudge + Number(value), -200, 400)
        this.taps = []
        break
      case 'instrument':
        this.choose(value as HeroInstrumentId)
        break
      case 'more-songs':
        state.page = this.layout.page + 1
        break
      case 'song':
        state.songId = value
        this.dress()
        break
      case 'level':
        state.level = value as HeroLevel
        this.dress()
        break
      case 'speed':
        state.speed = Number(value)
        break
      case 'music':
      case 'crowd':
        state.settings[verb] = this.step(state.settings[verb], value)
        break
      case 'instrument-level':
        state.settings.instrument = this.step(state.settings.instrument, value)
        break
      case 'still':
        state.settings.still = value === 'on'
        break
      case 'picture':
        state.settings.picture = value as SettingsView['picture']
        this.setTier(this.startingTier())
        break
      case 'start':
      case 'restart':
        return this.start()
      case 'pause':
        return this.pause()
      case 'resume':
        this.go('play')
        this.resuming = 2.4
        return
      case 'quit':
        this.leaveShow()
        void this.context.resume()
        return this.go('setlist')
      case 'unleash':
        return this.unleash()
      case 'open-file':
        return this.host.pickFile()
      case 'forget-file':
        this.recording = null
        state.recording = {
          ...state.recording,
          name: '',
          state: 'empty',
          message: '',
        }
        this.host.forgetRecording()
        this.go('recording')
        break
      case 'beats':
        this.recountBeats(value as 'half' | 'double' | 'shift')
        break
      case 'nudge':
        state.recording.nudge = clamp(
          state.recording.nudge + Number(value),
          -400,
          400,
        )
        this.keep()
        break
      case 'audition':
        if (state.recording.auditioning) this.stopAudition()
        else this.audition()
        break
    }
    this.applySettings()
    this.save()
    this.relayout()
  }
  /** Hands the soloist an instrument, and a song that was written for it. */
  choose(instrument: HeroInstrumentId) {
    const { state } = this
    if (!HERO_INSTRUMENTS[instrument]?.ready) return
    const changed = state.instrument !== instrument
    state.instrument = instrument
    state.page = -1
    if (
      changed &&
      state.songId !== RECORDING_ID &&
      heroSong(state.songId)?.bestOn !== instrument
    )
      state.songId = setlistFor(instrument)[0]!.id
    this.dress()
  }
  private step(value: number, way: string) {
    return clamp(
      Math.round((value + (way === 'up' ? 0.1 : -0.1)) * 10) / 10,
      0,
      1.2,
    )
  }
  private setTier(tier: PictureQuality) {
    this.tier = tier
    this.slow = 0
    this.view?.setQuality(tier)
  }

  // ------------------------------------------------------- their own copy
  async openRecording(
    file: Blob,
    name: string,
    kept?: { grid: FoundBeats; nudge: number },
  ) {
    const { recording } = this.state
    if (recording.state === 'listening') return
    this.recording = null
    Object.assign(recording, {
      name,
      state: 'listening',
      progress: 0,
      message: '',
      nudge: kept?.nudge ?? 0,
    })
    this.relayout()
    try {
      const buffer = await this.context.decodeAudioData(
        await file.arrayBuffer(),
      )
      if (this.closed) return
      if (buffer.duration > MAX_RECORDING_SECONDS) throw new Error('long')
      let grid = kept?.grid
      if (!grid) {
        const mono = new Float32Array(buffer.length)
        for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
          const samples = buffer.getChannelData(channel)
          for (let i = 0; i < mono.length; i++)
            mono[i]! += samples[i]! / buffer.numberOfChannels
        }
        grid = await findBeats(
          mono,
          buffer.sampleRate,
          (done) => (recording.progress = done),
        )
      }
      if (this.closed) return
      this.recording = { file, buffer, grid }
      Object.assign(recording, {
        state: 'ready',
        bpm: grid.bpm,
        message:
          grid.confidence < 0.25
            ? 'The beat was shy in this one. Press Hear it, and shift or nudge it if your part is off.'
            : '',
      })
      if (!kept) this.keep()
    } catch (error) {
      const long = error instanceof Error && error.message === 'long'
      Object.assign(recording, {
        state: 'failed',
        message: long
          ? `It is longer than fifteen minutes. Even the ${this.state.instrument} must rest.`
          : 'I could not find sound or a beat in that file. MP3, M4A, OGG and WAV usually work.',
      })
    }
    this.host.announce(
      recording.state === 'ready'
        ? `${name} is ready to play`
        : recording.message,
    )
    this.relayout()
  }
  private keep() {
    if (!this.recording) return
    this.host.keepRecording({
      file: this.recording.file,
      name: this.state.recording.name,
      grid: this.recording.grid,
      nudge: this.state.recording.nudge,
    })
  }
  private recountBeats(how: 'half' | 'double' | 'shift') {
    if (!this.recording) return
    this.recording.grid = recount(this.recording.grid, how)
    this.state.recording.bpm = this.recording.grid.bpm
    this.keep()
    if (this.state.recording.auditioning) this.audition()
  }
  private audition() {
    if (!this.recording) return
    const { buffer, grid } = this.recording
    const from = Math.min(buffer.duration * 0.3, 45)
    const to = Math.min(buffer.duration, from + 16)
    this.clock.start({ kind: 'recording', buffer, from, to }, 0.15)
    this.applySettings()
    this.state.recording.auditioning = true
    this.auditionBeat = grid.beats.findIndex((beat) => beat >= from)
    this.auditionEnd = to
  }
  private stopAudition() {
    this.clock.stop()
    this.state.recording.auditioning = false
    this.relayout()
  }
  /** Hands the coming clonks to the audio clock while the song is tried out. */
  private pumpAudition() {
    const { grid } = this.recording!
    const time = this.clock.time
    if (time > this.auditionEnd) return this.stopAudition()
    while (this.auditionBeat >= 0) {
      const beat = grid.beats[this.auditionBeat]
      if (beat === undefined) return
      const at = beat + this.state.recording.nudge / 1000
      if (at > time + 0.12) return
      if (at >= time - 0.03) {
        this.synth.strike(
          this.state.instrument,
          soundingLane(this.state.instrument, [1], 1, this.auditionBeat),
          0.9,
          this.context.currentTime + Math.max(0, at - time),
        )
        this.view?.strike(1, 'good')
      }
      this.auditionBeat++
    }
  }

  // ------------------------------------------------------------ the show
  private start() {
    const { state } = this
    const song = heroSong(state.songId) ?? null
    if (!song && !this.recording) return this.go('recording')
    this.leaveShow()
    this.wake()
    void this.context.resume()
    let chart: HeroChart
    let bars: number[]
    let lead = 2.8
    if (song) {
      chart = chartForSong(song, state.level, state.speed, state.instrument)
      bars = Array.from(
        { length: Math.ceil(song.beats / 2) },
        (_, i) => beatTime(song.tempo, i * 2) / state.speed,
      )
      lead = Math.max(lead, 240 / song.tempo[0]!.bpm / state.speed + 0.4)
    } else {
      const { grid } = this.recording!
      chart = chartForBeats(grid, state.level, {
        nudge: state.recording.nudge / 1000,
        instrument: state.instrument,
      })
      bars = grid.beats.filter((_, i) => i % 2 === 0)
    }
    this.show = {
      chart,
      run: new HeroRun(chart),
      song,
      bars,
      title: song?.title ?? state.recording.name,
      ended: 0,
      hits: 0,
    }
    this.synth.setHall(song?.hall ?? 'arena')
    this.dress()
    this.clock.start(
      song
        ? { kind: 'song', song, speed: state.speed }
        : {
            kind: 'recording',
            buffer: this.recording!.buffer,
            from: 0,
            to: this.recording!.buffer.duration,
          },
      lead,
    )
    this.applySettings()
    this.songTime = this.clock.heard
    this.age = 0
    this.shownScore = 0
    this.pops = []
    this.banner = null
    this.resuming = 0
    this.coughAt = 9
    this.synth.crowd('applause', 0.7, 2)
    this.go('play')
    this.host.announce(
      `${this.show.title}. ${HERO_INSTRUMENTS[state.instrument].label}, ${state.level}.`,
    )
  }
  private leaveShow() {
    this.clock.stop()
    this.synth.stopBed()
    this.show = null
    this.results = null
    this.resuming = 0
  }
  pause() {
    if (this.state.screen !== 'play' || !this.show || this.show.ended) return
    this.resuming = 0
    void this.clock.pause()
    this.go('paused')
  }

  private unleash() {
    if (!this.show || this.show.ended || !this.show.run.unleash()) return
    this.synth.crowd('cheer', 1, 4)
    this.view?.celebrate('glory')
    this.banner = {
      text: unleashWords(this.state.instrument),
      detail: 'Double points',
      age: 0,
    }
    this.relayout()
  }

  /** Song time at a moment on the page's own clock. */
  private at(stamp: number) {
    return this.songTime + clamp((stamp - this.last) / 1000, -0.05, 0.1)
  }
  private hit(lane: number, stamp: number) {
    const { show, state } = this
    if (!show || show.ended || state.screen !== 'play' || this.resuming > 0)
      return
    const { lanes } = show.chart
    const played = lanes.length === 1 ? lanes[0]! : lane
    if (!lanes.includes(played)) return
    const outcome = show.run.strike(played, this.at(stamp))
    const sounding = soundingLane(state.instrument, lanes, played, show.hits)
    const { holdRolls } = HERO_INSTRUMENTS[state.instrument]
    const pop = (text: string, tone: HudPop['tone']) => {
      if (!text || !this.view) return
      const point = this.view.lanePoint(played)
      this.pops = this.pops.filter((p) => p.age < 0.6).slice(-4)
      this.pops.push({
        text,
        x: clamp(
          point.x * this.size.width,
          this.layout.unit * 5,
          this.size.width - this.layout.unit * 5,
        ),
        y: point.y * this.size.height - this.layout.unit * 5,
        age: 0,
        tone,
        color: HERO_INSTRUMENTS[state.instrument].lanes[played]!.color,
      })
    }
    if (outcome.kind === 'stray') {
      // One clack more than the part asks for, inside a run: heard and forgiven.
      if (outcome.ghost) {
        this.synth.strike(state.instrument, sounding, 0.45)
        return
      }
      this.synth.strike(
        state.instrument,
        sounding,
        0.7,
        undefined,
        !outcome.duringRest,
      )
      this.view?.strike(played, 'stray', sounding)
      if (outcome.duringRest && this.songTime > 0) this.synth.crowd('gasp', 1)
      pop(strayWord(outcome.duringRest), 'miss')
      return
    }
    if (outcome.kind === 'roll') {
      if (holdRolls) this.synth.rattle()
      else this.synth.strike(state.instrument, played, 0.75)
      this.view?.strike(played, 'roll', holdRolls ? 1 : played)
      return
    }
    this.synth.strike(state.instrument, sounding)
    this.view?.strike(played, outcome.judgement as 'perfect' | 'good', sounding)
    this.rattleAt = this.age + RATTLE_SECONDS
    show.hits++
    // At eight clacks a second, a word for each would bury the runway.
    const busy = holdRolls && this.pops.some((p) => p.age < 0.4)
    if (outcome.goldenDone) pop('Golden!', 'gold')
    else if (!busy)
      pop(
        praise(state.instrument, outcome.judgement === 'perfect', show.hits),
        outcome.judgement === 'perfect' ? 'perfect' : 'good',
      )
    const streak = streakBanner(state.instrument, show.run.tally.combo)
    if (streak) {
      this.banner = { text: streak, detail: '', age: 0 }
      this.view?.celebrate('streak')
      this.synth.crowd('cheer', 0.7, 2.4)
    }
    if (show.chart.longRest) {
      this.view?.celebrate('finale')
      this.synth.crowd('cheer', 1.2, 7)
      this.synth.crowd('applause', 1.2, 8)
    }
    this.relayout()
  }

  /** Holding on through a roll keeps the spoons going. */
  private rake(show: Show) {
    const { run, chart } = show
    if (!HERO_INSTRUMENTS[this.state.instrument].holdRolls) return
    const rolling = run.rollingNote(this.songTime)
    if (rolling < 0 || this.age < this.rattleAt) return
    const { lane } = chart.notes[rolling]!
    if (!this.isHeld(lane, chart)) return
    this.rattleAt = this.age + RATTLE_SECONDS
    if (!run.rattle(this.songTime)) return
    this.synth.rattle()
    this.view?.strike(lane, 'roll', 1)
  }
  private isHeld(lane: number, chart: HeroChart) {
    if (chart.lanes.length === 1) return this.holding.size > 0
    for (const held of this.holding.values()) if (held === lane) return true
    return false
  }

  private finish(show: Show) {
    show.ended = this.age
    const { state } = this
    const result = show.run.result()
    const key = bestKey(state.songId, state.instrument, state.level)
    const before = state.best[key]
    const record =
      !!show.song &&
      result.score > 0 &&
      (!before || result.score > before.score)
    if (show.song && (record || (before && result.stars > before.stars))) {
      state.best[key] = {
        score: Math.max(result.score, before?.score ?? 0),
        stars: Math.max(result.stars, before?.stars ?? 0),
      }
      this.save()
    }
    this.synth.stopBed()
    if (result.stars >= 3) {
      this.view?.celebrate('finale')
      this.synth.crowd('cheer', 0.5 + result.stars * 0.14, 5)
    }
    if (result.stars > 0)
      this.synth.crowd('applause', 0.3 + result.stars * 0.17, 3 + result.stars)
    else this.synth.crowd('cough', 1)
    const level = state.level[0]!.toUpperCase() + state.level.slice(1)
    this.results = {
      result,
      songTitle: `${show.title} · ${level}`,
      detail: '',
      review: show.chart.longRest
        ? longRestReview(
            result.counts.miss === 0,
            result.counts.perfect > 0,
            result.strays,
          )
        : reviewFor(state.instrument, result.stars),
      record,
      age: 0,
    }
    this.host.announce(
      `${result.stars} stars. ${result.score} points. ${this.results.review.join(' ')}`,
    )
  }

  // --------------------------------------------------------------- hands
  key(event: KeyboardEvent): boolean {
    if (event.metaKey || event.ctrlKey || event.altKey) return false
    const { screen } = this.state
    if (event.code === 'Escape') {
      if (event.repeat) return true
      const back = {
        play: 'pause',
        paused: 'resume',
        settings: 'close-settings',
        timing: 'close-timing',
        recording: 'to-setlist',
        setlist: 'to-title',
        results: 'to-setlist',
      } as Partial<Record<Screen, string>>
      const id = back[screen]
      if (id) this.press(id)
      return !!id
    }
    if (screen === 'timing' && event.code === 'Space') {
      if (!event.repeat) this.tap(event.timeStamp)
      return true
    }
    if (screen !== 'play') {
      // With nothing focused, Enter does the obvious thing.
      if (event.code !== 'Enter' || event.target !== document.body) return false
      const main = this.layout.buttons.find(
        (button) => button.kind === 'primary',
      )
      if (main && !event.repeat) this.press(main.id)
      return !!main
    }
    const lane = LANE_KEYS[event.code]
    if (lane !== undefined) {
      if (!event.repeat) {
        this.holding.set(event.code, lane)
        this.hit(lane, event.timeStamp)
      }
      return true
    }
    if (event.code === 'Space' || event.code === 'Enter') {
      if (!event.repeat) this.unleash()
      return true
    }
    if (event.code === 'KeyP') {
      this.pause()
      return true
    }
    return false
  }
  /** A key, finger or button let go. */
  release(id: string) {
    this.holding.delete(id)
  }
  releaseAll() {
    this.holding.clear()
  }
  /** A finger or mouse on the stage itself, in the picture's own pixels. */
  touch(x: number, stamp: number, id = 'mouse') {
    this.wake()
    if (this.state.screen !== 'play' || !this.show || !this.view) return
    let nearest = 1
    let least = Infinity
    for (const lane of this.show.chart.lanes) {
      const away = Math.abs(this.view.lanePoint(lane).x * this.size.width - x)
      if (away < least) {
        least = away
        nearest = lane
      }
    }
    this.holding.set(id, nearest)
    this.hit(nearest, stamp)
  }
  private pad(now: number) {
    const pad = navigator
      .getGamepads?.()
      .find((p) => p?.connected && p.mapping === 'standard')
    if (!pad) return
    pad.buttons.forEach((button, i) => {
      const held = this.padHeld.has(i)
      if (button.pressed && !held) {
        this.padHeld.add(i)
        this.padPress(i, now)
      } else if (!button.pressed && held) {
        this.padHeld.delete(i)
        this.release(`pad${i}`)
      }
    })
  }
  private padPress(i: number, now: number) {
    const { screen } = this.state
    if (screen === 'play') {
      const lane = PAD_LANES[i]
      if (lane !== undefined) {
        this.holding.set(`pad${i}`, lane)
        this.hit(lane, now)
      } else if (i === 9) this.pause()
      else if (i === 3 || i === 12 || (i >= 4 && i <= 7)) this.unleash()
      return
    }
    if (screen === 'timing' && i === 0) return this.tap(now)
    const open = this.layout.buttons.filter((button) => !button.disabled)
    if (i >= 12 && i <= 15 && open.length) {
      const from = open.findIndex((button) => button.id === this.focus)
      const way = i === 12 || i === 14 ? -1 : 1
      const next =
        from < 0
          ? open.findIndex((button) => button.kind === 'primary')
          : (from + way + open.length) % open.length
      this.focus = open[Math.max(0, next)]!.id
      this.hover = this.focus
    } else if (i === 0)
      this.press(
        this.focus ||
          (open.find((button) => button.kind === 'primary')?.id ?? ''),
      )
    else if (i === 1) this.key({ code: 'Escape' } as KeyboardEvent)
    else if (i === 9 && screen === 'paused') this.press('resume')
  }

  private tap(stamp: number) {
    const now =
      this.context.currentTime -
      (performance.now() - stamp) / 1000 -
      this.clock.outputDelay
    const step = 60 / TAP_BPM
    let off = (now - this.clickFrom) % step
    if (off > step * 0.7) off -= step
    if (now < this.clickFrom - 0.2) return
    this.view?.strike(1, 'good')
    this.taps = [...this.taps, off].slice(-12)
    if (this.taps.length < 8) return
    const middle = this.taps.slice().sort((a, b) => a - b)[
      Math.floor(this.taps.length / 2)
    ]!
    this.state.settings.nudge = clamp(Math.round(middle * 200) * 5, -200, 400)
    this.applySettings()
  }

  // --------------------------------------------------------------- frames
  private readonly frame = (now: number) => {
    if (this.closed) return
    this.frameId = requestAnimationFrame(this.frame)
    const raw = Math.max(0, (now - this.last) / 1000)
    this.last = now
    const delta = Math.min(0.1, raw)
    this.step60(delta, now / 1000)
    this.watchSpeed(raw)
    this.pad(now)
  }

  /** Steps the picture down when a busy machine cannot keep up, never up again. */
  private watchSpeed(raw: number) {
    if (
      this.state.settings.picture !== 'auto' ||
      this.state.screen === 'loading' ||
      raw > 0.25
    )
      return
    this.slow = clamp(this.slow + (raw > 1 / 45 ? raw : -raw * 0.7), 0, 3)
    if (this.slow < 2.4) return
    if (this.tier === 'high') this.setTier('medium')
    else if (this.tier === 'medium') this.setTier('low')
    this.slow = 0
  }

  private step60(delta: number, clock: number) {
    const { state, show } = this
    this.age += delta
    let beat = (clock * 96) / 60
    let energy = 0.35
    let dark = 0
    if (state.recording.auditioning && this.recording) this.pumpAudition()
    if (state.screen === 'timing') {
      const until = this.context.currentTime + 0.3
      const step = 60 / TAP_BPM
      while (this.clickFrom + this.clicks * step < until) {
        const at = this.clickFrom + this.clicks++ * step
        if (at > this.context.currentTime - 0.05)
          this.synth.click(Math.max(at, this.context.currentTime), false)
      }
      beat = (this.context.currentTime - this.clickFrom) / step
    }
    if (
      state.screen === 'title' &&
      !state.settings.still &&
      clock > this.attractAt
    ) {
      this.attractAt = clock + 2.5
      this.view?.strike([0, 2, 1][Math.floor(clock / 2.5) % 3]!, 'good')
    }
    if (this.resuming > 0) {
      this.resuming -= delta
      if (this.resuming <= 0) {
        this.resuming = 0
        void this.clock.resume()
      }
    }
    if (show) {
      const moving = this.context.state === 'running'
      if (moving && state.screen === 'play') {
        this.clock.pump()
        // The audio clock steps; the picture glides after it.
        const heard = this.clock.heard
        this.songTime += delta
        const off = heard - this.songTime
        this.songTime += Math.abs(off) > 0.08 ? off : off * 0.12
        this.playOn(show, delta)
      }
      beat = this.beatAt(show, this.songTime)
      energy = this.energyAt(show, beat)
      if (show.chart.longRest && !show.run.finished)
        dark = clamp((this.songTime - 4) / 6, 0, 1)
    }
    if (this.results) this.results.age += delta
    const run = show?.run ?? null
    const playing =
      !!show && (state.screen === 'play' || state.screen === 'paused')
    const frozen = state.screen === 'paused' || this.resuming > 0
    this.view?.draw({
      clock,
      delta: frozen ? 0 : delta,
      time: this.songTime,
      beat,
      lead: LEAD[state.level],
      bars: show?.bars ?? [],
      run: playing ? run : null,
      energy,
      mood: run?.mood ?? 0.5,
      glory: run?.unleashed && playing ? 1 : 0,
      dark: playing ? dark : 0,
      waiting: !!run && run.untilNext(this.songTime) > 4,
      still: state.settings.still,
      seat:
        playing || (state.screen === 'settings' && state.from === 'paused')
          ? 'play'
          : 'house',
    })
    // The poster holds while the stage is set, then clears to show it.
    if (state.screen !== 'loading')
      this.poster =
        state.screen === 'title' ? Math.max(0, this.poster - delta / 2) : 0
    paintUi(this.paint, {
      state,
      layout: this.layout,
      time: clock,
      hover: this.hover,
      progress: this.progress,
      loadingLine:
        LOADING_LINES[
          Math.floor(this.progress * (LOADING_LINES.length - 0.01))
        ]!,
      hud: show && state.screen === 'play' ? this.hud(show) : null,
      results: this.results,
      timing: {
        taps: this.taps.length,
        pulse: beat < 0 ? 0 : Math.exp(-(beat % 1) * 6),
        suggestion: null,
      },
      failure: this.failure,
      poster: this.poster,
    })
  }

  private playOn(show: Show, delta: number) {
    const { run, chart } = show
    const time = this.songTime
    const wasUnleashed = run.unleashed
    const missed = run.tick(time)
    if (missed.length) {
      this.view?.miss()
      this.relayout()
    }
    if (wasUnleashed && !run.unleashed) this.relayout()
    if (!show.ended) this.rake(show)
    for (const pop of this.pops) pop.age += delta
    if (this.banner && (this.banner.age += delta) > 2.1) this.banner = null
    this.shownScore +=
      (run.tally.score - this.shownScore) * (1 - Math.exp(-delta * 14))
    if (this.age > this.bedAt || this.bedAt - this.age > 1) {
      this.bedAt = this.age + 0.5
      if (!show.ended && !chart.longRest) this.synth.setBed(run.mood)
    }
    if (chart.longRest && !run.finished && time > this.coughAt) {
      this.synth.crowd('cough', 0.5)
      this.coughAt = time + 8
    }
    if (!show.ended && time > chart.duration + 0.6) this.finish(show)
    if (show.ended && this.age - show.ended > FINALE_SECONDS) {
      this.clock.stop()
      this.show = null
      if (this.results) this.results.age = 0
      this.go('results')
    }
  }

  private beatAt(show: Show, time: number): number {
    if (show.song) return timeBeat(show.song.tempo, time * this.state.speed)
    const beats = this.recording?.grid.beats ?? []
    let low = 0
    let high = beats.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (beats[middle]! <= time) low = middle + 1
      else high = middle
    }
    const from = beats[low - 1] ?? 0
    const to = beats[low] ?? from + 0.5
    return low - 1 + clamp((time - from) / Math.max(0.1, to - from), 0, 1)
  }
  private readonly wave = new Float32Array(512)
  private loud = 0.4
  private energyAt(show: Show, beat: number): number {
    if (show.song) {
      let energy = 0.3
      for (const scene of show.song.scenes)
        if (scene.beat <= beat) energy = scene.energy
      return energy
    }
    this.synth.meter.getFloatTimeDomainData(this.wave)
    let sum = 0
    for (const sample of this.wave) sum += sample * sample
    const level = clamp(Math.sqrt(sum / this.wave.length) * 3.2, 0.2, 1)
    this.loud += (level - this.loud) * 0.02
    return this.loud
  }

  /** Says "hold on" at the first few rolls, until the idea has landed. */
  private holdCue(show: Show): HudView['hold'] {
    if (!HERO_INSTRUMENTS[this.state.instrument].holdRolls) return null
    const { run, chart } = show
    const time = this.songTime
    const rolls = chart.notes.filter((note) => note.roll > 0).slice(0, 4)
    const note = rolls.find(
      (roll) => time > roll.time - 1.1 && time < roll.time + roll.roll,
    )
    if (!note || (time > note.time + 0.2 && run.rollingNote(time) < 0))
      return null
    const point = this.view!.lanePoint(note.lane)
    return {
      x: point.x * this.size.width,
      y: point.y * this.size.height,
      held: this.isHeld(note.lane, chart),
    }
  }

  private hud(show: Show): HudView {
    const { run, chart } = show
    const time = this.songTime
    const next = run.untilNext(time)
    const { width, height } = this.size
    const resting =
      this.age > 3.4 && !show.ended && Number.isFinite(next) && next > 3
    const intro = this.age
    const shown =
      clamp((intro - 0.4) * 3, 0, 1) * clamp((9 - intro) * 1.4, 0, 1)
    return {
      score: Math.round(this.shownScore),
      combo: run.tally.combo,
      multiplier: run.multiplier,
      grandeur: run.grandeur,
      unleashed: run.unleashed,
      ready: this.state.grandeurReady,
      mood: run.mood,
      progress: time / chart.duration,
      elapsed: intro,
      title: show.title,
      credit: show.song?.credit ?? 'Your own copy',
      pops: this.pops,
      banner: this.banner,
      rest: resting
        ? {
            seconds: next,
            words: restWords(
              next,
              chart.longRest,
              Math.max(0.1, time),
              this.state.instrument,
            ),
          }
        : null,
      hints:
        shown > 0
          ? chart.lanes.map((lane) => {
              const point = this.view!.lanePoint(lane)
              const touch = window.matchMedia('(pointer: coarse)').matches
              return {
                x: point.x * width,
                y: Math.min(height - this.layout.unit * 3.4, point.y * height),
                key: touch ? '' : HINT_KEYS[lane]!,
                name: touch
                  ? chart.lanes.length === 1
                    ? 'Tap anywhere'
                    : 'Tap'
                  : chart.lanes.length === 1
                    ? HERO_INSTRUMENTS[this.state.instrument].label
                    : HERO_INSTRUMENTS[this.state.instrument].lanes[lane]!
                        .label,
              }
            })
          : [],
      hintFade: shown,
      hold: this.holdCue(show),
      count: this.resuming > 0 ? Math.ceil(this.resuming / 0.8) : 0,
    }
  }
}
