// Triangle Hero: Nam Edition in the browser. The night runs itself
// (hero/nam/show.ts); this gives it a screen, keys, fingers and somewhere to
// keep the best one.
import { WebGLRenderer } from 'three'
import type { KindBandHost } from '../game'
import type { HeroLevel } from '../hero/instruments'
import { GRANDEUR_READY } from '../hero/run'
import { StageClock } from '../hero/stage-clock'
import { MOVEMENTS } from '../hero/nam/night'
import type { BodyMove, Movement, Pose } from '../hero/nam/night'
import { SPEAKER_NAMES } from '../hero/nam/line'
import { RoomMic } from '../hero/nam/listen'
import { NightOrchestra } from '../hero/nam/recordings'
import type { Lamp } from '../hero/nam/scenes'
import type { Build } from '../hero/nam/stakes'
import { LEFT_ON, NightShow } from '../hero/nam/show'
import type { NightHost, PopTone } from '../hero/nam/show'
import { NamSynth } from '../hero/nam/sound'
import { nightReview } from '../hero/nam/words'
import { DEFAULT_SAVE } from '../save'
import type { NamSave } from '../save'
import type { PictureQuality } from '../stage/view'
import type { HudPop } from '../ui/paint'
import { Album } from './album'
import { NIGHT, namLayout, nightKey, paintNam } from './ui'
import type {
  NamHud,
  NamLayout,
  NamResults,
  NamScreen,
  NamUi,
  VoiceChoice,
} from './ui'
import { NamView } from './view'
import { NamVoice } from './voice'

export type NamHost = Omit<KindBandHost, 'onButtons'> & {
  onButtons(buttons: NamLayout['buttons'], screen: NamScreen): void
}

const LEAD: Record<HeroLevel, number> = { easy: 2.4, medium: 2.1, hard: 1.8 }
const STRIKE_KEYS: Record<string, number> = {
  KeyJ: 0,
  KeyK: 1,
  KeyL: 2,
  Space: 1,
}
const BODY_KEYS: Record<string, BodyMove> = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyS: 'duck',
  ArrowDown: 'duck',
}
const MOVE_KEYS: Record<BodyMove, string> = {
  left: 'A',
  right: 'D',
  duck: 'S',
  under: 'S',
}
const HINT_KEYS = ['J', 'K', 'L']
const PAD_LANES: Record<number, number> = { 2: 0, 0: 1, 1: 2 }
const PAD_BODY: Record<number, BodyMove> = {
  14: 'left',
  15: 'right',
  13: 'duck',
}
const WARN = 1.5
/** Longest the house waits for the orchestra before the synthesizer goes on. */
const SEATING = 9
const COLORS = ['#ffd9a0', '#ffe9b8', '#c8f0e4']
const LOADING = [
  'Lighting the hall',
  'Growing the jungle',
  'Filling the marsh',
  'Setting a small fire',
  'Tuning the cannon',
  'Polishing the triangle',
]
const DEFAULT_NAM: NamSave = {
  best: {},
  soft: false,
  voice: 'full',
  read: false,
  heard: [],
  falls: true,
  build: 'builds',
  room: false,
  endings: [],
}

type SoundLevel = 'music' | 'instrument' | 'crowd' | 'voice'

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))

export class NamGame {
  private readonly host: NamHost
  private readonly context: AudioContext
  private readonly synth: NamSynth
  private readonly clock: StageClock
  private readonly voice: NamVoice
  private readonly orchestra: NightOrchestra
  private readonly album: Album
  private readonly mic = new RoomMic()
  private seating: { order: readonly Movement[]; until: number } | null = null
  private soundFrom: 'title' | 'paused' = 'title'
  private stakesFrom: 'title' | 'paused' = 'title'
  private readonly paint: CanvasRenderingContext2D
  private view: NamView | null = null
  private readonly ui: NamUi
  private readonly kept: NamSave
  private layout: NamLayout
  private size = { width: 1, height: 1, ratio: 1 }
  private show: NightShow | null = null
  private whole = true
  /** The bulb stays on behind the results of a whole night. */
  private leftOn = false
  private results: NamResults | null = null
  private pops: HudPop[] = []
  /** Body keys, fingers and buttons that are down. */
  private readonly body = new Map<string, BodyMove>()
  private noteFrom: 'title' | 'programme' | 'paused' = 'title'
  private hover = ''
  private focus = ''
  private failure = ''
  private progress = 0
  private frameId = 0
  private last = 0
  private age = 0
  private shownScore = 0
  private resuming = 0
  private slow = 0
  private tier: PictureQuality = 'high'
  private padHeld = new Set<number>()
  private wanderAt = 6
  private uiKey = ''
  private closed = false

