import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import {
  type CollectionState,
  sellableCopies,
} from '~/utils/checkmateChaos/collection'

import {
  clearPendingMutation,
  persistPendingMutation,
  readPendingMutation,
  type CollectionMutation as Command,
  type PendingCollectionMutation as Pending,
} from '~/utils/checkmateChaos/collectionRecovery'

import {
  addDeckCard,
  canAddDeckCard,
  deckIdValid,
  removeDeckCard,
  savedDeckCards,
} from '~/utils/checkmateChaos/deckBuilder'
import { ownsLegalDeck } from '~/utils/checkmateChaos/collection'
import type { CollectionAwardId } from '~/utils/checkmateChaos/collectionAwards'
import type { PlaySource } from '~/utils/checkmateChaos/playVerification'

import type { CollectionQuestRow } from '~/utils/checkmateChaos/collectionQuests'

type Snapshot = {
  state: CollectionState
  decks: Record<string, string[]>
  claimedAwards: CollectionAwardId[]
  milestones?: string[]
  quests?: CollectionQuestRow[]
}
type Reply = Snapshot & {
  receipt: {
    requestId: string
    cards?: string[]
    newCards?: boolean[]
    coins?: number
  }
}

export const useCheckmateChaosCollectionStore = defineStore(
  'checkmate-chaos-collection',
  () => {
    const user = useUserStore()
    const accountId = computed(() => user.authenticatedUserId)
    const snapshot = ref<Snapshot | null>(null)
    const pending = ref<Pending | null>(null)
    const busy = ref(false)
    const message = ref('')
    const revealed = ref<string[]>([])
    const revealedNew = ref<boolean[]>([])
    const revealRequestId = ref('')
    const draftCards = ref<string[]>([])
    const draftId = ref('')
    const editingId = ref<string | null>(null)
    let generation = 0
    let activated = false

    watch(
      accountId,
      () => {
        generation++
        snapshot.value = null
        resetDraft()
        pending.value = null
        busy.value = false
        revealed.value = []
        revealedNew.value = []
        revealRequestId.value = ''
        message.value = ''
        if (activated && import.meta.client) void load()
      },
      { flush: 'sync' },
    )

    const coins = computed(() => snapshot.value?.state.coins ?? 0)
    const owned = (id: string) => snapshot.value?.state.owned[id] ?? 0
    function sellable(id: string) {
      if (!snapshot.value) return 0
      return sellableCopies(
        snapshot.value.state,
        id,
        Object.values(snapshot.value.decks).map((cards) => ({ cards })),
      )
    }

    async function load() {
      activated = true
      if (busy.value || pending.value) return
      if (typeof accountId.value !== 'number' || accountId.value === 10) {
        message.value = 'Sign in to collect cards.'
        return
      }
      if (import.meta.client) {
        try {
          pending.value = readPendingMutation(
            window.localStorage,
            accountId.value,
          )
          if (pending.value) {
            message.value = 'An interrupted transaction is ready to recover.'
            return
          }
        } catch {
          message.value =
            'Transaction recovery storage unavailable; purchases disabled.'
        }
      }
      busy.value = true
      const current = generation
      try {
        const response = await performFetch<Snapshot>(
          '/api/checkmate-chaos/collection',
          { cache: 'no-store' },
        )
        if (current !== generation) return
        if (response.success && response.data?.state) {
          snapshot.value = response.data
        } else {
          message.value = response.message || 'Collection unavailable.'
        }
      } finally {
        if (current === generation) busy.value = false
      }
    }

    async function retry() {
      if (busy.value || !pending.value) return
      const current = generation
      const request = pending.value
      const account = accountId.value
      if (typeof account !== 'number' || account <= 0 || account === 10) return
      busy.value = true
      message.value = ''
      try {
        const response = await performFetch<Reply>(
          '/api/checkmate-chaos/collection',
          { method: 'POST', body: JSON.stringify(request) },
        )
        const definitive =
          (response.success &&
            response.data?.state &&
            response.data.receipt?.requestId === request.requestId) ||
          response.status === 400 ||
          response.status === 409
        if (definitive && import.meta.client) {
          try {
            clearPendingMutation(
              window.localStorage,
              account,
              request.requestId,
            )
          } catch {
            // The same request remains safe to replay on the next visit.
          }
        }
        if (current !== generation) return
        if (
          response.success &&
          response.data?.state &&
          response.data.receipt?.requestId === request.requestId
        ) {
          snapshot.value = {
            state: response.data.state,
            decks: response.data.decks,
            claimedAwards: response.data.claimedAwards,
            milestones: response.data.milestones,
            quests: response.data.quests,
          }
          if (request.command.kind === 'open') {
            revealed.value = response.data.receipt.cards ?? []
            revealedNew.value = response.data.receipt.newCards ?? []
            revealRequestId.value = request.requestId
          }
          message.value =
            request.command.kind === 'open'
              ? 'Booster opened.'
              : request.command.kind === 'claim-award' ||
                  request.command.kind === 'claim-quest'
                ? 'Award claimed: +' +
                  (response.data.receipt.coins ?? 0) +
                  ' coins.'
                : request.command.kind === 'save-deck'
                  ? 'Deck saved.'
                  : request.command.kind === 'remove-deck'
                    ? 'Deck removed.'
                    : 'Sold for ' +
                      (response.data.receipt.coins ?? 0) +
                      ' coins.'
          if (request.command.kind === 'save-deck') {
            editingId.value = request.command.deckId
            draftId.value = request.command.deckId
            draftCards.value = [...request.command.cards]
          } else if (
            request.command.kind === 'remove-deck' &&
            editingId.value === request.command.deckId
          ) {
            resetDraft()
          }
          pending.value = null
        } else if (response.status === 400 || response.status === 409) {
          pending.value = null
          snapshot.value = null
          message.value = response.message || 'Refresh your collection.'
        } else {
          message.value =
            'Result uncertain. Retry the same request to recover it.'
        }
      } finally {
        if (current === generation) busy.value = false
      }
    }

    async function submit(command: Command) {
      if (busy.value || pending.value || !snapshot.value) return
      if (typeof accountId.value !== 'number' || accountId.value === 10) return
      if (!import.meta.client) return
      const request: Pending = {
        requestId: crypto.randomUUID(),
        expectedRevision: snapshot.value.state.revision,
        command,
      }
      try {
        pending.value = persistPendingMutation(
          window.localStorage,
          accountId.value,
          request,
        )
      } catch {
        message.value =
          'Unable to save recovery information. No transaction sent.'
        return
      }
      if (pending.value.requestId !== request.requestId) {
        message.value = 'Recover the existing transaction first.'
        return
      }
      await retry()
    }

    // Solo wins are verified on the server by replaying the journal. Credits
    // are idempotent, so a lost reply is simply sent again with the next win.
    const queuedPlay = new Map<PlaySource, string>()
    const sentPlay = new Set<string>()
    let playInFlight = false
    function creditPlay(source: PlaySource, journal: string) {
      if (typeof accountId.value !== 'number' || accountId.value === 10) return
      if (!import.meta.client || sentPlay.has(source + journal)) return
      queuedPlay.set(source, journal)
      void flushPlay()
    }
    async function flushPlay() {
      if (playInFlight || busy.value || pending.value) return
      const next = queuedPlay.entries().next()
      if (next.done) return
      const [source, journal] = next.value
      queuedPlay.delete(source)
      playInFlight = true
      const current = generation
      try {
        const response = await performFetch<Snapshot>(
          '/api/checkmate-chaos/play-credit',
          { method: 'POST', body: JSON.stringify({ source, journal }) },
        )
        if (current !== generation) return
        if (response.success && response.data?.state) {
          sentPlay.add(source + journal)
          const gained =
            (response.data.milestones?.length ?? 0) >
            (snapshot.value?.milestones?.length ?? 0)
          if (!busy.value && !pending.value) snapshot.value = response.data
          if (gained) message.value = 'Victory recorded. Check your awards.'
        }
      } finally {
        playInFlight = false
        if (current === generation) void flushPlay()
      }
    }
    watch([busy, pending], () => void flushPlay())

    function resetDraft() {
      draftCards.value = []
      draftId.value = ''
      editingId.value = null
    }

    function editDeck(id: string) {
      if (!snapshot.value || busy.value || pending.value) return
      const cards = savedDeckCards(
        snapshot.value.state,
        snapshot.value.decks,
        id,
      )
      if (!cards) return
      draftCards.value = cards
      draftId.value = id
      editingId.value = id
    }

    function canAdd(id: string) {
      return Boolean(
        snapshot.value &&
        !busy.value &&
        !pending.value &&
        canAddDeckCard(snapshot.value.state, draftCards.value, id),
      )
    }

    function addCard(id: string) {
      if (!snapshot.value || !canAdd(id)) return
      draftCards.value = addDeckCard(snapshot.value.state, draftCards.value, id)
    }

    function removeCard(index: number) {
      if (busy.value || pending.value) return
      draftCards.value = removeDeckCard(draftCards.value, index)
    }

    const canSaveDeck = computed(() => {
      const current = snapshot.value
      return Boolean(
        current &&
        !busy.value &&
        !pending.value &&
        deckIdValid(draftId.value) &&
        ownsLegalDeck(current.state, draftCards.value) &&
        (editingId.value === draftId.value ||
          (!Object.hasOwn(current.decks, draftId.value) &&
            Object.keys(current.decks).length < 24)),
      )
    })

    async function saveDraft() {
      if (!canSaveDeck.value) return
      await submit({
        kind: 'save-deck',
        deckId: draftId.value,
        cards: [...draftCards.value],
      })
    }

    async function deleteDeck(id: string) {
      if (!snapshot.value || !Object.hasOwn(snapshot.value.decks, id)) return
      await submit({ kind: 'remove-deck', deckId: id })
    }

    return {
      draftCards,
      draftId,
      editingId,
      resetDraft,
      editDeck,
      canAdd,
      addCard,
      removeCard,
      canSaveDeck,
      saveDraft,
      deleteDeck,
      snapshot,
      pending,
      busy,
      message,
      revealed,
      revealedNew,
      revealRequestId,
      coins,
      owned,
      sellable,
      load,
      retry,
      submit,
      creditPlay,
    }
  },
)
