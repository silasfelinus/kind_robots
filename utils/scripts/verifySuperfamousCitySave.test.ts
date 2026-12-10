import assert from 'node:assert/strict'
import {
  sfOnlineConfirmedAction,
  sfOnlineDossier,
  sfOnlineProgress,
} from '../superfamous/onlineProgress'
import { sfReadScrapbook } from '../superfamous/scrapbook'
import {
  sfOnlineCanBid,
  sfOnlineDraftKey,
  sfOnlineChangeBid,
  sfSummarizeOnline,
  sfOnlineId,
} from '../superfamous/onlineClient'
import { sfOnlineReward } from '../superfamous/onlineRewards'
import {
  sfOnlineAccept,
  sfOnlineCommand,
  sfOnlineLobby,
  sfOnlineOpen,
  sfOnlineJoin,
  sfOnlineOpenSummary,
  sfOnlineRematch,
  sfOnlinePick,
  sfOnlineProjection,
  sfOnlineRemoveMember,
  sfOnlineResign,
  sfOnlineStart,
} from '../../server/utils/superfamousOnlineLobby'
import {
  SF_ASYNC_TURN_MS,
  sfAsyncExpire,
  sfAsyncSubmit,
  sfAsyncView,
  sfNewAsyncMatch,
} from '../../server/utils/superfamousAsync'
import { sfCityCpuCommand, sfCityView } from '../superfamous/cityGame'
import { sfHandCandidates, sfStarterDeal } from '../superfamous/starter'
import { SF_DRAFT_STATS } from '../superfamous/draftMatch'
import {
  sfApplyCityEvent,
  sfCityFromPicks,
  sfNewCitySave,
  sfParseCitySave,
  type SfCityEvent,
} from '../superfamous/citySave'
import { gameSaveBySlug } from '../gameSaves/registry'

