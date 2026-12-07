import assert from 'node:assert/strict'
import {
  TRAIN_CHOICES,
  chooseTrain,
  newTrainProgress,
  restoreTrainProgress,
  trainConsequences,
  replayTrainEncounters,
  restoreVerifiedTrainProgress,
} from '../memoryDungeon/lastTrain'

import {
  EARTH_PACKETS,
  earthPacketAt,
  earthPacketArtPath,
  earthPacketChoiceArtPath,
  earthPacketEcho,
  earthPacketLedgers,
} from '../memoryDungeon/earthPackets'
import {
  compactEarthJournal,
  earnedEarthWitnessComparison,
  earnedEarthInventory,
  earnedSecondPlatform,
  earnedUnclaimedLetter,
  earnedLastLight,
  archiveEarthUnlocks,
  restoreEarthUnlockArchive,
  earthUnlockSource,
  normalizeDisabledEarthUnlocks,
  earnedBorrowedName,
  validateEarthPairUnlocks,
  unclaimedLetterChoice,
  replayEarthJournal,
  type EarthJournalAction,
} from '../memoryDungeon/earthJournal'
import { worldEvent } from '../memoryDungeon/overworldEventCatalog'
import { earthRealityReady } from '../memoryDungeon/earthAct'

const scenes = Object.keys(TRAIN_CHOICES) as (keyof typeof TRAIN_CHOICES)[]
assert.equal(scenes.length, 4)
assert.equal(new Set(scenes.flatMap((scene) => TRAIN_CHOICES[scene])).size, 12)

for (const door of [...TRAIN_CHOICES.e03Door, undefined])
  for (const timetable of [...TRAIN_CHOICES.e03Timetable, undefined])
    for (const platform of [...TRAIN_CHOICES.e04Platform, undefined])
      for (const carriage of [...TRAIN_CHOICES.e04Carriage, undefined]) {
        let progress = newTrainProgress()
        if (door) progress = chooseTrain(progress, 'e03Door', door)
        if (timetable)
          progress = chooseTrain(progress, 'e03Timetable', timetable)
        if (platform) progress = chooseTrain(progress, 'e04Platform', platform)
        if (carriage) progress = chooseTrain(progress, 'e04Carriage', carriage)
        assert.deepEqual(restoreTrainProgress(progress), progress)
        const effects = trainConsequences(progress)
        assert.equal(effects.trainToken, door === 'md.train.e03.release')
        assert.equal(effects.trainRouteSlip, door === 'md.train.e03.wait')
        assert.equal(
          effects.trainEchoFragment,
          platform === 'md.train.e04.open' ||
            platform === 'md.train.e04.listen',
        )
        assert.equal(
          effects.trainWitness,
          door === 'md.train.e03.release'
            ? 'public'
            : door === 'md.train.e03.wait'
              ? 'private'
              : door === 'md.train.e03.leave'
                ? 'none'
                : null,
        )
        for (const scene of scenes)
          for (const replacement of TRAIN_CHOICES[scene]) {
            const replay = chooseTrain(progress, scene, replacement)
            if (progress.decisions[scene]) assert.deepEqual(replay, progress)
            assert.deepEqual(
              trainConsequences(replay),
              trainConsequences(restoreTrainProgress(replay)!),
            )
          }
      }

for (const forged of [
  { version: 2, decisions: {} },
  { version: 1, decisions: { e03Door: 'forged' } },
  { version: 1, decisions: { e04Carriage: undefined } },
  { version: 1, decisions: { other: 'md.train.e03.wait' } },
  { version: 1, decisions: {}, injected: true },
  { version: 1, decisions: [] },
  Object.assign(Object.create(null), { version: 1, decisions: {} }),
]) {
  assert.equal(restoreTrainProgress(forged), null)
  assert.deepEqual(
    trainConsequences(forged as never),
    trainConsequences(newTrainProgress()),
  )
  assert.equal(
    chooseTrain(forged as never, 'e03Door', 'md.train.e03.release'),
    forged,
  )
}

