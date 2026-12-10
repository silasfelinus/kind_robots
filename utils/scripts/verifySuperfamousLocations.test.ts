import {
  sfChooseVillainReward,
  sfNewVillain,
  sfRecordVillainRound,
  sfSyncVillainOverlays,
  sfVillainFinale,
  sfVillainCounters,
  sfPrepareVillainIncident,
  sfVillainReserved,
  sfVillainView,
} from '../superfamous/draftVillain'
import {
  SF_NPC_DECK,
  SF_SCHEMES,
  sfSchemeExtraPressure,
  type SfSchemeContext,
  type SfSchemeId,
} from '../superfamous/deck'
import assert from 'node:assert/strict'
import { sfDoomEvent, sfResolveDoomEvent } from '../superfamous/doomEvents'
import { sfBossTwist, sfBossTwistPressure } from '../superfamous/bossTwists'
import {
  sfHenchmanCounter,
  sfHenchmanCounterText,
} from '../superfamous/henchmen'
import {
  SF_ACTIVITY_BOARD,
  SF_LAST_CALL_ARMOR,
  SF_THREAT_BOUNTY,
  sfActivityCapacity,
  sfEmptyThreatBoard,
  sfResolveActivity,
  sfResolveActivityBoard,
  sfThreatStatus,
  type SfActivityEntry,
  type SfActivityId,
  type SfActivityOutcome,
  type SfThreatCounter,
} from '../superfamous/locations'

const entry = (
  seat: number,
  tokens = 1,
  stat = 0,
  bypass = false,
): SfActivityEntry => ({ seat, tokens, stat, bypass, armor: 0, priority: 0 })
const score = (bid: Readonly<SfActivityEntry>) =>
  bid.tokens + bid.stat + 2 * bid.armor
const first = (seats: readonly number[]) => seats[0]!
const zero = { count: 0, warned: false, destroyed: false }
const threatened = { count: 2, warned: false, destroyed: false }

assert.equal(SF_ACTIVITY_BOARD.length, 7)
assert.equal(
  new Set(SF_ACTIVITY_BOARD.map((activity) => activity.stat)).size,
  6,
)
assert.equal(sfActivityCapacity('last-call', 2), 1)
assert.equal(sfActivityCapacity('last-call', 4), 2)
assert.equal(sfActivityCapacity('research', 4), 1)

const solo = sfResolveActivity(
  'last-call',
  threatened,
  2,
  [entry(0)],
  () => {
    throw new Error('Solo visit must not roll')
  },
  first,
)
assert.equal(solo.contested, false)
assert.deepEqual(solo.winners, [0])
assert.deepEqual(solo.grants, [
  {
    seat: 0,
    ordinary: true,
    renown: SF_THREAT_BOUNTY,
    cleared: 2,
    armor: SF_LAST_CALL_ARMOR,
    draw: 'last-call',
  },
])
assert.equal(solo.threat.count, 0)

const pair = sfResolveActivity(
  'last-call',
  threatened,
  4,
  [entry(0), entry(1, 2)],
  () => {
    throw new Error('Capacity-two visits must not roll')
  },
  first,
)
assert.deepEqual(pair.winners, [0, 1])
assert.equal(pair.grants.filter((grant) => grant.renown > 0).length, 1)
assert.equal(pair.grants.find((grant) => grant.seat === 1)?.cleared, 2)
assert.ok(pair.grants.every((grant) => grant.armor === SF_LAST_CALL_ARMOR))
assert.ok(pair.grants.every((grant) => grant.draw === 'last-call'))

const contest = sfResolveActivity(
  'patrol',
  threatened,
  4,
  [entry(0, 3), entry(1, 2), entry(2, 1), entry(3, 1)],
  score,
  first,
)
assert.equal(contest.contested, true)
assert.deepEqual(contest.winners, [0, 1])
assert.equal(contest.grants[0]?.renown, SF_THREAT_BOUNTY)
assert.equal(contest.grants[1]?.renown, 0)
assert.ok(contest.grants.every((grant) => grant.draw === 'patrol'))

