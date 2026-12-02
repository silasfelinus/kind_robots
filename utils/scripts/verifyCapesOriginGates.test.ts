// Starter roster, run unlocks and free play shared by Prom of Doom and Every
// Villain Tactics: utils/cometAcademy/originGates.ts.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  FREE_PLAY_HINT,
  ORIGIN_GATES_KEY,
  STARTER_ORIGIN,
  UNLOCK_ORDER,
  emptyOriginGates,
  freePlayOpen,
  grantVeteranOrigins,
  loadOriginGates,
  lockedOriginMessage,
  markOriginsSeen,
  mergeOriginGates,
  newOrigins,
  openOrigins,
  originGateHint,
  originOpen,
  promRunKey,
  readOriginGates,
  recordRuns,
  runUnlockNotice,
  runsUntilOpen,
  saveOriginGates,
  settleFreePlay,
  signatureOpen,
  tacticsRunKey,
} from '../cometAcademy/originGates'
import { finishAcademy, startFullAcademy } from '../cometAcademy/rules'
import { POWER_ORIGINS, SIGNATURE_POWERS } from '../cometAcademy/specialPowers'
import { completedTermPage } from '../cometAcademy/termArchive'
import { createStory } from '../everyVillainTactics/firstBellStory'
import { ORIGIN_STAGE_LEADS } from '../everyVillainTactics/frontMenu'
import {
  crossfireRunKeys,
  isOwnOriginBattle,
  originBattlesWon,
  playedLeads,
} from '../everyVillainTactics/originGateFacts'
import { personalCastFor } from '../everyVillainTactics/personalCasts'
import { createSave } from '../everyVillainTactics/saves'
import { scoreFromSave } from '../everyVillainTactics/scores'
import { clonePreset } from '../everyVillainTactics/studio'
import { trainingState } from '../everyVillainTactics/training'

const NOW = 1_800_000_000_000

// --- A new player: the eight Freak Accident heroes, presets only.
const fresh = emptyOriginGates()
assert.equal(STARTER_ORIGIN, 'accident')
assert.equal(POWER_ORIGINS[0]!.id, STARTER_ORIGIN, 'the starter leads the row')
assert.deepEqual(UNLOCK_ORDER, ['mutant', 'tech', 'magic', 'alien', 'psychic'])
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
assert.equal(fresh.freePlay, null, 'free play is undecided on a new device')
assert.equal(freePlayOpen(fresh), false, 'and closed until decided or earned')

// --- The preset cast is never gated: a starter hero's authored rival and
// partners come from locked sets, and the gate only checks who the player is.
const rivalOrigins = new Set<string>()
for (const hero of startable) {
  const cast = personalCastFor(hero.id)
  assert.ok(cast, hero.id + ' has a preset cast')
  rivalOrigins.add(cast!.foil.split('-')[0]!)
}
assert.ok(
  [...rivalOrigins].some((origin) => !originOpen(fresh, origin)),
  'starter presets reach into locked sets, so presets must not be gated by cast',
)

// --- Each finished run opens the next set, in picker order, and the first
// finished run also opens free play.
assert.equal(runsUntilOpen(fresh, 'accident'), 0)
assert.equal(runsUntilOpen(fresh, 'mutant'), 1)
assert.equal(runsUntilOpen(fresh, 'psychic'), 5)
assert.match(
  originGateHint(fresh, 'mutant'),
  /^To unlock: finish a Prom of Doom term or a Tactics Crossfire campaign/,
)
assert.match(
  originGateHint(fresh, 'psychic'),
  /^To unlock: finish 5 more runs\./,
)
assert.equal(originGateHint(fresh, 'accident'), '')
assert.match(
  lockedOriginMessage(fresh, 'tech-fire'),
  /^Tech is still locked\. To unlock: finish 2 more runs\./,
)

