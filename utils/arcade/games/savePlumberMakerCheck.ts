/**
 * Fair-play checks for the level maker (conductor save-the-plumber t-027):
 * can she get from the start to the finish, can she get stuck on the way, and
 * does everything placed have what it needs?
 *
 * The route search throws real jump arcs across the course and assumes the
 * best of everything on it (every power found, every gate opened, every ride
 * caught). So "no route" is a strong sign, while a found route is only a hint:
 * the proof that a course can be beaten is a recorded clear, replayed by the
 * server (savePlumberMakerProof.ts).
 */
import { toMakerStage, type MakerLevel } from './savePlumberMaker'
import {
  gadgetBox,
  gadgetDef,
  type MakerGadget,
  type MakerGadgetKind,
} from './savePlumberMakerCatalog'
import {
  isSlope,
  parseStage,
  slopeHeight,
  SOLID_BRIDGE,
  SOLID_CRATE,
  SOLID_EMPTY,
  SOLID_FRAGILE_ICE,
  SOLID_GATE,
  SOLID_LADDER,
  SOLID_LEDGE,
  SOLID_LOCK,
  SOLID_SLUICE,
  SOLID_SNOWBANK,
  SOLID_WATER,
  TILE,
} from './savePlumberLevels'

export type MakerFinding = {
  /** `stop`: it can't be finished as built, as far as the checks can tell. */
  weight: 'stop' | 'warn' | 'tip'
  text: string
  at?: { x: number; y: number }
}

const GRAVITY = 0.43
const FALL = 9
const HALF = 8
const TALL = 20
const JUMP = 8.6
const SPRING = 12.2
const SPEEDS = [0, 1.4, 2.85, 4.2]

type Cell = { x: number; y: number }

/** Tiles where rides can carry or catch her, wherever they are in their cycle. */
function rideCells(level: MakerLevel): Set<string> {
  const cells = new Set<string>()
  const add = (x: number, y: number, width = 1) => {
    for (let i = 0; i < width; i++)
      cells.add(`${Math.round(x) + i},${Math.round(y)}`)
  }
  level.rows.forEach((row, y) =>
    [...row].forEach((tile, x) => {
      if (tile === 'P') for (let i = -4; i <= 4; i++) add(x - 1, y + i, 3)
      if (tile === 'L') for (let i = -4; i <= 4; i++) add(x - 1 + i, y, 3)
      if (tile === 'F') for (let i = -3; i <= 3; i++) add(x - 1 + i, y, 3)
      if (tile === 'Q') for (let i = 0; i < 4; i++) add(x - 1, y + i, 2)
    }),
  )
  for (const gadget of level.gadgets ?? []) {
    if (gadgetDef(gadget.kind).helps !== 'ride') continue
    const { left, right, top, get } = gadgetBox(gadget)
    if (gadgetDef(gadget.kind).shape === 'line') {
      const steps = Math.max(
        Math.abs(gadget.x2 - gadget.x),
        Math.abs(gadget.y2 - gadget.y),
        1,
      )
      for (let i = 0; i <= steps; i++)
        add(
          gadget.x + ((gadget.x2 - gadget.x) * i) / steps,
          gadget.y + ((gadget.y2 - gadget.y) * i) / steps,
          3,
        )
    } else if (gadget.kind === 'wheel' || gadget.kind === 'trapeze') {
      const radius = get('radius')
      const [from, to] = gadget.kind === 'wheel' ? [0, 360] : [30, 150]
      for (let turn = from; turn <= to; turn += 10)
        add(
          left + radius * Math.cos((turn * Math.PI) / 180) - 1,
          top + radius * Math.sin((turn * Math.PI) / 180),
          3,
        )
    } else if (gadget.kind === 'planter')
      for (let i = -3; i <= 3; i++) add(left + i, top, 4)
    else for (let x = left; x <= right; x++) add(x, top)
  }
  return cells
}