const tie = sfResolveActivity(
  'patrol',
  threatened,
  4,
  [entry(0, 3), entry(1), entry(2)],
  score,
  first,
)
assert.deepEqual(tie.winners, [0])
assert.deepEqual(tie.tied, [1, 2])
const firstTie = sfResolveActivity(
  'research',
  threatened,
  2,
  [entry(0), entry(1)],
  score,
  first,
)
assert.deepEqual(firstTie.winners, [])
assert.equal(firstTie.threat.count, 2)
assert.equal(firstTie.visited, true)
assert.equal(firstTie.grants.length, 0)

let threat = zero
for (let round = 1; round <= 5; round += 1) {
  threat = sfResolveActivity('patrol', threat, 2, [], score, first).threat
  assert.equal(threat.count, round)
}
assert.equal(sfThreatStatus(threat), 'warning')
threat = sfResolveActivity('patrol', threat, 2, [], score, first).threat
assert.equal(sfThreatStatus(threat), 'destroyed')
const blocked = sfResolveActivity('patrol', threat, 2, [entry(0)], score, first)
assert.equal(blocked.visited, false)
assert.deepEqual(blocked.winners, [])
assert.equal(blocked.threat.count, 2)
assert.equal(sfThreatStatus(blocked.threat), 'threatened')
const invisible = sfResolveActivity(
  'patrol',
  threat,
  2,
  [entry(0, 1, 0, true)],
  score,
  first,
)
assert.equal(invisible.grants[0]?.draw, 'patrol')
assert.equal(invisible.grants[0]?.cleared, 0)
assert.equal(invisible.grants[0]?.renown, 0)
const rescue = sfResolveActivity(
  'patrol',
  { count: 3, warned: false, destroyed: false },
  2,
  [entry(0)],
  score,
  first,
)
assert.equal(rescue.grants[0]?.ordinary, true)
assert.equal(rescue.threat.count, 1)
const occupation = sfResolveActivity(
  'patrol',
  { count: 5, warned: true, destroyed: false },
  2,
  [entry(0)],
  score,
  first,
)
assert.equal(occupation.grants[0]?.ordinary, false)
assert.equal(occupation.grants[0]?.renown, SF_THREAT_BOUNTY)
assert.equal(sfThreatStatus(occupation.threat), 'occupied')
assert.throws(() =>
  sfResolveActivity('research', zero, 2, [entry(0), entry(0)], score, first),
)
assert.throws(() =>
  sfResolveActivity('research', zero, 2, [entry(2)], score, first),
)

for (const seats of [2, 3, 4]) {
  const run = (seed: number) => {
    let state = seed
    const random = (max: number) => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state % max
    }
    let board = sfEmptyThreatBoard()
    for (let round = 0; round < 8; round += 1) {
      const entries: Partial<Record<SfActivityId, SfActivityEntry[]>> = {}
      for (let seat = 0; seat < seats; seat += 1) {
        const pool = SF_ACTIVITY_BOARD.filter(({ id }) => !board[id].destroyed)
        for (let pick = 0; pick < 3 && pool.length; pick += 1) {
          const activity = pool.splice(random(pool.length), 1)[0]!
          ;(entries[activity.id] ??= []).push(entry(seat, 1, random(4)))
        }
      }
      const result = sfResolveActivityBoard(
        board,
        seats,
        entries,
        (_activity, bid) => score(bid) + random(4),
        (options) => options[random(options.length)]!,
      )
      for (const outcome of result.outcomes) {
        assert.ok(outcome.winners.length <= outcome.capacity)
        assert.ok(
          outcome.grants.filter((grant) => grant.renown > 0).length <= 1,
        )
        assert.ok(outcome.threat.count >= 0 && outcome.threat.count <= 5)
        assert.ok(
          outcome.grants.every((grant) => outcome.winners.includes(grant.seat)),
        )
        if (!entries[outcome.id]?.length && !board[outcome.id].destroyed) {
          assert.equal(
            outcome.threat.count,
            Math.min(5, board[outcome.id].count + 1),
          )
        }
      }
      board = result.next
    }
    return board
  }
  for (let seed = 1; seed <= 100; seed += 1)
    assert.deepEqual(run(seed), run(seed))
}
console.log('Superfamous seven-location resolution: OK')

// Grand Villain and occupied-lane identities are independent of each other.

