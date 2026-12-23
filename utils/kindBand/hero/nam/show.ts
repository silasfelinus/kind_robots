// The night itself, part after part: backstage, the orchestra, what lands and
// when, who says what, and one light left on. The screen and the headset both
// hand it a body and a pair of hands, and draw what it tells them to.
import type { HeroLevel } from '../instruments'
import type { StageClock } from '../stage-clock'
import { DEEDS, LINE_CUES } from './cues'
import { Flashes } from './flashes'
import { PRAISE, Protest, spokenSeconds } from './friend'
import type { FriendLine } from './friend'
import { HALL_OPENS } from './hall'
import type { HallCue, HallCues } from './hall'
import { mark } from './landmarks'
import { NightRun, placeAt, sumNight } from './night'
import type { Movement, NamPlace, NightEvent, Pose, Reading } from './night'
import type { Performance } from './recordings'
import { AFTER, BEFORE, sceneFor } from './scenes'
import type { Lamp, Moment, Scene, SceneId } from './scenes'
import type { Air, NamSynth } from './sound'
import { GLOW_STEPS, Glow, UNSURE } from './stakes'
import type { Build, StopReason } from './stakes'
import { Talk } from './talk'
import type { Caption } from './talk'
import {
  clearWord,
  extraWord,
  flinchWord,
  glowWord,
  helpedWord,
  hitWord,
  quietWord,
} from './words'

export type PopTone = 'perfect' | 'good' | 'miss' | 'gold'
export type StrikeLook = 'perfect' | 'good' | 'roll' | 'stray'

/** `glow` means that a second has had all the flashes it may: no hard light. */
export type NightHost = {
  synth: NamSynth
  clock: StageClock
  /** Gives a line its voice. Returns how long it will take, in seconds. */
  say(line: FriendLine): number
  hush(): void
  /**
   * Somewhere else. The picture changes at each of `steps`, in seconds from
   * now: there, back, there. With no steps it fades across instead, and with
   * 'now' he is there already: the curtain is up, and it is the same hall.
   */
  place(place: NamPlace, steps: readonly number[] | 'now'): void
  /** The same, there and back again. */
  glimpse(place: NamPlace, steps: readonly number[]): void
  blast(side: number, near: number, glow: boolean): void
  flare?(glow: boolean): void
  flinch(glow: boolean): void
  struck(lane: number, look: StrikeLook, glow: boolean): void
  pop(text: string, tone: PopTone, lane: number): void
  /** An act is beginning. */
  scene(movement: Movement): void
  /** The orchestra on record for this act, if it is ready to play now. */
  recorded?(movement: Movement): (Performance & Reading) | null
  /** He has kept time long enough for the night to burn a step brighter. */
  surge?(step: number, glow: boolean): void
  /** Whether the microphone, if he has one on, is wanted now. */
  listen?(on: boolean): void
  /** How loud the player's own room is, 0 to 1, over what the game plays into it. */
  room?(delta: number): number | null
  /** This scene has been seen to its end, and may be skipped another night. */
  heard?(scene: SceneId): void
}

export type NightOptions = {
  /** Slow fades, no glimpses, and nothing flashes. */
  gentle?: boolean
  /** Scenes he has been through before. */
  heard?: Iterable<SceneId>
  /** Whether an act can break off. If not, he plays on to the end regardless. */
  falls?: boolean
  /** How much brighter it may get while he keeps time. */
  build?: Build
}

/** An act has broken off, and he may go again. */
export type Offer = { why: StopReason; movement: Movement; times: number }

const AIR: Record<NamPlace, Air> = {
  hall: {},
  backstage: {},
  afterwards: {},
  quiet: { jungle: 0.2, under: 0.08 },
  treeline: { rain: 0.34, jungle: 0.08, under: 0.3 },
  marsh: { rain: 0.26, jungle: 0.15, rotor: 0.08 },
  village: { fire: 0.75, rotor: 0.22, under: 0.26 },
  dark: { rain: 0.2, under: 0.28 },
  finale: { fire: 0.3, rain: 0.16, rotor: 0.16 },
}
const INDOORS: readonly NamPlace[] = ['hall', 'backstage', 'afterwards']
const CUT = [0.02, 0.15, 0.5] as const
const GLIMPSE = [0.02, 0.2] as const
const SOUND_AHEAD = 0.25
const TAIL = 0.7
const LAST_TAIL = 5.5
/** The first note has to be seen coming for this long. */
const LEAD = 2.6
/** How long the last ting waits for him, and the hush that follows it. */
const PATIENCE = 8
const HUSH = 3
/** How bright the last light is, once they have said goodnight. */
export const LEFT_ON = 0.6
/** Two presses closer than this are one hand in a hurry. */
const MASHED = 0.7
/** A moment this late is over: a page that slept does not flash its way back. */
const LATE = 0.1
/** How soon after an act breaks off he may go again, and by a ting alone. */
const OFFER_AFTER = 1.4
const TING_AFTER = 3
/** Seconds of a silent room that Sully has a good word for. */
const STILL_FOR = 15
/** What is left of the glow when an act is played again. */
const RELIT = 0.5
/** The last act is ablaze however he got there. */
const FINALE_GLOW = 0.45