assert.deepEqual(restoreTrainProgress(null), newTrainProgress())
assert.deepEqual(restoreTrainProgress(undefined), newTrainProgress())

const visited = [
  {
    world: 'e03' as const,
    scene: 'e03Door' as const,
    choice: 'md.train.e03.wait',
  },
  {
    world: 'e04' as const,
    scene: 'e04Platform' as const,
    choice: 'md.train.e04.listen',
  },
]
const verified = replayTrainEncounters(visited)
assert.deepEqual(verified.decisions, {
  e03Door: 'md.train.e03.wait',
  e04Platform: 'md.train.e04.listen',
})
assert.deepEqual(restoreVerifiedTrainProgress(verified, visited), verified)
assert.equal(
  restoreVerifiedTrainProgress(
    {
      version: 1,
      decisions: { ...verified.decisions, e04Carriage: 'md.train.e04.name' },
    },
    visited,
  ),
  null,
)
assert.equal(
  restoreVerifiedTrainProgress(
    { version: 1, decisions: { e04Platform: 'md.train.e04.listen' } },
    visited,
  ),
  null,
)
assert.deepEqual(
  replayTrainEncounters([
    { world: 'e03', scene: 'e04Platform', choice: 'md.train.e04.open' },
    ...visited,
    { world: 'e03', scene: 'e03Door', choice: 'md.train.e03.release' },
    { world: 'e04', scene: 'e04Carriage', choice: 'invalid-choice' },
  ]),
  verified,
)
assert.deepEqual(
  trainConsequences(replayTrainEncounters([])),
  trainConsequences(newTrainProgress()),
)

// The expedition's world order is irreversible: e03 rewards cannot be
// backfilled after e04 begins, even with otherwise valid scene/choice IDs.
const outOfOrder = [
  {
    world: 'e04' as const,
    scene: 'e04Platform' as const,
    choice: 'md.train.e04.listen',
  },
  {
    world: 'e03' as const,
    scene: 'e03Door' as const,
    choice: 'md.train.e03.release',
  },
  {
    world: 'e04' as const,
    scene: 'e04Carriage' as const,
    choice: 'md.train.e04.map',
  },
]
const orderedNight = replayTrainEncounters(outOfOrder)
assert.equal(orderedNight.decisions.e03Door, undefined)
assert.equal(orderedNight.decisions.e04Platform, 'md.train.e04.listen')
assert.equal(orderedNight.decisions.e04Carriage, 'md.train.e04.map')
assert.equal(trainConsequences(orderedNight).trainToken, false)
assert.equal(
  restoreVerifiedTrainProgress(
    {
      version: 1,
      decisions: {
        e03Door: 'md.train.e03.release',
        e04Platform: 'md.train.e04.listen',
        e04Carriage: 'md.train.e04.map',
      },
    },
    outOfOrder,
  ),
  null,
)
assert.deepEqual(
  restoreVerifiedTrainProgress(orderedNight, outOfOrder),
  orderedNight,
)

// A malformed e04 choice cannot prematurely seal e03. The first valid e04
// decision is the actual chronological boundary for replayed rewards.
const invalidNightThenDay = [
  { world: 'e04' as const, scene: 'e04Platform' as const, choice: 'forged' },
  {
    world: 'e03' as const,
    scene: 'e03Door' as const,
    choice: 'md.train.e03.release',
  },
  {
    world: 'e04' as const,
    scene: 'e04Platform' as const,
    choice: 'md.train.e04.listen',
  },
  {
    world: 'e03' as const,
    scene: 'e03Timetable' as const,
    choice: 'md.train.e03.share',
  },
]
const recoveredDay = replayTrainEncounters(invalidNightThenDay)
assert.deepEqual(recoveredDay.decisions, {
  e03Door: 'md.train.e03.release',
  e04Platform: 'md.train.e04.listen',
})
assert.equal(trainConsequences(recoveredDay).trainToken, true)
assert.equal(recoveredDay.decisions.e03Timetable, undefined)
assert.deepEqual(
  restoreVerifiedTrainProgress(recoveredDay, invalidNightThenDay),
  recoveredDay,
)

