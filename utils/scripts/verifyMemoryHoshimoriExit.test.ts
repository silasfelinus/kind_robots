import assert from 'node:assert/strict'
import {
  FURNACE_ENDINGS,
  FURNACE_OF_NAMES,
  type FurnaceEntry,
  type FurnaceProgress,
  type FurnaceRoomId,
} from '../memoryDungeon/furnaceOfNames'
import {
  HOSHIMORI_NIGHT_SITES,
  advanceHoshimoriNight,
  canMoveHoshimoriNight,
  newHoshimoriNightProgress,
  restoreHoshimoriNight,
  type NightProgress,
} from '../memoryDungeon/hoshimoriNight'
import {
  HOSHIMORI_WARM_SITES,
  HOSHIMORI_OVEN_ROOMS,
  advanceHoshimoriWarm,
  newHoshimoriWarmProgress,
  restoreHoshimoriWarm,
  type HoshimoriEvent,
  type HoshimoriWarmProgress,
} from '../memoryDungeon/hoshimoriWarm'
import {
  concludeHoshimoriWarm,
  hoshimoriWarmExitReady,
} from '../memoryDungeon/hoshimoriWarmCompletion'
import {
  newEarthChronicle,
  reconcileHoshimoriEarthChronicle,
  reconcileHoshimoriNightEarthChronicle,
  restoreEarthChronicle,
} from '../memoryDungeon/chronicle'
import {
  mergeRealmUnlocks,
  realmGallery,
  validateRealmGallery,
} from '../memoryDungeon/realmGallery'
import { concludeHoshimoriNight } from '../memoryDungeon/hoshimoriNightCompletion'
import {
  chooseMemoryPairEnding,
  chooseMemoryScyllaDeparture,
  completeMemoryExperience,
  newMemoryCampaignProgress,
  rememberMemoryWish,
  type MemoryCampaignProgress,
} from '../memoryDungeon/reimaginerCampaign'

const D = FURNACE_OF_NAMES

function campaignThroughE06(): MemoryCampaignProgress {
  let campaign = completeMemoryExperience(newMemoryCampaignProgress(), 'e01')
  campaign = chooseMemoryPairEnding(campaign, 'e02', 'trust-witnesses')
  campaign = completeMemoryExperience(campaign, 'e02')
  campaign = completeMemoryExperience(campaign, 'e03')
  campaign = rememberMemoryWish(campaign, 'morrow-magic-attempt')
  campaign = chooseMemoryPairEnding(campaign, 'e04', 'divert-the-current')
  campaign = completeMemoryExperience(campaign, 'e04')
  campaign = chooseMemoryScyllaDeparture(campaign, 'tell-char')
  campaign = rememberMemoryWish(campaign, 'scylla-home-wish')
  campaign = completeMemoryExperience(campaign, 'e05')
  campaign = chooseMemoryPairEnding(campaign, 'e06', 'publish-twin-testimony')
  campaign = completeMemoryExperience(campaign, 'e06')
  return campaign
}

function adjacent(key: string): string[] {
  const [x, y] = key.split(',').map(Number)
  return [
    [x! - 1, y!],
    [x! + 1, y!],
    [x!, y! - 1],
    [x!, y! + 1],
  ]
    .filter(
      ([nextX, nextY]) =>
        nextX! >= 1 && nextX! <= 8 && nextY! >= 1 && nextY! <= 8,
    )
    .map(([nextX, nextY]) => nextX + ',' + nextY)
}

function completeNight(
  councilChoice: 'allow-departure' | 'require-consent',
  seed = 73,
  bakeryAlternative = 0,
): NightProgress {
  let progress = newHoshimoriNightProgress(seed)
  const path = [progress.current]
  let turns = 0
  while (Object.keys(progress.choices).length < HOSHIMORI_NIGHT_SITES.length) {
    turns += 1
    assert.ok(turns < 2000, 'night route must not softlock')
    if (!progress.choices[progress.current]) {
      const site = HOSHIMORI_NIGHT_SITES.find(
        (candidate) => candidate.key === progress.current,
      )!
      const choice =
        progress.current === '4,4'
          ? site.choices.find((candidate) => candidate.id === councilChoice)!
          : site.choices[
              progress.current === '4,3' ? bakeryAlternative : turns % 2
            ]!
      progress = advanceHoshimoriNight(progress, {
        type: 'choose',
        id: choice.id,
      })
    }
    if (turns % 13 === 0) {
      const restored = restoreHoshimoriNight(
        JSON.parse(JSON.stringify(progress)),
      )
      assert.deepEqual(restored, progress)
      progress = restored!
    }
    const next = adjacent(progress.current).find(
      (key) =>
        !progress.visited.includes(key) && canMoveHoshimoriNight(progress, key),
    )
    if (next) {
      progress = advanceHoshimoriNight(progress, { type: 'move', to: next })
      path.push(next)
      continue
    }
    path.pop()
    const previous = path.at(-1)
    assert.ok(previous, 'all reachable branches exhausted before 64 sites')
    progress = advanceHoshimoriNight(progress, {
      type: 'move',
      to: previous,
    })
  }
  assert.equal(progress.visited.length, 64)
  return progress
}