const quietSchemeRound: SfSchemeContext = {
  round: 1,
  occupied: 0,
  destroyed: 0,
  unattended: 0,
  contested: 0,
  cleared: 1,
}
const schemeCases: Record<SfSchemeId, Partial<SfSchemeContext>> = {
  outbreak: { occupied: 3 },
  occupation: { destroyed: 1 },
  spectacle: { unattended: 4 },
  manipulation: { contested: 3 },
  chaos: { round: 2, occupied: 1 },
  conspiracy: { unattended: 3, cleared: 0 },
}
for (const scheme of Object.keys(schemeCases) as SfSchemeId[]) {
  assert.equal(sfSchemeExtraPressure(scheme, quietSchemeRound), 0)
  assert.equal(
    sfSchemeExtraPressure(scheme, {
      ...quietSchemeRound,
      ...schemeCases[scheme],
    }),
    1,
  )
  assert.ok(SF_SCHEMES[scheme]?.plan.includes('1 extra Doom pressure'))
}
for (const npc of SF_NPC_DECK) {
  assert.equal(npc.scheme.plan, SF_SCHEMES[npc.scheme.id]?.plan)
}
assert.equal(
  sfSchemeExtraPressure('conspiracy', {
    ...quietSchemeRound,
    unattended: 3,
  }),
  0,
)
assert.equal(
  sfSchemeExtraPressure('chaos', {
    ...quietSchemeRound,
    round: 2,
  }),
  0,
)

const players = SF_NPC_DECK.slice(0, 4).map((npc) => npc.signature)
const antagonist = sfNewVillain(4, players, () => 0.75)
assert.ok(!players.includes(antagonist.boss))
const occupiedBoard = sfEmptyThreatBoard()
occupiedBoard.networking.count = 3
occupiedBoard.research.count = 3
sfSyncVillainOverlays(antagonist, occupiedBoard, players, () => 0.75)
const reserved = sfVillainReserved(antagonist)
assert.equal(reserved.length, 3)
assert.equal(new Set(reserved).size, 3)
assert.ok(reserved.every((npc) => !players.includes(npc)))
assert.equal(sfVillainView(antagonist).form, 3)
assert.equal(
  sfVillainView(antagonist).schemePlan,
  SF_SCHEMES[antagonist.scheme]?.plan,
)
assert.ok(
  sfVillainView(antagonist).overlays.every((overlay) => overlay.form === 2),
)
assert.ok(!('crewPool' in sfVillainView(antagonist)))
occupiedBoard.networking.count = 1
sfSyncVillainOverlays(antagonist, occupiedBoard, players, () => 0.75)
assert.equal(sfVillainReserved(antagonist).length, 2)
assert.equal(antagonist.overlays.networking, undefined)

let recovery = sfEmptyThreatBoard().villain
for (let round = 1; round <= 8; round += 1) {
  recovery = sfResolveActivity('villain', recovery, 2, [], score, first).threat
  assert.equal(recovery.destroyed, false)
}
assert.equal(recovery.count, 5)
assert.equal(
  sfResolveActivity('villain', recovery, 2, [entry(0)], score, first).visited,
  true,
)

