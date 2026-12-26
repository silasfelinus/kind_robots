// What the ward sounds like: the Organic Orchestra (../organic-orchestra), with this game's
// voices, this game's score and an answer to everything that can happen here. A page gives it
// an AudioContext and calls it once a frame.
import { Answer } from '../organicOrchestra/answer'
import { BODY } from '../organicOrchestra/body'
import { PaperDesk, WebDesk } from '../organicOrchestra/desk'
import type { Desk } from '../organicOrchestra/desk'
import { Offstage } from '../organicOrchestra/gags'
import { decodeKit, fetchKit, originsOf, unpack } from '../organicOrchestra/kit'
import type { Kit } from '../organicOrchestra/kit'
import { MACHINE } from '../organicOrchestra/machine'
import { Orchestra } from '../organicOrchestra/orchestra'
import type { Play } from '../organicOrchestra/orchestra'
import { Shelf, stockUp } from '../organicOrchestra/shelf'
import type { ShelfOptions } from '../organicOrchestra/shelf'
import { TOON } from '../organicOrchestra/toon'
import { rung } from '../organicOrchestra/theory'
import { FOLEY, kindOf } from './foley'
import type { Cue } from './foley'
import type { Game, Heard } from './game'
import type { Vec3 } from './math'
import type { State } from './shift'
import { MISHAPS } from './mishaps'
import { BREAK, SCORE, lungs, wardOf } from './score'
import type { Ward } from './score'
import { KITCHEN, INSTEAD } from './kitchen'
import { VOICES } from './voices'

export const BOOKS = [KITCHEN, BODY, MACHINE, TOON, VOICES] as const
/** What is wanted before anybody has done anything. */
export const FIRST = [
  'lub',
  'dub',
  'grumble',
  'bloop',
  'drip',
  'tick-wet',
  'airs',
  'breath-bass',
  'sigh-horn',
  'mum-in',
  'mum-out',
  'mum-hee',
  'dad-in',
  'dad-out',
  'dad-hee',
  'gulp-pizz',
  'kiss-pizz',
  'squelch-piano',
  'nose-flute',
  'drip-triangle',
  'squish',
  'inhale',
  'exhale',
  'beep',
  'chime',
  'tiptoe',
  'tick',
  'mum-hello',
  'dad-proud',
  'stab',
  'reso',
  'skronk',
  'door-slide',
  'ding',
  'mum-coo',
  'mum-giggle',
  'dad-hm',
  'dad-chat',
  'mum-chat',
  'poff',
  'ratchet',
  'tickle-run',
  'zap-low',
  'grab',
  'kiss',
  'squelch',
  'let-go',
  'raspberry',
  'creak',
  'suck',
  'clink',
  'gurgle',
  'tummy',
  'burble',
  'gloop',
  'blup',
] as const
/** Talking over somebody who is being taught a tune is rude, and so is humming another. */
const TUNEFUL = new Set(['scale', 'tune', 'call'])
/** Notes, and whatever hums them. */
const CLUES = new Set([
  'note',
  'rib',
  'listen',
  'hum-dennis',
  'hum-mother',
  'hum-egg',
  'tile-hollow',
])
/** How many of one thing may be told in the same moment. */
const AT_ONCE = 9

