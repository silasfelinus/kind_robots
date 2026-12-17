import {
  MEAT_BUNDLES,
  meatBundleSku,
  meatBundleForSku,
} from '../slimeCity/meatPurchaseCatalog'
import {
  emptySandboxMeatLedger,
  settleSandboxMeat,
} from '../../server/utils/slimeCitySandboxMeat'
// Slime City local progression and pack prototype contract.
import { FUSION_WAVE_IDS } from '../slimeCity/fusionCards'
import {
  BASE_CARD_IDS,
  BASE_CARD_SET,
  COLLECTION_EDITION,
  RELOCKED_CARD_IDS,
  RELOCKED_CARD_SET,
} from '../slimeCity/baseCollection'
import { clashDeck, createClash, playClash } from '../slimeCity/clash'
import { allianceStarterWithMix, soloStarter } from '../slimeCity/alliance'
import assert from 'node:assert/strict'
import {
  createMatch,
  CARDS,
  TEAMS,
  type MatchState,
} from '../slimeCity/prototypes'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { openSandboxMeatDatabase } from './slimeCitySandboxDatabase'
import { slimeArtId, slimeBountyArtId } from '../slimeCity/artManifest'
import { clashOutcome } from '../slimeCity/clashRewards'
import {
  awardBattle,
  awardOutcome,
  battleReceipt,
  buyPack,
  canBuyPack,
  CHALLENGES,
  challengeValue,
  claimChallenge,
  cancelChallenge,
  challengeTheme,
  ROTATING_CHALLENGES,
  claimEvergreen,
  currentChallenges,
  currentEvergreen,
  slimeBoardReadyCount,
  DAILY_PAID_BATTLES,
  EVERGREEN_MISSIONS,
  SHELVED_JOURNEY_MISSIONS,
  TOWER_STARTER_CINDERS,
  levelFor,
  lastPackSummary,
  newProgression,
  mergeVerifiedBouts,
  levelFloorMeat,
  nextLevelMeat,
  restoreEarned,
  msUntilReset,
  bountyUnit,
  PACK_COST,
  PACK_SIZE,
  PACK_DUPLICATE_REFUND,
  PACK_POOL,
  pacificPeriod,
  MYTHIC_COUNT,
  MYTHIC_PACK_ODDS,
  packRollsMythic,
  RARE_COUNT,
  rarityOf,
  refreshPeriods,
  restoreProgression,
  claimTowerVictory,
  towerVictoryProblem,
  TOWER_VICTORY_MEAT,
  TOWER_RUN_MEMORY,
} from '../slimeCity/progression'
import {
  awardTowerVictory,
  claimTowerStarterMission,
  freshTower,
  startTower,
  towerFactionStarter,
  validTowerSave,
  TOWER_FLOORS,
} from '../slimeCity/allianceTower'
import { MYTHIC_ANSWER_RARE_IDS, MYTHIC_IDS } from '../slimeCity/mythicCards'
const pt = (s: string) => new Date(s)
const now = pt('2026-10-30T20:00:00Z')
assert.equal(pacificPeriod(pt('2026-10-31T06:59:00Z'), 'daily'), '2026-10-30')
assert.equal(pacificPeriod(pt('2026-10-31T07:00:00Z'), 'daily'), '2026-10-31')
assert.equal(pacificPeriod(pt('2026-11-02T07:59:00Z'), 'weekly'), '2026-10-26')
assert.equal(pacificPeriod(pt('2026-11-02T08:00:00Z'), 'weekly'), '2026-11-02')
assert.equal(pacificPeriod(pt('2026-03-08T09:59:00Z'), 'daily'), '2026-03-08')
assert.equal(pacificPeriod(pt('2026-03-09T06:59:00Z'), 'daily'), '2026-03-08')
assert.equal(pacificPeriod(pt('2026-03-09T07:00:00Z'), 'daily'), '2026-03-09')
assert.equal(levelFor(0), 1)
assert.equal(levelFor(99), 1)
assert.equal(levelFor(100), 2)
assert.equal(nextLevelMeat(100), 400)
assert.equal(levelFloorMeat(450), 400)
assert.equal(CHALLENGES.length, 12)
for (const period of ['daily', 'weekly'])
  assert.equal(CHALLENGES.filter((c) => c.period === period).length, 6)
// Silas, 2026-11-09 PT: "We exchange meat, for chrissakes." Meat is the
// city's money: the quest board and the Meat Exchange say so out loud.
assert.ok(
  CHALLENGES.filter((c) => /meat|cut|freezer|grill|butcher/i.test(c.title))
    .length >= 5,
  'the quest board speaks meat',
)
{
  const exchange = TEAMS.find((t) => t.id === 'exchange')!
  assert.match(exchange.hook, /mint the city’s Meat/)
  assert.match(
    CARDS.find((c) => c.id === 'mogul')!.text,
    /Meat mint/,
    'the Mogul owns the mint',
  )
}
const initial = newProgression(now)
// Legacy fixed-board fixture exercises migration and old claimed IDs. It is
// an edition-4 save, so faction unlocks grandfather it: all six crews and
// the pack shop (verifySlimeCityFactionUnlocks covers brand-new saves).
const fresh = restoreProgression(
  {
    ...initial,
    collection: 4 as never,
    daily: { ...initial.daily, slots: undefined },
    weekly: { ...initial.weekly, slots: undefined },
  },
  now,
)
assert.equal(fresh.meat, 0)
assert.equal(fresh.earned, 0)
assert.equal('xp' in fresh, false, 'no separate XP ledger')
assert.equal(canBuyPack(fresh), false)
assert.equal(slimeBoardReadyCount(fresh, now, true), 0)
const funded = { ...fresh, meat: PACK_COST }
assert.equal(slimeBoardReadyCount(funded, now, true), 1)
assert.equal(slimeBoardReadyCount(funded, now, false), 0)
assert.equal(slimeBoardReadyCount(buyPack(funded, 123), now, true), 0)
// Every account starts owning the base collection (Silas, 2026-11-10 PT).
assert.equal(fresh.cards.length, BASE_CARD_IDS.length)
// The 300-card core is one rare in three; the t-080 wave adds mythics and
// their rare answers on top, and every other card stays common or uncommon.
assert.equal((RARE_COUNT - MYTHIC_ANSWER_RARE_IDS.size) * 3, 300)
assert.equal(
  // Fusion parts (fusionCards.ts) are commons and uncommons outside the
  // one-rare-in-three core.
  CARDS.filter(
    (card) =>
      !FUSION_WAVE_IDS.has(card.id) &&
      rarityOf(card) !== 'rare' &&
      rarityOf(card) !== 'mythic',
  ).length,
  (RARE_COUNT - MYTHIC_ANSWER_RARE_IDS.size) * 2,
)
assert.equal(MYTHIC_COUNT, MYTHIC_IDS.size)
assert.ok(MYTHIC_COUNT >= 15, 'two mythics per crew and three mercenaries')
assert.ok(
  [...MYTHIC_IDS].every((id) => !BASE_CARD_IDS.includes(id)),
  'mythics are pack unlocks, never base cards',
)
assert.equal(new Set(CARDS.map((c) => c.id)).size, CARDS.length)
assert.equal(TEAMS.length, 6)

