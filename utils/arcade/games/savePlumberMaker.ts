import { GIANT_FOES, parseStage, type StageDef } from './savePlumberLevels'

export const MAKER_VERSION = 1
export const MAKER_ROWS = 24
export const MAKER_MIN_ROWS = 16
export const MAKER_MAX_ROWS = 48
export const MAKER_MIN_COLS = 32
export const MAKER_MAX_COLS = 96
export const MAKER_SAVE_KEY = 'kr:save-plumber:maker:v1'

export type MakerLevel = {
  v: 1
  title: string
  author: string
  theme: number
  dark: boolean
  snow?: true
  space?: true
  autoScroll?: NonNullable<StageDef['autoScroll']>
  rows: string[]
}

export type MakerGroup = {
  name: string
  icon: string
  tiles: { key: string; icon: string; label: string }[]
}

/** These are actual savePlumberLevels parser glyphs, never decorative placeholders. */
export const MAKER_GROUPS: MakerGroup[] = [
  {
    name: 'Terrain',
    icon: '▦',
    tiles: [
      { key: '#', icon: '▧', label: 'Ground' },
      { key: 'B', icon: '▣', label: 'Hard block' },
      { key: '=', icon: '━', label: 'One-way platform' },
      { key: '/', icon: '◢', label: 'Uphill ramp' },
      { key: '\\', icon: '◣', label: 'Downhill ramp' },
      { key: '<', icon: '◀', label: 'Left conveyor' },
      { key: '>', icon: '▶', label: 'Right conveyor' },
      { key: ':', icon: '◇', label: 'Blinking bridge' },
      { key: '|', icon: '☷', label: 'Rope ladder · up or down to climb' },
      { key: 'w', icon: '≈', label: 'Water hazard' },
      { key: 'c', icon: '▤', label: 'Movable crate' },
      { key: 'g', icon: '▥', label: 'Valve gate' },
      { key: '[', icon: '⊡', label: 'Padlocked bolt · opens with a brass key' },
      {
        key: 'Z',
        icon: '⊟',
        label: 'Sluice gate · lifts while every scale plate is down',
      },
    ],
  },
  {
    name: 'Gadgets',
    icon: '⚙',
    tiles: [
      { key: 'v', icon: '♧', label: 'Valve switch' },
      { key: 's', icon: '⇧', label: 'Springstep pad' },
      { key: 'P', icon: '↕', label: 'Moving piston' },
      { key: 'L', icon: '↔', label: 'Moving lift' },
      { key: 'F', icon: '◧', label: 'Raft' },
      { key: '~', icon: '≋', label: 'Wind corridor' },
      { key: 'Q', icon: '▥', label: 'Falling cargo' },
      { key: 'D', icon: '▥', label: 'Pipe entrance' },
      { key: 'E', icon: '▥', label: 'Pipe return' },
      { key: 'K', icon: '⚑', label: 'Checkpoint' },
      {
        key: '0',
        icon: '⚿',
        label: 'Brass key · carry it to a padlocked bolt',
      },
      { key: '^', icon: '♨', label: 'Steam vent' },
      {
        key: '_',
        icon: '▁',
        label: 'Scale plate · Ballast Boots, Gurgle, a crate or fruit',
      },
      {
        key: 'x',
        icon: '◍',
        label: 'Springfruit · bounce on it, X carries and tosses it',
      },
      {
        key: '{',
        icon: '☀',
        label: 'Moss lantern · X carries its light and it weighs a plate',
      },
    ],
  },
  {
    name: 'Foes',
    icon: '☠',
    tiles: [
      { key: 'p', icon: '●', label: 'Pumpbug' },
      { key: 'r', icon: '◉', label: 'Rivet roller' },
      { key: 'm', icon: '◈', label: 'Clockwork minnow' },
      { key: 'k', icon: '✦', label: 'Cork crab' },
      { key: 'u', icon: '◢', label: 'Glass gull' },
      { key: 'l', icon: '✺', label: 'Moss lantern' },
      { key: 'h', icon: '♞', label: 'Spring hare' },
      { key: 'j', icon: '▣', label: 'Gasket golem' },
      { key: 'y', icon: '◥', label: 'Paper kite' },
      { key: 'n', icon: '✳', label: 'Umbrella mite' },
      { key: 'i', icon: '◡', label: 'Puddle mimic' },
      { key: 'z', icon: '✷', label: 'Siphon sprite' },
      {
        key: '(',
        icon: '☕',
        label: 'Teacup haunt · drifts in formation toward an open valve',
      },
      { key: 't', icon: '♨', label: 'Chimney spirit' },
      { key: 'T', icon: '♜', label: 'Tea-kettle knight' },
      { key: '!', icon: '➤', label: 'Dive glider' },
      { key: 'X', icon: '▩', label: 'Boss gate' },
      { key: 'M', icon: '♛', label: 'World boss' },
    ],
  },
  {
    name: 'Giants',
    icon: '♜',
    tiles: [
      { key: 'a', icon: '♜', label: 'Giant Pumpbug' },
      { key: 'A', icon: '◉', label: 'Giant Rivet Roller' },
      { key: 'C', icon: '◈', label: 'Giant Clockwork Minnow' },
      { key: 'H', icon: '♜', label: 'Giant Cork Crab' },
      { key: 'I', icon: '◢', label: 'Giant Glass Gull' },
      { key: 'J', icon: '✺', label: 'Giant Moss Lantern' },
      { key: 'N', icon: '♞', label: 'Giant Spring Hare' },
      { key: 'O', icon: '▣', label: 'Giant Gasket Golem' },
      { key: 'R', icon: '◥', label: 'Giant Paper Kite' },
      { key: 'S', icon: '✳', label: 'Giant Umbrella Mite' },
      { key: 'U', icon: '◡', label: 'Giant Puddle Mimic' },
      { key: 'V', icon: '✷', label: 'Giant Siphon Sprite' },
      { key: 'W', icon: '♨', label: 'Giant Chimney Spirit' },
      { key: 'Y', icon: '♛', label: 'Giant Tea-kettle Knight' },
    ],
  },
  {
    name: 'Winter',
    icon: '❄',
    tiles: [
      { key: 'f', icon: '❄', label: 'Slippery ice' },
      { key: 'b', icon: '▧', label: 'Snowbank · smash with wrench' },
      { key: 'd', icon: '◇', label: 'Fragile ice · cracks underfoot' },
      { key: 'e', icon: '▼', label: 'Falling icicle · proximity trigger' },
      { key: 'q', icon: '●', label: 'Rolling snowball · stomp to break' },
    ],
  },
  {
    name: 'Cosmos',
    icon: '✧',
    tiles: [
      { key: '?', icon: '◎', label: 'Gravity well · attracts spacefarers' },
      {
        key: 'v',
        icon: '◈',
        label: 'Air valve · direct exhaust backward at it',
      },
      { key: 'g', icon: '▥', label: 'Airlock gate · all valves must open' },
      { key: '&', icon: '☄', label: 'Orbiting asteroid · circle of danger' },
      { key: '$', icon: '☼', label: 'Solar gust · warning then outward blast' },
      {
        key: '%',
        icon: '◉',
        label: 'Air canister · refills compressed jet pressure',
      },
      {
        key: ';',
        icon: '▣',
        label: 'Refill dock · continuously charges nearby',
      },
      { key: 'B', icon: '◆', label: 'Asteroid rock · solid obstacle' },
      { key: ':', icon: '◇', label: 'Phase bridge · flickers on/off' },
      { key: 'Q', icon: '▦', label: 'Orbital cargo · falling hazard' },
    ],
  },
  {
    name: 'Rewards',
    icon: '★',
    tiles: [
      { key: 'o', icon: '●', label: 'Brass token' },
      { key: '*', icon: '✹', label: 'Golden gear' },
      { key: '1', icon: '⇧', label: 'Springstep power' },
      { key: '2', icon: '⚡', label: 'Bottled Storm' },
      { key: '3', icon: '▤', label: 'Pocket Lift' },
      { key: '4', icon: '◈', label: 'Sailwing · hold Jump to glide' },
      {
        key: '5',
        icon: '▼',
        label: 'Ballast Boots · wind-proof, Down to slam',
      },
      {
        key: '6',
        icon: '≈',
        label: 'Tidecoat · swim Up/Jump, dive Down, B underwater kick',
      },
      {
        key: '7',
        icon: '⌇',
        label: 'Bellows Glider · hold Jump to glide, tap Jump to pump',
      },
      { key: '+', icon: '♥', label: 'Water heart' },
    ],
  },
  {
    name: 'Course',
    icon: '⚑',
    tiles: [
      { key: '@', icon: '◆', label: 'Heroine start' },
      { key: 'G', icon: '⚑', label: 'Finish valve' },
      { key: '.', icon: '⌫', label: 'Eraser' },
    ],
  },
]
export const MAKER_TILES = new Set([
  ...Object.keys(GIANT_FOES),
  '.',
  ...MAKER_GROUPS.flatMap((group) => group.tiles.map((tile) => tile.key)),
])

