import assert from 'node:assert/strict'
import { IDENTITY_ARCS, fieldFor } from '../cometAcademy/identityArcs'
import { campaignStagesFor } from '../cometAcademy/identityCampaignStages'
import { newTacticalInterlude } from '../cometAcademy/tacticalInterlude'
import { restoreAcademy, startFullAcademy } from '../cometAcademy/rules'
import {
  signatureCounterPoint,
  signatureThreatCells,
  signatureThreatFor,
} from '../everyVillainTactics/signatureLieutenant'
import {
  counterSignatureLieutenant,
  signatureCounterTarget,
  endTurn,
  fireSelected,
  trainingState,
} from '../everyVillainTactics/training'
import {
  chanceFrom,
  nextRoll,
  type TacticalMap,
} from '../everyVillainTactics/combat'
import { rivalArenaFor } from '../cometAcademy/rivalArenas'
import {
  cloneLieutenantLair,
  clonePreset,
  stageProblems,
} from '../everyVillainTactics/studio'
import { createSave, loadSave } from '../everyVillainTactics/saves'
import { createStory } from '../everyVillainTactics/firstBellStory'
import {
  paintedLieutenantArtId,
  paintedCrewArtId,
} from '../everyVillainTactics/revealArt'

const cleanMap: TacticalMap = { width: 9, height: 6, tiles: {} }
const center = { x: 4, y: 3 }
const shapes = new Set<string>()
const anchors = new Set<string>()
const affinityShapes = new Map<string, string>()
const originAnchors = new Map<string, string>()

assert.equal(IDENTITY_ARCS.length, 48)
for (const person of IDENTITY_ARCS) {
  const signature = person.signature
  const [origin, affinity] = signature.split('-')
  const threat = signatureThreatFor(signature)
  const authored = campaignStagesFor(signature)
  assert.equal(threat.name, authored.lieutenant.name)
  assert.equal(threat.power, authored.lieutenant.power)
  assert.equal(threat.counter, authored.lieutenant.counter)

  const cells = signatureThreatCells(cleanMap, signature, center)
  const shape = cells.map((c) => c.x + ':' + c.y).join('|')
  assert.ok(cells.some((p) => p.x === center.x && p.y === center.y))
  assert.ok(cells.length > 1 && cells.length < 54)
  shapes.add(shape)
  assert.equal(
    affinityShapes.get(affinity!) ?? shape,
    shape,
    'each affinity controls a consistent physical attack footprint',
  )
  affinityShapes.set(affinity!, shape)

  const anchor = signatureCounterPoint(cleanMap, signature, center)
  assert.ok(anchor.x >= 0 && anchor.x < 9 && anchor.y >= 0 && anchor.y < 6)
  anchors.add(anchor.x + ':' + anchor.y)
  assert.equal(
    originAnchors.get(origin!) ?? anchor.x + ':' + anchor.y,
    anchor.x + ':' + anchor.y,
    'each origin has a consistent interrupt station',
  )
  originAnchors.set(origin!, anchor.x + ':' + anchor.y)

  const stage = rivalArenaFor(signature).stage
  const fight = trainingState(424242, stage)
  const lead = fight.units.find((u) => u.id === 'backdraft')!
  const boss = fight.units.find((u) => u.id === 'vee')!
  boss.lieutenantName = authored.lieutenant.name
  boss.signatureBoss = signature
  boss.signatureTarget = null
  boss.signatureCounter = null
  boss.signatureChargeHp = 4
  boss.signatureCooldown = false
  boss.hp = 4
  boss.maxHp = 4
  fight.units = [lead, boss]
  assert.equal(fight.phase, 'active')
  endTurn(fight)
  assert.ok(boss.signatureTarget, signature + ': boss must announce its target')
  assert.ok(
    boss.signatureCounter,
    signature + ': boss must announce its counter',
  )
  assert.match(fight.events[0]!, /Round 2/)
  const announced = boss.signatureTarget as { x: number; y: number } | null
  assert.ok(announced)
  const threatened = signatureThreatCells(fight.map, signature, announced)
  assert.ok(threatened.some((p) => p.x === lead.x && p.y === lead.y))
  const hp = lead.hp
  endTurn(fight)
  assert.equal(
    lead.hp,
    hp - 1,
    signature + ': telegraph and actual attack disagree',
  )
  assert.equal(boss.signatureTarget, null)
  assert.equal(boss.signatureCounter, null)

  const disrupted = trainingState(424242, stage)
  const ally = disrupted.units.find((u) => u.id === 'backdraft')!
  const adversary = disrupted.units.find((u) => u.id === 'vee')!
  Object.assign(adversary, {
    lieutenantName: authored.lieutenant.name,
    signatureBoss: signature,
    signatureTarget: null,
    signatureCounter: null,
    signatureChargeHp: 4,
    signatureCooldown: false,
    hp: 4,
    maxHp: 4,
  })
  disrupted.units = [ally, adversary]
  assert.equal(
    counterSignatureLieutenant(disrupted),
    false,
    'counter needs a warning',
  )
  endTurn(disrupted)
  ally.x = adversary.signatureCounter!.x
  ally.y = adversary.signatureCounter!.y
  ally.ap = 2
  assert.equal(
    counterSignatureLieutenant(disrupted),
    true,
    signature + ': interrupt unreachable',
  )
  assert.equal(ally.ap, 1, 'counter spends exactly one AP')
  assert.equal(adversary.signatureTarget, null)
  assert.equal(adversary.signatureCooldown, true)
  assert.equal(
    counterSignatureLieutenant(disrupted),
    false,
    'no repeated free interruption',
  )
  const safeHp = ally.hp
  endTurn(disrupted)
  assert.equal(ally.hp, safeHp, 'disrupted boss must skip its attack')
  assert.equal(adversary.signatureCooldown, false)
}
assert.equal(
  shapes.size,
  8,
  'all eight signature attack shapes must be mechanically distinct',
)
assert.equal(
  anchors.size,
  6,
  'all six origin counters must have different physical stations',
)