assert.equal(EARTH_PACKETS.length, 8)
const artPaths = EARTH_PACKETS.flatMap((packet) => [
  earthPacketArtPath(packet.scene),
  ...packet.choices.map((choice) => {
    assert.equal(choice.image, earthPacketChoiceArtPath(choice.id))
    return choice.image
  }),
])
assert.equal(new Set(artPaths).size, 32)
assert.equal(
  new Set(EARTH_PACKETS.flatMap((p) => p.choices.map((c) => c.id))).size,
  24,
)
for (const packet of EARTH_PACKETS) {
  const event = worldEvent(packet.world, packet.key)
  assert.ok(event, packet.title + ': existing location')
  assert.equal(earthPacketAt(packet.world, packet.key), packet)
  assert.ok(
    packet.choices.every(
      (choice) => !event.choices.some((main) => main.id === choice.id),
    ),
  )
  const route: EarthJournalAction[] = []
  const [x, y] = packet.key.split(',').map(Number) as [number, number]
  for (let col = 2; col <= x; col++)
    route.push({ type: 'travel', key: col + ',1' })
  for (let row = 2; row <= y; row++)
    route.push({ type: 'travel', key: x + ',' + row })
  const before = replayEarthJournal(packet.world, route)!
  assert.ok(before)
  assert.equal(before.packetChoices, undefined)
  for (const choice of packet.choices) {
    const action = {
      type: 'packet',
      key: packet.key,
      choiceId: choice.id,
    } as const
    const saved = [...route, action]
    const after = replayEarthJournal(packet.world, saved)!
    assert.ok(after)
    assert.deepEqual(
      after.progress,
      before.progress,
      'optional packet cannot affect main campaign',
    )
    assert.equal(after.packetChoices?.[packet.scene], choice.id)
    assert.deepEqual(
      replayEarthJournal(packet.world, JSON.parse(JSON.stringify(saved))),
      after,
    )
    assert.equal(
      replayEarthJournal(packet.world, [action]),
      null,
      'unvisited packet cannot resolve',
    )
    assert.equal(
      replayEarthJournal(packet.world, [...saved, action]),
      null,
      'duplicate packet action',
    )
    assert.equal(
      replayEarthJournal(packet.world, [
        ...route,
        { ...action, choiceId: 'forged' },
      ]),
      null,
    )
    assert.equal(
      replayEarthJournal(packet.world === 'e03' ? 'e04' : 'e03', saved),
      null,
      'wrong world',
    )
    const compacted = compactEarthJournal(packet.world, saved)
    assert.ok(compacted)
    assert.deepEqual(
      replayEarthJournal(packet.world, compacted)?.packetChoices,
      after.packetChoices,
    )
  }
}
const packetLedgers = earthPacketLedgers(
  { e03Door: 'md.train.e03.wait', e03Letter: 'earth-letter-deliver' },
  { e04Platform: 'md.train.e04.listen', e04Archive: 'earth-archive-annotate' },
)
assert.equal(trainConsequences(packetLedgers.train).trainRouteSlip, true)
assert.equal(trainConsequences(packetLedgers.train).trainEchoFragment, true)
assert.match(earthPacketEcho('e04Platform', packetLedgers), /steady counting/)
assert.match(earthPacketEcho('e04Archive', packetLedgers), /drawer opens/)
assert.equal(earthPacketLedgers({}, {}).train.decisions.e04Platform, undefined)