export function newMakerLevel(cols = 64): MakerLevel {
  const width = Math.max(
    MAKER_MIN_COLS,
    Math.min(MAKER_MAX_COLS, Math.floor(cols)),
  )
  const rows = Array.from({ length: MAKER_ROWS }, (_, y) =>
    y >= 22 ? '#'.repeat(width) : '.'.repeat(width),
  )
  const start = rows[20]!.split('')
  start[3] = '@'
  start[width - 5] = 'G'
  rows[20] = start.join('')
  return {
    v: 1,
    title: 'An Unruly Afternoon',
    author: 'Guest Builder',
    theme: 1,
    dark: false,
    rows,
  }
}

function textField(value: unknown, max: number, fallback: string): string {
  if (typeof value !== 'string') return fallback
  return (
    value
      .trim()
      .replace(/\p{Cc}/gu, '')
      .slice(0, max) || fallback
  )
}

/** Validation is shared by local drafts and link imports, never trust URL or storage JSON. */
export function validateMakerLevel(input: unknown): MakerLevel {
  if (!input || typeof input !== 'object')
    throw new Error('Not a Save the Plumber level')
  const value = input as Record<string, unknown>
  if (value.v !== MAKER_VERSION) throw new Error('Unsupported level version')
  if (
    !Array.isArray(value.rows) ||
    value.rows.length < MAKER_MIN_ROWS ||
    value.rows.length > MAKER_MAX_ROWS ||
    !value.rows.every((row) => typeof row === 'string')
  )
    throw new Error('Course height must be 16 to 48 tiles')
  const rows = value.rows as string[]
  const width = rows[0]?.length ?? 0
  if (width < MAKER_MIN_COLS || width > MAKER_MAX_COLS)
    throw new Error('Course width must be 32 to 96 tiles')
  if (
    rows.some(
      (row) =>
        row.length !== width || [...row].some((tile) => !MAKER_TILES.has(tile)),
    )
  )
    throw new Error('Course contains invalid or uneven tiles')
  const symbols = rows.join('')
  if ((symbols.match(/@/g) ?? []).length !== 1)
    throw new Error('Place exactly one heroine start')
  if ((symbols.match(/G/g) ?? []).length !== 1)
    throw new Error('Place exactly one finish valve')
  if ((symbols.match(/M/g) ?? []).length > 1)
    throw new Error('Only one boss can appear in a course')
  if (
    !Number.isInteger(value.theme) ||
    Number(value.theme) < 1 ||
    Number(value.theme) > 8
  )
    throw new Error('Choose one of the eight available worlds')
  let autoScroll: MakerLevel['autoScroll']
  if (value.autoScroll !== undefined) {
    if (!value.autoScroll || typeof value.autoScroll !== 'object')
      throw new Error('Invalid auto-scroll settings')
    const { from, to, speed } = value.autoScroll as Record<string, unknown>
    if (
      typeof from !== 'number' ||
      typeof to !== 'number' ||
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      from < 0 ||
      to <= from ||
      to > width - 2
    )
      throw new Error('Auto-scroll columns must increase and leave exit room')
    if (
      typeof speed !== 'number' ||
      !Number.isFinite(speed) ||
      speed < 0.25 ||
      speed > 2.5
    )
      throw new Error('Auto-scroll speed must be 0.25 to 2.5')
    autoScroll = { from, to, speed }
  }
  const result: MakerLevel = {
    v: 1,
    title: textField(value.title, 64, 'Untitled Course'),
    author: textField(value.author, 32, 'Guest Builder'),
    theme: value.theme as number,
    dark: value.dark === true,
    ...(value.snow === true ? { snow: true as const } : {}),
    ...(value.space === true ? { space: true as const } : {}),
    ...(autoScroll ? { autoScroll } : {}),
    rows: rows.slice(),
  }
  try {
    parseStage(toMakerStage(result))
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.endsWith(': unpaired pipe doors')
    )
      throw new Error('Pair every pipe entrance with a return', {
        cause: error,
      })
    throw error
  }
  return result
}