assert.ok(
  gameSaveBySlug('superfamous')?.keys.includes('kr-superfamous-city-v2'),
)
for (const [version, seats] of [
  [1, 2],
  [1, 3],
  [1, 4],
  [2, 2],
  [2, 3],
  [2, 4],
  [3, 2],
  [3, 3],
  [3, 4],
  [4, 2],
  [4, 3],
  [4, 4],
  [5, 2],
  [5, 3],
  [5, 4],
  [6, 2],
  [6, 3],
  [6, 4],
  [7, 2],
  [7, 3],
  [7, 4],
  [8, 2],
  [8, 3],
  [8, 4],
  [9, 2],
  [9, 3],
  [9, 4],
] as const) {
  const save = sfNewCitySave(432, seats, 2)
  assert.equal(save.version, 9)
  assert.equal(
    sfParseCitySave(JSON.stringify(save))?.save.cpuDifficulty,
    'normal',
  )
  save.version = version
  const hands = sfStarterDeal(save.seed, seats)
  save.picks.push(sfHandCandidates(hands[0]!)[0]!)
  assert.equal(sfParseCitySave(JSON.stringify(save))?.game, null)
  save.picks.push(sfHandCandidates(hands[1]!)[0]!)
  const game = sfCityFromPicks(save)!
  assert.equal(
    game.match.content.piles.patrol.draw.length,
    version === 1 ? 24 : 48,
  )
  assert.equal(
    game.match.content.piles.unknown.draw.length,
    version === 1 ? 12 : 24,
  )
  assert.equal(game.villain.personalSchemes, version >= 5)
  assert.equal(game.villain.crewCounters, version >= 6)
  assert.equal(game.villain.doomEvents, version >= 8)
  assert.equal(Boolean(game.villain.incident), version >= 8)
  assert.equal(game.match.content.edition, version)
  assert.equal(game.awards.length, version >= 3 ? 3 : 0)
  assert.equal(game.match.rules.runnerUpCredit, version >= 3)
  assert.equal(game.match.cast.romanticPairs.length, version >= 4 ? 96 : 0)
  const apply = (event: SfCityEvent) => {
    assert.ok(sfApplyCityEvent(game, event))
    save.events.push(event)
    const restored = sfParseCitySave(JSON.stringify(save))
    assert.ok(restored)
    assert.deepEqual(restored.game, game)
  }
  while (game.match.phase !== 'done') {
    for (let seat = 0; seat < seats; seat += 1) {
      const command = sfCityCpuCommand(sfCityView(game, seat), seat)!
      apply({ type: 'command', seat, command })
    }
    apply({ type: 'resolve' })
    if (sfCityView(game, null).psychic.reading) {
      for (let seat = 0; seat < seats; seat += 1) {
        const response = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (response) apply({ type: 'command', seat, command: response })
      }
      apply({ type: 'resolve' })
    }
    for (let seat = 0; seat < seats; seat += 1)
      for (let i = 0; i < 40; i += 1) {
        const command = sfCityCpuCommand(sfCityView(game, seat), seat)
        if (!command) break
        apply({ type: 'command', seat, command })
      }
    const before = game.match.seats.map((seat) => seat.renown)
    apply({ type: 'advance' })
    if (game.finale) {
      for (const [seat, player] of game.match.seats.entries()) {
        const awards = game.awardResults
          .filter((award) => award.seat === seat)
          .reduce((total, award) => total + award.renown, 0)
        assert.equal(
          player.renown,
          before[seat]! + game.finale.bonus[seat]! + awards,
        )
      }
    }
  }
  assert.ok(game.finale)
  assert.equal(game.awardResults.length, version >= 3 ? 3 : 0)
  assert.equal(sfParseCitySave(JSON.stringify({ ...save, version: 99 })), null)
  assert.equal(
    sfParseCitySave(
      JSON.stringify({
        ...save,
        events: [...save.events, { type: 'advance' }],
      }),
    ),
    null,
  )
  assert.equal(
    sfParseCitySave(
      JSON.stringify({
        ...save,
        events: [
          {
            type: 'command',
            seat: 0,
            command: {
              type: 'seal',
              allocations: [{ id: 'training', tokens: 99, armor: 0 }],
            },
          },
        ],
      }),
    ),
    null,
  )
}
assert.equal(
  sfParseCitySave(
    JSON.stringify({ ...sfNewCitySave(7, 2, 1), picks: ['bogus'] }),
  ),
  null,
)
assert.equal(sfParseCitySave('{broken'), null)
for (const difficulty of ['easy', 'normal', 'hard'] as const) {
  const save = sfNewCitySave(7, 2, 1, difficulty)
  assert.equal(
    sfParseCitySave(JSON.stringify(save))?.save.cpuDifficulty,
    difficulty,
  )
  const { cpuDifficulty: _old, ...old } = save
  assert.equal(
    sfParseCitySave(JSON.stringify(old))?.save.cpuDifficulty,
    undefined,
  )
}
assert.equal(
  sfParseCitySave(
    JSON.stringify({ ...sfNewCitySave(7, 2, 1), cpuDifficulty: 'cheat' }),
  ),
  null,
)
assert.equal(sfParseCitySave(JSON.stringify({ version: 1, seats: 100 })), null)
// A partial bid survives a reload without being submitted, and malformed
// UI state does not corrupt accepted journal actions.
const draftSave = sfNewCitySave(432, 3, 2)
draftSave.picks = sfStarterDeal(draftSave.seed, 3)
  .slice(0, 2)
  .map((hand) => sfHandCandidates(hand)[0]!)
