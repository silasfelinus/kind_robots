// /stores/startupManagerStore.ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { resolveArtImageSource } from '@/utils/artImageSource'
import { GAME_EXPERIENCES } from '@/utils/gameExperience/registry'
import { useLoadStore } from '@/stores/loadStore'
import {
  DEFAULT_DECK_KEY,
  type LoadingMessageView,
  type ScreenFxSettingView,
  type StartupLoopPitch,
  type StartupLoopRequestView,
  type StartupLoopStatus,
  type StartupLoopView,
  type StartupManagerSnapshot,
} from '@/utils/startupManager'

export type StartupManagerView = 'loops' | 'messages' | 'screensavers'

export const STARTUP_MANAGER_VIEWS: readonly StartupManagerView[] = [
  'loops',
  'messages',
  'screensavers',
]

export interface StartupGameSummary {
  key: string
  title: string
  approved: number
  pending: number
  rendering: number
  openRequests: number
  customDeck: boolean
}

export interface DeckDraftMessage {
  text: string
  enabled: boolean
}

export interface StartupLoopSyncSummary {
  games: number
  ledgers: number
  created: number
  updated: number
  rendering: number
  errors: string[]
}

export type LoopPatch = Partial<{
  status: StartupLoopStatus
  comment: string | null
  src: string | null
  durationMs: number
}>