export function toMakerStage(level: MakerLevel): StageDef {
  return {
    code: String(level.theme) + '-1',
    name: level.title,
    rows: level.rows,
    dark: level.dark,
    snow: level.snow === true,
    space: level.space === true,
    ...(level.autoScroll ? { autoScroll: { ...level.autoScroll } } : {}),
  }
}

/** Extend east or skyward, keeping the ground and all existing geometry anchored. */
export function resizeMakerLevel(
  level: MakerLevel,
  cols: number,
  rows: number,
): MakerLevel {
  const source = validateMakerLevel(level)
  if (!Number.isInteger(cols) || cols < MAKER_MIN_COLS || cols > MAKER_MAX_COLS)
    throw new Error('Course width must be 32 to 96 tiles')
  if (!Number.isInteger(rows) || rows < MAKER_MIN_ROWS || rows > MAKER_MAX_ROWS)
    throw new Error('Course height must be 16 to 48 tiles')
  const oldCols = source.rows[0]!.length
  const oldRows = source.rows.length
  if (
    cols < oldCols &&
    source.rows.some((line) =>
      [...line.slice(cols)].some(
        (tile) => tile !== '.' && !(tile === '#' && line[cols - 1] === '#'),
      ),
    )
  )
    throw new Error('Clear tiles at the right edge before reducing width')
  if (
    rows < oldRows &&
    source.rows.slice(0, oldRows - rows).some((line) => /[^.]/.test(line))
  )
    throw new Error('Clear tiles at the top before reducing height')
  const resized = source.rows.map((line) =>
    line.padEnd(cols, line.endsWith('#') ? '#' : '.').slice(0, cols),
  )
  if (rows > oldRows)
    resized.unshift(
      ...Array.from({ length: rows - oldRows }, () => '.'.repeat(cols)),
    )
  else if (rows < oldRows) resized.splice(0, oldRows - rows)
  return validateMakerLevel({ ...source, rows: resized })
}

