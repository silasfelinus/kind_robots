// Quilt Quest depth slice 1, Pressure and pictures (conductor kr-arcade/t-127): the stitch clock
// and wildfire sparks that run up an unfinished thread, twin tangles and the split bonus, wrap
// capture, the picture-reveal renderer, shaped frames and islands, the power-up buttons, seam
// combos, and Endless Quilting's foe ladder in place of the quilt-9 plateau.
//
//   npx tsx utils/scripts/verifyCabinetQuiltQuestPressure.test.ts
import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import { ARCADE_GAMES, findArcadeGame, isPlausibleScore } from '../arcade/games'
import { dailyQuiltPlan, quiltMedals } from '../arcade/games/quiltQuestModes'
import { create } from '../arcade/games/quiltQuest'
import {
  ENDLESS_LADDER,
  FABRIC_NAMES,
  INK_CELL,
  POWER_UP_KINDS,
  QUILT_COLS,
  QUILT_FRAMES,
  QUILT_PICTURES,
  QUILT_ROWS,
  type PowerUpKind,
  type QuiltBlock,
  WRAP_SHARE,
  endlessBlock,
  islandCells,
  paintPicture,
  pickPowerUp,
  pictureInk,
} from '../arcade/games/quiltQuestBlocks'
import {
  QUILT_CAMPAIGN_END,
  QUILT_CLEAR,
  GRAND_FABRICS,
  quiltEnding,
  quiltNextCheckpoint,
  type QuiltCampaignSave,
  campaignBlock,
  newQuiltCheckpoint,
  readQuiltCampaignSave,
} from '../arcade/games/quiltQuestCampaign'
import { RAMPS } from '../arcade/snes'
import { type InputFrame, emptyInput } from '../arcade/types'

const COLS = QUILT_COLS
const ROWS = QUILT_ROWS
const OPEN = 0
const FILLED = 1
const EDGE = 2
const VOID = 4
const OX = 6
const OY = 30
const CELL = 4

type Tangle = {
  x: number
  y: number
  vx: number
  vy: number
  trail: Array<{ x: number; y: number }>
  small?: boolean
  twin?: boolean
}
type Spark = {
  c: number
  r: number
  pc: number
  pr: number
  hand: 1 | -1
  t: number
  wild?: boolean
  flare?: boolean
  ember?: boolean
  onThread?: number
}
type Probe = {
  score: number
  level: number
  lives: number
  over: boolean
  tick: number
  c: number
  r: number
  drawing: boolean
  dead: number
  clear: number
  fuse: number
  trail: Array<{ c: number; r: number }>
  cells: Uint8Array
  cloth: Uint8Array
  clothTotal: number
  claimed: number
  block: QuiltBlock
  tangles: Tangle[]
  tanglets: Tangle[]
  sparks: Spark[]
  buttons: Array<{ c: number; r: number; kind: PowerUpKind }>
  bows: Array<{ c: number; r: number }>
  clock: number
  clockMax: number
  wildfire: boolean
  thimbles: number
  treadle: number
  pausePin: number
  magnet: number
  mult: number
  nextMult: number
  banner: { text: string; sub?: string; sub2?: string } | null
  tally: { wraps: number; splits: number; powerUps: number; combos: string[] }
  update(input: InputFrame): void
  render(g: CanvasRenderingContext2D): void
  startLevel(level: number): void
  layCloth(): void
  resetPlayer(fresh?: boolean): void
  moveSparks(): void
  cell(c: number, r: number): number
}

const sound = { play() {} }
const make = (seed: number, demo = false) =>
  create({
    rng: mulberry32(seed),
    sound,
    demo,
    hiScore: 0,
  }) as unknown as Probe
const idx = (c: number, r: number) => r * COLS + c

/** A fresh quilt with the foes held still where a test wants them. */
function quilt(level: number, seed = 1): Probe {
  const g = make(seed)
  g.startLevel(level)
  g.banner = null
  g.sparks = []
  g.tanglets = []
  for (const t of g.tangles) {
    t.vx = 0
    t.vy = 0
  }
  return g
}
function place(t: Tangle, x: number, y: number) {
  t.x = x
  t.y = y
  t.vx = 0
  t.vy = 0
}
function hold(dir: 'up' | 'down' | 'left' | 'right' | null, slow = false) {
  const input = emptyInput()
  if (dir) input.held[dir] = true
  if (slow) input.held.b = true
  else input.held.a = true
  return input
}
/**
 * Stitch a path of straight legs from an edge cell: each leg runs in a direction until the needle
 * reaches `until` (a column or row). Returns once the stitch closes (or snaps).
 */
function stitch(
  g: Probe,
  from: [number, number],
  legs: Array<['up' | 'down' | 'left' | 'right', number]>,
) {
  g.c = from[0]
  g.r = from[1]
  assert.equal(g.cell(g.c, g.r), EDGE, 'stitches start on an edge')
  let began = false
  let on = 0
  const going = ([dir, until]: (typeof legs)[number]) =>
    dir === 'down'
      ? g.r < until
      : dir === 'up'
        ? g.r > until
        : dir === 'right'
          ? g.c < until
          : g.c > until
  for (let t = 0; t < 2000; t++) {
    if (began && !g.drawing) return
    if (g.dead || g.clear) return
    while (legs[on] && !going(legs[on]!)) on++
    g.update(hold(legs[on] ? legs[on]![0] : null))
    if (g.drawing) began = true
  }
  assert.fail('the stitch never closed')
}

