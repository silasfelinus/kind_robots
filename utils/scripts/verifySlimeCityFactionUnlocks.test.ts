// Faction unlocks (Silas, 2026-12-03 PT): "We start with only the catgirls
// unlocked. Each time they win a game they unlock a new faction. Each of the
// faction card and deck sets doesn't unlock until they open the faction.
// Buying packs doesn't open until their fifth win. We need artistic screens
// to show these unlocks when they happen."
//
// Covers the unlock order from lifetime wins, grandfathered saves, the
// server's pack gate and locked-crew deck refusals (CPU and PvP, through an
// in-memory Prisma double), and the reveal queue.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BASE_CARD_IDS, COLLECTION_EDITION } from '../slimeCity/baseCollection'
import { allianceStarter } from '../slimeCity/alliance'
import { clashDeck } from '../slimeCity/clash'
import {
  FACTION_UNLOCK_ORDER,
  PACK_UNLOCK_WINS,
  STARTING_FACTION,
  earnedUnlockReveals,
  factionLockHint,
  factionUnlocked,
  lockedDeckProblem,
  packGateText,
  packsOpen,
  pendingUnlockReveals,
  unlockReveal,
  unlockedFactions,
  winsToUnlockFaction,
} from '../slimeCity/factionUnlocks'
import {
  PACK_COST,
  PACK_POOL,
  awardOutcome,
  buyPack,
  canBuyPack,
  newProgression,
  restoreProgression,
  type BattleOutcome,
  type Progression,
} from '../slimeCity/progression'
import { TEAMS, type TeamId } from '../slimeCity/prototypes'

const now = new Date('2026-12-03T20:00:00Z')
const outcome = (
  receipt: string,
  victor: BattleOutcome['victor'] = 'player',
): BattleOutcome => ({
  victor,
  receipt,
  mode: 'clash',
  format: 'solo',
  teamId: 'catgirls',
  plays: [],
})
const ownsCrew = (state: Progression, team: TeamId) =>
  clashDeck(team).every((id) => state.cards.includes(id))

// 1. A brand-new account owns only the Gene Riot Catgirls.
const fresh = newProgression(now)
assert.equal(STARTING_FACTION, 'catgirls')
assert.deepEqual(unlockedFactions(fresh), ['catgirls'])
assert.equal(fresh.cards.length, 20)
assert.deepEqual([...fresh.cards].sort(), [...clashDeck('catgirls')].sort())
assert.equal(fresh.legacyUnlocks, undefined)
assert.equal(fresh.collection, COLLECTION_EDITION)
assert.equal(COLLECTION_EDITION, 5)
for (const team of FACTION_UNLOCK_ORDER)
  assert.equal(ownsCrew(fresh, team), false, team + ' starts locked')

// 2. Each win opens the next crew in the fixed order; five open all six.
assert.deepEqual(FACTION_UNLOCK_ORDER, [
  'bloodfairies',
  'ironjaw',
  'riot',
  'undertow',
  'exchange',
])
let state = fresh
for (let win = 1; win <= 6; win++) {
  state = awardOutcome(state, outcome('win-' + win), now)
  const open = unlockedFactions(state)
  assert.equal(state.victories, win)
  assert.equal(open.length, Math.min(6, win + 1), 'win ' + win)
  assert.deepEqual(open, [
    'catgirls',
    ...FACTION_UNLOCK_ORDER.slice(0, Math.min(5, win)),
  ])
  for (const team of open)
    assert.ok(ownsCrew(state, team), team + ' cards arrive at win ' + win)
  assert.equal(new Set(state.cards).size, state.cards.length, 'no duplicates')
  assert.equal(packsOpen(state), win >= PACK_UNLOCK_WINS)
}
assert.equal(state.cards.length, BASE_CARD_IDS.length)
// Settling the same receipt twice changes nothing; losses and draws open
// nothing.
const once = awardOutcome(fresh, outcome('same'), now)
assert.equal(awardOutcome(once, outcome('same'), now), once)
const lost = awardOutcome(fresh, outcome('loss', 'enemy'), now)
const drew = awardOutcome(lost, outcome('draw', 'draw'), now)
assert.deepEqual(unlockedFactions(drew), ['catgirls'])
assert.equal(drew.cards.length, 20)
// The same Meat as before: unlocks never change a payout.
assert.equal(once.meat, 45)
assert.equal(lost.meat, 10)
// Wins-to-go hints count from the lifetime total.
assert.equal(winsToUnlockFaction(fresh, 'bloodfairies'), 1)
assert.equal(winsToUnlockFaction(fresh, 'exchange'), 5)
assert.equal(winsToUnlockFaction(once, 'ironjaw'), 1)
assert.equal(winsToUnlockFaction(once, 'bloodfairies'), 0)
assert.equal(factionLockHint(fresh, 'riot'), 'Win 3 more to unlock')
assert.equal(factionLockHint(once, 'bloodfairies'), '')
assert.match(lockedDeckProblem(fresh, 'riot'), /ANARKISS is locked/)
assert.match(lockedDeckProblem(fresh, 'catgirls', 'undertow'), /locked/)
assert.equal(lockedDeckProblem(once, 'catgirls', 'bloodfairies'), '')
// Restore is idempotent and derives the cards from the win count alone.
const twoWins = awardOutcome(once, outcome('two'), now)
const reloaded = restoreProgression(JSON.parse(JSON.stringify(twoWins)), now)
assert.deepEqual(unlockedFactions(reloaded), [
  'catgirls',
  'bloodfairies',
  'ironjaw',
])
assert.equal(reloaded.cards.length, 60)
assert.equal(reloaded.legacyUnlocks, undefined)
assert.deepEqual(restoreProgression(reloaded, now).cards, reloaded.cards)
// A tampered save cannot keep starter cards of a crew it has not opened.
const tampered = restoreProgression(
  { ...fresh, cards: [...BASE_CARD_IDS] },
  now,
)
assert.equal(tampered.cards.length, 20)

