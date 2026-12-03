import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { performFetch } from '~/stores/utils'
import {
  SF_NPC_DECK,
  sfDrawHand,
  type SfNpc,
  type SfRoleId,
} from '~/utils/superfamous/deck'
import {
  parseSfSettings,
  SF_DEFAULT_SETTINGS,
  type SfScreen,
  type SfSettings,
} from '~/utils/superfamous/frontEnd'
import type { SfReviewKind } from '~/utils/superfamous/review'
import type { SignaturePowerId } from '~/utils/cometAcademy/specialPowers'

export const SF_SETTINGS_KEY = 'kr-superfamous-settings-v1'

interface ReviewDraft {
  note: string
  submitting: boolean
  error: string
  receipt: number | null
}

export const useSuperfamousStore = defineStore('superfamous', () => {
  const screen = ref<SfScreen>('title')
  const settings = reactive<SfSettings>({ ...SF_DEFAULT_SETTINGS })
  const storageWarning = ref('')
  const loaded = ref(false)

  const search = ref('')
  const selected = ref<SignaturePowerId>(SF_NPC_DECK[0]!.signature)
  const role = ref<SfRoleId>('sidekick')
  const drawSeed = ref(1)
  const drafts = reactive<Record<string, ReviewDraft>>({})

  const selectedNpc = computed<SfNpc>(
    () =>
      SF_NPC_DECK.find((npc) => npc.signature === selected.value) ??
      SF_NPC_DECK[0]!,
  )
  const filteredDeck = computed(() => {
    const term = search.value.trim().toLowerCase()
    if (!term) return SF_NPC_DECK
    return SF_NPC_DECK.filter((npc) =>
      [npc.alias, npc.villainAlias, npc.realName, npc.power, npc.attribute]
        .join(' ')
        .toLowerCase()
        .includes(term),
    )
  })
  const drawnHand = computed(() => sfDrawHand(drawSeed.value))

  function load() {
    if (loaded.value || !import.meta.client) return
    loaded.value = true
    try {
      Object.assign(
        settings,
        parseSfSettings(localStorage.getItem(SF_SETTINGS_KEY)),
      )
    } catch {
      storageWarning.value =
        'Device storage unavailable. Settings last only for this visit.'
    }
  }

  function saveSettings(patch: Partial<SfSettings>) {
    Object.assign(settings, patch)
    if (!import.meta.client) return
    try {
      localStorage.setItem(SF_SETTINGS_KEY, JSON.stringify(settings))
      storageWarning.value = ''
    } catch {
      storageWarning.value = 'Could not save settings to this device.'
    }
  }

  function resetSettings() {
    saveSettings({ ...SF_DEFAULT_SETTINGS })
  }

  function open(next: SfScreen) {
    screen.value = next
  }

  function select(signature: SignaturePowerId) {
    selected.value = signature
  }

  function drawAgain() {
    drawSeed.value += 1
  }

  function draftKey(
    kind: SfReviewKind,
    signature: string | null,
    roleId: string | null,
  ) {
    return [kind, signature ?? 'general', roleId ?? 'general'].join(':')
  }

  function draft(
    kind: SfReviewKind,
    signature: string | null,
    roleId: string | null,
    initial = '',
  ): ReviewDraft {
    const key = draftKey(kind, signature, roleId)
    drafts[key] ??= {
      note: initial,
      submitting: false,
      error: '',
      receipt: null,
    }
    return drafts[key]!
  }

  async function submitReview(
    kind: SfReviewKind,
    signature: string | null,
    roleId: string | null,
  ) {
    const entry = draft(kind, signature, roleId)
    if (entry.submitting || !entry.note.trim()) return
    entry.submitting = true
    entry.error = ''
    entry.receipt = null
    try {
      const result = await performFetch<{ id: number }>(
        '/api/superfamous/admin-review',
        {
          method: 'POST',
          body: JSON.stringify({
            kind,
            signature,
            role: roleId,
            note: entry.note.trim(),
          }),
        },
      )
      if (!result.success || !result.data?.id) {
        entry.error = result.message || 'Could not send the note.'
        return
      }
      entry.receipt = result.data.id
    } finally {
      entry.submitting = false
    }
  }

  return {
    screen,
    settings,
    storageWarning,
    search,
    selected,
    role,
    selectedNpc,
    filteredDeck,
    drawnHand,
    load,
    saveSettings,
    resetSettings,
    open,
    select,
    drawAgain,
    draft,
    submitReview,
  }
})