// --- the ladder: a new foe every two quilts, then heat, no plateau ---------------------------------
{
  assert.ok(ARCADE_GAMES.some((m) => m.slug === 'quilt-quest'))
  const quilts = ENDLESS_LADDER.map((s) => s.quilt)
  assert.deepEqual(
    quilts,
    [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21],
    'a new foe every two quilts',
  )
  const b1 = endlessBlock(1)
  assert.equal(b1.tangles, 1)
  assert.equal(b1.twins, false)
  assert.equal(b1.tanglets, 0)
  assert.equal(b1.wildSparks, 0)
  assert.equal(b1.unlock?.foe, 'tangle')
  assert.equal(endlessBlock(2).unlock, null)
  assert.ok(endlessBlock(3).tanglets >= 1, 'tanglets from quilt 3')
  assert.equal(endlessBlock(5).twins, true, 'twin tangles from quilt 5')
  assert.equal(endlessBlock(5).tangles, 2)
  assert.equal(endlessBlock(7).wildSparks, 1, 'a wildfire spark from quilt 7')
  // Past the old quilt-9 plateau the cloth keeps heating up.
  const late = [21, 23, 25, 27, 29, 31].map((level) => endlessBlock(level))
  for (let i = 1; i < late.length; i++)
    assert.ok(late[i]!.heat > late[i - 1]!.heat, 'heat rises every two quilts')
  assert.ok(endlessBlock(31).clockTicks < endlessBlock(21).clockTicks)
  assert.ok(endlessBlock(31).tanglets > endlessBlock(21).tanglets)
  assert.ok(endlessBlock(27).tangles > endlessBlock(21).tangles)
  assert.ok(endlessBlock(25).wildSparks > endlessBlock(21).wildSparks)
  // Pictures and frames rotate through the pool.
  const pics = new Set(
    [1, 2, 3, 4, 5, 6].map((q) => endlessBlock(q).picture.id),
  )
  assert.equal(pics.size, QUILT_PICTURES.length)
  const frames = new Set(
    Array.from({ length: 12 }, (_, i) => endlessBlock(i + 1).frame.id),
  )
  assert.equal(frames.size, QUILT_FRAMES.length, 'every frame comes round')
  assert.equal(endlessBlock(1).frame.shape, 'rect', "quilt 1 is today's cloth")
  // A real game follows the ladder.
  const g = make(3)
  g.startLevel(5)
  assert.equal(g.tangles.filter((t) => t.twin).length, 2)
  assert.equal(g.tanglets.length, endlessBlock(5).tanglets)
  assert.ok(
    g.banner?.sub2?.includes('TWIN TANGLES'),
    'the new foe is announced',
  )
  g.startLevel(7)
  assert.equal(g.sparks.filter((s) => s.ember && s.wild).length, 1)
  for (const [level, kind] of [
    [9, 'bobbin'],
    [11, 'pincushion'],
    [13, 'beetle'],
    [15, 'fluff'],
    [17, 'moth'],
    [19, 'serpent'],
  ] as const) {
    g.startLevel(level - 1)
    assert.ok(
      !g.tanglets.some(
        (foe) => (foe as Tangle & { kind?: string }).kind === kind,
      ),
    )
    g.startLevel(level)
    assert.ok(
      g.tanglets.some(
        (foe) => (foe as Tangle & { kind?: string }).kind === kind,
      ),
      kind,
    )
    assert.ok(g.banner?.sub2?.includes(endlessBlock(level).unlock!.name))
  }
  const knot = g as Probe & {
    blockTicks: number
    updateKnot(): void
    tanglets: Array<Tangle & { kind?: string }>
  }
  knot.startLevel(27)
  assert.equal(knot.tangles.length, 3)
  // Bring the merging pair together in known open cloth, and retain the third foe.
  const open = knot.cells.findIndex((value) => value === OPEN)
  place(knot.tangles[0]!, open % COLS, Math.floor(open / COLS))
  place(knot.tangles[1]!, open % COLS, Math.floor(open / COLS))
  const third = knot.tangles[2]!
  knot.blockTicks = 360
  knot.updateKnot()
  assert.equal(knot.tangles.length, 1)
  assert.equal(knot.tangles[0], third)
  assert.ok(knot.tanglets.some((foe) => foe.kind === 'knot'))
  knot.blockTicks = 510
  knot.updateKnot()
  assert.equal(knot.tangles.length, 3)
  assert.ok(knot.tangles.includes(third))
  assert.equal(knot.tangles.filter((foe) => foe.twin).length, 2)
  assert.ok(!knot.tanglets.some((foe) => foe.kind === 'knot'))
  assert.equal(
    campaignBlock(25)?.extraFoes,
    undefined,
    'authored enemy mix unchanged',
  )
  console.log(
    'Quilt Quest: complete Endless roster, two-quilt cadence and three-tangle Knot merge/split',
  )
}

// --- the pictures: authored 61 x 51, sewn in the six fabric ramps ---------------------------------
{
  assert.ok(QUILT_PICTURES.length >= 6)
  for (const p of QUILT_PICTURES) {
    const cells = paintPicture(p)
    assert.equal(cells.length, COLS * ROWS)
    assert.equal(paintPicture(p), cells, 'painted once, cached')
    const fabrics = new Set<number>()
    let ink = 0
    for (const v of cells) {
      assert.ok(v > 0, `${p.id}: every cell is painted`)
      const decoded = pictureInk(v)
      if (!decoded) {
        assert.equal(v, INK_CELL)
        ink++
        continue
      }
      assert.ok(decoded.fabric >= 0 && decoded.fabric < FABRIC_NAMES.length)
      assert.ok(decoded.shade >= 0 && decoded.shade <= 4)
      fabrics.add(decoded.fabric)
    }
    assert.ok(fabrics.size >= 3, `${p.id} uses several fabrics`)
    assert.ok(ink > 20, `${p.id} has inked outlines`)
    const f = p.feature
    assert.ok(
      f.x >= 1 && f.y >= 1 && f.x + f.w <= COLS - 1 && f.y + f.h <= ROWS - 1,
    )
  }
}

// --- frames and islands: shaped cloth, a live edge round it, sparks that circulate --------------------
for (const frame of QUILT_FRAMES) {
  const g = quilt(1)
  g.block = { ...g.block, frame }
  g.layCloth()
  g.resetPlayer()
  assert.equal(
    g.cell(g.c, g.r),
    EDGE,
    `${frame.id}: the needle starts on an edge`,
  )
  assert.ok(g.clothTotal > 900, `${frame.id}: plenty of cloth`)
  let edges = 0
  let voids = 0
  for (let i = 0; i < g.cells.length; i++) {
    if (g.cells[i] === EDGE) edges++
    if (g.cells[i] === VOID) voids++
    if (g.cloth[i]) assert.equal(g.cells[i], OPEN)
  }
  assert.ok(edges > 100, `${frame.id}: an edge to run`)
  if (frame.shape !== 'rect')
    assert.ok(voids > 100, `${frame.id}: wood outside`)
  for (const isle of frame.islands)
    for (const [c, r] of islandCells(isle)) {
      assert.equal(g.cloth[idx(c, r)], 0, `${frame.id}: islands are pre-sewn`)
      assert.notEqual(g.cell(c, r), OPEN)
    }
  // A spark runs the rim without getting stuck in a corner.
  g.c = -10
  g.sparks = [
    { ...g.sparks[0], c: 0, r: 0, pc: 0, pr: 0, hand: 1, t: 0, onThread: -1 },
  ]
  Object.assign(
    g.sparks[0]!,
    (() => {
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++)
          if (g.cell(c, r) === EDGE && !g.cloth[idx(c, r)])
            return { c, r, pc: c - 1, pr: r }
      return {}
    })(),
  )
  const seen = new Set<number>()
  for (let t = 0; t < 6000; t++) {
    g.tick++
    g.moveSparks()
    seen.add(idx(g.sparks[0]!.c, g.sparks[0]!.r))
    assert.equal(g.cell(g.sparks[0]!.c, g.sparks[0]!.r), EDGE)
  }
  assert.ok(
    seen.size > 80,
    `${frame.id}: the spark runs the rim (${seen.size})`,
  )
}