function battle(
  seed: number,
  verdict: 'player' | 'enemy' | 'draw',
  crew = 'catgirls',
): MatchState {
  const s = createMatch(
    'blackout',
    crew as MatchState['teamId'],
    'bloodfairies',
    seed,
  )
  s.victor = verdict
  s.winPath = 'time'
  s.commands = [
    { t: 'deploy', side: 'player', card: 'lynx', x: 0, y: 0 },
    { t: 'deploy', side: 'player', card: 'mau', x: 1, y: 0 },
    { t: 'end' },
    { t: 'end' },
  ]
  return s
}
const b = battle(100, 'player')
const won = awardBattle(fresh, b, now)
assert.equal(won.meat, 45)
assert.equal(won.earned, 45, 'lifetime Meat tracks what was paid')
assert.equal(won.daily.battles, 1)
assert.equal(won.daily.blackoutWins, 1)
assert.equal(won.daily.creatures, 2)
assert.equal(won.weekly.crews.length, 1)
assert.equal(won.daily.paidBattles, 1)
assert.equal(awardBattle(won, b, now), won, 'Replay cannot double-award')
assert.ok(battleReceipt(b).includes('blackout'))
const notDone = createMatch('blackout', 'catgirls', 'bloodfairies', 42)
assert.equal(
  awardBattle(won, notDone, now),
  won,
  'No reward on unfinished fights',
)
const beforeEnd = battle(100, 'player')
beforeEnd.commands = []
assert.equal(
  awardBattle(won, beforeEnd, now),
  won,
  'No paid bout without actual rounds',
)
const lost = awardBattle(won, battle(101, 'enemy'), now)
assert.equal(lost.losses, 1)
assert.equal(lost.meat, 55)
assert.equal(lost.earned, 55)
const tied = awardBattle(lost, battle(102, 'draw'), now)
assert.equal(tied.draws, 1)
assert.equal(tied.meat, 70)
const daily = currentChallenges(tied, now)
assert.equal(daily.find((c) => c.id === 'daily-entry')?.ready, true)
assert.equal(daily.find((c) => c.id === 'daily-victor')?.ready, false)
assert.equal(daily.find((c) => c.id === 'daily-summons')?.ready, false)
assert.equal(daily.find((c) => c.id === 'weekly-victories')?.ready, false)
const claimed = claimChallenge(tied, 'daily-entry', now)
assert.equal(claimed.meat, tied.meat + 20)
assert.equal(claimed.earned, tied.earned + 20)
assert.doesNotMatch(claimed.lastReward, /XP/)
assert.equal(
  claimChallenge(claimed, 'daily-entry', now),
  claimed,
  'Challenge claims once',
)
assert.equal(
  claimChallenge(claimed, 'weekly-victories', now),
  claimed,
  'No premature claims',
)
assert.equal(claimChallenge(claimed, 'made-up', now), claimed)
assert.equal(claimed.daily.claimed.includes('daily-entry'), true)
assert.equal(
  slimeBoardReadyCount(claimed, now, false),
  slimeBoardReadyCount(tied, now, false) - 1,
)
assert.equal(
  slimeBoardReadyCount(cancelChallenge(tied, 'daily-entry', now), now, false),
  slimeBoardReadyCount(tied, now, false) - 1,
)
assert.equal(challengeValue(claimed.daily, 'crews'), 1)
const nextDay = refreshPeriods(claimed, pt('2026-10-31T07:01:00Z'))
assert.equal(nextDay.daily.battles, 0)
assert.equal(nextDay.daily.claimed.length, 0)
assert.equal(nextDay.weekly.battles, tied.weekly.battles)
assert.equal(
  refreshPeriods(nextDay, pt('2026-11-02T08:00:00Z')).weekly.battles,
  0,
)
let capped = fresh
for (let i = 0; i < DAILY_PAID_BATTLES + 2; i++)
  capped = awardBattle(capped, battle(400 + i, 'player'), now)
assert.equal(capped.wins, DAILY_PAID_BATTLES + 2)
assert.equal(
  capped.meat,
  DAILY_PAID_BATTLES * 45,
  'No reward farming beyond daily cap',
)
assert.equal(capped.daily.paidBattles, DAILY_PAID_BATTLES)

// A crew's wins count identically for either historical wire format.
{
  const crewQuest = ROTATING_CHALLENGES.find(
    (quest) => quest.id === 'daily-crew-win' && quest.team === 'catgirls',
  )!
  assert.ok(crewQuest)
  const state = {
    ...fresh,
    daily: {
      ...fresh.daily,
      slots: fresh.daily.slots.map((slot) =>
        challengeTheme(slot.id) === 'daily-crew-win'
          ? { id: crewQuest.id, value: 0, crews: [] }
          : slot,
      ),
    },
  }
  const outcome = {
    victor: 'player' as const,
    mode: 'clash',
    teamId: 'catgirls' as const,
    plays: ['lynx'],
  }
  const solo = awardOutcome(
    state,
    { ...outcome, format: 'solo', receipt: 'solo-1' },
    now,
  )
  const mixed = awardOutcome(
    solo,
    { ...outcome, format: 'alliance', receipt: 'mixed-1' },
    now,
  )
  const wrongCrew = awardOutcome(
    mixed,
    { ...outcome, teamId: 'ironjaw', format: 'alliance', receipt: 'mixed-2' },
    now,
  )
  const value = (progress: typeof fresh) =>
    currentChallenges(progress, now).find((quest) => quest.id === crewQuest.id)
      ?.value
  assert.equal(value(solo), 1)
  assert.equal(value(mixed), 2)
  assert.equal(value(wrongCrew), 2)
  const ready = awardOutcome(
    wrongCrew,
    { ...outcome, format: 'alliance', receipt: 'mixed-3' },
    now,
  )
  const paid = claimChallenge(ready, crewQuest.id, now)
  assert.equal(paid.meat, ready.meat + crewQuest.meat)
  assert.equal(claimChallenge(paid, crewQuest.id, now), paid)
  for (const quest of CHALLENGES) {
    assert.ok(!['factionWins', 'allianceWins'].includes(quest.metric))
  }
  for (const id of [
    'daily-faction-win',
    'daily-alliance-win',
    'weekly-faction-wins',
    'weekly-alliance-wins',
  ]) {
    assert.equal(claimChallenge(paid, id, now), paid)
  }
  const legacy = JSON.parse(JSON.stringify(paid))
  legacy.daily.slots = [{ id: 'daily-faction-win', value: 3, crews: [] }]
  legacy.daily.claimed = ['daily-faction-win']
  const restored = restoreProgression(legacy, now)
  assert.equal(restored.meat, paid.meat)
  assert.deepEqual(restored.cards, paid.cards)
  assert.equal(restored.daily.slots.length, 6)
  assert.ok(!restored.daily.claimed.includes('daily-faction-win'))
}

