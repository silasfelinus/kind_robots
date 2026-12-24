/**
 * What the Save the Plumber level maker can place beyond single tiles, and
 * how every course mechanic the game knows reaches the maker
 * (conductor save-the-plumber t-027).
 *
 * A gadget is a shape on the grid with a few numbers, turned into the same
 * StageDef fields the campaign's courses use, so a maker course plays through
 * the campaign's own code. STAGE_SUPPORT and WILDWATER_SUPPORT name every
 * field of those types: a new mechanic does not typecheck until someone says
 * whether the maker offers it.
 */
import type { StageDef, WildwaterDef } from './savePlumberLevels'

export type GadgetShape = 'area' | 'columns' | 'row' | 'line' | 'point'

export type GadgetField = {
  key: string
  label: string
  /** The setting a new gadget starts with. */
  start: number
  min: number
  max: number
  step: number
  /** Counted in ticks, sixty to a second. */
  time?: true
  /** Named choices instead of a number. */
  choices?: readonly { value: number; label: string }[]
}

/** A placed gadget. Line gadgets run from (x, y) to (x2, y2). */
export type MakerGadget = {
  kind: MakerGadgetKind
  x: number
  y: number
  x2: number
  y2: number
  set?: Record<string, number>
}

type Box = {
  left: number
  right: number
  top: number
  bottom: number
  gadget: MakerGadget
  get: (key: string) => number
}

export type GadgetDef = {
  name: string
  icon: string
  group: string
  shape: GadgetShape
  help: string
  fields?: readonly GadgetField[]
  /** How many one course may hold (default 12). */
  limit?: number
  /** Smallest and largest size in tiles, for shapes that have one. */
  minWidth?: number
  maxWidth?: number
  minHeight?: number
  /** Where the gadget sits in the player's way or helps her, for the checks. */
  helps?: 'ride' | 'lift' | 'swim' | 'bounce'
  build: (def: StageDef, box: Box) => void
}

export const MAKER_GADGET_LIMIT = 60

const ticks = (
  key: string,
  label: string,
  start: number,
  min: number,
  max: number,
  step = 30,
): GadgetField => ({ key, label, start, min, max, step, time: true })

const choice = (
  key: string,
  label: string,
  start: number,
  choices: GadgetField['choices'],
): GadgetField => ({
  key,
  label,
  start,
  min: Math.min(...choices!.map((c) => c.value)),
  max: Math.max(...choices!.map((c) => c.value)),
  step: 1,
  choices,
})

const EITHER_WAY = [
  { value: -1, label: 'Left' },
  { value: 1, label: 'Right' },
] as const

/** Fields a maker course may start without: arrays grow, wildwater is shared. */
function grow<K extends keyof StageDef>(
  def: StageDef,
  key: K,
  item: NonNullable<StageDef[K]> extends readonly (infer I)[] ? I : never,
) {
  const list = (def[key] ?? []) as unknown[]
  ;(def as Record<string, unknown>)[key] = [...list, item]
}

function wild(def: StageDef): WildwaterDef {
  def.wildwater ??= {
    name: 'Wildwater',
    tap: { col: -1, row: -1 },
    pearl: { col: -1, row: -1 },
    steps: [],
  }
  return def.wildwater
}

const rect = ({ left, right, top, bottom }: Box) => ({
  from: left,
  to: right,
  top,
  bottom,
})

function defineGadgets<K extends string>(gadgets: Record<K, GadgetDef>) {
  return gadgets
}

