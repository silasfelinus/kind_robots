import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  FINALE_FRAGMENT_SITES,
  concludeFinaleCollisionFromJournal,
  finaleCollisionUnlocked,
  recoverFinaleCollisionFromJournal,
} from '../memoryDungeon/finaleCollision'
import {
  MEMORY_LAST_CHOICE,
  MEMORY_PAIR_ENDINGS,
  memoryCoreEnding,
  memoryCoreEndingId,
  type MemoryCampaignProgress,
  type MemoryLastChoice,
} from '../memoryDungeon/reimaginerCampaign'
import {
  earnedEndingGallery,
  recordEarnedEnding,
  restoreEarnedEndings,
} from '../memoryDungeon/earnedEndings'
import { worldEvent, worldEvents } from '../memoryDungeon/overworldEventCatalog'
import {
  reconcileCollisionEarthChronicle,
  replayEarthJournal,
  type CollisionReality,
  type EarthJournalAction,
} from '../memoryDungeon/earthJournal'
import {
  EARTH_PHOTOS,
  newEarthChronicle,
  recoveredEarthPhotos,
  reconcileEarthChronicle,
  reconcileMorrowEarthChronicle,
  reconcileScyllaEarthChronicle,
  reconcileHoshimoriEarthChronicle,
  reconcileHoshimoriNightEarthChronicle,
  type EarthChronicle,
  type EarthPhoto,
  respondToEarthPhoto,
  restoreEarthChronicle,
} from '../memoryDungeon/chronicle'

function afterE10(
  decisions: Partial<Record<'e02' | 'e04' | 'e06' | 'e08', string>> = {},
): MemoryCampaignProgress {
  return {
    completed: [
      'e01',
      'e02',
      'e03',
      'e04',
      'e05',
      'e06',
      'e07',
      'e08',
      'e09',
      'e10',
    ],
    rememberedAnchors: [
      'morrow-magic-attempt',
      'scylla-home-wish',
      'char-possible-future',
    ],
    finaleCommitted: true,
    pairDecisions: {
      e02: decisions.e02 ?? 'trust-witnesses',
      e04: decisions.e04 ?? 'seal-the-tide-gate',
      e06: decisions.e06 ?? 'publish-twin-testimony',
      e08: decisions.e08 ?? 'unbar-all-doors',
      e10: 'destroy-price-ledger',
    },
    scyllaDeparture: 'tell-char',
    recoveredFragments: [
      'briar-office-key',
      'briar-tide-roots',
      'city-lantern-charter',
      'city-forest-hours',
    ],
    campaignVersion: 2,
  } as MemoryCampaignProgress
}

/** Visit every square by legal adjacent steps, choose once at each, end at 8,8. */
function fullRoute(world: CollisionReality): EarthJournalAction[] {
  const journal: EarthJournalAction[] = []
  const chosen = new Set<string>()
  let at = '1,1'
  const decide = () => {
    if (chosen.has(at)) return
    const event = worldEvent(world, at)!
    journal.push({ type: 'choose', key: at, choiceId: event.choices[0]!.id })
    chosen.add(at)
  }
  decide()
  for (let y = 1; y <= 8; y++) {
    const xs = y % 2 ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1]
    for (const x of xs) {
      const key = `${x},${y}`
      if (key === at) continue
      journal.push({ type: 'travel', key })
      at = key
      decide()
    }
  }
  for (let x = 2; x <= 8; x++) {
    at = `${x},8`
    journal.push({ type: 'travel', key: at })
  }
  return journal
}

for (const world of ['e11', 'e12'] as const) {
  assert.equal(worldEvents(world).length, 64, world + ' has 64 sites')
  for (const key of Object.keys(FINALE_FRAGMENT_SITES[world]))
    assert.ok(worldEvent(world, key), `${world} fragment site ${key}`)
}

const base = afterE10()
assert.ok(finaleCollisionUnlocked(base, 'e11'))
assert.ok(!finaleCollisionUnlocked(base, 'e12'))
assert.ok(
  !finaleCollisionUnlocked(
    { ...base, recoveredFragments: base.recoveredFragments!.slice(0, 3) },
    'e11',
  ),
  'e11 needs both e10 memories',
)
assert.ok(!finaleCollisionUnlocked({ ...base, finaleCommitted: false }, 'e11'))

const seaRoute = fullRoute('e11')
assert.equal(
  concludeFinaleCollisionFromJournal(base, 'e11', seaRoute.slice(0, -7)),
  null,
  'the crossing is at 8,8',
)
assert.equal(
  concludeFinaleCollisionFromJournal(base, 'e11', [
    { type: 'travel', key: '8,8' },
  ]),
  null,
  'teleporting is rejected',
)
const partial = recoverFinaleCollisionFromJournal(
  base,
  'e11',
  seaRoute.slice(0, 40),
)
assert.ok(partial)
const afterE11 = concludeFinaleCollisionFromJournal(base, 'e11', seaRoute)
assert.ok(afterE11, 'a full witnessed sea route completes e11')
assert.ok(afterE11.completed.includes('e11'))
for (const id of Object.values(FINALE_FRAGMENT_SITES.e11))
  assert.ok(afterE11.recoveredFragments!.includes(id))