/** Where she can stand, and where each step, fall, jump or ride takes her next. */
class RouteMap {
  readonly stage
  readonly cols: number
  readonly rows: number
  private readonly rides: Set<string>
  private readonly springs = new Set<string>()
  private readonly doors = new Map<string, Cell>()
  private readonly jump: number
  private readonly swims: boolean
  private readonly glides: boolean
  private readonly opened: Set<number>
  /** Beating the boss ends a course too: past its gate counts as a way out. */
  private readonly arena: number
  goal: Cell

  constructor(private readonly level: MakerLevel) {
    this.stage = parseStage(toMakerStage(level))
    this.cols = this.stage.cols
    this.rows = this.stage.rows
    this.rides = rideCells(level)
    const has = (tile: string) => level.rows.some((row) => row.includes(tile))
    const placed = (kind: MakerGadgetKind) =>
      !!level.gadgets?.some((gadget) => gadget.kind === kind)
    this.jump = has('1') ? 10.2 : JUMP
    this.swims = has('6') || placed('barrel')
    this.glides = has('4') || has('7')
    this.opened = new Set([
      SOLID_CRATE,
      SOLID_SNOWBANK,
      SOLID_FRAGILE_ICE,
      ...(has('v') ? [SOLID_GATE] : []),
      ...(has('0') ? [SOLID_LOCK] : []),
      ...(has('_') || placed('gate') ? [SOLID_SLUICE] : []),
    ])
    this.arena =
      has('M') && this.stage.gate !== null ? this.stage.gate + 1 : Infinity
    this.goal = { x: 0, y: 0 }
    level.rows.forEach((row, y) => {
      const x = row.indexOf('G')
      if (x >= 0) this.goal = { x, y }
      ;[...row].forEach((tile, col) => {
        if (tile === 's') this.springs.add(`${col},${y}`)
      })
    })
    for (const door of this.stage.doors) {
      const to = this.stage.doors[door.to]!
      this.doors.set(`${door.col},${door.row - 1}`, {
        x: to.col,
        y: to.row - 1,
      })
    }
  }

  solid(x: number, y: number): number {
    if (x < 0 || x >= this.cols) return 2
    if (y < 0 || y >= this.rows) return SOLID_EMPTY
    return this.stage.solid[y * this.cols + x]!
  }

  private wall(x: number, y: number): boolean {
    const s = this.solid(x, y)
    return (
      s !== SOLID_EMPTY &&
      s !== SOLID_LEDGE &&
      s !== SOLID_WATER &&
      s !== SOLID_LADDER &&
      s !== SOLID_BRIDGE &&
      !isSlope(s) &&
      !this.opened.has(s)
    )
  }

  /** Ground she can land on with her feet on the top of cell (x, y). */
  private floor(x: number, y: number): boolean {
    const s = this.solid(x, y)
    if (s === SOLID_WATER) return false
    if (s !== SOLID_EMPTY && !isSlope(s)) {
      if (s === SOLID_LADDER) return this.solid(x, y - 1) !== SOLID_LADDER
      return true
    }
    return this.rides.has(`${x},${y}`)
  }

  private wet(x: number, y: number): boolean {
    return this.solid(x, y) === SOLID_WATER
  }