assert.equal(recordRuns(fresh, [], NOW).ledger, fresh, 'no run, no change')
let step = recordRuns(fresh, [promRunKey(76_243)], NOW)
assert.deepEqual(step.granted, ['mutant'])
assert.equal(step.freePlayOpened, true)
assert.equal(step.ledger.freePlay, true)
assert.equal(freePlayOpen(step.ledger), true)
assert.equal(step.ledger.unlocked.mutant!.by, 'prom:76243')
assert.equal(step.ledger.unlocked.mutant!.seen, false, 'an earned set is NEW')
assert.equal(
  runUnlockNotice(step),
  'Run complete. Mutant unlocked: 8 more heroes, each with their own story. Free play is open: you can now change the settings.',
)
const repeat = recordRuns(step.ledger, [promRunKey(76_243)], NOW + 1)
assert.equal(repeat.ledger, step.ledger, 'the same run never counts twice')
assert.equal(runUnlockNotice(repeat), '')
assert.equal(runsUntilOpen(step.ledger, 'tech'), 1)
assert.equal(runsUntilOpen(step.ledger, 'psychic'), 4)

// A Tactics campaign is a run too, on the same ledger.
step = recordRuns(step.ledger, [tacticsRunKey('accident-fire')], NOW + 2)
assert.deepEqual(step.granted, ['tech'])
assert.equal(step.freePlayOpened, false, 'free play opens once')
assert.equal(
  runUnlockNotice(step),
  'Run complete. Tech unlocked: 8 more heroes, each with their own story.',
)
step = recordRuns(
  step.ledger,
  [promRunKey(1), promRunKey(2), promRunKey(3), promRunKey(4)],
  NOW + 3,
)
assert.deepEqual(
  step.granted,
  ['magic', 'alien', 'psychic'],
  'five runs open all',
)
assert.equal(openOrigins(step.ledger).length, 6)
assert.equal(
  step.ledger.runs.length,
  6,
  'runs keep counting after the last set',
)
assert.equal(
  SIGNATURE_POWERS.filter((power) => signatureOpen(step.ledger, power.id))
    .length,
  48,
)
assert.match(
  runUnlockNotice(step),
  /Magic, Alien \/ Dimensional and Psychic unlocked: 24 more heroes/,
)

// --- Run keys come from real play: a finished term, a finished campaign.
const term = finishAcademy(
  {
    ...startFullAcademy('biotech', 76_243, 'accident-fire', 'shelter'),
    day: 30,
    phase: 'finale',
  },
  'protect',
)
const page = completedTermPage(term, NOW)!
assert.equal(promRunKey(page.seed), 'prom:76243')
assert.deepEqual(crossfireRunKeys(null), [])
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
const won = createSave({
  ...base,
  stage: picnic,
  state: { ...active, phase: 'victory' },
})
const journal = {
  version: 1 as const,
  lead: 'accident-fire' as const,
  foil: null,
  perspective: 'hero' as const,
  chapter: 5,
  completed: [],
  active: won,
}
assert.deepEqual(crossfireRunKeys({ ...journal, finished: false }), [])
assert.deepEqual(crossfireRunKeys({ ...journal, finished: true }), [
  'tactics:accident-fire',
])

// --- A hero's own origin battle is part of its preset; other battles are free play.
assert.equal(ORIGIN_STAGE_LEADS['last-order'], 'accident-fire')
assert.equal(isOwnOriginBattle('last-order', 'accident-fire'), true)
assert.equal(isOwnOriginBattle('last-order', 'accident-air'), false)
assert.equal(isOwnOriginBattle('picnic-plaza', 'accident-fire'), false)
const origin = clonePreset('last-order')
const originWon = createSave({
  ...base,
  stage: origin,
  state: {
    ...trainingState(0x5a55, origin, { lead: 'accident-fire' }),
    phase: 'victory',
  },
})
assert.equal(scoreFromSave(won)!.outcome, 'victory')
assert.deepEqual(originBattlesWon([won, originWon, originWon]), ['last-order'])
assert.deepEqual(originBattlesWon([won]), [])

