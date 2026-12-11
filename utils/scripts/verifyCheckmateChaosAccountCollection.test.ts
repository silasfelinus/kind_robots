import assert from 'node:assert/strict'
import {
  chaosAwardCode,
  earnedChaosAchievement,
  isChaosAchievement,
} from '../checkmateChaos/achievementProjection'
import { STARTER_DECKS, isLegalDeck } from '../checkmateChaos/cards'
import {
  COLLECTION_SLUG,
  executeCollectionCommand,
  collectionView,
  loadCollection,
  parseCollectionRequest,
  readClaimedCollectionAwards,
  creditOnlineChaosQuests,
  creditChaosPlay,
} from '../../server/utils/checkmateChaosCollection'
import {
  applyChallengeTurn,
  challengeCpuTurn,
  challengeHint,
  startCardPuzzle,
  startStory,
  playStoryTurn,
} from '../checkmateChaos/challengePlay'
import { encodeStoryCheckpoint } from '../checkmateChaos/storySave'
import { CARD_PUZZLES } from '../checkmateChaos/campaignExtras'
import type {
  AccountSaveTable,
  AccountSaveRow,
} from '../../server/utils/gameSaves'

import {
  accountDraftMatchConfig,
  accountDraftView,
  accountMatchConfig,
  applyAccountDraftPick,
  createAccountDraft,
  resolveAccountDeck,
} from '../../server/utils/checkmateChaosDeckSetup'
import { createConstructedMatch } from '../checkmateChaos/constructedMatch'

const rows = new Map<string, AccountSaveRow>()
const key = (user: number, slug: string) => user + ':' + slug
const table: AccountSaveTable = {
  async findUnique({ where }) {
    const { userId, gameSlug } = where.userId_gameSlug
    return rows.get(key(userId, gameSlug)) ?? null
  },
  async create({ data }) {
    const id = key(data.userId, data.gameSlug)
    if (rows.has(id))
      throw Object.assign(new Error('Duplicate'), { code: 'P2002' })
    rows.set(id, { payload: data.payload, revision: 0, updatedAt: new Date() })
  },
  async updateMany({ where, data }) {
    const id = key(where.userId, where.gameSlug)
    const row = rows.get(id)
    if (!row || row.revision !== where.revision) return { count: 0 }
    rows.set(id, {
      payload: data.payload,
      revision: row.revision + 1,
      updatedAt: new Date(),
    })
    return { count: 1 }
  },
}