  constructor(host: NamHost) {
    this.host = host
    const { saved } = host
    this.kept = { ...DEFAULT_NAM, ...saved.nam }
    this.paint = host.overlay.getContext('2d')!
    this.context = new AudioContext({ latencyHint: 'interactive' })
    this.synth = new NamSynth(this.context)
    this.clock = new StageClock(this.context, this.synth)
    this.voice = new NamVoice(this.synth, host.loadSound)
    this.orchestra = new NightOrchestra(this.context, host.loadSound)
    this.album = new Album(this.synth, this.orchestra)
    this.ui = {
      screen: 'loading',
      level: saved.level,
      chosen: -1,
      best: { ...this.kept.best },
      soft: saved.nam ? this.kept.soft : saved.settings.still,
      voice: this.kept.voice,
      falls: this.kept.falls ?? true,
      build: this.kept.build ?? 'builds',
      room: this.kept.room && RoomMic.available ? 'on' : 'off',
      touch: window.matchMedia('(pointer: coarse)').matches,
      breathReady: false,
      between: false,
      goingOn: false,
      levels: { ...DEFAULT_SAVE.settings, ...saved.settings },
      album: this.album.view,
    }
    this.layout = namLayout(this.ui, 1, 1)
    this.setLevels()
    this.clock.nudge = this.settings.nudge / 1000
  }
  /** Which night this is, counted from nought. */
  private get visit() {
    return this.kept.nights ?? -1
  }
  private get settings() {
    return { ...DEFAULT_SAVE.settings, ...this.host.saved.settings }
  }

  private setLevels() {
    const { music, instrument, crowd, voice } = this.settings
    this.synth.setLevels(music, instrument, crowd)
    this.synth.setVoice(voice)
    this.voice.loudness = voice
  }

  // ------------------------------------------------------------- opening
  async open() {
    this.last = performance.now()
    this.frameId = requestAnimationFrame(this.frame)
    const breathe = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
    await breathe()
    try {
      const { picture } = this.settings
      this.tier =
        picture !== 'auto' ? picture : this.ui.touch ? 'medium' : 'high'
      const renderer = new WebGLRenderer({
        canvas: this.host.stage,
        antialias: false,
        powerPreference: 'high-performance',
      })
      if (this.closed) return renderer.dispose()
      this.view = new NamView(renderer, this.tier)
      const { width, height, ratio } = this.size
      this.view.resize(width, height, ratio)
    } catch {
      this.failure =
        'This browser could not open the stage. It needs WebGL 2 graphics.'
      this.host.announce(this.failure)
      return
    }
    for (const done of this.view.prepare()) {
      this.progress = done * 0.6
      await breathe()
      if (this.closed) return
    }
    for (const done of this.synth.prepareNight()) {
      this.progress = 0.6 + done * 0.4
      await breathe()
      if (this.closed) return
    }
    this.go('title')
    void this.orchestra.gather(MOVEMENTS.map(({ id }) => id))
    this.voice.prepare(this.ui.voice, this.visit + 1)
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
    this.show?.stop()
    this.album.stop()
    this.voice.dispose()
    this.mic.close()
    this.view?.dispose()
    this.view?.renderer.dispose()
    this.view = null
    void this.context.close()
  }

