import { defineStore } from 'pinia'
import { ref } from 'vue'
import { performFetch } from '~/stores/utils'
import { useBespokeAbodeStore } from '~/stores/bespokeAbodeStore'
import type { ContestBrief } from '~/utils/bespokeAbode/community'
import type { AbodeRoom } from '~/utils/bespokeAbode/save'

export interface AbodeShareCard {
  id: number
  title: string
  theme: string
  pieces: number
  likes: number
  visits: number
  author: string
  mine: boolean
  liked: boolean
  createdAt: string
  contestKey: string | null
  rating: number
  matches: number
  room: AbodeRoom | null
}

export interface AbodeContestState {
  key: string
  brief: ContestBrief
  endsAt: string
  entries: number
  myEntry: AbodeShareCard | null
  myVotes: number
  last: { key: string; brief: ContestBrief; podium: AbodeShareCard[] }
  placements: number
  medals?: string[]
}

export type GallerySort = 'new' | 'top' | 'mine'

export const useBespokeAbodeCommunityStore = defineStore(
  'bespokeAbodeCommunity',
  () => {
    const shares = ref<AbodeShareCard[]>([])
    const sort = ref<GallerySort>('new')
    const page = ref(0)
    const hasMore = ref(false)
    const loading = ref(false)
    const message = ref('')
    const visiting = ref<AbodeShareCard | null>(null)
    const contest = ref<AbodeContestState | null>(null)
    const pair = ref<[AbodeShareCard, AbodeShareCard] | null>(null)
    const pairsLeft = ref(0)
    const myShares = ref<AbodeShareCard[]>([])

    function fail(text: string | undefined, fallback: string) {
      message.value = text || fallback
      return false
    }

    async function fetchGallery(reset = true) {
      loading.value = true
      if (reset) page.value = 0
      const query = new URLSearchParams({
        sort: sort.value === 'top' ? 'top' : 'new',
        page: String(page.value),
        ...(sort.value === 'mine' ? { mine: '1' } : {}),
      })
      const result = await performFetch<{
        shares: AbodeShareCard[]
        hasMore: boolean
      }>(`/api/bespoke-abode/shares?${query}`, {}, 1)
      loading.value = false
      if (!result.success || !result.data)
        return fail(result.message, 'The gallery is resting. Try again soon.')
      shares.value = reset
        ? result.data.shares
        : [...shares.value, ...result.data.shares]
      hasMore.value = result.data.hasMore
      message.value = ''
      return true
    }

    async function loadMore() {
      if (!hasMore.value || loading.value) return
      page.value++
      await fetchGallery(false)
    }

    async function setSort(next: GallerySort) {
      sort.value = next
      await fetchGallery(true)
    }

    async function visit(id: number) {
      const result = await performFetch<AbodeShareCard>(
        `/api/bespoke-abode/shares/${id}`,
        {},
        1,
      )
      if (!result.success || !result.data)
        return fail(result.message, 'That room could not be opened.')
      visiting.value = result.data
      if (!result.data.mine) useBespokeAbodeStore().track({ type: 'visit' })
      return true
    }

    function closeVisit() {
      visiting.value = null
    }

    async function like(id: number) {
      const result = await performFetch<{ liked: boolean; likes: number }>(
        `/api/bespoke-abode/shares/${id}/like`,
        { method: 'POST' },
        1,
      )
      if (!result.success || !result.data)
        return fail(result.message, 'Could not like that room.')
      const apply = (card: AbodeShareCard | null | undefined) => {
        if (card && card.id === id) {
          card.liked = result.data!.liked
          card.likes = result.data!.likes
        }
      }
      shares.value.forEach(apply)
      apply(visiting.value)
      if (result.data.liked) useBespokeAbodeStore().track({ type: 'like' })
      return true
    }

    async function publish(title: string, room: AbodeRoom) {
      const result = await performFetch<AbodeShareCard>(
        '/api/bespoke-abode/shares',
        { method: 'POST', body: JSON.stringify({ title, room }) },
        1,
      )
      if (!result.success || !result.data)
        return fail(result.message, 'Could not share that room.')
      shares.value = [result.data, ...shares.value]
      myShares.value = [result.data, ...myShares.value]
      message.value = 'Shared to the gallery.'
      const abode = useBespokeAbodeStore()
      abode.track({ type: 'share' })
      abode.notify('Shared to the gallery')
      return result.data
    }

    async function remove(id: number) {
      const result = await performFetch(
        `/api/bespoke-abode/shares/${id}`,
        { method: 'DELETE' },
        1,
      )
      if (!result.success)
        return fail(result.message, 'Could not remove that room.')
      shares.value = shares.value.filter((card) => card.id !== id)
      myShares.value = myShares.value.filter((card) => card.id !== id)
      if (visiting.value?.id === id) visiting.value = null
      return true
    }

    async function fetchContest() {
      const [state, mine] = await Promise.all([
        performFetch<AbodeContestState>('/api/bespoke-abode/contest', {}, 1),
        performFetch<{ shares: AbodeShareCard[] }>(
          '/api/bespoke-abode/shares?mine=1',
          {},
          1,
        ),
      ])
      if (!state.success || !state.data)
        return fail(state.message, 'The contest hall is closed right now.')
      contest.value = state.data
      if (mine.success && mine.data) myShares.value = mine.data.shares
      useBespokeAbodeStore().noteContestPlacements(
        state.data.placements,
        state.data.medals ?? [],
      )
      message.value = ''
      return true
    }

    async function enter(shareId: number) {
      const result = await performFetch<{ shareId: number }>(
        '/api/bespoke-abode/contest/enter',
        { method: 'POST', body: JSON.stringify({ shareId }) },
        1,
      )
      if (!result.success)
        return fail(result.message, 'Could not enter that room.')
      useBespokeAbodeStore().track({ type: 'enter-contest' })
      await fetchContest()
      message.value = 'Entered! Good luck this week.'
      return true
    }

    async function fetchPair() {
      const result = await performFetch<{
        pair: [AbodeShareCard, AbodeShareCard] | null
        remaining?: number
      }>('/api/bespoke-abode/contest/pair', {}, 1)
      if (!result.success || !result.data)
        return fail(result.message, 'No rooms to judge right now.')
      pair.value = result.data.pair
      pairsLeft.value = result.data.remaining ?? 0
      return true
    }

    async function vote(winnerId: number, loserId: number) {
      const result = await performFetch(
        '/api/bespoke-abode/contest/vote',
        { method: 'POST', body: JSON.stringify({ winnerId, loserId }) },
        1,
      )
      if (!result.success) {
        fail(result.message, 'That vote did not count.')
      } else {
        useBespokeAbodeStore().track({ type: 'vote' })
        if (contest.value) contest.value.myVotes++
      }
      await fetchPair()
      return result.success
    }

    return {
      shares,
      sort,
      hasMore,
      loading,
      message,
      visiting,
      contest,
      pair,
      pairsLeft,
      myShares,
      fetchGallery,
      loadMore,
      setSort,
      visit,
      closeVisit,
      like,
      publish,
      remove,
      fetchContest,
      enter,
      fetchPair,
      vote,
    }
  },
)