// --- the stitch clock empties into wildfire; a claim calms it ----------------------------------------
{
  const g = quilt(2)
  g.startLevel(2)
  g.banner = null
  g.tangles.forEach((t) => place(t, 45, 30))
  g.tanglets = []
  assert.equal(g.clock, g.clockMax)
  assert.equal(g.clockMax, endlessBlock(2).clockTicks)
  const plain = g.sparks.length
  g.clock = 1
  g.update(emptyInput())
  assert.ok(g.wildfire, 'an empty clock lights the wildfire')
  assert.equal(g.sparks.length, plain + 1, 'a flare joins the sparks')
  assert.ok(
    g.sparks.every((s) => s.wild),
    'every spark flares gold',
  )
  g.sparks.forEach((s) => (s.t = 9999))
  stitch(
    g,
    [10, 0],
    [
      ['down', 6],
      ['left', 0],
    ],
  )
  assert.ok(!g.wildfire, 'a claim calms it')
  assert.ok(g.clock >= g.clockMax - 2, 'and refills the clock')
  assert.equal(g.sparks.length, plain, 'the flare burns out')
  assert.ok(g.sparks.every((s) => !s.wild))
}

// --- wildfire runs up an unfinished thread; a plain spark only lights the fuse --------------------------
for (const wild of [true, false]) {
  const g = quilt(1)
  g.tangles.forEach((t) => place(t, 45, 40))
  g.c = 0
  g.r = 25
  for (let t = 0; t < 40 && g.trail.length < 9; t++) g.update(hold('right'))
  assert.ok(g.drawing && g.trail.length >= 8)
  // A spark coming down the left edge toward where the thread began.
  g.sparks = [{ c: 0, r: 23, pc: 0, pr: 22, hand: 1, t: 0, wild, onThread: -1 }]
  let climbed = false
  let lit = false
  for (let t = 0; t < 120 && !g.dead; t++) {
    g.update(emptyInput())
    if ((g.sparks[0]?.onThread ?? -1) >= 0) climbed = true
    if (g.fuse >= 0 && !climbed) lit = true
  }
  if (wild) {
    assert.ok(climbed, 'wildfire climbs onto the thread')
    assert.equal(g.banner?.sub, 'WILDFIRE RAN UP THE THREAD')
    assert.equal(g.lives, 2)
  } else {
    assert.ok(!climbed, 'a plain spark never runs the thread')
    assert.ok(lit, 'it lights the fuse instead')
  }
}

// --- twin tangles split apart finish the quilt at once, and the next pays x2 ---------------------------
{
  const g = quilt(5)
  const twins = g.tangles.filter((t) => t.twin)
  assert.equal(twins.length, 2)
  place(twins[0]!, 15, 25)
  place(twins[1]!, 45, 25)
  stitch(g, [30, 0], [['down', ROWS - 1]])
  assert.ok(g.clear > 0, 'the quilt is finished at once')
  assert.ok(g.claimed < 60, 'well short of the target')
  assert.equal(g.banner?.text, 'SPLIT THE TWINS!')
  assert.equal(g.nextMult, 2)
  assert.equal(g.tally.splits, 1)
  while (g.clear > 0) g.update(emptyInput())
  assert.equal(g.level, 6)
  assert.equal(g.mult, 2, 'the next quilt pays double')
  const before = g.score
  g.sparks = []
  g.tangles.forEach((t) => place(t, 45, 30))
  g.tanglets = []
  g.c = 0
  g.r = 25
  g.update(hold('right'))
  assert.equal(g.score - before, 2, 'a stitch pays x2')
  // Twins left on the same side don't split.
  const h = quilt(5)
  h.buttons = []
  h.pausePin = 1000
  const pair = h.tangles.filter((t) => t.twin)
  place(pair[0]!, 40, 15)
  place(pair[1]!, 45, 35)
  assert.equal(h.cell(40, 15), OPEN)
  assert.equal(h.cell(45, 35), OPEN)
  stitch(h, [30, 0], [['down', ROWS - 1]])
  assert.equal(
    h.clear,
    0,
    JSON.stringify({
      banner: h.banner?.text,
      claimed: h.claimed,
      twins: pair.map((t) => [t.x, t.y]),
    }),
  )
  assert.equal(h.nextMult, 1)
  assert.equal(h.cell(40, 15), OPEN)
  assert.equal(h.cell(45, 35), OPEN)
}

// --- wrap capture: a tanglet boxed in under 3% is tied in a bow ----------------------------------------
{
  const g = quilt(3)
  g.tangles.forEach((t) => place(t, 45, 30))
  const tanglet: Tangle = {
    x: 5,
    y: 5,
    vx: 0,
    vy: 0,
    trail: [],
    small: true,
  }
  g.tanglets = [tanglet]
  const before = g.score
  stitch(
    g,
    [9, 0],
    [
      ['down', 9],
      ['left', 0],
    ],
  )
  assert.ok(64 * 100 < WRAP_SHARE * g.clothTotal)
  assert.equal(g.tanglets.length, 0, 'the tanglet is wrapped')
  assert.deepEqual(g.bows, [{ c: 5, r: 5 }])
  assert.equal(g.tally.wraps, 1)
  assert.equal(g.cell(5, 5), FILLED, 'its pocket is sewn')
  assert.ok(g.score - before > 1000, 'a bow pays')
  // Boxed in a big pocket, it holds the cloth open and stays a threat.
  const h = quilt(3)
  h.tangles.forEach((t) => place(t, 50, 40))
  h.tanglets = [{ x: 10, y: 10, vx: 0, vy: 0, trail: [], small: true }]
  stitch(
    h,
    [22, 0],
    [
      ['down', 22],
      ['left', 0],
    ],
  )
  assert.equal(h.tanglets.length, 1, 'too big a pocket: no bow')
  assert.equal(h.cell(10, 10), OPEN, 'and the pocket stays open')
  // The big tangle is never wrapped, however small its box.
  const k = quilt(1)
  place(k.tangles[0]!, 4, 4)
  stitch(
    k,
    [9, 0],
    [
      ['down', 9],
      ['left', 0],
    ],
  )
  assert.equal(k.tangles.length, 1)
  assert.equal(k.cell(4, 4), OPEN)
}