const draft = {
  round: 1,
  seat: 0,
  allocations: [{ id: 'villain' as const, tokens: 1, armor: 1 }],
  investment: {},
  selected: 'villain' as const,
  readMode: null,
  readTarget: null,
  readLane: null,
}
draftSave.draft = draft
const restoredDraft = sfParseCitySave(JSON.stringify(draftSave))!
assert.deepEqual(restoredDraft.save.draft, draft)
assert.deepEqual(restoredDraft.game?.match.bids, [null, null, null])
for (const invalid of [
  { ...draft, seat: 1 },
  { ...draft, seat: 2 },
  { ...draft, round: 2 },
  { ...draft, allocations: [{ id: 'villain', tokens: 99, armor: 0 }] },
  { ...draft, readMode: 'ordinary', readTarget: 0 },
  { ...draft, selected: 'bogus' },
]) {
  const parsed = sfParseCitySave(
    JSON.stringify({ ...draftSave, draft: invalid }),
  )
  assert.ok(parsed)
  assert.equal(parsed.save.draft, undefined)
}
draftSave.events.push({
  type: 'command',
  seat: 0,
  command: { type: 'seal', allocations: draft.allocations },
})
assert.equal(sfParseCitySave(JSON.stringify(draftSave))?.save.draft, undefined)
draftSave.draft = { ...draft, seat: 1 }
assert.equal(sfParseCitySave(JSON.stringify(draftSave))?.save.draft?.seat, 1)
console.log('Superfamous city save replay: OK')

// Replay a real psychic read timeout from an earned form, without editing the
// saved game state. Locate a deterministic starter hand with Precognition.
const psychicSeed = Array.from({ length: 1000 }, (_, seed) => seed).find(
  (seed) =>
    sfHandCandidates(sfStarterDeal(seed, 2)[0]!).includes('psychic-birthright'),
)
assert.notEqual(psychicSeed, undefined)
const readSave = sfNewCitySave(psychicSeed!, 2, 1)
readSave.picks.push('psychic-birthright')
const reader = sfCityFromPicks(readSave)!
const recordRead = (event: SfCityEvent) => {
  assert.ok(sfApplyCityEvent(reader, event))
  readSave.events.push(event)
  assert.deepEqual(sfParseCitySave(JSON.stringify(readSave))?.game, reader)
}
recordRead({
  type: 'command',
  seat: 0,
  command: {
    type: 'seal',
    allocations: [{ id: 'training', tokens: 1, armor: 0 }],
  },
})
recordRead({
  type: 'command',
  seat: 1,
  command: { type: 'seal', allocations: [] },
})
recordRead({ type: 'resolve' })
const strongest = SF_DRAFT_STATS.find(
  (stat) => reader.match.seats[0]!.stats[stat] === 2,
)!
recordRead({
  type: 'command',
  seat: 0,
  command: { type: 'training', stat: strongest },
})
recordRead({ type: 'advance' })
assert.equal(reader.match.seats[0]!.form, 2)
const sealed = [{ id: 'training' as const, tokens: 1, armor: 1 }]
recordRead({
  type: 'command',
  seat: 0,
  command: { type: 'seal', allocations: sealed, readTarget: 1 },
})
recordRead({
  type: 'command',
  seat: 1,
  command: { type: 'seal', allocations: [] },
})
recordRead({ type: 'resolve' })
assert.ok(sfCityView(reader, 0).psychic.read)
assert.equal(sfCityView(reader, 1).psychic.read, null)
for (const invalid of [
  { type: 'read-timeout', round: 1, seat: 0 },
  { type: 'read-timeout', round: 2, seat: 1 },
  { type: 'read-timeout', round: 2, seat: 9 },
  { type: 'read-timeout', round: 2.5, seat: 0 },
]) {
  assert.equal(
    sfParseCitySave(
      JSON.stringify({ ...readSave, events: [...readSave.events, invalid] }),
    ),
    null,
  )
}
recordRead({ type: 'read-timeout', round: 2, seat: 0 })
recordRead({ type: 'resolve' })
assert.deepEqual(reader.match.bids[0], sealed)
assert.equal(
  sfParseCitySave(
    JSON.stringify({
      ...readSave,
      events: [...readSave.events, { type: 'read-timeout', round: 2, seat: 0 }],
    }),
  ),
  null,
)
console.log('Superfamous psychic timeout journal replay: OK')