/** Whether this is the act he has to be quiet in. */
const hides = ({ id }: Movement) => id === 'quiet'

type Part =
  | { kind: 'act'; act: number }
  /** The act a scene leads into, or the last one once they are all played. */
  | { kind: 'scene'; scene: SceneId; act: number }
type Ramp = { from: number; to: number; at: number; over: number }
type Timed = { time: number; go(late: boolean): void }

export class NightShow {
  readonly runs: NightRun[] = []
  readonly level: HeroLevel
  readonly order: readonly Movement[]
  gentle: boolean
  private readonly host: NightHost
  private readonly parts: readonly Part[]
  private readonly known: Set<SceneId>
  private readonly talk: Talk
  private readonly flashes = new Flashes()
  private at = -1
  /** Song time as the player hears it, smoothed for the eye. */
  time = 0
  /** Seconds since this part began. */
  age = 0
  done = false
  /** Whether an act can break off. May be changed at any time. */
  falls: boolean
  readonly glow: Glow
  lamp: Lamp | null = null
  private clock = 0
  private beatAt = 0
  private lights: Ramp = { from: 1, to: 1, at: 0, over: 0 }
  private readonly turned = new Map<HallCue, Ramp>()

  // The scene between two acts, if that is where he is.
  private playing: Scene | null = null
  private moments = 0
  private lines = 0
  private tuned = 0
  private politeUntil = 0
  private lastPress = Number.NEGATIVE_INFINITY
  private onceMore = { until: 0, taken: 0 }
  private after: Moment[] = []

  /** The act has broken off, and why. */
  private stopped: StopReason | null = null
  private stops = 0
  private left = false
  private glowBefore = 0
  private step = 0
  private still = 0
  private listening = false

  // The act.
  private raw = 0
  private plan: Timed[] = []
  private sounds: { time: number; play: (at: number) => void }[] = []
  /** When the next written lines are due, so that nothing else runs into one. */
  private due: number[] = []
  private protest = new Protest()
  private struckOnce = 0
  private missedInARow = 0
  private deeds = new Set<string>()
  private rungAt: number | null = null
  private applauded = false

  private place: NamPlace | null = null
  private ringing = 0
  private muffle = 0
  private cotton = 0
  private heartAt = 0
  private breathAt = 0
  private wasLow = false
  private strikes = 0
  private pops = 0
  /** Whether the orchestra on record is playing this act. */
  recorded = false

  constructor(
    host: NightHost,
    level: HeroLevel,
    order: readonly Movement[],
    {
      gentle = false,
      heard = [],
      falls = true,
      build = 'builds',
    }: NightOptions = {},
  ) {
    this.host = host
    this.level = level
    this.order = order
    this.gentle = gentle
    this.falls = falls
    this.glow = new Glow(build)
    this.known = new Set(heard)
    this.talk = new Talk((line) => host.say(line))
    this.parts =
      order.length > 1
        ? [
            ...order.flatMap(({ id }, act): Part[] => [
              { kind: 'scene', scene: BEFORE[id], act },
              { kind: 'act', act },
            ]),
            ...AFTER.map((scene): Part => ({
              kind: 'scene',
              scene,
              act: order.length - 1,
            })),
          ]
        : [
            { kind: 'scene', scene: 'programme', act: 0 },
            { kind: 'act', act: 0 },
          ]
    this.next()
  }