// --- Play from before the gate keeps its set and, in Tactics, free play.
assert.deepEqual(
  playedLeads([won], [{ ...scoreFromSave(won)!, lead: 'alien-water' }], null),
  ['accident-fire', 'alien-water'],
)
const veteran = grantVeteranOrigins(fresh, ['alien-water', 'nobody'], NOW)
assert.deepEqual(veteran.granted, ['alien'])
assert.equal(veteran.ledger.unlocked.alien!.by, 'veteran')
assert.deepEqual(newOrigins(veteran.ledger), [], 'kept sets are not announced')
assert.equal(grantVeteranOrigins(fresh, ['accident-fire'], NOW).ledger, fresh)
// A run for a veteran skips the set they already have.
assert.deepEqual(recordRuns(veteran.ledger, ['prom:9'], NOW).granted, [
  'mutant',
])
assert.equal(runsUntilOpen(veteran.ledger, 'psychic'), 4)
assert.equal(settleFreePlay(fresh, true).freePlay, true)
assert.equal(settleFreePlay(fresh, false).freePlay, false)
const settled = settleFreePlay(fresh, false)
assert.equal(settleFreePlay(settled, true), settled, 'decided once per device')
assert.equal(
  recordRuns(settled, ['prom:1'], NOW).ledger.freePlay,
  true,
  'after that only a finished run opens it',
)
assert.equal(settleFreePlay(step.ledger, false), step.ledger)
assert.match(
  FREE_PLAY_HINT,
  /^Free play is locked\. Finish a Prom of Doom term or a Tactics Crossfire campaign/,
)

// --- NEW badges clear once looked at.
assert.equal(newOrigins(step.ledger).length, 5)
const seen = markOriginsSeen(step.ledger, ['mutant'])
assert.equal(seen.unlocked.mutant!.seen, true)
assert.equal(newOrigins(seen).length, 4)
assert.equal(markOriginsSeen(seen, ['mutant']), seen, 'no change, same object')
assert.deepEqual(newOrigins(markOriginsSeen(seen)), [])

// --- The playtest override opens every set and free play, for admins only.
const override = { ...fresh, fullRoster: true }
assert.equal(originOpen(override, 'psychic'), false)
assert.equal(originOpen(override, 'psychic', { admin: true }), true)
assert.equal(openOrigins(override, { admin: true }).length, 6)
assert.equal(freePlayOpen(override), false)
assert.equal(freePlayOpen(override, { admin: true }), true)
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
  runs: ['prom:1', 'prom:1', 7, ''],
  freePlay: 'yes',
  fullRoster: 'true',
})
assert.deepEqual(Object.keys(dirty.unlocked), ['tech'])
assert.deepEqual(dirty.unlocked.tech, { at: 0, by: 'veteran', seen: false })
assert.deepEqual(dirty.runs, ['prom:1'])
assert.equal(dirty.freePlay, null)
assert.equal(dirty.fullRoster, false)
// The first ledger version: its sets stay open and its campaigns are runs.
const first = readOriginGates({
  version: 1,
  unlocked: { mutant: { at: 5, by: 'tactics-first-win', seen: true } },
  tactics: { winners: ['accident-fire'], crossfireLeads: ['accident-air'] },
  fullRoster: false,
})
assert.equal(first.version, 2)
assert.equal(first.unlocked.mutant!.by, 'tactics-first-win')
assert.deepEqual(first.runs, ['tactics:accident-air'])
assert.equal(first.freePlay, null)

// --- Both games write one key; neither can erase what the other earned.
const prom = recordRuns(fresh, ['prom:1'], NOW + 10).ledger
const evt = settleFreePlay(
  recordRuns(fresh, ['tactics:accident-fire'], NOW + 5).ledger,
  false,
)
const merged = mergeOriginGates(prom, evt)
assert.deepEqual(merged.runs, ['prom:1', 'tactics:accident-fire'])
assert.equal(
  merged.unlocked.mutant!.by,
  'tactics:accident-fire',
  'earlier wins',
)
assert.equal(merged.unlocked.mutant!.at, NOW + 5)
assert.equal(merged.freePlay, true)
assert.equal(
  mergeOriginGates(settleFreePlay(fresh, true), settleFreePlay(fresh, false))
    .freePlay,
  true,
  'free play, once open on either copy, stays open',
)
assert.equal(
  mergeOriginGates(fresh, settleFreePlay(fresh, false)).freePlay,
  false,
)
assert.equal(
  mergeOriginGates(settleFreePlay(fresh, false), fresh).freePlay,
  false,
)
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
assert.deepEqual(afterBoth.runs, ['prom:1', 'tactics:accident-fire'])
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
assert.deepEqual(saveOriginGates(blocked, prom).unlocked, prom.unlocked)