export type MakerRect = { x1: number; y1: number; x2: number; y2: number }
export type MakerStamp = { rows: string[]; width: number; height: number }
export type MakerTemplate =
  | 'harbor'
  | 'snowfield'
  | 'skybridge'
  | 'spacewalk'
  | 'orbital-salvage'
  | 'pressure-lock'

function regionBounds(rect: MakerRect) {
  return {
    left: Math.min(rect.x1, rect.x2),
    right: Math.max(rect.x1, rect.x2),
    top: Math.min(rect.y1, rect.y2),
    bottom: Math.max(rect.y1, rect.y2),
  }
}

function modifyMakerLevel(
  level: MakerLevel,
  paint: (grid: string[][]) => void,
): MakerLevel {
  const grid = level.rows.map((row) => row.split(''))
  paint(grid)
  const rows = grid.map((row) => row.join(''))
  if (rows.every((row, y) => row === level.rows[y])) return level
  return validateMakerLevel({ ...level, rows })
}

export function makerRectangle(
  level: MakerLevel,
  area: MakerRect,
  tile: string,
): MakerLevel {
  if (!MAKER_TILES.has(tile)) throw new Error('Unknown maker tile')
  const { left, right, top, bottom } = regionBounds(area)
  if (
    left < 0 ||
    top < 0 ||
    right >= level.rows[0]!.length ||
    bottom >= level.rows.length
  )
    throw new Error('Rectangle must stay within the course')
  if ((tile === '@' || tile === 'G') && (right !== left || top !== bottom))
    throw new Error('Start and finish markers occupy one tile')
  return modifyMakerLevel(level, (grid) => {
    if (tile === '@' || tile === 'G') {
      for (const row of grid)
        for (let x = 0; x < row.length; x++) if (row[x] === tile) row[x] = '.'
    }
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) grid[y]![x] = tile
  })
}