const witnessRoute = (choiceId: string): EarthJournalAction[] => [
  { type: 'travel', key: '2,1' },
  { type: 'travel', key: '2,2' },
  { type: 'travel', key: '2,3' },
  { type: 'packet', key: '2,3', choiceId },
]
const completed = ['e01', 'e02', 'e03']
const witnessedDay = witnessRoute('earth-witness-ask')
const witnessedNight = witnessRoute('earth-return-witness')
for (const dayChoice of [
  'earth-witness-ask',
  'earth-witness-refuse',
  'earth-witness-protect',
])
  for (const nightChoice of [
    'earth-return-offer',
    'earth-return-decline',
    'earth-return-witness',
  ]) {
    const day = witnessRoute(dayChoice)
    const night = witnessRoute(nightChoice)
    const comparison = earnedEarthWitnessComparison(day, night, completed)
    assert.equal(
      Boolean(comparison),
      dayChoice === 'earth-witness-ask' &&
        nightChoice === 'earth-return-witness',
    )
    assert.deepEqual(
      earnedEarthWitnessComparison(
        JSON.parse(JSON.stringify(day)),
        JSON.parse(JSON.stringify(night)),
        completed,
      ),
      comparison,
    )
  }
const comparison = earnedEarthWitnessComparison(
  witnessedDay,
  witnessedNight,
  completed,
)!
assert.equal(comparison.length, 2)
assert.equal(new Set(comparison.map((account) => account.artPath)).size, 2)
for (const gate of [[], ['e02'], ['e03']])
  assert.equal(
    earnedEarthWitnessComparison(witnessedDay, witnessedNight, gate),
    null,
  )
for (const bad of [
  [],
  witnessedDay.slice(0, -1),
  witnessedDay.slice(-1),
  [...witnessedDay, witnessedDay.at(-1)],
  { packetChoices: { e03Witness: 'earth-witness-ask' } },
])
  assert.equal(
    earnedEarthWitnessComparison(bad, witnessedNight, completed),
    null,
  )
assert.equal(
  earnedEarthWitnessComparison(
    witnessedDay,
    witnessedNight.slice(0, -1),
    completed,
  ),
  null,
)
assert.equal(
  earnedEarthWitnessComparison(witnessedNight, witnessedDay, completed),
  null,
)
assert.deepEqual(
  earnedEarthWitnessComparison(
    compactEarthJournal('e03', witnessedDay),
    compactEarthJournal('e04', witnessedNight),
    completed,
  ),
  comparison,
)

const inventoryDay: EarthJournalAction[] = [
  { type: 'travel', key: '2,1' },
  { type: 'travel', key: '3,1' },
  { type: 'travel', key: '4,1' },
  { type: 'travel', key: '5,1' },
  { type: 'travel', key: '5,2' },
  { type: 'choose', key: '5,2', choiceId: 'care' },
]
const inventoryNight: EarthJournalAction[] = [
  { type: 'travel', key: '1,2' },
  { type: 'travel', key: '1,3' },
  { type: 'travel', key: '1,4' },
]
const inventoryGate = ['e01', 'e02', 'e03']
const consultation = {
  type: 'inventory',
  key: '1,4',
  target: '1,5',
} as const
assert.deepEqual(
  earnedEarthInventory(inventoryDay, inventoryNight, inventoryGate),
  { targets: ['1,5'], used: null },
)
const consulted = [...inventoryNight, consultation]
const inventoryResult = earnedEarthInventory(
  inventoryDay,
  consulted,
  inventoryGate,
)
assert.deepEqual(inventoryResult, {
  targets: [],
  used: { key: '1,5', category: 'Tool' },
})
assert.deepEqual(
  replayEarthJournal('e04', consulted)?.progress,
  replayEarthJournal('e04', inventoryNight)?.progress,
)
assert.deepEqual(
  earnedEarthInventory(
    inventoryDay,
    compactEarthJournal('e04', consulted),
    inventoryGate,
  ),
  inventoryResult,
)
assert.deepEqual(
  earnedEarthInventory(
    inventoryDay,
    JSON.parse(JSON.stringify(consulted)),
    inventoryGate,
  ),
  inventoryResult,
)
assert.equal(
  earnedEarthInventory(inventoryDay.slice(0, -1), consulted, inventoryGate),
  null,
)
assert.equal(
  earnedEarthInventory(
    [
      ...inventoryDay.slice(0, -1),
      { type: 'choose', key: '5,2', choiceId: 'risk' },
    ],
    consulted,
    inventoryGate,
  ),
  null,
)
assert.equal(earnedEarthInventory(inventoryDay, consulted, ['e02']), null)
assert.equal(
  earnedEarthInventory(
    { choices: { '5,2': 'care' } },
    consulted,
    inventoryGate,
  ),
  null,
)
assert.equal(replayEarthJournal('e04', [...consulted, consultation]), null)
assert.equal(replayEarthJournal('e03', consulted), null)
assert.equal(
  replayEarthJournal('e04', [
    ...inventoryNight,
    { ...consultation, target: '8,7' },
  ]),
  null,
)
assert.equal(
  replayEarthJournal('e04', [
    ...inventoryNight,
    { ...consultation, target: '2,4' },
  ]),
  null,
)
const afterDiscovery: EarthJournalAction[] = [
  ...inventoryNight,
  { type: 'travel', key: '1,5' },
  { type: 'choose', key: '1,5', choiceId: 'notice' },
  { type: 'travel', key: '1,4' },
]
assert.equal(replayEarthJournal('e04', [...afterDiscovery, consultation]), null)

