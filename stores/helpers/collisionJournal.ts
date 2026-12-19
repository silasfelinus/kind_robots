import { computed, ref } from 'vue'
import {
  chooseOverworldEvent,
  eventNeighbors,
  newOverworldEventProgress,
  worldEvent,
  worldEvents,
} from '~/utils/memoryDungeon/overworldEventCatalog'
import {
  compactEarthJournal,
  EARTH_JOURNAL_COMPACT_AT,
  replayEarthJournal,
  type EarthJournalAction,
} from '~/utils/memoryDungeon/earthJournal'

type CollisionWorld = Parameters<typeof replayEarthJournal>[0]

interface CollisionJournalOptions {
  storageKey: string
  cannotSave: string
  rejected: string
  unreadable: string
  canTravel: () => boolean
  canChoose: () => boolean
  /** Records the journal with the world store; false refuses the choice. */
  sync: (journal: EarthJournalAction[]) => boolean
}

/** The travel journal the e09 to e12 collision stores all keep. */
export function collisionJournal(
  id: CollisionWorld,
  options: CollisionJournalOptions,
) {
  const journal = ref<EarthJournalAction[]>([])
  const hydrated = ref(false)
  const notice = ref('')
  const replay = computed(
    () =>
      replayEarthJournal(id, journal.value) ?? {
        progress: newOverworldEventProgress(id),
        position: '1,1',
      },
  )
  const progress = computed(() => replay.value.progress)
  const position = computed(() => replay.value.position)
  const current = computed(() => worldEvent(id, position.value))
  const chosen = computed(() =>
    current.value?.choices.find(
      (choice) => choice.id === progress.value.choices[position.value],
    ),
  )
  const tiles = computed(() =>
    worldEvents(id).map((event) => ({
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

  function persist(): void {
    if (!import.meta.client || !hydrated.value) return
    try {
      window.localStorage.setItem(
        options.storageKey,
        JSON.stringify({ version: 1, journal: journal.value }),
      )
    } catch {
      notice.value = options.cannotSave
    }
  }

  /** Reads the stored journal once; true when the caller should sync it. */
  function restore(): boolean {
    if (hydrated.value) return false
    hydrated.value = true
    if (!import.meta.client) return false
    try {
      const raw = window.localStorage.getItem(options.storageKey)
      if (raw) {
        const candidate = JSON.parse(raw) as {
          version?: number
          journal?: unknown
        }
        const recovered =
          candidate.version === 1
            ? replayEarthJournal(id, candidate.journal)
            : null
        if (recovered) journal.value = candidate.journal as EarthJournalAction[]
        else notice.value = options.rejected
      }
    } catch {
      notice.value = options.unreadable
    }
    return true
  }

  function ensureJournalRoom(): boolean {
    if (journal.value.length < EARTH_JOURNAL_COMPACT_AT) return true
    const compacted = compactEarthJournal(id, journal.value)
    if (!compacted || compacted.length >= EARTH_JOURNAL_COMPACT_AT) {
      notice.value =
        'Your decisions are safe, but this route cannot be shortened yet.'
      return false
    }
    journal.value = compacted
    return true
  }

  function travel(key: string): void {
    if (!options.canTravel()) return
    if (
      key === position.value ||
      !eventNeighbors(position.value).includes(key) ||
      !worldEvent(id, key) ||
      !ensureJournalRoom()
    )
      return
    journal.value = [...journal.value, { type: 'travel', key }]
    notice.value = ''
    persist()
  }

  function choose(choiceId: string): void {
    if (!options.canChoose()) return
    const next = chooseOverworldEvent(progress.value, position.value, choiceId)
    if (next === progress.value || !ensureJournalRoom()) return
    const updated: EarthJournalAction[] = [
      ...journal.value,
      { type: 'choose', key: position.value, choiceId },
    ]
    if (!options.sync(updated)) {
      notice.value = 'The encounter could not be recorded safely.'
      return
    }
    journal.value = updated
    notice.value =
      current.value?.choices.find((choice) => choice.id === choiceId)
        ?.outcome ?? ''
    persist()
  }

  return {
    journal,
    hydrated,
    notice,
    progress,
    position,
    current,
    chosen,
    tiles,
    persist,
    restore,
    travel,
    choose,
  }
}