for (const count of [2, 3, 4]) {
  const run = (participate: boolean) => {
    const villain = sfNewVillain(count, players.slice(0, count), () => 0.5)
    let board = sfEmptyThreatBoard()
    assert.equal(sfVillainFinale(villain), null)
    for (let round = 1; round <= 8; round += 1) {
      const entries: Partial<Record<SfActivityId, SfActivityEntry[]>> = {}
      if (participate) {
        entries.villain = [entry(0, 3)]
        const other = SF_ACTIVITY_BOARD.filter(({ id }) => id !== 'villain')
        for (let seat = 1; seat < count; seat += 1)
          for (const activity of other.slice((seat - 1) * 3, seat * 3))
            entries[activity.id] = [entry(seat)]
      }
      const result = sfResolveActivityBoard(
        board,
        count,
        entries,
        (_lane, bid) => score(bid),
        first,
      )
      assert.ok(sfRecordVillainRound(villain, round, result.outcomes))
      assert.equal(sfRecordVillainRound(villain, round, result.outcomes), false)
      assert.ok(villain.pressure >= 0 && villain.pressure <= 8)
      assert.equal(sfChooseVillainReward(villain, count, 'foil'), null)
      if (participate) {
        const reward = sfChooseVillainReward(
          villain,
          0,
          round % 2 ? 'foil' : 'hijack',
        )
        assert.deepEqual(reward, { renown: 1, morality: round % 2 ? 1 : -1 })
        assert.equal(sfChooseVillainReward(villain, 0, 'foil'), null)
      }
      board = result.next
    }
    return sfVillainFinale(villain)!
  }
  assert.equal(run(false).villainFirst, true)
  const win = run(true)
  assert.equal(win.stopped, true)
  assert.ok(win.bonus[0]! > 0)
  assert.ok(win.bonus.slice(1).every((bonus) => bonus === 0))
}
// Alternative headless finale targets preserve contribution and pressure,
// and never change historical default scoring.
const targetFixture = sfNewVillain(4, players.slice(0, 4), () => 0.5)
targetFixture.round = 8
targetFixture.pressure = 2
targetFixture.contribution = [4, 4, 4, 4]
assert.equal(sfVillainFinale(targetFixture)?.threshold, 12)
assert.equal(sfVillainFinale(targetFixture)?.stopped, true)
assert.equal(sfVillainFinale(targetFixture, 4)?.threshold, 20)
assert.equal(sfVillainFinale(targetFixture, 4)?.villainFirst, true)
assert.equal(sfVillainFinale(targetFixture, 6)?.threshold, 28)
assert.equal(sfVillainFinale(targetFixture, 6)?.total, 16)
const twists = SF_NPC_DECK.map(({ signature }) => sfBossTwist(signature))
assert.equal(twists.length, 48)
assert.equal(new Set(twists.map(({ name }) => name)).size, 48)
assert.equal(
  new Set(twists.map(({ target, trigger }) => target + '/' + trigger)).size,
  48,
)
const quietOutcomes = SF_ACTIVITY_BOARD.map(({ id }): SfActivityOutcome => ({
  id,
  capacity: 1,
  visited: true,
  contested: false,
  winners: [],
  tied: [],
  grants: [],
  threat: { ...zero },
}))
const positiveOutcome = (
  outcome: SfActivityOutcome,
  trigger: (typeof twists)[number]['trigger'],
): SfActivityOutcome => {
  const grant = {
    seat: 0,
    ordinary: true,
    renown: 0,
    cleared: 0,
    armor: 0,
    draw: null,
  }
  switch (trigger) {
    case 'neglected':
      return { ...outcome, visited: false }
    case 'occupied':
      return { ...outcome, threat: { ...zero, count: 3 } }
    case 'denied':
      return { ...outcome, visited: true, grants: [] }
    case 'unresolved':
      return { ...outcome, threat: { ...zero, count: 1 } }
    case 'contested':
      return { ...outcome, contested: true }
    case 'distracted':
      return { ...outcome, grants: [grant] }
  }
}
for (const { signature } of SF_NPC_DECK) {
  const twist = sfBossTwist(signature)
  const quiet = quietOutcomes.map((outcome) =>
    twist.trigger === 'denied' ? { ...outcome, visited: false } : outcome,
  )
  assert.equal(sfBossTwistPressure(signature, quiet), 0)
  const targets = quiet
    .filter((outcome) => twist.target === 'city' || outcome.id === twist.target)
    .slice(0, twist.target === 'city' ? 3 : 1)
  const active = quiet.map((outcome) =>
    targets.includes(outcome)
      ? positiveOutcome(outcome, twist.trigger)
      : outcome,
  )
  assert.equal(sfBossTwistPressure(signature, active), 1)
  if (twist.target === 'city')
    assert.equal(
      sfBossTwistPressure(
        signature,
        active.map((outcome, index) => (index === 0 ? quiet[0]! : outcome)),
      ),
      0,
    )
}
const oldBoss = sfNewVillain(2, players.slice(0, 2), () => 0.5)
const newBoss = sfNewVillain(2, players.slice(0, 2), () => 0.5, true)
oldBoss.boss = newBoss.boss = 'accident-fire'
oldBoss.scheme = newBoss.scheme = 'chaos'
const missedPatrol = quietOutcomes.map((outcome) =>
  outcome.id === 'patrol' ? { ...outcome, visited: false } : outcome,
)
assert.ok(sfRecordVillainRound(oldBoss, 1, missedPatrol))
assert.ok(sfRecordVillainRound(newBoss, 1, missedPatrol))
assert.equal(oldBoss.pressure, 0)
assert.equal(newBoss.pressure, 1)
assert.ok(sfVillainView(newBoss).schemePlan.includes('Flashover'))
assert.ok(!sfVillainView(oldBoss).schemePlan.includes('Flashover'))
const crew = SF_NPC_DECK.map((npc) =>
  sfHenchmanCounter(npc.signature, 'patrol'),
)
assert.equal(new Set(crew).size, 8)
for (const counter of crew)
  assert.ok(sfHenchmanCounterText(counter).includes('1 extra'))
