import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  CREW_REVIEW_RECEIPTS,
  makeCrewArtReview,
} from '../everyVillainTactics/crewArtReview'
import { IDENTITY_ARCS } from '../cometAcademy/identityArcs'
import { EVERY_VILLAIN_TACTICS } from '../playbookKit/games/everyVillainTactics'
import { auditPlaybookKit } from '../playbookKit/budget'
import {
  availableMove,
  endTurn,
  fireSelected,
  lineClear,
  moveSelected,
  previewShot,
  rivalAttackDestination,
  rivalRetreatDestination,
  terrainAt,
  trainingState,
  walkDistance,
} from '../everyVillainTactics/training'

const specReport = auditPlaybookKit(EVERY_VILLAIN_TACTICS)
assert.ok(specReport.ok, JSON.stringify(specReport.issues))
assert.equal(EVERY_VILLAIN_TACTICS.tier, 'vignette')
assert.equal(
  IDENTITY_ARCS.length,
  48,
  'playable roster must use the canonical 48',
)
assert.equal(new Set(IDENTITY_ARCS.map((c) => c.hero.alias)).size, 48)
assert.ok(
  EVERY_VILLAIN_TACTICS.keyArt.src?.includes(
    '/comet-city-academy/front/splash.webp',
  ),
)

const initial = trainingState(41)
assert.equal(initial.units.length, 6)
assert.ok(
  initial.units.every((u) =>
    IDENTITY_ARCS.some((arc) => arc.signature === u.identity),
  ),
)
assert.equal(terrainAt({ x: 3, y: 1 }), 'wall')
assert.equal(terrainAt({ x: 2, y: 4 }), 'cover')
assert.equal(
  lineClear({ x: 1, y: 1 }, { x: 5, y: 1 }),
  false,
  'solid wall must break LOS',
)
assert.equal(lineClear({ x: 3, y: 4 }, { x: 7, y: 4 }), true)
assert.equal(walkDistance(initial, { x: 0, y: 4 }, { x: 3, y: 1 }), Infinity)
assert.equal(availableMove(initial, { x: 2, y: 4 }), true)
assert.equal(availableMove(initial, { x: 8, y: 2 }), false)
assert.equal(
  availableMove(initial, { x: 0, y: 2 }),
  false,
  'occupied tile cannot be entered',
)

const before = initial.units[0]!
assert.ok(moveSelected(initial, { x: 2, y: 4 }))
assert.equal(before.x, 2)
assert.ok(before.moved)
assert.equal(
  moveSelected(initial, { x: 3, y: 4 }),
  false,
  'one movement per turn',
)
const pip = initial.units.find((u) => u.id === 'pip')!
assert.equal(
  previewShot(before, pip).hit,
  0,
  'out of LOS or range must be zero',
)
const remy = initial.units.find((u) => u.id === 'remy')!
const preview = previewShot(before, remy)
assert.ok(preview.clear)
assert.ok(preview.hit > 0 && preview.hit < 100)
assert.equal(preview.hit, 64, '85 base, minus 21 over two tiles')
assert.ok(fireSelected(initial, remy))
assert.ok(before.fired)
assert.equal(fireSelected(initial, remy), false, 'one attack per turn')

const same = trainingState(41)
moveSelected(same, { x: 2, y: 4 })
fireSelected(
  same,
  same.units.find((u) => u.id === 'remy')!,
)
assert.deepEqual(
  same.units,
  initial.units,
  'same seed and inputs resolve to same hit',
)
assert.equal(same.seed, initial.seed)
// Percentage previews must actually resolve as probabilities, not near-zero chances.
let realized = 0
for (let seed = 1; seed <= 500; seed++) {
  const sample = trainingState(seed)
  moveSelected(sample, { x: 2, y: 4 })
  const target = sample.units.find((unit) => unit.id === 'remy')!
  const healthBefore = target.hp
  fireSelected(sample, target)
  if (target.hp < healthBefore) realized++
}
assert.ok(
  realized >= 250 && realized <= 380,
  `64% displayed hit odds should produce roughly 320 hits across 500 seeds, got ${realized}`,
)