export const MAKER_GADGETS = defineGadgets({
  pipe: {
    name: 'Pipe link',
    icon: '⤳',
    group: 'Routes',
    shape: 'line',
    help: 'Drag from the top of an entrance pipe to the top of the return pipe it leads to.',
    limit: 16,
    build: (def, { gadget: g }) =>
      grow(def, 'pipeLinks', {
        from: { col: g.x, row: g.y },
        to: { col: g.x2, row: g.y2 },
      }),
  },
  secret: {
    name: 'Secret exit',
    icon: '◉',
    group: 'Routes',
    shape: 'point',
    help: 'A second way out. She stands on it and presses Down.',
    limit: 1,
    fields: [
      choice('hidden', 'Shown', 0, [
        { value: 0, label: 'Always' },
        { value: 1, label: 'By lantern light' },
      ]),
    ],
    build: (def, { left, bottom, get }) => {
      def.secretExit = { col: left, row: bottom }
      if (get('hidden')) def.lanternValve = true
    },
  },
  barrel: {
    name: 'Gurgle’s barrel',
    icon: '◒',
    group: 'Routes',
    shape: 'point',
    help: 'Gurgle hatches here and can be ridden: Down with the wrench mounts.',
    limit: 1,
    build: (def, { left, bottom }) => {
      def.gurgleBarrel = { col: left, row: bottom }
    },
  },
  lock: {
    name: 'Plate lock group',
    icon: '⊞',
    group: 'Routes',
    shape: 'columns',
    help: 'Scale plates and sluice gates in these columns work as their own lock.',
    limit: 8,
    build: (def, { left, right }) =>
      grow(def, 'plateLocks', { from: left, to: right }),
  },

  pool: {
    name: 'Seawater',
    icon: '≈',
    group: 'Water',
    shape: 'area',
    help: 'Fills the empty tiles with sea. Deadly without the Tidecoat, and items can sit in it.',
    limit: 16,
    helps: 'swim',
    build: (def, box) => grow(def, 'flooded', rect(box)),
  },
  current: {
    name: 'Current',
    icon: '⇝',
    group: 'Water',
    shape: 'area',
    help: 'Carries a swimmer along. Place it over water.',
    fields: [
      {
        key: 'push',
        label: 'Push',
        start: 1.2,
        min: -2.4,
        max: 2.4,
        step: 0.2,
      },
      ticks('every', 'Turns round every', 0, 0, 600, 120),
    ],
    build: (def, box) => {
      const push = box.get('push')
      const every = box.get('every')
      grow(def, 'currents', {
        ...rect(box),
        push,
        ...(every ? { flip: { push: -push, every } } : {}),
      })
    },
  },
  tide: {
    name: 'Tide basin',
    icon: '♒',
    group: 'Water',
    shape: 'area',
    help: 'Empties and floods on a clock. Cross at low water. Every basin shares one clock.',
    limit: 8,
    fields: [ticks('period', 'Full tide', 600, 300, 1200, 60)],
    build: (def, { left, right, top, bottom, get }) => {
      def.fortTide ??= { period: get('period'), basins: [] }
      def.fortTide.basins.push({
        from: left,
        to: right,
        bed: bottom,
        high: top,
      })
    },
  },
  raft: {
    name: 'Drifting raft',
    icon: '⛵',
    group: 'Water',
    shape: 'row',
    help: 'Waits at its left end until she steps aboard, then drifts to the right end.',
    limit: 6,
    minWidth: 6,
    helps: 'ride',
    fields: [
      { key: 'speed', label: 'Speed', start: 1, min: 0.4, max: 2, step: 0.2 },
    ],
    build: (def, { left, right, top, get }) => {
      const leg = { row: top, from: left, to: right, speed: get('speed') }
      if (def.raftRide) grow(def, 'raftLegs', leg)
      else def.raftRide = leg
    },
  },
  piers: {
    name: 'Sinking piers',
    icon: '⚓',
    group: 'Water',
    shape: 'row',
    help: 'Two-tile piers that settle under her weight, with an optional cross-current.',
    limit: 4,
    minWidth: 2,
    helps: 'ride',
    fields: [
      { key: 'gap', label: 'Spacing', start: 5, min: 3, max: 8, step: 1 },
      {
        key: 'push',
        label: 'Current',
        start: 0,
        min: -1.2,
        max: 1.2,
        step: 0.2,
      },
    ],
    build: (def, { left, right, top, get }) => {
      const cols: number[] = []
      for (let col = left; col + 1 <= right; col += get('gap')) cols.push(col)
      const room = {
        row: top,
        cols,
        current: { from: left, to: right, push: get('push') },
      }
      if (def.sinkingPiers) (def.sinkingPiers.rooms ??= []).push(room)
      else def.sinkingPiers = room
    },
  },
  kelp: {
    name: 'Glass kelp',
    icon: '⫴',
    group: 'Water',
    shape: 'area',
    help: 'Solid stalks of glass kelp.',
    build: (def, { left, right, top, bottom }) => {
      for (let col = left; col <= right; col++)
        grow(def, 'glassKelp', { col, top, bottom })
    },
  },

  updraft: {
    name: 'Updraft',
    icon: '⇑',
    group: 'Air',
    shape: 'area',
    help: 'Lifts her while she glides on the Sailwing or Bellows Glider.',
    limit: 16,
    helps: 'lift',
    build: (def, box) => grow(def, 'updrafts', rect(box)),
  },
  wind: {
    name: 'Wind room',
    icon: '≋',
    group: 'Air',
    shape: 'columns',
    help: 'Blows over these columns, in gusts or without a break. Replaces wind-corridor tiles.',
    fields: [
      choice('dir', 'Blows', -1, EITHER_WAY),
      {
        key: 'gust',
        label: 'Strength',
        start: 0.8,
        min: 0.2,
        max: 1.4,
        step: 0.2,
      },
      choice('steady', 'Pattern', 0, [
        { value: 0, label: 'Gusts' },
        { value: 1, label: 'Steady' },
      ]),
    ],
    build: (def, { left, right, get }) =>
      grow(def, 'windRooms', {
        from: left,
        to: right,
        dir: get('dir') < 0 ? -1 : 1,
        gust: get('gust'),
        ...(get('steady') ? { steady: true as const } : {}),
      }),
  },
  mites: {
    name: 'Umbrella rain',
    icon: '☂',
    group: 'Air',
    shape: 'columns',
    help: 'Umbrella mites keep floating down on her while she is in these columns.',
    limit: 1,
    fields: [
      ticks('period', 'One every', 120, 60, 300, 20),
      { key: 'max', label: 'Most at once', start: 2, min: 1, max: 5, step: 1 },
    ],
    build: (def, { left, right, get }) => {
      def.miteRain = {
        from: left,
        to: right,
        period: get('period'),
        max: get('max'),
        offsets: [1, -2, 2, 0, -1, 3],
      }
    },
  },

  zipline: {
    name: 'Zipline',
    icon: '⤡',
    group: 'Rides',
    shape: 'line',
    help: 'Drag from the handle down to the end. She hooks on by touching the handle.',
    minWidth: 3,
    helps: 'ride',
    build: (def, { gadget: g }) =>
      grow(def, 'ziplines', {
        from: { col: g.x, row: g.y },
        to: { col: g.x2, row: g.y2 },
      }),
  },
  cable: {
    name: 'Cable car',
    icon: '⇄',
    group: 'Rides',
    shape: 'line',
    help: 'A three-tile deck that shuttles between both ends for ever.',
    helps: 'ride',
    fields: [
      ticks('travel', 'Trip', 150, 60, 480),
      ticks('dwell', 'Waits', 60, 30, 240),
      ticks('phase', 'Head start', 0, 0, 480),
    ],
    build: (def, { gadget: g, get }) =>
      grow(def, 'cableCars', {
        from: { col: g.x, row: g.y },
        to: { col: g.x2, row: g.y2 },
        travel: get('travel'),
        dwell: get('dwell'),
        phase: get('phase'),
      }),
  },
  cart: {
    name: 'Rail cart',
    icon: '⛟',
    group: 'Rides',
    shape: 'line',
    help: 'Waits at the left end until she steps on, then rolls to the right end.',
    limit: 6,
    minWidth: 6,
    helps: 'ride',
    fields: [
      { key: 'speed', label: 'Speed', start: 2, min: 1, max: 3.5, step: 0.5 },
    ],
    build: (def, { gadget: g, get }) => {
      const ends = [
        { col: g.x, row: g.y },
        { col: g.x2, row: g.y2 },
      ].sort((a, b) => a.col - b.col)
      grow(def, 'cartLines', { rails: ends, speed: get('speed') })
    },
  },
  trapeze: {
    name: 'Trapeze',
    icon: '⌒',
    group: 'Rides',
    shape: 'point',
    help: 'A swinging deck hung from this tile.',
    limit: 1,
    helps: 'ride',
    fields: [
      { key: 'radius', label: 'Rope', start: 5, min: 3, max: 9, step: 1 },
      ticks('period', 'Swing', 200, 120, 400, 40),
    ],
    build: (def, { left, top, get }) => {
      def.trapeze = {
        col: left,
        row: top,
        radius: get('radius'),
        period: get('period'),
      }
    },
  },
  wheel: {
    name: 'Turning wheel',
    icon: '✣',
    group: 'Rides',
    shape: 'point',
    help: 'Decks riding a circle round this hub.',
    limit: 6,
    helps: 'ride',
    fields: [
      { key: 'radius', label: 'Radius', start: 4, min: 2, max: 8, step: 1 },
      { key: 'count', label: 'Decks', start: 4, min: 1, max: 8, step: 1 },
      { key: 'deck', label: 'Deck width', start: 2, min: 2, max: 4, step: 1 },
      ticks('period', 'One turn', 480, 240, 1200, 60),
      choice('look', 'Look', 0, [
        { value: 0, label: 'Sails' },
        { value: 1, label: 'Gear' },
      ]),
    ],
    build: (def, { left, top, get }) =>
      grow(def, 'millWheels', {
        col: left + 0.5,
        row: top + 0.5,
        radius: get('radius'),
        count: get('count'),
        deck: get('deck'),
        period: get('period'),
        look: get('look') ? 'gear' : 'sail',
      }),
  },
  seesaw: {
    name: 'Seesaw',
    icon: '⚖',
    group: 'Rides',
    shape: 'point',
    help: 'Land hard on the raised end (Ballast Boots) to flip it and launch what stands on the other.',
    limit: 6,
    helps: 'bounce',
    fields: [
      { key: 'arm', label: 'Arm', start: 3, min: 2, max: 5, step: 1 },
      { key: 'lift', label: 'Lift', start: 2, min: 1, max: 3, step: 1 },
      choice('down', 'Low end', -1, EITHER_WAY),
    ],
    build: (def, { left, top, get }) =>
      grow(def, 'seesaws', {
        pivot: left,
        arm: get('arm'),
        row: top,
        lift: get('lift'),
        down: get('down') < 0 ? 'left' : 'right',
      }),
  },
  planter: {
    name: 'Hanging planter',
    icon: '♣',
    group: 'Rides',
    shape: 'point',
    help: 'A four-tile planter that swings on its chain.',
    helps: 'ride',
    fields: [choice('direction', 'Swings first', 1, EITHER_WAY)],
    build: (def, { left, top, get }) =>
      grow(def, 'planters', {
        col: left,
        row: top,
        direction: get('direction') < 0 ? -1 : 1,
      }),
  },
  crates: {
    name: 'Falling crate deck',
    icon: '▤',
    group: 'Rides',
    shape: 'row',
    help: 'Crates that drop away soon after she lands, then come back.',
    limit: 6,
    minWidth: 2,
    helps: 'ride',
    fields: [
      { key: 'gap', label: 'Spacing', start: 3, min: 2, max: 6, step: 1 },
    ],
    build: (def, { left, right, top, get }) => {
      const cols: number[] = []
      for (let col = left; col + 1 <= right; col += get('gap')) cols.push(col)
      grow(def, 'sortingCrates', {
        row: top,
        cols,
        ceiling: Math.max(1, top - 10),
      })
    },
  },

  rod: {
    name: 'Lightning rod',
    icon: 'ϟ',
    group: 'Timing',
    shape: 'point',
    help: 'Hums, then strikes the air around it. Ballast Boots draw the bolt.',
    fields: [
      ticks('period', 'Strikes every', 180, 120, 360),
      ticks('phase', 'Head start', 0, 0, 330),
    ],
    build: (def, { left, bottom, get }) =>
      grow(def, 'lightningRods', {
        col: left,
        row: bottom + 1,
        period: get('period'),
        phase: get('phase') % get('period'),
      }),
  },
  bell: {
    name: 'Echo bell',
    icon: '♪',
    group: 'Timing',
    shape: 'area',
    help: 'Rings waves along the floor of this chamber: jump the low ones, duck the high ones.',
    limit: 8,
    minWidth: 6,
    minHeight: 4,
    fields: [
      ticks('period', 'Rings every', 180, 120, 360),
      ticks('phase', 'Head start', 0, 0, 330),
      choice('peal', 'Waves', 2, [
        { value: 0, label: 'Low' },
        { value: 1, label: 'High' },
        { value: 2, label: 'Both in turn' },
      ]),
    ],
    build: (def, { left, right, bottom, get }) =>
      grow(def, 'echoBells', {
        col: Math.floor((left + right) / 2),
        row: bottom + 1,
        period: get('period'),
        phase: get('phase') % get('period'),
        peal: ([['low'], ['high'], ['low', 'high']] as ('low' | 'high')[][])[
          get('peal')
        ]!,
        from: left,
        to: right,
      }),
  },
  press: {
    name: 'Fruit press',
    icon: '⬓',
    group: 'Timing',
    shape: 'area',
    help: 'Drips, then slams from the top of the box to its floor. Springfruit props it or gets pressed.',
    limit: 10,
    minWidth: 2,
    maxWidth: 6,
    minHeight: 3,
    fields: [
      ticks('period', 'Slams every', 150, 120, 360),
      ticks('phase', 'Head start', 0, 0, 330),
      choice('squirt', 'Squirts', 1, EITHER_WAY),
    ],
    build: (def, { left, right, top, bottom, get }) =>
      grow(def, 'presses', {
        col: left,
        width: right - left + 1,
        top,
        bed: bottom + 1,
        period: get('period'),
        phase: get('phase') % get('period'),
        squirt: get('squirt') < 0 ? -1 : 1,
      }),
  },
  beat: {
    name: 'Beat hall',
    icon: '♫',
    group: 'Timing',
    shape: 'columns',
    help: 'Moving pistons in these columns step up and down on a beat.',
    limit: 6,
    fields: [
      choice('period', 'Beat', 48, [
        { value: 24, label: 'Double time' },
        { value: 36, label: 'Quick' },
        { value: 48, label: 'Steady' },
        { value: 72, label: 'Slow' },
      ]),
    ],
    build: (def, { left, right, get }) =>
      grow(def, 'beatPlatforms', {
        from: left,
        to: right,
        period: get('period'),
      }),
  },
  belts: {
    name: 'Belt switch',
    icon: '⇆',
    group: 'Timing',
    shape: 'row',
    help: 'Conveyor tiles on this row reverse on a clock. Every switch shares one clock.',
    limit: 10,
    fields: [ticks('every', 'Reverses every', 300, 150, 600, 30)],
    build: (def, { left, right, top, get }) => {
      def.spillwayFlow ??= { every: get('every'), warn: 75, spans: [] }
      def.spillwayFlow.spans.push({ row: top, from: left, to: right })
    },
  },
  piston: {
    name: 'Piston timing',
    icon: '◔',
    group: 'Timing',
    shape: 'columns',
    help: 'Gives the moving pistons in these columns the same place in their stroke.',
    limit: 24,
    fields: [ticks('phase', 'Head start', 0, 0, 240, 15)],
    build: (def, { left, right, get }) => {
      const phases = { ...def.pistonPhases }
      for (let col = left; col <= right; col++) phases[col] = get('phase')
      def.pistonPhases = phases
    },
  },
  soot: {
    name: 'Rising soot',
    icon: '▲',
    group: 'Timing',
    shape: 'columns',
    help: 'Soot climbs after her from below while she is in these columns. The bell gives her a rest.',
    limit: 1,
    minWidth: 8,
    fields: [
      {
        key: 'rise',
        label: 'Climb speed',
        start: 0.4,
        min: 0.2,
        max: 1.2,
        step: 0.1,
      },
      {
        key: 'bell',
        label: 'Bell at %',
        start: 60,
        min: 20,
        max: 90,
        step: 10,
      },
    ],
    build: (def, { left, right, get }) => {
      def.sootChase = {
        from: left,
        to: right,
        bell: left + Math.round(((right - left) * get('bell')) / 100),
        rise: get('rise'),
        finalRise: get('rise') * 1.25,
      }
    },
  },
  gate: {
    name: 'Noise gate',
    icon: '⟅',
    group: 'Timing',
    shape: 'area',
    help: 'Lifts for a while at a loud noise (a ground pound, a gust). A hush gate wants a soft thud.',
    limit: 8,
    maxWidth: 1,
    minHeight: 2,
    fields: [
      choice('hush', 'Opens to', 0, [
        { value: 0, label: 'Loud noise' },
        { value: 1, label: 'A soft thud' },
      ]),
    ],
    build: (def, { left, top, bottom, get }) => {
      def.rows = def.rows.map((line, row) =>
        row >= top && row <= bottom && line[left] === '.'
          ? line.slice(0, left) + 'Z' + line.slice(left + 1)
          : line,
      )
      grow(def, 'echoGates', {
        col: left,
        top,
        bottom,
        ...(get('hush') ? { hush: true as const } : {}),
      })
    },
  },

  dark: {
    name: 'Dark room',
    icon: '◐',
    group: 'Light',
    shape: 'area',
    help: 'Only lit by her lantern and moss lanterns while she is inside.',
    limit: 16,
    build: (def, box) => grow(def, 'darkZones', rect(box)),
  },
  sconce: {
    name: 'Wall lantern',
    icon: '✦',
    group: 'Light',
    shape: 'point',
    help: 'Lights the dark around it.',
    limit: 24,
    build: (def, { left, top }) =>
      grow(def, 'mossSconces', { col: left, row: top }),
  },
  fireflies: {
    name: 'Fireflies',
    icon: '⁂',
    group: 'Light',
    shape: 'point',
    help: 'A small swarm. Use one, three or four to mark a way.',
    limit: 24,
    fields: [
      choice('count', 'Swarm', 3, [
        { value: 1, label: 'One' },
        { value: 3, label: 'Three' },
        { value: 4, label: 'Four' },
      ]),
      choice('blue', 'Color', 0, [
        { value: 0, label: 'Gold' },
        { value: 1, label: 'Blue' },
      ]),
    ],
    build: (def, { left, top, get }) =>
      grow(def, 'fireflies', {
        col: left,
        row: top,
        count: get('count') === 1 ? 1 : get('count') === 4 ? 4 : 3,
        ...(get('blue') ? { blue: true as const } : {}),
      }),
  },
  roots: {
    name: 'Root curtain',
    icon: '⸾',
    group: 'Light',
    shape: 'area',
    help: 'A wall of roots that draws back from a carried moss lantern’s light.',
    limit: 8,
    maxWidth: 2,
    build: (def, { left, right, top, bottom }) => {
      for (let col = left; col <= right; col++)
        grow(def, 'rootCurtains', { col, top, bottom })
    },
  },
  crystal: {
    name: 'Brittle floor',
    icon: '❖',
    group: 'Light',
    shape: 'row',
    help: 'Hard blocks on this row shatter together under a Ballast Boots landing.',
    build: (def, { left, right, top }) =>
      grow(def, 'crystalFloors', { row: top, from: left, to: right }),
  },

  tap: {
    name: 'Wildwater tap',
    icon: '⊗',
    group: 'Wildwater',
    shape: 'point',
    help: 'X beside it starts Wildwater: Wildwater steps appear until she takes the Pearl.',
    limit: 1,
    build: (def, { left, bottom }) => {
      wild(def).tap = { col: left, row: bottom + 1 }
    },
  },
  pearl: {
    name: 'Pearl',
    icon: '○',
    group: 'Wildwater',
    shape: 'point',
    help: 'Ends Wildwater. Needs a tap in the same course.',
    limit: 1,
    build: (def, { left, bottom }) => {
      wild(def).pearl = { col: left, row: bottom + 1 }
    },
  },
  step: {
    name: 'Wildwater step',
    icon: '┅',
    group: 'Wildwater',
    shape: 'row',
    help: 'A ledge that is only there during Wildwater.',
    limit: 16,
    helps: 'ride',
    build: (def, { left, right, top }) => {
      wild(def).steps.push({ row: top, from: left, to: right })
    },
  },
  well: {
    name: 'Wildwater well',
    icon: '⊔',
    group: 'Wildwater',
    shape: 'area',
    help: 'Fills with water anyone can swim in while Wildwater lasts.',
    limit: 1,
    minHeight: 2,
    helps: 'swim',
    fields: [ticks('rise', 'Fills in', 180, 60, 600)],
    build: (def, box) => {
      wild(def).wellFills = { ...rect(box), rise: box.get('rise') }
    },
  },
})