const accounts = [101, 202]
const picks = [
  'psychic-birthright' as const,
  sfHandCandidates(sfStarterDeal(psychicSeed!, 2)[1]!)[0]!,
]
const initial = sfNewAsyncMatch(accounts, psychicSeed!, picks, 1000)!
assert.ok(initial)
assert.equal(sfNewAsyncMatch([101, 101], psychicSeed!, picks, 1000), null)
assert.equal(sfAsyncView(initial, 303), null)
assert.equal(sfAsyncView(initial, 101)?.seat, 0)
const seal = {
  type: 'seal',
  allocations: [{ id: 'training', tokens: 1, armor: 0 }],
}
assert.equal(sfAsyncSubmit(initial, 303, 0, seal, 1001), null)
assert.equal(sfAsyncSubmit(initial, 101, 1, seal, 1001), null)
assert.equal(sfAsyncSubmit(initial, 101, 0, { type: 'resolve' }, 1001), null)
assert.equal(
  sfAsyncSubmit(initial, 101, 0, { type: 'read-timeout' }, 1001),
  null,
)
assert.equal(sfAsyncSubmit(initial, 101, 0, seal, initial.deadline), null)
assert.equal(sfAsyncExpire(initial, 0, initial.deadline - 1), null)
const one = sfAsyncSubmit(initial, 101, 0, seal, 1001)!
const otherBid = sfAsyncSubmit(
  initial,
  101,
  0,
  { type: 'seal', allocations: [{ id: 'patrol', tokens: 1, armor: 1 }] },
  1001,
)!
assert.deepEqual(sfAsyncView(one, 202), sfAsyncView(otherBid, 202))
assert.deepEqual(sfAsyncView(one, 202)?.game.bids, [null, null])
assert.equal(sfAsyncView(one, 101)?.game.bids[0]?.[0]?.id, 'training')
assert.equal(sfAsyncView(initial, 101)?.game.sealed[0], false)
assert.equal(sfAsyncSubmit(one, 101, 1, seal, 1002), null)
const privateView = sfAsyncView(one, 101)!
for (const key of ['save', 'accounts', 'seed', 'events', 'rng'])
  assert.equal(key in privateView || key in privateView.game, false)
let online = sfAsyncExpire(one, one.revision, one.deadline)!
assert.equal(sfAsyncView(online, 202)?.game.phase, 'reward')
assert.equal(sfAsyncView(online, 202)?.game.bids[0]?.[0]?.id, 'training')
assert.equal(online.deadline, one.deadline + SF_ASYNC_TURN_MS)
assert.equal(
  sfAsyncSubmit(online, 101, online.revision, { type: 'finish-rewards' }, 1002),
  null,
)
const train = {
  type: 'training',
  stat: strongest,
}
online = sfAsyncSubmit(online, 101, online.revision, train, one.deadline + 1)!
for (const account of accounts)
  online = sfAsyncSubmit(
    online,
    account,
    online.revision,
    { type: 'finish-rewards' },
    one.deadline + 2,
  )!
assert.equal(sfAsyncView(online, 101)?.game.round, 2)
const readBid = {
  ...seal,
  readTarget: 1,
}
const noRead = sfAsyncSubmit(
  online,
  101,
  online.revision,
  seal,
  one.deadline + 3,
)!
online = sfAsyncSubmit(online, 101, online.revision, readBid, one.deadline + 3)!
assert.deepEqual(sfAsyncView(online, 202), sfAsyncView(noRead, 202))
online = sfAsyncSubmit(
  online,
  202,
  online.revision,
  { type: 'seal', allocations: [{ id: 'training', tokens: 1, armor: 1 }] },
  one.deadline + 4,
)!
assert.ok(sfAsyncView(online, 101)?.game.psychic.read)
assert.equal(sfAsyncView(online, 202)?.game.psychic.read, null)
assert.deepEqual(sfAsyncView(online, 101)?.game.psychic.read?.snapshot, [
  { id: 'training', tokens: 1 },
])
assert.equal(sfAsyncView(online, 101)?.game.bids[1], null)
assert.equal(
  sfAsyncSubmit(
    online,
    202,
    online.revision,
    { type: 'read-adjust', move: null },
    one.deadline + 5,
  ),
  null,
)
online = sfAsyncExpire(online, online.revision, online.deadline)!
assert.equal(sfAsyncView(online, 101)?.game.phase, 'reward')
assert.equal(sfAsyncView(online, 101)?.game.psychic.read, null)
assert.deepEqual(
  sfAsyncView(JSON.parse(JSON.stringify(online)), 101),
  sfAsyncView(online, 101),
)
while (sfAsyncView(online, 101)?.game.phase !== 'done') {
  const next = sfAsyncExpire(online, online.revision, online.deadline)
  assert.ok(next)
  online = next
}
assert.equal(sfAsyncView(online, 101)?.game.round, 8)
assert.equal(sfAsyncExpire(online, online.revision, online.deadline), null)
console.log('Superfamous async authority: OK')

