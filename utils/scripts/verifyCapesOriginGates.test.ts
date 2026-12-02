// Starter roster and origin unlock gates shared by Prom of Doom and Every
// Villain Tactics: utils/cometAcademy/originGates.ts.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { yearbookFacts } from '../cometAcademy/achievements'
import {
  ORIGIN_GATES,
  ORIGIN_GATES_KEY,
  STARTER_ORIGIN,
  applyPromFacts,
  applyTacticsFacts,
  emptyOriginGates,
  grantVeteranOrigins,
  loadOriginGates,
  lockedOriginMessage,
  markOriginsSeen,
  mergeOriginGates,
  newOrigins,
  openOrigins,
  originGateHint,
  originOpen,
  originUnlockNotice,
  readOriginGates,
  saveOriginGates,
  signatureOpen,
  type PromGateFacts,
} from '../cometAcademy/originGates'
import { finishAcademy, startFullAcademy } from '../cometAcademy/rules'
import { POWER_ORIGINS, SIGNATURE_POWERS } from '../cometAcademy/specialPowers'
import { createStory } from '../everyVillainTactics/firstBellStory'
import { ORIGIN_STAGE_LEADS } from '../everyVillainTactics/frontMenu'
import {
  gateFactsFromCrossfire,
  gateFactsFromResults,
  gateFactsFromSaves,
  playedLeads,
} from '../everyVillainTactics/originGateFacts'
import { createSave } from '../everyVillainTactics/saves'
import { scoreFromSave } from '../everyVillainTactics/scores'
import { clonePreset } from '../everyVillainTactics/studio'
import { trainingState } from '../everyVillainTactics/training'

const NOW = 1_800_000_000_000
const NO_PROM: PromGateFacts = {
  mantles: 0,
  graduations: 0,
  endings: 0,
  dossiers: 0,
}

// --- A new player: the eight Freak Accident identities and nothing else.
const fresh = emptyOriginGates()
assert.equal(STARTER_ORIGIN, 'accident')
assert.equal(POWER_ORIGINS[0]!.id, STARTER_ORIGIN, 'the starter leads the row')
assert.deepEqual(openOrigins(fresh), ['accident'])
const startable = SIGNATURE_POWERS.filter((power) =>
  signatureOpen(fresh, power.id),
)
assert.equal(startable.length, 8)
assert.ok(startable.every((power) => power.origin === 'accident'))
assert.equal(signatureOpen(fresh, 'psychic-social'), false)
assert.equal(
  signatureOpen(fresh, 'zuzu-guest'),
  true,
  'guests and anything outside the 48 are never gated',
)

// --- Every other origin has one deed per game, and says so on its card.
assert.deepEqual(
  ORIGIN_GATES.map((gate) => gate.origin),
  POWER_ORIGINS.slice(1).map((origin) => origin.id),
  'one gate per locked origin, in picker order',
)
const deedIds = ORIGIN_GATES.flatMap((gate) => [gate.prom.id, gate.tactics.id])
assert.equal(new Set(deedIds).size, 10, 'ten distinct deeds')
for (const gate of ORIGIN_GATES) {
  const hint = originGateHint(gate.origin)
  assert.ok(hint.includes(gate.prom.label) && hint.includes(gate.tactics.label))
  assert.match(hint, /^To unlock: .+, or .+\.$/)
  assert.equal(gate.prom.met(NO_PROM), false, gate.origin + ' starts locked')
  assert.equal(gate.tactics.met(fresh.tactics), false)
}
assert.equal(originGateHint('accident'), '')
assert.match(
  lockedOriginMessage('tech-fire'),
  /^Tech is still locked\. To unlock:/,
)