const occupied = { count: 5, warned: true, destroyed: false }
const arm = { ...entry(0, 3, 2), armor: 1 }
const cases: [SfThreatCounter, SfActivityEntry[], SfActivityEntry[]][] = [
  ['commit', [entry(0, 2)], [entry(0)]],
  ['armor', [arm], [entry(0, 3, 2)]],
  ['attribute', [entry(0, 1, 2)], [entry(0, 1, 1)]],
  ['solo', [entry(0, 3)], [entry(0, 3), entry(1)]],
  ['clash', [entry(0, 3), entry(1)], [entry(0, 3)]],
  ['backup', [entry(0, 3), entry(1)], [entry(0, 3)]],
  ['precision', [entry(0)], [entry(0, 2)]],
  ['unarmored', [entry(0)], [arm]],
]
for (const [counter, success, failure] of cases) {
  const yes = sfResolveActivity(
    'patrol',
    occupied,
    2,
    success,
    score,
    first,
    counter,
  )
  const no = sfResolveActivity(
    'patrol',
    occupied,
    2,
    failure,
    score,
    first,
    counter,
  )
  assert.equal(yes.grants[0]?.cleared, 3)
  assert.equal(yes.grants[0]?.renown, SF_THREAT_BOUNTY)
  assert.equal(yes.grants[0]?.ordinary, true)
  assert.equal(no.grants[0]?.cleared, 2)
  assert.equal(no.grants[0]?.ordinary, false)
  assert.equal(yes.threat.count, 2)
  assert.equal(no.threat.count, 3)
}
const twoWinners = sfResolveActivity(
  'patrol',
  occupied,
  4,
  [entry(0, 3), entry(1)],
  score,
  first,
  'backup',
)
assert.equal(
  twoWinners.grants.reduce((sum, grant) => sum + grant.cleared, 0),
  3,
)
assert.equal(
  twoWinners.grants.reduce((sum, grant) => sum + grant.renown, 0),
  1,
)
assert.ok(twoWinners.grants.every((grant) => grant.ordinary))
const bypass = sfResolveActivity(
  'patrol',
  occupied,
  2,
  [entry(0, 3, 0, true)],
  score,
  first,
  'commit',
)
assert.equal(bypass.grants[0]?.cleared, 0)
assert.equal(bypass.grants[0]?.renown, 0)
const recovered = sfResolveActivity(
  'patrol',
  { ...occupied, destroyed: true },
  2,
  [],
  score,
  first,
  'solo',
)
assert.equal(recovered.threat.count, 2)
assert.equal(recovered.threat.destroyed, false)
const oldCrew = sfNewVillain(2, players.slice(0, 2), () => 0.5, true)
const newCrew = sfNewVillain(2, players.slice(0, 2), () => 0.5, true, true)
const crewBoard = sfEmptyThreatBoard()
crewBoard.patrol.count = 4
sfSyncVillainOverlays(oldCrew, crewBoard, players.slice(0, 2), () => 0.1)
sfSyncVillainOverlays(newCrew, crewBoard, players.slice(0, 2), () => 0.1)
assert.deepEqual(sfVillainCounters(oldCrew), {})
assert.deepEqual(sfVillainCounters(newCrew), { patrol: 'precision' })
assert.equal(sfVillainView(oldCrew).overlays[0]?.effect, null)
assert.ok(
  sfVillainView(newCrew).overlays[0]?.effect?.includes('exactly 1 token'),
)
crewBoard.patrol.count = 2
sfSyncVillainOverlays(newCrew, crewBoard, players.slice(0, 2), () => 0.1)
assert.deepEqual(sfVillainCounters(newCrew), {})
// Experimental capacity and neglect options do not change the default.
const capacityEntries = [entry(0, 3), entry(1)]
const singleCapacity = sfResolveActivity(
  'patrol',
  threatened,
  4,
  capacityEntries,
  score,
  first,
  undefined,
  { capacityMode: 'single' },
)
assert.equal(singleCapacity.contested, true)
assert.equal(singleCapacity.grants.length, 1)
const doubleCapacity = sfResolveActivity(
  'research',
  threatened,
  4,
  capacityEntries,
  score,
  first,
  undefined,
  { capacityMode: 'double-four' },
)
assert.equal(doubleCapacity.contested, false)
assert.equal(doubleCapacity.grants.length, 2)
assert.equal(
  doubleCapacity.grants.reduce((sum, grant) => sum + grant.renown, 0),
  1,
)
assert.equal(
  sfResolveActivity(
    'research',
    zero,
    2,
    capacityEntries,
    score,
    first,
    undefined,
    { capacityMode: 'double-four' },
  ).capacity,
  1,
)
const perSeat = sfResolveActivity(
  'research',
  zero,
  4,
  [entry(0)],
  score,
  first,
  undefined,
  { neglectMode: 'per-seat' },
)
assert.equal(perSeat.threat.count, 3)
assert.equal(
  sfResolveActivity('research', zero, 4, [entry(0)], score, first).threat.count,
  0,
)
const severeNeglect = { neglectMode: 'per-seat' } as const
assert.equal(
  sfResolveActivity(
    'villain',
    occupied,
    4,
    [],
    score,
    first,
    undefined,
    severeNeglect,
  ).threat.destroyed,
  false,
)
assert.equal(
  sfResolveActivity(
    'patrol',
    occupied,
    4,
    [],
    score,
    first,
    undefined,
    severeNeglect,
  ).threat.destroyed,
  true,
)
assert.equal(
  sfResolveActivity(
    'patrol',
    { ...occupied, destroyed: true },
    4,
    [],
    score,
    first,
    undefined,
    severeNeglect,
  ).threat.destroyed,
  false,
)
const incidentBoard = sfEmptyThreatBoard()
for (const { id } of SF_ACTIVITY_BOARD) incidentBoard[id].count = 2
const incidentNames = new Set<string>()
for (const scheme of Object.keys(SF_SCHEMES) as SfSchemeId[]) {
  for (const pressure of [0, 3, 6]) {
    const incident = sfDoomEvent(scheme, pressure, 1, incidentBoard)!
    incidentNames.add(incident.title)
    assert.equal(incident.stage, pressure / 3)
    const noClear = sfResolveActivityBoard(
      incidentBoard,
      2,
      {},
      (_lane, bid) => score(bid),
      first,
    ).outcomes
    assert.equal(
      sfResolveDoomEvent(incident, noClear).pressureDelta,
      pressure ? 1 : 0,
    )
    const cleared = sfResolveActivityBoard(
      incidentBoard,
      2,
      { [incident.lane]: [entry(0)] },
      (_lane, bid) => score(bid),
      first,
    ).outcomes
    assert.equal(
      sfResolveDoomEvent(incident, cleared).pressureDelta,
      pressure >= 6 ? -2 : -1,
    )
    const other = SF_ACTIVITY_BOARD.find(({ id }) => id !== incident.lane)!.id
    const elsewhere = sfResolveActivityBoard(
      incidentBoard,
      2,
      { [other]: [entry(0)] },
      (_lane, bid) => score(bid),
      first,
    ).outcomes
    assert.equal(sfResolveDoomEvent(incident, elsewhere).pressureDelta, 0)
  }
}
assert.equal(incidentNames.size, 18)
assert.equal(sfDoomEvent('chaos', 8, 1, sfEmptyThreatBoard()), null)
const recoveryBoard = sfEmptyThreatBoard()
recoveryBoard.patrol = { count: 5, warned: false, destroyed: true }
recoveryBoard.villain.count = 1
assert.equal(sfDoomEvent('chaos', 8, 1, recoveryBoard)?.lane, 'villain')
const escalating = sfNewVillain(
  2,
  players.slice(0, 2),
  () => 0.5,
  true,
  true,
  true,
)
escalating.scheme = 'chaos'
sfPrepareVillainIncident(escalating, 1, recoveryBoard)
assert.equal(sfVillainView(escalating).incident?.lane, 'villain')
const eventOutcomes = sfResolveActivityBoard(
  recoveryBoard,
  2,
  { villain: [entry(0)] },
  (_lane, bid) => score(bid),
  first,
).outcomes
assert.ok(sfRecordVillainRound(escalating, 1, eventOutcomes))
assert.equal(sfVillainView(escalating).incident, null)
assert.ok(sfVillainView(escalating).incidentResult?.cleared)
assert.equal(escalating.contribution[0], 1)
assert.equal(sfRecordVillainRound(escalating, 1, eventOutcomes), false)
console.log('Superfamous independent antagonist and finale: OK')