export function makerFloodFill(
  level: MakerLevel,
  x: number,
  y: number,
  tile: string,
): MakerLevel {
  if (!MAKER_TILES.has(tile)) throw new Error('Unknown maker tile')
  const width = level.rows[0]!.length
  const height = level.rows.length
  if (x < 0 || y < 0 || x >= width || y >= height)
    throw new Error('Fill must start inside the course')
  const original = level.rows[y]![x]!
  if (original === tile) return level
  if (tile === '@' || tile === 'G')
    throw new Error('Use the brush to move the start or finish')
  return modifyMakerLevel(level, (grid) => {
    const visited = new Set<number>()
    const queue = [y * width + x]
    for (let head = 0; head < queue.length; head++) {
      const key = queue[head]!
      if (visited.has(key)) continue
      visited.add(key)
      const cx = key % width
      const cy = Math.floor(key / width)
      if (grid[cy]![cx] !== original) continue
      grid[cy]![cx] = tile
      if (cx > 0) queue.push(key - 1)
      if (cx + 1 < width) queue.push(key + 1)
      if (cy > 0) queue.push(key - width)
      if (cy + 1 < height) queue.push(key + width)
    }
  })
}

export function makerCopy(level: MakerLevel, area: MakerRect): MakerStamp {
  const { left, right, top, bottom } = regionBounds(area)
  if (
    left < 0 ||
    top < 0 ||
    right >= level.rows[0]!.length ||
    bottom >= level.rows.length
  )
    throw new Error('Selection must stay within the course')
  return {
    rows: level.rows
      .slice(top, bottom + 1)
      .map((row) => row.slice(left, right + 1)),
    width: right - left + 1,
    height: bottom - top + 1,
  }
}

export function makerMirrorStamp(stamp: MakerStamp): MakerStamp {
  const mirroredTile = (tile: string) => {
    switch (tile) {
      case '/':
        return '\\'
      case '\\':
        return '/'
      case '<':
        return '>'
      case '>':
        return '<'
      default:
        return tile
    }
  }
  return {
    width: stamp.width,
    height: stamp.height,
    rows: stamp.rows.map((row) =>
      [...row].reverse().map(mirroredTile).join(''),
    ),
  }
}

export function makerPaste(
  level: MakerLevel,
  x: number,
  y: number,
  stamp: MakerStamp,
  transparent = false,
): MakerLevel {
  if (
    !Number.isInteger(x) ||
    !Number.isInteger(y) ||
    x < 0 ||
    y < 0 ||
    !Number.isInteger(stamp.width) ||
    !Number.isInteger(stamp.height) ||
    stamp.width < 1 ||
    stamp.height < 1 ||
    stamp.rows.length !== stamp.height ||
    x + stamp.width > level.rows[0]!.length ||
    y + stamp.height > level.rows.length ||
    stamp.rows.some(
      (row) =>
        row.length !== stamp.width ||
        [...row].some((ch) => !MAKER_TILES.has(ch)),
    )
  )
    throw new Error('Copied region does not fit the course')
  return modifyMakerLevel(level, (grid) => {
    const movesStart = stamp.rows.some((row) => row.includes('@'))
    const movesGoal = stamp.rows.some((row) => row.includes('G'))
    if (movesStart || movesGoal)
      for (const row of grid)
        for (let cx = 0; cx < row.length; cx++)
          if ((movesStart && row[cx] === '@') || (movesGoal && row[cx] === 'G'))
            row[cx] = '.'
    for (let dy = 0; dy < stamp.height; dy++)
      for (let dx = 0; dx < stamp.width; dx++) {
        const tile = stamp.rows[dy]![dx]!
        if (transparent && tile === '.') continue
        grid[y + dy]![x + dx] = tile
      }
  })
}