export type MakerGadgetKind = keyof typeof MAKER_GADGETS

export function gadgetDef(kind: MakerGadgetKind): GadgetDef {
  return MAKER_GADGETS[kind]
}

export function isGadgetKind(value: unknown): value is MakerGadgetKind {
  return typeof value === 'string' && Object.hasOwn(MAKER_GADGETS, value)
}

export const GADGET_GROUPS: { name: string; icon: string }[] = [
  { name: 'Routes', icon: '⤳' },
  { name: 'Rides', icon: '⇄' },
  { name: 'Water', icon: '≈' },
  { name: 'Air', icon: '⇑' },
  { name: 'Timing', icon: '♫' },
  { name: 'Light', icon: '◐' },
  { name: 'Wildwater', icon: '⊗' },
]

export function gadgetsIn(group: string) {
  return (Object.keys(MAKER_GADGETS) as MakerGadgetKind[])
    .filter((kind) => gadgetDef(kind).group === group)
    .map((kind) => ({ kind, ...gadgetDef(kind) }))
}

/** The number a gadget's setting holds, or the one it starts with. */
export function gadgetValue(gadget: MakerGadget, key: string): number {
  const field = gadgetDef(gadget.kind).fields?.find((f) => f.key === key)
  return gadget.set?.[key] ?? field?.start ?? 0
}