  standing(x: number, y: number): boolean {
    if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) return false
    if (this.wall(x, y)) return false
    if (this.level.space) return true
    if (this.wet(x, y)) return this.swims
    return (
      this.floor(x, y + 1) ||
      isSlope(this.solid(x, y)) ||
      this.solid(x, y) === SOLID_LADDER
    )
  }

  private reaches(px: number, feet: number): boolean {
    const x = (this.goal.x + 0.5) * TILE
    const y = (this.goal.y + 1) * TILE
    return (
      Math.abs(px - x) < 16 &&
      feet > y - 48 &&
      feet < y + (this.level.space ? 30 : 400)
    )
  }

  /** One arc: where it lands, or null when it ends in a pit or deadly water. */
  private arc(
    from: Cell,
    vx: number,
    vy: number,
  ): { cell: Cell | null; goal: boolean } {
    let px = (from.x + 0.5) * TILE
    let feet = (from.y + 1) * TILE
    let speed = vy
    for (let t = 0; t < 400; t++) {
      speed = Math.min(FALL, speed + GRAVITY)
      if (this.glides && speed > 1.8) speed = 1.8
      const nx = px + vx
      const side = Math.floor((nx + Math.sign(vx) * HALF) / TILE)
      const head = Math.floor((feet - TALL) / TILE)
      const foot = Math.floor((feet - 1) / TILE)
      let blocked = false
      for (let y = head; y <= foot; y++) if (this.wall(side, y)) blocked = true
      if (!blocked) px = nx
      const next = feet + speed
      const left = Math.floor((px - HALF + 1) / TILE)
      const right = Math.floor((px + HALF - 1) / TILE)
      if (speed < 0) {
        const roof = Math.floor((next - TALL) / TILE)
        let bump = false
        for (let x = left; x <= right; x++) if (this.wall(x, roof)) bump = true
        if (bump) speed = 0
        else feet = next
      } else {
        const row = Math.floor(next / TILE)
        if (Math.floor((feet - 0.01) / TILE) < row || feet % TILE === 0)
          for (let x = left; x <= right; x++)
            if (feet <= row * TILE + 0.01 && this.floor(x, row)) {
              const cell = { x, y: row - 1 }
              if (this.standing(cell.x, cell.y))
                return { cell, goal: this.reaches(px, row * TILE) }
            }
        const middle = Math.floor(px / TILE)
        const at = Math.floor((next - 1) / TILE)
        const slope = this.solid(middle, at)
        if (
          isSlope(slope) &&
          next >= at * TILE + slopeHeight(slope, px - middle * TILE)
        )
          return { cell: { x: middle, y: at }, goal: this.reaches(px, next) }
        feet = next
      }
      if (this.reaches(px, feet)) return { cell: null, goal: true }
      const cx = Math.floor(px / TILE)
      const cy = Math.floor((feet - TALL / 2) / TILE)
      if (this.wet(cx, cy))
        return { cell: this.swims ? { x: cx, y: cy } : null, goal: false }
      if (this.solid(cx, cy) === SOLID_LADDER)
        return { cell: { x: cx, y: cy }, goal: false }
      if (feet > (this.rows + 3) * TILE) return { cell: null, goal: false }
    }
    return { cell: null, goal: false }
  }

  /** Everywhere she can go next from a cell, and whether the finish is one of them. */
  from(cell: Cell): { next: Cell[]; goal: boolean } {
    const next: Cell[] = []
    let goal =
      cell.x > this.arena ||
      this.reaches((cell.x + 0.5) * TILE, (cell.y + 1) * TILE)
    const free =
      this.level.space ||
      this.wet(cell.x, cell.y) ||
      this.solid(cell.x, cell.y) === SOLID_LADDER
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const) {
      const to = { x: cell.x + dx, y: cell.y + dy }
      if (!this.standing(to.x, to.y)) continue
      const ramp =
        isSlope(this.solid(cell.x, cell.y)) || isSlope(this.solid(to.x, to.y))
      if (free || dy === 0 || (dx !== 0 && ramp)) next.push(to)
    }
    if (this.level.space) return { next, goal }
    const launches: number[] = [0, -this.jump, -this.jump * 0.7]
    if (this.springs.has(`${cell.x},${cell.y}`)) launches.push(-SPRING)
    if (this.level.gadgets?.some((g) => gadgetDef(g.kind).helps === 'bounce'))
      launches.push(-13.6)
    for (const vy of launches)
      for (const speed of SPEEDS)
        for (const way of speed ? [1, -1] : [1]) {
          const landed = this.arc(cell, way * speed, vy)
          if (landed.goal) goal = true
          if (landed.cell) next.push(landed.cell)
        }
    const door = this.doors.get(`${cell.x},${cell.y}`)
    if (door) next.push(door)
    if (this.glides)
      for (const gadget of this.level.gadgets ?? [])
        if (gadget.kind === 'updraft') {
          const { left, right, top, bottom } = gadgetBox(gadget)
          if (
            cell.x >= left - 6 &&
            cell.x <= right + 6 &&
            cell.y >= top &&
            cell.y <= bottom + 3
          )
            for (let x = left - 5; x <= right + 5; x++)
              for (let y = Math.max(0, top - 2); y <= bottom; y++)
                if (this.standing(x, y)) next.push({ x, y })
        }
    return { next, goal }
  }

  /** Where she first comes to rest from the start tile. */
  landing(): Cell | null {
    const { col, row } = this.stage.start
    if (this.standing(col, row)) return { x: col, y: row }
    return this.arc({ x: col, y: row }, 0, 0).cell
  }
}

