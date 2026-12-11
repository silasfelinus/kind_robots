import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import { gameSaveBySlug } from '~/utils/gameSaves/registry'
import {
  GAME_SAVE_KIND,
  GAME_SAVE_VERSION,
  parseGameSave,
} from '~/utils/gameSaves/envelope'
import {
  accountProgress,
  deviceProgress,
  mergeProgress,
  progressDigest,
  resetAccountData,
  resetDeviceProgress,
  restoreProgress,
  type ProgressData,
} from '~/utils/checkmateChaos/accountProgress'

export const useCheckmateChaosAccountProgressStore = defineStore(
  'checkmate-chaos-account-progress',
  () => {
    const user = useUserStore()
    const account = computed(() => {
      const id = user.authenticatedUserId
      return typeof id === 'number' && id > 0 && id !== 10 ? id : null
    })
    const busy = ref(false)
    const message = ref('')
    const choice = shallowRef<ProgressData | null>(null)
    let generation = 0
    let baseline: string | null = null
    const markKey = (id: number) => 'kr-checkmate-progress-mark-v1:' + id
    function remember(id: number, data: ProgressData) {
      baseline = progressDigest(data)
      try {
        localStorage.setItem(markKey(id), baseline)
      } catch {
        /* device storage unavailable */
      }
    }
    function loadMark() {
      baseline = null
      choice.value = null
      message.value = ''
      busy.value = false
      if (import.meta.client && account.value !== null) {
        try {
          baseline = localStorage.getItem(markKey(account.value))
        } catch {
          /* no mark */
        }
      }
    }
    watch(
      account,
      () => {
        generation++
        loadMark()
      },
      { flush: 'sync' },
    )
    loadMark()
    async function reconcile(mode: 'check' | 'device' | 'auto') {
      const id = account.value
      if (
        !import.meta.client ||
        id === null ||
        busy.value ||
        (mode === 'auto' && (!baseline || choice.value))
      )
        return
      const epoch = generation
      const same = () => generation === epoch && account.value === id
      busy.value = true
      try {
        const spec = gameSaveBySlug('checkmate-chaos')!
        const local = deviceProgress(localStorage, id)
        const localDigest = progressDigest(local)
        const response = await performFetch<{
          save: unknown
          revision: number | null
        }>('/api/game-saves/checkmate-chaos', { cache: 'no-store' })
        if (!same()) return
        if (!response.success || !response.data)
          throw Error('Account unavailable')
        const envelope = response.data.save
          ? parseGameSave(spec, response.data.save)
          : null
        const revision = response.data.revision
        if (
          !(
            revision === null ||
            (Number.isSafeInteger(revision) && revision >= 0)
          ) ||
          Boolean(envelope) !== (revision !== null)
        )
          throw Error('Invalid revision')
        const remote = accountProgress(envelope?.data ?? {})
        const remoteDigest = progressDigest(remote)
        if (
          mode === 'device' &&
          (!choice.value || progressDigest(choice.value) !== remoteDigest)
        ) {
          choice.value = remote
          message.value = 'Account copy changed. Review your choice again.'
          return
        }
        if (localDigest === remoteDigest) {
          remember(id, local)
          choice.value = null
          message.value = 'Local matches and settings are up to date.'
          return
        }
        // Compare this subset, not the whole envelope: solo-run and quest updates
        // may change the revision independently. Never silently replace a new
        // device's progress or another device's divergent checkpoint.
        const safeUpload =
          baseline !== null
            ? remoteDigest === baseline
            : !Object.keys(remote).length
        if (mode !== 'device' && !safeUpload) {
          choice.value = remote
          message.value =
            'Different account progress. Choose which copy to keep.'
          return
        }
        // A device mutation during the read will be handled on the next sync.
        if (localDigest !== progressDigest(deviceProgress(localStorage, id)))
          return
        const save = parseGameSave(spec, {
          kind: GAME_SAVE_KIND,
          version: GAME_SAVE_VERSION,
          game: spec.slug,
          savedAt: new Date().toISOString(),
          data: mergeProgress(envelope, local),
        })
        const reply = await performFetch<{ revision: number }>(
          '/api/game-saves/checkmate-chaos',
          {
            method: 'PUT',
            body: JSON.stringify({ save, expectedRevision: revision }),
          },
        )
        if (!same()) return
        if (reply.status === 409) {
          message.value =
            'Another device saved first. Check account progress again.'
          return
        }
        if (!reply.success || !Number.isSafeInteger(reply.data?.revision))
          throw Error('Save unavailable')
        remember(id, local)
        choice.value = null
        message.value = 'Local matches and settings saved to account.'
      } catch {
        if (same())
          message.value =
            'Account progress unavailable or incompatible. Device unchanged.'
      } finally {
        if (same()) busy.value = false
      }
    }
    function useAccount() {
      const id = account.value
      if (id === null || busy.value || !choice.value) return false
      try {
        restoreProgress(localStorage, id, choice.value)
        remember(id, choice.value)
        choice.value = null
        return true
      } catch {
        message.value = 'Unable to restore account progress.'
        return false
      }
    }
    async function resetProgress(): Promise<boolean> {
      if (!import.meta.client || busy.value) return false
      const id = account.value
      try {
        resetDeviceProgress(localStorage, id)
      } catch {
        message.value = 'Unable to clear progress on this device.'
        return false
      }
      if (id === null) return true
      const epoch = ++generation
      const same = () => generation === epoch && account.value === id
      busy.value = true
      choice.value = null
      try {
        const spec = gameSaveBySlug('checkmate-chaos')!
        const response = await performFetch<{
          save: unknown
          revision: number | null
        }>('/api/game-saves/checkmate-chaos', { cache: 'no-store' })
        if (!same()) return false
        if (!response.success || !response.data)
          throw Error('Account unavailable')
        const envelope = response.data.save
          ? parseGameSave(spec, response.data.save)
          : null
        if (envelope) {
          const save = parseGameSave(spec, {
            kind: GAME_SAVE_KIND,
            version: GAME_SAVE_VERSION,
            game: spec.slug,
            savedAt: new Date().toISOString(),
            data: resetAccountData(envelope),
          })
          const reply = await performFetch<{ revision: number }>(
            '/api/game-saves/checkmate-chaos',
            {
              method: 'PUT',
              body: JSON.stringify({
                save,
                expectedRevision: response.data.revision,
              }),
            },
          )
          if (!same()) return false
          if (!reply.success || !Number.isSafeInteger(reply.data?.revision))
            throw Error('Save unavailable')
        }
        remember(id, {})
        message.value = 'Progress reset on this device and your account.'
        return true
      } catch {
        if (same())
          message.value =
            'Device progress reset. The account copy could not be updated; use Check account progress to finish.'
        return false
      } finally {
        if (same()) busy.value = false
      }
    }
    return {
      account,
      busy,
      message,
      choice,
      reconcile,
      useAccount,
      resetProgress,
    }
  },
)