export function gadgetBox(gadget: MakerGadget): Box {
  return {
    left: Math.min(gadget.x, gadget.x2),
    right: Math.max(gadget.x, gadget.x2),
    top: Math.min(gadget.y, gadget.y2),
    bottom: Math.max(gadget.y, gadget.y2),
    gadget,
    get: (key) => gadgetValue(gadget, key),
  }
}

/** Fit a drag to what the gadget's shape allows. */
export function shapeGadget(
  kind: MakerGadgetKind,
  from: { x: number; y: number },
  to: { x: number; y: number },
  size: { cols: number; rows: number },
): MakerGadget {
  const def = gadgetDef(kind)
  if (def.shape === 'point')
    return { kind, x: to.x, y: to.y, x2: to.x, y2: to.y }
  if (def.shape === 'line') {
    const wide = Math.abs(to.x - from.x)
    const least = def.minWidth ?? 0
    const x2 =
      wide >= least
        ? to.x
        : from.x + least < size.cols
          ? from.x + least
          : from.x - least
    return { kind, x: from.x, y: from.y, x2, y2: to.y }
  }
  let left = Math.min(from.x, to.x)
  let right = Math.max(from.x, to.x)
  let top = Math.min(from.y, to.y)
  let bottom = Math.max(from.y, to.y)
  const least = def.minWidth ?? 1
  if (right - left + 1 < least) right = left + least - 1
  if (right >= size.cols) {
    left = Math.max(0, left - (right - size.cols + 1))
    right = size.cols - 1
  }
  if (def.maxWidth) right = Math.min(right, left + def.maxWidth - 1)
  if (def.shape === 'columns') {
    top = 0
    bottom = size.rows - 1
  } else if (def.shape === 'row') top = bottom = from.y
  else if (bottom - top + 1 < (def.minHeight ?? 1)) {
    top = bottom - (def.minHeight ?? 1) + 1
    if (top < 0) {
      top = 0
      bottom = (def.minHeight ?? 1) - 1
    }
  }
  return { kind, x: left, y: top, x2: right, y2: bottom }
}