// Solo play credit: verified journals only, idempotent, and award-bearing.
async function verifyPlayCredit() {
  const user = 31
  const now = new Date('2026-12-11T20:00:00Z')
  let puzzle = startCardPuzzle(CARD_PUZZLES[0]!.id)
  while (!puzzle.result) {
    const turn =
      puzzle.board.position.t === puzzle.player
        ? challengeHint(puzzle)
        : challengeCpuTurn(puzzle)
    assert.ok(turn)
    puzzle = applyChallengeTurn(puzzle, turn)
  }
  assert.equal(puzzle.result.outcome, 'success')
  const journal = encodeStoryCheckpoint({ story: null, puzzle })
  const first = await creditChaosPlay(table, user, 'puzzle', journal, now)
  assert.deepEqual(first.milestones, ['puzzle:' + CARD_PUZZLES[0]!.id])
  const daily = (view: typeof first) =>
    view.quests.find((row) => row.quest.id === 'daily-puzzle')
  const evergreen = (view: typeof first) =>
    view.quests.find((row) => row.quest.id === 'ever-puzzles')!.progress
  assert.equal(evergreen(first), 1)
  const revision = (await loadCollection(table, user)).state.revision
  // The same game on the same day changes nothing.
  const again = await creditChaosPlay(table, user, 'puzzle', journal, now)
  assert.equal(evergreen(again), 1)
  assert.equal((await loadCollection(table, user)).state.revision, revision)
  // The same puzzle can be enjoyed again on another day.
  const tomorrow = new Date('2026-12-12T20:00:00Z')
  const later = await creditChaosPlay(table, user, 'puzzle', journal, tomorrow)
  assert.equal(evergreen(later), 2)
  if (daily(later)) assert.equal(daily(later)!.progress, 1)
  // Unsolved or forged journals are rejected.
  const unsolved = encodeStoryCheckpoint({
    story: null,
    puzzle: startCardPuzzle(CARD_PUZZLES[0]!.id),
  })
  await assert.rejects(
    creditChaosPlay(table, user, 'puzzle', unsolved, now),
    /could not be verified/,
  )
  await assert.rejects(
    creditChaosPlay(table, user, 'story', '{"version":1,"story":null}', now),
    /could not be verified/,
  )
  // A chapter won by hint (mate-in-one) credits the chapter milestone.
  let story = startStory('sugarbomb-kingdom', 'shelter')
  story = playStoryTurn(story, challengeHint(story.encounter)!)
  assert.equal(story.encounter.result?.outcome, 'success')
  const chapter = await creditChaosPlay(
    table,
    user,
    'story',
    encodeStoryCheckpoint({ story, puzzle: null }),
    now,
  )
  assert.ok(chapter.milestones.includes('chapter:first-sprinkle'))
  assert.equal(
    chapter.quests.find((row) => row.quest.id === 'ever-chapters')!.progress,
    1,
  )
  // Milestones now unlock gameplay awards through the normal claim.
  const account = await loadCollection(table, user)
  const claimed = await executeCollectionCommand(
    table,
    user,
    parseCollectionRequest({
      requestId: 'claim-first-puzzle',
      expectedRevision: account.state.revision,
      command: { kind: 'claim-award', awardId: 'first-puzzle' },
    }),
    () => 0,
    now,
  )
  assert.ok(claimed.claimedAwards.includes('first-puzzle'))
  assert.ok(claimed.milestones.includes('chapter:first-sprinkle'))
  await assert.rejects(
    executeCollectionCommand(
      table,
      user,
      parseCollectionRequest({
        requestId: 'claim-story-early',
        expectedRevision: claimed.state.revision,
        command: { kind: 'claim-award', awardId: 'sugarbomb-victory' },
      }),
      () => 0,
      now,
    ),
  )
  await assert.rejects(creditChaosPlay(table, 10, 'puzzle', journal, now))
}