// --- power-up buttons: enclose one to claim it ------------------------------------------------------
{
  assert.deepEqual([...POWER_UP_KINDS].sort(), [
    'magnet',
    'pause',
    'spool',
    'thimble',
    'treadle',
  ])
  const picked = new Set(
    Array.from({ length: 100 }, (_, i) => pickPowerUp(i / 100)),
  )
  assert.equal(picked.size, POWER_UP_KINDS.length)
  const g = make(4)
  assert.equal(g.buttons.length, endlessBlock(1).buttons, 'buttons are hidden')
  for (const b of g.buttons) assert.equal(g.cell(b.c, b.r), OPEN)

  const claim = (kinds: PowerUpKind[]) => {
    const q = quilt(2)
    q.tangles.forEach((t) => place(t, 45, 30))
    q.buttons = kinds.map((kind, i) => ({ c: 3 + i, r: 3 + (i % 3), kind }))
    q.buttons.push({ c: 40, r: 40, kind: 'spool' })
    stitch(
      q,
      [9, 0],
      [
        ['down', 9],
        ['left', 0],
      ],
    )
    assert.equal(q.buttons.length, 1, 'only the enclosed buttons are claimed')
    return q
  }
  // Thimble: forgives one snap.
  const t = claim(['thimble'])
  assert.equal(t.thimbles, 1)
  t.c = 0
  t.r = 25
  for (let i = 0; i < 8; i++) t.update(hold('right'))
  place(t.tangles[0]!, t.c + 1, t.r + 1)
  t.update(emptyInput())
  assert.ok(t.dead > 0)
  assert.equal(t.lives, 3, 'the thimble saved the needle')
  assert.equal(t.thimbles, 0)
  assert.equal(t.banner?.text, 'THIMBLE!')
  // Treadle: the needle runs half as fast again.
  const run = (q: Probe) => {
    q.c = 12
    q.r = 0
    q.sparks = []
    for (let i = 0; i < 60; i++) q.update(hold('right'))
    return q.c - 12
  }
  const tr = claim(['treadle'])
  assert.ok(tr.treadle > 0)
  const fast = run(tr)
  const plain = run(quilt(2))
  assert.equal(plain, 30)
  assert.ok(fast >= 44 && fast <= 46, `treadle ${fast} vs ${plain}`)
  // Spool: twice the stitch clock.
  const sp = claim(['spool'])
  assert.ok(sp.clock >= sp.clockMax * 2 - 2)
  // Pause Pin: every foe holds still.
  const pp = claim(['pause'])
  assert.ok(pp.pausePin > 0)
  pp.tangles.forEach((tg) => {
    tg.vx = 0.5
    tg.vy = 0.3
  })
  const at = pp.tangles.map((tg) => [tg.x, tg.y])
  for (let i = 0; i < 100; i++) pp.update(emptyInput())
  assert.deepEqual(
    pp.tangles.map((tg) => [tg.x, tg.y]),
    at,
  )
  for (let i = 0; i < 300; i++) pp.update(emptyInput())
  assert.notDeepEqual(
    pp.tangles.map((tg) => [tg.x, tg.y]),
    at,
    'and moves again when the pin lets go',
  )
  // Magnet: the sparks are pulled off the edge for a while.
  const mg = quilt(4)
  mg.startLevel(4)
  mg.banner = null
  mg.tangles.forEach((tg) => place(tg, 45, 30))
  mg.tanglets = []
  mg.buttons = [{ c: 4, r: 4, kind: 'magnet' }]
  mg.sparks.forEach((s) => (s.t = 0))
  stitch(
    mg,
    [9, 0],
    [
      ['down', 9],
      ['left', 0],
    ],
  )
  assert.ok(mg.magnet > 0)
  assert.ok(mg.sparks.length > 0 && mg.sparks.every((s) => s.t >= 300))
  assert.equal(mg.tally.powerUps, 1)
}

// --- seam combos ---------------------------------------------------------------------------------------
{
  // Big Block: 10% or more in one stitch.
  const big = quilt(1)
  place(big.tangles[0]!, 45, 25)
  stitch(big, [12, 0], [['down', ROWS - 1]])
  assert.ok(big.tally.combos.includes('bigBlock'))
  assert.ok(!big.tally.combos.includes('squareSeam'))
  // Square Seam: an exact square patch.
  const sq = quilt(1)
  place(sq.tangles[0]!, 45, 25)
  stitch(
    sq,
    [7, 0],
    [
      ['down', 7],
      ['left', 0],
    ],
  )
  assert.deepEqual(sq.tally.combos, ['squareSeam'])
  const rect = quilt(1)
  place(rect.tangles[0]!, 45, 25)
  stitch(
    rect,
    [12, 0],
    [
      ['down', 7],
      ['left', 0],
    ],
  )
  assert.deepEqual(rect.tally.combos, [], 'a long rectangle is no square')
  // Picture Perfect: the sunflower's face revealed in one patch.
  const pic = quilt(1)
  assert.equal(pic.block.picture.id, 'sunflower')
  place(pic.tangles[0]!, 50, 40)
  stitch(
    pic,
    [22, 0],
    [
      ['down', 27],
      ['right', 38],
      ['up', 0],
    ],
  )
  assert.ok(pic.tally.combos.includes('picturePerfect'))
  // Revealed in two patches, it isn't.
  const half = quilt(1)
  place(half.tangles[0]!, 50, 40)
  stitch(
    half,
    [30, 0],
    [
      ['down', 18],
      ['right', COLS - 1],
    ],
  )
  assert.ok(half.cell(34, 15) === FILLED, 'part of the face is showing')
  stitch(
    half,
    [22, 0],
    [
      ['down', 27],
      ['right', 38],
      ['up', 0],
    ],
  )
  assert.ok(!half.tally.combos.includes('picturePerfect'))
}

// --- the picture-reveal renderer paints each sewn cell in its picture's fabric ------------------------
{
  const g = quilt(1)
  place(g.tangles[0]!, 45, 25)
  stitch(g, [12, 0], [['down', ROWS - 1]])
  // The first full-cell fill at a spot is its base colour.
  const firsts = new Map<string, string>()
  let style = ''
  const record = new Proxy(
    {},
    {
      get: (_, prop) => {
        if (prop === 'fillRect')
          return (x: number, y: number, w: number, h: number) => {
            const key = `${x},${y}`
            if (w === CELL && h === CELL && !firsts.has(key))
              firsts.set(key, style)
          }
        if (prop === 'measureText') return () => ({ width: 6 })
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient')
          return () => ({ addColorStop: () => {} })
        return () => {}
      },
      set: (_, prop, value) => {
        if (prop === 'fillStyle') style = String(value)
        return true
      },
    },
  ) as CanvasRenderingContext2D
  g.render(record)
  const picture = paintPicture(g.block.picture)
  const ramps = FABRIC_NAMES.map((n) => RAMPS[n])
  let checked = 0
  for (let r = 1; r < ROWS - 1; r++)
    for (let c = 1; c < 11; c++) {
      if (g.cell(c, r) !== FILLED) continue
      const ink = pictureInk(picture[idx(c, r)]!)
      const want = ink ? ramps[ink.fabric]![ink.shade] : '#140a26'
      assert.equal(firsts.get(`${OX + c * CELL},${OY + r * CELL}`), want)
      checked++
    }
  assert.ok(checked > 300, 'the claimed patch shows the picture')
  // Finishing a quilt fades the whole picture in.
  g.claimed = 0
  g.clear = 100
  g.render(record)
}

// --- runs still end, deterministically; the attract demo scores 0 ----------------------------------------
const meta = ARCADE_GAMES.find((m) => m.slug === 'quilt-quest')!
for (const seed of [1, 2, 3]) {
  const a = make(seed)
  const b = make(seed)
  let ticks = 0
  while (!a.over && ticks < 200_000) {
    const input = emptyInput()
    input.held.a = true
    const dir = ['right', 'down', 'left', 'up'] as const
    input.held[dir[(ticks >> 5) % 4]!] = true
    a.update(input)
    b.update(input)
    ticks++
  }
  assert.ok(a.over, `seed ${seed} ends`)
  assert.equal(a.score, b.score)
  assert.equal(a.level, b.level)
  assert.ok(a.score <= meta.maxPlausibleScore)
}
{
  let levels = 0
  for (const seed of [1, 2, 3, 4]) {
    const d = make(seed, true)
    for (let i = 0; i < 20_000 && !d.over; i++) d.update(emptyInput())
    assert.equal(d.score, 0, 'the attract demo scores 0')
    levels = Math.max(levels, d.level)
  }
  assert.ok(levels >= 3, 'the pilot still finishes quilts')
}