export function makerTemplate(template: MakerTemplate): MakerLevel {
  const fresh = newMakerLevel()
  const grid = fresh.rows.map((row) => row.split(''))
  const put = (x: number, y: number, symbol: string) => {
    grid[y]![x] = symbol
  }
  if (template === 'harbor') {
    for (let y = 21; y < 24; y++) for (let x = 20; x <= 27; x++) put(x, y, 'w')
    for (let x = 18; x <= 30; x += 3) put(x, 18, '=')
    put(22, 16, 'F')
    put(30, 20, 'k')
    put(33, 19, 'K')
    for (let x = 8; x < 18; x += 2) put(x, 17, 'o')
  } else if (template === 'snowfield') {
    for (let y = 22; y < 24; y++) for (let x = 0; x < 64; x++) put(x, y, 'f')
    for (let x = 14; x < 32; x += 4) put(x, 17, '=')
    for (let x = 34; x < 40; x++) {
      put(x, 22, 'd')
      put(x, 23, '.')
    }
    put(18, 13, 'e')
    put(23, 20, 'b')
    put(49, 20, 'q')
    put(28, 20, 'h')
    put(40, 20, 'N')
    put(33, 20, 'K')
    put(17, 20, 's')
    for (let x = 10; x < 47; x += 5) put(x, 14, 'o')
  } else if (template === 'spacewalk') {
    put(3, 20, '.')
    put(59, 20, '.')
    for (let y = 22; y < 24; y++) for (let x = 0; x < 64; x++) put(x, y, '.')
    put(3, 14, '@')
    put(59, 8, 'G')
    for (let y = 11; y <= 15; y++) for (let x = 24; x <= 26; x++) put(x, y, 'B')
    for (let y = 4; y <= 7; y++) for (let x = 40; x <= 43; x++) put(x, y, 'B')
    for (let y = 17; y <= 20; y++) for (let x = 44; x <= 46; x++) put(x, y, 'B')
    put(12, 12, '%')
    put(16, 9, '?')
    put(37, 15, '?')
    put(21, 19, '&')
    put(53, 15, '$')
    put(31, 13, '%')
    put(33, 7, 'K')
    put(50, 11, 'I')
    put(21, 6, 'u')
    put(29, 4, '1')
    put(48, 9, '%')
    put(49, 7, ';')
    put(51, 6, '+')
    for (let x = 8; x < 61; x += 6) put(x, 11, 'o')
  } else if (template === 'orbital-salvage') {
    put(3, 20, '.')
    put(59, 20, '.')
    for (let y = 22; y < 24; y++) for (let x = 0; x < 64; x++) put(x, y, '.')
    put(3, 16, '@')
    put(59, 4, 'G')
    for (let x = 13; x <= 15; x++) for (let y = 7; y <= 13; y++) put(x, y, 'B')
    for (let x = 29; x <= 33; x++) for (let y = 13; y <= 19; y++) put(x, y, 'B')
    for (let x = 45; x <= 48; x++) for (let y = 3; y <= 10; y++) put(x, y, 'B')
    put(9, 10, '%')
    put(25, 8, ';')
    put(40, 18, '%')
    put(54, 13, ';')
    put(21, 16, '?')
    put(37, 6, '?')
    put(24, 14, '&')
    put(51, 16, '$')
    put(42, 15, 'u')
    put(18, 3, 'K')
    put(52, 5, '*')
    for (let x = 6; x < 61; x += 7) put(x, 20, 'o')
  } else if (template === 'pressure-lock') {
    put(3, 20, '.')
    put(59, 20, '.')
    for (let y = 22; y < 24; y++) for (let x = 0; x < 64; x++) put(x, y, '.')
    put(3, 13, '@')
    put(59, 9, 'G')
    for (let y = 0; y < 24; y++) put(34, y, 'g')
    put(16, 12, 'v')
    put(29, 10, 'v')
    put(20, 10, ';')
    put(10, 11, '%')
    put(27, 15, '%')
    put(42, 11, '%')
    put(51, 6, '%')
    for (let x = 21; x < 24; x++) for (let y = 3; y < 8; y++) put(x, y, 'B')
    for (let x = 44; x < 48; x++) for (let y = 17; y < 20; y++) put(x, y, 'B')
    put(45, 11, '?')
    put(55, 16, '&')
    put(46, 6, 'u')
    put(41, 5, 'K')
    for (let x = 8; x < 61; x += 8) put(x, 3, 'o')
  } else if (template === 'skybridge') {
    for (let x = 17; x < 44; x++) {
      put(x, 22, '.')
      put(x, 23, '.')
    }
    for (let x = 15; x < 46; x += 3) put(x, 19, '=')
    put(18, 18, 'L')
    put(31, 18, 'P')
    put(44, 20, 'K')
    put(35, 17, 'y')
    for (let x = 18; x < 45; x += 4) put(x, 15, 'o')
  } else throw new Error('Unknown starter layout')
  return validateMakerLevel({
    ...fresh,
    title:
      template === 'harbor'
        ? 'Tideglass Crossing'
        : template === 'snowfield'
          ? 'Frostglass Run'
          : template === 'spacewalk'
            ? 'Airlock Drift'
            : template === 'orbital-salvage'
              ? 'Orbital Salvage'
              : template === 'pressure-lock'
                ? 'Pressure Lock'
                : 'Cloudrail Leap',
    theme:
      template === 'harbor'
        ? 2
        : template === 'spacewalk' ||
            template === 'orbital-salvage' ||
            template === 'pressure-lock'
          ? 8
          : 5,
    ...(template === 'snowfield' ? { snow: true } : {}),
    ...(template === 'spacewalk' ||
    template === 'orbital-salvage' ||
    template === 'pressure-lock'
      ? { space: true }
      : {}),
    rows: grid.map((row) => row.join('')),
  })
}