const whole = (value: unknown, below: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) < below

/** Check untrusted gadgets against the catalog; anything odd is refused by name. */
export function readGadgets(
  raw: unknown,
  size: { cols: number; rows: number },
): MakerGadget[] {
  if (raw === undefined) return []
  if (!Array.isArray(raw) || raw.length > MAKER_GADGET_LIMIT)
    throw new Error(`A course holds up to ${MAKER_GADGET_LIMIT} gadgets`)
  const counts = new Map<string, number>()
  return raw.map((entry) => {
    const value = (entry ?? {}) as Record<string, unknown>
    if (!isGadgetKind(value.kind)) throw new Error('Unknown gadget')
    const kind = value.kind
    const def = gadgetDef(kind)
    const { x, y, x2, y2 } = value
    if (
      !whole(x, size.cols) ||
      !whole(x2, size.cols) ||
      !whole(y, size.rows) ||
      !whole(y2, size.rows)
    )
      throw new Error(`${def.name} is outside the course`)
    const width = Math.abs(x2 - x) + (def.shape === 'line' ? 0 : 1)
    const height = Math.abs(y2 - y) + 1
    if (def.shape === 'point' && (width > 1 || height > 1))
      throw new Error(`${def.name} sits on one tile`)
    if (def.shape !== 'line' && (x2 < x || y2 < y))
      throw new Error(`${def.name} has its corners swapped`)
    if (def.shape === 'row' && height > 1)
      throw new Error(`${def.name} runs along one row`)
    if (
      width < (def.minWidth ?? 0) ||
      width > (def.maxWidth ?? size.cols) ||
      height < (def.minHeight ?? 1)
    )
      throw new Error(`${def.name} is the wrong size`)
    if (kind === 'zipline' && y2 < y)
      throw new Error('A zipline runs downhill from its handle')
    if (kind === 'cable' && Math.max(x, x2) + 2 >= size.cols)
      throw new Error('Leave three tiles of room for the cable car')
    const count = (counts.get(kind) ?? 0) + 1
    if (count > (def.limit ?? 12))
      throw new Error(`Too many of ${def.name} in one course`)
    counts.set(kind, count)
    const set: Record<string, number> = {}
    const given = (value.set ?? {}) as Record<string, unknown>
    if (typeof given !== 'object' || Array.isArray(given))
      throw new Error(`${def.name} has unreadable settings`)
    for (const field of def.fields ?? []) {
      const held = given[field.key]
      if (held === undefined) continue
      if (
        typeof held !== 'number' ||
        !Number.isFinite(held) ||
        held < field.min ||
        held > field.max ||
        (field.choices && !field.choices.some((c) => c.value === held))
      )
        throw new Error(`${def.name}: ${field.label} is out of range`)
      const rounded = Math.round(held * 100) / 100
      if (rounded !== field.start) set[field.key] = rounded
    }
    return {
      kind,
      x,
      y,
      x2,
      y2,
      ...(Object.keys(set).length ? { set } : {}),
    }
  })
}