function goTo(
  progress: FurnaceProgress,
  target: FurnaceRoomId,
): FurnaceProgress {
  const previous = new Map<FurnaceRoomId, FurnaceRoomId>()
  const queue: FurnaceRoomId[] = [progress.current]
  const seen = new Set(queue)
  for (let index = 0; index < queue.length && !seen.has(target); index += 1)
    for (const next of D.exits(progress, queue[index]!))
      if (!seen.has(next)) {
        seen.add(next)
        previous.set(next, queue[index]!)
        queue.push(next)
      }
  assert.ok(seen.has(target), 'no open route to ' + target)
  const path: FurnaceRoomId[] = []
  for (let step = target; step !== progress.current; step = previous.get(step)!)
    path.unshift(step)
  for (const step of path) progress = D.travel(progress, step)
  return progress
}

function settle(progress: FurnaceProgress): FurnaceProgress {
  const room = D.rooms[progress.current]!
  if (progress.decisions[room.id]) return progress
  const choice = room.choices
    .filter((candidate) => !D.choiceLock(progress, candidate))
    .sort((a, b) => (b.gain?.evidence ?? 0) - (a.gain?.evidence ?? 0))[0]
  assert.ok(choice, room.id + ' must have an earned choice')
  return D.choose(progress, choice.id)
}

function completeFurnace(
  ending: (typeof FURNACE_ENDINGS)[number],
  entry: FurnaceEntry,
): FurnaceProgress {
  let progress = settle(D.newProgress(entry))
  for (let room = 2; room <= 31; room += 1)
    progress = settle(
      goTo(progress, ('FN-' + String(room).padStart(2, '0')) as FurnaceRoomId),
    )
  progress = D.choose(goTo(progress, 'FN-32'), 'truth')
  progress = settle(goTo(progress, 'FN-33'))
  progress = settle(goTo(progress, 'FN-34'))
  progress = D.choose(goTo(progress, 'FN-35'), ending)
  progress = D.choose(goTo(progress, 'FN-36'), 'climb')
  assert.equal(progress.completed, true)
  assert.equal(progress.visited.length, 36)
  assert.equal(Object.keys(progress.decisions).length, 36)
  const replayed = D.restore(JSON.parse(JSON.stringify(progress)), entry)
  assert.equal(replayed.completed, true)
  assert.equal(replayed.ending, ending)
  assert.deepEqual(replayed.decisions, progress.decisions)
  return progress
}

function completeWarm(seed: number): HoshimoriWarmProgress {
  let run = newHoshimoriWarmProgress(seed)
  const act = (event: HoshimoriEvent) => {
    const next = advanceHoshimoriWarm(run, event)
    assert.notEqual(next, run, JSON.stringify(event))
    run = next
  }
  for (let y = 1; y <= 8; y++) {
    for (let i = 1; i <= 8; i++) {
      const x = y % 2 ? i : 9 - i
      const key = x + ',' + y
      if (key !== run.current) act({ type: 'move', to: key })
      const site = HOSHIMORI_WARM_SITES.find(
        (candidate) => candidate.key === key,
      )!
      const choice =
        key === '4,2'
          ? site.choices.find((candidate) => candidate.id === 'pledge')!
          : (site.choices.find((candidate) => (candidate.rations ?? 0) >= 0) ??
            site.choices[0]!)
      act({ type: 'choose', id: choice.id })
    }
  }
  const go = (target: string) => {
    let [x, y] = run.current.split(',').map(Number) as [number, number]
    const [a, b] = target.split(',').map(Number) as [number, number]
    while (x !== a) {
      x += Math.sign(a - x)
      act({ type: 'move', to: x + ',' + y })
    }
    while (y !== b) {
      y += Math.sign(b - y)
      act({ type: 'move', to: x + ',' + y })
    }
  }
  go('4,3')
  for (const type of [
    'enter',
    'enter-wing',
    'enter-ember-wing',
    'enter-cinder-wing',
    'enter-saffron-wing',
    'enter-glass-wing',
    'enter-last-bell',
  ] as const) {
    act({ type })
    while (run.ovenRoom) {
      const room = HOSHIMORI_OVEN_ROOMS.find(
        (candidate) => candidate.id === run.ovenRoom,
      )!
      const choice =
        room.choices.find((candidate) => (candidate.rations ?? 0) >= 0) ??
        room.choices[0]
      act({ type: 'oven-choice', id: choice.id })
    }
    assert.deepEqual(restoreHoshimoriWarm(JSON.parse(JSON.stringify(run))), run)
  }
  go('8,8')
  assert.equal(run.visited.length, 64)
  assert.equal(Object.keys(run.ovenChoices).length, 36)
  assert.ok(hoshimoriWarmExitReady(run))
  return run
}

const initialCampaign = campaignThroughE06()
const campaign = concludeHoshimoriWarm(initialCampaign, completeWarm(73))
assert.ok(campaign)
assert.equal(
  concludeHoshimoriWarm(initialCampaign, newHoshimoriWarmProgress(73)),
  null,
)

