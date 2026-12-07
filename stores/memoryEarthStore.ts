import { computed, ref, watch } from 'vue'
import {
  earthPacketAt,
  earthPacketEcho,
  earthPacketLedgers,
} from '~/utils/memoryDungeon/earthPackets'
import { trainConsequences } from '~/utils/memoryDungeon/lastTrain'
import { defineStore } from 'pinia'
import { useMemoryWorldStore } from './memoryWorldStore'
import type { SublevelEnding } from '~/utils/memoryDungeon/sublevelB'
import {
  chooseOverworldEvent,
  eventNeighbors,
  eventOpening,
  newOverworldEventProgress,
  restoreOverworldEventProgress,
  revealOverworldEvent,
  worldEvent,
  worldEvents,
  type OverworldEventProgress,
} from '~/utils/memoryDungeon/overworldEventCatalog'
import {
  earthRealityReady,
  EARTH_REALITIES,
  type EarthReality,
} from '~/utils/memoryDungeon/earthAct'
import {
  compactEarthJournal,
  EARTH_UNLOCK_ARCHIVE_KEY,
  EARTH_UNLOCK_NAMES,
  EARTH_UNLOCK_IDS,
  archiveEarthUnlocks,
  earthUnlockSource,
  normalizeDisabledEarthUnlocks,
  restoreEarthUnlockArchive,
  type EarthUnlockArchive,
  type EarthUnlockId,
  earnedEarthWitnessComparison,
  earnedEarthInventory,
  earnedSecondPlatform,
  earnedUnclaimedLetter,
  canLeaveLight,
  earnedLastLight,
  earnedBorrowedName,
  lastLightChoice,
  borrowedNameChoice,
  LAST_LIGHT_CHOICE_ID,
  BORROWED_NAME_CHOICE_ID,
  unclaimedLetterChoice,
  UNCLAIMED_LETTER_CHOICE_ID,
  validateEarthPairUnlocks,
  EARTH_JOURNAL_COMPACT_AT,
  migrateLegacyEarthJournal,
  replayEarthJournal,
  validateLegacyEarthSnapshot,
  type EarthJournalAction,
} from '~/utils/memoryDungeon/earthJournal'

const STORAGE_KEY = 'memory-dungeon-morrow-earth-v1'

interface EarthSave {
  version: 2
  active: EarthReality
  positions: Record<EarthReality, string>
  records: Record<EarthReality, OverworldEventProgress>
  journals: Record<EarthReality, EarthJournalAction[]>
  disabledUnlocks: EarthUnlockId[]
}

function fresh(): EarthSave {
  return {
    version: 2,
    active: 'e03',
    positions: { e03: '1,1', e04: '1,1' },
    records: {
      e03: newOverworldEventProgress('e03'),
      e04: newOverworldEventProgress('e04'),
    },
    journals: { e03: [], e04: [] },
    disabledUnlocks: [],
  }
}