/** Whole-course rules the runtime already has, as switches. */
export const MAKER_RULES = {
  storm: { name: 'Rain across the screen', apply: { storm: true } },
  descent: { name: 'Camera looks down the fall', apply: { descent: true } },
  booths: {
    name: 'Powers come back after she takes them',
    apply: { restockingBooths: true },
  },
  roots: {
    name: 'Thin ice is crumbling root that grows back',
    apply: { crumblingRoots: true },
  },
  springs: {
    name: 'Ballast Boots hold springs down',
    apply: { ballastSprings: true },
  },
} as const satisfies Record<string, { name: string; apply: Partial<StageDef> }>

export type MakerRule = keyof typeof MAKER_RULES

export function readRules(raw: unknown): MakerRule[] {
  if (raw === undefined) return []
  if (
    !Array.isArray(raw) ||
    raw.some(
      (rule) => typeof rule !== 'string' || !Object.hasOwn(MAKER_RULES, rule),
    )
  )
    throw new Error('Unknown course rule')
  return (Object.keys(MAKER_RULES) as MakerRule[]).filter((rule) =>
    raw.includes(rule),
  )
}

/** How the maker reaches one of the game's course mechanics. */
export type MakerSupport =
  | { by: 'tiles' | 'setting'; note?: string }
  | { by: 'gadget'; kind: MakerGadgetKind }
  | { by: 'rule'; rule: MakerRule }
  /** Not offered: `note` says what it needs or which course it belongs to. */
  | { by: 'campaign'; note: string }

