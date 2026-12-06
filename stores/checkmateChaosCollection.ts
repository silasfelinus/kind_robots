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

import type { CollectionAwardId } from '~/utils/checkmateChaos/collectionAwards'

type Snapshot = {
  state: CollectionState
  decks: Record<string, string[]>
  claimedAwards: CollectionAwardId[]
}
type Reply = Snapshot & {
  receipt: { requestId: string; cards?: string[]; coins?: number }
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
    let generation = 0
    let activated = false

    watch(
      accountId,
      () => {
        generation++
        snapshot.value = null
        pending.value = null
        busy.value = false
        revealed.value = []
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
          }
          revealed.value = response.data.receipt.cards ?? []
          message.value =
            request.command.kind === 'open'
              ? 'Booster opened.'
              : request.command.kind === 'claim-award'
                ? 'Award claimed: +' +
                  (response.data.receipt.coins ?? 0) +
                  ' coins.'
                : 'Sold for ' + (response.data.receipt.coins ?? 0) + ' coins.'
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

    return {
      snapshot,
      pending,
      busy,
      message,
      revealed,
      coins,
      owned,
      sellable,
      load,
      retry,
      submit,
    }
  },
)