for (const seats of [2, 3, 4] as const) {
  for (const mode of ['pool-two', 'pool-per-seat', 'pool-focus'] as const) {
    const empty = sfEmptyThreatBoard()
    const result = sfResolveActivityBoard(
      empty,
      seats,
      {},
      () => 0,
      (choices) => choices[0]!,
      {},
      { neglectMode: mode },
      1,
    )
    const counts = Object.values(result.next).map((threat) => threat.count)
    assert.equal(
      counts.reduce((sum, n) => sum + n, 0),
      mode === 'pool-two' ? 2 : seats,
    )
    assert.equal(Math.max(...counts), mode === 'pool-focus' ? seats : 1)
    const rotated = sfResolveActivityBoard(
      empty,
      seats,
      {},
      () => 0,
      (choices) => choices[0]!,
      {},
      { neglectMode: mode },
      2,
    )
    assert.notDeepEqual(rotated.next, result.next)
  }
}
console.log('Superfamous fixed threat pool distribution and rotating ties: OK')

// These headless options deliberately do not mutate career contribution.
const accountingFixture = sfNewVillain(4, players.slice(0, 4), () => 0.5)
accountingFixture.round = 8
accountingFixture.contribution = [16, 9, 4, 1]
accountingFixture.recentContribution = [3, 1, 0, 0]
assert.equal(sfVillainFinale(accountingFixture)?.total, 30)
assert.equal(sfVillainFinale(accountingFixture, 4, 'cap-six')?.total, 17)
assert.equal(sfVillainFinale(accountingFixture, 4, 'diminishing')?.total, 20)
assert.equal(sfVillainFinale(accountingFixture, 2, 'recent')?.total, 4)
assert.equal(
  sfVillainFinale(accountingFixture, 2, 'recent')?.villainFirst,
  true,
)
assert.deepEqual(accountingFixture.contribution, [16, 9, 4, 1])
assert.deepEqual(accountingFixture.recentContribution, [3, 1, 0, 0])
const recentFixture = sfNewVillain(2, players.slice(0, 2), () => 0.5)
recentFixture.recentContribution = [3, 0]
const recentBoard = sfResolveActivityBoard(
  sfEmptyThreatBoard(),
  2,
  { villain: [entry(0)] },
  (_lane, bid) => score(bid),
  first,
)
assert.ok(
  sfRecordVillainRound(recentFixture, 1, recentBoard.outcomes, false, 'recent'),
)
assert.deepEqual(recentFixture.recentContribution, [2, 0])
assert.ok(sfChooseVillainReward(recentFixture, 0, 'hijack', false, 'recent'))
assert.deepEqual(recentFixture.recentContribution, [2, 0])
assert.equal(recentFixture.contribution[0], 2)
assert.ok(
  sfRecordVillainRound(recentFixture, 2, recentBoard.outcomes, false, 'recent'),
)
assert.ok(sfChooseVillainReward(recentFixture, 0, 'foil', false, 'recent'))
assert.deepEqual(recentFixture.recentContribution, [3, 0])
assert.equal(recentFixture.contribution[0], 4)
console.log('Superfamous capped, diminishing and recent finale accounting: OK')
