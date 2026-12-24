// The ward's sounds without the ward: any scene, any number of babies, any layer by itself,
// any one event, any one take. For whoever has to decide whether a noise is the right noise.
import type { Origin, Recipe } from '../organicOrchestra/recipe'
import { idOf, originOf } from '../organicOrchestra/recipe'
import type { Play } from '../organicOrchestra/orchestra'
import { CUES } from './foley'
import { MISHAPS } from './mishaps'
import { ring } from './places'
import type { Vec3 } from './math'
import { LAYERS, SCENES } from './score'
import type { Act, Ward } from './score'
import { fresh } from './shift'
import type { State } from './shift'
import { Sound } from './sound'
import type { SoundOptions } from './sound'

export const ACTS = Object.keys(SCENES) as Act[]
export { CUES, LAYERS, MISHAPS, SCENES }
/** What somebody has set up to listen to. */
export type Setting = {
  act: Act
  far: number
  awake: number
  asleep: number
  bustle: number
}
const EAR: Vec3 = [0, 1.55, -0.35],
  AHEAD: Vec3 = [0, 0, 1]
export class Audition {
  readonly sound: Sound
  readonly state: State = fresh()
  setting: Setting = {
    act: 'orientation',
    far: 0.3,
    awake: 0,
    asleep: 0,
    bustle: 0.3,
  }
  playing = false
  private quiet = 9
  constructor(ctx: AudioContext | null, options: SoundOptions = {}) {
    this.sound = new Sound(ctx, options)
  }
  /** What the score is told. */
  get ward(): Ward {
    const { act, far, awake, asleep, bustle } = this.setting,
      spot = (i: number): Vec3 =>
        ring(i * 137.5 - 180, 0.7 + (i % 3) * 0.35, (i * 0.37) % 1.9),
      some = (n: number, from: number) =>
        Array.from({ length: n }, (_, i) => ({
          id: from + i,
          at: spot(from + i),
        }))
    return {
      act,
      step: 'open',
      far,
      awake: some(awake, 0),
      asleep: some(Math.min(asleep, 12 - awake), awake),
      jar: act === 'lullaby' ? Math.round(far * 12) : 0,
      machine: act === 'loading' ? Math.round(far * 12) : 0,
      ripe: act === 'incubation' ? far : 0,
      blend: act === 'blending' ? far : 0,
      power: act !== 'plumbing' || far > 0.5,
      bustle,
      tune: this.quiet < 4,
      dennis: [0.95, 1.35, 0.75],
      mother: [0, 1.1, 1.25],
      jarAt: ring(-30, 0.8, 0.5),
    }
  }
  /** Once a frame. */
  update(dt: number) {
    this.quiet += dt
    const o = this.sound.orchestra,
      w = this.ward
    if (this.playing) {
      o.update(w, { at: EAR, ahead: AHEAD }, dt)
      this.sound.mischief(w, dt)
    }
  }
  start() {
    this.playing = true
    this.sound.orchestra.downbeat()
  }
  stop() {
    this.playing = false
  }
  /** Something happens, as it would in the ward. */
  cue(what: string, much = 1, who = 0) {
    if (what === 'note' || what === 'rib') this.quiet = 0
    if (!this.playing)
      this.sound.orchestra.scene = SCENES[this.setting.act](this.ward)
    this.sound.hear(
      {
        what,
        at: [0.4, 1.1, 0.7],
        much,
        note: this.sound.orchestra.dice.pick([0, 4, 7, 12]),
        who,
      },
      this,
      this.ward,
    )
  }
  mishap(id: string) {
    const g = MISHAPS.find((m) => m.id === id)
    if (!g) return
    const o = this.sound.orchestra
    for (const [recipe, steps, much = 1, how = {}] of g.beats)
      o.play(recipe, {
        at: [2, 1.4, -1.2],
        bus: 'toon',
        off: g.tags[0] !== 'deep',
        ...how,
        much,
        after: steps * o.sixteenth,
        why: id,
      })
  }
  /** One take, made now if it must be, however it is wanted. */
  take(recipe: string, take: number, how: Play & { halves?: number } = {}) {
    const { shelf, desk } = this.sound,
      t = shelf.make(idOf(recipe, take)),
      { halves = 0, ...rest } = how
    void rest
    const pan = Math.max(-0.85, Math.min(0.85, (how.at?.[0] ?? 0) * 0.5))
    return desk.play({
      take: t,
      at: desk.now + 0.01,
      rate: 2 ** (halves / 12),
      gain: (how.much ?? 1) * 0.9,
      bus: 'foley',
      pan,
      dull: how.off ? 2600 : how.inside ? 700 : 20000,
      wet: how.off ? 0.7 : 0.12,
      rank: 9,
      why: 'audition',
    })
  }
  recipe(id: string): Recipe | undefined {
    return this.sound.shelf.recipes.get(id)
  }
  origin(id: string, take: number): Origin {
    return originOf(
      this.sound.shelf.recipes.get(id)!,
      take,
      this.sound.shelf.rate,
    )
  }
  dispose() {
    this.sound.dispose()
  }
}