/** Every cell she can reach, whether the finish is among them, and the traps. */
export function searchMakerRoute(level: MakerLevel) {
  const map = new RouteMap(level)
  const start = map.landing()
  const key = (cell: Cell) => cell.y * map.cols + cell.x
  const back = new Map<number, number[]>()
  const seen = new Map<number, Cell>()
  const finishers: number[] = []
  if (start) {
    const queue = [start]
    seen.set(key(start), start)
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i]!
      const { next, goal } = map.from(cell)
      if (goal) finishers.push(key(cell))
      for (const to of next) {
        const id = key(to)
        if (!back.has(id)) back.set(id, [])
        back.get(id)!.push(key(cell))
        if (!seen.has(id)) {
          seen.set(id, to)
          queue.push(to)
        }
      }
    }
  }
  const safe = new Set(finishers)
  const queue = [...finishers]
  for (let i = 0; i < queue.length; i++)
    for (const id of back.get(queue[i]!) ?? [])
      if (!safe.has(id)) {
        safe.add(id)
        queue.push(id)
      }
  const traps = [...seen].filter(([id]) => !safe.has(id)).map(([, c]) => c)
  return { start, finish: finishers.length > 0, reached: seen, traps }
}

const NEEDS: {
  tile: string
  any: string
  gadget?: MakerGadgetKind[]
  text: string
}[] = [
  { tile: 'g', any: 'v', text: 'A valve gate needs a valve switch to open it' },
  { tile: '[', any: '0', text: 'A padlocked bolt needs a brass key' },
  {
    tile: 'Z',
    any: '_',
    gadget: ['gate'],
    text: 'A sluice gate needs a scale plate',
  },
  {
    tile: '_',
    any: '5cx{',
    gadget: ['barrel'],
    text: 'A scale plate needs a weight: Ballast Boots, a crate, springfruit or Gurgle',
  },
  { tile: 'X', any: 'M', text: 'A boss gate needs a boss behind it' },
  {
    tile: 'M',
    any: 'X',
    text: 'A boss only wakes once she passes a boss gate',
  },
]

const GADGET_NEEDS: Partial<
  Record<MakerGadgetKind, { any: string; text: string }>
> = {
  updraft: {
    any: '47',
    text: 'An updraft only lifts a glider: add a Sailwing or Bellows Glider',
  },
  crystal: { any: '5', text: 'A brittle floor needs Ballast Boots to break' },
  seesaw: {
    any: '5j',
    text: 'A seesaw needs Ballast Boots or a gasket golem to flip',
  },
  roots: { any: '{', text: 'A root curtain needs a moss lantern to carry' },
  beat: { any: 'P', text: 'A beat hall needs moving pistons in it' },
  piston: {
    any: 'P',
    text: 'Piston timing needs a moving piston in its columns',
  },
  belts: { any: '<>', text: 'A belt switch needs conveyor tiles on its row' },
  lock: { any: 'Z', text: 'A plate lock group needs a sluice gate' },
}