// --- Prom of Doom deeds, in the order a player meets them.
const ledger = applyPromFacts(fresh, NO_PROM, NOW).ledger
assert.equal(ledger, fresh, 'nothing earned changes nothing')
let step = applyPromFacts(ledger, { ...NO_PROM, mantles: 1 }, NOW)
assert.deepEqual(step.granted, ['mutant'])
assert.equal(step.ledger.unlocked.mutant!.by, 'prom-mantle')
assert.equal(
  step.ledger.unlocked.mutant!.seen,
  false,
  'an earned origin is NEW',
)
step = applyPromFacts(
  step.ledger,
  { mantles: 1, graduations: 1, endings: 1, dossiers: 1 },
  NOW + 1,
)
assert.deepEqual(
  step.granted,
  ['tech', 'magic'],
  'a first full term opens two more',
)
assert.deepEqual(openOrigins(step.ledger), [
  'accident',
  'mutant',
  'tech',
  'magic',
])
assert.equal(
  applyPromFacts(
    step.ledger,
    { mantles: 1, graduations: 1, endings: 1, dossiers: 1 },
    NOW + 2,
  ).ledger,
  step.ledger,
  'the same facts never re-grant',
)
step = applyPromFacts(
  step.ledger,
  { mantles: 2, graduations: 3, endings: 2, dossiers: 2 },
  NOW + 3,
)
assert.deepEqual(step.granted, ['alien', 'psychic'])
assert.equal(openOrigins(step.ledger).length, 6)
assert.equal(
  SIGNATURE_POWERS.filter((power) => signatureOpen(step.ledger, power.id))
    .length,
  48,
  'the whole roster is reachable through Prom alone',
)

// --- A real finished term proves a graduation through the Yearbook.
const run = finishAcademy(
  {
    ...startFullAcademy('biotech', 76_243, 'accident-fire', 'shelter'),
    day: 30,
    phase: 'finale',
  },
  'protect',
)
assert.equal(run.phase, 'ending')
const facts = yearbookFacts(
  { 'accident-fire': { forms: [], endings: [run.ending!] } },
  [],
)
const graduated = applyPromFacts(
  fresh,
  {
    mantles: facts.forms,
    graduations: facts.graduatedAs,
    endings: facts.endings,
    dossiers: facts.dossiers,
  },
  NOW,
)
assert.deepEqual(graduated.granted, ['tech'])

// --- Tactics deeds: sets, so the same save read twice counts once.
let tactics = applyTacticsFacts(fresh, { winners: ['accident-fire'] }, NOW)
assert.deepEqual(tactics.granted, ['mutant'])
assert.equal(tactics.ledger.unlocked.mutant!.by, 'tactics-first-win')
const again = applyTacticsFacts(
  tactics.ledger,
  { winners: ['accident-fire'] },
  NOW + 1,
)
assert.equal(again.ledger, tactics.ledger, 'idempotent on replay')
tactics = applyTacticsFacts(
  tactics.ledger,
  {
    originBattles: ['last-order'],
    storyLeads: ['accident-fire'],
    crossfireLeads: ['accident-fire'],
  },
  NOW + 2,
)
assert.deepEqual(tactics.granted, ['tech', 'magic', 'alien'])
tactics = applyTacticsFacts(
  tactics.ledger,
  { winners: ['accident-air', 'mutant-fire'] },
  NOW + 3,
)
assert.deepEqual(tactics.granted, ['psychic'], 'three different winning leads')
assert.equal(openOrigins(tactics.ledger).length, 6)

// --- Real saves: a won one-shot is a win; a won origin battle also counts as one.
const picnic = clonePreset('picnic-plaza')
const active = trainingState(0x5a55, picnic, { lead: 'accident-fire' })
const story = { ...createStory(), current: null }
const base = {
  slot: 'auto' as const,
  perspective: 'hero' as const,
  leadSignature: 'accident-fire' as const,
  story,
  savedAt: '2026-12-01T20:00:00.000Z',
}
const unfinished = createSave({ ...base, stage: picnic, state: active })
assert.deepEqual(
  gateFactsFromSaves([unfinished]).winners,
  [],
  'no win mid-battle',
)
const won = createSave({
  ...base,
  stage: picnic,
  state: { ...active, phase: 'victory' },
})
assert.equal(scoreFromSave(won)!.outcome, 'victory')
assert.deepEqual(gateFactsFromSaves([won, won]), {
  winners: ['accident-fire'],
  originBattles: [],
  storyLeads: [],
  crossfireLeads: [],
})
assert.equal(ORIGIN_STAGE_LEADS['last-order'], 'accident-fire')
const origin = clonePreset('last-order')
const originWon = createSave({
  ...base,
  stage: origin,
  state: {
    ...trainingState(0x5a55, origin, { lead: 'accident-fire' }),
    phase: 'victory',
  },
})
assert.deepEqual(gateFactsFromSaves([originWon]).originBattles, ['last-order'])
const lost = createSave({
  ...base,
  stage: picnic,
  state: { ...active, phase: 'defeat' },
})
assert.deepEqual(
  gateFactsFromSaves([lost]).winners,
  [],
  'a defeat proves nothing',
)