// 3. Grandfathering: any save stamped before edition 5 keeps everything.
for (const edition of [undefined, 3, 4]) {
  const raw: Record<string, unknown> = { ...fresh, cards: [] }
  if (edition === undefined) delete raw.collection
  else raw.collection = edition
  delete raw.victories
  const legacy = restoreProgression(raw, now)
  assert.equal(legacy.legacyUnlocks, true, 'edition ' + edition)
  assert.equal(legacy.cards.length, BASE_CARD_IDS.length)
  assert.equal(unlockedFactions(legacy).length, TEAMS.length)
  assert.equal(packsOpen(legacy), true)
  assert.equal(canBuyPack({ ...legacy, meat: PACK_COST }), true)
  assert.deepEqual(earnedUnlockReveals(legacy), [], 'no reveals to replay')
  // Restamped as edition 5, it stays grandfathered on every later load.
  const again = restoreProgression(JSON.parse(JSON.stringify(legacy)), now)
  assert.equal(again.collection, COLLECTION_EDITION)
  assert.equal(again.legacyUnlocks, true)
  assert.equal(again.cards.length, BASE_CARD_IDS.length)
}
// Cards a grandfathered save opened in packs stay.
const opener = restoreProgression(
  { ...fresh, collection: 4, cards: [PACK_POOL[0]!.id] },
  now,
)
assert.ok(opener.cards.includes(PACK_POOL[0]!.id))

// 4. The pack gate: no packs before the fifth win, whatever the wallet.
const rich = { ...fresh, meat: PACK_COST * 10 }
assert.equal(canBuyPack(rich), false)
assert.equal(buyPack(rich, 7), rich, 'buyPack refuses a gated account')
assert.equal(packGateText(fresh), 'Packs open after your 5th win (5 to go)')
const fourWins = [1, 2, 3, 4].reduce(
  (acc, n) => awardOutcome(acc, outcome('gate-' + n), now),
  fresh,
)
assert.equal(packGateText(fourWins), 'Packs open after your 5th win (1 to go)')
assert.equal(canBuyPack({ ...fourWins, meat: PACK_COST }), false)
const fiveWins = awardOutcome(fourWins, outcome('gate-5'), now)
assert.equal(packGateText(fiveWins), '')
assert.equal(canBuyPack({ ...fiveWins, meat: PACK_COST }), true)
const bought = buyPack({ ...fiveWins, meat: PACK_COST }, 99)
assert.ok(bought.lastPack.every((id) => PACK_POOL.some((c) => c.id === id)))

// 5. Reveal queue: a new player sees the welcome; each win queues its crew;
// the fifth also queues the pack shop; seen reveals never replay; a new
// device takes what was already earned as seen.
assert.deepEqual(pendingUnlockReveals(fresh, null).pending, [
  'welcome-catgirls',
])
assert.deepEqual(pendingUnlockReveals(fresh, null).seen, [])
assert.deepEqual(pendingUnlockReveals(once, ['welcome-catgirls']).pending, [
  'faction-bloodfairies',
])
// A guest claim at sign-in can bank several wins at once: they queue.
assert.deepEqual(pendingUnlockReveals(fiveWins, ['welcome-catgirls']).pending, [
  'faction-bloodfairies',
  'faction-ironjaw',
  'faction-riot',
  'faction-undertow',
  'faction-exchange',
  'packs-open',
])
const newDevice = pendingUnlockReveals(twoWins, null)
assert.deepEqual(newDevice.pending, [])
assert.deepEqual(newDevice.seen, [
  'welcome-catgirls',
  'faction-bloodfairies',
  'faction-ironjaw',
])
assert.deepEqual(
  pendingUnlockReveals(
    awardOutcome(twoWins, outcome('three'), now),
    newDevice.seen,
  ).pending,
  ['faction-riot'],
)
const riot = unlockReveal('faction-riot')
assert.equal(riot.headline, 'FACTION UNLOCKED')
assert.equal(riot.title, 'ANARKISS')
assert.equal(riot.team, 'riot')
assert.ok(riot.tagline.length > 20 && riot.tagline.length < 160)
assert.equal(unlockReveal('packs-open').headline, 'MEAT PACKS UNLOCKED')
assert.equal(unlockReveal('welcome-catgirls').headline, 'YOUR CREW')
for (const team of TEAMS) {
  const key = team.id === 'catgirls' ? 'welcome-catgirls' : `faction-${team.id}`
  assert.ok(unlockReveal(key as never).tagline, team.id + ' has a tagline')
}
assert.equal(factionUnlocked(fresh, 'catgirls'), true)