console.log('quilt quest pressure and pictures: ok')

{
  const blocks = Array.from({ length: QUILT_CAMPAIGN_END }, (_, i) =>
    campaignBlock(i + 1)!,
  )
  assert.equal(new Set(blocks.map((b) => b.picture.id)).size, 31)
  assert.deepEqual(
    blocks.slice(0, 6).map((b) => b.circle),
    Array(6).fill(0),
  )
  assert.deepEqual(
    blocks.slice(6, 12).map((b) => b.circle),
    Array(6).fill(1),
  )
  assert.equal(blocks[5]!.boss, 'mama')
  assert.equal(blocks[11]!.boss, 'wyrm')
  assert.ok(
    blocks.slice(6, 12).every((b) => ['hoop', 'oval'].includes(b.frame.shape)),
  )
  assert.equal(campaignBlock(32), null)
  assert.equal(campaignBlock(30)?.boss, 'unravel')
  assert.equal(campaignBlock(31)?.boss, 'grand')
  assert.ok(blocks.slice(24, 30).every((b) => b.frame.shape === 'star'))
  for (const b of blocks) {
    const picture = paintPicture(b.picture)
    assert.equal(picture.length, COLS * ROWS)
    assert.ok(picture.every((cell) => cell > 0))
  }

  type CampaignProbe = Probe & {
    campaign: boolean
    menu: string | null
    save: QuiltCampaignSave
    bossPhase: number
    snapped: boolean
    scoreBoard: string | null
    quiltDone(split: boolean): void
  }
  const resume = (saved?: unknown) =>
    create({
      rng: mulberry32(81),
      sound,
      demo: false,
      hiScore: 0,
      selectScreen: true,
      resume: saved,
    }) as unknown as CampaignProbe
  const open = (g: CampaignProbe) => {
    const down = emptyInput()
    down.pressed.down = true
    g.update(down)
    const play = emptyInput()
    play.pressed.a = true
    g.update(play)
  }
  const g = resume()
  assert.equal(g.menu, 'mode')
  open(g)
  assert.equal(g.campaign, true)
  assert.equal(g.scoreBoard, null)
  assert.equal(g.level, 1)
  assert.deepEqual(g.save.run, newQuiltCheckpoint())
  g.claimed = 91
  g.quiltDone(false)
  assert.equal(g.save.completed, 1)
  assert.equal(g.save.golden, 1)
  assert.equal(g.save.run.level, 1)
  const first = readQuiltCampaignSave(g.save)
  assert.ok(first)
  assert.equal(readQuiltCampaignSave({ ...first, completed: 2 ** 31 }), null)
  assert.equal(
    readQuiltCampaignSave({ ...first, run: { ...first.run, level: 7 } }),
    null,
  )
  for (let level = 2; level <= 6; level++) {
    g.startLevel(level)
    g.claimed = 85
    g.quiltDone(level === 6)
  }
  assert.equal(g.save.completed, 63)
  assert.equal(g.save.run.level, 7)
  const continued = resume(g.save)
  open(continued)
  assert.equal(continued.level, 7)
  assert.equal(continued.score, g.score)
  assert.equal(continued.lives, g.lives)
  assert.equal(continued.block.frame.shape, 'hoop')
  assert.equal(continued.tanglets.length, 1)
  continued.startLevel(8)
  assert.equal(continued.tanglets.length, 2)
  continued.startLevel(12)
  assert.equal(continued.bossPhase, 1)
  assert.equal(continued.tanglets.length, 1)
  for (let level = 7; level <= 12; level++) {
    continued.startLevel(level)
    continued.claimed = 91
    continued.snapped = true
    continued.quiltDone(false)
  }
  assert.equal(continued.save.completed, 4095)
  assert.equal(continued.save.golden, 1, 'snaps disqualify golden thimbles')
  assert.equal(continued.save.run.level, 13)
  assert.ok(readQuiltCampaignSave(continued.save))
  const replay = resume(continued.save)
  open(replay)
  assert.equal(replay.level, 13)
  assert.equal(replay.save.completed, 4095, 'gallery survives upgrade')
}

console.log('quilt quest two-circle campaign, checkpoints and gallery: ok')

// Boss phases use actual stitched boundaries, not quiltDone or claimed overrides.
// Freeze enemies only to isolate topology; movement and capture still use update().
{
  type BossProbe = Probe & {
    campaign: boolean
    bossPhase: number
    save: QuiltCampaignSave
    startCampaign(): void
  }
  const g = make(128) as BossProbe
  g.startCampaign()
  g.startLevel(6)
  const freeze = () => {
    g.banner = null
    g.pausePin = 1000
    g.sparks = []
    g.buttons = []
  }
  freeze()
  place(g.tangles[0]!, 54, 25)
  stitch(g, [13, 0], [['down', ROWS - 1]])
  assert.equal(g.bossPhase, 2, 'a real patch unwinds Mama')
  assert.equal(g.tanglets.length, 2)
  freeze()
  g.tanglets.forEach((foe) => place(foe, 54, 20))
  stitch(g, [28, 0], [['down', ROWS - 1]])
  assert.equal(g.bossPhase, 3)
  assert.equal(g.tangles.filter((foe) => foe.twin).length, 2)
  freeze()
  place(g.tangles[0]!, 35, 25)
  place(g.tangles[1]!, 55, 25)
  stitch(g, [49, 0], [['down', ROWS - 1]])
  assert.ok(g.clear > 0, 'splitting Mama through input wins the block')
  assert.equal(g.nextMult, 2)

  g.startLevel(12)
  g.clear = 0
  // Find a real small pocket separated by a straight seam on the authored hoop.
  // Search both axes and all live edge pairs, independent of the exact frame rim.
  const cut = () => {
    for (const vertical of [false, true]) {
      const limit = vertical ? COLS : ROWS
      const length = vertical ? ROWS : COLS
      for (let fixed = 0; fixed < limit; fixed++) {
        const at = (n: number): [number, number] =>
          vertical ? [fixed, n] : [n, fixed]
        for (let start = 0; start < length - 2; start++) {
          if (g.cell(...at(start)) !== EDGE) continue
          let end = start + 1
          const wall = new Set<number>()
          while (end < length && g.cell(...at(end)) === OPEN) {
            wall.add(idx(...at(end)))
            end++
          }
          if (!wall.size || g.cell(...at(end)) !== EDGE) continue
          const seen = new Set(wall)
          const regions: number[][] = []
          for (let n = 0; n < g.cells.length; n++) {
            if (g.cells[n] !== OPEN || seen.has(n)) continue
            const region = [n]
            seen.add(n)
            for (let j = 0; j < region.length; j++) {
              const k = region[j]!
              const x = k % COLS
              const y = Math.floor(k / COLS)
              for (const [dx, dy] of [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ] as const) {
                if (g.cell(x + dx, y + dy) !== OPEN) continue
                const next = idx(x + dx, y + dy)
                if (seen.has(next)) continue
                seen.add(next)
                region.push(next)
              }
            }
            regions.push(region)
          }
          regions.sort((x, y) => x.length - y.length)
          const pocket = regions.find(
            (x) => x.length >= 5 && x.length * 100 < WRAP_SHARE * g.clothTotal,
          )
          const outside = regions.at(-1)
          if (!pocket || !outside || outside === pocket || outside.length < 100)
            continue
          const put = (foe: Tangle, region: number[]) => {
            const n = region[Math.floor(region.length / 2)]!
            place(foe, n % COLS, Math.floor(n / COLS))
          }
          put(g.tanglets[0]!, pocket)
          put(g.tangles[0]!, outside)
          stitch(g, at(start), [[vertical ? 'down' : 'right', end]])
          return
        }
      }
    }
    assert.fail('no small pocket remains in the authored hoop')
  }
  for (let phase = 1; phase <= 4; phase++) {
    freeze()
    assert.equal(g.bossPhase, phase)
    assert.equal(g.tanglets.length, 1)
    cut()
    if (phase < 4) assert.equal(g.bossPhase, phase + 1)
  }
  assert.ok(g.clear > 0, 'four real wrap captures defeat the Hoop Wyrm')
  assert.ok(g.save.completed & (1 << 11))
}
console.log('Quilt Quest: real Mama split and four Hoop Wyrm wrap captures')