  // ------------------------------------------------- what a front end asks
  private get part(): Part {
    return this.parts[this.at]!
  }
  /** The act being played, or the one a scene is on its way to. */
  get night(): NightRun {
    return this.runs[this.part.act]!
  }
  get movement(): Movement {
    return this.night.movement
  }
  /** The scene between acts that is playing, or null during the music. */
  get scene(): SceneId | null {
    return this.playing?.id ?? null
  }
  get beat(): number {
    return this.beatAt
  }
  get score(): number {
    let score = 0
    for (const { run } of this.runs) score += run.tally.score
    return score
  }
  get breathing(): boolean {
    return !this.playing && this.night.run.unleashed
  }
  get length(): number {
    return this.night.length
  }
  get result() {
    const result = sumNight(this.runs)
    return this.left ? { ...result, ending: 'curtain' as const } : result
  }
  /** Set while an act has broken off: go again, play on, or go home. */
  get offer(): Offer | null {
    const { stopped, movement, stops } = this
    return stopped && this.age > OFFER_AFTER
      ? { why: stopped, movement, times: stops }
      : null
  }
  /** How sure of him the orchestra is, 0 to 1. */
  get orchestra(): number {
    return this.night.orchestra.level
  }
  /** How much the trees have heard, while he has to be quiet; otherwise null. */
  get noise(): number | null {
    const { night, playing, time } = this
    return !playing && night.hiding(time) ? night.noise!.level : null
  }
  /** Whether the house is waiting for one more. */
  get asked(): boolean {
    const { until, taken } = this.onceMore
    return this.playing?.id === 'bow' && until > 0 && !taken
  }
  get energy(): number {
    let energy = 0.3
    if (this.playing) return energy
    for (const scene of this.movement.song.scenes)
      if (scene.beat <= this.beatAt) energy = scene.energy
    return energy
  }
  get caption(): Caption | null {
    return this.talk.caption
  }
  get thought(): Caption | null {
    return this.talk.thought
  }
  /** How far up the lights of the place are, 0 to 1. */
  get house(): number {
    return this.reached(this.lights)
  }
  /** What the hall has been told to do, and how far it has got: for hall.ts. */
  get hall(): HallCues {
    const cues: HallCues = {}
    for (const [cue, ramp] of this.turned) cues[cue] = this.reached(ramp)
    return cues
  }
  private reached({ from, to, at, over }: Ramp): number {
    const t = over > 0 ? Math.min(1, (this.clock - at) / over) : 1
    return from + (to - from) * t * t * (3 - 2 * t)
  }
  /** Whether the press that breathes would move him on instead. */
  get canSkip(): boolean {
    const { playing } = this
    if (!playing || this.done || this.stopped) return false
    return playing.id === 'home'
      ? this.lines > 1 || (this.lines > 0 && this.talk.quietFor >= 0)
      : playing.id === 'programme' || this.known.has(playing.id)
  }

  // ------------------------------------------------------- from part to part
  /** On to the next part. False when there are none left. */
  private next(skipped = false): boolean {
    const { playing } = this
    if (playing && !skipped && !this.known.has(playing.id)) {
      this.known.add(playing.id)
      this.host.heard?.(playing.id)
    }
    if (this.at + 1 >= this.parts.length) return false
    this.at++
    this.begin(false)
    return true
  }
  /** Plays the part he is in again from its beginning. */
  again() {
    this.host.hush()
    this.host.clock.stop()
    this.host.synth.stopBed()
    this.talk.clear()
    this.stopped = null
    this.begin(true)
  }
  /** The act that broke off, from its first note. */
  retry() {
    if (!this.stopped || !this.offer) return
    this.again()
  }
  /** The same, and this time nothing can break it off. */
  playOn() {
    if (!this.offer) return
    this.falls = false
    this.again()
  }
  /** Home, with the curtain down. */
  leave() {
    if (!this.stopped) return
    this.left = true
    this.done = true
    this.listen(false)
  }
  private begin(again: boolean) {
    const { part } = this
    this.age = 0
    this.ringing = 0
    if (again) this.settle()
    if (part.kind === 'scene') this.beginScene(part.scene, part.act, again)
    else this.beginAct(part.act, again)
  }
  private prepare(act: number, reading?: Reading): NightRun {
    const movement = this.order[act]!
    const before = this.runs[act - 1]
    const night = new NightRun(movement, this.level, 1, reading)
    night.nerve = before ? Math.max(0.55, before.nerve) : 0.8
    night.stops = this.runs[act]?.stops ?? 0
    this.runs[act] = night
    return night
  }