const oldTurn = initial.turn
endTurn(initial)
assert.equal(initial.turn, oldTurn + 1)
assert.equal(before.fired, false)
assert.equal(before.moved, false)
assert.ok(initial.events.length <= 6)

// Directional cover, not merely a cover-shaped tile, must drive retreat.
const retreatScenario = (seed: number) => {
  const run = trainingState(seed)
  const squad = run.units.find((unit) => unit.team === 'squad')!
  const rival = run.units.find((unit) => unit.team === 'rival')!
  Object.assign(squad, {
    x: 0,
    y: 0,
    aim: 85,
    weapon: 'mid',
    reach: 0,
    statuses: [],
    overwatch: false,
  })
  Object.assign(rival, {
    x: 2,
    y: 0,
    hp: 1,
    maxHp: 4,
    ap: 2,
    mobility: 3,
    defense: 0,
    statuses: [],
    moved: false,
    fired: false,
  })
  run.units = [squad, rival]
  run.map = {
    width: 6,
    height: 1,
    tiles: { '4,0': { elevation: 0, cover: { west: 'full' } } },
  }
  return { run, squad, rival }
}
for (const seed of [1, 41, 219, 997]) {
  const { run, rival } = retreatScenario(seed)
  const before = JSON.stringify(run)
  assert.deepEqual(rivalRetreatDestination(run, rival), {
    x: 4,
    y: 0,
    steps: 2,
    cost: 1,
  })
  assert.equal(JSON.stringify(run), before, 'planning must not consume RNG')
  endTurn(run)
  assert.equal(rival.x, 4)
  assert.equal(rival.y, 0)
  assert.equal(rival.hp, 1)
  assert.equal(rival.ap, 0)
  assert.ok(rival.statuses.includes('guarded'))
  assert.ok(run.events.some((line) => line.includes('falls back')))
}
const healthyRival = retreatScenario(41)
healthyRival.rival.hp = 2
assert.equal(
  rivalRetreatDestination(healthyRival.run, healthyRival.rival),
  null,
)
const oneHitRival = retreatScenario(41)
oneHitRival.rival.maxHp = 1
assert.equal(rivalRetreatDestination(oneHitRival.run, oneHitRival.rival), null)
const wrongFacing = retreatScenario(41)
wrongFacing.run.map.tiles = {
  '4,0': { elevation: 0, cover: { east: 'full' } },
}
assert.equal(rivalRetreatDestination(wrongFacing.run, wrongFacing.rival), null)
const noMovement = retreatScenario(41)
noMovement.rival.moved = true
assert.equal(rivalRetreatDestination(noMovement.run, noMovement.rival), null)
const burningCover = retreatScenario(41)
burningCover.run.field = {
  props: [],
  fire: [{ x: 4, y: 0 }],
  fireNext: null,
  collapsed: [],
  reinforced: [],
  sealed: [],
  held: 0,
}
assert.equal(
  rivalRetreatDestination(burningCover.run, burningCover.rival),
  null,
)

// At one HP, a move into partial cover can still be worse than staying
// put when that move triggers an immediate overwatch shot.
const watchedRetreat = retreatScenario(41)
watchedRetreat.run.map.tiles = {
  '4,0': { elevation: 0, cover: { west: 'half' } },
}
assert.deepEqual(
  rivalRetreatDestination(watchedRetreat.run, watchedRetreat.rival),
  { x: 4, y: 0, steps: 2, cost: 1 },
)
watchedRetreat.squad.overwatch = true
const watchedBefore = JSON.stringify(watchedRetreat.run)
assert.equal(
  rivalRetreatDestination(watchedRetreat.run, watchedRetreat.rival),
  null,
  'a wounded rival must account for immediate overwatch',
)
assert.equal(JSON.stringify(watchedRetreat.run), watchedBefore)
watchedRetreat.run.map.tiles = {
  '4,0': { elevation: 0, cover: { west: 'full' } },
}
assert.deepEqual(
  rivalRetreatDestination(watchedRetreat.run, watchedRetreat.rival),
  { x: 4, y: 0, steps: 2, cost: 1 },
  'strong cover can still justify the reaction risk',
)