const platformDay: EarthJournalAction[] = [
  { type: 'travel', key: '2,1' },
  { type: 'packet', key: '2,1', choiceId: 'md.train.e03.wait' },
  { type: 'travel', key: '3,1' },
  { type: 'travel', key: '4,1' },
  { type: 'packet', key: '4,1', choiceId: 'md.train.e03.return' },
]
const platformNight: EarthJournalAction[] = [{ type: 'travel', key: '2,1' }]
const platformAction = { type: 'platform', key: '2,1' } as const
const platformUsed = [...platformNight, platformAction]
assert.deepEqual(earnedSecondPlatform(platformDay, platformNight, completed), {
  available: true,
  used: false,
})
assert.deepEqual(earnedSecondPlatform(platformDay, platformUsed, completed), {
  available: false,
  used: true,
})
assert.deepEqual(
  replayEarthJournal('e04', platformUsed)?.progress,
  replayEarthJournal('e04', platformNight)?.progress,
)
for (const door of TRAIN_CHOICES.e03Door)
  for (const timetable of TRAIN_CHOICES.e03Timetable) {
    const route = platformDay.map((action) =>
      action.type === 'packet'
        ? { ...action, choiceId: action.key === '2,1' ? door : timetable }
        : action,
    )
    assert.equal(
      Boolean(earnedSecondPlatform(route, platformNight, completed)),
      door === 'md.train.e03.wait' && timetable === 'md.train.e03.return',
    )
  }
assert.equal(earnedSecondPlatform(platformDay, platformNight, ['e02']), null)
assert.equal(
  earnedSecondPlatform(platformDay.slice(0, -1), platformNight, completed),
  null,
)
assert.equal(
  earnedSecondPlatform(
    {
      packetChoices: {
        e03Door: 'md.train.e03.wait',
        e03Timetable: 'md.train.e03.return',
      },
    },
    platformNight,
    completed,
  ),
  null,
)
assert.equal(replayEarthJournal('e04', [platformAction]), null)
assert.equal(replayEarthJournal('e03', platformUsed), null)
assert.equal(replayEarthJournal('e04', [...platformUsed, platformAction]), null)
assert.equal(
  replayEarthJournal('e04', [
    ...platformNight,
    { type: 'packet', key: '2,1', choiceId: 'md.train.e04.listen' },
    platformAction,
  ]),
  null,
)
assert.deepEqual(
  earnedSecondPlatform(
    platformDay,
    compactEarthJournal('e04', platformUsed),
    completed,
  ),
  earnedSecondPlatform(
    platformDay,
    JSON.parse(JSON.stringify(platformUsed)),
    completed,
  ),
)