/** What a machine can carry: an old headset gets a third of the library, and fewer voices at once. */
export const FITS = {
  full: { share: 0.7, voices: 40 },
  headset: { share: 0.5, voices: 36 },
  small: { share: 0.35, voices: 28, rate: 24000 },
} as const
/** Puts the recordings on the shelf, once somebody has fetched them. */
export const serveKitchen = (
  shelf: Shelf,
  kit: Kit,
  long: Float32Array,
  rate = kit.rate,
) => shelf.stock(unpack(kit, long, rate), originsOf(kit), INSTEAD)
/** The recordings, by the name the files are kept under. */
export const KIT = 'squish-band'
export type Larder = {
  shelf: Shelf
  close: () => void
  /** Whether the recordings came. */ ready: Promise<boolean>
}
/** How long to wait for the recordings before making do, in milliseconds. */
const PATIENCE = 15_000
/** Starts making sounds before anybody is in the room to hear one. What there are recordings of is fetched; the rest is made here, and all of it if they do not come. */
export function larder(
  hire: () => Worker,
  options: ShelfOptions & {
    /** Where to look for the recordings. */ places?: readonly string[]
  } = {},
): Larder {
  const shelf = new Shelf(BOOKS, options)
  let stop = () => {},
    closed = false,
    made = false
  const make = () => {
    if (closed || made) return
    made = true
    stop = stockUp(shelf, shelf.list(FIRST), hire)
  }
  const ready = !options.places?.length
    ? Promise.resolve(false)
    : fetchKit(options.places)
        .then(async (got) => {
          if (!got) return false
          serveKitchen(
            shelf,
            got.kit,
            await decodeKit(got.kit, got.sound, shelf.rate),
            shelf.rate,
          )
          return true
        })
        .catch(() => false)
  if (options.places?.length) {
    const late = setTimeout(make, PATIENCE)
    void ready.then(() => {
      clearTimeout(late)
      make()
    })
  } else make()
  return {
    shelf,
    close: () => {
      closed = true
      stop()
    },
    ready,
  }
}
export type SoundOptions = ShelfOptions & {
  /** Sounds made elsewhere. Without one they are made here, in between. */ hire?: () => Worker
  voices?: number
  head?: boolean
  to?: AudioNode
  desk?: Desk
  shelf?: Shelf
}
export class Sound {
  readonly shelf: Shelf
  readonly desk: Desk
  readonly orchestra: Orchestra<Ward>
  readonly offstage: Offstage
  readonly answer: Answer
  private turn = 0
  /** What was asked for that nobody has written a sound for. */ readonly unheard =
    new Map<string, number>()
  readonly told = new Map<string, number>()
  private readonly rows = new Map<string, { n: number; at: number }>()
  private bustle = 0
  private quiet = 99
  private riot = 1
  private riotAt = 0
  private corridor = 14
  private clue = 0
  private readonly stop: () => void
  private music = 1
  private loud = 1
  ward: Ward | null = null
  constructor(ctx: AudioContext | null, options: SoundOptions = {}) {
    this.shelf = options.shelf ?? new Shelf(BOOKS, options)
    this.desk =
      options.desk ??
      new WebDesk(ctx!, {
        rate: this.shelf.rate,
        ...(options.voices ? { voices: options.voices } : {}),
        ...(options.head ? { head: true } : {}),
        ...(options.to ? { to: options.to } : {}),
      })
    this.orchestra = new Orchestra<Ward>(this.shelf, this.desk, SCORE, {
      hall: 0.3,
    })
    this.offstage = new Offstage(
      this.orchestra as unknown as Orchestra<never>,
      MISHAPS,
      this.orchestra.dice,
    )
    this.answer = new Answer(this.orchestra.dice)
    this.stop = options.shelf
      ? () => {}
      : stockUp(
          this.shelf,
          this.shelf.list(FIRST),
          options.hire ??
            (() => {
              throw new Error('nobody to hire')
            }),
        )
  }
  /** Both from 0 to 1. */
  volume(music: number, sounds: number) {
    this.music = music
    this.loud = sounds
    this.desk.volume(music, sounds)
  }
  /** Both ears properly, for as long as somebody is wearing them. */
  set worn(on: boolean) {
    if (this.desk instanceof WebDesk) this.desk.head = on
  }
  get volumes(): readonly [number, number] {
    return [this.music, this.loud]
  }
  dispose() {
    this.stop()
    this.desk.dispose()
  }

