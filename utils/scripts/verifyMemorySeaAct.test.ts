import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  chooseOverworldEvent,
  eventNeighbors,
  newOverworldEventProgress,
  worldEvent,
  worldEvents,
} from '../memoryDungeon/overworldEventCatalog'
import {
  SEA_REALITIES,
  seaActCoverage,
  seaNarrative,
  seaPartyEcho,
  seaRealityPhotos,
  seaRealityReady,
} from '../memoryDungeon/seaAct'
import {
  EARTH_JOURNAL_COMPACT_AT,
  compactEarthJournal,
  replayEarthJournal,
  type EarthJournalAction,
} from '../memoryDungeon/earthJournal'
import {
  availableMemoryExperiences,
  chooseMemoryPairEnding,
  chooseMemoryScyllaDeparture,
  chooseMemoryCharAgency,
  completeMemoryExperience,
  memoryCharFate,
  newMemoryCampaignProgress,
  rememberMemoryWish,
  scyllaOpeningForMemory,
  MEMORY_PAIR_ENDINGS,
  MEMORY_SCYLLA_DEPARTURE_CHOICES,
  MEMORY_CHAR_AGENCY_CHOICES,
} from '../memoryDungeon/reimaginerCampaign'
import { restoreMemoryCampaignProgress } from '../memoryDungeon/campaignPersistence'
import {
  EARTH_PHOTOS,
  newEarthChronicle,
  reconcileScyllaEarthChronicle,
  restoreEarthChronicle,
} from '../memoryDungeon/chronicle'

assert.deepEqual(seaActCoverage(), [])
for (const reality of SEA_REALITIES) {
  assert.equal(worldEvents(reality).length, 64)
  assert.equal(seaRealityPhotos(reality).length, 2)
  assert.equal(
    seaRealityReady(reality, newOverworldEventProgress(reality)),
    false,
  )
  for (const photo of EARTH_PHOTOS.filter(
    (item) => item.experience === reality,
  ))
    assert.equal(worldEvent(reality, photo.site)?.photographId, photo.id)
}

function priorEarth(fate: string) {
  let campaign = newMemoryCampaignProgress()
  campaign = completeMemoryExperience(campaign, 'e01')
  campaign = completeMemoryExperience(campaign, 'e02')
  campaign = rememberMemoryWish(campaign, 'morrow-magic-attempt')
  campaign = completeMemoryExperience(campaign, 'e03')
  campaign = chooseMemoryPairEnding(campaign, 'e04', fate)
  campaign = completeMemoryExperience(campaign, 'e04')
  return campaign
}

for (const fate of MEMORY_PAIR_ENDINGS.e04.map((choice) => choice.id)) {
  const before = priorEarth(fate)
  assert.deepEqual(availableMemoryExperiences(before), ['e05'])
  assert.equal(
    memoryCharFate(before),
    fate === 'open-the-tide-gate' ? 'lost' : 'alive',
  )
  assert.match(scyllaOpeningForMemory(before, 'e05'), /Char/)
  assert.match(seaNarrative('e05', '1,1', before), /Char/)
  for (const departure of MEMORY_SCYLLA_DEPARTURE_CHOICES) {
    let atSea = chooseMemoryScyllaDeparture(before, departure.id)
    assert.throws(() => chooseMemoryScyllaDeparture(atSea, departure.id))
    atSea = rememberMemoryWish(atSea, 'scylla-home-wish')
    atSea = completeMemoryExperience(atSea, 'e05')
    assert.equal(atSea.scyllaDeparture, departure.id)
    assert.deepEqual(availableMemoryExperiences(atSea), ['e06'])
    assert.match(
      scyllaOpeningForMemory(atSea, 'e06'),
      /Char|court|palace|timeline/,
    )
    // The scene the player reads is the campaign line plus the authored opening.
    assert.match(
      seaNarrative('e06', '8,8', atSea) +
        ' ' +
        worldEvent('e06', '8,8')!.opening,
      /Char|sisters/,
    )
    for (const agency of MEMORY_CHAR_AGENCY_CHOICES) {
      const earned = chooseMemoryCharAgency(atSea, agency.id)
      assert.equal(earned.charAgency, agency.id)
      assert.throws(() => chooseMemoryCharAgency(earned, agency.id))
      assert.ok(
        seaNarrative('e06', '8,8', earned, {
          '7,7': agency.id,
        }).includes(agency.futureConsequence),
      )
      for (const verdict of MEMORY_PAIR_ENDINGS.e06) {
        let returned = chooseMemoryPairEnding(earned, 'e06', verdict.id)
        returned = rememberMemoryWish(returned, 'char-possible-future')
        returned = completeMemoryExperience(returned, 'e06')
        assert.equal(returned.pairDecisions?.e06, verdict.id)
        assert.equal(returned.scyllaDeparture, departure.id)
        assert.equal(returned.charAgency, agency.id)
        assert.equal(memoryCharFate(returned), memoryCharFate(before))
        assert.ok(returned.completed.includes('e06'))
        assert.ok(returned.rememberedAnchors.includes('char-possible-future'))
        assert.deepEqual(availableMemoryExperiences(returned), ['e07'])
        assert.equal(
          restoreMemoryCampaignProgress(returned).charAgency,
          agency.id,
        )
        assert.equal(
          restoreMemoryCampaignProgress({
            ...returned,
            charAgency: 'forged-resurrection',
          }).charAgency,
          undefined,
        )
        assert.equal(
          memoryCharFate(restoreMemoryCampaignProgress(returned)),
          memoryCharFate(before),
        )
      }
    }
  }
}