assert.ok(finaleCollisionUnlocked(afterE11, 'e12'))

const roadRoute = fullRoute('e12')
assert.equal(
  concludeFinaleCollisionFromJournal(afterE11, 'e12', roadRoute),
  null,
  'the Last Door needs a verdict and a final choice',
)
assert.equal(
  concludeFinaleCollisionFromJournal(afterE11, 'e12', roadRoute, {
    verdict: 'not-a-verdict',
    last: 'repair-with-consent',
  }),
  null,
)
const finished = concludeFinaleCollisionFromJournal(
  afterE11,
  'e12',
  roadRoute,
  {
    verdict: MEMORY_PAIR_ENDINGS.e12[0]!.id,
    last: 'repair-with-consent',
  },
)
assert.ok(finished, 'the Last Door completes e12')
assert.ok(finished.completed.includes('e12'))
assert.ok(memoryCoreEnding(finished))

let collection: MemoryCampaignProgress[] = []
const endings = new Set<number>()
for (const e02 of MEMORY_PAIR_ENDINGS.e02)
  for (const e04 of MEMORY_PAIR_ENDINGS.e04)
    for (const e06 of MEMORY_PAIR_ENDINGS.e06)
      for (const e08 of MEMORY_PAIR_ENDINGS.e08)
        for (const last of MEMORY_LAST_CHOICE) {
          const start = afterE10({
            e02: e02.id,
            e04: e04.id,
            e06: e06.id,
            e08: e08.id,
          })
          const sea = concludeFinaleCollisionFromJournal(start, 'e11', seaRoute)
          assert.ok(sea)
          const end = concludeFinaleCollisionFromJournal(
            sea,
            'e12',
            roadRoute,
            {
              verdict: MEMORY_PAIR_ENDINGS.e12[1]!.id,
              last: last.id as MemoryLastChoice,
            },
          )
          assert.ok(end)
          const id = memoryCoreEndingId(end)
          assert.notEqual(id, null)
          endings.add(id!)
          collection = recordEarnedEnding(collection, end)
          assert.strictEqual(recordEarnedEnding(collection, end), collection)
          assert.ok(memoryCoreEnding(end)!.title.length > 0)
        }
assert.equal(endings.size, 32, 'all 32 core endings are reachable')
assert.equal(collection.length, 32, 'all earned endings are collected once')
const restoredCollection = restoreEarnedEndings(
  JSON.parse(JSON.stringify(collection)),
)
assert.deepEqual(
  earnedEndingGallery(restoredCollection),
  earnedEndingGallery(collection),
)
assert.equal(
  new Set(earnedEndingGallery(collection).map((entry) => entry.artPath)).size,
  32,
)
assert.deepEqual(restoreEarnedEndings([base, afterE11, 31, null]), [])
assert.strictEqual(recordEarnedEnding(collection, base), collection)
const single = recordEarnedEnding([], finished)
assert.equal(earnedEndingGallery(single).length, 1)
assert.equal(earnedEndingGallery(single)[0]!.id, memoryCoreEndingId(finished))

let chronicle = newEarthChronicle()
for (const world of ['e12', 'e10', 'e11', 'e09'] as const) {
  const photos = EARTH_PHOTOS.filter((photo) => photo.experience === world)
  assert.equal(photos.length, 2)
  const route = fullRoute(world)
  const prior = chronicle
  assert.strictEqual(
    reconcileCollisionEarthChronicle(prior, world, [
      { type: 'choose', key: photos[0]!.site, choiceId: 'forged' },
    ]),
    prior,
    'forged or unreachable photo decision earns nothing',
  )
  assert.strictEqual(
    reconcileCollisionEarthChronicle(
      prior,
      world,
      route.filter((action) => action.type === 'travel'),
    ),
    prior,
    'visiting without a decision earns nothing',
  )
  chronicle = reconcileCollisionEarthChronicle(prior, world, route)
  assert.equal(chronicle.found.length, prior.found.length + 2)
  assert.strictEqual(
    reconcileCollisionEarthChronicle(chronicle, world, route),
    chronicle,
    'replayed choices do not duplicate photos',
  )
  for (const photo of photos)
    chronicle = respondToEarthPhoto(chronicle, photo.id, 'hold')
  chronicle = restoreEarthChronicle(JSON.parse(JSON.stringify(chronicle)))
}
assert.deepEqual(
  recoveredEarthPhotos(chronicle).map((photo) => photo.order),
  [17, 18, 19, 20, 21, 22, 23, 24],
)
assert.equal(Object.keys(chronicle.responses).length, 8)
assert.deepEqual(
  restoreEarthChronicle({
    ...chronicle,
    found: [...chronicle.found, 'earth-25', 'earth-31'],
  }),
  chronicle,
  'archived realms remain unavailable and cannot leak spoilers',
)