// --- Play from before the gate existed still counts.
assert.deepEqual(
  gateFactsFromResults([
    { ...scoreFromSave(won)!, lead: 'magic-air', mode: 'story' },
    { ...scoreFromSave(won)!, lead: 'tech-fire', outcome: 'defeat' },
  ]),
  { winners: ['magic-air'], storyLeads: ['magic-air'] },
)
assert.deepEqual(gateFactsFromCrossfire(null), {})
assert.deepEqual(
  playedLeads([won], [{ ...scoreFromSave(won)!, lead: 'alien-water' }], null),
  ['accident-fire', 'alien-water'],
)
const veteran = grantVeteranOrigins(fresh, ['alien-water', 'nobody'], NOW)
assert.deepEqual(veteran.granted, ['alien'])
assert.equal(veteran.ledger.unlocked.alien!.by, 'veteran')
assert.deepEqual(
  newOrigins(veteran.ledger),
  [],
  'kept origins are not announced',
)
assert.equal(grantVeteranOrigins(fresh, ['accident-fire'], NOW).ledger, fresh)

// --- NEW badges clear once looked at.
assert.deepEqual(newOrigins(step.ledger).length, 5)
const seen = markOriginsSeen(step.ledger, ['mutant'])
assert.equal(seen.unlocked.mutant!.seen, true)
assert.equal(newOrigins(seen).length, 4)
assert.equal(markOriginsSeen(seen, ['mutant']), seen, 'no change, same object')
assert.deepEqual(newOrigins(markOriginsSeen(seen)), [])
assert.equal(
  originUnlockNotice(['mutant']),
  'Origin unlocked: Mutant. 8 more identities are ready for your next start.',
)
assert.match(originUnlockNotice(['tech', 'magic']), /Tech and Magic\. 16 more/)
assert.equal(originUnlockNotice([]), '')

// --- The playtest override opens everything for admins only.
const override = { ...fresh, fullRoster: true }
assert.equal(originOpen(override, 'psychic'), false)
assert.equal(originOpen(override, 'psychic', { admin: false }), false)
assert.equal(originOpen(override, 'psychic', { admin: true }), true)
assert.equal(openOrigins(override, { admin: true }).length, 6)
assert.equal(originOpen(fresh, 'psychic', { admin: true }), false)

// --- Stored data is sanitized; nothing can unlock by malformed input.
assert.deepEqual(readOriginGates(null), fresh)
assert.deepEqual(readOriginGates('{not json'), fresh)
assert.deepEqual(readOriginGates([1, 2]), fresh)
const dirty = readOriginGates({
  unlocked: {
    accident: { at: 1, by: 'x', seen: true },
    wizard: { at: 1, by: 'x', seen: true },
    tech: { at: 'soon', seen: 'yes' },
    magic: null,
  },
  tactics: { winners: ['a', 'a', 7, ''], originBattles: 'all' },
  fullRoster: 'true',
})
assert.deepEqual(Object.keys(dirty.unlocked), ['tech'])
assert.deepEqual(dirty.unlocked.tech, { at: 0, by: 'veteran', seen: false })
assert.deepEqual(dirty.tactics.winners, ['a'])
assert.deepEqual(dirty.tactics.originBattles, [])
assert.equal(dirty.fullRoster, false)