const letterDay: EarthJournalAction[] = [
  { type: 'travel', key: '2,1' },
  { type: 'travel', key: '3,1' },
  { type: 'travel', key: '4,1' },
  { type: 'travel', key: '5,1' },
  { type: 'travel', key: '6,1' },
  { type: 'travel', key: '7,1' },
  { type: 'travel', key: '7,2' },
  { type: 'travel', key: '7,3' },
  { type: 'travel', key: '7,4' },
  { type: 'travel', key: '7,5' },
  { type: 'travel', key: '7,6' },
  { type: 'packet', key: '7,6', choiceId: 'earth-letter-deliver' },
]
const courierNight: EarthJournalAction[] = [
  { type: 'travel', key: '2,1' },
  { type: 'travel', key: '3,1' },
  { type: 'travel', key: '4,1' },
  { type: 'travel', key: '5,1' },
  { type: 'travel', key: '5,2' },
  { type: 'travel', key: '5,3' },
  { type: 'travel', key: '5,4' },
  { type: 'travel', key: '5,5' },
  { type: 'travel', key: '5,6' },
]
const letterAction = { type: 'unclaimed-letter', key: '5,6' } as const
const letterUsed = [...courierNight, letterAction]
assert.deepEqual(earnedUnclaimedLetter(letterDay, courierNight, completed), {
  available: true,
  used: false,
})
assert.deepEqual(earnedUnclaimedLetter(letterDay, letterUsed, completed), {
  available: false,
  used: true,
})
assert.equal(unclaimedLetterChoice().effects.supplies, undefined)
const beforeLetter = replayEarthJournal('e04', courierNight)!.progress
const afterLetter = replayEarthJournal('e04', letterUsed)!.progress
for (const key of ['supplies', 'trust', 'evidence', 'danger'] as const)
  assert.equal(afterLetter[key], beforeLetter[key])
assert.equal(afterLetter.choices['5,6'], 'unclaimed-letter')
assert.equal(validateEarthPairUnlocks(letterDay, letterUsed, completed), true)
for (const choiceId of ['earth-letter-shelve', 'earth-letter-copy']) {
  const alternate = [
    ...letterDay.slice(0, -1),
    { type: 'packet', key: '7,6', choiceId },
  ]
  assert.equal(earnedUnclaimedLetter(alternate, courierNight, completed), null)
  assert.equal(
    validateEarthPairUnlocks(alternate, letterUsed, completed),
    false,
  )
}
assert.equal(
  validateEarthPairUnlocks(letterDay.slice(0, -1), letterUsed, completed),
  false,
)
assert.equal(validateEarthPairUnlocks(letterDay, letterUsed, ['e02']), false)
assert.equal(
  validateEarthPairUnlocks(
    { packetChoices: { e03Letter: 'earth-letter-deliver' } },
    letterUsed,
    completed,
  ),
  false,
)
assert.equal(replayEarthJournal('e04', [letterAction]), null)
assert.equal(replayEarthJournal('e03', letterUsed), null)
assert.equal(replayEarthJournal('e04', [...letterUsed, letterAction]), null)
assert.equal(
  replayEarthJournal('e04', [
    ...letterUsed,
    { type: 'choose', key: '5,6', choiceId: 'care' },
  ]),
  null,
)
assert.equal(
  replayEarthJournal('e04', [
    ...courierNight,
    { type: 'choose', key: '5,6', choiceId: 'risk' },
    letterAction,
  ]),
  null,
)
assert.equal(
  validateEarthPairUnlocks(
    letterDay,
    compactEarthJournal('e04', letterUsed),
    completed,
  ),
  true,
)
assert.deepEqual(
  earnedUnclaimedLetter(
    letterDay,
    JSON.parse(JSON.stringify(letterUsed)),
    completed,
  ),
  earnedUnclaimedLetter(
    letterDay,
    compactEarthJournal('e04', letterUsed),
    completed,
  ),
)