// A flanker must use the same directional hit calculation as the player.
const flankScenario = (seed: number) => {
  const scenario = retreatScenario(seed)
  const { run, rival, squad } = scenario
  Object.assign(rival, {
    x: 2,
    y: 1,
    hp: 4,
    aim: 85,
    weapon: 'mid',
    reach: 0,
    power: undefined,
    role: undefined,
  })
  Object.assign(squad, { x: 4, y: 1, defense: 0, hp: 4, maxHp: 4 })
  run.map = {
    width: 6,
    height: 3,
    tiles: { '4,1': { elevation: 0, cover: { west: 'full' } } },
  }
  return scenario
}
for (const seed of [1, 41, 219, 997]) {
  const { run, rival, squad } = flankScenario(seed)
  const before = JSON.stringify(run)
  const destination = rivalAttackDestination(run, rival)
  assert.ok(destination)
  assert.equal(destination.cost, 1)
  assert.equal(destination.x, 4)
  assert.equal(destination.y, 0)
  assert.equal(JSON.stringify(run), before, 'flank planning must be pure')
  endTurn(run)
  assert.deepEqual({ x: rival.x, y: rival.y }, { x: 4, y: 0 })
  assert.equal(rival.ap, 0)
  assert.ok(rival.fired)
  assert.ok(run.impact?.target === squad.id)
}
const burningFlank = flankScenario(41)
burningFlank.run.field = {
  props: [],
  fire: [{ x: 4, y: 0 }],
  fireNext: null,
  collapsed: [],
  reinforced: [],
  sealed: [],
  held: 0,
}
assert.deepEqual(rivalAttackDestination(burningFlank.run, burningFlank.rival), {
  x: 4,
  y: 2,
  steps: 3,
  cost: 1,
})
const noAttackAP = flankScenario(41)
noAttackAP.rival.ap = 1
assert.equal(rivalAttackDestination(noAttackAP.run, noAttackAP.rival), null)
const alreadyFired = flankScenario(41)
alreadyFired.rival.fired = true
assert.equal(rivalAttackDestination(alreadyFired.run, alreadyFired.rival), null)