  // ------------------------------------------------------------- screens
  /** The show goes on, whether or not there is a choice over it. */
  private get live() {
    return this.ui.screen === 'play' || this.ui.screen === 'stopped'
  }
  private go(screen: NamScreen) {
    this.ui.screen = screen
    this.body.clear()
    this.focus = ''
    this.hover = ''
    this.relayout()
  }
  private relayout() {
    const { show, ui } = this
    ui.between = !!show?.scene
    ui.breathReady =
      !!show &&
      (show.scene
        ? show.canSkip
        : !show.breathing && show.night.run.grandeur >= GRANDEUR_READY)
    this.layout = namLayout(this.ui, this.size.width, this.size.height)
    const key = this.ui.screen + JSON.stringify(this.layout.buttons)
    if (key === this.uiKey) return
    this.uiKey = key
    this.host.onButtons(this.layout.buttons, this.ui.screen)
  }
  private save() {
    const { best, soft, voice, level, falls, build, room } = this.ui
    const { saved } = this.host
    saved.level = level
    const { read, heard, nights, endings } = this.kept
    saved.nam = {
      best: { ...best },
      soft,
      voice,
      read,
      heard,
      nights,
      endings,
      falls,
      build,
      room: room === 'on',
    }
    this.host.onSave({ ...saved })
  }
  setHover(id: string) {
    this.hover = id
  }
  private wake() {
    // A show that is being held stays held, whatever is pressed in the menus.
    if (this.show && !this.live) return
    if (this.context.state === 'suspended' && !this.resuming)
      void this.context.resume()
  }

  press(id: string) {
    const button = this.layout.buttons.find((b) => b.id === id)
    if (!button || button.disabled) return
    this.wake()
    this.mic.touched()
    const { ui } = this
    const [verb = '', value = ''] = id.split(':')
    if (
      ui.screen !== 'play' &&
      ui.screen !== 'paused' &&
      ui.screen !== 'stopped' &&
      verb !== 'start' &&
      ui.screen !== 'album' &&
      this.context.state === 'running'
    )
      this.synth.strike('triangle', 1, 0.4)
    switch (verb) {
      case 'leave':
        return this.host.visit('hero')
      case 'body':
        return
      case 'to-title':
        this.leaveShow()
        return this.go('title')
      case 'to-programme':
        return this.go('programme')
      case 'to-album':
        return this.go('album')
      case 'close-album':
        this.album.stop()
        this.orchestra.keep([])
        return this.go('title')
      case 'track':
        void this.album.play(Number(value))
        return this.relayout()
      case 'album-toggle':
        this.album.toggle()
        return this.relayout()
      case 'album-skip':
        this.album.skip(Number(value))
        return this.relayout()
      case 'album-seek':
        return this.album.seek(Number(value))
      case 'to-sound':
        this.soundFrom = ui.screen === 'paused' ? 'paused' : 'title'
        return this.go('sound')
      case 'close-sound':
        return this.go(this.soundFrom)
      case 'sound': {
        const [part = '', way = ''] = value.split('.')
        this.turn(part as SoundLevel, way === 'up' ? 0.1 : -0.1)
        break
      }
      case 'to-stakes':
        this.stakesFrom = ui.screen === 'paused' ? 'paused' : 'title'
        return this.go('stakes')
      case 'close-stakes':
        return this.go(this.stakesFrom)
      case 'falls':
        ui.falls = value === 'on'
        if (this.show) this.show.falls = ui.falls
        break
      case 'build':
        ui.build = value as Build
        if (this.show) this.show.glow.build = ui.build
        break
      case 'room':
        if (value === 'on') void this.askForRoom()
        else {
          ui.room = 'off'
          this.mic.close()
        }
        break
      case 'retry':
        this.show?.retry()
        return this.go('play')
      case 'play-on':
        ui.falls = false
        this.show?.playOn()
        this.save()
        return this.go('play')
      case 'leave-night':
        this.show?.leave()
        if (this.show) this.finish(this.show)
        return
      case 'to-note':
        this.noteFrom = ui.screen === 'paused' ? 'paused' : 'title'
        ui.goingOn = false
        return this.go('note')
      case 'close-note':
        return this.go(this.noteFrom)
      case 'go-on':
        if (ui.screen === 'title') ui.chosen = -1
        if (this.kept.read) return this.start()
        this.noteFrom = ui.screen === 'programme' ? 'programme' : 'title'
        ui.goingOn = true
        return this.go('note')
      case 'level':
        ui.level = value as HeroLevel
        break
      case 'soft':
        ui.soft = value === 'on'
        if (this.show) this.show.gentle = ui.soft
        break
      case 'voice':
        ui.voice = value as VoiceChoice
        this.voice.prepare(ui.voice)
        break
      case 'movement':
        ui.chosen = Number(value)
        break
      case 'start':
        this.kept.read = true
        this.save()
        return this.start()
      case 'again':
        return this.start()
      case 'pause':
        return this.pause()
      case 'resume':
        this.go('play')
        this.resuming = 2.4
        return
      case 'restart':
        void this.context.resume()
        this.show?.again()
        this.resuming = 0
        return this.go('play')
      case 'quit':
        this.leaveShow()
        void this.context.resume()
        return this.go('title')
      case 'breathe':
        return this.breathe()
    }
    this.save()
    this.relayout()
  }