// 6. Server enforcement through the real services and a Prisma double.
type AccountRow = { userId: number; data: unknown; version: number }
const accounts = new Map<number, AccountRow>()
const matches: { id: string; data: Record<string, unknown> }[] = []
const clone = <T>(value: T): T => structuredClone(value)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fake: any = {
  $extends: () => fake,
  $queryRaw: async () => [],
  $transaction: <T>(fn: (tx: unknown) => Promise<T>) => fn(fake),
  user: { findUnique: async () => ({ id: 1, username: 'qa' }) },
  notification: { create: async () => ({}) },
  userRelation: { findFirst: async () => null },
  slimeCityAccount: {
    findUnique: async ({ where }: { where: { userId: number } }) =>
      clone(accounts.get(where.userId) ?? null),
    findUniqueOrThrow: async ({ where }: { where: { userId: number } }) => {
      const row = accounts.get(where.userId)
      assert.ok(row, 'account row exists')
      return clone(row)
    },
    upsert: async ({
      where,
      create,
    }: {
      where: { userId: number }
      create: { userId: number; data: unknown }
    }) => {
      if (!accounts.has(where.userId))
        accounts.set(where.userId, { ...clone(create), version: 0 })
      return clone(accounts.get(where.userId)!)
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: { userId: number; version: number }
      data: { data: unknown }
    }) => {
      const row = accounts.get(where.userId)
      if (!row || row.version !== where.version) return { count: 0 }
      row.data = clone(data.data)
      row.version += 1
      return { count: 1 }
    },
  },
  slimeCityMatch: {
    groupBy: async () => [],
    count: async () => 0,
    findUnique: async () => null,
    create: async ({ data }: { data: Record<string, unknown> }) => {
      const id =
        '00000000-0000-4000-8000-' + String(matches.length).padStart(12, '0')
      matches.push({ id, data: clone(data) })
      return { id, ...clone(data) }
    },
  },
}
process.env.DATABASE_URL ??= 'mysql://user:pass@127.0.0.1:3306/kindrobots'
;(globalThis as { prisma?: unknown }).prisma = fake
// The auth guard reads Nuxt's runtime config at import; these services are
// called directly here, so an empty config stands in.
;(globalThis as { useRuntimeConfig?: () => object }).useRuntimeConfig ??=
  () => ({})
const { buySlimeCityPack, startSlimeCityCpuMatch, SLIME_CITY_GUEST_USER_ID } =
  await import('../../server/utils/slimeCityProgress')
const { createSlimeCityDuel } = await import('../../server/utils/slimeCityPvp')

async function refused(work: Promise<unknown>, status: number, text: RegExp) {
  await assert.rejects(
    work,
    (error: { statusCode?: number; message?: string }) => {
      assert.equal(error.statusCode, status, error.message)
      assert.match(error.message ?? '', text)
      return true
    },
  )
}
const solo = (team: TeamId) => ({ format: 'solo', cards: clashDeck(team) })
const NEW = 41
const VETERAN = 42
const FIVE = 43
accounts.set(NEW, { userId: NEW, data: { ...fresh, meat: 1000 }, version: 0 })
accounts.set(VETERAN, {
  userId: VETERAN,
  data: { ...fresh, collection: 4, meat: 1000 },
  version: 0,
})
accounts.set(FIVE, {
  userId: FIVE,
  data: { ...fiveWins, meat: 1000 },
  version: 0,
})

// Packs: refused before the fifth win, sold after it and to veterans.
await refused(
  buySlimeCityPack(NEW),
  403,
  /Packs open after your 5th win \(5 to go\)/,
)
assert.equal(accounts.get(NEW)!.version, 0, 'a refused pack writes nothing')
assert.equal((await buySlimeCityPack(VETERAN)).opened, 1)
assert.equal((await buySlimeCityPack(FIVE)).opened, 1)
// An account with no row yet is brand new: gated too.
await refused(buySlimeCityPack(77), 403, /5 to go/)