const lightDay: EarthJournalAction[] = [
  ...courierNight,
  { type: 'choose', key: '5,6', choiceId: 'care' },
  { type: 'leave-light', key: '5,6' },
]
const liftNight: EarthJournalAction[] = [
  { type: 'travel', key: '1,2' },
  { type: 'travel', key: '1,3' },
  { type: 'travel', key: '1,4' },
]
const lightAction = { type: 'last-light', key: '1,4' } as const
const lightUsed = [...liftNight, lightAction]
assert.deepEqual(earnedLastLight(lightDay, liftNight, completed), {
  available: true,
  used: false,
})
assert.deepEqual(earnedLastLight(lightDay, lightUsed, completed), {
  available: false,
  used: true,
})
assert.equal(earnedLastLight(lightDay.slice(0, -1), liftNight, completed), null)
assert.equal(
  replayEarthJournal('e03', [
    ...courierNight,
    { type: 'leave-light', key: '5,6' },
  ]),
  null,
)
assert.equal(
  replayEarthJournal('e03', [...lightDay, { type: 'leave-light', key: '5,6' }]),
  null,
)
assert.equal(validateEarthPairUnlocks(lightDay, lightUsed, completed), true)
assert.equal(
  validateEarthPairUnlocks(courierNight, lightUsed, completed),
  false,
)
assert.equal(replayEarthJournal('e04', [...lightUsed, lightAction]), null)
assert.equal(replayEarthJournal('e03', lightUsed), null)
assert.deepEqual(
  earnedLastLight(lightDay, compactEarthJournal('e04', lightUsed), completed),
  earnedLastLight(lightDay, lightUsed, completed),
)
assert.deepEqual(
  earnedLastLight(compactEarthJournal('e03', lightDay), lightUsed, completed),
  earnedLastLight(lightDay, lightUsed, completed),
)

const gateRoute: EarthJournalAction[] = platformDay.filter(
  (action) => action.type === 'travel',
)
gateRoute.push({ type: 'travel', key: '5,1' }, { type: 'travel', key: '6,1' })
const nameDay: EarthJournalAction[] = [
  ...gateRoute,
  { type: 'choose', key: '6,1', choiceId: 'care' },
]
const nameAction = { type: 'borrowed-name', key: '6,1' } as const
const failedName = [...gateRoute, nameAction]
assert.deepEqual(earnedBorrowedName(nameDay, gateRoute, completed), {
  available: true,
  attempted: false,
  used: false,
})
assert.deepEqual(earnedBorrowedName(nameDay, failedName, completed), {
  available: false,
  attempted: true,
  used: false,
})
assert.ok(
  replayEarthJournal('e04', [
    ...failedName,
    { type: 'choose', key: '6,1', choiceId: 'care' },
  ]),
)
assert.equal(replayEarthJournal('e04', [...failedName, nameAction]), null)
assert.equal(validateEarthPairUnlocks(gateRoute, failedName, completed), false)
assert.equal(validateEarthPairUnlocks(nameDay, failedName, completed), true)
assert.equal(
  earnedBorrowedName(
    [...gateRoute, { type: 'choose', key: '6,1', choiceId: 'risk' }],
    gateRoute,
    completed,
  ),
  null,
)
const evidencedGate: EarthJournalAction[] = [
  { type: 'travel', key: '2,1' },
  { type: 'travel', key: '2,2' },
  { type: 'travel', key: '2,3' },
  { type: 'choose', key: '2,3', choiceId: 'card-six' },
  { type: 'travel', key: '2,2' },
  { type: 'travel', key: '2,1' },
  ...gateRoute.slice(1),
]
const nameUsed = [...evidencedGate, nameAction]
assert.deepEqual(earnedBorrowedName(nameDay, nameUsed, completed), {
  available: false,
  attempted: true,
  used: true,
})
assert.equal(
  replayEarthJournal('e04', nameUsed)?.progress.choices['6,1'],
  'borrowed-name',
)
assert.deepEqual(
  earnedBorrowedName(nameDay, compactEarthJournal('e04', nameUsed), completed),
  earnedBorrowedName(nameDay, nameUsed, completed),
)
for (const [before, after] of [
  [liftNight, lightUsed],
  [gateRoute, failedName],
  [evidencedGate, nameUsed],
] as const) {
  for (const key of ['supplies', 'trust', 'evidence', 'danger'] as const)
    assert.equal(
      replayEarthJournal('e04', before)?.progress[key],
      replayEarthJournal('e04', after)?.progress[key],
    )
}