  // ------------------------------------------------------------ the night
  private start() {
    const { ui } = this
    this.leaveShow()
    void this.context.resume()
    this.kept.nights = this.visit + 1
    this.save()
    this.voice.prepare(ui.voice, this.visit)
    this.whole = ui.chosen < 0
    this.shownScore = 0
    this.pops = []
    this.resuming = 0
    // On stage before the show begins: its first act is to set the scene.
    this.view?.goTo('hall', 'now')
    const order = this.whole ? MOVEMENTS : [MOVEMENTS[ui.chosen]!]
    const seating = { order, until: this.age + SEATING }
    this.seating = seating
    this.go('loading')
    this.orchestra.keep([order[0]!.id])
    void this.orchestra.prepare(order[0]!.id).then(() => this.curtain(seating))
  }
  /** The orchestra is in its seats, or is not coming tonight. */
  private curtain(seating: NamGame['seating']) {
    if (!seating || seating !== this.seating || this.closed) return
    this.seating = null
    const { level, soft: gentle, falls, build } = this.ui
    this.show = new NightShow(this.nightHost(), level, seating.order, {
      gentle,
      falls,
      build,
      heard: this.kept.heard,
    })
    this.go('play')
    if (document.hidden) this.pause()
  }
  /** The browser asks the player for its microphone; the answer is theirs. */
  private async askForRoom() {
    const { ui, mic } = this
    ui.room = 'asking'
    const allowed = await mic.open(this.context, this.synth.meter)
    if (this.closed || ui.room !== 'asking') return mic.close()
    ui.room = allowed ? 'on' : 'refused'
    // Only asked for now. It is wanted when Sully wants quiet, and not before.
    if (!this.show?.noise) mic.close()
    if (!allowed) this.host.announce('The microphone was not allowed.')
    this.save()
    this.relayout()
  }
  /** On for the one scene that needs it, and off again after. */
  private listen(on: boolean) {
    const { ui, mic } = this
    if (!on) return mic.close()
    if (ui.room !== 'on') return
    void mic.open(this.context, this.synth.meter).then((allowed) => {
      if (allowed || this.closed || !this.show) return
      ui.room = 'refused'
      this.host.announce('The microphone was not allowed.')
    })
  }
  private turn(part: SoundLevel, by: number) {
    const { settings } = this
    settings[part] = clamp(Math.round((settings[part] + by) * 10) / 10, 0, 1.2)
    this.host.saved.settings = settings
    this.ui.levels = settings
    this.setLevels()
    this.host.announce(`${Math.round(settings[part] * 100)} percent`)
  }
  private nightHost(): NightHost {
    const { synth, clock, voice } = this
    return {
      synth,
      clock,
      say: (line) => {
        this.host.announce(`${SPEAKER_NAMES[line.who]}: ${line.text}`)
        return voice.say(line)
      },
      hush: () => voice.hush(),
      place: (place, steps) => this.view?.goTo(place, steps),
      glimpse: (place, steps) => this.view?.glimpse(place, steps),
      blast: (side, near, glow) => this.view?.blast(side, near, glow),
      flare: (glow) => this.view?.flare(glow),
      flinch: () => this.view?.flinch(),
      struck: (lane, look, glow) => this.view?.strike(lane, look, glow),
      surge: (step, glow) => this.view?.surge(step, glow),
      listen: (on) => this.listen(on),
      room: (delta) => this.mic.hear(delta),
      heard: (scene) => {
        this.kept.heard = [...(this.kept.heard ?? []), scene]
        this.save()
      },
      pop: (text, tone, lane) => this.pop(text, tone, lane),
      recorded: ({ id, song }) => this.orchestra.take(id, song),
      scene: (movement: Movement) => {
        this.age = 0
        // The next act is unpacked while this one plays; the last one goes back.
        const next = this.whole
          ? MOVEMENTS[MOVEMENTS.indexOf(movement) + 1]?.id
          : undefined
        this.orchestra.keep(next ? [movement.id, next] : [movement.id])
        if (next) void this.orchestra.prepare(next)
        this.host.announce(
          `${movement.song.title}. ${movement.place}. ${this.ui.level}.`,
        )
      },
    }
  }
  private pop(text: string, tone: PopTone, lane: number) {
    if (!this.view) return
    const { width, height } = this.size
    const { unit } = this.layout
    const point = this.view.sidePoint(lane)
    this.pops = this.pops.filter((p) => p.age < 0.6).slice(-4)
    const wide = Math.min(width * 0.45, unit * (2 + text.length * 0.34))
    this.pops.push({
      text,
      tone,
      age: 0,
      color: COLORS[lane]!,
      x: clamp(point.x * width, wide, width - wide),
      y: point.y * height - unit * 3.4,
    })
  }
  private leaveShow() {
    this.show?.stop()
    this.show = null
    this.results = null
    this.resuming = 0
    this.leftOn = false
    this.view?.goTo('hall', 'now')
  }
  pause() {
    if (this.ui.screen !== 'play' || !this.show || this.show.done) return
    this.resuming = 0
    this.voice.hush()
    void this.clock.pause()
    this.go('paused')
  }
  private breathe() {
    if (this.show?.breathe()) this.relayout()
  }
  private finish(show: NightShow) {
    const { ui } = this
    const { result } = show
    const id = this.whole ? NIGHT : show.movement.id
    const key = nightKey(id, ui.level)
    const before = ui.best[key]
    const record =
      result.ending !== 'curtain' &&
      result.score > 0 &&
      (!before || result.score > before.score)
    // Only what was played to its end goes on the programme.
    const over = result.ending !== 'curtain'
    if (over)
      ui.best[key] = {
        score: Math.max(result.score, before?.score ?? 0),
        stars: Math.max(result.stars, before?.stars ?? 0),
      }
    const level = ui.level[0]!.toUpperCase() + ui.level.slice(1)
    const { ending } = result
    const review = nightReview(result.stars, ending)
    const name =
      this.whole && ending !== 'curtain'
        ? 'The whole night'
        : show.movement.song.title
    const endings = new Set(this.kept.endings)
    if (this.whole || ending === 'curtain') endings.add(ending)
    this.kept.endings = [...endings]
    this.save()
    show.stop()
    this.show = null
    this.leftOn = this.whole && over
    this.results = {
      result,
      title: `${name} · ${level}`,
      review,
      record,
      whole: this.whole && over,
      endings: endings.size,
      age: 0,
    }
    this.host.announce(
      `${result.stars} stars. ${result.score} points. ${review.join(' ')}`,
    )
    this.go('results')
  }