  private beginScene(id: SceneId, act: number, again: boolean) {
    const over = AFTER.includes(id)
    const { movement } = over ? this.runs[act]! : this.prepare(act)
    this.listen(id === 'lights' || (id === 'programme' && hides(movement)))
    // Far from any of the notes, before them or after.
    this.setScene(id, movement, over ? this.runs[act]!.length + 60 : -60)
    if (again) {
      // Back to where the act before left him.
      const before = over ? this.runs[act] : this.runs[act - 1]
      this.cutTo(before ? placeAt(before.movement, Infinity) : 'hall')
      this.setHouse(1, 0)
      this.lamp = null
      this.muffle = 0
    }
    this.sceneMoments()
  }
  private setScene(id: SceneId, movement: Movement, time: number) {
    let missed = 0
    let total = 0
    for (const { run, chart } of this.runs) {
      missed += run.tally.counts.miss
      total += chart.notes.length
    }
    const { ending } = sumNight(this.runs)
    this.playing = sceneFor(id, {
      heard: this.known.has(id),
      played: this.runs.some((night) => night.played),
      missedMany: missed * 6 > total,
      ending: ending === 'curtain' ? 'warm' : ending,
      act: movement.id,
      place: placeAt(movement, 0),
      stop: {
        why: this.stopped ?? 'orchestra',
        times: this.stops,
        played: this.runs.at(-1)?.played ?? false,
      },
    })
    this.moments = 0
    this.lines = 0
    this.tuned = 0
    this.politeUntil = 0
    this.onceMore = { until: 0, taken: 0 }
    this.after = []
    this.flashes.rebase(this.time, time)
    this.time = time
  }
  /** The music breaks off, the lights go, and the curtain comes in. */
  private breakOff(why: StopReason) {
    this.stopped = why
    this.stops++
    this.host.hush()
    this.host.clock.stop()
    this.talk.clear()
    this.listen(false)
    this.plan = []
    this.sounds = []
    this.ringing = 0
    this.age = 0
    this.setScene('stopped', this.movement, -60)
    this.sceneMoments()
  }
  private listen(on: boolean) {
    if (on === this.listening) return
    this.listening = on
    this.host.listen?.(on)
  }

  private beginAct(act: number, again: boolean) {
    const { host } = this
    const recorded = host.recorded?.(this.order[act]!) ?? null
    const night = this.prepare(act, recorded ?? undefined)
    const { movement } = night
    const alone = this.parts.length === 2
    // The record begins with the orchestra tuning. The prelude has done that.
    const leadIn =
      movement.id === 'debut' && !alone ? 0 : (recorded?.leadIn ?? 0)
    const lead = alone ? Math.max(LEAD, leadIn + 0.3) : LEAD
    this.recorded = !!recorded
    this.playing = null
    if (again) this.glow.kept = this.glowBefore * RELIT
    else this.glowBefore = this.glow.kept
    this.glow.floor = movement.id === 'finale' ? FINALE_GLOW : 0
    this.step = this.glow.step
    this.still = 0
    this.listen(hides(movement))
    this.protest = new Protest()
    this.struckOnce = 0
    this.missedInARow = 0
    this.deeds.clear()
    this.rungAt = null
    this.applauded = false
    this.lamp = null
    this.muffle = 0
    host.synth.setHall(movement.id === 'debut' ? 'opera' : 'arena')
    host.clock.start(
      recorded
        ? {
            kind: 'performance',
            buffer: recorded.buffer,
            zero: recorded.zero,
            leadIn,
            ends: night.length,
          }
        : { kind: 'song', song: movement.song, speed: 1, hushed: true },
      lead,
    )
    this.flashes.rebase(this.time, -lead)
    this.time = this.raw = -lead
    this.beatAt = night.timing.beat(this.time)
    this.sounds = this.soundsFor(night)
    this.plan = this.planFor(night)
    const first = placeAt(movement, 0)
    const arrive = () => {
      const dark = this.house < 0.05
      this.cutTo(first)
      host.synth.setAir(AIR[first], 1.4)
      this.setHouse(1, dark ? 5 : 1.5)
    }
    // After a scene the picture waits for the music.
    if (again) arrive()
    else this.plan.unshift({ time: 0, go: arrive })
    host.scene(movement)
    // Tuning first, then the applause, then a held breath.
    if (movement.id === 'debut' && alone)
      this.plan.unshift({
        time: recorded ? -3.4 : -lead,
        go: () => host.synth.crowd('applause', 0.8, 2.2),
      })
  }