// The new circles retain the old twelve completed blocks and their gold flags.
{
  const blocks = Array.from({ length: 12 }, (_, i) => campaignBlock(i + 13)!)
  assert.ok(blocks.slice(0, 6).every((b) => b.frame.shape === 'hex'))
  assert.ok(
    blocks
      .slice(6)
      .every((b) => b.frame.shape === 'heart' && b.lace.length > 0 && b.wind),
  )
  assert.equal(blocks[5]!.boss, 'baron')
  assert.equal(blocks[11]!.boss, 'matriarch')
  assert.equal(new Set(blocks.map((b) => b.picture.id)).size, 12)
  type LateProbe = Probe & {
    startCampaign(): void
    campaign: boolean
    bossPhase: number
    workroom: { buttons: number; upgrades: number[] }
    buyWorkroom(i: number): void
    blockTicks: number
    windStrength: number
    save: QuiltCampaignSave
  }
  const g = make(129) as unknown as LateProbe
  g.startCampaign()
  g.startLevel(13)
  g.workroom.buttons = 5
  g.buyWorkroom(1)
  assert.equal(g.workroom.buttons, 3)
  assert.equal(g.workroom.upgrades[1], 1)
  g.buyWorkroom(2)
  assert.equal(g.workroom.buttons, 0)
  g.buyWorkroom(3)
  assert.equal(g.workroom.upgrades[3], 0)
  g.startLevel(19)
  assert.equal(g.cell(22, 19), VOID)
  g.blockTicks = 130
  assert.equal(g.windStrength, 0)
  g.blockTicks = 220
  assert.ok(g.windStrength < 0)
  g.startLevel(18)
  assert.equal(g.tanglets.length, 4)
  g.startLevel(24)
  assert.equal(g.tanglets.length, 1)
  assert.equal(g.bossPhase, 1)
  const active = g as LateProbe & { moveTangles(): void }
  g.blockTicks = 601
  active.moveTangles()
  assert.equal(g.bossPhase, 1, 'a hatched cocoon earns no boss progress')
  assert.equal(
    g.tanglets.length,
    2,
    'a missed cocoon adds a moth and a replacement',
  )
  const old = readQuiltCampaignSave({
    v: 1,
    completed: 4095,
    golden: 3,
    run: { level: 13, score: 500, lives: 3, thimbles: 0, nextMult: 1 },
  })
  assert.equal(old?.run.level, 13)
  assert.equal(old?.completed, 4095)
}
console.log(
  'Quilt Quest: Button Box and Lace Loft boards, Workroom and legacy save',
)

// The two new bosses must be winnable by the ordinary stitch input path.
// Freeze foe positions only, as in the earlier Mama/Wyrm acceptance probe.
{
  type BossProbe = Probe & {
    campaign: boolean
    bossPhase: number
    blockTicks: number
    save: QuiltCampaignSave
    startCampaign(): void
  }
  const g = make(129) as BossProbe
  g.startCampaign()
  const freeze = () => {
    g.banner = null
    g.pausePin = 1000
    g.sparks = []
    g.buttons = []
  }
  const cut = (small: boolean, calm: boolean, minimum = 5) => {
    for (const vertical of [false, true]) {
      const limit = vertical ? COLS : ROWS
      const length = vertical ? ROWS : COLS
      for (let fixed = 0; fixed < limit; fixed++) {
        const at = (n: number): [number, number] =>
          vertical ? [fixed, n] : [n, fixed]
        for (let start = 0; start < length - 2; start++) {
          if (g.cell(...at(start)) !== EDGE) continue
          let end = start + 1
          const wall = new Set<number>()
          while (end < length && g.cell(...at(end)) === OPEN) {
            wall.add(idx(...at(end)))
            end++
          }
          if (!wall.size || g.cell(...at(end)) !== EDGE) continue
          if (calm && wall.size > 22) continue
          const seen = new Set(wall)
          const regions: number[][] = []
          for (let n = 0; n < g.cells.length; n++) {
            if (g.cells[n] !== OPEN || seen.has(n)) continue
            const region = [n]
            seen.add(n)
            for (let j = 0; j < region.length; j++) {
              const k = region[j]!
              const x = k % COLS
              const y = Math.floor(k / COLS)
              for (const [dx, dy] of [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ] as const) {
                if (g.cell(x + dx, y + dy) !== OPEN) continue
                const next = idx(x + dx, y + dy)
                if (seen.has(next)) continue
                seen.add(next)
                region.push(next)
              }
            }
            regions.push(region)
          }
          regions.sort((x, y) => x.length - y.length)
          const pocket = regions.find(
            (x) =>
              x.length >= minimum &&
              (!small || x.length * 100 < WRAP_SHARE * g.clothTotal),
          )
          const outside = regions.at(-1)
          if (!pocket || !outside || outside === pocket || outside.length < 100)
            continue
          const put = (foe: Tangle, region: number[]) => {
            const n = region[Math.floor(region.length / 2)]!
            place(foe, n % COLS, Math.floor(n / COLS))
          }
          const target = g.tanglets[0]
          if (target) put(target, pocket)
          g.tanglets.slice(1).forEach((foe) => put(foe, outside))
          put(g.tangles[0]!, outside)
          if (calm) g.blockTicks = 120
          stitch(g, at(start), [[vertical ? 'down' : 'right', end]])
          return
        }
      }
    }
    assert.fail('no legal boss pocket remains in the authored frame')
  }

  g.startLevel(18)
  for (let phase = 1; phase <= 4; phase++) {
    freeze()
    assert.equal(g.bossPhase, phase)
    assert.equal(g.tanglets.length, 5 - phase)
    cut(false, false)
    assert.equal(g.tanglets.length, 4 - phase)
  }
  assert.ok(g.clear > 0, 'four closed holes defeat the Button Baron')
  assert.ok(g.save.completed & (1 << 17))
  g.startLevel(24)
  g.clear = 0
  for (let phase = 1; phase <= 4; phase++) {
    freeze()
    assert.equal(g.bossPhase, phase)
    assert.equal(g.tanglets.length, 1)
    cut(true, phase === 4)
    if (phase < 4) assert.equal(g.bossPhase, phase + 1)
  }
  assert.ok(
    g.clear > 0,
    'three cocoons and a calm-wind queen wrap finish Lace Loft',
  )
  assert.ok(g.save.completed & (1 << 23))

  g.startLevel(30)
  g.clear = 0
  freeze()
  cut(false, false, Math.ceil(g.clothTotal * 0.25))
  assert.equal(g.bossPhase, 2, 'a large stitch enters the conveyor phase')
  freeze()
  cut(
    false,
    false,
    Math.max(5, Math.ceil(g.clothTotal * (0.5 - g.claimed / 100))),
  )
  assert.equal(g.bossPhase, 3, 'the second phase exposes the heart')
  freeze()
  cut(true, false)
  assert.ok(g.clear > 0, 'a real heart wrap defeats the Unravel')

  g.startLevel(31)
  g.clear = 0
  for (let phase = 1; phase <= 5; phase++) {
    freeze()
    assert.equal(g.bossPhase, phase)
    cut(true, false)
    assert.equal(g.bossPhase, phase + 1)
  }
  assert.ok(g.clear > 0, 'five real wraps finish the Grand Knot')
  assert.ok(g.save.completed & (1 << 30))
  const fabrics = (g as BossProbe & { grandFabrics: Uint8Array }).grandFabrics
  for (const fabric of GRAND_FABRICS)
    assert.ok(
      fabrics.includes(fabric + 1),
      'each Grand Knot wrap binds its own fabric',
    )
}
console.log(
  'Quilt Quest: Baron, Matriarch, Unravel and five coloured Grand Knot captures through stitch input',
)

