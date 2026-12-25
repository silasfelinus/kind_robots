// The Mutation Laboratory as its visitor has it: the rack with everything there is
// on it, whoever they would turn into beside it, the dummies' health, and the
// codes that builds travel in. The room and its rules are packages/wizbattle/lab.ts;
// what is on the rack is wizRack.ts. On the page the rack fills the picture and a
// mouse, a thumb, keys or a controller press it. In a headset it stands in the
// room, called and sent away with a pull at the wrist, and never hangs in front of a face.
import { TransformNode } from './babylon'
import type { Mesh, Node, Scene } from './babylon'
import type { Arena, Vec3 } from '../rules/arena'
import {
  SHELVES,
  STARTERS,
  codeOf,
  nameOf,
  parseShelf,
  readCode,
} from '../rules/builds'
import type { Shelf } from '../rules/builds'
import { LAB, Lab } from '../rules/lab'
import type { Manner } from '../rules/lab'
import { Lesson } from '../rules/lesson'
import type { WizEvent } from '../rules/match'
import {
  COMBOS,
  FAMILIES,
  comboOf,
  makes,
  mutationOf,
  ranksOf,
} from '../rules/mutations'
import type { ComboId, WeaponId } from '../rules/mutations'
import { rgb } from './wizArena'
import type { Rgb } from './wizArena'
import { coatOf, growBody } from './wizBodies'
import type { Flesh } from './wizBodies'
import type { WizFx } from './wizFx'
import {
  HOT,
  INK,
  LIME,
  LOUD,
  PAPER,
  PLAIN,
  SIGN,
  drips,
  fit,
  rowsOf,
  slab,
  wrap,
} from './wizHud'
import { stepTo } from './wizPad'
import {
  NOTE,
  RACK,
  TABS,
  hintOf,
  missing,
  rackAt,
  rackButtons,
  saysOf,
  setsOff,
  sheets,
} from './wizRack'
import type { Page, RackButton, RackView } from './wizRack'
import { make } from './wizStage'

type Ctx = CanvasRenderingContext2D
type Board = {
  readonly mesh: Mesh
  readonly wide: number
  readonly tall: number
  paint(key: string, paint: (c: Ctx) => void): void
  dispose(): void
}
type Body = {
  readonly root: TransformNode
  stride: number
  light: Rgb
  grow(key: string, make: () => Flesh): void
  show(on: boolean): void
  dispose(): void
}
export type LabHost = {
  board(
    name: string,
    size: { width: number; height: number },
    wide: number,
    front: boolean,
  ): Board
  figure(name: string): Body
  /** What the room is part of; the rack hangs in front of whoever called it. */
  arena: Node
  /** The rack is up or away: the mouse is free or taken, and thumbs have their buttons or not. */
  rack(open: boolean): void
  say(text: string, line: string, color: string, seconds: number): void
  click(good: boolean): void
  leave(): void
  /** Something of the page over the picture. */
  add(node: HTMLElement): void
}
const LAB_KEY = 'wizbattle.lab.v1'
const load = (): Shelf => {
  try {
    return parseShelf(JSON.parse(localStorage.getItem(LAB_KEY) ?? 'null'))
  } catch {
    return parseShelf(null)
  }
}
const save = (shelf: Shelf) => {
  try {
    localStorage.setItem(LAB_KEY, JSON.stringify(shelf))
  } catch {
    /* kept for the visit */
  }
}
/** A combination that somebody has set off, in here or in a match, has its name on the rack from then on. */
export function comboFound(id: ComboId) {
  const shelf = load()
  if (!shelf.found.includes(id)) save({ ...shelf, found: [...shelf.found, id] })
}
const WRONG = {
  'not-one': [
    'That is no code',
    'It begins with WIZ and is all letters and a few digits.',
  ],
  miscopied: [
    'Something is missing',
    'A letter or two went astray. Copy the whole of it again.',
  ],
  newer: [
    'Newer than this page',
    'It has a mutation in it that is not here yet. Load the page again.',
  ],
} as const