  // --------------------------------------------------------------- hands
  private hit(lane: number, stamp: number) {
    const { show } = this
    if (!show || !this.live || this.resuming > 0) return
    this.mic.touched()
    show.strike(lane, show.time + clamp((stamp - this.last) / 1000, -0.05, 0.1))
    this.relayout()
  }
  private get pose(): Pose {
    let lean = 0
    let low = false
    for (const move of this.body.values()) {
      if (move === 'left') lean = -1
      else if (move === 'right') lean = 1
      else low = true
    }
    return { lean: lean as Pose['lean'], low }
  }
  key(event: KeyboardEvent): boolean {
    if (event.metaKey || event.ctrlKey || event.altKey) return false
    const { screen } = this.ui
    this.mic.touched()
    if (event.code === 'Escape') {
      if (event.repeat) return true
      const back: Partial<Record<NamScreen, string>> = {
        play: 'pause',
        paused: 'resume',
        note: 'close-note',
        programme: 'to-title',
        results: 'to-title',
        title: 'leave',
        album: 'close-album',
        sound: 'close-sound',
        stakes: 'close-stakes',
        stopped: 'leave-night',
      }
      const id = back[screen]
      if (id) this.press(id)
      return !!id
    }
    if (screen === 'stopped' && event.target === document.body) {
      const lane = STRIKE_KEYS[event.code]
      if (lane !== undefined && !event.repeat) this.hit(lane, event.timeStamp)
      if (lane !== undefined) return true
    }
    if (screen !== 'play') {
      if (event.code !== 'Enter' || event.target !== document.body) return false
      const main = this.layout.buttons.find((b) => b.kind === 'primary')
      if (main && !event.repeat) this.press(main.id)
      return !!main
    }
    const move = BODY_KEYS[event.code]
    if (move) {
      this.body.set(event.code, move)
      return true
    }
    const lane = STRIKE_KEYS[event.code]
    if (lane !== undefined) {
      if (!event.repeat) this.hit(lane, event.timeStamp)
      return true
    }
    if (event.code === 'Enter') {
      if (!event.repeat) this.breathe()
      return true
    }
    if (event.code === 'KeyP') {
      this.pause()
      return true
    }
    return false
  }
  /** A painted button that works for as long as it is held. */
  hold(id: string, finger: string) {
    const move = id.split(':')[1] as BodyMove
    this.mic.touched()
    if (this.ui.screen === 'play') this.body.set(finger, move)
  }
  release(id: string) {
    this.body.delete(id)
  }
  releaseAll() {
    this.body.clear()
  }
  touch(x: number, stamp: number) {
    this.wake()
    this.mic.touched()
    const { show, view } = this
    if (!this.live || !show || !view) return
    let nearest = 1
    let least = Infinity
    for (const lane of show.night.chart.lanes) {
      const away = Math.abs(view.sidePoint(lane).x * this.size.width - x)
      if (away < least) {
        least = away
        nearest = lane
      }
    }
    this.hit(nearest, stamp)
  }

