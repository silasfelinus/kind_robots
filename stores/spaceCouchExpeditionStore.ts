import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useAchievementStore } from '~/stores/achievementStore'
import { expeditionAchievements } from '~/utils/gameOfCaptains/multiplayer/expeditionAchievements'
import {
  applyHumanCommand,
  applyNextCpuCommand,
  matchPlayerView,
} from '~/utils/multiplayer/match'
import {
  expeditionRulesFor,
  isGrandTour,
  type AnyExpeditionCommand,
} from '~/utils/gameOfCaptains/multiplayer/expeditionMatch'
import type { TourLast } from '~/utils/gameOfCaptains/multiplayer/expeditionGrandTour'
import {
  newLocalExpedition,
  restoreLocalExpedition,
  serializeLocalExpedition,
  type LocalExpedition,
  type LocalExpeditionMode,
} from '~/utils/gameOfCaptains/multiplayer/localExpedition'

const SAVE_KEY = 'space-couch-local-expedition-v1'

export const useSpaceCouchExpeditionStore = defineStore(
  'spaceCouchExpedition',
  () => {
    const record = shallowRef<LocalExpedition | null>(null)
    const revealedTo = ref<string | null>(null)
    const loaded = ref(false)
    const notice = ref('')
    /** Public results since the local human last moved, for the visual recap. */
    const recent = ref<{ revision: number; last: TourLast }[]>([])
    function remember(next: LocalExpedition) {
      const last = (next.state as { last?: TourLast | null }).last
      if (!last) return
      recent.value = [
        ...recent.value,
        { revision: next.revision, last: structuredClone(last) },
      ].slice(-8)
    }
    const achievements = useAchievementStore()
    const active = computed(() => {
      const value = record.value
      if (!value) return null
      const id = expeditionRulesFor(value.config).activeSeats(value.state)[0]
      return value.config.seats.find((seat) => seat.id === id) ?? null
    })
    const hotseat = computed(
      () =>
        record.value?.config.seats.every((seat) => seat.kind === 'human') ??
        false,
    )
    const hasMatch = computed(() => record.value !== null)
    const finished = computed(() => record.value?.state.phase === 'finished')
    const handoff = computed(() =>
      hotseat.value &&
      active.value?.kind === 'human' &&
      revealedTo.value !== active.value.id
        ? active.value.id
        : null,
    )
    const view = computed(() => {
      const value = record.value
      if (!value || handoff.value) return null
      const seat =
        hotseat.value && active.value?.kind === 'human'
          ? active.value
          : value.config.seats.find((entry) => entry.kind === 'human')
      return seat?.kind === 'human'
        ? matchPlayerView(value, expeditionRulesFor(value.config), seat.userId)
        : null
    })

    function persist() {
      if (!record.value) return
      try {
        localStorage.setItem(SAVE_KEY, serializeLocalExpedition(record.value))
      } catch {
        notice.value = 'Browser storage is unavailable. Keep this tab open.'
      }
    }

    function award(before: LocalExpedition, after: LocalExpedition) {
      for (const code of expeditionAchievements(before, after))
        void achievements.rewardAchievementByCode(code)
    }

    function advanceCpu(reward = true) {
      for (let step = 0; step < 16; step++) {
        if (!record.value) return
        const next = applyNextCpuCommand(
          record.value,
          expeditionRulesFor(record.value.config),
        )
        if (!next) return
        if (!next.ok) {
          notice.value = 'CPU turn could not advance: ' + next.error
          return
        }
        const before = record.value
        record.value = next.record
        remember(next.record)
        persist()
        if (reward) award(before, next.record)
      }
      if (active.value?.kind === 'cpu')
        notice.value = 'CPU turn paused. Resume to continue.'
    }

    function load() {
      if (loaded.value) return
      loaded.value = true
      try {
        const saved = localStorage.getItem(SAVE_KEY)
        if (saved) {
          const restored = restoreLocalExpedition(saved)
          if (isGrandTour(restored.config)) {
            record.value = restored
            advanceCpu(false)
          } else {
            // Prototype-rules expeditions stay replayable under their own
            // engine; archive the save rather than deleting it.
            localStorage.setItem(SAVE_KEY + '-prototype', saved)
            localStorage.removeItem(SAVE_KEY)
            notice.value =
              'Your earlier expedition used the retired prototype rules and was archived. Start a Grand Tour.'
          }
        }
      } catch {
        notice.value = 'The saved expedition could not be restored.'
      }
    }

    function begin(mode: LocalExpeditionMode, count: number) {
      notice.value = ''
      revealedTo.value = null
      recent.value = []
      record.value = newLocalExpedition(
        'local-' + Date.now(),
        Math.floor(Math.random() * 0x100000000),
        mode,
        count,
      )
      persist()
      advanceCpu()
    }

    function reveal() {
      if (active.value?.kind === 'human') revealedTo.value = active.value.id
    }

    function conceal() {
      revealedTo.value = null
    }

    function play(command: AnyExpeditionCommand) {
      const current = record.value
      const seat = active.value
      if (!current || seat?.kind !== 'human' || handoff.value) return
      notice.value = ''
      const next = applyHumanCommand(
        current,
        expeditionRulesFor(current.config),
        seat.userId,
        {
          matchId: current.config.id,
          game: current.config.game,
          expectedRevision: current.revision,
          requestId: 'local-' + current.revision,
          command,
        },
      )
      if (!next.ok) {
        notice.value = 'Action unavailable: ' + next.error
        return
      }
      recent.value = []
      record.value = next.record
      remember(next.record)
      if (active.value?.id !== seat.id) conceal()
      persist()
      award(current, next.record)
      advanceCpu()
    }

    return {
      loaded,
      notice,
      recent,
      hasMatch,
      finished,
      handoff,
      view,
      load,
      begin,
      reveal,
      conceal,
      play,
      advanceCpu,
    }
  },
)