for (const [councilChoice, expectedEnding] of [
  ['allow-departure', 'unbar-all-doors'],
  ['require-consent', 'keep-shelter-charter'],
] as const) {
  const night = completeNight(councilChoice)
  assert.equal(
    concludeHoshimoriNight(campaign, night, D.newProgress('named')),
    null,
    'reaching the Furnace is not an earned e08 exit',
  )
  for (const furnaceEnding of FURNACE_ENDINGS) {
    const entry: FurnaceEntry =
      night.choices['4,3'] === 'feed-without-claim' ? 'unnamed' : 'named'
    const completed = concludeHoshimoriNight(
      campaign,
      night,
      completeFurnace(furnaceEnding, entry),
    )
    assert.ok(completed)
    assert.ok(completed.completed.includes('e08'))
    assert.equal(completed.pairDecisions?.e08, expectedEnding)
    assert.equal(
      concludeHoshimoriNight(
        completed,
        night,
        completeFurnace(furnaceEnding, entry),
      ),
      null,
      'an earned exit cannot complete e08 twice',
    )
  }
  const forged = JSON.parse(JSON.stringify(night)) as NightProgress
  forged.choices['4,4'] =
    councilChoice === 'allow-departure' ? 'require-consent' : 'allow-departure'
  assert.equal(
    concludeHoshimoriNight(
      campaign,
      forged,
      completeFurnace('return-names', 'named'),
    ),
    null,
    'a forged council consequence cannot earn e08',
  )
}

// Six reproducible route seeds; both bakery entries, both council
// outcomes and every local Furnace ending. No summary-only completion.
const entries = new Set<FurnaceEntry>()
for (const seed of [7, 19, 42, 73, 101, 211]) {
  const warm = completeWarm(seed)
  const pairedCampaign = concludeHoshimoriWarm(initialCampaign, warm)
  assert.ok(pairedCampaign)
  assert.deepEqual(
    mergeRealmUnlocks([], pairedCampaign.completed),
    [1, 2, 3, 4, 5, 6, 7],
  )
  assert.deepEqual(validateRealmGallery(realmGallery(7), 7), [])
  assert.equal(concludeHoshimoriWarm(pairedCampaign, warm), null)
  assert.equal(
    concludeHoshimoriWarm(initialCampaign, {
      ...warm,
      rations: warm.rations + 1,
    }),
    null,
  )
  const omitted = { ...warm, ovenChoices: { ...warm.ovenChoices } }
  delete omitted.ovenChoices['OV-36']
  assert.equal(concludeHoshimoriWarm(initialCampaign, omitted), null)
  const warmChronicle = reconcileHoshimoriEarthChronicle(
    newEarthChronicle(),
    warm.choices,
  )
  assert.deepEqual(warmChronicle.found, ['earth-13', 'earth-14'])
  const night = completeNight(
    seed % 2 ? 'allow-departure' : 'require-consent',
    seed,
    seed % 2,
  )
  const entry: FurnaceEntry =
    night.choices['4,3'] === 'feed-without-claim' ? 'unnamed' : 'named'
  entries.add(entry)
  const empty = D.newProgress(entry)
  assert.equal(
    concludeHoshimoriNight(campaign, night, {
      ...empty,
      completed: true,
      ending: 'return-names',
    }),
    null,
  )
  for (const ending of FURNACE_ENDINGS) {
    const finished = completeFurnace(ending, entry)
    const paired = concludeHoshimoriNight(pairedCampaign, night, finished)
    assert.ok(paired)
    assert.deepEqual(
      mergeRealmUnlocks([7], paired.completed),
      [1, 2, 3, 4, 5, 6, 7, 8],
    )
    assert.deepEqual(validateRealmGallery(realmGallery(8), 8), [])
    const chronicle = reconcileHoshimoriNightEarthChronicle(
      warmChronicle,
      night.choices,
    )
    assert.deepEqual(chronicle.found, [
      'earth-13',
      'earth-14',
      'earth-15',
      'earth-16',
    ])
    assert.deepEqual(
      restoreEarthChronicle(JSON.parse(JSON.stringify(chronicle))),
      chronicle,
    )
    assert.equal(
      reconcileHoshimoriNightEarthChronicle(chronicle, night.choices),
      chronicle,
    )
    assert.equal(
      concludeHoshimoriNight(campaign, night, {
        ...finished,
        entry: entry === 'named' ? 'unnamed' : 'named',
      }),
      null,
    )
    assert.equal(
      concludeHoshimoriNight(campaign, night, {
        ...finished,
        evidence: finished.evidence + 1,
      }),
      null,
    )
    assert.equal(
      concludeHoshimoriNight(campaign, night, {
        ...finished,
        order: finished.order.filter(([id]) => id !== 'FN-36'),
      }),
      null,
    )
    assert.equal(
      concludeHoshimoriNight(campaign, night, {
        ...finished,
        decisions: { ...finished.decisions, 'FN-34': 'forged' },
      }),
      null,
    )
  }
}
assert.equal(entries.size, 2)

console.log(
  'Hoshimori e08: both council consequences require 64 replay-valid sites and a completed Furnace exit; all three local endings preserve the earned campaign result.',
)