  private pad(now: number) {
    const pad = navigator
      .getGamepads?.()
      .find((p) => p?.connected && p.mapping === 'standard')
    if (!pad) return
    const [x = 0, y = 0] = pad.axes
    if (x < -0.5) this.body.set('stick', 'left')
    else if (x > 0.5) this.body.set('stick', 'right')
    else this.body.delete('stick')
    if (y > 0.5) this.body.set('stick-down', 'duck')
    else this.body.delete('stick-down')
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
    if (this.ui.screen === 'play') {
      const lane = PAD_LANES[i]
      const move = PAD_BODY[i]
      if (lane !== undefined) this.hit(lane, now)
      else if (move) this.body.set(`pad${i}`, move)
      else if (i === 9) this.pause()
      else if (i === 3 || (i >= 4 && i <= 7)) this.breathe()
      return
    }
    const open = this.layout.buttons.filter((button) => !button.disabled)
    const main = open.findIndex((button) => button.kind === 'primary')
    if (i >= 12 && i <= 15 && open.length) {
      const from = open.findIndex((button) => button.id === this.focus)
      const way = i === 12 || i === 14 ? -1 : 1
      this.focus =
        open[
          from < 0
            ? Math.max(0, main)
            : (from + way + open.length) % open.length
        ]!.id
      this.hover = this.focus
    } else if (i === 0) this.press(this.focus || (open[main]?.id ?? ''))
    else if (i === 1) this.key({ code: 'Escape' } as KeyboardEvent)
    else if (i === 9 && this.ui.screen === 'paused') this.press('resume')
  }

  // --------------------------------------------------------------- frames
  private readonly frame = (now: number) => {
    if (this.closed) return
    this.frameId = requestAnimationFrame(this.frame)
    const raw = Math.max(0, (now - this.last) / 1000)
    this.last = now
    this.pad(now)
    this.draw(Math.min(0.1, raw), now / 1000)
    this.watchSpeed(raw)
  }
  private watchSpeed(raw: number) {
    if (
      this.settings.picture !== 'auto' ||
      this.ui.screen === 'loading' ||
      raw > 0.25
    )
      return
    this.slow = clamp(this.slow + (raw > 1 / 45 ? raw : -raw * 0.7), 0, 3)
    if (this.slow < 2.4 || this.tier === 'low') return
    this.tier = this.tier === 'high' ? 'medium' : 'low'
    this.view?.setQuality(this.tier)
    this.slow = 0
  }

