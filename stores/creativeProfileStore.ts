// /stores/creativeProfileStore.ts
//
// The author, artist and director profiles of one Serendipity character, for
// the panel in its chat and in its thread list.
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { CreativePanelView } from '@/server/utils/creativeProfileRoute'
import type { ChatPartnerCard } from '@/utils/chatFriend'
import {
  CREATIVE_PROFILES,
  sameInfluences,
  type CreativeProfileInput,
} from '@/utils/creativeProfiles'
import { forumBotMixDrawers, forumBotMixLooks } from '@/utils/forumBotMix'

const pickOne = <T>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)]

export const useCreativeProfileStore = defineStore('creativeProfiles', () => {
  const user = useUserStore()
  const partner = ref<ChatPartnerCard | null>(null)
  const view = ref<CreativePanelView | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const error = ref('')
  const notice = ref('')
  /** The chat whose texts the panel stands in for, when it is open there. */
  const threadId = ref<number | null>(null)
  let turn = 0

  const cards = computed(() =>
    CREATIVE_PROFILES.map((entry) => ({
      ...entry,
      profile:
        view.value?.profiles.find((row) => row.kind === entry.kind) ?? null,
    })),
  )

  function clear() {
    turn += 1
    partner.value = null
    view.value = null
    loading.value = false
    saving.value = false
    error.value = ''
    notice.value = ''
    threadId.value = null
  }

  async function show(card: ChatPartnerCard) {
    if (partner.value?.key !== card.key) {
      view.value = null
      notice.value = ''
    }
    partner.value = card
    error.value = ''
    if (card.kind === 'FORUM_BOT') return
    const mine = ++turn
    loading.value = true
    const query = new URLSearchParams({
      partnerKind: card.kind,
      partnerId: String(card.id),
    })
    const response = await performFetch<CreativePanelView>(
      '/api/creative-profiles?' + query,
      { cache: 'no-store' },
    )
    if (mine !== turn) return
    loading.value = false
    if (response.success && response.data) view.value = response.data
    else error.value = response.message || 'Could not load the profiles.'
  }

  function toggle(id: number, card: ChatPartnerCard) {
    if (threadId.value === id) {
      threadId.value = null
      return
    }
    threadId.value = id
    void show(card)
  }

  async function change(
    url: string,
    init: { method: string; body?: string },
    done: string,
  ): Promise<CreativePanelView | true | null> {
    if (saving.value) return null
    const mine = ++turn
    loading.value = false
    saving.value = true
    error.value = ''
    notice.value = ''
    const response = await performFetch<CreativePanelView>(url, init)
    if (mine !== turn) return null
    saving.value = false
    if (!response.success) {
      error.value = response.message || 'That did not go through.'
      return null
    }
    notice.value = done
    return response.data ?? true
  }

  async function save(input: CreativeProfileInput): Promise<boolean> {
    const card = partner.value
    if (!card) return false
    const saved = await change(
      '/api/creative-profiles',
      {
        method: 'PUT',
        body: JSON.stringify({
          partnerKind: card.kind,
          partnerId: card.id,
          ...input,
        }),
      },
      'Saved.',
    )
    if (!saved || saved === true) return false
    view.value = saved
    return true
  }

  async function remove(id: number): Promise<boolean> {
    const card = partner.value
    const gone = await change(
      '/api/creative-profiles/' + id,
      { method: 'DELETE' },
      'That profile is gone. What it posted stays.',
    )
    if (!gone || !card) return false
    const said = notice.value
    await show(card)
    notice.value = said
    return true
  }

  /** Ideas for one profile that none of the others already uses. */
  function surprise(kind: CreativeProfileInput['kind']) {
    const drawers = forumBotMixDrawers(kind)
    const others = view.value?.profiles.filter((row) => row.kind !== kind) ?? []
    const free = drawers.inspirations.filter(
      (taste) => !others.some((row) => sameInfluences(row.inspirations, taste)),
    )
    return {
      inspirations: pickOne(free) ?? '',
      style: pickOne(forumBotMixLooks(kind))?.style ?? '',
      statement: pickOne(drawers.statements) ?? '',
    }
  }

  watch(() => user.user?.id, clear, { flush: 'sync' })

  return {
    partner,
    view,
    cards,
    loading,
    saving,
    error,
    notice,
    threadId,
    clear,
    show,
    toggle,
    save,
    remove,
    surprise,
  }
})
