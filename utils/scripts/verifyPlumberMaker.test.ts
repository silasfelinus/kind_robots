// The Save the Plumber level maker, run as a player's browser and the server
// run it (conductor save-the-plumber t-027).
// Run: npx tsx utils/scripts/verifyPlumberMaker.test.ts
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  MAKER_GROUPS,
  MAKER_TILES,
  decodeMakerLevel,
  encodeMakerLevel,
  makerAddRoom,
  makerCopy,
  makerErase,
  makerId,
  makerMirrorStamp,
  makerMove,
  makerPaste,
  makerTemplate,
  newMakerLevel,
  paintMakerTile,
  readMakerLevel,
  resizeMakerLevel,
  toMakerStage,
  validateMakerLevel,
  type MakerLevel,
  type MakerTemplate,
} from '../arcade/games/savePlumberMaker'
import {
  GADGET_GROUPS,
  MAKER_GADGETS,
  MAKER_RULES,
  gadgetDef,
  gadgetsIn,
  shapeGadget,
  type MakerGadgetKind,
  type MakerRule,
} from '../arcade/games/savePlumberMakerCatalog'
import { checkMakerLevel } from '../arcade/games/savePlumberMakerCheck'
import {
  beginMakerRun,
  judgeMakerRun,
} from '../arcade/games/savePlumberMakerProof'
import {
  packMakerReplayFrame,
  unpackMakerReplayFrame,
} from '../arcade/games/savePlumberMakerReplay'
import { CAMPAIGN } from '../arcade/games/savePlumberLevels'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const kinds = Object.keys(MAKER_GADGETS) as MakerGadgetKind[]
const templates: MakerTemplate[] = [
  'harbor',
  'snowfield',
  'skybridge',
  'spacewalk',
  'orbital-salvage',
  'pressure-lock',
]
const hash = (level: MakerLevel) =>
  createHash('sha256').update(JSON.stringify(level)).digest('hex')
const plainCode = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString('base64url')
const press = (...held: ArcadeButton[]) => {
  const frame = emptyInput()
  for (const button of held) frame.held[button] = true
  return packMakerReplayFrame(frame)
}

/** A flat course with one gadget of this kind, and the partner it needs. */
function courseWith(kind: MakerGadgetKind): MakerLevel {
  let level = newMakerLevel()
  const add = (one: MakerGadgetKind, x: number) => {
    const { shape } = gadgetDef(one)
    level = readMakerLevel({
      ...level,
      gadgets: [
        ...(level.gadgets ?? []),
        shapeGadget(
          one,
          { x, y: 12 },
          { x: x + (shape === 'point' ? 0 : 9), y: 17 },
          { cols: 64, rows: 24 },
        ),
      ],
    })
  }
  if (kind === 'pipe') {
    level = makerAddRoom(level, 'small', { x: 20, y: 20 }).level
    return validateMakerLevel(level)
  }
  add(kind, 16)
  if (['tap', 'step', 'well'].includes(kind)) add('pearl', 40)
  if (['pearl', 'step', 'well'].includes(kind)) add('tap', 34)
  return validateMakerLevel(level)
}

// Courses made before gadgets keep their identity: links, reviews and times.
{
  const harbor = makerTemplate('harbor')
  assert.equal(makerId(harbor), '1nrr7ue')
  assert.equal(
    hash(harbor),
    '893c339ea983facf759b1a61131465057ac5bfc9ef8558677bce565c88f1e462',
  )
  assert.deepEqual(decodeMakerLevel(plainCode(harbor)), harbor)
}

// Every starter, gadget and rule survives a link and plays in the engine.
for (const level of [
  ...templates.map(makerTemplate),
  ...kinds.map(courseWith),
  ...(Object.keys(MAKER_RULES) as MakerRule[]).map((rule) =>
    validateMakerLevel({ ...newMakerLevel(), rules: [rule] }),
  ),
]) {
  const opened = decodeMakerLevel(encodeMakerLevel(level))
  assert.deepEqual(opened, level)
  const run = beginMakerRun(opened, 7)
  for (let tick = 0; tick < 420 && !run.over; tick++)
    run.update(
      unpackMakerReplayFrame(
        press('right', ...((tick % 50 < 18 ? ['a'] : []) as ArcadeButton[])),
      ),
    )
  assert.equal(run.save, undefined, 'a maker run offers nothing to save')
}

// The palette reaches every tile and gadget once.
{
  const tiles = MAKER_GROUPS.flatMap((group) => group.tiles.map((t) => t.key))
  assert.deepEqual(
    [...MAKER_TILES].filter((tile) => tile !== '.' && !tiles.includes(tile)),
    [],
  )
  const reachable = GADGET_GROUPS.flatMap(({ name }) =>
    gadgetsIn(name).map(({ kind }) => kind),
  )
  assert.deepEqual([...reachable].sort(), [...kinds].sort())
}