async function verifyIsolationAndRaces() {
  assert.deepEqual(await readClaimedCollectionAwards(table, 999), [])
  assert.equal(rows.has(key(999, COLLECTION_SLUG)), false)
  assert.deepEqual(await readClaimedCollectionAwards(table, 10), [])
  assert.equal(isChaosAchievement('checkmate-chaos-forged'), true)
  assert.equal(isChaosAchievement('unrelated'), false)
  assert.equal(earnedChaosAchievement(chaosAwardCode('collector'), []), false)
  assert.equal(
    earnedChaosAchievement('checkmate-chaos-forged', ['collector']),
    false,
  )
  assert.equal(
    earnedChaosAchievement(chaosAwardCode('collector'), ['collector']),
    true,
  )
  const firstUser = 31
  const secondUser = 32
  const firstPack = parseCollectionRequest({
    expectedRevision: 0,
    requestId: 'race-pack-a',
    userId: secondUser,
    command: { kind: 'open', coins: 99999 },
  })
  assert.deepEqual(firstPack, {
    expectedRevision: 0,
    requestId: 'race-pack-a',
    command: { kind: 'open' },
  })
  await Promise.all([
    loadCollection(table, firstUser),
    loadCollection(table, secondUser),
  ])
  const untouched = await loadCollection(table, secondUser)
  const competingPack = { ...firstPack, requestId: 'race-pack-b' }
  const results = await Promise.allSettled([
    executeCollectionCommand(table, firstUser, firstPack, () => 0),
    executeCollectionCommand(table, firstUser, competingPack, () => 0),
  ])
  assert.equal(
    results.filter((result) => result.status === 'fulfilled').length,
    1,
  )
  assert.equal(
    results.filter((result) => result.status === 'rejected').length,
    1,
  )
  const winner = results.find((result) => result.status === 'fulfilled')
  assert.ok(winner?.status === 'fulfilled')
  const purchased = winner.value
  assert.equal(purchased.state.revision, 1)
  assert.equal(purchased.state.coins, 0)
  const cardId = purchased.receipt.cards![0]!
  assert.equal(purchased.state.owned[cardId], 5)
  assert.deepEqual(await loadCollection(table, secondUser), untouched)
  const winningInput =
    purchased.receipt.requestId === firstPack.requestId
      ? firstPack
      : competingPack
  const otherPurchase = await executeCollectionCommand(
    table,
    secondUser,
    winningInput,
    (upper) => upper - 1,
  )
  assert.equal(otherPurchase.receipt.requestId, purchased.receipt.requestId)
  assert.notDeepEqual(otherPurchase.receipt.cards, purchased.receipt.cards)
  const before = await loadCollection(table, firstUser)
  assert.deepEqual(before.state, purchased.state)
  const sale = parseCollectionRequest({
    expectedRevision: 1,
    requestId: 'race-sale',
    command: { kind: 'sell', cardId, count: 4 },
  })
  const deck = parseCollectionRequest({
    expectedRevision: 1,
    requestId: 'race-deck',
    command: {
      kind: 'save-deck',
      deckId: 'starter',
      cards: STARTER_DECKS[0].cards,
    },
  })
  const changes = await Promise.allSettled([
    executeCollectionCommand(table, firstUser, sale),
    executeCollectionCommand(table, firstUser, deck),
  ])
  assert.equal(
    changes.filter((result) => result.status === 'fulfilled').length,
    1,
  )
  assert.equal(
    changes.filter((result) => result.status === 'rejected').length,
    1,
  )
  const final = await loadCollection(table, firstUser)
  assert.equal(final.state.revision, 2)
  assert.deepEqual(
    (await loadCollection(table, secondUser)).state,
    otherPurchase.state,
  )
  const storedBefore = rows.get(key(firstUser, COLLECTION_SLUG))
  await assert.rejects(
    executeCollectionCommand(table, firstUser, {
      ...sale,
      expectedRevision: 2,
      requestId: 'protected-sale',
      command: { kind: 'sell', cardId, count: 5 },
    }),
  )
  assert.deepEqual(rows.get(key(firstUser, COLLECTION_SLUG)), storedBefore)
  await assert.rejects(executeCollectionCommand(table, 10, firstPack))
  assert.equal(rows.has(key(10, COLLECTION_SLUG)), false)
}