/** What is on the picture, and from where. `base` is how far the eyes have been moved off a floor by the rules. */
export type LabFrame = {
  /** Free of the walls: in third person they give way to whoever looks. */ free?: boolean
  eye: Vec3
  yaw: number
  base: number
  fov: number
  aspect: number
  immersive: boolean
  seconds: number
  now: number
  words(what: 'jump' | 'rack' | 'reset'): string
}
export class WizLab {
  rules!: Lab
  on = false
  open = false
  pointed: string | null = null
  private page: Page = TABS[0]!
  private sheet = 0
  private typed = ''
  private shelf = load()
  private readonly rack: Board
  private readonly note: Board
  private readonly sign: Board
  private readonly stand: TransformNode
  private readonly glow: Board
  private readonly dot: Board
  private readonly self: Body
  /** Where the rack stands, which way it is read, how far off it was hung and how high over the rules' own height. */
  private at: Vec3 = [0, 0, 0]
  private yaw = 0
  private far = 2
  private up = 0
  private size = 1
  private fresh = false
  private readonly panel: HTMLElement | null = null
  private readonly field: HTMLInputElement | null = null
  private readonly word: HTMLElement | null = null
  constructor(
    scene: Scene,
    parent: Node,
    private readonly host: LabHost,
  ) {
    this.stand = new TransformNode('wiz-rack', scene)
    this.stand.parent = parent
    this.rack = host.board('rack', RACK, 2.2, true)
    this.note = host.board('rack-note', NOTE, 2.2, true)
    this.sign = host.board('lab-sign', { width: 1536, height: 384 }, 9, false)
    const { rack, note } = this,
      low = -(rack.tall + note.tall) / 2
    rack.mesh.parent = note.mesh.parent = this.stand
    rack.mesh.position.set(0, low + note.tall + rack.tall / 2, 0)
    note.mesh.position.set(0, low + note.tall / 2 - 0.012, 0)
    this.sign.mesh.parent = host.arena
    // What lights up on them is painted over them, wherever on them that is.
    rack.mesh.alphaIndex = note.mesh.alphaIndex = 30
    const lit = (
      name: string,
      size: { width: number; height: number },
      wide: number,
      paint: (c: CanvasRenderingContext2D) => void,
    ) => {
      const b = host.board(name, size, wide, true)
      b.paint('once', (c) => {
        c.clearRect(0, 0, size.width, size.height)
        paint(c)
      })
      b.mesh.alphaIndex = 40
      b.mesh.parent = this.stand
      return b
    }
    this.glow = lit('rack-glow', { width: 256, height: 128 }, 1, (c) => {
      c.fillStyle = 'rgba(255, 247, 192, 0.2)'
      c.fillRect(0, 0, 256, 128)
      c.strokeStyle = '#fff7c0'
      c.lineWidth = 10
      c.strokeRect(5, 5, 246, 118)
    })
    this.dot = lit('rack-dot', { width: 64, height: 64 }, 0.03, (c) => {
      c.fillStyle = '#ffffff'
      c.strokeStyle = '#20102e'
      c.lineWidth = 8
      c.beginPath()
      c.arc(32, 32, 26, 0, Math.PI * 2)
      c.fill()
      c.stroke()
    })
    this.self = host.figure('would-be')
    if (typeof document !== 'undefined') {
      const panel = (this.panel = make('section', 'wiz-code')),
        title = make('h2', '', 'A build in a code'),
        field = (this.field = make('input', '')),
        word = (this.word = make('p', '')),
        row = make('div', '')
      panel.setAttribute('aria-label', 'Build codes')
      panel.hidden = true
      field.type = 'text'
      field.name = 'wiz-code'
      field.placeholder = 'WIZ-…'
      field.autocomplete = 'off'
      field.spellcheck = false
      field.setAttribute('autocapitalize', 'characters')
      field.setAttribute('aria-label', 'A code from a friend')
      word.setAttribute('role', 'status')
      const button = (name: string, act: () => void) => {
        const b = make('button', '', name)
        b.addEventListener('click', act)
        return b
      }
      row.append(
        button('Put it on', () => {
          if (this.use(field.value)) this.ask(false)
          else word.textContent = this.wrong
        }),
        button('Back', () => this.ask(false)),
      )
      field.addEventListener('keydown', (event) => {
        event.stopPropagation()
        if (event.key === 'Enter')
          (row.firstElementChild as HTMLButtonElement).click()
        if (event.key === 'Escape') this.ask(false)
      })
      panel.append(
        title,
        make(
          'p',
          '',
          'Paste what a friend sent you. It is checked before it is put on, and what you have on now is one Undo away.',
        ),
        field,
        word,
        row,
      )
      host.add(panel)
    }
    this.hide()
  }
  private hide() {
    this.stand.setEnabled(false)
    this.sign.mesh.setEnabled(false)
    this.self.show(false)
  }

  // --- In and out -----------------------------------------------------------------
  enter(coat: number) {
    this.shelf = load()
    const last = readCode(this.shelf.last)
    this.rules = new Lab(
      (Math.random() * 2 ** 31) | 0,
      coat,
      'taken' in last ? last.taken : [],
    )
    this.on = true
    this.open = false
    this.typed = ''
    this.pointed = null
    if (this.page === 'code' || this.page === 'three') this.page = TABS[0]!
    const { arena } = this.rules.match
    this.sign.mesh.position.set(0, 5.62, arena.depth / 2 - 10.1)
    this.sign.paint('sign', paintSign)
    this.sign.mesh.setEnabled(true)
    this.show(true)
  }
  exit() {
    if (!this.on) return
    this.keep()
    this.on = this.open = false
    this.ask(false)
    this.hide()
  }
  private keep() {
    this.shelf = {
      ...load(),
      last: codeOf(this.rules.taken),
      kept: this.shelf.kept,
      taught: this.shelf.taught,
    }
    save(this.shelf)
  }
  show(open: boolean) {
    if (open === this.open || (!open && this.page === 'three')) return
    this.open = open
    this.fresh = open
    this.pointed = null
    this.rules.calm = open
    if (!open) this.keep()
    this.host.rack(open)
  }
  get view(): RackView {
    const { rules, shelf } = this
    return {
      page: this.page,
      sheet: this.sheet,
      taken: rules.taken,
      undo: rules.undoes,
      manner: rules.manner,
      tough: rules.tough,
      found: shelf.found,
      kept: shelf.kept,
      offer: rules.lesson?.offer ?? [],
      typed: this.typed,
      taught: shelf.taught,
      learning: !!rules.lesson,
    }
  }
  /** How far ahead of whoever called it, how large, and its height and the strip's: enough to point at it by. */
  get place() {
    return {
      far: this.far,
      size: this.size,
      wide: this.rack.wide,
      tall: this.rack.tall + this.note.tall,
    }
  }
  get boxes(): RackButton[] {
    return rackButtons(this.view)
  }
  step(from: string | null, way: readonly [number, number]) {
    return stepTo(this.boxes, from, way)
  }