// --- Both games write one key; neither can erase the other's unlock.
const prom = applyPromFacts(fresh, { ...NO_PROM, mantles: 1 }, NOW + 10).ledger
const evt = applyTacticsFacts(
  fresh,
  { winners: ['accident-fire'], storyLeads: ['accident-fire'] },
  NOW + 5,
).ledger
const merged = mergeOriginGates(prom, evt)
assert.deepEqual(Object.keys(merged.unlocked).sort(), ['magic', 'mutant'])
assert.equal(merged.unlocked.mutant!.by, 'tactics-first-win', 'earlier wins')
assert.equal(merged.unlocked.mutant!.at, NOW + 5)
assert.deepEqual(merged.tactics.winners, ['accident-fire'])
const box = new Map<string, string>()
const storage = {
  getItem: (key: string) => box.get(key) ?? null,
  setItem: (key: string, value: string) => void box.set(key, value),
}
assert.deepEqual(loadOriginGates(storage), fresh)
assert.deepEqual(loadOriginGates(null), fresh)
saveOriginGates(storage, prom)
const afterBoth = saveOriginGates(storage, evt)
assert.ok(box.has(ORIGIN_GATES_KEY))
assert.deepEqual(Object.keys(afterBoth.unlocked).sort(), ['magic', 'mutant'])
assert.deepEqual(loadOriginGates(storage), afterBoth)
const blocked = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
}
assert.deepEqual(loadOriginGates(blocked), fresh)
assert.deepEqual(
  saveOriginGates(blocked, prom).unlocked,
  prom.unlocked,
  'a blocked store still keeps this visit',
)

// --- The games enforce the gate where a run starts, not only in the picker.
const read = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const promStore = read('stores/cometAcademyStore.ts')
assert.match(
  promStore,
  /requireOpenOrigin\(signature\)\n\s+run\.value = startFullAcademy\(/,
)
assert.match(
  promStore,
  /requireOpenOrigin\(signature\)\n\s+run\.value = startAcademy\(/,
)
assert.match(
  promStore,
  /originGates\.value = loadOriginGates\(gateStorage\(\)\)/,
)
assert.match(promStore, /syncOriginGates\(true\)\n\s+awardDeeds\(before\)/)
assert.doesNotMatch(
  promStore.slice(promStore.indexOf('function importSave')),
  /requireOpenOrigin/,
  'a save code restores any identity; gates only decide new starts',
)
const tacticsStore = read('stores/everyVillainTacticsStore.ts')
assert.equal(
  tacticsStore.match(/if \(!leadCanStart\((lead|signature)\)\) \{/g)?.length,
  3,
  'startStory (and so Crossfire), startOneShot and chooseLead',
)
assert.match(tacticsStore, /syncOriginGates\(gateFactsFromCrossfire\(next\)/)
assert.match(
  tacticsStore,
  /function leadCanStart\(signature: string\) \{\n\s+if \(!gatesRead\) readOriginGates\(\)/,
  'a start reads the ledger even before the page has loaded preferences',
)
assert.match(tacticsStore, /gateFactsFromSaves\(saves\)/)
const tacticsUtils = read('utils/everyVillainTactics/frontMenu.ts')
assert.doesNotMatch(
  tacticsUtils,
  /originGates/,
  'origin-battle ownership stays separate from the unlock gate',
)

// --- The pickers show the lock and the way in, and own no storage.
const opening = read('components/play/cometAcademy/AcademyOpening.vue')
assert.match(opening, /!store\.originIsOpen\(option\.id\)/)
assert.match(opening, /originGateHint\(option\.id\)/)
assert.match(opening, /data-testid="academy-origin-tally"/)
assert.match(opening, /if \(!store\.originIsOpen\(id\)\) return/)
assert.match(opening, /store\.acknowledgeOrigins\(\[id\]\)/)
const menu = read(
  'components/every-villain-tactics/every-villain-front-menu.vue',
)
assert.match(menu, /@click="pickOrigin\(option\.id\)"/)
assert.match(menu, /data-testid="front-origin-gates"/)
assert.match(menu, /originGateHint\(id\)/)
for (const source of [opening, menu])
  assert.doesNotMatch(source, /localStorage\.(get|set)Item\([^)]*ORIGIN/)
const page = read('pages/play/comet-city-academy.vue')
assert.match(page, /data-testid="academy-origin-unlocked"/)
const dossier = read('pages/admin/every-villain-tactics.vue')
assert.match(dossier, /data-testid="tactics-dossier-locked"/)
assert.match(dossier, /store\.chooseLead\(inspectedSignature\)/)

console.log('Capes origin gates verified.')