  // ---------------------------------------------------- the cue timeline
  /** All that will be seen and said in an act, in order, on the music. */
  private planFor(night: NightRun): Timed[] {
    const { host, flashes, protest } = this
    const { movement, timing } = night
    const plan: Timed[] = []
    const add = (time: number, go: Timed['go']) => plan.push({ time, go })

    // Who may flash is settled before anything does: the places first, then
    // what he glimpses, then whatever lands nearest.
    for (const { beat, place } of movement.places.slice(1)) {
      const time = timing.at(beat)
      const steps = flashes.take(...CUT.map((step) => time + step))
        ? CUT
        : flashes.take(time)
          ? [0]
          : []
      add(time, (late) => this.goTo(place, this.gentle || late ? [] : steps))
    }
    for (const { beat, place } of movement.glimpses) {
      const time = timing.at(beat)
      if (!flashes.take(...GLIMPSE.map((step) => time + step))) continue
      add(time, (late) => {
        if (!this.gentle && !late) host.glimpse(place, GLIMPSE)
      })
    }
    for (const blast of [...movement.blasts].sort((a, b) => b.near - a.near)) {
      const { side, near } = blast
      const time = timing.at(blast.beat)
      const hard = flashes.take(time)
      add(time, (late) => {
        host.blast(side, near, !hard || late || this.gentle)
        if (near >= 0.8 && movement.id !== 'finale') this.ringing = 0.5
      })
    }
    for (const beat of movement.flares ?? []) {
      const time = timing.at(beat)
      const hard = flashes.take(time)
      add(time, (late) => host.flare?.(!hard || late || this.gentle))
    }
    for (const { beat, beats, house, hall } of movement.lights ?? []) {
      const time = timing.at(beat)
      const over = timing.at(beat + beats) - time
      add(time, () => {
        if (house !== undefined) this.setHouse(house, over)
        if (hall) this.setHall(hall, over)
      })
    }

    this.due = []
    for (const { beat, wait = 0, line } of LINE_CUES[movement.id]) {
      const time = timing.at(beat) + wait
      this.due.push(time)
      add(time, (late) => !late && this.talk.tell(line))
    }
    if (movement.id === 'quiet') {
      const found = timing.at(mark('quiet', 'found'))
      this.due.push(found)
      add(found, () => this.talk.tell(protest.found(), true))
      add(timing.at(mark('quiet', 'creep-4')), () => {
        const { good, miss, perfect } = night.run.tally.counts
        if (perfect && !good && !miss && !night.run.strays)
          this.talk.tell(PRAISE[2]!, true)
      })
    }
    this.due.sort((a, b) => a - b)
    return plan.sort((a, b) => a.time - b.time)
  }

  /** Everything that has to be heard on the dot, in order. */
  private soundsFor(night: NightRun) {
    const { synth } = this.host
    const { movement, timing } = night
    const sounds: typeof this.sounds = []
    const written = movement.id === 'finale' ? 0.45 : 1
    for (const { beat, side, near } of movement.blasts)
      sounds.push({
        time: timing.at(beat),
        play: (at) =>
          synth.once(
            near >= 0.45 ? 'near' : 'far',
            (0.35 + near * 0.5) * written,
            {
              pan: side * 0.8,
              rate: 0.92 + 0.16 * Math.abs(Math.sin(beat * 7.3)),
              at,
            },
          ),
      })
    for (const { move, time } of night.cues) {
      const from = move === 'left' ? 0.8 : move === 'right' ? -0.8 : 0.1
      if (move === 'under') {
        sounds.push({
          time: time - 1.5,
          play: (at) => synth.once('flare', 0.5, { pan: 0.4, at }),
        })
        continue
      }
      sounds.push(
        {
          time: time - 0.34,
          play: (at) => synth.once('shot', 0.42, { pan: from, at }),
        },
        {
          time: time + 0.1,
          play: (at) => synth.once('whiz', 0.7, { pan: from * 0.7, at }),
        },
      )
    }
    if (movement.id === 'quiet')
      sounds.push({
        time: timing.at(mark('quiet', 'found')) - 0.9,
        play: (at) => synth.once('flare', 0.6, { at }),
      })
    return sounds.sort((a, b) => a.time - b.time)
  }

  // ------------------------------------------------------- places and light
  private goTo(place: NamPlace, steps: readonly number[] | 'now') {
    if (place === this.place) return
    this.place = place
    this.settle()
    this.host.place(place, steps)
    this.host.synth.setAir(AIR[place], INDOORS.includes(place) ? 0.5 : 1.4)
  }
  /** Straight there. In the dark nobody sees it change. */
  private cutTo(place: NamPlace) {
    if (place === this.place) return
    if (
      this.place === 'backstage' &&
      place === 'hall' &&
      this.hall.curtain === 1
    )
      return this.goTo(place, 'now')
    const dark = this.place === null || this.house < 0.02
    this.goTo(place, dark || this.flashes.take(this.time) ? [0] : [])
  }
  private setHouse(to: number, over: number) {
    this.lights = { from: this.house, to, at: this.clock, over }
  }
  /** The hall as he first finds it. */
  private settle() {
    this.turned.clear()
    this.setHall(HALL_OPENS[this.place ?? 'hall'] ?? {}, 0)
  }
  private setHall(cues: HallCues, over: number) {
    const now = this.hall
    for (const cue of Object.keys(cues) as HallCue[]) {
      const to = cues[cue]!
      this.turned.set(cue, { from: now[cue] ?? 0, to, at: this.clock, over })
    }
  }