const lieutenantPortraits = new Set<number>()

// Standalone challenges must spawn the actual named opponent without
// patching unit stats or replacing the canonical one-hit crew.
for (const identity of IDENTITY_ARCS) {
  const signature = identity.signature
  const stage = cloneLieutenantLair('lair-' + signature)!
  assert.ok(stage)
  assert.deepEqual(stageProblems(stage), [], signature)
  assert.deepEqual(stage.victory, { kind: 'defeat-boss', unit: 'pip' })
  assert.equal(clonePreset(stage.id).lieutenantChallenge, undefined)
  for (const perspective of ['hero', 'villain'] as const) {
    const lead = perspective === 'hero' ? 'accident-air' : 'magic-fire'
    const battle = trainingState(31, stage, { lead })
    const boss = battle.units.find((unit) => unit.signatureBoss)!
    assert.equal(boss.signatureBoss, signature)
    assert.equal(
      boss.lieutenantName,
      campaignStagesFor(signature).lieutenant.name,
    )
    assert.equal(boss.hp, 4)
    assert.equal(boss.maxHp, 4)
    const portrait = paintedLieutenantArtId(boss)
    assert.ok(portrait, signature)
    lieutenantPortraits.add(portrait)
    assert.equal(paintedCrewArtId(boss), null)
    for (const unit of battle.units.filter((unit) => unit.id !== boss.id))
      assert.equal(paintedLieutenantArtId(unit), null)
    assert.equal(
      battle.units.filter((unit) => unit.team === 'rival' && unit.maxHp === 1)
        .length,
      2,
    )
    assert.equal(signatureCounterTarget(battle), null)
    endTurn(battle)
    assert.ok(boss.signatureTarget, signature + ': real warning')
    assert.ok(boss.signatureCounter, signature + ': real counter')
    const saved = createSave({
      slot: 'auto',
      perspective,
      leadSignature: lead,
      stage,
      state: battle,
      story: { ...createStory(), current: null },
    })
    const loaded = loadSave(JSON.stringify(saved))
    assert.ok(loaded.ok, signature + ': ' + (loaded.ok ? '' : loaded.reason))
    assert.deepEqual(loaded.save.state, battle)
    const forged = JSON.parse(JSON.stringify(saved))
    forged.state.units.find(
      (unit: { id: string }) => unit.id === boss.id,
    ).maxHp = 1
    assert.equal(loadSave(JSON.stringify(forged)).ok, false)
  }
}