  // --- What is pressed --------------------------------------------------------------
  /** A button on the rack, or one of the keys that do the same. */
  press(id: string, immersive: boolean) {
    const { rules, shelf } = this,
      colon = (id + ':').indexOf(':'),
      kind = id.slice(0, colon),
      what = id.slice(colon + 1),
      n = Number(what)
    let good = true
    if (kind === 'grow') good = rules.grow(what)
    else if (kind === 'lose') good = rules.lose(what)
    else if (kind === 'tab') {
      this.page = what as Page
      this.sheet = 0
    } else if (kind === 'more')
      this.sheet = (this.sheet + 1) % sheets(this.page)
    else if (kind === 'combo') {
      const combo = comboOf(what as ComboId)
      good = shelf.found.includes(combo.id)
      if (good) {
        const add = missing(combo, rules.taken)
        if (add.length) rules.load([...rules.taken, ...add])
      }
    } else if (kind === 'load') rules.load(STARTERS[n]!.taken)
    else if (kind === 'shelf') good = this.use(shelf.kept[n] ?? '')
    else if (kind === 'keep') {
      shelf.kept = Array.from({ length: SHELVES }, (_, i) =>
        i === n ? codeOf(rules.taken) : (shelf.kept[i] ?? null),
      )
      this.keep()
    } else if (kind === 'copy') this.copy()
    else if (kind === 'type') {
      if (immersive || !this.panel) {
        this.page = 'code'
        this.typed = ''
      } else this.ask(true)
    } else if (kind === 'key') {
      if (this.typed.length < 400) this.typed += what
    } else if (kind === 'erase') this.typed = this.typed.slice(0, -1)
    else if (kind === 'use') {
      good = this.use('WIZ' + this.typed)
      if (good) this.page = 'builds'
      else this.tell(...this.wrongWords, '#ffd23f', 2.6)
    } else if (kind === 'three') {
      rules.lesson?.take(rules, n)
      this.page = TABS[0]!
      this.show(false)
    } else if (kind === 'undo') good = rules.undo()
    else if (kind === 'clear') rules.load([])
    else if (kind === 'surprise') rules.surprise()
    else if (kind === 'reset') this.straight()
    else if (kind === 'manner') rules.set(what as Manner)
    else if (kind === 'tough') rules.set(rules.manner, !rules.tough)
    else if (kind === 'lesson') {
      rules.lesson = rules.lesson ? null : new Lesson(rules)
      if (rules.lesson) this.show(false)
    } else if (kind === 'leave') {
      this.host.leave()
      return
    } else if (kind === 'close') this.show(false)
    else return
    this.host.click(good)
  }
  /** The room put straight. */
  straight() {
    this.rules.reset()
    if (this.rules.lesson) this.rules.lesson.resets++
    if (this.open) this.show(false)
  }
  /** Something to be told: on the strip under the rack while that is up, and out loud otherwise. */
  private news: { title: string; line: string; until: number } | null = null
  private now = 0
  private tell(title: string, line: string, color: string, seconds: number) {
    if (this.open) this.news = { title, line, until: this.now + seconds }
    else this.host.say(title, line, color, seconds)
  }
  private wrongWords: readonly [string, string] = WRONG['not-one']
  private get wrong() {
    return this.wrongWords.join('. ')
  }
  /** Puts on whatever a code says, if it says anything. */
  use(code: string) {
    const read = readCode(code)
    if ('wrong' in read) {
      this.wrongWords = WRONG[read.wrong]
      return false
    }
    this.rules.load(read.taken)
    return true
  }
  private copy() {
    const code = codeOf(this.rules.taken),
      told = () =>
        this.tell(
          'CODE COPIED',
          'Send it to somebody who deserves it',
          '#c8ff3a',
          1.6,
        ),
      byHand = () => {
        this.ask(true)
        if (this.field) {
          this.field.value = code
          this.field.select()
        }
        if (this.word)
          this.word.textContent = 'This is your build. Copy it from here.'
      }
    try {
      void navigator.clipboard.writeText(code).then(told, byHand)
    } catch {
      byHand()
    }
  }
  private ask(on: boolean) {
    const { panel, field, word } = this
    if (!panel || !field || panel.hidden === !on) return
    panel.hidden = !on
    field.value = ''
    if (word) word.textContent = ''
    if (on) field.focus()
  }
  /** What came of a step, for whoever is to be told. */
  heard(events: readonly WizEvent[]) {
    const { rules } = this,
      combos = events.flatMap((e) =>
        e.type === 'combo' && e.who === rules.me.id ? [e.id] : [],
      )
    if (combos.length) {
      this.shelf.found = COMBOS.filter(
        (c) => combos.includes(c.id) || this.shelf.found.includes(c.id),
      ).map((c) => c.id)
      save({ ...load(), found: this.shelf.found })
      const [first] = combos
      if (combos.length === 1)
        this.tell(
          comboOf(first!).name.toUpperCase(),
          'COMBO! ' + comboOf(first!).line,
          '#ff3fa0',
          2.4,
        )
      else
        this.tell(
          combos.length + ' COMBOS',
          combos
            .slice(0, 3)
            .map((id) => comboOf(id).name)
            .join(', ') + (combos.length > 3 ? ' and more' : ''),
          '#ff3fa0',
          2.4,
        )
    }
    const { lesson } = rules
    if (lesson?.offer.length && !this.open && rules.me.alive) {
      this.page = 'three'
      this.show(true)
    }
    if (lesson?.over) {
      rules.lesson = null
      this.shelf.taught = true
      this.keep()
      this.host.say(
        'THAT IS ALL OF IT',
        'The rest hangs on the rack',
        '#c8ff3a',
        2.6,
      )
    }
  }
  /** The line of the lesson, with the buttons of whatever is in their hands. */
  told(words: LabFrame['words']) {
    return (
      this.rules.lesson?.step?.line.replace(/\[(\w+)\]/g, (_, what) =>
        words(what as 'jump'),
      ) ?? null
    )
  }