  // --------------------------------------------------------- every frame
  /** One frame. Call only while the audio clock is running. */
  tick(delta: number, pose: Pose) {
    if (this.done) return
    this.age += delta
    this.clock += delta
    this.talk.tick(delta)
    if (this.playing) this.tickScene(delta, this.playing)
    else this.tickAct(delta, pose)
    this.body(delta, pose)
  }

  private sceneMoments() {
    const { moments } = this.playing!
    let moment: Moment | undefined
    while ((moment = moments[this.moments]) && this.age >= moment.at) {
      this.moments++
      this.happens(moment)
    }
  }
  private happens(moment: Moment) {
    const { synth } = this.host
    const { place, house, hall, over = 0 } = moment
    const { lamp, air, muffle, sound } = moment
    if (place) this.cutTo(place)
    if (house !== undefined) this.setHouse(house, over)
    if (hall) this.setHall(hall, over)
    if (lamp !== undefined) this.lamp = lamp
    if (air) synth.setAir(air, 0.5)
    if (muffle !== undefined) this.muffle = muffle
    sound?.(synth)
  }
  private tickScene(delta: number, scene: Scene) {
    const { synth } = this.host
    const { talk } = this
    this.time += delta
    this.beatAt = this.age * 1.2
    this.sceneMoments()
    const { tuning = [], lines, onceMore } = scene
    while (this.tuned < tuning.length && tuning[this.tuned]!.at <= this.age) {
      const { event, seconds } = tuning[this.tuned++]!
      if (this.clock >= this.politeUntil)
        synth.play(event, synth.context.currentTime, seconds)
    }
    const next = lines[this.lines]
    if (next && talk.free) {
      const { line, at = 0, gap = 0 } = next
      if (this.age >= at && (!this.lines || talk.quietFor >= gap)) {
        this.lines++
        talk.tell(line, true)
        talk.tick(0)
      }
    }
    if (this.lines < lines.length || this.stopped) return
    if (onceMore) {
      const { until, taken } = this.onceMore
      if (!until) {
        if (talk.quietFor < 0) return
        this.onceMore.until = this.age + onceMore.seconds
        if (onceMore.dims) this.setHouse(LEFT_ON, onceMore.seconds)
        return
      }
      if (taken) {
        while (this.after.length && this.age >= taken + this.after[0]!.at)
          this.happens(this.after.shift()!)
        if (talk.quietFor < 1.5) return
        if (this.age < taken + (onceMore.lasts ?? 0)) return
      } else if (this.age < until) return
      if (!this.next()) this.done = true
      return
    }
    const into = this.parts[this.at + 1]
    const lead = into?.kind === 'act' ? LEAD : 0
    if (this.age >= scene.seconds - lead && talk.quietFor >= -lead)
      if (!this.next()) this.done = true
  }