const gadget = (kind: MakerGadgetKind): MakerSupport => ({ by: 'gadget', kind })
const rule = (name: MakerRule): MakerSupport => ({ by: 'rule', rule: name })
const campaign = (note: string): MakerSupport => ({ by: 'campaign', note })

export const STAGE_SUPPORT: Record<keyof StageDef, MakerSupport> = {
  code: { by: 'setting', note: 'the course’s world' },
  name: { by: 'setting' },
  rows: { by: 'tiles' },
  dark: { by: 'setting' },
  snow: { by: 'setting' },
  space: { by: 'setting' },
  autoScroll: { by: 'setting' },
  storm: rule('storm'),
  descent: rule('descent'),
  restockingBooths: rule('booths'),
  crumblingRoots: rule('roots'),
  ballastSprings: rule('springs'),
  pipeLinks: gadget('pipe'),
  secretExit: gadget('secret'),
  lanternValve: gadget('secret'),
  gurgleBarrel: gadget('barrel'),
  plateLocks: gadget('lock'),
  flooded: gadget('pool'),
  currents: gadget('current'),
  fortTide: gadget('tide'),
  raftRide: gadget('raft'),
  raftLegs: gadget('raft'),
  sinkingPiers: gadget('piers'),
  glassKelp: gadget('kelp'),
  updrafts: gadget('updraft'),
  windRooms: gadget('wind'),
  miteRain: gadget('mites'),
  ziplines: gadget('zipline'),
  cableCars: gadget('cable'),
  cartLines: gadget('cart'),
  trapeze: gadget('trapeze'),
  millWheels: gadget('wheel'),
  seesaws: gadget('seesaw'),
  planters: gadget('planter'),
  sortingCrates: gadget('crates'),
  lightningRods: gadget('rod'),
  echoBells: gadget('bell'),
  presses: gadget('press'),
  beatPlatforms: gadget('beat'),
  spillwayFlow: gadget('belts'),
  pistonPhases: gadget('piston'),
  sootChase: gadget('soot'),
  echoGates: gadget('gate'),
  darkZones: gadget('dark'),
  mossSconces: gadget('sconce'),
  fireflies: gadget('fireflies'),
  rootCurtains: gadget('roots'),
  crystalFloors: gadget('crystal'),
  wildwater: gadget('tap'),
  hostWorld: campaign('sky courses borrow a world; a maker course picks one'),
  prismValve: campaign('needs prism locks'),
  prismLocks: campaign('needs a multi-part prism puzzle editor'),
  crystalFaces: campaign('needs a multi-part prism puzzle editor'),
  glowpipes: campaign('Glowpipe Caverns lighting puzzle'),
  glowstones: campaign('Glowpipe Caverns lighting puzzle'),
  glowPools: campaign('Glowpipe Caverns lighting puzzle'),
  silicaPools: campaign('Silica Steps reflections'),
  secretWheel: campaign('a carried wheel for one course’s secret'),
  stormPanel: campaign('one course’s secret panel'),
  hushCellar: campaign('Hush House room'),
  gurgleWaits: campaign('only matters with a save file’s Gurgle'),
  buoyGear: campaign('one course’s Golden Gear'),
  canopyGear: campaign('one course’s Golden Gear'),
  roofLanternGear: campaign('one course’s Golden Gear'),
  trapezeGear: campaign('one course’s Golden Gear'),
  gearParcel: campaign('one course’s Golden Gear'),
  gearPress: campaign('one course’s Golden Gear'),
  cometTails: campaign('Lantern Comet’s sky signs'),
  cometScroll: campaign('Lantern Comet’s sky signs'),
  cartRide: campaign('the older orchard cart; rail carts cover it'),
  snags: campaign('needs cart-line attachments'),
  cartStations: campaign('scenery for one course'),
  sortingYard: campaign('scenery for one course'),
  ciderBarrels: campaign('scenery for one course'),
  cableWalks: campaign('a drawn variant of the one-way platform tile'),
  waterspout: campaign('needs a log-and-spout editor'),
  calliope: campaign('mid-boss arena'),
  weathercock: campaign('mid-boss arena'),
  echoWarden: campaign('mid-boss arena'),
  ewer: campaign('mid-boss arena'),
  spigot: campaign('final boss arena'),
  pulpjaw: campaign('mid-boss arena'),
  galeStation: campaign('world boss arena'),
  clockWheel: campaign('one clock face; turning wheels cover it'),
  offbeatDoor: campaign('Calliope Keep door'),
  reservoir: campaign('one escape; needs linked gates'),
  rustValve: campaign('needs a valve-and-ledges editor'),
  valveLock: campaign('needs a wheel-order editor'),
  tideLocks: campaign('needs a wheel-order editor'),
  slopeRush: campaign('one downhill finish'),
  pilotLedges: campaign('for the demo player only'),
  pilotSluiceOpen: campaign('for the demo player only'),
  hareHutch: campaign('keeps one course’s hares in'),
  lanternFlicker: campaign('one course’s damp tunnel'),
  hareAlcove: campaign('one course’s secret'),
  mazeRooms: campaign('Hush House rooms'),
  fermentDoors: campaign('Hush House rooms'),
  galleryWorlds: campaign('Hush House rooms'),
  ciderDetour: campaign('Hush House rooms'),
  lighthouseLens: campaign('Hush House rooms'),
  lighthouseHatch: campaign('Hush House rooms'),
  lighthouseStair: campaign('Hush House rooms'),
  innWindows: campaign('Hush House rooms'),
  humHall: campaign('Hush House rooms'),
  mirrorHall: campaign('needs a mirrored-layout editor'),
  paradeFloats: campaign('needs a parade editor'),
  strikers: campaign('needs a pad, bell and ledge editor'),
  switchBlocks: campaign('powered by a save file’s cleared chapels'),
  chapelCache: campaign('campaign save progress'),
}