/** Compact, portable, versioned URL payload. Every import is validated on decoding. */
export function encodeMakerLevel(level: MakerLevel): string {
  const json = JSON.stringify(validateMakerLevel(level))
  const bytes = new TextEncoder().encode(json)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeMakerLevel(code: string): MakerLevel {
  if (!/^[A-Za-z0-9_-]{1,12000}$/.test(code))
    throw new Error('Invalid or oversized share code')
  try {
    const binary = atob(
      code.replace(/-/g, '+').replace(/_/g, '/') +
        '='.repeat((4 - (code.length % 4)) % 4),
    )
    const bytes = Uint8Array.from(binary, (letter) => letter.charCodeAt(0))
    return validateMakerLevel(JSON.parse(new TextDecoder().decode(bytes)))
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? 'Cannot open course: ' + error.message
        : 'Cannot open course',
      { cause: error },
    )
  }
}

export function makerId(level: MakerLevel): string {
  const payload = JSON.stringify(validateMakerLevel(level))
  let hash = 2166136261
  for (let i = 0; i < payload.length; i++)
    hash = Math.imul(hash ^ payload.charCodeAt(i), 16777619)
  return (hash >>> 0).toString(36)
}

export function makerBrushCells(
  from: { x: number; y: number },
  to: { x: number; y: number },
): { x: number; y: number }[] {
  const cells: { x: number; y: number }[] = []
  let { x, y } = from
  const dx = Math.abs(to.x - x)
  const dy = -Math.abs(to.y - y)
  const sx = x < to.x ? 1 : -1
  const sy = y < to.y ? 1 : -1
  let error = dx + dy
  while (true) {
    cells.push({ x, y })
    if (x === to.x && y === to.y) return cells
    const doubled = 2 * error
    if (doubled >= dy) {
      error += dy
      x += sx
    }
    if (doubled <= dx) {
      error += dx
      y += sy
    }
  }
}

export function paintMakerTile(
  level: MakerLevel,
  x: number,
  y: number,
  tile: string,
): MakerLevel {
  if (
    !MAKER_TILES.has(tile) ||
    y < 0 ||
    y >= level.rows.length ||
    x < 0 ||
    x >= level.rows[0]!.length
  )
    return level
  const rows = level.rows.slice()
  if (rows[y]![x] === tile) return level
  if (tile === '@' || tile === 'G') {
    rows.forEach((row, index) => {
      rows[index] = row.replace(tile, '.')
    })
  }
  rows[y] = rows[y]!.slice(0, x) + tile + rows[y]!.slice(x + 1)
  return { ...level, rows }
}