  private tickAct(delta: number, pose: Pose) {
    const { host, night, movement } = this
    const { synth, clock } = host
    clock.pump()
    // The audio clock steps; the picture glides after it.
    this.raw += delta
    const off = clock.heard - this.raw
    this.raw += Math.abs(off) > 0.08 ? off : off * 0.12
    const { waits } = night
    const time = Math.min(this.raw, waits ?? this.raw)
    this.time = time
    this.beatAt = night.timing.beat(time)
    const sounding = clock.time
    while (
      this.sounds.length &&
      this.sounds[0]!.time < sounding + SOUND_AHEAD
    ) {
      const sound = this.sounds.shift()!
      if (sound.time < sounding - 0.1) continue
      sound.play(synth.context.currentTime + Math.max(0, sound.time - sounding))
    }
    while (this.plan.length && time >= this.plan[0]!.time) {
      const { time: due, go } = this.plan.shift()!
      go(time - due > LATE)
    }

    this.hearRoom(delta, time)
    const { missed, events } = night.tick(time, pose)
    if (missed.length) {
      for (const note of missed) this.glow.lapse(night.shares[note])
      this.missedInARow += missed.length
      if (movement.id === 'quiet') this.protest.missed()
    }
    if (waits !== null && this.raw - waits > PATIENCE) {
      const event = night.ringLast()
      if (event) events.push(event)
    }
    for (const event of events) this.happen(event)
    if (this.stopped) return
    this.climb()
    this.chat()
    this.applaud(this.raw - night.length)
  }
  /** The room he is really in, while he has to be quiet and has a microphone on. */
  private hearRoom(delta: number, time: number) {
    if (!this.listening) return
    if (!this.night.hiding(time)) return this.listen(false)
    const loud = this.host.room?.(delta) ?? null
    if (loud === null) return
    this.night.hear(loud, delta, time)
    this.still = loud > 0 ? 0 : this.still + delta
    if (this.still > STILL_FOR) this.protest.stillRoom()
  }
  /** Another step up, for as long as he has kept time. */
  private climb() {
    const { step } = this.glow
    if (step > this.step) {
      const glow = this.gentle || !this.flashes.take(this.time)
      this.host.surge?.(step, glow)
      this.host.pop(glowWord(step), 'gold', 1)
    }
    // A lapse or two is no reason to say it all again.
    const holds = (GLOW_STEPS[this.step - 1] ?? 0) - 0.12
    if (step > this.step || this.glow.kept < holds) this.step = step
  }
  private happen(event: NightEvent) {
    const { host, night } = this
    if (event.kind === 'warned') return this.protest.warn(event.of)
    if (event.kind === 'stopped') {
      if (this.falls && !this.stopped) this.breakOff(event.why)
      return
    }
    if (this.stopped) return
    if (event.kind === 'helped') {
      this.ting(event.lane, 0.8, 'good')
      return host.pop(helpedWord(this.pops++), 'gold', event.lane)
    }
    if (event.kind === 'clear')
      return host.pop(clearWord(night.clears), 'gold', 1)
    this.glow.lapse()
    host.flinch(this.gentle || !this.flashes.take(this.time))
    host.pop(flinchWord(night.flinches), 'miss', 1)
    host.synth.once('ricochet', 0.5)
    host.synth.once('ringing', 0.35)
    this.ringing = 1
  }
  /** The end of an act: into the next part, or the house if it is the last. */
  private applaud(over: number) {
    const last = this.at === this.parts.length - 1
    if (this.night.waits !== null) return
    if (this.movement.id === 'finale') {
      this.rungAt ??= this.clock
      // Its hush belongs to the bow, when there is one.
      over = last ? this.clock - this.rungAt - HUSH : Infinity
    }
    if (!last) {
      if (over > TAIL) this.next()
      return
    }
    const { synth } = this.host
    if (over > 0.4 && !this.applauded) {
      this.applauded = true
      synth.crowd('applause', 1.1, 7)
      if (this.movement.id === 'finale') synth.crowd('cheer', 0.9, 6)
    }
    if (over > LAST_TAIL) this.done = true
  }

  /** What nobody could have written down beforehand. */
  private chat() {
    const { talk, protest, movement } = this
    if (!talk.free) return
    const { id } = movement
    for (const { deed, count, line } of DEEDS[id]) {
      if (this.deeds.has(line.id) || !this.roomFor(line)) continue
      const done = {
        struck: this.struckOnce,
        inARow: this.night.run.tally.combo,
        missedInARow: this.missedInARow,
        flinched: this.night.flinches,
      }[deed]
      if (done < count) continue
      this.deeds.add(line.id)
      return talk.tell(line)
    }
    if (this.place !== 'quiet') return
    const line = protest.next
    if (!line || !this.roomFor(line)) return
    if (protest.warned) this.night.noise?.told()
    protest.take()
    talk.tell(line)
  }
  /** Whether a line would be over before the next written one. */
  private roomFor(line: FriendLine): boolean {
    const next = this.due.find((time) => time > this.time)
    const ends = this.time + spokenSeconds(line.text, line.speed) + 0.3
    return next === undefined || ends < next
  }

