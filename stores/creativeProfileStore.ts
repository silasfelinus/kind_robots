// /stores/creativeProfileStore.ts
//
// Characters of Kind Robots on Rainbow Butterflies: what the one in view makes
// and who it is there, which of them are there already, and bringing one or
// several over. Its card, its page and Serendipity all read this.
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type {
  BroughtOver,
  CreativePanelView,
} from '@/server/utils/creativeProfileRoute'
import {
  CREATIVE_PROFILES,
  sameInfluences,
  type CreativeProfileInput,
} from '@/utils/creativeProfiles'
import { forumBotMixDrawers, forumBotMixLooks } from '@/utils/forumBotMix'

export type CreativePartner = { kind: 'BOT' | 'CHARACTER'; id: number }

const pickOne = <T>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)]

const sent = ({ kind, id }: CreativePartner) => ({
  partnerKind: kind,
  partnerId: id,
})

export const useCreativeProfileStore = defineStore('creativeProfiles', () => {
  const user = useUserStore()
  const partner = ref<CreativePartner | null>(null)
  const view = ref<CreativePanelView | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const error = ref('')
  const notice = ref('')
  /** Bot ids by Character id, for those that are on Rainbow Butterflies. */
  const there = ref<Record<number, number>>({})
  const brought = ref<BroughtOver | null>(null)
  /** The chat whose texts the panel stands in for, when it is open there. */
  const threadId = ref<number | null>(null)
  let turn = 0

  const crafts = computed(() =>
    (view.value?.crafts ?? []).flatMap((craft) => {
      const about = CREATIVE_PROFILES.find((entry) => entry.kind === craft.kind)
      return about ? [{ ...about, craft }] : []
    }),
  )

  function clear() {
    turn += 1
    partner.value = null
    view.value = null
    loading.value = false
    saving.value = false
    error.value = ''
    notice.value = ''
    there.value = {}
    brought.value = null
    threadId.value = null
  }

  async function show(next: CreativePartner) {
    const same =
      partner.value?.kind === next.kind && partner.value.id === next.id
    if (!same) {
      view.value = null
      notice.value = ''
    }
    partner.value = { kind: next.kind, id: next.id }
    error.value = ''
    const mine = ++turn
    loading.value = true
    const query = new URLSearchParams({
      partnerKind: next.kind,
      partnerId: String(next.id),
    })
    const response = await performFetch<CreativePanelView>(
      '/api/creative-profiles?' + query,
      { cache: 'no-store' },
    )
    if (mine !== turn) return
    loading.value = false
    if (response.success && response.data) {
      view.value = response.data
      const { rainbow } = response.data
      if (next.kind === 'CHARACTER' && rainbow) {
        there.value[next.id] = rainbow.id
      }
    } else error.value = response.message || 'This could not be loaded.'
  }

  function toggle(id: number, next: { kind: string; id: number }) {
    if (threadId.value === id) {
      threadId.value = null
      return
    }
    threadId.value = id
    if (next.kind !== 'FORUM_BOT') void show(next as CreativePartner)
  }

  async function change<T>(
    url: string,
    init: { method: string; body?: string },
  ): Promise<T | null> {
    if (saving.value) return null
    const mine = ++turn
    loading.value = false
    saving.value = true
    error.value = ''
    notice.value = ''
    const response = await performFetch<T>(url, init)
    if (mine !== turn) return null
    saving.value = false
    if (response.success && response.data) return response.data
    error.value = response.message || 'That did not go through.'
    return null
  }

  async function put(body: object, done: string): Promise<boolean> {
    if (!partner.value) return false
    const saved = await change<CreativePanelView>('/api/creative-profiles', {
      method: 'PUT',
      body: JSON.stringify({ ...sent(partner.value), ...body }),
    })
    if (!saved) return false
    view.value = saved
    notice.value = done
    return true
  }

  const save = (input: CreativeProfileInput) => put(input, 'Saved.')

  const share = (isPublic: boolean) =>
    put(
      { isPublic },
      isPublic
        ? 'Shared. Others can meet them now.'
        : 'Private. Only you see them there now.',
    )

  /** Bring these over. What came of it is in `brought`. */
  async function bring(partners: readonly CreativePartner[]): Promise<boolean> {
    brought.value = null
    const done = await change<BroughtOver>('/api/creative-profiles', {
      method: 'POST',
      body: JSON.stringify({ partners: partners.map(sent) }),
    })
    if (!done) return false
    brought.value = done
    for (const { id, characterId } of done.joined) {
      if (characterId) there.value[characterId] = id
    }
    return true
  }

  async function bringThis(): Promise<void> {
    const who = partner.value
    if (!who || !(await bring([who]))) return
    const [refused] = brought.value?.skipped ?? []
    brought.value = null
    await show(who)
    if (refused) error.value = refused.reason
    else
      notice.value = `${view.value?.name ?? 'They'} joined Rainbow Butterflies.`
  }

  async function remove(id: number): Promise<boolean> {
    const who = partner.value
    const gone = await change<{ id: number }>('/api/creative-profiles/' + id, {
      method: 'DELETE',
    })
    if (!gone || !who) return false
    if (who.kind === 'CHARACTER') {
      const { [who.id]: _gone, ...others } = there.value
      there.value = others
    }
    await show(who)
    notice.value = 'They left Rainbow Butterflies. What they posted stays.'
    return true
  }

  async function loadThere(): Promise<void> {
    const response = await performFetch<
      Array<{ characterId: number; botId: number }>
    >('/api/creative-profiles/characters', { cache: 'no-store' })
    if (!response.success || !response.data) return
    there.value = Object.fromEntries(
      response.data.map(({ characterId, botId }) => [characterId, botId]),
    )
  }

  /** Ideas for one craft that none of the others already uses. */
  function surprise(kind: CreativeProfileInput['kind']) {
    const drawers = forumBotMixDrawers(kind)
    const others = view.value?.crafts.filter((row) => row.kind !== kind) ?? []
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
    crafts,
    loading,
    saving,
    error,
    notice,
    there,
    brought,
    threadId,
    clear,
    show,
    toggle,
    save,
    share,
    bring,
    bringThis,
    remove,
    loadThere,
    surprise,
  }
})