// Integrated acceptance for the complete playable Chronicle. Earlier realm
// suites verify their own campaign gates and save replayers; here the same
// earned decisions must accumulate in a single persistent journal across worlds.
const playablePhotos = EARTH_PHOTOS.filter((photo) => photo.order <= 24)
assert.equal(playablePhotos.length, 24)
assert.equal(new Set(EARTH_PHOTOS.map((photo) => photo.artPath)).size, 32)
assert.equal(new Set(EARTH_PHOTOS.map((photo) => photo.order)).size, 32)
for (const photo of EARTH_PHOTOS.slice(4)) {
  // Art closeout #6564 exported these actual rendered plates to public/.
  const bytes = readFileSync('public' + photo.artPath)
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', photo.id)
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', photo.id)
  assert.ok(bytes.length > 1024, photo.id + ' must be an actual plate')
}

function collectPhoto(
  journal: EarthChronicle,
  photo: EarthPhoto,
  choiceId: string,
): EarthChronicle {
  const reality = photo.experience
  const choices = { [photo.site]: choiceId }
  if (reality === 'e01' || reality === 'e02')
    return reconcileEarthChronicle(journal, {
      e01: reality === 'e01' ? choices : {},
      e02: reality === 'e02' ? choices : {},
    })
  if (reality === 'e07')
    return reconcileHoshimoriEarthChronicle(journal, choices)
  if (reality === 'e08')
    return reconcileHoshimoriNightEarthChronicle(journal, choices)
  if (
    reality !== 'e03' &&
    reality !== 'e04' &&
    reality !== 'e05' &&
    reality !== 'e06' &&
    reality !== 'e09' &&
    reality !== 'e10' &&
    reality !== 'e11' &&
    reality !== 'e12'
  )
    return journal
  const route: EarthJournalAction[] = []
  const [x, y] = photo.site.split(',').map(Number) as [number, number]
  for (let col = 2; col <= x; col++)
    route.push({ type: 'travel', key: col + ',1' })
  for (let row = 2; row <= y; row++)
    route.push({ type: 'travel', key: x + ',' + row })
  const reached = replayEarthJournal(reality, route)
  assert.ok(reached, photo.id + ' is reachable by adjacent steps')
  assert.equal(reached.position, photo.site)
  assert.equal(reached.progress.choices[photo.site], undefined)
  route.push({ type: 'choose', key: photo.site, choiceId })
  const replayed = replayEarthJournal(reality, route)
  if (!replayed) return journal
  if (reality === 'e03' || reality === 'e04')
    return reconcileMorrowEarthChronicle(
      journal,
      reality,
      replayed.progress.choices,
    )
  if (reality === 'e05' || reality === 'e06')
    return reconcileScyllaEarthChronicle(
      journal,
      reality,
      replayed.progress.choices,
    )
  return reconcileCollisionEarthChronicle(journal, reality, route)
}