// Silas, 2026-11-11 PT: packs draw from every non-starter card, duplicates
// can come again, and each duplicate refunds Meat (at most half a pack when
// all three are duplicates).
assert.ok(PACK_POOL.every((card) => !fresh.cards.includes(card.id)))
assert.equal(PACK_POOL.length, CARDS.length - fresh.cards.length)
assert.ok(PACK_DUPLICATE_REFUND * PACK_SIZE <= PACK_COST / 2)
for (const team of TEAMS) {
  assert.ok(soloStarter(team.id).every((id) => fresh.cards.includes(id)))
  assert.ok(clashDeck(team.id).every((id) => fresh.cards.includes(id)))
  for (const ally of TEAMS.filter((candidate) => candidate.id !== team.id)) {
    for (const mix of ['classic', 'fighter-forward', 'ally-forward'] as const) {
      const deck = allianceStarterWithMix(team.id, ally.id, mix)
      assert.ok(deck.cards.every((id) => fresh.cards.includes(id)))
    }
  }
}
// Collection reset (Silas, 2026-12-01 PT): the base is exactly the six crews'
// starter decks. The 50 cards that padded it moved back into packs; an older
// save drops them once, keeps every card it opened, and is stamped so a later
// pack can deal them again.
const historicalStarters = [
  'merc-homebrew-antidote',
  'merc-escape-crab',
  'merc-sewer-sommelier',
  'merc-edible-kevlar',
  'merc-angry-bees',
  's2-catgirls-parapet-ghost-kitten',
  's2-catgirls-sterile-alley-wire',
]
assert.equal(new Set(BASE_CARD_IDS).size, BASE_CARD_IDS.length)
assert.ok(BASE_CARD_IDS.every((id) => CARDS.some((card) => card.id === id)))
assert.equal(BASE_CARD_IDS.length, 120)
assert.deepEqual(
  new Set(BASE_CARD_IDS),
  new Set(TEAMS.flatMap((team) => clashDeck(team.id))),
  'the base is exactly the six starter decks',
)
// Escape Crab left this list for the base when it became the Bloodfairies
// guest (2026-12-02 PT); Smog Moth went the other way.
assert.equal(RELOCKED_CARD_IDS.length, 49)
assert.ok(RELOCKED_CARD_IDS.every((id) => !BASE_CARD_SET.has(id)))
// Escape Crab is a starter again (the Bloodfairies guest, 2026-12-02 PT).
const stillRelocked = historicalStarters.filter(
  (id) => id !== 'merc-escape-crab',
)
assert.ok(stillRelocked.every((id) => RELOCKED_CARD_SET.has(id)))
assert.ok(stillRelocked.every((id) => !fresh.cards.includes(id)))
assert.ok(stillRelocked.every((id) => PACK_POOL.some((card) => card.id === id)))
assert.equal(fresh.collection, COLLECTION_EDITION)
{
  // Collection edition 4 (Silas, 2026-12-02 PT): every save owns the base.
  // An edition-3 save keeps what it opened; a save from before the edition-3
  // purge keeps that purge and starts from the base.
  const opened = PACK_POOL[0]!.id
  const { collection: _edition, ...prePurge } = fresh
  const purged = restoreProgression(
    { ...prePurge, cards: [...RELOCKED_CARD_IDS, opened] },
    now,
  )
  assert.deepEqual(new Set(purged.cards), new Set(BASE_CARD_IDS))
  assert.equal(purged.collection, COLLECTION_EDITION)
  const editionThree = restoreProgression(
    { ...fresh, collection: 3 as never, cards: [opened] },
    now,
  )
  assert.ok(editionThree.cards.includes(opened), 'edition-3 opens are kept')
  assert.ok(
    BASE_CARD_IDS.every((id) => editionThree.cards.includes(id)),
    'edition-3 saves gain all 120 starter cards',
  )
  assert.equal(editionThree.collection, COLLECTION_EDITION)
  assert.ok(
    PACK_POOL.every((card) => !BASE_CARD_SET.has(card.id)),
    'packs never deal starter cards',
  )
}
const legacyFirst = restoreProgression(
  {
    ...fresh,
    meat: PACK_COST,
    cards: [],
  },
  now,
)
assert.deepEqual(legacyFirst.cards, fresh.cards)
for (let seed = 0; seed < 128; seed++) {
  for (const state of [{ ...fresh, meat: PACK_COST }, legacyFirst]) {
    const first = buyPack(state, seed)
    assert.equal(first.lastPack.length, PACK_SIZE)
    assert.equal(new Set(first.lastPack).size, PACK_SIZE)
    assert.ok(first.lastPack.every((id) => !state.cards.includes(id)))
    assert.deepEqual(first.lastPackDuplicates, [])
    assert.equal(first.meat, 0)
    assert.equal(first.cards.length, state.cards.length + PACK_SIZE)
  }
}
// Ownership does not alter the pool, even on the first purchase. A card
// earned through play before the first pack can legitimately repeat.
const firstBuyer = { ...fresh, meat: PACK_COST }
const firstDraw = buyPack(firstBuyer, 1234)
const previouslyEarned = {
  ...firstBuyer,
  cards: [...firstBuyer.cards, ...firstDraw.lastPack],
}
const duplicateFirst = buyPack(previouslyEarned, 1234)
assert.deepEqual(duplicateFirst.lastPack, firstDraw.lastPack)
assert.deepEqual(duplicateFirst.lastPackDuplicates, firstDraw.lastPack)
assert.equal(duplicateFirst.meat, PACK_DUPLICATE_REFUND * PACK_SIZE)
assert.equal(duplicateFirst.cards.length, previouslyEarned.cards.length)
assert.equal(
  canBuyPack({ ...firstBuyer, cards: CARDS.map((card) => card.id) }),
  true,
)
const packPage = readFileSync('pages/admin/slime-city.vue', 'utf8')
const slimeBoard = readFileSync('components/slime-city-slime-board.vue', 'utf8')
assert.match(slimeBoard, /'slime-pack-inspect-' \+ id/)
assert.match(slimeBoard, /@click="emit\('inspect', id\)"/)
assert.match(packPage, /@inspect="inspectId = \$event"/)
assert.match(
  packPage,
  /<SlimeCityCardEvolutions\s+class="sc-inspect-evolutions"/,
)
assert.match(slimeBoard, /'slime-pack-status-' \+ id/)
assert.match(slimeBoard, /'slime-pack-rarity-' \+ id/)
assert.match(slimeBoard, /'slime-pack-faction-' \+ id/)
assert.match(slimeBoard, /rarityOf\(cardById\(id\)\)/)
for (const rarity of ['common', 'uncommon', 'rare', 'mythic'])
  assert.ok(slimeBoard.includes('.sb-pack-tag.rarity-' + rarity))
