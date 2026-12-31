import { defineStore } from 'pinia'
import { computed } from 'vue'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import { CPU_WITCHES } from '~/utils/bogWitch/cpu'
import {
  bogOnlineBoard,
  bogOnlineChoice,
  bogOnlineMoves,
} from '~/utils/bogWitch/onlineClient'
import type { Move } from '~/utils/bogWitch/types'
import { curseChance } from '~/utils/bogWitch/view'
import { createOnlineMatchSession } from './helpers/onlineMatchSession'

export const useBogWitchOnlineStore = defineStore('bogWitchOnline', () => {
  const user = useUserStore()
  const session = createOnlineMatchSession(
    () => (user.authenticatedUserId === 10 ? null : user.authenticatedUserId),
    performFetch,
  )
  const selectedRoom = computed(() =>
    session.selected.value?.game === 'bog-witch'
      ? session.selected.value
      : null,
  )
  const rooms = computed(() =>
    session.matches.value.filter((entry) => entry.game === 'bog-witch'),
  )
  const match = computed(() => bogOnlineBoard(selectedRoom.value))
  const you = computed(() => match.value?.witches[match.value.seat] ?? null)
  const names = computed(
    () => match.value?.witches.map((witch) => witch.name) ?? [],
  )
  const moves = computed(() =>
    session.busy.value || session.pending.value
      ? []
      : bogOnlineMoves(selectedRoom.value),
  )
  const yourTurn = computed(() => moves.value.length > 0)
  const curseOdds = computed(() => (match.value ? curseChance(match.value) : 0))
  const peeked = computed(() => match.value?.peek?.card ?? null)
  const latest = computed(() => ({
    text:
      session.notice.value ||
      (session.pending.value ? 'Resolve your pending action.' : ''),
  }))
  const report = computed(() => null)
  const cast = computed(
    () =>
      match.value?.witches
        .slice(1)
        .map((witch) =>
          selectedRoom.value?.seats[witch.seat]?.kind === 'cpu'
            ? (CPU_WITCHES[witch.seat]?.id ?? 'you')
            : 'you',
        ) ?? [],
  )

  function act(move: Move) {
    const view = selectedRoom.value
    if (!view || !yourTurn.value) return
    const choice = bogOnlineChoice(view, move)
    if (choice >= 0) return session.play(choice, view.revision)
  }

  return {
    ...session,
    selectedRoom,
    rooms,
    match,
    you,
    names,
    moves,
    yourTurn,
    curseOdds,
    peeked,
    latest,
    report,
    cast,
    act,
  }
})