function find(level: MakerLevel, tiles: string): Cell | undefined {
  for (let y = 0; y < level.rows.length; y++)
    for (let x = 0; x < level.rows[y]!.length; x++)
      if (tiles.includes(level.rows[y]![x]!)) return { x, y }
  return undefined
}

const at = (gadget: MakerGadget): Cell => ({ x: gadget.x, y: gadget.y })

/** What a fair course should fix, the most serious first. */
export function checkMakerLevel(level: MakerLevel): MakerFinding[] {
  const found: MakerFinding[] = []
  const placed = (kind: MakerGadgetKind) =>
    !!level.gadgets?.some((gadget) => gadget.kind === kind)
  const route = searchMakerRoute(level)
  const start = find(level, '@')!
  const goal = find(level, 'G')!
  if (!route.start)
    found.push({
      weight: 'stop',
      text: 'She falls from the start with nothing to land on',
      at: start,
    })
  else if (!route.finish)
    found.push({
      weight: 'stop',
      text: 'No way from the start to the finish turned up',
      at: goal,
    })
  else if (route.traps.length) {
    const first = route.traps.sort((a, b) => a.x - b.x || a.y - b.y)[0]!
    found.push({
      weight: 'warn',
      text: `She can get stuck here with no way on (${route.traps.length} ${
        route.traps.length === 1 ? 'tile' : 'tiles'
      })`,
      at: first,
    })
  }
  for (const need of NEEDS) {
    const cell = find(level, need.tile)
    if (cell && !find(level, need.any) && !need.gadget?.some(placed))
      found.push({ weight: 'warn', text: need.text, at: cell })
  }
  if (
    find(level, 'w') === undefined &&
    placed('current') &&
    !placed('pool') &&
    !placed('tide')
  )
    found.push({
      weight: 'warn',
      text: 'A current needs water to run through',
      at: at(level.gadgets!.find((g) => g.kind === 'current')!),
    })
  for (const gadget of level.gadgets ?? []) {
    const need = GADGET_NEEDS[gadget.kind]
    if (need && !find(level, need.any))
      found.push({ weight: 'warn', text: need.text, at: at(gadget) })
    if (
      gadget.kind === 'secret' &&
      gadget.set?.hidden &&
      !find(level, '{') &&
      !placed('sconce')
    )
      found.push({
        weight: 'warn',
        text: 'A hidden secret exit needs a moss lantern to show it',
        at: at(gadget),
      })
  }
  const near = [...'prmkulhjyniz(tT!aACHIJNORSUVWY^q'].flatMap((tile) => {
    const cells: Cell[] = []
    level.rows.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (
          c === tile &&
          Math.abs(x - start.x) < 5 &&
          Math.abs(y - start.y) < 4
        )
          cells.push({ x, y })
      }),
    )
    return cells
  })[0]
  if (near)
    found.push({
      weight: 'warn',
      text: 'A foe or hazard is right on top of the start',
      at: near,
    })
  const flags = level.rows.flatMap((row, y) =>
    [...row].flatMap((c, x) => (c === 'K' ? [{ x, y }] : [])),
  )
  const cols = level.rows[0]!.length
  for (const flag of flags)
    if (route.start && !level.space) {
      const below = level.rows
        .slice(flag.y + 1)
        .some((row) => row[flag.x] !== '.')
      if (!below)
        found.push({
          weight: 'warn',
          text: 'A checkpoint hangs over a pit, so she would fall again',
          at: flag,
        })
    }
  if (cols > 110 && !flags.length)
    found.push({
      weight: 'tip',
      text: 'A course this long is kinder with a checkpoint',
    })
  if (level.autoScroll && level.autoScroll.speed > 2)
    found.push({
      weight: 'tip',
      text: 'The camera moves nearly as fast as she runs without sprinting',
    })
  const order = { stop: 0, warn: 1, tip: 2 }
  return found.sort((a, b) => order[a.weight] - order[b.weight])
}