function finishArchiveDay(source: EarthJournalAction[]): EarthJournalAction[] {
  const state = replayEarthJournal('e03', source)!
  const route = [...source]
  const answered = new Set(Object.keys(state.progress.choices))
  let [x, y] = state.position.split(',').map(Number) as [number, number]
  const go = (a: number, b: number) => {
    while (x !== a) {
      x += Math.sign(a - x)
      route.push({ type: 'travel', key: x + ',' + y })
    }
    while (y !== b) {
      y += Math.sign(b - y)
      route.push({ type: 'travel', key: x + ',' + y })
    }
  }
  for (let row = 1; row <= 8; row++)
    for (let column = 1; column <= 8; column++) {
      go(row % 2 ? column : 9 - column, row)
      const key = x + ',' + y
      if (!answered.has(key))
        route.push({
          type: 'choose',
          key,
          choiceId: worldEvent('e03', key)!.choices[0]!.id,
        })
    }
  assert.ok(
    earthRealityReady('e03', replayEarthJournal('e03', route)!.progress),
  )
  return route
}
assert.deepEqual(archiveEarthUnlocks({}, lightDay, [], completed), {})
let archive = archiveEarthUnlocks({}, finishArchiveDay(lightDay), [], completed)
archive = archiveEarthUnlocks(archive, finishArchiveDay(nameDay), [], completed)
archive = archiveEarthUnlocks(
  archive,
  finishArchiveDay(letterDay),
  [],
  completed,
)
archive = archiveEarthUnlocks(
  archive,
  finishArchiveDay(platformDay),
  [],
  completed,
)
archive = archiveEarthUnlocks(
  archive,
  finishArchiveDay(inventoryDay),
  [],
  completed,
)
archive = archiveEarthUnlocks(
  archive,
  finishArchiveDay(witnessedDay),
  witnessedNight,
  completed,
)
const restoredArchive = restoreEarthUnlockArchive(
  JSON.parse(JSON.stringify({ version: 1, proofs: archive })),
)
assert.equal(Object.keys(restoredArchive).length, 6)
assert.equal(
  archiveEarthUnlocks(archive, finishArchiveDay(lightDay), [], completed),
  archive,
)
const archivedWitness = restoredArchive['two-witnesses']!
assert.deepEqual(
  earnedEarthWitnessComparison(
    archivedWitness.day,
    archivedWitness.night,
    completed,
  ),
  earnedEarthWitnessComparison(witnessedDay, witnessedNight, completed),
)
assert.deepEqual(
  restoreEarthUnlockArchive({
    version: 1,
    proofs: { 'last-light': { day: lightDay, night: [] } },
  }),
  {},
)
assert.equal(
  earnedLastLight(
    earthUnlockSource('last-light', [], restoredArchive),
    liftNight,
    completed,
  )?.available,
  true,
)
assert.equal(
  validateEarthPairUnlocks([], lightUsed, completed, restoredArchive),
  true,
)
assert.equal(
  validateEarthPairUnlocks([], lightUsed, completed, restoredArchive, [
    'last-light',
  ]),
  false,
)
assert.equal(validateEarthPairUnlocks([], lightUsed, completed, {}), false)
assert.equal(
  validateEarthPairUnlocks([], lightUsed, ['e02'], restoredArchive),
  false,
)
assert.deepEqual(
  restoreEarthUnlockArchive({
    version: 1,
    proofs: {
      'last-light': { day: { lightLeft: true }, night: [] },
      unknown: true,
    },
  }),
  {},
)
assert.deepEqual(
  normalizeDisabledEarthUnlocks(['last-light', 'last-light', 'fake']),
  ['last-light'],
)