export const WILDWATER_SUPPORT: Record<keyof WildwaterDef, MakerSupport> = {
  name: gadget('tap'),
  tap: gadget('tap'),
  pearl: gadget('pearl'),
  steps: gadget('step'),
  wellFills: gadget('well'),
  bloomPistons: campaign('one course’s Wildwater'),
  barnacles: campaign('one course’s Wildwater'),
  greenhouseSpin: campaign('one course’s Wildwater'),
  spin: campaign('one course’s Wildwater'),
  harvestWind: campaign('one course’s Wildwater'),
  reverseLifts: campaign('one course’s Wildwater'),
  tailwind: campaign('one course’s Wildwater'),
  rainsUp: campaign('one course’s Wildwater'),
  paradeReversal: campaign('one course’s Wildwater'),
  tentCollapse: campaign('one course’s Wildwater'),
  musicBox: campaign('one course’s Wildwater'),
  clockStops: campaign('one course’s Wildwater'),
  eyeOfStorm: campaign('one course’s Wildwater'),
  blackoutBeat: campaign('one course’s Wildwater'),
  soundSolid: campaign('one course’s Wildwater'),
  throughPool: campaign('one course’s Wildwater'),
  prismSplit: campaign('one course’s Wildwater'),
  mirrorPair: campaign('one course’s Wildwater'),
  spunSugar: campaign('one course’s Wildwater'),
  washdayWind: campaign('one course’s Wildwater'),
  clockHands: campaign('one course’s Wildwater'),
  ceilingLoop: campaign('one course’s Wildwater'),
  hullRoll: campaign('one course’s Wildwater'),
  lightsOn: campaign('one course’s Wildwater'),
  hares: campaign('one course’s Wildwater'),
  lampOut: campaign('one course’s Wildwater'),
  hushBreaks: campaign('one course’s Wildwater'),
  stormIndoors: campaign('one course’s Wildwater'),
  tilt: campaign('one course’s Wildwater'),
  assembly: campaign('one course’s Wildwater'),
  bubbling: campaign('one course’s Wildwater'),
  rootsWake: campaign('one course’s Wildwater'),
  juiceFlood: campaign('one course’s Wildwater'),
  siphonStalls: campaign('one course’s Wildwater'),
  backflow: campaign('one course’s Wildwater'),
  paintRuns: campaign('one course’s Wildwater'),
  teosTap: campaign('one course’s Wildwater'),
  escalators: campaign('one course’s Wildwater'),
  tide: campaign('one course’s Wildwater'),
  freeze: campaign('one course’s Wildwater'),
  inversion: campaign('one course’s Wildwater'),
  drain: campaign('one course’s Wildwater'),
  fleet: campaign('one course’s Wildwater'),
  seedSails: campaign('one course’s Wildwater'),
  bigTop: campaign('one course’s Wildwater'),
  skipRopes: campaign('one course’s Wildwater'),
  charged: campaign('one course’s Wildwater'),
  deadCalm: campaign('one course’s Wildwater'),
  crystalGrowth: campaign('one course’s Wildwater'),
  neonRush: campaign('one course’s Wildwater'),
  lanternsFly: campaign('one course’s Wildwater'),
  marketFolds: campaign('one course’s Wildwater'),
  steeping: campaign('one course’s Wildwater'),
  fruitMoons: campaign('one course’s Wildwater'),
  rainSplits: campaign('one course’s Wildwater'),
  cometRide: campaign('one course’s Wildwater'),
  sourceTurns: campaign('one course’s Wildwater'),
}