async function verifyQuests() {
  const user = 91
  const now = new Date('2026-12-10T20:00:00Z')
  const tomorrow = new Date('2026-12-11T20:00:00Z')
  const nextWeek = new Date('2026-12-14T20:00:00Z')
  const claim = (
    requestId: string,
    expectedRevision: number,
    questId: string,
    period: string,
  ) =>
    parseCollectionRequest({
      requestId,
      expectedRevision,
      command: { kind: 'claim-quest', questId, period, coins: 100000 },
    })
  const initial = await loadCollection(table, user)
  assert.equal(collectionView(initial, now).quests.length, 24)
  await assert.rejects(
    executeCollectionCommand(
      table,
      user,
      claim('early', 0, 'daily-booster', '2026-12-10'),
      () => 0,
      now,
    ),
  )
  const opened = await executeCollectionCommand(
    table,
    user,
    parseCollectionRequest({
      requestId: 'quest-pack',
      expectedRevision: 0,
      command: { kind: 'open' },
    }),
    () => 0,
    now,
  )
  assert.equal(
    opened.quests.find((row) => row.quest.id === 'daily-booster')?.progress,
    1,
  )
  assert.equal(
    opened.quests.find((row) => row.quest.id === 'daily-discovery')?.progress,
    1,
  )
  const input = claim('daily-reward', 1, 'daily-booster', '2026-12-10')
  const [one, two] = await Promise.all([
    executeCollectionCommand(table, user, input, () => 0, now),
    executeCollectionCommand(table, user, input, () => 0, now),
  ])
  assert.deepEqual(one.receipt, two.receipt)
  assert.equal(one.state.coins, 10)
  assert.equal(one.state.revision, 2)
  assert.equal(
    one.quests.find((row) => row.quest.id === 'daily-booster')?.claimed,
    true,
  )
  await assert.rejects(
    executeCollectionCommand(
      table,
      user,
      claim('duplicate-quest', 2, 'daily-booster', '2026-12-10'),
      () => 0,
      now,
    ),
  )
  const tomorrowRows = collectionView(
    await loadCollection(table, user),
    tomorrow,
  ).quests
  assert.equal(
    tomorrowRows.find((row) => row.quest.id === 'daily-discovery')?.progress,
    0,
  )
  assert.equal(
    tomorrowRows.find((row) => row.quest.id === 'weekly-booster')?.progress,
    1,
  )
  assert.equal(
    tomorrowRows.find((row) => row.quest.id === 'ever-booster')?.progress,
    1,
  )
  await assert.rejects(
    executeCollectionCommand(
      table,
      user,
      claim('expired-quest', 2, 'daily-booster', '2026-12-10'),
      () => 0,
      tomorrow,
    ),
  )
  const replay = await executeCollectionCommand(
    table,
    user,
    input,
    () => 0,
    tomorrow,
  )
  assert.deepEqual(replay.receipt, one.receipt)
  assert.equal(replay.state.coins, 10)
  const nextWeekRows = collectionView(
    await loadCollection(table, user),
    nextWeek,
  ).quests
  assert.equal(
    nextWeekRows.find((row) => row.quest.id === 'weekly-booster')?.progress,
    0,
  )
  assert.equal(
    nextWeekRows.find((row) => row.quest.id === 'ever-booster')?.progress,
    1,
  )
  await assert.rejects(
    executeCollectionCommand(
      table,
      user + 1,
      claim('foreign', 0, 'ever-booster', 'evergreen'),
      () => 0,
      now,
    ),
  )
  const evergreen = await executeCollectionCommand(
    table,
    user,
    claim('ever-reward', 2, 'ever-booster', 'evergreen'),
    () => 0,
    nextWeek,
  )
  assert.equal(evergreen.state.coins, 20)
  assert.equal(
    evergreen.quests.find((row) => row.quest.id === 'ever-booster')?.claimed,
    true,
  )
}