// --- The games enforce the gates where a run starts, not only in the picker.
const read = (path: string) =>
  readFileSync(new URL('../../' + path, import.meta.url), 'utf8')
const promStore = read('stores/cometAcademyStore.ts')
assert.match(
  promStore,
  /requireOpenOrigin\(signature\)\n[\s\S]{0,200}run\.value = startFullAcademy\(/,
)
assert.match(
  promStore,
  /requireOpenOrigin\(signature\)\n\s+if \(!freePlayIsOpen\.value\) throw new Error\(FREE_PLAY_HINT\)\n\s+run\.value = startAcademy\(/,
)
assert.match(
  promStore,
  /: \{ \.\.\.options, tacticalMissions: true, nightPatrols: true \}/,
)
assert.match(
  promStore,
  /termArchive\.value\.map\(\(page\) => promRunKey\(page\.seed\)\)/,
)
assert.match(
  promStore,
  /originGates\.value = loadOriginGates\(gateStorage\(\)\)/,
)
assert.match(promStore, /syncOriginGates\(true\)\n\s+awardDeeds\(before\)/)
assert.doesNotMatch(
  promStore.slice(promStore.indexOf('function importSave')),
  /requireOpenOrigin/,
  'a save code restores any hero; gates only decide new starts',
)
const tacticsStore = read('stores/everyVillainTacticsStore.ts')
assert.equal(
  tacticsStore.match(/if \(!leadCanStart\((lead|signature)\)\) \{/g)?.length,
  3,
  'startStory (and so Crossfire), startOneShot and chooseLead',
)
assert.match(
  tacticsStore,
  /function leadCanStart\(signature: string\) \{\n\s+if \(!gatesRead\) readOriginGates\(\)/,
  'a start reads the ledger even before the page has loaded preferences',
)
assert.match(
  tacticsStore,
  /if \(!isOwnOriginBattle\(presetId, lead\) && !freePlayCanStart\(\)\) \{/,
)
assert.match(
  tacticsStore,
  /if \(next === 'lairs' && !freePlayCanStart\(\)\) \{/,
)
assert.match(
  tacticsStore,
  /syncOriginGates\(crossfireRunKeys\(next\), \[next\.lead\], true\)/,
)
assert.doesNotMatch(
  tacticsStore.slice(
    tacticsStore.indexOf('function startCrossfire'),
    tacticsStore.indexOf('function continueCrossfire'),
  ),
  /freePlay/,
  'the preset campaign is never behind free play',
)
const tacticsUtils = read('utils/everyVillainTactics/frontMenu.ts')
assert.doesNotMatch(
  tacticsUtils,
  /originGates/,
  'origin-battle ownership stays separate from the unlock gate',
)

// --- The pickers show the lock and the way in, and own no storage.
const opening = read('components/play/cometAcademy/AcademyOpening.vue')
assert.match(opening, /!store\.originIsOpen\(option\.id\)/)
assert.match(opening, /originGateHint\(store\.originGates, option\.id\)/)
assert.match(opening, /data-testid="academy-origin-tally"/)
assert.match(opening, /data-testid="academy-free-play-locked"/)
assert.equal(opening.match(/!store\.freePlayIsOpen/g)?.length, 4)
assert.match(opening, /if \(!store\.originIsOpen\(id\)\) return/)
assert.match(opening, /store\.acknowledgeOrigins\(\[id\]\)/)
const menu = read(
  'components/every-villain-tactics/every-villain-front-menu.vue',
)
assert.match(menu, /@click="pickOrigin\(option\.id\)"/)
assert.match(menu, /data-testid="front-origin-gates"/)
assert.match(menu, /data-testid="front-free-play-locked"/)
assert.match(menu, /originGateHint\(store\.originGates, id\)/)
for (const source of [opening, menu])
  assert.doesNotMatch(source, /localStorage\.(get|set)Item\([^)]*ORIGIN/)
const page2 = read('pages/play/comet-city-academy.vue')
assert.match(page2, /data-testid="academy-origin-unlocked"/)
const dossier = read('pages/admin/every-villain-tactics.vue')
assert.match(dossier, /data-testid="tactics-dossier-locked"/)
assert.match(dossier, /store\.chooseLead\(inspectedSignature\)/)

console.log('Capes origin gates verified.')