  private draw(delta: number, clock: number) {
    const { ui } = this
    this.age += delta
    if (this.resuming > 0) {
      this.resuming -= delta
      if (this.resuming <= 0) {
        this.resuming = 0
        void this.clock.resume()
      }
    }
    const { seating } = this
    if (seating && this.age > seating.until) this.curtain(seating)
    if (ui.screen === 'album') {
      this.album.tick()
      this.relayout()
    }
    const running = this.context.state === 'running'
    if (this.show && running && this.live) {
      const { show } = this
      show.tick(delta, this.pose)
      for (const pop of this.pops) pop.age += delta
      this.shownScore +=
        (show.score - this.shownScore) * (1 - Math.exp(-delta * 14))
      if (show.done) this.finish(show)
      else if (show.offer && ui.screen === 'play') this.go('stopped')
      else if (!show.offer && ui.screen === 'stopped') this.go('play')
      else this.relayout()
    }
    const { show } = this
    if (this.results) this.results.age += delta
    if (ui.screen === 'title' && !ui.soft && this.age > this.wanderAt) {
      this.wanderAt = this.age + 8
      const all = ['quiet', 'village', 'marsh', 'dark'] as const
      this.view?.glimpse(all[Math.floor(clock / 8) % all.length]!)
    }
    const frozen = !!show && (!this.live || this.resuming > 0)
    if (ui.screen !== 'loading')
      this.view?.draw({
        clock,
        delta: frozen ? 0 : delta,
        time: show?.time ?? 0,
        beat: show?.beat ?? clock * 1.2,
        lead: LEAD[ui.level],
        night: show?.night ?? null,
        energy: show?.energy ?? 0.35,
        nerve: show?.night.nerve ?? 0.8,
        breath: show?.breathing ? 1 : 0,
        pose: show ? this.pose : { lean: 0, low: false },
        still: this.settings.still,
        soft: ui.soft ? 0.35 : 1,
        house: show?.house ?? (this.leftOn ? LEFT_ON : 1),
        hall: show?.hall ?? {},
        glow: show && !show.scene ? show.glow.power : 0,
      })
    paintNam(this.paint, {
      ui,
      layout: this.layout,
      time: clock,
      hover: this.hover,
      progress: this.seating
        ? Math.min(1, this.orchestra.progress * MOVEMENTS.length)
        : this.progress,
      loading: this.seating
        ? 'The orchestra is taking its seats'
        : LOADING[Math.floor(this.progress * (LOADING.length - 0.01))]!,
      failure: this.failure,
      hud: show && this.live ? this.hud(show) : null,
      stopped: show?.offer
        ? { why: show.offer.why, title: show.movement.song.title }
        : null,
      lamp: this.lamp,
      results: this.results,
      still: this.settings.still,
    })
  }

  /** The small light to draw over the picture. The built hall brings its own. */
  private get lamp(): Lamp | null {
    const lamp = this.show?.lamp ?? (this.leftOn ? 'bulb' : null)
    const own = lamp === 'standby' || lamp === 'bulb'
    return own && this.view?.furnished ? null : lamp
  }
  private hud(show: NightShow): NamHud {
    const { night, movement, time } = show
    const { run, chart } = night
    const { width, height } = this.size
    const { touch } = this.ui
    const coming = night.next(time, WARN)
    const early = show.runs.length === 1 && !show.scene
    const shown = early
      ? clamp((show.age - 3.6) * 2, 0, 1) * clamp((14 - show.age) * 1.2, 0, 1)
      : 0
    return {
      score: Math.round(this.shownScore),
      combo: run.tally.combo,
      multiplier: run.multiplier,
      grandeur: run.grandeur,
      breathing: show.breathing,
      ready: this.ui.breathReady,
      nerve: night.nerve,
      orchestra: show.orchestra,
      noise: show.noise,
      listening: this.mic.live,
      step: show.glow.step,
      asked: show.asked,
      progress: time / show.length,
      elapsed: show.age,
      title: movement.song.title,
      credit: movement.song.credit,
      place: movement.place,
      pops: this.pops,
      caption: show.caption,
      thought: show.thought,
      move: coming && {
        move: coming.move,
        wait: clamp((coming.time - time) / WARN, 0, 1),
        held: coming.state === 'held',
        key: touch ? '' : MOVE_KEYS[coming.move],
      },
      hints:
        shown > 0
          ? chart.lanes.map((lane) => {
              const point = this.view!.sidePoint(lane)
              return {
                x: point.x * width,
                y: Math.min(height * 0.86, point.y * height),
                key: touch ? '' : HINT_KEYS[lane]!,
                name: chart.lanes.length === 1 ? 'Tap anywhere' : 'Tap',
              }
            })
          : [],
      hintFade: shown,
      count: this.resuming > 0 ? Math.ceil(this.resuming / 0.8) : 0,
      still: this.settings.still,
    }
  }
}