async function verify() {
  const [first, again] = await Promise.all([
    loadCollection(table, 21),
    loadCollection(table, 21),
  ])
  assert.deepEqual(first, again)
  assert.equal(rows.size, 1)
  assert.equal(first.state.coins, 100)
  await assert.rejects(loadCollection(table, 10))
  const input = parseCollectionRequest({
    expectedRevision: 0,
    requestId: 'pack-1',
    command: { kind: 'open' },
  })
  const [a, b] = await Promise.all([
    executeCollectionCommand(table, 21, input, () => 0),
    executeCollectionCommand(table, 21, input, () => 0),
  ])
  assert.deepEqual(a.receipt, b.receipt)
  assert.equal(a.state.coins, 0)
  assert.equal(b.state.revision, 1)
  assert.equal(a.receipt.cards?.length, 5)
  assert.deepEqual(a.receipt.newCards, [true, false, false, false, false])
  const id = a.receipt.cards![0]!
  assert.equal(a.state.owned[id], 5)
  const sell = parseCollectionRequest({
    expectedRevision: 1,
    requestId: 'sale-1',
    command: { kind: 'sell', cardId: id, count: 2 },
  })
  const sold = await executeCollectionCommand(table, 21, sell)
  assert.equal(sold.state.owned[id], 3)
  const recoveredPack = await executeCollectionCommand(table, 21, input)
  assert.deepEqual(recoveredPack.receipt, a.receipt)
  assert.equal(recoveredPack.state.owned[id], 3)
  assert.deepEqual(
    (await executeCollectionCommand(table, 21, sell)).receipt,
    sold.receipt,
  )
  await assert.rejects(
    executeCollectionCommand(table, 21, { ...sell, requestId: 'other' }),
  )
  await assert.rejects(
    executeCollectionCommand(table, 21, { ...sell, command: { kind: 'open' } }),
  )
  const saved = await executeCollectionCommand(
    table,
    21,
    parseCollectionRequest({
      expectedRevision: 2,
      requestId: 'deck-1',
      command: {
        kind: 'save-deck',
        deckId: 'starter',
        cards: STARTER_DECKS[0].cards,
      },
    }),
  )
  assert.equal(saved.state.revision, 3)
  assert.equal(saved.decks.starter?.length, 15)
  assert.throws(() =>
    parseCollectionRequest({
      expectedRevision: 3,
      requestId: 'x',
      command: { kind: 'reward', coins: 999 },
    }),
  )
  assert.throws(() =>
    parseCollectionRequest({
      expectedRevision: 3,
      requestId: 'x',
      command: { kind: 'remove-deck', deckId: '__proto__' },
    }),
  )
  assert.equal((await loadCollection(table, 22)).state.coins, 100)
  assert.equal(rows.get(key(21, COLLECTION_SLUG))?.revision, 3)
  const awardRequest = (
    requestId: string,
    expectedRevision: number,
    awardId = 'booster-beginner',
  ) =>
    parseCollectionRequest({
      requestId,
      expectedRevision,
      command: { kind: 'claim-award', awardId, coins: 99999 },
    })
  await assert.rejects(
    executeCollectionCommand(table, 22, awardRequest('unearned', 0)),
  )
  await assert.rejects(
    executeCollectionCommand(
      table,
      21,
      awardRequest('unearned-collector', 3, 'collector'),
    ),
  )
  const [award, replay] = await Promise.all([
    executeCollectionCommand(table, 21, awardRequest('award-1', 3)),
    executeCollectionCommand(table, 21, awardRequest('award-1', 3)),
  ])
  assert.equal(award.receipt.coins, 25)
  assert.equal(award.state.coins, saved.state.coins + 25)
  assert.deepEqual(award.claimedAwards, ['booster-beginner'])
  assert.deepEqual(replay.receipt, award.receipt)
  await assert.rejects(
    executeCollectionCommand(table, 21, awardRequest('award-again', 4)),
  )
  assert.equal((await loadCollection(table, 22)).state.coins, 100)
  // Evict ordinary receipts while preserving the one-time award ledger.
  const row = rows.get(key(21, COLLECTION_SLUG))!
  const stored = JSON.parse(row.payload)
  stored.receipts = []
  rows.set(key(21, COLLECTION_SLUG), {
    ...row,
    payload: JSON.stringify(stored),
  })
  await assert.rejects(
    executeCollectionCommand(table, 21, awardRequest('award-fresh', 4)),
  )
  assert.equal((await loadCollection(table, 21)).state.coins, award.state.coins)
  const deckAward = awardRequest('deck-award', 4, 'first-deck')
  await assert.rejects(
    executeCollectionCommand(
      table,
      22,
      awardRequest('forged-deck-award', 0, 'first-deck'),
    ),
  )
  const claimedDeck = await executeCollectionCommand(table, 21, deckAward)
  assert.equal(claimedDeck.receipt.coins, 25)
  assert.ok(claimedDeck.claimedAwards.includes('first-deck'))
  await assert.rejects(
    executeCollectionCommand(
      table,
      21,
      awardRequest('repeat-deck', 5, 'first-deck'),
    ),
  )
  await assert.rejects(
    executeCollectionCommand(
      table,
      21,
      awardRequest('three-unearned', 5, 'three-decks'),
    ),
  )
  await verifyIsolationAndRaces()
  await verifyQuests()
  await verifyOnlineCredit()
  await verifyPlayCredit()
  const seats = { 1: 21, [-1]: 22 } as const
  const savedSelection = { kind: 'saved', id: 'starter' }
  assert.deepEqual(
    await resolveAccountDeck(table, 21, savedSelection),
    STARTER_DECKS[0].cards,
  )
  await assert.rejects(resolveAccountDeck(table, 22, savedSelection))
  await assert.rejects(resolveAccountDeck(table, 10, savedSelection))
  await assert.rejects(
    resolveAccountDeck(table, 21, { kind: 'saved', id: '__proto__' }),
  )
  const matchConfig = await accountMatchConfig(table, seats, {
    1: savedSelection,
    [-1]: { kind: 'starter', id: STARTER_DECKS[1].id },
  })
  assert.equal(createConstructedMatch(matchConfig).zones[1].hand.length, 3)
  await assert.rejects(
    accountMatchConfig(
      table,
      { 1: 21, [-1]: 21 },
      {
        1: savedSelection,
        [-1]: savedSelection,
      },
    ),
  )
  let draft = createAccountDraft(seats, 'compact')
  assert.throws(() => accountDraftView(draft, seats, 23))
  assert.throws(() => accountDraftMatchConfig(draft))
  const firstPick = accountDraftView(draft, seats, 21).options.find(
    (option) => option.enabled,
  )!
  draft = applyAccountDraftPick(draft, seats, 21, {
    instanceId: firstPick.instanceId,
    expectedCount: 0,
    color: -1,
  })
  assert.equal(accountDraftView(draft, seats, 21).picks.length, 1)
  assert.equal(accountDraftView(draft, seats, 22).picks.length, 0)
  assert.throws(() =>
    applyAccountDraftPick(draft, seats, 23, {
      instanceId: firstPick.instanceId,
      expectedCount: 0,
    }),
  )
  assert.throws(() =>
    applyAccountDraftPick(draft, seats, 21, {
      instanceId: firstPick.instanceId,
      expectedCount: 0,
    }),
  )
  for (const actor of [21, 22]) {
    while (!accountDraftView(draft, seats, actor).ready) {
      const view = accountDraftView(draft, seats, actor)
      const pick = view.options.find((option) => option.enabled)!
      draft = applyAccountDraftPick(draft, seats, actor, {
        instanceId: pick.instanceId,
        expectedCount: view.picks.length,
      })
    }
  }
  const drafted = accountDraftMatchConfig(draft)
  assert.ok(isLegalDeck(drafted.decks[1], 'compact'))
  assert.ok(isLegalDeck(drafted.decks[-1], 'compact'))
  assert.equal(createConstructedMatch(drafted).zones[-1].hand.length, 3)
  console.log(
    'Checkmate Chaos authenticated collection CAS, isolation and award fixtures passed',
  )
}
verify().catch((error) => {
  console.error(error)
  process.exitCode = 1
})