let lobby = sfOnlineLobby(101, [202, 303], 432)!
assert.equal(sfOnlineLobby(101, [101], 432), null)
assert.equal(sfOnlineProjection(lobby, 404), null)
assert.equal(sfOnlineProjection(lobby, 202)?.candidates.length, 0)
assert.equal(sfOnlineStart(lobby, 101, 1000), null)
assert.equal(sfOnlineAccept(lobby, 404), null)
for (const account of [202, 303]) lobby = sfOnlineAccept(lobby, account)!
for (const account of [101, 202, 303]) {
  const choices = sfOnlineProjection(lobby, account)!.candidates
  assert.equal(choices.length, 6)
  assert.equal(sfOnlinePick(lobby, account, 'invalid'), null)
  lobby = sfOnlinePick(lobby, account, choices[0])!
}
assert.equal(sfOnlineStart(lobby, 202, 1000), null)
lobby = sfOnlineStart(lobby, 101, 1000)!
assert.equal(lobby.status, 'playing')
assert.equal(sfOnlineProjection(lobby, 202)?.candidates.length, 0)
const sealedLobby = sfOnlineCommand(lobby, 101, seal, 1001)!
assert.equal(sfOnlineProjection(sealedLobby, 202)?.game?.game.bids[0], null)
assert.equal(sfOnlineCommand(lobby, 404, seal, 1001), null)
const resignedLobby = sfOnlineResign(sealedLobby, 202)!
assert.equal(resignedLobby.status, 'resigned')
assert.equal(sfOnlineCommand(resignedLobby, 101, seal, 1002), null)
const anonymized = sfOnlineRemoveMember(sealedLobby, 101)!
assert.equal(anonymized.status, 'resigned')
assert.equal(anonymized.owner, 202)
assert.deepEqual(anonymized.accounts, [0, 202, 303])
assert.deepEqual(anonymized.match?.accounts, [0, 202, 303])
assert.equal(sfOnlineProjection(anonymized, 101), null)
assert.equal(sfOnlineProjection(anonymized, 202)?.seat, 1)
assert.equal(sfOnlineProjection(anonymized, 0), null)
console.log('Superfamous online lobby: OK')

const open = sfOnlineOpen(101, 3, 42, 1000)!
assert.equal(sfOnlineProjection(open, 101)?.candidates.length, 0)
assert.equal(sfOnlineProjection(open, 202), null)
assert.deepEqual(sfOnlineOpenSummary(open, 202, 1001), {
  seats: 3,
  joined: 1,
  expiresAt: open.openUntil,
})
assert.equal(sfOnlineOpenSummary(open, 101, 1001), null)
assert.equal(sfOnlineJoin(open, 101, 1001), null)
assert.equal(sfOnlineJoin(open, 202, open.openUntil!), null)
const joinedOpen = sfOnlineJoin(open, 202, 1001)!
assert.equal(joinedOpen.status, 'open')
assert.equal(sfOnlineProjection(joinedOpen, 202)?.candidates.length, 0)
const fullOpen = sfOnlineJoin(joinedOpen, 303, 1002)!
assert.equal(fullOpen.status, 'lobby')
assert.equal(sfOnlineJoin(fullOpen, 404, 1003), null)
assert.equal(sfOnlineOpenSummary(fullOpen, 404, 1003), null)
assert.equal(sfOnlineProjection(fullOpen, 303)?.candidates.length, 6)
assert.equal(sfOnlineRematch(fullOpen, 101, 50), null)
assert.equal(sfOnlineRematch(resignedLobby, 404, 50), null)
const rematchLobby = sfOnlineRematch(resignedLobby, 202, 50)!
assert.deepEqual(rematchLobby.accounts, [202, 101, 303])
assert.deepEqual(rematchLobby.accepted, [202])
assert.deepEqual(rematchLobby.picks, [null, null, null])
assert.equal(rematchLobby.match, null)
assert.equal(sfOnlineRematch(anonymized, 202, 50), null)
console.log('Superfamous open challenges and rematch: OK')