  // --- Where it hangs -----------------------------------------------------------------
  /** What somebody points at with a line from here that way, and how far off that is; nothing if it goes past the rack. */
  aim(
    from: Vec3,
    way: Vec3,
  ): { id: string | null; x: number; y: number } | null {
    if (!this.open) return null
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      dx = this.at[0] - from[0],
      dy = this.at[1] - from[1],
      dz = this.at[2] - from[2],
      toward = way[0] * s + way[2] * c
    if (toward < 0.02) return null
    const t = (dx * s + dz * c) / toward,
      hx = way[0] * t - dx,
      hy = way[1] * t - dy,
      hz = way[2] * t - dz,
      x = (hx * c - hz * s) / this.size,
      y = hy / this.size,
      { rack, note } = this,
      tall = rack.tall + note.tall
    if (t <= 0 || Math.abs(x) > rack.wide / 2 || Math.abs(y) > tall / 2)
      return null
    return {
      id:
        rackAt(
          this.view,
          (x / rack.wide + 0.5) * RACK.width,
          ((tall / 2 - y) / rack.tall) * RACK.height,
        )?.id ?? null,
      x,
      y,
    }
  }
  private hang(arena: Arena, f: LabFrame) {
    // On the page it goes where the picture goes. In a headset it stays where it was called, and only goes up and down with a body that grows.
    if (!f.immersive || this.fresh) {
      const s = Math.sin(f.yaw),
        c = Math.cos(f.yaw),
        want = f.immersive ? 1.9 : 2.2
      this.far = Math.max(
        0.75,
        Math.min(
          want,
          (f.free
            ? want + 0.4
            : arena.trace(f.eye, [s, 0, c], want + 0.4).distance) - 0.3,
        ),
      )
      this.yaw = f.yaw
      this.up = f.eye[1] - f.base - (f.immersive ? 0.08 * this.far : 0)
      this.at = [f.eye[0] + s * this.far, 0, f.eye[2] + c * this.far]
      const { rack, note } = this,
        tall = 2 * this.far * Math.tan(f.fov / 2),
        wide = tall * f.aspect
      this.size = f.immersive
        ? this.far / want
        : Math.min(
            (0.95 * tall) / (rack.tall + note.tall),
            (0.97 * wide) / rack.wide,
          )
      // Room to one side is for whoever they would turn into.
      this.spare = f.immersive
        ? 0
        : Math.max(0, (wide - rack.wide * this.size) / 2)
      if (this.spare > 0.12) {
        this.at[0] -= c * this.spare * 0.7
        this.at[2] += s * this.spare * 0.7
      }
      this.fresh = false
    }
    this.at[1] = this.up + f.base
  }
  private spare = 0
  draw(
    f: LabFrame,
    line: { from: Vec3; way: Vec3 } | null,
    focus: string | null,
    paint: (figure: Body, gait: number, rim: Rgb) => void,
  ) {
    const { rules, stand, rack, note, glow, dot, self } = this,
      { arena } = rules.match
    this.now = f.now
    // Too high up for a table.
    this.sign.mesh.setEnabled(!(f.immersive && f.free))
    stand.setEnabled(this.open)
    if (!this.open) {
      self.show(false)
      this.news = null
      return
    }
    if (this.news && f.now > this.news.until) this.news = null
    this.hang(arena, f)
    stand.position.set(this.at[0], this.at[1], this.at[2])
    stand.rotation.set(0, this.yaw, 0)
    stand.scaling.setAll(this.size)
    const hit = line && this.aim(line.from, line.way),
      view = this.view,
      id = focus ?? hit?.id ?? null,
      box = id ? rackButtons(view).find((b) => b.id === id) : undefined
    this.pointed = box ? id : null
    rack.paint(JSON.stringify(view), (c) => paintRack(c, view))
    const says = this.news
      ? { ...this.news, extra: '', hot: true }
      : saysOf(view, this.pointed)
    note.paint(JSON.stringify(says), (c) => paintNote(c, says))
    const pixel = rack.wide / RACK.width,
      top = (rack.tall + note.tall) / 2
    glow.mesh.setEnabled(!!box)
    if (box) {
      glow.mesh.position.set(
        (box.x + box.w / 2) * pixel - rack.wide / 2,
        top - (box.y + box.h / 2) * pixel,
        -0.004,
      )
      glow.mesh.scaling.set(
        (box.w * pixel) / glow.wide,
        (box.h * pixel) / glow.tall,
        1,
      )
    }
    dot.mesh.setEnabled(f.immersive && !!hit)
    if (hit) dot.mesh.position.set(hit.x, hit.y, -0.008)
    // Beside it, whoever they are, or would be with what they point at.
    const kind = this.pointed?.split(':')[0],
      what = this.pointed?.slice((kind?.length ?? 0) + 1) ?? '',
      add =
        kind === 'grow'
          ? what
          : kind === 'three'
            ? view.offer[Number(what)]
            : undefined,
      taken =
        kind === 'load'
          ? STARTERS[Number(what)]!.taken
          : add
            ? [...rules.taken, add]
            : rules.taken,
      { coat } = rules.me
    const held: WeaponId =
        taken === rules.taken
          ? rules.me.weapon
          : taken.reduce<WeaponId>(
              (w, t) => mutationOf(t).weapon ?? w,
              rules.me.weapon,
            ),
      scale = rules.match.build({
        ...rules.me,
        id: -77,
        taken: [...taken],
      }).scale
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      beside =
        (rack.wide / 2) * this.size + (f.immersive ? 0.62 : this.spare * 0.85),
      tall =
        ((f.immersive ? 1.25 : Math.min(1.5 * this.size, this.spare * 2.1)) /
          1.9) *
        (0.75 + 0.25 * Math.min(1.8, scale)),
      x = this.at[0] + c * beside,
      z = this.at[2] - s * beside
    const fits =
      (f.immersive || this.spare > 0.2) &&
      (f.free || !arena.solid(x, this.at[1], z))
    self.show(fits)
    if (!fits) return
    self.grow(taken.join() + held, () => growBody(taken, coat, held))
    self.root.position.set(x, this.at[1] - 0.95 * tall, z)
    self.root.rotation.y =
      this.yaw + Math.PI - 0.3 + 0.35 * Math.sin(f.now * 0.9)
    self.root.scaling.setAll(tall)
    self.light = [0.95, 0.88, 1]
    self.stride = f.now * 6
    paint(self, 0.12, rgb(coatOf(coat).trunks))
  }
  /** How much is left of every dummy, and the light to walk into. */
  marks(fx: WizFx, yaw: number, now: number) {
    const { rules } = this,
      { match } = rules,
      goal = rules.lesson?.step?.goal
    for (const f of match.state.fighters)
      if (f !== rules.me && f.alive) {
        const share = Math.max(
            0,
            Math.min(1, f.health / (rules.tough ? LAB.tough : match.full(f))),
          ),
          wide = 0.9,
          y = f.at[1] + 2.15 * f.size + 0.1,
          x = (-Math.cos(yaw) * wide) / 2,
          z = (Math.sin(yaw) * wide) / 2
        fx.draw(
          'streak',
          [f.at[0] + x, y, f.at[2] + z],
          0.1,
          [0.12, 0.06, 0.16],
          0.9,
          [Math.cos(yaw) * wide, 0, -Math.sin(yaw) * wide],
        )
        if (share > 0.02)
          fx.draw(
            'streak',
            [f.at[0] + x, y, f.at[2] + z],
            0.08,
            share > 0.4 ? [0.72, 1, 0.16] : [1, 0.3, 0.3],
            1,
            [Math.cos(yaw) * wide * share, 0, -Math.sin(yaw) * wide * share],
          )
      }
    if (goal) {
      const [x, y, z] = goal
      fx.draw('streak', [x, 8.7, z], 1.3, [1, 0.82, 0.25], 0.5, [
        0,
        y + 0.02 - 8.7,
        0,
      ])
      fx.draw(
        'ring',
        [x, y + 0.05, z],
        1.2 + 0.1 * Math.sin(now * 4),
        [1, 0.82, 0.25],
        0.9,
        [0, 1, 0],
        true,
        0,
        0.3,
      )
    }
  }
  dispose() {
    this.rack.dispose()
    this.note.dispose()
    this.sign.dispose()
    this.self.dispose()
    this.glow.dispose()
    this.dot.dispose()
    this.stand.dispose()
    this.panel?.remove()
  }
}