export const useStartupManagerStore = defineStore('startupManagerStore', () => {
  const loops = ref<StartupLoopView[]>([])
  const requests = ref<StartupLoopRequestView[]>([])
  const messages = ref<LoadingMessageView[]>([])
  const screenFx = ref<ScreenFxSettingView[]>([])
  const loaded = ref(false)
  const loading = ref(false)
  const syncing = ref(false)
  const saving = ref(false)
  const pitching = ref(false)
  const pitches = ref<StartupLoopPitch[]>([])
  const error = ref<string | null>(null)
  const notice = ref<string | null>(null)
  const lastSync = ref<StartupLoopSyncSummary | null>(null)
  const selectedGameKey = ref<string>(GAME_EXPERIENCES[0]?.key ?? '')
  const selectedDeckKey = ref<string>(DEFAULT_DECK_KEY)
  const previews = ref<Record<number, string>>({})
  const previewFailures = ref<Record<number, true>>({})

  const games = computed<StartupGameSummary[]>(() =>
    GAME_EXPERIENCES.map((game) => {
      const pool = loops.value.filter((loop) => loop.gameKey === game.key)
      return {
        key: game.key,
        title: game.title,
        approved: pool.filter((loop) => loop.status === 'APPROVED').length,
        pending: pool.filter(
          (loop) =>
            loop.status === 'PENDING' &&
            Boolean(loop.clipAbImageId && loop.clipBaImageId),
        ).length,
        rendering: pool.filter(
          (loop) =>
            loop.status !== 'RETIRED' &&
            !(loop.clipAbImageId && loop.clipBaImageId) &&
            !loop.src,
        ).length,
        openRequests: requests.value.filter(
          (request) =>
            request.gameKey === game.key && request.status === 'OPEN',
        ).length,
        customDeck: messages.value.some(
          (message) => message.gameKey === game.key,
        ),
      }
    }),
  )

  const selectedGame = computed(
    () =>
      games.value.find((game) => game.key === selectedGameKey.value) ?? null,
  )

  const selectedLoops = computed(() =>
    loops.value
      .filter((loop) => loop.gameKey === selectedGameKey.value)
      .sort((left, right) => statusRank(left) - statusRank(right)),
  )

  const selectedRequests = computed(() =>
    requests.value.filter(
      (request) => request.gameKey === selectedGameKey.value,
    ),
  )

  const settingsByEffect = computed(
    () => new Map(screenFx.value.map((setting) => [setting.effectId, setting])),
  )

  function statusRank(loop: StartupLoopView): number {
    if (loop.status === 'APPROVED') return 0
    if (loop.status === 'PENDING') return loop.clipAbImageId ? 1 : 2
    return 3
  }

  function applySnapshot(snapshot: StartupManagerSnapshot): void {
    loops.value = snapshot.loops
    requests.value = snapshot.requests
    messages.value = snapshot.messages
    screenFx.value = snapshot.screenFx
    loaded.value = true
  }

  async function fetchSnapshot(): Promise<boolean> {
    loading.value = true
    error.value = null
    try {
      const response = await performFetch<StartupManagerSnapshot>(
        '/api/startup/manager',
      )
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not load startup settings.'
        return false
      }
      applySnapshot(response.data)
      return true
    } finally {
      loading.value = false
    }
  }

  async function syncLoops(quiet = false): Promise<boolean> {
    if (syncing.value) return false
    syncing.value = true
    if (!quiet) error.value = null
    try {
      const response = await performFetch<{
        sync: StartupLoopSyncSummary
        snapshot: StartupManagerSnapshot
      }>('/api/startup/loops/sync', { method: 'POST' }, 1, 120_000)
      if (!response.success || !response.data) {
        if (!quiet) error.value = response.message || 'Sync failed.'
        return false
      }
      applySnapshot(response.data.snapshot)
      lastSync.value = response.data.sync
      if (!quiet) {
        notice.value = `Read ${response.data.sync.ledgers} ledgers: ${response.data.sync.created} new loops, ${response.data.sync.rendering} still rendering.`
      }
      return true
    } finally {
      syncing.value = false
    }
  }

  async function updateLoop(id: number, patch: LoopPatch): Promise<boolean> {
    saving.value = true
    error.value = null
    try {
      const response = await performFetch<StartupLoopView>(
        `/api/startup/loops/${id}`,
        { method: 'PATCH', body: JSON.stringify(patch) },
      )
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not save the loop.'
        return false
      }
      const updated = response.data
      loops.value = loops.value.map((loop) =>
        loop.id === updated.id ? updated : loop,
      )
      return true
    } finally {
      saving.value = false
    }
  }

  async function requestLoop(gameKey: string, note: string): Promise<boolean> {
    saving.value = true
    error.value = null
    try {
      const response = await performFetch<{
        request: StartupLoopRequestView
        agentQueued: boolean
      }>('/api/startup/requests', {
        method: 'POST',
        body: JSON.stringify({ gameKey, note }),
      })
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not save the request.'
        return false
      }
      requests.value = [response.data.request, ...requests.value]
      notice.value = response.data.agentQueued
        ? 'Request saved and sent to the art agents.'
        : 'Request saved here, but it could not be sent to the art agents.'
      return true
    } finally {
      saving.value = false
    }
  }

  async function pitchLoops(gameKey: string): Promise<void> {
    pitching.value = true
    pitches.value = []
    error.value = null
    try {
      const response = await performFetch<{ pitches: StartupLoopPitch[] }>(
        '/api/startup/pitches',
        { method: 'POST', body: JSON.stringify({ gameKey }) },
        1,
        60_000,
      )
      if (gameKey !== selectedGameKey.value) return
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not pitch loops.'
        return
      }
      pitches.value = response.data.pitches
    } finally {
      pitching.value = false
    }
  }

  async function updateRequest(id: number, status: string): Promise<boolean> {
    const response = await performFetch<StartupLoopRequestView>(
      `/api/startup/requests/${id}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
    )
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not update the request.'
      return false
    }
    const updated = response.data
    requests.value = requests.value.map((request) =>
      request.id === updated.id ? updated : request,
    )
    return true
  }

  function savedDeck(gameKey: string): LoadingMessageView[] {
    return messages.value.filter((message) => message.gameKey === gameKey)
  }

  function hasCustomDeck(gameKey: string): boolean {
    return savedDeck(gameKey).length > 0
  }

  function codeDeck(gameKey: string): string[] {
    if (gameKey === DEFAULT_DECK_KEY) return [...useLoadStore().loadMessages]
    return [
      ...(GAME_EXPERIENCES.find((game) => game.key === gameKey)?.loading
        .messages ?? []),
    ]
  }

  function deckDraft(gameKey: string): DeckDraftMessage[] {
    const saved = savedDeck(gameKey)
    return saved.length
      ? saved.map((message) => ({
          text: message.text,
          enabled: message.enabled,
        }))
      : codeDeck(gameKey).map((text) => ({ text, enabled: true }))
  }

  async function saveDeck(
    gameKey: string,
    draft: DeckDraftMessage[] | null,
  ): Promise<boolean> {
    saving.value = true
    error.value = null
    try {
      const response = await performFetch<{
        gameKey: string
        messages: LoadingMessageView[]
      }>('/api/startup/messages', {
        method: 'PUT',
        body: JSON.stringify({ gameKey, messages: draft }),
      })
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not save the deck.'
        return false
      }
      messages.value = [
        ...messages.value.filter((message) => message.gameKey !== gameKey),
        ...response.data.messages,
      ]
      notice.value = draft
        ? 'Deck saved. New visits use it within a minute.'
        : 'Deck reset to its written default.'
      return true
    } finally {
      saving.value = false
    }
  }

  function screenFxSetting(effectId: string): ScreenFxSettingView | null {
    return settingsByEffect.value.get(effectId) ?? null
  }

  function startupEnabled(effectId: string): boolean {
    return screenFxSetting(effectId)?.startupEnabled !== false
  }

  async function saveScreenFx(
    effectId: string,
    patch: { startupEnabled?: boolean; comment?: string | null },
  ): Promise<boolean> {
    saving.value = true
    error.value = null
    try {
      const response = await performFetch<ScreenFxSettingView>(
        `/api/startup/screen-fx/${encodeURIComponent(effectId)}`,
        { method: 'PUT', body: JSON.stringify(patch) },
      )
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not save the screensaver.'
        return false
      }
      const updated = response.data
      screenFx.value = [
        ...screenFx.value.filter(
          (setting) => setting.effectId !== updated.effectId,
        ),
        updated,
      ]
      return true
    } finally {
      saving.value = false
    }
  }

  async function loadPreview(imageId: number | null): Promise<void> {
    if (!imageId || previews.value[imageId] || previewFailures.value[imageId]) {
      return
    }
    const response = await performFetch<
      Parameters<typeof resolveArtImageSource>[0]
    >(
      `/api/art/image/${imageId}?includeImageData=true&showMature=true`,
      {},
      1,
      30_000,
    )
    const src =
      response.success && response.data
        ? resolveArtImageSource(response.data).src
        : ''
    if (src) previews.value = { ...previews.value, [imageId]: src }
    else previewFailures.value = { ...previewFailures.value, [imageId]: true }
  }

  function selectGame(key: string): void {
    if (key !== selectedGameKey.value) pitches.value = []
    selectedGameKey.value = key
  }

  function selectDeck(key: string): void {
    selectedDeckKey.value = key
  }

  function clearNotice(): void {
    notice.value = null
    error.value = null
  }

  return {
    loops,
    requests,
    messages,
    screenFx,
    loaded,
    loading,
    syncing,
    saving,
    pitching,
    pitches,
    error,
    notice,
    lastSync,
    selectedGameKey,
    selectedDeckKey,
    previews,
    previewFailures,
    games,
    selectedGame,
    selectedLoops,
    selectedRequests,
    fetchSnapshot,
    syncLoops,
    updateLoop,
    requestLoop,
    pitchLoops,
    updateRequest,
    hasCustomDeck,
    codeDeck,
    deckDraft,
    saveDeck,
    screenFxSetting,
    startupEnabled,
    saveScreenFx,
    loadPreview,
    selectGame,
    selectDeck,
    clearNotice,
  }
})