const page = readFileSync(
  new URL('../../pages/admin/every-villain-tactics.vue', import.meta.url),
  'utf8',
)
const tab = readFileSync(
  new URL(
    '../../content/channels/admin/every-villain-tactics.md',
    import.meta.url,
  ),
  'utf8',
)
assert.match(page, /PlaybookKitShell/)
assert.match(page, /data-testid="tactics-odds"/)
assert.match(page, /store\.hover\(cell\)/)
assert.match(page, /store\.rosterOpen/)
const pageBar = page.match(/<template #bar-actions>[\s\S]*?<\/template>/)?.[0]
assert.ok(
  pageBar,
  "tactics header fills the kit shell's slot in the shared console system bar",
)
assert.match(pageBar, /data-testid="tactics-header"/)
assert.doesNotMatch(
  page,
  /<header-page-bar/,
  'one system bar: the kit shell owns it, the page only fills its slot',
)
const kitShell = readFileSync(
  new URL(
    '../../components/playbook-kit/playbook-kit-shell.vue',
    import.meta.url,
  ),
  'utf8',
)
assert.match(
  kitShell,
  /<header-page-bar (?:v-else )?:console-theme="spec\.theme \?\? 'forge'">[\s\S]*?<slot name="bar-actions" \/>[\s\S]*?<\/header-page-bar>/,
  'the shell renders its bar-actions slot inside the shared console system bar',
)
for (const testId of [
  'tactics-open-menu',
  'tactics-exit-playtest',
  'tactics-open-studio',
]) {
  assert.match(pageBar, new RegExp(`data-testid="${testId}"`))
}
assert.match(pageBar, /store\.rosterOpen = !store\.rosterOpen/)
assert.doesNotMatch(page, /class="evt-hud"/)
assert.match(page, /@media \(prefers-reduced-motion: reduce\)/)
assert.match(page, /data-testid="tactics-post-battle"/)
assert.match(page, /data-testid="tactics-next-battle"/)
assert.match(page, /@click="store\.openScreen\('oneshot'\)"/)
assert.match(page, /data-testid="tactics-retry-battle"/)
assert.match(page, /v-if="store\.state\.phase === 'active'"/)
assert.doesNotMatch(page, /class="evt-missions"/)
assert.doesNotMatch(page, /ROOFTOP SIMULATION/)
assert.match(page, /class="evt-cover-edge"/)
assert.match(page, /data-testid="tactics-flat-map"/)
assert.match(page, /:data-ground="groundAt\(cell\)"/)
assert.match(page, /data-testid="tactics-map-legend"/)
assert.match(page, /class="evt-save-drawer"/)
assert.match(page, /\.evt-tile\[data-ground='lawn'\]/)
assert.match(page, /\.evt-tile\[data-ground='lab'\]/)
assert.doesNotMatch(page, /transform:\s*perspective\(1100px\) rotateX/)
assert.match(page, /data-terrain="store\.tileInfoAt\(cell\)"/)
assert.match(page, /class="evt-unit-art"/)
assert.match(page, /class="evt-squad-art"/)
assert.match(page, /v-if="!unitPortrait\(displayUnitAt/)
assert.match(page, /districts\/training-arena/)
assert.match(tab, /^requiredRole: ADMIN$/m)
assert.match(tab, /^route: \/admin\/every-villain-tactics$/m)
console.log(
  'Every Villain Tactics: 48 roster identities, First Bell combat and console contracts verified.',
)

// Curator handoff must bind the exact private source receipt and require
// an authenticated, successfully decoded image and written visual rationale.
assert.equal(CREW_REVIEW_RECEIPTS.length, 24)
assert.equal(new Set(CREW_REVIEW_RECEIPTS.map((r) => r.imageId)).size, 24)
const crewReviewTime = '2026-11-24T03:04:00Z'
for (const receipt of CREW_REVIEW_RECEIPTS) {
  const rationale = 'Canon, anatomy and composition reviewed.'
  assert.equal(
    makeCrewArtReview(
      receipt,
      'approved',
      rationale,
      false,
      true,
      crewReviewTime,
    ),
    null,
  )
  assert.equal(
    makeCrewArtReview(
      receipt,
      'approved',
      rationale,
      true,
      false,
      crewReviewTime,
    ),
    null,
  )
  assert.equal(
    makeCrewArtReview(receipt, 'approved', '  ', true, true, crewReviewTime),
    null,
  )
  assert.equal(
    makeCrewArtReview(
      { ...receipt, imageId: 1 },
      'approved',
      rationale,
      true,
      true,
      crewReviewTime,
    ),
    null,
  )
  for (const decision of ['approved', 'rejected'] as const) {
    const result = makeCrewArtReview(
      receipt,
      decision,
      rationale,
      true,
      true,
      crewReviewTime,
    )
    assert.deepEqual(result, {
      asset: receipt.artKey,
      artJobId: receipt.jobId,
      artImageId: receipt.imageId,
      decision,
      note: rationale,
      reviewedAt: crewReviewTime,
      source: 'browser-local-art-qa',
      productionApproved: false,
    })
  }
}
const crewReviewAtlas = readFileSync(
  new URL('../../components/admin/capes-cast-atlas.vue', import.meta.url),
  'utf8',
)
assert.match(crewReviewAtlas, /data-testid="capes-crew-export-qa"/)
assert.match(crewReviewAtlas, /crewProofStatus\(beat\) === 'loaded'/)
assert.match(crewReviewAtlas, /makeCrewArtReview\(/)
assert.match(crewReviewAtlas, /crewReviews\.value = \{\}/)