// --- Paint -------------------------------------------------------------------------------
const DARK = '#241633',
  DIM = '#3a2a4c',
  MID = '#4a3560'
function paintSign(c: Ctx) {
  c.clearRect(0, 0, 1536, 384)
  slab(c, 20, 16, 1496, 270, LIME, 18, 14)
  drips(c, 60, 288, 1400, LIME)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  fit(c, 'MUTATION LABORATORY', 150, 1400, 'italic 900')
  c.lineWidth = 24
  c.strokeStyle = INK
  c.strokeText('MUTATION LABORATORY', 768, 116)
  c.fillStyle = HOT
  c.fillText('MUTATION LABORATORY', 768, 116)
  c.fillStyle = INK
  fit(
    c,
    'Try anything. None of it counts, and all of it washes off.',
    48,
    1360,
    '800',
    PLAIN,
  )
  c.fillText(
    'Try anything. None of it counts, and all of it washes off.',
    768,
    228,
  )
}
function key(
  c: Ctx,
  b: RackButton,
  label: string,
  fill: string,
  ink = '#ffffff',
  size = 34,
) {
  slab(c, b.x, b.y, b.w, b.h, fill, 5, 4)
  c.textAlign = 'center'
  c.fillStyle = ink
  fit(c, label, size, b.w - 22)
  c.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 2)
}
/** Some small lines in a tile, never cut off. */
function lines(
  c: Ctx,
  text: string,
  x: number,
  y: number,
  wide: number,
  size: number,
  most: number,
) {
  let s = size
  do {
    c.font = `600 ${s}px ${PLAIN}`
    s -= 1
  } while (rowsOf(c, text, wide) > most && s > 12)
  wrap(c, text, x, y, wide, s * 1.18, most)
}
function paintTile(
  c: Ctx,
  b: RackButton,
  id: string,
  rank: number,
  sparks: boolean,
) {
  const m = mutationOf(id),
    { color } = FAMILIES[m.family],
    on = rank > 0
  slab(c, b.x, b.y, b.w, b.h, on ? PAPER : DIM, on ? 6 : 4, 5)
  c.fillStyle = color
  c.fillRect(b.x + 8, b.y + 9, on ? 16 : 9, b.h - 18)
  c.textAlign = 'left'
  c.fillStyle = on ? INK : '#ffffff'
  const name = m.name.toUpperCase()
  fit(c, name, 33, b.w - 46)
  c.fillText(name, b.x + 34, b.y + 40)
  // A pip for every rank there is, filled as far as it has gone.
  for (let i = 0; i < m.most; i++) {
    c.beginPath()
    c.arc(b.x + 46 + i * 31, b.y + 84, 11, 0, 7)
    c.fillStyle = i < rank ? color : on ? '#d9cfb2' : '#241633'
    c.fill()
    c.lineWidth = 4
    c.strokeStyle = on ? INK : '#7a5a9c'
    c.stroke()
  }
  c.textAlign = 'right'
  c.font = `800 25px ${PLAIN}`
  c.fillStyle = on ? INK : '#b9a6d0'
  c.fillText(SIGN[m.family], b.x + b.w - 14, b.y + 86)
  if (sparks) {
    const x = b.x + b.w - 84
    c.fillStyle = HOT
    c.beginPath()
    c.roundRect(x - 48, b.y + 68, 92, 34, 9)
    c.fill()
    c.textAlign = 'center'
    c.fillStyle = '#ffffff'
    c.font = `900 21px ${LOUD}`
    c.fillText('COMBO', x - 2, b.y + 86)
  }
}
export function paintRack(c: Ctx, v: RackView) {
  const { width, height } = RACK,
    ranks = ranksOf(v.taken),
    has = new Set(v.taken)
  c.clearRect(0, 0, width, height)
  c.textBaseline = 'middle'
  slab(c, 10, 8, width - 20, height - 16, DARK + 'f4', 12, 10)
  c.fillStyle = LIME
  c.fillRect(24, 20, width - 48, 82)
  drips(c, 40, 102, width - 90, LIME)
  const head =
    v.page === 'three' ? 'THAT IS HOW YOU GROW' : 'MUTATION LABORATORY'
  c.textAlign = 'left'
  c.fillStyle = INK
  fit(c, head, 58, 600)
  c.fillText(head, 44, 63)
  c.textAlign = 'right'
  c.font = `800 28px ${PLAIN}`
  if (v.page !== 'three') {
    const on = COMBOS.filter((k) => makes(k, (n) => has.has(n))).length
    c.fillText(
      `${v.taken.length} grown \u00b7 ${on} ${on === 1 ? 'combo' : 'combos'} \u00b7 ${v.found.length} of ${COMBOS.length} found`,
      1276,
      63,
    )
  }
  for (const b of rackButtons(v)) {
    const at = b.id.indexOf(':'),
      kind = at < 0 ? b.id : b.id.slice(0, at),
      what = b.id.slice(at + 1),
      n = Number(what)
    if (kind === 'tab') {
      const page = v.page === 'code' ? 'builds' : v.page,
        name =
          what === 'combos'
            ? 'Combos'
            : what === 'builds'
              ? 'Builds'
              : FAMILIES[what as keyof typeof FAMILIES].name,
        tone =
          what === 'combos'
            ? HOT
            : what === 'builds'
              ? '#ffffff'
              : FAMILIES[what as keyof typeof FAMILIES].color
      if (b.y > 150) {
        key(c, b, 'BACK', MID)
        continue
      }
      slab(
        c,
        b.x,
        b.y,
        b.w,
        b.h,
        page === what ? tone : DIM,
        page === what ? 7 : 4,
        4,
      )
      if (page !== what) {
        c.fillStyle = tone
        c.fillRect(b.x + 6, b.y + b.h - 14, b.w - 14, 8)
      }
      c.textAlign = 'center'
      c.fillStyle = page === what ? INK : '#ffffff'
      fit(c, name, 25, b.w - 18, '800', PLAIN)
      c.fillText(name, b.x + b.w / 2, b.y + b.h / 2 - (page === what ? 0 : 3))
    } else if (kind === 'grow')
      paintTile(
        c,
        b,
        what,
        ranks.get(what) ?? 0,
        !has.has(what) && setsOff(what, v.taken).length > 0,
      )
    else if (kind === 'lose') {
      slab(c, b.x, b.y, b.w, b.h, '#7a2f45', 5, 4)
      c.fillStyle = '#ffffff'
      c.fillRect(b.x + 18, b.y + b.h / 2 - 5, b.w - 38, 10)
    } else if (kind === 'more')
      key(c, b, `MORE  ${v.sheet + 1} / ${sheets(v.page)}`, MID)
    else if (kind === 'combo') {
      const combo = comboOf(what as ComboId),
        known = v.found.includes(combo.id),
        on = makes(combo, (id) => has.has(id))
      slab(c, b.x, b.y, b.w, b.h, on ? HOT : known ? MID : DIM, on ? 7 : 4, 5)
      c.textAlign = 'left'
      c.fillStyle = known ? '#ffffff' : '#8a7aa0'
      const name = known ? combo.name.toUpperCase() : '? ? ?'
      fit(c, name, 30, b.w - 34)
      c.fillText(name, b.x + 18, b.y + 36)
      if (known) {
        c.fillStyle = on ? '#ffffff' : '#e4d8f2'
        lines(c, combo.line, b.x + 18, b.y + 68, b.w - 34, 21, 2)
      } else
        hintOf(combo).forEach((family, i) => {
          c.beginPath()
          c.arc(b.x + 34 + i * 44, b.y + 82, 16, 0, 7)
          c.fillStyle = FAMILIES[family].color
          c.fill()
          c.lineWidth = 4
          c.strokeStyle = INK
          c.stroke()
          c.fillStyle = INK
          c.textAlign = 'center'
          c.font = `800 18px ${PLAIN}`
          c.fillText(SIGN[family], b.x + 34 + i * 44, b.y + 83)
        })
    } else if (kind === 'load') {
      const s = STARTERS[n]!
      slab(c, b.x, b.y, b.w, b.h, '#1f7f96', 5, 5)
      c.textAlign = 'left'
      c.fillStyle = '#ffffff'
      fit(c, s.name.toUpperCase(), 29, b.w - 30)
      c.fillText(s.name.toUpperCase(), b.x + 16, b.y + 32)
      c.fillStyle = '#dff6fb'
      lines(c, s.line, b.x + 16, b.y + 62, b.w - 30, 20, 3)
    } else if (kind === 'shelf') {
      const read = readCode(v.kept[n])
      slab(c, b.x, b.y, b.w, b.h, PAPER, 5, 5)
      c.textAlign = 'left'
      c.fillStyle = INK
      if ('taken' in read) {
        lines(c, nameOf(read.taken), b.x + 14, b.y + 34, b.w - 26, 24, 2)
        c.font = `700 18px ${PLAIN}`
        c.fillText(read.taken.length + ' grown', b.x + 14, b.y + 94)
      }
    } else if (kind === 'keep')
      key(
        c,
        b,
        v.kept[n] ? 'KEEP' : 'KEEP IT HERE',
        v.kept[n] ? MID : DIM,
        '#ffffff',
        28,
      )
    else if (kind === 'key')
      key(c, b, what, Number.isNaN(n) ? MID : '#1f7f96', '#ffffff', 60)
    else if (kind === 'three') {
      const id = v.offer[n]!,
        m = mutationOf(id),
        family = FAMILIES[m.family]
      slab(c, b.x, b.y, b.w, b.h, PAPER, 10, 8)
      c.fillStyle = family.color
      c.fillRect(b.x + 16, b.y + 16, b.w - 36, 120)
      drips(c, b.x + 16, b.y + 136, b.w - 40, family.color)
      c.textAlign = 'center'
      c.fillStyle = INK
      fit(c, m.name.toUpperCase(), 52, b.w - 60)
      c.fillText(m.name.toUpperCase(), b.x + b.w / 2, b.y + 76)
      c.textAlign = 'left'
      c.font = `800 27px ${PLAIN}`
      c.fillText(SIGN[m.family] + ' ' + family.name, b.x + 34, b.y + 204)
      lines(c, m.line, b.x + 34, b.y + 262, b.w - 68, 36, 5)
    } else {
      const label: Record<string, string> = {
        close: 'TRY IT',
        manner:
          { still: 'STILL', moving: 'MOVING', shooting: 'SHOOT BACK' }[what] ??
          '',
        tough: 'TOUGH',
        reset: 'PUT ROOM STRAIGHT',
        undo: 'UNDO',
        clear: 'TAKE IT ALL OFF',
        surprise: 'SURPRISE ME',
        lesson: v.learning ? 'STOP THE LESSON' : 'THE FIRST LESSON',
        leave: 'LEAVE',
        copy: 'COPY MY CODE',
        type: 'USE A CODE',
        use: 'PUT IT ON',
        erase: '\u232b',
      }
      const on =
          (kind === 'manner' && what === v.manner) ||
          (kind === 'tough' && v.tough),
        hot = kind === 'close' || (kind === 'lesson' && !v.taught)
      key(
        c,
        b,
        label[kind]!,
        on ? LIME : hot ? HOT : kind === 'undo' && !v.undo ? DIM : MID,
        on ? INK : kind === 'undo' && !v.undo ? '#8a7aa0' : '#ffffff',
      )
    }
  }
  if (v.page === 'three') return
  c.textAlign = 'left'
  c.fillStyle = PAPER
  fit(c, 'The dummies', 32, 214, '800', PLAIN)
  c.fillText('The dummies', 44, 750)
  c.textAlign = 'left'
  if (v.page === 'builds') {
    const code = codeOf(v.taken)
    slab(c, 30, 582, 868, 118, INK, 5, 5)
    c.fillStyle = '#cdbfe0'
    c.font = `700 23px ${PLAIN}`
    c.fillText('What you have on, for a friend:', 52, 612)
    c.fillStyle = LIME
    codeLines(c, code, 52, 648, 826)
  }
  if (v.page === 'code') {
    slab(c, 30, 198, 880, 118, INK, 5, 5)
    c.fillStyle = LIME
    codeLines(
      c,
      'WIZ ' + v.typed.replace(/([1-9])/g, ' $1').trim() + '_',
      52,
      242,
      836,
    )
  }
}
/** A code, as large as it fits. */
function codeLines(c: Ctx, code: string, x: number, y: number, wide: number) {
  for (let size = 40; size > 9; size -= 2) {
    c.font = `800 ${size}px ui-monospace, Consolas, monospace`
    const each = Math.floor(wide / c.measureText('W').width),
      rows = Math.ceil(code.length / each)
    if (rows * size * 1.05 > 72 && size > 10) continue
    for (let i = 0; i < rows; i++)
      c.fillText(
        code.slice(i * each, (i + 1) * each),
        x,
        y - (rows > 1 ? size * 0.4 : 0) + i * size * 1.05,
      )
    return
  }
}
function paintNote(
  c: Ctx,
  { title, line, extra, hot }: ReturnType<typeof saysOf>,
) {
  const { width, height } = NOTE
  c.clearRect(0, 0, width, height)
  c.textBaseline = 'middle'
  slab(c, 10, 6, width - 20, height - 14, hot && !extra ? HOT : PAPER, 8, 6)
  c.textAlign = 'left'
  c.fillStyle = hot && !extra ? '#ffffff' : INK
  fit(c, title.toUpperCase(), 42, 560)
  c.fillText(title.toUpperCase(), 40, 48)
  c.font = `700 34px ${PLAIN}`
  lines(c, line, 40, extra ? 106 : 104, width - 80, 34, 1)
  if (!extra) return
  fit(c, extra, 28, 820, '800', PLAIN)
  const w = c.measureText(extra).width
  if (hot) {
    c.fillStyle = HOT
    c.beginPath()
    c.roundRect(width - 60 - w, 26, w + 28, 44, 10)
    c.fill()
  }
  c.textAlign = 'right'
  c.fillStyle = hot ? '#ffffff' : '#6a5480'
  c.fillText(extra, width - 46, 49)
}