// Every authored royal/manifest history carries into the younger timeline
// as a remembered consequence, never a fabricated encounter or resurrection.
const escortEchoes = new Set<string>()
const manifestEchoes = new Set<string>()
for (const source of ['escort', 'question']) {
  for (const response of ['scylla', 'char']) {
    for (const provision of ['plan', 'load']) {
      for (const rescue of ['counts', 'rescue']) {
        const original = { sceneChoices: { '4,4': source, '4,3': provision } }
        const mirrored = { sceneChoices: { '4,4': response, '4,3': rescue } }
        for (const fate of MEMORY_PAIR_ENDINGS.e04.map((option) => option.id)) {
          const before = priorEarth(fate)
          const twins = seaPartyEcho('e05', '5,4', original, mirrored, before)
          const oren = seaPartyEcho('e05', '7,1', original, mirrored, before)
          assert.ok(twins && oren)
          escortEchoes.add(twins)
          manifestEchoes.add(oren)
          for (const departure of MEMORY_SCYLLA_DEPARTURE_CHOICES) {
            const after = completeMemoryExperience(
              rememberMemoryWish(
                chooseMemoryScyllaDeparture(before, departure.id),
                'scylla-home-wish',
              ),
              'e05',
            )
            const restored = restoreMemoryCampaignProgress(
              JSON.parse(JSON.stringify(after)),
            )
            for (const site of ['7,7', '8,8']) {
              const echo = seaPartyEcho('e06', site, original, mirrored, after)
              assert.ok(echo)
              assert.equal(
                echo,
                seaPartyEcho('e06', site, original, mirrored, restored),
              )
              assert.equal(
                seaPartyEcho(
                  'e06',
                  site,
                  { sceneChoices: {} },
                  mirrored,
                  after,
                ),
                '',
              )
              assert.equal(
                seaPartyEcho(
                  'e06',
                  site,
                  original,
                  { sceneChoices: {} },
                  after,
                ),
                '',
              )
              assert.ok(worldEvent('e06', site)?.sceneArt.path)
            }
            assert.equal(memoryCharFate(restored), memoryCharFate(before))
          }
        }
      }
    }
  }
}
assert.equal(escortEchoes.size, 4)
assert.equal(manifestEchoes.size, 4)
for (const site of ['5,4', '7,1']) {
  const before = priorEarth('open-the-tide-gate')
  assert.equal(
    seaPartyEcho(
      'e05',
      site,
      { sceneChoices: { '4,4': 'forged', '4,3': 'forged' } },
      { sceneChoices: { '4,4': 'char', '4,3': 'rescue' } },
      before,
    ),
    '',
  )
  assert.ok(worldEvent('e05', site)?.sceneArt.path)
}
assert.match(
  readFileSync('stores/memorySeaStore.ts', 'utf8'),
  /seaPartyEcho\([\s\S]*?world\.state,[\s\S]*?world\.dark,[\s\S]*?world\.campaign/,
)

const charEncounter = worldEvent('e06', '7,7')!
assert.deepEqual(
  charEncounter.choices.map((choice) => choice.id),
  MEMORY_CHAR_AGENCY_CHOICES.map((choice) => choice.id),
)
assert.deepEqual(
  new Set(charEncounter.choices.map((choice) => choice.flag)).size,
  MEMORY_CHAR_AGENCY_CHOICES.length,
)
assert.throws(() =>
  chooseMemoryCharAgency(
    priorEarth('open-the-tide-gate'),
    'char-leads-evacuation',
  ),
)

let chronicle = newEarthChronicle()
for (const reality of SEA_REALITIES) {
  const journal: EarthJournalAction[] = []
  let position = '1,1'
  for (let y = 1; y <= 8; y++) {
    const xs = Array.from({ length: 8 }, (_, i) =>
      y % 2 === 1 ? i + 1 : 8 - i,
    )
    for (const x of xs) {
      const key = x + ',' + y
      if (key !== position) {
        assert.ok(eventNeighbors(position).includes(key))
        journal.push({ type: 'travel', key })
        position = key
      }
      const event = worldEvent(reality, key)!
      const choice = event.choices[0]!
      journal.push({ type: 'choose', key, choiceId: choice.id })
      const progress = chooseOverworldEvent(
        replayEarthJournal(reality, journal.slice(0, -1))!.progress,
        key,
        choice.id,
      )
      assert.equal(progress.choices[key], choice.id)
      assert.equal(chooseOverworldEvent(progress, key, choice.id), progress)
    }
  }
  const replayed = replayEarthJournal(reality, journal)!
  assert.equal(replayed.progress.revealed.length, 64)
  assert.equal(Object.keys(replayed.progress.choices).length, 64)
  assert.equal(replayed.position, position)
  assert.equal(seaRealityReady(reality, replayed.progress), true)
  if (reality === 'e06') {
    const choices = { ...replayed.progress.choices }
    delete choices['7,7']
    assert.equal(
      seaRealityReady(reality, { ...replayed.progress, choices }),
      false,
    )
  }
  chronicle = reconcileScyllaEarthChronicle(
    chronicle,
    reality,
    replayed.progress.choices,
  )
  assert.equal(
    chronicle.found.filter((id) =>
      EARTH_PHOTOS.some(
        (photo) => photo.id === id && photo.experience === reality,
      ),
    ).length,
    2,
  )
  assert.equal(replayEarthJournal(reality, [...journal, journal[0]]), null)
  assert.equal(
    replayEarthJournal(reality, [{ type: 'travel', key: '8,8' }, ...journal]),
    null,
  )
  assert.equal(
    replayEarthJournal(reality, [
      ...journal,
      { type: 'choose', key: position, choiceId: 'no-such-choice' },
    ]),
    null,
  )
  const compacted = compactEarthJournal(reality, journal)
  assert.ok(compacted)
  assert.deepEqual(
    replayEarthJournal(reality, compacted)?.progress,
    replayed.progress,
  )
  assert.ok(EARTH_JOURNAL_COMPACT_AT > journal.length)
}
assert.equal(chronicle.found.length, 4)
assert.equal(restoreEarthChronicle(chronicle).found.length, 4)
assert.equal(
  reconcileScyllaEarthChronicle(chronicle, 'e05', {}).found.length,
  4,
)

const root = readFileSync('components/pages/memory-dungeon.vue', 'utf8')
const earth = readFileSync('components/pages/memory-dungeon-earth.vue', 'utf8')
const sea = readFileSync('components/pages/memory-dungeon-sea.vue', 'utf8')
const overworld = readFileSync(
  'components/pages/memory-dungeon-overworld.vue',
  'utf8',
)
const seaStore = readFileSync('stores/memorySeaStore.ts', 'utf8')
const world = readFileSync('stores/memoryWorldStore.ts', 'utf8')
assert.match(root, /memory-dungeon-sea\s+v-else-if="seaMode"/)
assert.match(earth, /data-testid="memory-enter-scylla"/)
assert.match(overworld, /data-testid="memory-enter-scylla-sea"/)
assert.match(sea, /data-testid="memory-sea-act"/)
assert.match(sea, /sea\.travel\(tile\.key\)/)
assert.match(sea, /sea\.choose\(choice\.id\)/)
// 2026-11-20 PT: the stage loads its scene plate directly and keeps the
// pending badge only when the plate fails to load (no manifest step).
assert.match(sea, /:src="sea\.current\.sceneArt\.path"/)
assert.match(sea, /@error="failedArt\.add\(sea\.current\.sceneArt\.path\)"/)
assert.match(sea, /v-if="failedArt\.has\(sea\.current\.sceneArt\.path\)"/)
assert.match(
  sea,
  /<memory-dungeon-choice-hand[\s\S]*?:choices="sea\.current\.choices"/,
)
assert.match(
  readFileSync(
    'components/memory-dungeon/memory-dungeon-choice-hand.vue',
    'utf8',
  ),
  /choice\.art\?\.status === 'delivered'/,
)
assert.match(seaStore, /replayEarthJournal\(/)
assert.match(seaStore, /world\.finishScyllaReality\(/)
assert.match(world, /function finishScyllaReality\(/)
assert.match(world, /function syncScyllaEarthPhoto\(/)

console.log(
  'Scylla e05/e06: 128 sites, 54 fate/departure/Char-agency/verdict histories, 4 photographs, replay-safe routes and earned Char agency gate passed',
)