// CPU reward matches: a locked crew cannot lead or ally; the rival can be
// anyone; veterans and guests keep every crew.
const started = await startSlimeCityCpuMatch(NEW, 'catgirls', solo('catgirls'))
assert.equal(started.teamId, 'catgirls')
await refused(
  startSlimeCityCpuMatch(NEW, 'riot', solo('riot')),
  403,
  /ANARKISS is locked\. Win 3 more to unlock/,
)
await refused(
  startSlimeCityCpuMatch(NEW, 'catgirls', {
    format: 'alliance',
    deck: allianceStarter('catgirls', 'bloodfairies'),
  }),
  403,
  /QUEEN PIN & THE BLOODFAIRIES is locked/,
)
const campaignBout = { kind: 'campaign', bosses: { player: 46, enemy: 34 } }
await refused(
  startSlimeCityCpuMatch(
    NEW,
    'ironjaw',
    { ...solo('ironjaw'), bout: campaignBout },
    'catgirls',
  ),
  403,
  /locked/,
)
const boutRival = await startSlimeCityCpuMatch(
  NEW,
  'catgirls',
  { ...solo('catgirls'), bout: campaignBout },
  'exchange',
)
assert.equal(boutRival.foeId, 'exchange', 'a locked crew can be the rival')
// The crew lock runs before the Tower skips its card-ownership check.
const service = readFileSync('server/utils/slimeCityProgress.ts', 'utf8')
assert.ok(
  service.indexOf('lockedDeckProblem(') <
    service.indexOf("clash.bout?.kind !== 'tower'"),
)
// Once the crew opens, the same deck is welcome.
assert.equal(
  (
    await startSlimeCityCpuMatch(FIVE, 'catgirls', {
      format: 'alliance',
      deck: allianceStarter('catgirls', 'bloodfairies'),
    })
  ).teamId,
  'catgirls',
)
assert.equal(
  (await startSlimeCityCpuMatch(VETERAN, 'riot', solo('riot'))).teamId,
  'riot',
)
assert.equal(
  (await startSlimeCityCpuMatch(FIVE, 'exchange', solo('exchange'))).teamId,
  'exchange',
)
assert.equal(
  (
    await startSlimeCityCpuMatch(
      SLIME_CITY_GUEST_USER_ID,
      'undertow',
      solo('undertow'),
    )
  ).teamId,
  'undertow',
  'the server cannot see guest unlocks, so guests field any base deck',
)

// PvP: a locked crew cannot open a duel, with or without a deck.
await refused(createSlimeCityDuel(NEW, 'riot', undefined, true), 403, /locked/)
await refused(
  createSlimeCityDuel(NEW, 'riot', undefined, true, undefined, solo('riot')),
  403,
  /locked/,
)
const duel = await createSlimeCityDuel(
  NEW,
  'catgirls',
  undefined,
  true,
  undefined,
  solo('catgirls'),
)
assert.equal(duel.stage, 'waiting')

// PvP settlement counts a fair duel win toward unlocks.
const pvpSource = readFileSync('server/utils/slimeCityPvp.ts', 'utf8')
assert.match(
  pvpSource,
  /recordVictory\(before, questOutcome\.victor === 'player'\)/,
)

// 7. The client offers only open crews and shows the rest locked.
const store = readFileSync('stores/slimeCity.ts', 'utf8')
assert.match(store, /if \(factionLocked\(id\)\) \{/, 'chooseTeam refuses')
assert.match(store, /if \(factionLocked\(ally\)\) \{/, 'setDeckAlly refuses')
assert.match(store, /recordGuestWin\(\)/, 'guest wins open crews locally')
for (const file of [
  'components/slime-city-crew-select.vue',
  'components/slime-city-vs.vue',
  'components/slime-city-duel-deck-picker.vue',
  'components/slime-city-faction-locks.vue',
])
  assert.match(readFileSync(file, 'utf8'), /factionLocked\(/, file)
const board = readFileSync('components/slime-city-slime-board.vue', 'utf8')
assert.match(board, /data-testid="slime-pack-gate"/)
const reveal = readFileSync('components/slime-city-unlock-reveal.vue', 'utf8')
assert.match(reveal, /VIEW THEIR CARDS/)
assert.match(reveal, /KEEP PLAYING/)
assert.match(reveal, /prefers-reduced-motion: reduce/)
assert.match(reveal, /slimeArtId\('ui', 'unlock-' \+ reveal\.value\.key\)/)
const page = readFileSync('pages/admin/slime-city.vue', 'utf8')
assert.match(page, /<SlimeCityUnlockReveal \/>/)

console.log(
  'Slime City faction unlocks: Catgirls first, one crew a win in order, grandfathered saves, server pack gate and locked-crew refusals, reveal queue PASS',
)