{
  assert.equal(quiltNextCheckpoint(24, 15), 25)
  assert.equal(quiltNextCheckpoint(30, 30), QUILT_CLEAR)
  assert.equal(quiltNextCheckpoint(30, 31), 31)
  assert.equal(quiltNextCheckpoint(31, 31), QUILT_CLEAR)
  const checkpoint = { ...newQuiltCheckpoint(), level: 25 }
  assert.ok(
    readQuiltCampaignSave({
      v: 1,
      completed: 2 ** 24 - 1,
      golden: 15,
      run: checkpoint,
    }),
  )
  const secret = { ...checkpoint, level: 31 }
  assert.equal(
    readQuiltCampaignSave({
      v: 1,
      completed: 2 ** 30 - 1,
      golden: 15,
      run: secret,
    }),
    null,
  )
  assert.ok(
    readQuiltCampaignSave({
      v: 1,
      completed: 2 ** 30 - 1,
      golden: 31,
      run: secret,
    }),
  )
  assert.ok(
    readQuiltCampaignSave({
      v: 1,
      completed: 2 ** 31 - 1,
      golden: 31,
      run: { ...secret, level: QUILT_CLEAR },
      doubleStitch: true,
    }),
  )
}
console.log(
  'Quilt Quest: Starlight and secret frame checkpoint migration and unlock rules',
)

{
  type EndingProbe = Probe & {
    menu: string | null
    credits: boolean
    doubleStitch: boolean
    save: QuiltCampaignSave
    startCampaign(): void
    quiltDone(split: boolean): void
  }
  const resume = (save: QuiltCampaignSave) =>
    create({
      rng: mulberry32(812),
      sound,
      demo: false,
      hiScore: 0,
      resume: save,
    }) as unknown as EndingProbe
  for (const trueEnding of [false, true]) {
    const completed = 2 ** (trueEnding ? 30 : 24) - 1
    const g = resume({
      v: 1,
      completed,
      golden: trueEnding ? 31 : 15,
      run: { ...newQuiltCheckpoint(), level: trueEnding ? 31 : 25 },
    })
    g.startCampaign()
    if (!trueEnding) {
      for (let level = 25; level < 30; level++) {
        g.startLevel(level)
        g.claimed = 85
        g.quiltDone(false)
      }
      g.startLevel(30)
    }
    g.claimed = 85
    g.quiltDone(false)
    assert.equal(g.save.run.level, QUILT_CLEAR)
    assert.equal(quiltEnding(g.save.completed), trueEnding ? 'true' : 'normal')
    assert.ok(readQuiltCampaignSave(g.save))
    for (let i = 0; i < 200 && g.menu !== 'ending'; i++) g.update(emptyInput())
    assert.equal(g.menu, 'ending')
    const accept = emptyInput()
    accept.pressed.a = true
    g.update(accept)
    assert.equal(g.credits, true)
    assert.equal(g.over, false)
    g.update(accept)
    assert.equal(g.over, true)
    const next = resume(g.save)
    next.startCampaign()
    assert.equal(next.level, 1)
    assert.equal(next.doubleStitch, true)
    assert.equal(next.save.completed, g.save.completed)
    assert.ok(next.clockMax < endlessBlock(1).clockTicks)
  }
}
console.log(
  'Quilt Quest: distinct endings, credits, persisted completion and Double Stitch restart',
)

{
  type BeltProbe = Probe & {
    startCampaign(): void
    conveyNeedle(): void
    blockTicks: number
    bossPhase: number
    colors: Uint8Array
  }
  const g = make(89) as BeltProbe
  g.startCampaign()
  g.startLevel(30)
  g.bossPhase = 2
  g.blockTicks = 24
  g.sparks = []
  g.buttons = []
  g.tangles = []
  g.tanglets = []
  // Build a controlled straight section of interior seam on the authored star.
  for (let r = 20; r <= 30; r++)
    for (let c = 25; c <= 35; c++) {
      const n = idx(c, r)
      g.cloth[n] = 1
      g.cells[n] = c < 30 ? FILLED : c === 30 ? EDGE : OPEN
      g.colors[n] = c < 30 ? 1 : 0
    }
  g.c = 30
  g.r = 25
  const score = g.score
  g.conveyNeedle()
  assert.equal(g.cell(30, 25), FILLED, 'old seam centre moved')
  assert.equal(g.cell(31, 25), EDGE, 'new seam is live')
  assert.equal(g.cell(g.c, g.r), EDGE, 'needle remains on the joined belt')
  assert.equal(g.score, score, 'moving cloth never awards points')
  assert.equal(g.cell(30, 24), EDGE, 'first end join remains')
  assert.equal(g.cell(30, 26), EDGE, 'second end join remains')
}
console.log(
  'Quilt Quest: moving seam geometry, joined endpoints and safe needle carry',
)

