/**
 * deepheart/t-032 and t-035 (Silas, 2026-12-07 PT: "There are still
 * references to classic solo in quests, et al"). Every Deepheart quest,
 * achievement and the Versus scrapbook moments are earned in Versus. This
 * plays real local CPU matches through the match layer and feeds every save
 * to versusProgress exactly as the store does (one save per command).
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DH_ACHIEVEMENT_CODES } from '../deepheart/achievements'
import {
  DEEPHEART_CURRENT_COMPETITIVE_RULES as v5Rules,
  DEEPHEART_NEW_MATCH_RULES as v6Rules,
  deckRenown,
  type DelveCommand,
  type DelveState,
} from '../deepheart/deckbuilding/competitiveDelve'
import { CREW_DELVERS } from '../deepheart/deckbuilding/delveCatalog'
import {
  emptyVersusDelta,
  emptyVersusLedger,
  readVersusLedger,
  recordVersusLedger,
  versusAchievements,
  versusMoments,
  versusProgress,
  versusQuestMetrics,
  type VersusLedger,
} from '../deepheart/versusProgress'
import { DEEPHEART_ACHIEVEMENTS } from '../achievements/catalog/main/deepheart'
import { DEEPHEART } from '../playbookKit/games/deepheart'
import { deepheartArtSrc } from '../deepheart/renderedArt'
import {
  cpuMatchReceipt,
  onlineMatchReceipt,
  mergeMatchReceipts,
  matchRecord,
} from '../deepheart/matchRecords'
import { DEEPHEART_RULES_GUIDE } from '../deepheart/rulesGuide'
import {
  applyHumanCommand,
  applyNextCpuCommand,
  createMatch,
  replayMatch,
  type MatchRecord,
} from '../multiplayer/match'

type Local = MatchRecord<DelveState, DelveCommand>
// v5 saves still replay and credit; every new match is v6 (checked below).
let rules = v5Rules

// Catalog copy: nothing points at retired Classic Solo or Solo Delve.
assert.equal(DEEPHEART_ACHIEVEMENTS.length, 23)
for (const entry of DEEPHEART_ACHIEVEMENTS) {
  for (const text of [entry.tooltip, entry.message, entry.subtleHint])
    assert.doesNotMatch(
      text,
      /classic|solo delve|campfire|support scene|synerg|puzzle|fifty|nine endings/i,
      entry.key,
    )
}

function play(
  seed: number,
  seats: number,
  crew: string[] | null,
  ledger: VersusLedger,
  earned: Set<string>,
  moments: Set<string>,
) {
  let record: Local = createMatch(
    {
      id: 'local-delve-' + seed,
      game: rules.game,
      rulesVersion: rules.rulesVersion,
      contentVersion: rules.contentVersion,
      seed,
      seats: [
        { id: 'human', kind: 'human', userId: 7 },
        ...Array.from({ length: seats - 1 }, (_, i) => ({
          id: 'cpu-' + (i + 1),
          kind: 'cpu' as const,
        })),
      ],
    },
    rules,
  )
  let saved: unknown = null
  const totals = emptyVersusDelta()
  let fights = 0
  const save = (next: Local) => {
    const previous = saved
    saved = structuredClone(next)
    const receipt = cpuMatchReceipt(saved, 7)
    if (receipt) {
      const receipts = mergeMatchReceipts([receipt], [receipt])
      assert.equal(receipts.length, 1)
      assert.equal(cpuMatchReceipt(saved, 8), null)
      const stats = matchRecord(receipts, 7, receipt.bucket)
      assert.equal(stats.wins + stats.losses + stats.ties, 1)
      assert.equal(stats.bestRenown, receipt.renown)
      assert.equal(stats.bossKills, receipt.bossKills)
    }
    const delta = versusProgress(previous, saved)
    for (const [metric, amount] of versusQuestMetrics(delta)) {
      assert.ok(amount > 0, metric)
      if (metric === 'versus-started') totals.started += amount
      if (metric === 'versus-finished') totals.finished += amount
      if (metric === 'versus-monster') totals.monsters += amount
      if (metric === 'versus-renown') totals.renown += amount
    }
    ledger = recordVersusLedger(ledger, delta)
    const human = next.state.players.find((p) => p.id === 'human')!
    for (const code of versusAchievements(delta, ledger, human.crew ?? null))
      earned.add(code)
    for (const id of versusMoments(delta, ledger)) moments.add(id)
    // A restored save (same match replayed) earns nothing. Replaying from the
    // start costs the whole match, so check a sample of saves; the final save
    // of every match is checked after the loop.
    if (next.revision % 40 === 0) replayEarnsNothing(next)
  }
  const replayEarnsNothing = (next: Local) =>
    assert.deepEqual(
      versusProgress(
        structuredClone(next),
        replayMatch(next.config, rules, next.events),
      ),
      emptyVersusDelta(),
    )
  save(record)
  while (!rules.terminalResult(record.state)) {
    const actor = rules.activeSeats(record.state)[0]!
    let next
    if (actor === 'human') {
      const legal = rules.legalActions(record.state, actor)
      const picked = record.state.players[0]!.crew ?? []
      const pick = (ids: readonly string[]) =>
        legal.find(
          (a) =>
            a.type === 'hero' && ids.includes(a.id) && !picked.includes(a.id),
        )
      // v6 offers are private and seeded: take a wanted delver when offered,
      // then one of the twelve original delvers not yet drafted.
      const wanted =
        (crew && pick(crew)) ||
        (record.state.classOffers &&
          pick(
            CREW_DELVERS.map((d) => d.id).filter(
              (id) => !ledger.delvers.includes(id),
            ),
          ))
      const command =
        wanted || rules.cpuChoice(rules.playerView(record.state, actor), legal)
      if (command.type === 'fight') fights++
      next = applyHumanCommand(record, rules, 7, {
        matchId: record.config.id,
        game: record.config.game,
        expectedRevision: record.revision,
        requestId: 'local-' + record.revision,
        command,
      })
    } else next = applyNextCpuCommand(record, rules)
    assert.ok(next?.ok)
    record = next.record
    save(record)
  }
  replayEarnsNothing(record)
  const human = record.state.players.find((p) => p.id === 'human')!
  assert.equal(totals.started, 1)
  assert.equal(totals.finished, 1)
  assert.equal(totals.monsters, fights)
  assert.equal(totals.renown, deckRenown(human.deck))
  return ledger
}

const reserved = ['brannoc', 'thessaly', 'grell', 'pip']
const crews: (string[] | null)[] = [
  ['brannoc', 'thessaly'],
  ['grell', 'pip'],
  ['jory', 'pip'],
]
const earned = new Set<string>()
const moments = new Set<string>()
let ledger = emptyVersusLedger()
for (let i = 0; i < 6; i++)
  crews.push([
    CREW_DELVERS[(2 * i) % 12]!.id,
    CREW_DELVERS[(2 * i + 1) % 12]!.id,
  ])
let matches = 0
for (let seed = 1; seed <= 48; seed++) {
  const crew = crews[seed % crews.length] ?? null
  // Reserved pairs only when the CPU might otherwise take them first.
  if (crew && crew.some((id) => !reserved.includes(id)) && seed > 24) continue
  ledger = play(seed * 97, 2 + (seed % 3), crew, ledger, earned, moments)
  matches++
}
for (let seed = 200; seed < 230; seed++) {
  ledger = play(seed, 2 + (seed % 3), null, ledger, earned, moments)
  matches++
}
// Online victory is credited from a finished online match (verifyDeepheart).
const missing = Object.values(DH_ACHIEVEMENT_CODES).filter(
  (code) => code !== DH_ACHIEVEMENT_CODES.onlineVictory && !earned.has(code),
)
assert.deepEqual(missing, [], 'every achievement is earnable in Versus')
assert.deepEqual(readVersusLedger(JSON.parse(JSON.stringify(ledger))), ledger)
assert.equal(ledger.delvers.length, 12)
assert.ok(ledger.crews.length >= 10)
const specMoments = new Set(DEEPHEART.moments.map((m) => m.id))
for (const id of moments) assert.ok(specMoments.has(id), id)
for (const id of [
  'ossuary-gate',
  'drowned-halls',
  'ember-deep',
  'first-fight',
  'warden-falls',
  'brine-falls',
  'support-brannoc-thessaly',
  'sworn-kin',
  'support-jory-pip',
])
  assert.ok(moments.has(id), id)

// The store wires it: Versus saves credit quests, achievements, ledger and
// scrapbook; Classic Solo earns nothing; an old Solo Delve save is retired.
const store = readFileSync('stores/deepheartStore.ts', 'utf8')
assert.match(store, /versusProgress\(previous, state\)/)
assert.match(store, /versusMoments\(delta, ledger\)/)
assert.match(store, /kit\(\)\.unlock\('moments', id\)/)
assert.match(store, /removeItem\('deepheart-new-mode-v1-solo'\)/)
assert.doesNotMatch(
  store,
  /quests\.record\(QUEST_GAME, '(delve|fight|puzzle|chest)/,
)
const board = readFileSync(
  'components/deepheart/deepheart-new-modes.vue',
  'utf8',
)
assert.doesNotMatch(board, /soloDelve|Solo Delve'|kind === 'solo'/)
const collections = readFileSync(
  'components/deepheart/deepheart-collections.vue',
  'utf8',
)
for (const tile of ["id: 'endings'", "id: 'secrets'", "id: 'chronicle'"])
  assert.ok(!collections.includes(tile), tile)

console.log(
  `Deepheart Versus progress (v5 saves): ${matches} save-by-save matches earned all ${earned.size} local achievements, ${moments.size} scrapbook moments, ${ledger.crews.length} crews and all 12 delvers; replayed saves earn nothing.`,
)

// Every new match is the v6 four-class crew (deepheart m8). The same
// contract holds there: one delver per class, so Brannoc and Thessaly (both
// Muscle) keep the house across matches, and the Sealed Chest has teeth.
{
  rules = v6Rules
  assert.equal(rules.contentVersion, 'delve-competitive-6')
  const earned6 = new Set<string>()
  const moments6 = new Set<string>()
  let ledger6 = emptyVersusLedger()
  const crews6: string[][] = [
    ['brannoc', 'pip'],
    ['thessaly', 'jory'],
    ['grell', 'pip'],
    ['jory', 'pip'],
  ]
  let matches6 = 0
  for (let seed = 1; seed <= 60; seed++) {
    ledger6 = play(
      seed * 131,
      2 + (seed % 3),
      crews6[seed % crews6.length]!,
      ledger6,
      earned6,
      moments6,
    )
    matches6++
  }
  const missing6 = Object.values(DH_ACHIEVEMENT_CODES).filter(
    (code) => code !== DH_ACHIEVEMENT_CODES.onlineVictory && !earned6.has(code),
  )
  assert.deepEqual(missing6, [], 'every achievement is earnable in v6 Versus')
  assert.ok(ledger6.crews.every((key) => key.split('+').length === 4))
  assert.ok(ledger6.crews.length >= 10)
  for (const id of moments6) assert.ok(specMoments.has(id), id)
  for (const id of [
    'ossuary-gate',
    'drowned-halls',
    'ember-deep',
    'first-fight',
    'warden-falls',
    'brine-falls',
    'support-brannoc-thessaly',
    'sworn-kin',
    'support-jory-pip',
  ])
    assert.ok(moments6.has(id), 'v6 ' + id)
  console.log(
    `Deepheart Versus progress (v6): ${matches6} save-by-save matches earned all ${earned6.size} local achievements, ${moments6.size} scrapbook moments, ${ledger6.crews.length} four-class crews and ${ledger6.delvers.length} delvers.`,
  )
}

// The in-game How to play panel and the channel tutorial sidebar carry the
// same illustrated sections (Silas, 2026-12-07 PT: "everything added to the
// tutorial sidebar with images and section breaks").
{
  const channel = readFileSync('content/channels/arcade/deepheart.md', 'utf8')
  const authored = [
    ...channel.matchAll(
      / {4}- key: (\S+)\n {6}title: '(\d+)\. ([^']+)'\n {6}image: (\S+)\n {6}body: >-\n((?: {8}.*\n)+)/g,
    ),
  ].map((m) => ({
    key: m[1],
    number: Number(m[2]),
    title: m[3],
    image: m[4],
    body: m[5]!
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join(' '),
  }))
  assert.equal(authored.length, DEEPHEART_RULES_GUIDE.length)
  DEEPHEART_RULES_GUIDE.forEach((section, index) => {
    const entry = authored[index]!
    assert.equal(entry.key, section.key)
    assert.equal(entry.number, index + 1)
    assert.equal(entry.title, section.title)
    assert.equal(entry.body, section.body, section.key)
    assert.equal(entry.image, deepheartArtSrc(section.artKey), section.key)
    assert.doesNotMatch(section.body, /\bxp\b|solo|classic/i, section.key)
  })
}

{
  const summary = {
    game: 'deepheart',
    id: 'online-tied-match',
    status: 'finished',
    seatId: 'seat-0',
    completedStats: { outcome: 'tie', renown: 13, bossKills: 2 },
  }
  const receipt = onlineMatchReceipt(summary, 7)!
  const repeated = mergeMatchReceipts([receipt], [receipt])
  assert.equal(repeated.length, 1)
  assert.deepEqual(matchRecord(repeated, 7, 'online'), {
    wins: 0,
    losses: 0,
    ties: 1,
    bestRenown: 13,
    bossKills: 2,
  })
  assert.equal(matchRecord(repeated, 8, 'online').ties, 0)
  assert.equal(onlineMatchReceipt({ ...summary, status: 'resigned' }, 7), null)
}