const revealFace = slimeBoard.match(/\.sb-pack-inspect \{([^}]+)\}/)?.[1] ?? ''
assert.match(revealFace, /position: relative/)
assert.match(revealFace, /aspect-ratio: 2 \/ 3/)
assert.match(revealFace, /--rules-open: 1/)
// Silas, 2026-12-07 PT: a small chevron hides the card text to show the art,
// on the pack reveal and in the evolutions inspector; never a button inside
// the inspect button.
const cardFace = readFileSync(
  'components/slime-city-clash-card-face.vue',
  'utf8',
)
assert.match(cardFace, /v-if="artToggle"/)
assert.match(cardFace, /data-testid="clash-card-art-toggle"/)
assert.match(cardFace, /:aria-pressed="iconOnly"/)
assert.match(cardFace, /v-if="iconOnly && rules" class="ccf-power-icons"/)
assert.match(cardFace, /v-else-if="rules" class="ccf-text"/)
assert.match(cardFace, /:title="power.description"/)
assert.match(cardFace, /\.ccf-art-toggle \{[^}]*right:[^}]*bottom:/)
assert.doesNotMatch(cardFace, /is-art-only/)
// Silas, 2026-12-08 PT: icon mode is a true slim card, numbers and ability
// chips over the full painting, with no name plate, stage title, tap banner,
// kind line or rules plate.
assert.match(cardFace, /'is-icon-mode': iconOnly/)
assert.match(cardFace, /class="ccf-name" :class="\{ 'sr-only': iconOnly \}"/)
assert.match(cardFace, /v-if="stageTitle && level > 1 && !iconOnly"/)
assert.match(cardFace, /v-if="hasTap && !iconOnly"/)
assert.match(cardFace, /<small v-if="!iconOnly"/)
assert.match(
  cardFace,
  /\.ccf\.is-icon-mode \.ccf-rules \{[^}]*background: none;/,
)
assert.match(
  readFileSync('components/slime-city-clash-hand.vue', 'utf8'),
  /:art-toggle="!portrait && big === index && !drag\?\.moved"/,
)
assert.match(slimeBoard, /<SlimeCityClashCardFace :card-id="id" art-toggle \/>/)
assert.doesNotMatch(
  slimeBoard,
  /<button[^>]*class="sb-pack-inspect"/,
  'the pack card face is not inside the inspect button',
)
assert.match(
  readFileSync('components/slime-city-card-evolutions.vue', 'utf8'),
  /glossary-interactive\s+art-toggle/,
)
assert.match(packPage, /data-testid="slime-quests-badge"/)
assert.match(packPage, /v-if="slimeBoardReady"/)
assert.match(packPage, /lab\.progressLoaded\s*\? slimeBoardReadyCount\(/)
assert.match(slimeBoard, /'slime-board-count-' \+ tab\.id/)
assert.match(slimeBoard, /quest\.ready && !quest\.claimed/)
assert.match(slimeBoard, /currentChallenges\(lab\.progress, now\.value\)/)
assert.match(slimeBoard, /v-if="tab\.id !== 'packs' \|\| tab\.ready"/)
let wallet = { ...fresh, meat: 1500 * PACK_COST }
let refunded = 0
let fighters = 0
let sawDuplicate = false
let mythicPacks = 0
for (let i = 0; i < 1500; i++) {
  assert.equal(canBuyPack(wallet), true, 'packs never sell out')
  const next = buyPack(wallet, 91823 + i)
  assert.equal(next.lastPack.length, PACK_SIZE)
  assert.equal(new Set(next.lastPack).size, PACK_SIZE, 'three different cards')
  assert.ok(next.lastPack.every((id) => !fresh.cards.includes(id)))
  const lead = rarityOf(CARDS.find((c) => c.id === next.lastPack[0])!)
  assert.ok(
    lead === 'rare' || lead === 'mythic',
    'every pack leads with a rare or a mythic',
  )
  assert.equal(
    lead === 'mythic',
    packRollsMythic(91823 + i, wallet.opened),
    'the lead upgrades to mythic exactly when its seeded roll says so',
  )
  if (lead === 'mythic') mythicPacks++
  assert.ok(
    next.lastPack
      .slice(1)
      .every((id) => rarityOf(CARDS.find((c) => c.id === id)!) !== 'mythic'),
    'mythics only come in the lead slot',
  )
  assert.equal(
    CARDS.find((c) => c.id === next.lastPack[1])!.kind,
    'creature',
    'the middle slot is always a fighter',
  )
  fighters += next.lastPack.filter(
    (id) => CARDS.find((c) => c.id === id)!.kind === 'creature',
  ).length
  const duplicates = next.lastPack.filter((id) =>
    wallet.cards.includes(id),
  ).length
  assert.deepEqual(
    next.lastPackDuplicates,
    next.lastPack.filter((id) => wallet.cards.includes(id)),
  )
  assert.deepEqual(
    restoreProgression(JSON.parse(JSON.stringify(next)), now)
      .lastPackDuplicates,
    next.lastPackDuplicates,
  )
  if (duplicates) sawDuplicate = true
  const refund = duplicates * PACK_DUPLICATE_REFUND
  refunded += refund
  assert.equal(next.meat, wallet.meat - PACK_COST + refund)
  assert.ok(refund <= PACK_COST / 2)
  assert.equal(new Set(next.cards).size, next.cards.length, 'owned once')
  wallet = next
}
assert.ok(
  fighters / (1500 * PACK_SIZE) >= 0.5,
  'at least half of all pack cards are fighters',
)
assert.ok(sawDuplicate && refunded > 0, 'duplicates come back as Meat')
assert.ok(
  Math.abs(mythicPacks / 1500 - MYTHIC_PACK_ODDS) < 0.03,
  'about one pack in eight leads with a mythic: ' + mythicPacks + ' of 1500',
)
assert.deepEqual(
  buyPack({ ...fresh, meat: PACK_COST }, 777).lastPack,
  buyPack({ ...fresh, meat: PACK_COST }, 777).lastPack,
  'pack draws, mythic roll included, are seeded and deterministic',
)
const packed = buyPack({ ...wallet, meat: PACK_COST }, 42)
assert.equal(lastPackSummary(packed), packed.lastReward)
assert.equal(
  lastPackSummary({ ...packed, lastReward: 'Later battle reward' }),
  packed.lastReward,
)
const oldPack = JSON.parse(JSON.stringify(packed))
delete oldPack.lastPackDuplicates
assert.equal(restoreProgression(oldPack, now).lastPackDuplicates, null)
assert.equal(
  restoreProgression({ ...oldPack, lastPackDuplicates: ['fake'] }, now)
    .lastPackDuplicates,
  null,
)
assert.equal(
  wallet.cards.length,
  CARDS.length,
  'every non-starter card is reachable through packs',
)
assert.equal(canBuyPack({ ...wallet, meat: PACK_COST - 1 }), false)
assert.deepEqual(
  buyPack({ ...fresh, meat: 100 }, 1234).lastPack,
  buyPack({ ...fresh, meat: 100 }, 1234).lastPack,
  'Seeded packs reproducible',
)
assert.deepEqual(restoreProgression(JSON.parse(JSON.stringify(claimed)), now), {
  ...claimed,
})
assert.equal(restoreProgression({ version: 1, meat: -1 }, now).meat, 0)
assert.equal(restoreProgression('not a wallet', now).earned, 0)
assert.deepEqual(
  restoreProgression(JSON.parse(JSON.stringify(wallet)), now).lastPack,
  wallet.lastPack,
  'Account pack reveal survives refresh',
)

// Conductor slime-city/t-010: evergreen missions, claimed once ever.
{
  assert.ok(EVERGREEN_MISSIONS.length >= 20)
  assert.equal(
    new Set([...EVERGREEN_MISSIONS, ...CHALLENGES].map((m) => m.id)).size,
    EVERGREEN_MISSIONS.length + CHALLENGES.length,
    'mission ids never collide with bounty ids',
  )
  assert.ok(
    EVERGREEN_MISSIONS.every((m) =>
      m.metric === 'towerStarterVictory'
        ? m.meat === 0
        : m.meat > 0 && m.meat <= 150,
    ),
    'evergreen rewards stay modest',
  )
  assert.deepEqual(fresh.evergreen, {
    crewWins: [],
    boutWins: [],
    topLevel: 0,
    towerFights: 0,
    towerWins: 0,
    campaignRivals: {},
    claimed: [],
  })

  // An older save has no ledger: it restores empty, and lifetime wins it
  // already recorded still count.
  const legacy = JSON.parse(JSON.stringify(tied))
  delete legacy.evergreen
  const restored = restoreProgression(legacy, now)
  assert.deepEqual(restored.evergreen, fresh.evergreen)
  assert.equal(
    currentEvergreen(restored).find((m) => m.id === 'ever-first-win')?.ready,
    true,
  )
  assert.ok(currentEvergreen(restored).every((m) => !m.claimed))
  assert.deepEqual(
    restoreProgression(
      {
        ...legacy,
        evergreen: {
          crewWins: ['catgirls', 'nobody', 'catgirls'],
          boutWins: ['tower', 'heist'],
          topLevel: 9,
          claimed: ['ever-tower', 'made-up', 'daily-entry'],
        },
      },
      now,
    ).evergreen,
    {
      crewWins: ['catgirls'],
      boutWins: ['tower'],
      topLevel: 3,
      towerFights: 1,
      towerWins: 1,
      campaignRivals: {},
      claimed: ['ever-tower'],
    },
    'a tampered ledger keeps only known crews, bouts and missions',
  )
  assert.deepEqual(
    restoreProgression({ ...legacy, evergreen: 'junk' }, now).evergreen,
    fresh.evergreen,
  )

  // Only verified fights move the ledger, and a replayed receipt moves nothing.
  const tower = awardOutcome(
    fresh,
    {
      victor: 'player',
      receipt: '["clash","tower-1"]',
      mode: 'clash',
      teamId: 'riot',
      plays: [],
      bout: 'tower',
      topLevel: 3,
    },
    now,
  )
  assert.deepEqual(tower.evergreen.crewWins, ['riot'])
  assert.deepEqual(tower.evergreen.boutWins, ['tower'])
  assert.equal(tower.evergreen.topLevel, 3)
  assert.equal(
    awardOutcome(
      tower,
      {
        victor: 'player',
        receipt: '["clash","tower-1"]',
        mode: 'clash',
        teamId: 'exchange',
        plays: [],
      },
      now,
    ),
    tower,
    'the same fight never counts twice',
  )
  const lostRival = awardOutcome(
    tower,
    {
      victor: 'enemy',
      receipt: '["clash","rival-1"]',
      mode: 'clash',
      teamId: 'undertow',
      plays: [],
      bout: 'rival',
    },
    now,
  )
  assert.deepEqual(
    lostRival.evergreen.crewWins,
    ['riot'],
    'only wins count a crew',
  )
  assert.deepEqual(lostRival.evergreen.boutWins, ['tower'])

  // Claim once, through the same claim path the bounties use.
  const towerMission = EVERGREEN_MISSIONS.find((m) => m.id === 'ever-tower')!
  const paid = claimChallenge(tower, 'ever-tower', now)
  assert.equal(paid.meat, tower.meat + towerMission.meat)
  assert.equal(paid.earned, tower.earned + towerMission.meat)
  assert.deepEqual(paid.evergreen.claimed, ['ever-tower'])
  assert.equal(
    claimChallenge(paid, 'ever-tower', now),
    paid,
    'an evergreen mission pays once ever',
  )
  assert.equal(claimEvergreen(paid, 'ever-tower', now), paid)
  const nextWeek = refreshPeriods(paid, pt('2026-11-09T09:00:00Z'))
  assert.deepEqual(
    nextWeek.evergreen,
    paid.evergreen,
    'Pacific resets never touch evergreen claims',
  )
  assert.equal(
    claimChallenge(nextWeek, 'ever-tower', pt('2026-11-09T09:00:00Z')),
    nextWeek,
    'no second grant after a reset',
  )
  assert.equal(
    claimChallenge(paid, 'ever-six-crews', now),
    paid,
    'no premature evergreen claims',
  )
  assert.deepEqual(
    restoreProgression(JSON.parse(JSON.stringify(paid)), now),
    paid,
    'a claimed mission survives the account round trip',
  )
  assert.equal(
    currentEvergreen(paid).find((m) => m.id === 'ever-tower')?.claimed,
    true,
  )

  // Server: claims go through the compare-and-swap account write, and story
  // bouts carry their kind and the fight's top card level into the ledger.
  const server = readFileSync('server/utils/slimeCityProgress.ts', 'utf8')
  assert.match(server, /claimChallenge\(state, id\)/)
  assert.match(server, /where: \{ userId, version: row\.version \}/)
  assert.match(
    server,
    /clashOutcome\(\s*id,\s*verified as never,\s*match\.mode,\s*\(match\.commands/,
  )
  assert.match(server, /claimTowerVictory\(state, seed as number/)
  const fight = createClash('catgirls', 'riot', 77)
  fight.victor = 'player'
  fight.levels.player = { lynx: 2, mau: 3 }
  const outcome = clashOutcome('m-1', fight, 'clash-tower')
  assert.equal(outcome.bout, 'tower')
  assert.equal(outcome.topLevel, 3)
  assert.equal(outcome.mode, 'clash', 'bouts still count as Clash wins')
  assert.equal(clashOutcome('m-2', fight, 'clash-alliance').bout, undefined)
  assert.equal(clashOutcome('m-3', fight).bout, undefined)
}

// kind_robots#6091 (Silas, 2026-11-28 PT): "Just meat. We don't need to
// separately give xp." Meat is the only reward; level comes from lifetime
// Meat earned, and older XP saves keep their level and spendable Meat.
{
  for (const quest of [...CHALLENGES, ...EVERGREEN_MISSIONS])
    assert.equal('xp' in quest, false, quest.id + ' pays Meat only')
  const legacy = {
    version: 1,
    meat: 130,
    xp: 900,
    cards: [...BASE_CARD_IDS],
    receipts: ['r-1'],
    daily: { key: pacificPeriod(now, 'daily'), crews: [], claimed: [] },
    weekly: { key: pacificPeriod(now, 'weekly'), crews: [], claimed: [] },
  }
  const restored = restoreProgression(legacy, now)
  assert.equal(restored.meat, 130, 'spendable Meat is untouched')
  assert.equal(restored.earned, 900, 'older XP seeds lifetime Meat')
  assert.equal(levelFor(restored.earned), levelFor(900), 'no level lost')
  assert.equal('xp' in restored, false, 'XP is not carried forward')
  assert.equal(
    restoreEarned({ xp: 20, meat: 75 }),
    75,
    'lifetime Meat never sits below the wallet',
  )
  assert.equal(restoreEarned({ earned: 500, xp: 9000, meat: 10 }), 500)
  assert.equal(
    restoreProgression({ ...legacy, xp: -5 }, now).meat,
    0,
    'a malformed older save still restores blank',
  )
  const roundTrip = restoreProgression(
    JSON.parse(JSON.stringify(restored)),
    now,
  )
  assert.equal(roundTrip.earned, 900)
  const bought = buyPack({ ...restored, meat: 200 }, 77)
  assert.equal(bought.earned, restored.earned, 'spending never lowers level')
  const paidFight = awardOutcome(
    restored,
    {
      victor: 'player',
      receipt: 'legacy-win',
      mode: 'clash',
      teamId: 'catgirls',
      plays: [],
      meat: 60,
    },
    now,
  )
  assert.equal(paidFight.meat, 190)
  assert.equal(paidFight.earned, 960)
  assert.doesNotMatch(paidFight.lastReward, /XP/)
}

// Level three is counted only when actually played at that level.
{
  const fight = createClash('catgirls', 'riot', 77)
  fight.hands.player = ['lynx']
  fight.levels.player.lynx = 2
  const second = playClash(fight, 'player', 'lynx', 0)
  assert.notEqual(second, fight)
  assert.equal(second.levels.player.lynx, 3)
  assert.equal(second.levelThreePlays?.player ?? 0, 0)
  const veteran = createClash('catgirls', 'riot', 78)
  veteran.hands.player = ['lynx']
  veteran.levels.player.lynx = 3
  const third = playClash(veteran, 'player', 'lynx', 0)
  assert.notEqual(third, veteran)
  assert.equal(third.levelThreePlays?.player, 1)
  third.victor = 'player'
  const outcome = clashOutcome('level-three', third)
  assert.equal(outcome.levelThreePlays, 1)
  let state = fresh
  for (let i = 0; i < 5; i++) {
    state = awardOutcome(state, { ...outcome, receipt: 'lv3-' + i }, now)
    assert.equal(state.daily.levelThreePlays, i + 1)
    assert.equal(
      currentChallenges(state, now).find((c) => c.id === 'daily-summons')
        ?.ready,
      i === 4,
    )
  }
  const paid = claimChallenge(state, 'daily-summons', now)
  assert.equal(paid.meat, state.meat + 25)
  assert.equal(claimChallenge(paid, 'daily-summons', now), paid)
  assert.equal(restoreProgression(paid, now).daily.levelThreePlays, 5)
  const reset = refreshPeriods(paid, pt('2026-10-31T07:01:00Z'))
  assert.equal(reset.daily.levelThreePlays, 0)
  assert.equal(reset.weekly.levelThreePlays, 5)
}

// Historical and newly verified Journey battles count distinct canonical rivals.
{
  const rivals = TEAMS.filter((team) => team.id !== 'catgirls')
  const rows = rivals.map((team) => ({
    mode: 'clash-campaign',
    teamId: 'catgirls',
    foeId: team.id,
    result: 'player',
    count: 3,
  }))
  const incomplete = mergeVerifiedBouts(fresh, rows.slice(0, 4))
  assert.equal(
    claimChallenge(incomplete, 'ever-journey-catgirls', now),
    incomplete,
  )
  const completed = mergeVerifiedBouts(incomplete, [
    ...rows,
    {
      mode: 'clash-campaign',
      teamId: 'catgirls',
      foeId: 'catgirls',
      result: 'player',
      count: 1,
    },
    {
      mode: 'clash-tower',
      teamId: 'riot',
      foeId: 'catgirls',
      result: 'player',
      count: 5,
    },
    {
      mode: 'clash-tower',
      teamId: 'riot',
      foeId: 'catgirls',
      result: 'enemy',
      count: 5,
    },
  ])
  assert.equal(completed.evergreen.campaignRivals.catgirls?.length, 5)
  assert.equal(completed.evergreen.towerFights, 10)
  assert.equal(completed.evergreen.towerWins, 5)
  const mission = (id: string) =>
    currentEvergreen(completed).find((m) => m.id === id)
  assert.equal(mission('ever-journey-catgirls'), undefined)
  assert.equal(mission('ever-journey-ironjaw'), undefined)
  assert.ok(
    SHELVED_JOURNEY_MISSIONS.some((m) => m.id === 'ever-journey-catgirls'),
  )
  assert.equal(mission('ever-tower-starter-catgirls')?.ready, false)
  assert.equal(mission('ever-tower-regular')?.ready, true)
  assert.equal(mission('ever-tower-veteran')?.ready, true)
  const paid = claimChallenge(completed, 'ever-journey-catgirls', now)
  assert.equal(paid, completed)
  assert.equal(claimChallenge(paid, 'ever-tower-starter-catgirls', now), paid)
  assert.deepEqual(restoreProgression(paid, now), paid)
}

// Starter victories are full-run milestones, not single fights or Journey wins.
{
  let save = freshTower()
  for (const team of TEAMS) {
    const starter = towerFactionStarter(team.id)
    const id = 'ever-tower-starter-' + team.id
    const run = startTower(starter, 42, save.meta, undefined, [], true, team.id)
    assert.equal(run.starterFaction, team.id)
    assert.deepEqual(run.deck.cards, soloStarter(team.id))
    assert.equal(claimTowerStarterMission(save, id), save)
    const lost = awardTowerVictory({
      ...save,
      run: { ...run, phase: 'failed' },
    })
    assert.equal(lost.meta.starterVictories?.includes(team.id) ?? false, false)
    save = awardTowerVictory({
      ...save,
      run: { ...run, floor: TOWER_FLOORS, phase: 'complete' },
    })
    const mission = currentEvergreen(fresh, save.meta).find((m) => m.id === id)!
    assert.equal(mission.ready, true)
    assert.equal(claimChallenge(fresh, id, now), fresh)
    const before = save.meta.cinders
    const paid = claimTowerStarterMission(save, id)
    assert.equal(paid.meta.cinders, before + TOWER_STARTER_CINDERS)
    assert.equal(claimTowerStarterMission(paid, id), paid)
    assert.equal(
      currentEvergreen(fresh, paid.meta).find((m) => m.id === id)?.claimed,
      true,
    )
    save = { ...paid, run: null }
    assert.ok(validTowerSave(JSON.parse(JSON.stringify(save))))
  }
  assert.equal(save.meta.starterVictories?.length, TEAMS.length)
  assert.equal(save.meta.starterClaims?.length, TEAMS.length)
}

// Six themed slots, stable selection, progress carried, and no same-window rerolls.
{
  const starting = newProgression(now)
  const board = currentChallenges(starting, now)
  for (const period of ['daily', 'weekly']) {
    const quests = board.filter((quest) => quest.period === period)
    assert.equal(quests.length, 6)
    assert.equal(
      new Set(quests.map((quest) => challengeTheme(quest.id))).size,
      6,
    )
  }
  assert.deepEqual(currentChallenges(newProgression(now), now), board)
  assert.ok(ROTATING_CHALLENGES.length > 40)
  const played = awardBattle(fresh, battle(9901, 'player'), now)
  const dailyEntry = currentChallenges(played, now).find(
    (quest) => quest.id === 'daily-entry',
  )!
  assert.equal(dailyEntry.value, 1)
  const dropId = 'daily-victor'
  const dropped = cancelChallenge(played, dropId, now)
  assert.equal(dropped.meat, played.meat)
  assert.equal(cancelChallenge(dropped, dropId, now), dropped)
  assert.equal(claimChallenge(dropped, dropId, now), dropped)
  assert.equal(cancelChallenge(dropped, 'ever-first-win', now), dropped)
  assert.equal(
    currentChallenges(dropped, now).find((quest) => quest.id === dropId)
      ?.cancelled,
    true,
  )
  assert.equal(
    currentChallenges(dropped, now).filter((quest) => quest.period === 'daily')
      .length,
    6,
  )
  assert.deepEqual(
    restoreProgression(JSON.parse(JSON.stringify(dropped)), now),
    dropped,
  )
  const tomorrow = pt('2026-10-31T07:01:00Z')
  const refreshed = refreshPeriods(dropped, tomorrow)
  const freshBoard = currentChallenges(refreshed, tomorrow)
  assert.equal(freshBoard.find((quest) => quest.id === 'daily-entry')?.value, 1)
  const replacement = freshBoard.find(
    (quest) => challengeTheme(quest.id) === dropId,
  )!
  assert.notEqual(replacement.id, dropId)
  assert.equal(replacement.value, 0)
  assert.equal(replacement.cancelled, false)
  assert.equal(refreshed.daily.cancelled.length, 0)
  assert.deepEqual(refreshed.weekly, dropped.weekly)
  const paidBoard = refreshPeriods(claimed, tomorrow)
  assert.notEqual(
    paidBoard.daily.slots.find(
      (slot) => challengeTheme(slot.id) === 'daily-entry',
    )?.id,
    'daily-entry',
  )
  assert.equal(paidBoard.daily.claimed.length, 0)
  const weekly = cancelChallenge(dropped, 'weekly-battles', now)
  assert.equal(
    refreshPeriods(weekly, tomorrow).weekly.cancelled.includes(
      'weekly-battles',
    ),
    true,
  )
  const monday = pt('2026-11-02T08:01:00Z')
  const nextWeek = refreshPeriods(weekly, monday)
  assert.notEqual(
    nextWeek.weekly.slots.find(
      (slot) => challengeTheme(slot.id) === 'weekly-battles',
    )?.id,
    'weekly-battles',
  )
  assert.equal(nextWeek.weekly.cancelled.length, 0)
  assert.ok(ROTATING_CHALLENGES.every((quest) => slimeBountyArtId(quest.id)))
  assert.match(slimeBoard, /lab\.cancelReward\(id\)/)
}

// Slime Board reset windows: daily at Pacific midnight, weekly into Monday.
{
  const hours = (ms: number | null) => (ms ?? -1) / 3_600_000
  // Saturday 2026-11-28 12:00 PST.
  assert.equal(
    hours(msUntilReset('daily', new Date('2026-11-28T20:00:00Z'))),
    12,
  )
  assert.equal(
    hours(msUntilReset('weekly', new Date('2026-11-28T20:00:00Z'))),
    36,
  )
  // Sunday 23:30 PST: both roll over in 30 minutes.
  const late = new Date('2026-11-30T07:30:00Z')
  assert.equal(hours(msUntilReset('daily', late)), 0.5)
  assert.equal(hours(msUntilReset('weekly', late)), 0.5)
  assert.equal(pacificPeriod(late, 'weekly'), '2026-11-23')
  // Monday 00:30 PST: a fresh week with almost seven days to run.
  const monday = new Date('2026-11-30T08:30:00Z')
  assert.equal(pacificPeriod(monday, 'weekly'), '2026-11-30')
  assert.equal(hours(msUntilReset('weekly', monday)), 167.5)
  assert.equal(msUntilReset('evergreen', monday), null)
}

// The Slime Board (kind_robots#6091): one board at a time, art per bounty,
// Meat only, a claim affordance only when claimable, and motion that calms.
{
  const slimeBoard = readFileSync(
    'components/slime-city-slime-board.vue',
    'utf8',
  )
  for (const tab of ['daily', 'weekly', 'evergreen'])
    assert.match(slimeBoard, new RegExp(`id: '${tab}'`))
  assert.match(slimeBoard, /role="tablist"/)
  assert.match(slimeBoard, /v-if="lab\.boardTab !== 'packs'"/)
  assert.match(slimeBoard, /slimeBountyArtId\(quest\.id\)/)
  assert.match(slimeBoard, /<button\s+v-if="quest\.ready"/)
  assert.match(slimeBoard, /Math\.min\(quest\.value, quest\.target\)/)
  assert.match(slimeBoard, /prefers-reduced-motion: reduce/)
  assert.match(slimeBoard, /lab\.reducedMotion/)
  assert.doesNotMatch(slimeBoard, /\bXP\b|\.xp\b/)
  assert.doesNotMatch(slimeBoard, /<svg/)
  assert.equal(slimeArtId('rewards', 'meat'), 280961)
  // Silas, 2026-11-28 PT: "if we need 5 faction wins ... it should show how
  // close they are x/5. Same for playing x different factions, playing x
  // cards, etc." Every bounty names what it counts.
  for (const quest of [...CHALLENGES, ...EVERGREEN_MISSIONS])
    assert.ok(bountyUnit(quest.metric, quest.target).length > 2, quest.id)
  assert.equal(bountyUnit('factionWins', 3), 'FACTION WINS')
  assert.equal(bountyUnit('factionWins', 1), 'FACTION WIN')
  assert.equal(bountyUnit('crews', 3), 'DIFFERENT CREWS')
  assert.equal(bountyUnit('plays', 24), 'CARDS PLAYED')
  assert.match(
    slimeBoard,
    /\{\{ bountyUnit\(quest\.metric, quest\.target\) \}\}/,
  )
  assert.match(slimeBoard, /<small>\/\{\{ quest\.target \}\}<\/small>/)
  // Paid bounties stay on the board until the next reset.
  assert.doesNotMatch(slimeBoard, /lab\.showPaidBounties/)
  assert.match(slimeBoard, /grayscale\(1\)/)
  assert.match(slimeBoard, /data-testid="slime-board-all-paid"/)
  assert.match(slimeBoard, /v-for="quest in visibleQuests"/)
  for (const quest of [...CHALLENGES, ...EVERGREEN_MISSIONS])
    assert.ok(
      slimeBountyArtId(quest.id),
      quest.id + ' resolves to delivered Slime City artwork',
    )
  const icons = [...CHALLENGES, ...EVERGREEN_MISSIONS].map((quest) =>
    slimeBountyArtId(quest.id),
  )
  assert.equal(new Set(icons).size, icons.length, 'no two bounties share art')
  assert.equal(
    slimeBountyArtId('daily-entry'),
    slimeArtId('rewards', 'daily-entry'),
  )
  for (const team of TEAMS)
    assert.equal(
      slimeBountyArtId('ever-tower-starter-' + team.id),
      slimeArtId('crews', team.id),
    )
}

// t-106: a full Tower climb pays once, only from floors the server recorded.
{
  const now = new Date('2026-12-02T20:00:00Z')
  const towerWin = (
    floor: number,
    seed = 4242,
    victor: 'player' | 'enemy' = 'player',
  ) => ({
    victor,
    receipt: JSON.stringify(['clash', 'tower-' + seed + '-' + floor + victor]),
    mode: 'clash',
    teamId: 'catgirls' as const,
    plays: ['lynx'],
    bout: 'tower',
    towerRun: { seed, floor },
  })
  let state = newProgression(now)
  assert.ok(towerVictoryProblem(state, 4242), 'nothing verified yet')
  state = awardOutcome(state, towerWin(11), now)
  assert.match(towerVictoryProblem(state, 4242), /too few/)
  state = awardOutcome(state, towerWin(5, 4242, 'enemy'), now)
  assert.deepEqual(state.towerRuns?.[0]?.floors, [11], 'a loss records nothing')
  for (const floor of [0, 3, 6, 9])
    state = awardOutcome(state, towerWin(floor), now)
  assert.equal(towerVictoryProblem(state, 4242), '')
  assert.ok(towerVictoryProblem(state, 9999), 'another climb is not verified')
  const paid = claimTowerVictory(state, 4242, 77)
  assert.equal(paid.meat, state.meat + TOWER_VICTORY_MEAT)
  assert.equal(paid.cards.length, state.cards.length + 1)
  assert.ok(paid.lastTowerCard && !state.cards.includes(paid.lastTowerCard))
  assert.equal(claimTowerVictory(paid, 4242, 78), paid, 'paid once per climb')
  assert.match(towerVictoryProblem(paid, 4242), /already/)
  // Restore keeps the verified floors and the awarded card.
  const restored = restoreProgression(JSON.parse(JSON.stringify(paid)), now)
  assert.deepEqual(restored.towerRuns, paid.towerRuns)
  assert.equal(restored.lastTowerCard, paid.lastTowerCard)
  // A full collection doubles the Meat instead.
  const complete = { ...state, cards: CARDS.map((card) => card.id) }
  const bonus = claimTowerVictory(complete, 4242, 5)
  assert.equal(bonus.meat, complete.meat + TOWER_VICTORY_MEAT * 2)
  assert.equal(bonus.lastTowerCard, null)
  // Only the last few climbs are remembered.
  let many = newProgression(now)
  for (let seed = 1; seed <= TOWER_RUN_MEMORY + 3; seed++)
    many = awardOutcome(many, towerWin(11, seed), now)
  assert.equal(many.towerRuns?.length, TOWER_RUN_MEMORY)
}

console.log(
  'Slime City rewards: Pacific day/week resets, capped CPU Meat, Meat-only levels with legacy XP saves, claims, evergreen missions, rare-led packs from the non-starter pool, duplicate Meat refunds PASS',
)

// Sandbox purchase reference ledger, deliberately never bound to live balances.
{
  assert.equal(MEAT_BUNDLES.length, 5)
  assert.ok(MEAT_BUNDLES.every((bundle) => bundle.meat % PACK_COST === 0))
  assert.equal(
    new Set(MEAT_BUNDLES.map((bundle) => meatBundleSku(bundle.id))).size,
    5,
  )
  assert.equal(meatBundleForSku('arbitrary'), undefined)
  const receipt = {
    environment: 'sandbox',
    provider: 'apple',
    transactionId: 'test-tx-1',
    accountId: 42,
    sku: meatBundleSku('snack'),
    status: 'paid',
  } as const
  const initial = emptySandboxMeatLedger()
  assert.throws(() => settleSandboxMeat(initial, receipt, 42))
  assert.throws(() => settleSandboxMeat(initial, receipt, 43, true))
  assert.throws(() =>
    settleSandboxMeat(initial, { ...receipt, accountId: 10 }, 10, true),
  )
  assert.equal(
    settleSandboxMeat(initial, { ...receipt, status: 'pending' }, 42, true),
    initial,
  )
  const credited = settleSandboxMeat(initial, receipt, 42, true)
  assert.equal(credited.balances[42], 100)
  assert.equal(initial.balances[42], undefined)
  assert.equal(settleSandboxMeat(credited, receipt, 42, true), credited)
  assert.throws(() =>
    settleSandboxMeat(credited, { ...receipt, accountId: 43 }, 43, true),
  )
  assert.throws(() =>
    settleSandboxMeat(
      credited,
      { ...receipt, sku: meatBundleSku('vat') },
      42,
      true,
    ),
  )
  const reversed = settleSandboxMeat(
    credited,
    { ...receipt, status: 'revoked' },
    42,
    true,
  )
  assert.equal(reversed.balances[42], 0)
  assert.equal(settleSandboxMeat(reversed, receipt, 42, true), reversed)
  const earlyRefund = settleSandboxMeat(
    initial,
    { ...receipt, status: 'revoked' },
    42,
    true,
  )
  assert.equal(settleSandboxMeat(earlyRefund, receipt, 42, true), earlyRefund)
  const spent = { ...credited, balances: { 42: 20 } }
  const debt = settleSandboxMeat(
    spent,
    { ...receipt, status: 'revoked' },
    42,
    true,
  )
  assert.equal(debt.refundDebt[42], 80)
  assert.equal(debt.balances[42], 0)
  const recovered = settleSandboxMeat(
    debt,
    { ...receipt, transactionId: 'test-tx-2' },
    42,
    true,
  )
  assert.equal(recovered.refundDebt[42], 0)
  assert.equal(recovered.balances[42], 20)
}

// The explicit accounting marker stops paid balances from becoming earned XP.
// Unmarked historic saves still restore their original level.
{
  const legacy = { ...newProgression(now), meat: 600, earned: 45 }
  assert.equal(restoreProgression(legacy, now).earned, 600)
  const prepared = {
    ...legacy,
    meatAccounting: 'earned-separate' as const,
  }
  const restored = restoreProgression(JSON.parse(JSON.stringify(prepared)), now)
  assert.equal(restored.meat, 600)
  assert.equal(restored.earned, 45)
  assert.equal(restored.meatAccounting, 'earned-separate')
  assert.equal(levelFor(restored.earned), 1)
  assert.equal(
    restoreProgression({ ...prepared, meatAccounting: 'invalid' }, now).earned,
    600,
  )
}

// A real, temporary SQL database exercises unique receipts and atomic writes.
// No production database or credentials are involved.
{
  const dir = mkdtempSync(join(tmpdir(), 'slime-meat-'))
  const filename = join(dir, 'sandbox.sqlite')
  const receipt = {
    environment: 'sandbox',
    provider: 'google',
    transactionId: 'sandbox-receipt-1',
    accountId: 42,
    sku: meatBundleSku('sack'),
    status: 'paid',
  } as const
  assert.throws(() => openSandboxMeatDatabase(filename))
  const first = openSandboxMeatDatabase(filename, true)
  const second = openSandboxMeatDatabase(filename, true)
  const observer = new DatabaseSync(filename)
  try {
    assert.deepEqual(first.settle(receipt, 42), {
      balance: 600,
      refundDebt: 0,
    })
    assert.deepEqual(second.settle(receipt, 42), first.wallet(42))
    assert.throws(() => second.settle({ ...receipt, accountId: 43 }, 43))
    assert.equal(second.wallet(43).balance, 0)
    const row = observer
      .prepare('SELECT transactionId FROM sandbox_receipt')
      .get()
    assert.notEqual(row?.transactionId, receipt.transactionId)
    assert.equal(String(row?.transactionId).length, 64)

    // A fault between receipt and wallet writes must roll both back.
    observer.exec(`
      CREATE TRIGGER fail_wallet BEFORE UPDATE ON sandbox_wallet
      BEGIN SELECT RAISE(ABORT, 'test wallet failure'); END;
    `)
    const next = { ...receipt, transactionId: 'sandbox-receipt-2' }
    assert.throws(() => first.settle(next, 42), /test wallet failure/)
    assert.equal(first.wallet(42).balance, 600)
    assert.equal(
      observer.prepare('SELECT COUNT(*) AS n FROM sandbox_receipt').get()?.n,
      1,
    )
    observer.exec('DROP TRIGGER fail_wallet')
    assert.equal(second.settle(next, 42).balance, 1200)
    assert.equal(
      first.settle({ ...receipt, status: 'revoked' }, 42).balance,
      600,
    )
    assert.equal(second.settle(receipt, 42).balance, 600)
  } finally {
    observer.close()
    second.close()
    first.close()
  }
  const reopened = openSandboxMeatDatabase(filename, true)
  try {
    assert.equal(reopened.wallet(42).balance, 600)
    assert.equal(reopened.settle(receipt, 42).balance, 600)
  } finally {
    reopened.close()
    rmSync(dir, { recursive: true, force: true })
  }
}
console.log('Slime City durable sandbox receipts and earned accounting PASS')