assert.equal(lieutenantPortraits.size, 48)

const stalled = trainingState(44)
stalled.units = stalled.units.filter((u) => u.team === 'squad')
stalled.units[0]!.ap = 0
const oldRound = stalled.turn
endTurn(stalled)
assert.equal(
  stalled.turn,
  oldRound + 1,
  'empty battleground must advance the round',
)
assert.equal(
  stalled.units[0]!.ap,
  2,
  'last objective remains completable after rivals fall',
)

const interruption = trainingState(73)
const shooter = interruption.units[0]!
const target = interruption.units[4]!
shooter.x = 5
shooter.y = 3
target.x = 6
target.y = 3
target.hp = 4
target.maxHp = 4
target.lieutenantName = campaignStagesFor('tech-fire').lieutenant.name
target.signatureBoss = 'tech-fire'
target.signatureTarget = { x: shooter.x, y: shooter.y }
target.signatureCounter = { x: 5, y: 4 }
target.signatureChargeHp = 4
target.signatureCooldown = false
interruption.units = [shooter, target]
const odds = chanceFrom(interruption.map, shooter, target).hit
assert.ok(odds > 0)
const seed = Array.from({ length: 1000 }, (_, i) => i + 1).find((value) => {
  const testSeed = { seed: value }
  return nextRoll(testSeed) < odds * 100
})
assert.ok(seed, 'deterministic direct-hit test must have a valid RNG seed')
interruption.seed = seed!
assert.equal(fireSelected(interruption, target), true)
assert.equal(target.hp, 2)
assert.equal(
  target.signatureTarget,
  null,
  'normal successful fire interrupts signature warning',
)
assert.equal(target.signatureCooldown, true)
endTurn(interruption)
assert.equal(
  target.signatureCooldown,
  false,
  'boss spends next phase recovering',
)

const base = startFullAcademy(fieldFor('accident-fire'), 4321, 'accident-fire')
const late = {
  ...base,
  phase: 'dispatch' as const,
  day: 23,
  playerCaseId: 'city-finale-night',
  opponentSignature: 'tech-air' as const,
}
const battle = newTacticalInterlude(late)!
const boss = battle.state.units.find((unit) => unit.signatureBoss)!
assert.equal(boss.signatureBoss, late.opponentSignature)
assert.equal(
  boss.lieutenantName,
  campaignStagesFor(late.opponentSignature).lieutenant.name,
)
assert.equal(
  boss.seismicTarget,
  undefined,
  'signature boss must not reuse quarry seismic AI',
)
assert.equal(boss.maxHp, 4)
assert.ok(battle.arena?.kind === 'lair')
const suspicious = JSON.parse(
  JSON.stringify({ ...late, tacticalBattle: battle }),
)
suspicious.tacticalBattle.state.units.find(
  (u: { id: string }) => u.id === boss.id,
).signatureTarget = { x: -8, y: 99 }
assert.equal(
  restoreAcademy(suspicious),
  null,
  'cannot restore an out-of-board boss warning',
)
const fakeSignature = JSON.parse(
  JSON.stringify({ ...late, tacticalBattle: battle }),
)
fakeSignature.tacticalBattle.state.units.find(
  (u: { id: string }) => u.id === boss.id,
).signatureBoss = 'fabricated-signature'
assert.equal(
  restoreAcademy(fakeSignature),
  null,
  'unknown bosses must fail validation safely',
)

console.log(
  'Prom lieutenant tactics: 48 canonical profiles, 8 real footprints, 6 counter stations, telegraph/attack parity, interruption AP, late story boss and save protection.',
)