const clientView = {
  id: '00000000-0000-4000-8000-000000000001',
  revision: 0,
  ...sfOnlineProjection(lobby, 101)!,
}
assert.ok(sfOnlineId(clientView.id))
assert.equal(sfOnlineId('wrong'), false)
assert.ok(sfOnlineCanBid(clientView))
const clientBid = sfOnlineChangeBid(clientView, [], 'training', 1, 0)!
assert.deepEqual(clientBid, [{ id: 'training', tokens: 1, armor: 0 }])
assert.equal(sfOnlineChangeBid(clientView, clientBid, 'training', 100, 0), null)
assert.equal(sfOnlineChangeBid(clientView, [], 'training', 0, 1), null)
const clientSealed = {
  id: clientView.id,
  revision: 1,
  ...sfOnlineProjection(sealedLobby, 101)!,
}
assert.equal(sfOnlineCanBid(clientSealed), false)
const opponentBefore = {
  id: clientView.id,
  revision: 0,
  ...sfOnlineProjection(lobby, 202)!,
}
const opponentAfter = {
  id: clientView.id,
  revision: 1,
  ...sfOnlineProjection(sealedLobby, 202)!,
}
assert.ok(sfOnlineCanBid(opponentAfter))
assert.equal(sfOnlineDraftKey(opponentBefore), sfOnlineDraftKey(opponentAfter))
assert.notEqual(sfOnlineDraftKey(clientView), sfOnlineDraftKey(clientSealed))
assert.notEqual(sfOnlineDraftKey(clientView), sfOnlineDraftKey(opponentBefore))
assert.notEqual(
  sfOnlineDraftKey(clientView),
  sfOnlineDraftKey({ ...clientView, status: 'resigned' }),
)
assert.equal(sfOnlineChangeBid(clientSealed, [], 'training', 1, 0), null)
assert.equal('game' in sfSummarizeOnline(clientView), false)
assert.equal('candidates' in sfSummarizeOnline(clientView), false)
assert.equal(sfOnlineReward(clientView.game!.game, 99), null)
console.log('Superfamous online client projections: OK')

const finishedView = {
  ...clientView,
  status: 'finished' as const,
  seat: 1,
  game: sfAsyncView(online, 202)!,
}
const onlinePage = sfOnlineDossier(finishedView)
assert.ok(onlinePage)
assert.equal(onlinePage.identity, picks[1])
assert.equal(onlinePage.mode, 'online')
assert.deepEqual(sfReadScrapbook([onlinePage]), [onlinePage])
assert.equal(sfOnlineDossier({ ...finishedView, status: 'resigned' }), null)
assert.equal(sfOnlineDossier({ ...finishedView, seat: 0 }), null)
const onlineProgress = sfOnlineProgress(finishedView)
assert.equal(onlineProgress.receipts.length, 8)
assert.equal(
  new Set(onlineProgress.receipts.map((receipt) => receipt.id)).size,
  8,
)
assert.ok(onlineProgress.receipts[7]?.metrics.includes('act-completed'))
assert.deepEqual(sfOnlineProgress(finishedView), onlineProgress)
assert.deepEqual(
  sfOnlineConfirmedAction({ type: 'seal', allocations: [] }).metrics,
  ['bid-sealed'],
)
assert.deepEqual(
  sfOnlineConfirmedAction({ type: 'finish-rewards' }).metrics,
  [],
)
console.log('Superfamous online dossier and progress receipts: OK')