{
  type ModesProbe = Probe & {
    startDaily(day: string): void
    startCampaign(): void
    quiltDone(split: boolean): void
    save: QuiltCampaignSave | undefined
    scoreBoard: string | null
    mastered: string[]
    blockTicks: number
    snapped: boolean
  }
  const day = '2026-12-08'
  assert.deepEqual(dailyQuiltPlan(day), dailyQuiltPlan(day))
  assert.notEqual(dailyQuiltPlan(day).seed, dailyQuiltPlan('2026-12-09').seed)
  assert.equal(quiltMedals(90, false, 100, 101), 7)
  assert.equal(quiltMedals(89, true, 102, 101), 0)
  const first = make(1) as ModesProbe
  const second = make(99) as ModesProbe
  first.startDaily(day)
  second.startDaily(day)
  assert.deepEqual(first.block, second.block)
  assert.deepEqual(first.tangles, second.tangles)
  assert.deepEqual(first.buttons, second.buttons)
  assert.equal(first.scoreBoard, 'quilt-quest-daily-' + day)
  assert.equal(findArcadeGame(first.scoreBoard!)?.slug, 'quilt-quest')
  assert.equal(isPlausibleScore(first.scoreBoard!, 1000), true)
  assert.equal(isPlausibleScore('quilt-quest-daily-2026-02-30', 1000), false)
  first.claimed = 95
  first.quiltDone(false)
  assert.ok(first.mastered.includes('daily-quilt'))
  assert.equal(first.save, undefined, 'daily never writes campaign checkpoint')
  for (let i = 0; i < 200 && !first.over; i++) first.update(emptyInput())
  assert.equal(first.over, true, 'one-block daily finishes')
  assert.equal(first.level, 1)
  const campaign = make(42) as ModesProbe
  campaign.startCampaign()
  campaign.claimed = 90
  campaign.blockTicks = 1
  campaign.quiltDone(false)
  assert.equal(campaign.save?.medals?.[0], 7)
  assert.ok(readQuiltCampaignSave(campaign.save))
  const resumed = create({
    rng: mulberry32(43),
    sound,
    demo: false,
    hiScore: 0,
    resume: campaign.save,
  }) as unknown as ModesProbe
  resumed.startCampaign()
  assert.equal(resumed.save?.medals?.[0], 7)
  resumed.claimed = 75
  resumed.snapped = true
  resumed.blockTicks = resumed.clockMax + 10
  resumed.quiltDone(false)
  assert.equal(
    resumed.save?.medals?.[0],
    7,
    'replay cannot remove earned medals',
  )
}
console.log(
  'Quilt Quest: deterministic Daily Quilt, ranked board, mastery and persistent medal union',
)

{
  type CoopProbe = Probe & {
    partner: {
      c: number
      r: number
      drawing: boolean
      trail: Array<{ c: number; r: number }>
    } | null
    coop: boolean
    relays: number
    mastered: string[]
    scoreBoard: string | null
    save: QuiltCampaignSave | undefined
    startCoop(): void
    snap(why: string): void
    update(input: InputFrame, players?: InputFrame[]): void
  }
  const game = create({
    rng: mulberry32(8),
    sound,
    demo: false,
    hiScore: 0,
    players: 2,
    selectScreen: true,
  }) as unknown as CoopProbe
  const choose = emptyInput()
  choose.pressed.a = true
  game.update(choose)
  assert.equal(game.coop, true)
  assert.equal(game.scoreBoard, null)
  assert.ok(game.partner)
  assert.equal(game.cell(game.partner.c, game.partner.r), EDGE)
  game.sparks = []
  game.tanglets = []
  // No loose power-up buttons: a claimed thimble would forgive the shared snap.
  game.buttons = []
  game.thimbles = 0
  game.pausePin = 2000
  for (const foe of game.tangles) place(foe, 30, 12)
  game.c = 0
  game.r = 25
  game.partner.c = COLS - 1
  game.partner.r = 25
  const right = hold('right')
  const left = hold('left')
  for (let i = 0; i < 180 && game.relays === 0; i++)
    game.update(right, [right, left])
  assert.equal(game.relays, 1, 'two real inputs join into one relay')
  assert.ok(game.claimed > 35, 'both threads together claim a real patch')
  assert.ok(game.mastered.includes('relay-stitch'))
  assert.equal(game.drawing, false)
  assert.equal(game.partner.drawing, false)
  assert.equal(game.cell(game.c, game.r), EDGE)
  assert.equal(game.cell(game.partner.c, game.partner.r), EDGE)
  assert.equal(game.save, undefined, 'co-op leaves campaign alone')
  const lives = game.lives
  game.snap('TEST SHARED LIFE')
  assert.equal(game.lives, lives - 1)
  assert.equal(
    game.cells.includes(3),
    false,
    'no orphan threads after shared snap',
  )
}
console.log(
  'Quilt Quest: two independent needles, genuine relay claim and shared life',
)

{
  type WarProbe = Probe & {
    partner: {
      c: number
      r: number
      drawing: boolean
      trail: Array<{ c: number; r: number }>
      moveTimer: number
    }
    war: boolean
    warCounts: number[]
    warOwners: Uint8Array
    warTicks: number
    warWinner: number | null
    relays: number
    scoreBoard: string | null
    mastered: string[]
    startWar(): void
    moveTangles(): void
    update(input: InputFrame, players?: InputFrame[]): void
  }
  const game = create({
    rng: mulberry32(19),
    sound,
    demo: false,
    hiScore: 0,
    players: 2,
  }) as unknown as WarProbe
  game.startWar()
  assert.ok(game.war)
  assert.equal(game.scoreBoard, null)
  game.pausePin = 10000
  for (const foe of game.tangles) place(foe, 30, 12)
  game.c = 0
  game.r = 25
  game.partner.c = COLS - 1
  game.partner.r = 25
  const right = hold('right'),
    left = hold('left')
  for (let i = 0; i < 95; i++) game.update(right, [right, left])
  assert.ok(
    game.drawing && game.partner.drawing,
    'rival contact cannot snap or relay',
  )
  assert.equal(game.relays, 0)
  assert.deepEqual(game.warCounts, [0, 0])
  const rival = game.partner.trail.slice()
  const foe = game.tangles[0]!
  place(foe, game.c - 2, game.r)
  game.moveTangles()
  assert.equal(game.drawing, false, 'tangle can snap a thread')
  assert.deepEqual(
    game.partner.trail,
    rival,
    'only touched needle loses its thread',
  )
  assert.equal(game.lives, 3)
  // Restart and claim a real horizontal patch with P1 while P2 rests.
  game.startWar()
  game.pausePin = 10000
  for (const foe of game.tangles) place(foe, 30, 12)
  game.c = 0
  game.r = 25
  for (let i = 0; i < 160 && !game.warCounts[0]; i++)
    game.update(right, [right, emptyInput()])
  assert.ok(game.warCounts[0]! > 0)
  assert.equal(game.warCounts[1], 0)
  assert.ok(game.warOwners.includes(1))
  game.warTicks = 1
  game.update(emptyInput())
  assert.equal(game.warWinner, 1)
  assert.ok(game.mastered.includes('quilt-war'))
  assert.equal(game.scoreBoard, null)
  for (let i = 0; i < 200 && !game.over; i++) game.update(emptyInput())
  assert.equal(game.over, true)
}
console.log(
  'Quilt Quest: competitive cloth ownership, contact immunity, tangle-only rival snap and timed winner',
)