async function verifyOnlineCredit() {
  const user = 197
  const now = new Date('2026-12-10T20:00:00Z')
  const credit = {
    receipt: 'online:verified-1',
    metrics: ['online-match-completed', 'online-checkmate'],
  }
  const race = await Promise.all([
    creditOnlineChaosQuests(table, user, credit, now),
    creditOnlineChaosQuests(table, user, credit, now),
  ])
  assert.equal(race.filter(Boolean).length, 1)
  const account = await loadCollection(table, user)
  const view = collectionView(account, now)
  assert.equal(
    view.quests.find((row) => row.quest.id === 'ever-online-mate')?.complete,
    true,
  )
  assert.equal(
    view.quests.find((row) => row.quest.id === 'ever-online-five')?.progress,
    1,
  )
  assert.equal(view.state.coins, 100)
  assert.equal(view.state.revision, 1)
  const reward = await executeCollectionCommand(
    table,
    user,
    parseCollectionRequest({
      requestId: 'online-reward',
      expectedRevision: 1,
      command: {
        kind: 'claim-quest',
        questId: 'ever-online-mate',
        period: 'evergreen',
      },
    }),
    () => 0,
    now,
  )
  assert.equal(reward.state.coins, 140)
  assert.equal(
    await creditOnlineChaosQuests(
      table,
      user,
      credit,
      new Date('2026-12-11T20:00:00Z'),
    ),
    false,
  )
  assert.equal((await loadCollection(table, user)).state.revision, 2)
  assert.equal(
    collectionView(await loadCollection(table, user + 1), now).quests.find(
      (row) => row.quest.id === 'ever-online-mate',
    )?.complete,
    false,
  )
}