export const useMemoryEarthStore = defineStore('memoryEarth', () => {
  const world = useMemoryWorldStore()
  const save = ref<EarthSave>(fresh())
  const hydrated = ref(false)
  const notice = ref('')
  const unlockArchive = ref<EarthUnlockArchive>({})
  const earnedUnlocks = computed(() =>
    EARTH_UNLOCK_IDS.filter((id) => Boolean(unlockArchive.value[id])).map(
      (id) => ({
        id,
        name: EARTH_UNLOCK_NAMES[id],
        enabled: !save.value.disabledUnlocks.includes(id),
      }),
    ),
  )
  const canConfigureUnlocks = computed(
    () =>
      active.value === 'e04' &&
      e04Unlocked.value &&
      save.value.journals.e04.length === 0,
  )
  function setUnlockEnabled(id: EarthUnlockId, enabled: boolean): void {
    if (!canConfigureUnlocks.value || !unlockArchive.value[id]) return
    save.value.disabledUnlocks = normalizeDisabledEarthUnlocks(
      enabled
        ? save.value.disabledUnlocks.filter((item) => item !== id)
        : [...save.value.disabledUnlocks, id],
    )
    persist()
  }
  function unlockDay(id: EarthUnlockId): unknown {
    return earthUnlockSource(id, save.value.journals.e03, unlockArchive.value)
  }
  function enabled(id: EarthUnlockId): boolean {
    return !save.value.disabledUnlocks.includes(id)
  }

  const unlocked = computed(() => world.campaign.completed.includes('e02'))
  const active = computed(() => save.value.active)
  const e04Unlocked = computed(() => world.campaign.completed.includes('e03'))
  const progress = computed(() => save.value.records[active.value])
  const position = computed(() => save.value.positions[active.value])
  const current = computed(() => worldEvent(active.value, position.value))
  /** e03 answers and flags, whichever reality is active (Sublevel B reads them). */
  const e03Choices = computed(() => save.value.records.e03.choices)
  const e03Flags = computed(() => save.value.records.e03.flags)
  const e04Flags = computed(() => save.value.records.e04.flags)
  const e04Choices = computed(() => save.value.records.e04.choices)
  const packetLedgers = computed(() =>
    earthPacketLedgers(
      unlocked.value
        ? (replayEarthJournal('e03', save.value.journals.e03)?.packetChoices ??
            {})
        : {},
      e04Unlocked.value
        ? (replayEarthJournal('e04', save.value.journals.e04)?.packetChoices ??
            {})
        : {},
      e03Choices.value,
      e04Choices.value,
    ),
  )
  const unclaimedLetter = computed(() =>
    active.value === 'e04' && enabled('unclaimed-letter')
      ? earnedUnclaimedLetter(
          unlockDay('unclaimed-letter'),
          save.value.journals.e04,
          world.campaign.completed,
        )
      : null,
  )
  const lightSource = computed(() => {
    if (active.value !== 'e03' || e04Unlocked.value || !unlocked.value)
      return null
    const replayed = replayEarthJournal('e03', save.value.journals.e03)
    return replayed
      ? {
          available: canLeaveLight(replayed),
          used: Boolean(replayed.lightLeft),
        }
      : null
  })
  const lastLight = computed(() =>
    active.value === 'e04' && enabled('last-light')
      ? earnedLastLight(
          unlockDay('last-light'),
          save.value.journals.e04,
          world.campaign.completed,
        )
      : null,
  )
  const borrowedName = computed(() =>
    active.value === 'e04' && enabled('borrowed-name')
      ? earnedBorrowedName(
          unlockDay('borrowed-name'),
          save.value.journals.e04,
          world.campaign.completed,
        )
      : null,
  )
  const secondPlatform = computed(() =>
    active.value === 'e04' && enabled('second-platform')
      ? earnedSecondPlatform(
          unlockDay('second-platform'),
          save.value.journals.e04,
          world.campaign.completed,
        )
      : null,
  )
  const inventory = computed(() =>
    active.value === 'e04' && enabled('honest-inventory')
      ? earnedEarthInventory(
          unlockDay('honest-inventory'),
          save.value.journals.e04,
          world.campaign.completed,
        )
      : null,
  )
  const witnessComparison = computed(() => {
    if (!enabled('two-witnesses')) return null
    const current = earnedEarthWitnessComparison(
      save.value.journals.e03,
      save.value.journals.e04,
      world.campaign.completed,
    )
    const proof = unlockArchive.value['two-witnesses']
    return (
      current ??
      (proof
        ? earnedEarthWitnessComparison(proof.day, proof.night, ['e02', 'e03'])
        : null)
    )
  })
  const letterProgress = computed(() => packetLedgers.value.letters)
  const trainProgress = computed(() => packetLedgers.value.train)
  const trainRewards = computed(() => trainConsequences(trainProgress.value))
  const packet = computed(() => earthPacketAt(active.value, position.value))
  const packetChoice = computed(() => {
    if (!packet.value) return undefined
    const replayed = replayEarthJournal(
      active.value,
      save.value.journals[active.value],
    )
    return packet.value.choices.find(
      (choice) => choice.id === replayed?.packetChoices?.[packet.value!.scene],
    )
  })
  const packetOpening = computed(() =>
    packet.value
      ? [
          packet.value.opening,
          earthPacketEcho(packet.value.scene, packetLedgers.value),
        ]
          .filter(Boolean)
          .join(' ')
      : '',
  )
  const packetAvailable = computed(
    () =>
      unlocked.value &&
      Boolean(packet.value) &&
      (active.value === 'e04'
        ? e04Unlocked.value
        : !e04Unlocked.value || Boolean(packetChoice.value)),
  )
  /**
   * e04 revisits e03's places, so its openings also answer to what Morrow
   * did there in e03 and to how he left Sublevel B.
   */
  /** Reported by the Sublevel B store, which owns that save. */
  const sublevelEnding = ref<SublevelEnding | null>(null)
  function recordSublevelEnding(ending: SublevelEnding | null): void {
    sublevelEnding.value = ending
  }
  const echoFlags = computed<readonly string[]>(() => {
    if (active.value !== 'e04') return progress.value.flags
    const ending = sublevelEnding.value
    return [
      ...progress.value.flags,
      ...save.value.records.e03.flags,
      ...(ending ? ['SB-35:' + ending] : []),
    ]
  })
  const opening = computed(() =>
    current.value ? eventOpening(current.value, echoFlags.value) : '',
  )
  const encounterChoices = computed(() => [
    ...(current.value?.choices ?? []),
    ...(unclaimedLetter.value?.available ? [unclaimedLetterChoice()] : []),
    ...(lastLight.value?.available ? [lastLightChoice()] : []),
    ...(borrowedName.value?.available ? [borrowedNameChoice()] : []),
  ])
  const chosen = computed(() => {
    const id = progress.value.choices[position.value]
    if (id === UNCLAIMED_LETTER_CHOICE_ID && unclaimedLetter.value?.used)
      return unclaimedLetterChoice()
    if (id === LAST_LIGHT_CHOICE_ID && lastLight.value?.used)
      return lastLightChoice()
    if (id === BORROWED_NAME_CHOICE_ID && borrowedName.value?.used)
      return borrowedNameChoice()
    return current.value?.choices.find((choice) => choice.id === id)
  })
  const readyToLeave = computed(() =>
    earthRealityReady(active.value, progress.value),
  )
  const completed = computed(() =>
    world.campaign.completed.includes(active.value),
  )
  const tiles = computed(() =>
    worldEvents(active.value).map((event) => ({
      key: event.key,
      title: event.title,
      kind: event.kind,
      current: event.key === position.value,
      revealed: progress.value.revealed.includes(event.key),
      resolved: Boolean(progress.value.choices[event.key]),
      reachable:
        event.key === position.value ||
        eventNeighbors(position.value).includes(event.key),
    })),
  )
  const photographs = computed(
    () =>
      worldEvents(active.value).filter(
        (event) => event.photographId && progress.value.choices[event.key],
      ).length,
  )

  function rememberUnlocks(): void {
    const next = archiveEarthUnlocks(
      unlockArchive.value,
      save.value.journals.e03,
      save.value.journals.e04,
      world.campaign.completed,
    )
    if (next === unlockArchive.value) return
    unlockArchive.value = next
    if (import.meta.client) {
      try {
        window.localStorage.setItem(
          EARTH_UNLOCK_ARCHIVE_KEY,
          JSON.stringify({ version: 1, proofs: next }),
        )
      } catch {
        notice.value = 'Your discovered unlocks could not be saved.'
      }
    }
  }

  function persist(): void {
    if (!import.meta.client || !hydrated.value) return
    rememberUnlocks()
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save.value))
    } catch {
      notice.value = 'Your choices remain playable but could not be saved.'
    }
  }

  function hydrate(): void {
    if (hydrated.value) return
    hydrated.value = true
    if (!import.meta.client) return
    try {
      const archive = window.localStorage.getItem(EARTH_UNLOCK_ARCHIVE_KEY)
      unlockArchive.value = restoreEarthUnlockArchive(
        archive ? JSON.parse(archive) : null,
      )
    } catch {
      unlockArchive.value = {}
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const candidate = JSON.parse(raw) as Partial<
          Omit<EarthSave, 'version'>
        > & {
          version?: number
        }
        if (candidate.version === 1 || candidate.version === 2) {
          const restored = fresh()
          restored.disabledUnlocks = normalizeDisabledEarthUnlocks(
            candidate.disabledUnlocks,
          )
          for (const reality of EARTH_REALITIES) {
            if (candidate.version === 2) {
              const replayed = replayEarthJournal(
                reality,
                candidate.journals?.[reality],
              )
              if (
                !replayed ||
                (reality === 'e04' &&
                  !validateEarthPairUnlocks(
                    restored.journals.e03,
                    candidate.journals?.e04,
                    world.campaign.completed,
                    unlockArchive.value,
                    restored.disabledUnlocks,
                  ))
              ) {
                notice.value = 'An invalid Earth route was reset.'
                continue
              }
              restored.records[reality] = replayed.progress
              restored.positions[reality] = replayed.position
              restored.journals[reality] = candidate.journals![reality]!
              continue
            }
            const progress = restoreOverworldEventProgress(
              candidate.records?.[reality],
            )
            if (
              progress?.experience !== reality ||
              !validateLegacyEarthSnapshot(
                candidate.records?.[reality],
                progress,
              )
            ) {
              if (candidate.records?.[reality] !== undefined)
                notice.value =
                  'A legacy Earth chapter had inconsistent choices and was reset.'
              continue
            }
            const requestedPosition = candidate.positions?.[reality]
            const position =
              typeof requestedPosition === 'string' &&
              progress.revealed.includes(requestedPosition)
                ? requestedPosition
                : '1,1'
            const journal = migrateLegacyEarthJournal(
              reality,
              progress,
              position,
            )
            if (!journal) {
              notice.value =
                'A legacy Earth chapter could not be replayed and was reset.'
              continue
            }
            const replayed = replayEarthJournal(reality, journal)
            if (!replayed) {
              notice.value =
                'A legacy Earth chapter failed replay and was reset.'
              continue
            }
            restored.records[reality] = replayed.progress
            restored.positions[reality] = replayed.position
            restored.journals[reality] = journal
          }
          if (
            candidate.active === 'e04' &&
            world.campaign.completed.includes('e03')
          )
            restored.active = 'e04'
          save.value = restored
        }
      }
    } catch {
      notice.value = 'A damaged Earth chapter save was ignored.'
    }
    rememberUnlocks()
    if (unlocked.value)
      world.syncMorrowEarthPhoto('e03', save.value.records.e03.choices)
    if (e04Unlocked.value)
      world.syncMorrowEarthPhoto('e04', save.value.records.e04.choices)
    for (const reality of EARTH_REALITIES)
      if (world.campaign.completed.includes(reality))
        world.syncMorrowEarthAchievements(reality, save.value.journals[reality])
  }

  watch(
    () => world.campaign.completed,
    () => {
      if (!hydrated.value) return
      rememberUnlocks()
      if (!e04Unlocked.value && save.value.active === 'e04')
        save.value.active = 'e03'
      if (unlocked.value)
        world.syncMorrowEarthPhoto('e03', save.value.records.e03.choices)
      if (e04Unlocked.value)
        world.syncMorrowEarthPhoto('e04', save.value.records.e04.choices)
      for (const reality of EARTH_REALITIES)
        if (world.campaign.completed.includes(reality))
          world.syncMorrowEarthAchievements(
            reality,
            save.value.journals[reality],
          )
    },
  )

  function select(reality: EarthReality): void {
    if (!unlocked.value) return
    if (reality === 'e04' && !e04Unlocked.value) return
    save.value.active = reality
    notice.value = ''
    persist()
  }

  function ensureJournalRoom(): boolean {
    const journal = save.value.journals[active.value]
    if (journal.length < EARTH_JOURNAL_COMPACT_AT) return true
    const compacted = compactEarthJournal(active.value, journal)
    if (!compacted || compacted.length >= EARTH_JOURNAL_COMPACT_AT) {
      notice.value =
        'Your Earth route is safe, but its travel history could not be shortened. No new move was recorded.'
      return false
    }
    save.value.journals[active.value] = compacted
    return true
  }

  function travel(key: string): void {
    if (!unlocked.value || (active.value === 'e04' && !e04Unlocked.value))
      return
    if (
      key !== position.value &&
      !eventNeighbors(position.value).includes(key)
    ) {
      notice.value = 'The next stop must share a border with your position.'
      return
    }
    if (!worldEvent(active.value, key) || key === position.value) return
    if (!ensureJournalRoom()) return
    save.value.records[active.value] = revealOverworldEvent(progress.value, key)
    save.value.journals[active.value].push({ type: 'travel', key })
    save.value.positions[active.value] = key
    notice.value = ''
    persist()
    // Instant discoveries resolve on first arrival, once, through the same
    // journaled choose path so replay and achievements stay consistent.
    const arrived = worldEvent(active.value, key)
    if (arrived?.instant && !progress.value.choices[key] && arrived.choices[0])
      choose(arrived.choices[0].id)
  }

  function choose(choiceId: string): void {
    if (!unlocked.value || (active.value === 'e04' && !e04Unlocked.value))
      return
    if (
      choiceId === LAST_LIGHT_CHOICE_ID ||
      choiceId === BORROWED_NAME_CHOICE_ID
    ) {
      const borrowed = choiceId === BORROWED_NAME_CHOICE_ID
      const available = borrowed
        ? borrowedName.value?.available
        : lastLight.value?.available
      if (!available || !ensureJournalRoom()) return
      const action: EarthJournalAction = {
        type: borrowed ? 'borrowed-name' : 'last-light',
        key: position.value,
      }
      const journal = save.value.journals.e04
      const replayed = replayEarthJournal('e04', [...journal, action])
      if (!replayed) return
      journal.push(action)
      save.value.records.e04 = replayed.progress
      notice.value = borrowed
        ? replayed.progress.choices[position.value] === BORROWED_NAME_CHOICE_ID
          ? borrowedNameChoice().outcome
          : 'Gloria cannot verify your account yet. The ordinary gate choices remain open.'
        : lastLightChoice().outcome
      persist()
      return
    }
    if (choiceId === UNCLAIMED_LETTER_CHOICE_ID) {
      if (!unclaimedLetter.value?.available || !ensureJournalRoom()) return
      const action: EarthJournalAction = {
        type: 'unclaimed-letter',
        key: position.value,
      }
      const journal = save.value.journals.e04
      const replayed = replayEarthJournal('e04', [...journal, action])
      if (!replayed) return
      journal.push(action)
      save.value.records.e04 = replayed.progress
      notice.value = unclaimedLetterChoice().outcome
      persist()
      return
    }
    const next = chooseOverworldEvent(progress.value, position.value, choiceId)
    if (next === progress.value) return
    if (!ensureJournalRoom()) return
    save.value.records[active.value] = next
    save.value.journals[active.value].push({
      type: 'choose',
      key: position.value,
      choiceId,
    })
    world.syncMorrowEarthPhoto(active.value, next.choices)
    notice.value =
      current.value?.choices.find((option) => option.id === choiceId)
        ?.outcome ?? ''
    persist()
  }

  function leaveLight(): void {
    if (!lightSource.value?.available || !ensureJournalRoom()) return
    const journal = save.value.journals.e03
    const action = { type: 'leave-light', key: position.value } as const
    if (!replayEarthJournal('e03', [...journal, action])) return
    journal.push(action)
    notice.value =
      'Mrs Okoro lends her charged emergency lantern. You leave it on the landing for the next rider.'
    persist()
  }

  function consultSecondPlatform(): void {
    if (!secondPlatform.value?.available || !ensureJournalRoom()) return
    const journal = save.value.journals.e04
    const action: EarthJournalAction = {
      type: 'platform',
      key: position.value,
    }
    if (!replayEarthJournal('e04', [...journal, action])) return
    journal.push(action)
    persist()
  }

  function consultInventory(target: string): void {
    if (!inventory.value?.targets.includes(target)) return
    if (!ensureJournalRoom()) return
    const journal = save.value.journals.e04
    const action: EarthJournalAction = {
      type: 'inventory',
      key: position.value,
      target,
    }
    if (!replayEarthJournal('e04', [...journal, action])) return
    journal.push(action)
    persist()
  }

  function choosePacket(choiceId: string): void {
    if (!packetAvailable.value || packetChoice.value || !packet.value) return
    if (!ensureJournalRoom()) return
    const journal = save.value.journals[active.value]
    const action: EarthJournalAction = {
      type: 'packet',
      key: position.value,
      choiceId,
    }
    if (!replayEarthJournal(active.value, [...journal, action])) return
    journal.push(action)
    persist()
  }

  function conclude(): void {
    if (!unlocked.value || !readyToLeave.value) return
    if (completed.value) {
      if (active.value === 'e03') select('e04')
      return
    }
    const success = world.finishMorrowEarthReality(
      active.value,
      active.value === 'e04' ? progress.value.choices['8,8'] : undefined,
    )
    if (!success) return
    world.syncMorrowEarthAchievements(
      active.value,
      save.value.journals[active.value],
    )
    notice.value =
      active.value === 'e03'
        ? 'Morrow follows the impossible tide toward a city with two histories.'
        : 'Scylla has witnessed the crossing. Her next memory will be younger than she is.'
    if (active.value === 'e03') save.value.active = 'e04'
    persist()
  }

  return {
    unlocked,
    e04Unlocked,
    active,
    progress,
    position,
    current,
    opening,
    sublevelEnding,
    recordSublevelEnding,
    e03Choices,
    e03Flags,
    e04Flags,
    e04Choices,
    witnessComparison,
    earnedUnlocks,
    canConfigureUnlocks,
    setUnlockEnabled,
    inventory,
    consultInventory,
    secondPlatform,
    consultSecondPlatform,
    unclaimedLetter,
    lightSource,
    leaveLight,
    lastLight,
    borrowedName,
    encounterChoices,
    letterProgress,
    trainProgress,
    trainRewards,
    packet,
    packetAvailable,
    packetChoice,
    packetOpening,
    choosePacket,
    chosen,
    tiles,
    photographs,
    readyToLeave,
    completed,
    hydrated,
    notice,
    hydrate,
    select,
    travel,
    choose,
    conclude,
  }
})
