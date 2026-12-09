import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { useQuestStore } from './questStore'
import { useAchievementStore } from './achievementStore'
import {
  sfOnlineConfirmedAction,
  sfOnlineDossier,
  sfOnlineProgress,
} from '~/utils/superfamous/onlineProgress'
import { sfArchivePage } from '~/utils/superfamous/scrapbook'
import { useUserStore } from './userStore'
import { performFetch, handleError } from './utils'
import {
  sfOnlineId,
  sfSummarizeOnline,
  type SfOnlineSummary,
  type SfOnlineView,
  type SfOpenChallenge,
  type SfOnlineCommand,
} from '~/utils/superfamous/onlineClient'
import type { OnlineMatchFriend } from '~/utils/multiplayer/onlineClient'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'

const endpoint = '/api/superfamous/online'
export const useSuperfamousOnlineStore = defineStore(
  'superfamousOnline',
  () => {
    const user = useUserStore()
    const owner = computed(() => user.authenticatedUserId)
    const signedIn = computed(() => !!owner.value)
    const matches = shallowRef<SfOnlineSummary[]>([])
    const challenges = shallowRef<SfOpenChallenge[]>([])
    const friends = shallowRef<OnlineMatchFriend[]>([])
    const selected = shallowRef<SfOnlineView | null>(null)
    const busy = ref(false)
    const notice = ref('')
    const needsRefresh = ref(false)
    let epoch = 0
    let refreshId: string | null = null
    const offeredCodes = new Set<string>()

    function clear() {
      epoch++
      offeredCodes.clear()
      refreshId = null
      matches.value = []
      challenges.value = []
      friends.value = []
      selected.value = null
      busy.value = false
      notice.value = ''
      needsRefresh.value = false
    }
    watch(owner, clear, { flush: 'sync' })

    async function run(work: (current: () => boolean) => Promise<void>) {
      if (!owner.value || busy.value) return
      const account = owner.value
      const ticket = ++epoch
      const current = () => ticket === epoch && account === owner.value
      busy.value = true
      notice.value = ''
      try {
        await work(current)
      } catch (error) {
        if (current()) {
          needsRefresh.value = true
          handleError(error, 'Superfamous online')
          notice.value = 'Connection interrupted. Refresh to resume.'
        }
      } finally {
        if (current()) busy.value = false
      }
    }

    function award(codes: readonly string[]) {
      for (const code of codes) {
        if (offeredCodes.has(code)) continue
        offeredCodes.add(code)
        void useAchievementStore()
          .rewardAchievementByCode(code)
          .catch(() => offeredCodes.delete(code))
      }
    }
    function apply(view: SfOnlineView, command?: SfOnlineCommand) {
      const previous = selected.value
      const quests = useQuestStore()
      if (command) {
        const action = sfOnlineConfirmedAction(command)
        for (const metric of action.metrics)
          quests.record('superfamous', metric)
        award(action.codes)
      }
      const progress = sfOnlineProgress(view)
      const previousCompleted =
        previous?.id === view.id
          ? sfOnlineProgress(previous).receipts.length
          : progress.receipts.length
      for (const [index, receipt] of progress.receipts.entries()) {
        quests.recordReceipt(
          'superfamous',
          receipt.id,
          receipt.metrics,
          index >= previousCompleted,
        )
      }
      award(progress.codes)
      if (!sfArchivePage(sfOnlineDossier(view)))
        notice.value = 'Finished match dossier could not be saved.'
      refreshId = view.id
      selected.value = view
      matches.value = [
        sfSummarizeOnline(view),
        ...matches.value.filter((match) => match.id !== view.id),
      ]
      needsRefresh.value = false
    }
    async function inbox() {
      await run(async (current) => {
        const [mine, open, directory] = await Promise.all([
          performFetch<SfOnlineSummary[]>(endpoint),
          performFetch<SfOpenChallenge[]>(endpoint + '?open=1'),
          performFetch<OnlineMatchFriend[]>('/api/online-matches/friends'),
        ])
        if (!current()) return
        if (mine.success && Array.isArray(mine.data)) matches.value = mine.data
        if (open.success && Array.isArray(open.data))
          challenges.value = open.data
        if (directory.success && Array.isArray(directory.data))
          friends.value = directory.data
        if (!mine.success || !open.success || !directory.success)
          notice.value =
            'Some lobby information could not load. Refresh to retry.'
        else needsRefresh.value = false
      })
    }
    async function open(id: string) {
      if (!sfOnlineId(id)) return
      await run(async (current) => {
        refreshId = id
        if (selected.value?.id !== id) selected.value = null
        const result = await performFetch<SfOnlineView>(
          endpoint + '?id=' + encodeURIComponent(id),
        )
        if (!current()) return
        if (result.success && result.data?.id === id) apply(result.data)
        else {
          if (result.status === 403 || result.status === 404) {
            refreshId = null
            selected.value = null
          }
          needsRefresh.value = true
          notice.value = 'Match unavailable. Refresh or return to your inbox.'
        }
      })
    }
    async function mutate(body: Record<string, unknown>) {
      if (needsRefresh.value) return
      await run(async (current) => {
        // Never retry an uncertain write automatically. Re-read authoritative revision.
        needsRefresh.value = true
        const result = await performFetch<SfOnlineView>(endpoint, {
          method: 'POST',
          body: JSON.stringify(body),
        })
        if (!current()) return
        if (result.success && sfOnlineId(result.data?.id) && result.data)
          apply(
            result.data,
            body.action === 'command'
              ? (body.command as SfOnlineCommand)
              : undefined,
          )
        else {
          if (result.status === 403 || result.status === 404) {
            refreshId = null
            selected.value = null
          }
          notice.value = 'Action not confirmed. Refresh before trying again.'
        }
      })
    }
    function create(opponents: number[]) {
      return mutate({ action: 'create', opponents })
    }
    function createOpen(seats: number) {
      return mutate({ action: 'create-open', seats })
    }
    function join(challenge: SfOpenChallenge) {
      return mutate({
        action: 'join-open',
        id: challenge.id,
        revision: challenge.revision,
      })
    }
    function lobby(action: 'accept' | 'start' | 'resign' | 'rematch') {
      const view = selected.value
      if (view) return mutate({ action, id: view.id, revision: view.revision })
    }
    function pick(identity: SignaturePowerId) {
      const view = selected.value
      if (view?.candidates.includes(identity))
        return mutate({
          action: 'pick',
          id: view.id,
          revision: view.revision,
          pick: identity,
        })
    }
    function command(command: SfOnlineCommand, revision: number) {
      const view = selected.value
      if (view?.status === 'playing' && view.revision === revision)
        return mutate({ action: 'command', id: view.id, revision, command })
    }
    function refresh() {
      return refreshId ? open(refreshId) : inbox()
    }
    function close() {
      if (busy.value) return
      refreshId = null
      selected.value = null
      needsRefresh.value = false
      void inbox()
    }
    return {
      owner,
      signedIn,
      matches,
      challenges,
      friends,
      selected,
      busy,
      notice,
      needsRefresh,
      clear,
      inbox,
      open,
      refresh,
      create,
      createOpen,
      join,
      lobby,
      pick,
      command,
      close,
    }
  },
)