// Hostile or broken imports are refused, not rendered.
{
  const good = newMakerLevel()
  const row = (y: number, text: string) =>
    good.rows.map((held, at) => (at === y ? text : held))
  const wide = (tile: string) => tile + '.'.repeat(good.rows[0]!.length - 1)
  const broken: [string, unknown][] = [
    ['no object', 'level'],
    ['wrong version', { ...good, v: 9 }],
    ['unknown tile', { ...good, rows: row(4, wide('☃')) }],
    ['uneven rows', { ...good, rows: row(4, '....') }],
    ['two starts', { ...good, rows: row(4, wide('@')) }],
    ['two finishes', { ...good, rows: row(4, wide('G')) }],
    ['no start', { ...good, rows: good.rows.map((r) => r.replace('@', '.')) }],
    ['too wide', { ...good, rows: good.rows.map((r) => r.padEnd(999, '.')) }],
    ['lone pipe', { ...good, rows: row(4, wide('D')) }],
    ['world nine', { ...good, theme: 9 }],
    ['unknown rule', { ...good, rules: ['constructor'] }],
    ['unknown gadget', { ...good, gadgets: [{ kind: '__proto__' }] }],
    [
      'gadget off the course',
      { ...good, gadgets: [{ kind: 'rod', x: 900, y: 3, x2: 900, y2: 3 }] },
    ],
    [
      'gadget setting out of range',
      {
        ...good,
        gadgets: [
          { kind: 'trapeze', x: 9, y: 9, x2: 9, y2: 9, set: { radius: 1e9 } },
        ],
      },
    ],
    [
      'too many gadgets',
      { ...good, gadgets: Array(500).fill({ kind: 'rod' }) },
    ],
  ]
  for (const [name, value] of broken)
    assert.throws(() => decodeMakerLevel(plainCode(value)), Error, name)
  for (const code of ['', '~', '%%%', '~!!!', 'a'.repeat(70_000), '~aGk'])
    assert.throws(() => decodeMakerLevel(code), Error, code.slice(0, 8))
  const bomb =
    '~' + plainCode({ ...good, rows: 0, w: 32, t: '.䈀'.repeat(9999) })
  assert.throws(() => decodeMakerLevel(bomb))
}

// Editing works on copies and never leaves the campaign or the source changed.
{
  const campaign = JSON.stringify(CAMPAIGN)
  const source = courseWith('raft')
  const before = JSON.stringify(source)
  const areas = [
    { x1: 14, y1: 10, x2: 27, y2: 18 },
    { x1: 3, y1: 20, x2: 3, y2: 20 },
  ]
  const stamp = makerCopy(source, areas)
  assert.equal(stamp.gadgets?.length, 1)
  assert.equal(stamp.rows[0]![0], ' ', 'cells between regions stay out')
  assert.deepEqual(makerMirrorStamp(makerMirrorStamp(stamp)), stamp)
  const twice = makerPaste(source, 30, 6, stamp)
  assert.equal(twice.gadgets?.length, 2)
  assert.equal(twice.rows.join('').split('@').length, 2, 'still one start')
  const moved = makerMove(source, [areas[0]!], 4, -2)
  assert.equal(moved.gadgets![0]!.x, source.gadgets![0]!.x + 4)
  assert.equal(makerErase(source, [areas[0]!]).gadgets, undefined)
  assert.throws(() => makerMove(source, [areas[0]!], -20, 0))
  const taller = resizeMakerLevel(source, 200, 40)
  assert.equal(taller.gadgets![0]!.y, source.gadgets![0]!.y + 16)
  assert.throws(() => resizeMakerLevel(taller, 32, 40))
  const starts = paintMakerTile(source, 9, 9, '@').rows.join('').match(/@/g)
  assert.equal(starts?.length, 1)
  for (const size of ['small', 'wide', 'tall'] as const) {
    const { level, room } = makerAddRoom(source, size, { x: 12, y: 20 })
    toMakerStage(validateMakerLevel(level))
    assert.ok(room.y2 < level.rows.length && room.x2 < level.rows[0]!.length)
  }
  assert.equal(JSON.stringify(source), before)
  assert.equal(JSON.stringify(CAMPAIGN), campaign)
}

// The fairness check: starters pass, a wall and a pit it cannot cross do not.
{
  for (const name of templates)
    assert.deepEqual(checkMakerLevel(makerTemplate(name)), [], name)
  const cut = (from: number, to: number, fill: (row: string) => string) => {
    const level = newMakerLevel()
    level.rows = level.rows.map(
      (row) => row.slice(0, from) + fill(row).slice(from, to) + row.slice(to),
    )
    return checkMakerLevel(level)
  }
  const stops = (found: ReturnType<typeof cut>) =>
    found.some((finding) => finding.weight === 'stop')
  assert.ok(stops(cut(30, 32, (row) => 'B'.repeat(row.length))), 'wall')
  assert.ok(stops(cut(20, 40, (row) => '.'.repeat(row.length))), 'long pit')
  assert.ok(!stops(cut(20, 24, (row) => '.'.repeat(row.length))), 'short pit')
}

// A clear counts when the server sees it end at the finish, and only then.
async function proofs() {
  const level = newMakerLevel()
  const run = beginMakerRun(level, 11)
  const frames: number[] = []
  while (run.mode !== 'clear' && frames.length < 2000) {
    frames.push(press('right'))
    run.update(unpackMakerReplayFrame(frames.at(-1)!))
  }
  const heroine = { heroine: 11, stillCamera: false }
  const judged = await judgeMakerRun(level, heroine, frames)
  assert.deepEqual(judged, {
    ok: true,
    ticks: frames.length,
    exit: 'normal',
    deaths: 0,
  })
  const walled = paintMakerTile(paintMakerTile(level, 30, 21, 'B'), 30, 20, 'B')
  const wrong: [string, MakerLevel, number[]][] = [
    ['cut short', level, frames.slice(0, -1)],
    ['running on', level, [...frames, press()]],
    ['empty', level, []],
    ['another course', walled, frames],
  ]
  for (const [name, course, played] of wrong)
    assert.equal((await judgeMakerRun(course, heroine, played)).ok, false, name)
}

void proofs().then(() =>
  console.log(
    `Maker: ${kinds.length} gadgets, ${templates.length} starters, imports, edits, checks and proofs hold.`,
  ),
)