  private body(delta: number, pose: Pose) {
    const { synth } = this.host
    const wet = this.place === 'marsh'
    if (pose.low !== this.wasLow) {
      this.wasLow = pose.low
      if (wet) synth.once(pose.low ? 'splash' : 'drip', 0.7)
    }
    this.ringing = Math.max(0, this.ringing - delta * 0.55)
    // The orchestra loses its place, and begins to go under.
    const unsure =
      this.playing || this.orchestra >= UNSURE ? 0 : 1 - this.orchestra / UNSURE
    const cotton = Math.max(
      this.muffle,
      unsure * 0.42,
      wet && pose.low ? 0.9 : this.ringing * 0.85,
    )
    if (Math.abs(cotton - this.cotton) > 0.015) {
      this.cotton = cotton
      synth.setCotton(cotton, this.playing ? 0.4 : 0.08)
    }
    if (this.playing) return
    const { nerve } = this.night
    if (nerve < 0.42 && this.age > this.heartAt) {
      synth.once('heart', 0.75 * (1 - nerve / 0.6))
      this.heartAt = this.age + 0.62 + nerve * 0.6
    } else if (this.heartAt - this.age > 2) this.heartAt = 0
    if (this.breathing && this.age > this.breathAt) {
      synth.once('breath', 0.6)
      this.breathAt = this.age + 5
    } else if (this.breathAt - this.age > 6) this.breathAt = 0
  }

  // -------------------------------------------------------------- hands
  private ting(lane: number, velocity: number, look: StrikeLook) {
    const { synth } = this.host
    synth.strike('triangle', lane, velocity * (1 + 0.2 * this.glow.power))
    let glow = this.gentle
    if (this.place === 'dark' && look !== 'stray' && !this.playing) {
      synth.once('shot', 0.24, { pan: (lane - 1) * 0.3, rate: 1.12 })
      glow ||= !this.flashes.take(this.time)
    }
    this.host.struck(lane, look, glow)
  }

  /** `at` is when the hand landed, in song time. */
  strike(lane: number, at = this.time) {
    const { night, host } = this
    if (this.done || this.age < 0.3) return
    if (this.stopped) {
      // One ting is as good as a word.
      if (this.age > TING_AFTER) this.retry()
      return
    }
    const { lanes } = night.chart
    const near = lanes.includes(lane) ? lane : lanes[0]!
    if (this.playing) return this.ringOut(near, this.playing)
    // One lane takes any strike, and so does the last note of all.
    const waiting = night.waits !== null && this.time >= night.waits
    const played = lanes.length === 1 || waiting ? near : lane
    if (!lanes.includes(played)) return
    const outcome = night.strike(played, at)
    const quiet = this.place === 'quiet'
    this.strikes++
    this.struckOnce++
    switch (outcome.kind) {
      case 'extra':
        this.ting(played, 0.75, 'roll')
        if (this.strikes % 3 === 0)
          host.pop(extraWord(this.pops++), 'good', played)
        return
      case 'roll':
        return this.ting(played, 0.78, 'roll')
      case 'stray':
        this.glow.lapse()
        if (quiet) this.protest.stray()
        this.ting(played, 0.75, 'stray')
        return host.pop(quiet ? quietWord(6) : 'Unwritten', 'miss', played)
      case 'hit': {
        const perfect = outcome.judgement === 'perfect'
        this.missedInARow = 0
        this.glow.hit(night.shares[outcome.index]!, perfect)
        if (quiet) this.protest.hit(perfect)
        this.ting(played, quiet ? 1.15 : 1, perfect ? 'perfect' : 'good')
        host.pop(
          outcome.goldenDone
            ? 'Golden!'
            : quiet
              ? quietWord(this.pops++)
              : perfect
                ? hitWord(this.place ?? 'hall', this.pops++)
                : 'Good',
          outcome.goldenDone ? 'gold' : perfect ? 'perfect' : 'good',
          played,
        )
      }
    }
  }
  /** Between acts nothing is written: it is heard, and it counts for nothing. */
  private ringOut(lane: number, { onceMore }: Scene) {
    this.ting(lane, 0.8, 'roll')
    this.politeUntil = this.clock + 2.2
    if (!onceMore || !this.onceMore.until || this.onceMore.taken) return
    this.onceMore.taken = this.age
    this.after = [...(onceMore.then ?? [])]
    this.talk.tell(onceMore.line, true)
    this.talk.tick(0)
  }
  /** One slow breath; or, between acts, on to the next part. */
  breathe(): boolean {
    if (this.done) return false
    if (this.playing) return this.skip()
    if (!this.night.breathe()) return false
    this.breathAt = 0
    return true
  }
  private skip(): boolean {
    const hurried = this.clock - this.lastPress < MASHED
    this.lastPress = this.clock
    if (hurried || this.age < MASHED || !this.canSkip) return false
    this.host.hush()
    this.host.synth.stopBed()
    this.talk.clear()
    if (!this.next(true)) this.done = true
    return true
  }
  stop() {
    const { synth, clock } = this.host
    this.listen(false)
    this.host.hush()
    clock.stop()
    synth.stopBed()
    synth.stopAir()
    synth.setCotton(0)
  }
}