  /** Once a frame: what was heard, and whatever goes on by itself. Empties what it has heard. */
  update(game: Game, dt: number, at: Readonly<Vec3>, ahead: Readonly<Vec3>) {
    const o = this.orchestra
    if (!this.desk.awake) {
      game.heard.length = 0
      game.breath = null
      return
    }
    this.quiet += dt
    this.clue = Math.max(0, this.clue - dt)
    this.bustle = Math.max(0, this.bustle - dt * 0.22)
    const step = game.shift.step,
      tune =
        this.quiet < 4 || this.clue > 0 || (TUNEFUL.has(step) && !game.amok),
      w = (this.ward = wardOf(game, Math.min(1, this.bustle), tune))
    const act = o.scene.name
    o.update(w, { at: [...at], ahead: [...ahead] }, dt)
    // A riot starts on the first beat of a bar, and so does a party.
    if (
      act !== o.scene.name &&
      ['Population explosion', 'Discharge'].includes(o.scene.name)
    )
      o.downbeat()
    let n = 0
    for (const h of game.heard)
      if (n++ < AT_ONCE || CLUES.has(h.what)) this.hear(h, game, w)
    game.heard.length = 0
    this.mischief(w, dt)
    this.join(w, step)
    const bars = o.bars
    game.breath = bars === null ? null : lungs(w, Math.max(0, bars))
  }
  /** One thing that happened, answered. */
  hear(h: Heard, g: { readonly state: State }, w: Ward) {
    const o = this.orchestra,
      now = this.desk.now,
      last = this.rows.get(h.what),
      row = last && now - last.at < 1.6 ? last.n + 1 : 0
    this.rows.set(h.what, { n: row, at: now })
    this.told.set(h.what, (this.told.get(h.what) ?? 0) + 1)
    this.bustle = Math.min(1.2, this.bustle + 0.09)
    const say = FOLEY[h.what]
    if (!say) {
      this.unheard.set(h.what, (this.unheard.get(h.what) ?? 0) + 1)
      return
    }
    if (CLUES.has(h.what)) {
      if (h.what === 'note' || h.what === 'rib') {
        this.quiet = 0
        this.answer.hear(h.note ?? 0, now)
      }
      this.clue = Math.max(this.clue, 1.4)
      o.bow(0.2, 1.1)
    }
    const from = h.at,
      play =
        (at: Readonly<Vec3>, bus: Play['bus']) =>
        (id: string, how: Play = {}) => {
          o.play(id, {
            at,
            ...(bus ? { bus } : {}),
            ...how,
            much: (how.much ?? 1) * (0.55 + 0.45 * h.much),
            why: how.why ?? h.what,
          })
        },
      kid = kindOf(h.who),
      big = (h.who ?? 0) >= 6 ? 0.86 : 1
    const q: Cue = {
      h,
      row,
      nth: this.told.get(h.what)!,
      o,
      off: this.offstage,
      g,
      w,
      p: play(from, 'foley'),
      t: play(from, 'toon'),
      mum: play([0, 1.85, 1.1], 'voice'),
      dad: play(w.dennis, 'voice'),
      kid: (word, how = {}) =>
        play(from, 'voice')(`${kid}-${word}`, {
          ...how,
          speed: (how.speed ?? 1) * big,
        }),
      up: (i, low = 0) => rung(o.chord, low, i),
    }
    say(q)
  }
  /** Whoever is not teaching anybody anything is glad to join in. */
  private join(w: Ward, step: string) {
    const o = this.orchestra
    if (TUNEFUL.has(step) || o.hushed) {
      this.answer.forget()
      return
    }
    const r = this.answer.reply(this.desk.now, o.sixteenth)
    if (!r) return
    const kid = w.awake.length ? w.awake[this.turn % w.awake.length]! : null,
      who: readonly [string, Readonly<Vec3>, number][] = [
        ['mum-hum', [0, 1.85, 1.1], 0],
        ['dad-hum', w.dennis, 0],
        ...(kid
          ? [[`${kindOf(kid.id)}-note`, kid.at, 0] as [string, Vec3, number]]
          : []),
      ],
      [id, at, up] = who[this.turn++ % who.length]!,
      start = o.moment('beat') - this.desk.now
    for (const n of r.notes)
      o.play(id, {
        note: n.note + up,
        at,
        bus: 'voice',
        after: start + n.steps * o.sixteenth,
        stop: 0.6,
        out: 0.1,
        why: 'answer',
      })
    if (r.how === 'nearly')
      o.play('dad-hm', {
        at: w.dennis,
        bus: 'voice',
        after: start + (r.notes[r.notes.length - 1]!.steps + 4) * o.sixteenth,
        why: 'answer',
      })
  }
  /** What nobody did, and everybody hears. */
  mischief(w: Ward, dt: number) {
    const o = this.orchestra,
      d = o.dice,
      wall = (): Vec3 => {
        const a = d.between(1.7, 4.6)
        return [Math.sin(a) * 2.6, d.between(0.4, 2.4), Math.cos(a) * 2.6]
      }
    if (w.act === 'outbreak' && w.awake.length > 1) {
      this.riot -= dt
      const many = w.awake.length / 12,
        much = 0.95 + 0.35 * many,
        stop = o.turn(...BREAK) + o.sixteenth * 2,
        soon = stop - this.desk.now
      // The big ones are kept for when the band stops; the small ones go wherever there is room.
      if (soon < 0.6 && stop > this.riotAt + 1 && !o.hushed) {
        this.riotAt = stop
        this.offstage.tell('riot', wall(), {
          least: many > 0.35 ? 0.4 : 0,
          most: 0.3 + many,
          much,
          from: stop,
          over: true,
        })
      } else if (
        this.riot <= 0 &&
        soon > 1.6 &&
        !this.offstage.busy &&
        !o.hushed
      ) {
        this.offstage.tell('riot', wall(), { most: 0.35, much, when: 'beat' })
        this.riot = d.between(0.9, 2.4) / Math.max(0.35, many)
      }
    } else if (
      w.act === 'orientation' ||
      w.act === 'examination' ||
      w.act === 'incubation' ||
      w.act === 'plumbing' ||
      w.act === 'lullaby'
    ) {
      this.corridor -= dt
      if (this.corridor <= 0 && !w.tune && !this.offstage.busy) {
        this.offstage.tell('corridor', wall(), {
          much: w.act === 'lullaby' ? 0.5 : 0.8,
          when: 'beat',
        })
        this.corridor = d.between(22, 46)
      }
    }
  }
}
export { PaperDesk }