for (const photo of playablePhotos) {
  const event = worldEvent(photo.experience, photo.site)
  assert.ok(event, photo.id + ' has a registered encounter')
  assert.equal(event.photographId, photo.id)
  assert.equal(event.choices.length, 2, photo.id + ' has two responses')
  const fresh = newEarthChronicle()
  assert.strictEqual(collectPhoto(fresh, photo, 'forged'), fresh)
  for (const choice of event.choices) {
    const collected = collectPhoto(fresh, photo, choice.id)
    assert.deepEqual(collected.found, [photo.id], photo.id + ':' + choice.id)
    assert.strictEqual(collectPhoto(collected, photo, choice.id), collected)
  }
}
// Chronology is independent of pickup order and each response is permanent.
// Include forward, reverse and interleaved runs across all twelve realms.
for (const order of [
  playablePhotos,
  [...playablePhotos].reverse(),
  [
    ...playablePhotos.filter((_, i) => i % 2),
    ...playablePhotos.filter((_, i) => i % 2 === 0),
  ],
]) {
  let record = newEarthChronicle()
  for (const [i, photo] of order.entries()) {
    assert.strictEqual(respondToEarthPhoto(record, photo.id, 'hold'), record)
    const event = worldEvent(photo.experience, photo.site)!
    record = collectPhoto(record, photo, event.choices[i % 2]!.id)
    assert.equal(record.found.length, i + 1)
    const response = i % 2 === 0 ? 'hold' : 'challenge'
    record = respondToEarthPhoto(record, photo.id, response)
    assert.strictEqual(
      respondToEarthPhoto(
        record,
        photo.id,
        response === 'hold' ? 'challenge' : 'hold',
      ),
      record,
    )
    const restored = restoreEarthChronicle(JSON.parse(JSON.stringify(record)))
    assert.deepEqual(restored, record)
    record = restored
    assert.deepEqual(
      recoveredEarthPhotos(record).map((entry) => entry.order),
      order
        .slice(0, i + 1)
        .map((entry) => entry.order)
        .sort((a, b) => a - b),
    )
  }
  assert.deepEqual(recoveredEarthPhotos(record), playablePhotos)
  assert.equal(Object.keys(record.responses).length, 24)
  assert.deepEqual(
    restoreEarthChronicle({
      ...record,
      found: [
        ...record.found,
        ...EARTH_PHOTOS.slice(24).map((photo) => photo.id),
      ],
      responses: { ...record.responses, 'earth-32': 'hold' },
    }),
    record,
    'all eight archived photographs remain hidden',
  )
}
assert.deepEqual(earnedEndingGallery([]), [])
for (const unfinished of [base, afterE11]) {
  assert.equal(memoryCoreEnding(unfinished), null)
  assert.deepEqual(earnedEndingGallery(restoreEarnedEndings([unfinished])), [])
}
console.log(
  'Chronicle acceptance: 24/24 playable photographs, 48 choice routes, 3 complete pickup orders, 28 static plates, 8 archived photographs hidden; 32 earned endings verified',
)

const page = readFileSync('components/pages/memory-dungeon.vue', 'utf8')
const consoleView = readFileSync(
  'components/pages/memory-dungeon-finale-collision.vue',
  'utf8',
)
assert.ok(page.includes('world="e11"') && page.includes('world="e12"'))
assert.ok(consoleView.includes('data-testid="memory-finale-ending"'))
assert.ok(consoleView.includes('collision.chooseVerdict(choice.id)'))
assert.ok(consoleView.includes('collision.conclude(choice.id)'))
const gallery = readFileSync(
  'components/memory-dungeon/ending-gallery.vue',
  'utf8',
)
assert.ok(gallery.includes('world.endingGallery'))
assert.ok(!gallery.includes('MEMORY_CORE_ENDINGS'))
assert.ok(consoleView.includes('memory-dungeon-ending-gallery'))
assert.ok(
  readFileSync('components/pages/memory-dungeon-launcher.vue', 'utf8').includes(
    'memory-dungeon-ending-gallery',
  ),
)

for (const stage of [
  'earth',
  'sea',
  'hoshimori-night',
  'briar-collision',
  'earth-collision',
  'finale-collision',
  'sublevel',
  'launcher',
]) {
  const source = readFileSync(
    `components/pages/memory-dungeon-${stage}.vue`,
    'utf8',
  )
  assert.match(
    source,
    /<memory-dungeon-chronicle-trigger(\s+trigger-class="[^"]+")?\s*\/>/,
    stage + ' has Chronicle access',
  )
}
const chronicleTrigger = readFileSync(
  'components/memory-dungeon/chronicle-trigger.vue',
  'utf8',
)
assert.ok(chronicleTrigger.includes('aria-expanded'))
assert.ok(chronicleTrigger.includes('<Teleport to="body">'))
assert.ok(chronicleTrigger.includes('v-if="open"'))

console.log(
  'Memory finale e11/e12: gated unlocks, replay-only fragments, Last Door verdict and final choice, 32/32 core endings reachable',
)

const resume = await import('../memoryDungeon/resumeStage')
assert.equal(resume.memoryResumeStage([]), 'briar')
assert.equal(resume.memoryResumeStage(['e01', 'e02']), 'earth')
assert.equal(resume.memoryResumeStage(['e01', 'e02', 'e03', 'e04']), 'sea')
assert.equal(
  resume.memoryResumeStage(['e01', 'e02', 'e03', 'e04', 'e05', 'e06', 'e07']),
  'hoshimori-night',
)
assert.equal(
  resume.memoryResumeStage([
    'e01',
    'e02',
    'e03',
    'e04',
    'e05',
    'e06',
    'e07',
    'e08',
    'e09',
    'e10',
  ]),
  'sea-collision',
)
assert.equal(
  resume.memoryResumeStage([
    'e01',
    'e02',
    'e03',
    'e04',
    'e05',
    'e06',
    'e07',
    'e08',
    'e09',
    'e10',
    'e11',
    'e12',
  ]),
  'briar',
)
assert.equal(resume.memoryResumePlace([]), 'Briar Marches')
assert.doesNotMatch(
  readFileSync('components/pages/memory-dungeon-launcher.vue', 'utf8'),
  /:global\(/,
  'Vue :global() drops the rest of a scoped selector',
)
