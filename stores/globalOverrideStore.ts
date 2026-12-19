import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import type { HabitatHealth } from '@/utils/commandCenterHabitats'
import {
  OVERRIDE_CLIENT_HEADER,
  OVERRIDE_SETTINGS,
  effectiveSettings,
  nextPollDelay,
  overrideIncludesClient,
  parsePublicOverride,
  validClientId,
  validClock,
  type ActiveOverride,
  type OverrideDeliveryReport,
  type OverridePreset,
  type PersonalSettings,
  type PublicOverride,
} from '@/utils/globalOverride'

export type OverridePresetRow = OverridePreset & {
  id: number
  revision: number
  updatedAt: string
}

export type OverrideAuditRow = {
  id: number
  operation: 'apply' | 'restore'
  actorId: number
  presetId: number | null
  previousRevision: number
  revision: number
  expired: boolean
  createdAt: string
}

export type OverrideReceipt = {
  auditId: number
  operation: 'apply' | 'restore'
  previousRevision: number
  revision: number
  at: string
  expired: boolean
}

export type OverrideAdminView = {
  canManage: boolean
  serverTime: number
  revision: number
  active: ActiveOverride | null
  lapsed: ActiveOverride | null
  presets: OverridePresetRow[]
  audit: OverrideAuditRow[]
  delivery: OverrideDeliveryReport
}

export type OverrideTarget =
  { presetId: number; presetRevision: number } | { preset: OverridePreset }

export type OverridePreview = {
  preset: OverridePreset
  expiresAt: number
  turnsOn: (keyof typeof OVERRIDE_SETTINGS)[]
  blockedByActive: boolean
  current: ActiveOverride | null
  presetId: number | null
  revision: number
  serverTime: number
}

const REQUEST = { cache: 'no-store', redirect: 'error' } as const
const SESSION_KEYS = {
  client: 'kr-override-client',
  started: 'kr-override-session-start',
  dismissed: 'kr-override-dismissed',
} as const
const NO_SETTINGS: PersonalSettings = {
  reduceMotion: false,
  muteAudio: false,
  pauseScreenEffects: false,
}

function readSession(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

function writeSession(key: string, value: string) {
  try {
    window.sessionStorage.setItem(key, value)
  } catch {
    return
  }
}

function sessionClientId(): string {
  if (typeof window === 'undefined') return ''
  const saved = readSession(SESSION_KEYS.client)
  if (validClientId(saved)) return saved
  const created =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`
  writeSession(SESSION_KEYS.client, created)
  return created
}

function sessionStartedAt(): number {
  const now = Date.now()
  if (typeof window === 'undefined') return now
  const saved = Number(readSession(SESSION_KEYS.started))
  if (validClock(saved) && saved <= now) return saved
  writeSession(SESSION_KEYS.started, String(now))
  return now
}

export const useGlobalOverrideStore = defineStore('globalOverride', () => {
  const user = useUserStore()
  const clientStartedAt = sessionStartedAt()
  const clientId = sessionClientId()
  const snapshot = ref<PublicOverride | null>(null)
  const clockOffset = ref(0)
  const now = ref(Date.now())
  const admin = ref<OverrideAdminView | null>(null)
  const loading = ref(false)
  const busy = ref(false)
  const error = ref('')
  const lastReceipt = ref<OverrideReceipt | null>(null)
  const syncing = ref(false)
  const lastSyncedAt = ref<number | null>(null)
  const acknowledgedRevision = ref<number | null>(null)
  const dismissedRevision = ref<number | null>(
    typeof window === 'undefined'
      ? null
      : Number(readSession(SESSION_KEYS.dismissed)) || null,
  )
  let epoch = 0
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let expiryTimer: ReturnType<typeof setTimeout> | null = null
  let failures = 0
  let acking = false

  const serverNow = computed(() => now.value + clockOffset.value)
  const active = computed(() => {
    const entry = snapshot.value?.active ?? null
    return entry && serverNow.value < entry.expiresAt ? entry : null
  })
  const included = computed(() =>
    overrideIncludesClient(active.value, clientStartedAt + clockOffset.value),
  )
  const settingLabels = computed(() =>
    active.value
      ? (
          Object.keys(
            active.value.settings,
          ) as (keyof typeof OVERRIDE_SETTINGS)[]
        ).map((key) => OVERRIDE_SETTINGS[key].label)
      : [],
  )
  const revision = computed(() => snapshot.value?.revision ?? null)
  const imposed = computed(() =>
    effectiveSettings(NO_SETTINGS, active.value, included.value),
  )
  const notice = computed(() =>
    active.value &&
    included.value &&
    dismissedRevision.value !== snapshot.value?.revision
      ? active.value
      : null,
  )
  const health = computed<HabitatHealth>(() => {
    if (error.value && !admin.value) return 'error'
    if (!admin.value) return 'unknown'
    return active.value ? 'live' : 'empty'
  })

  function tick() {
    now.value = Date.now()
  }

  function effective(personal: PersonalSettings): PersonalSettings {
    tick()
    return effectiveSettings(personal, active.value, included.value)
  }

  function scheduleExpiry() {
    if (expiryTimer) clearTimeout(expiryTimer)
    expiryTimer = null
    const entry = snapshot.value?.active
    if (!entry || typeof window === 'undefined') return
    const wait = entry.expiresAt - serverNow.value
    if (wait <= 0) return
    expiryTimer = setTimeout(
      () => {
        expiryTimer = null
        tick()
        scheduleExpiry()
      },
      Math.min(wait + 250, 2_147_000_000),
    )
  }

  function accept(value: unknown) {
    const parsed = parsePublicOverride(value)
    if (!parsed) return false
    if (snapshot.value && parsed.revision < snapshot.value.revision) return true
    snapshot.value = parsed
    clockOffset.value = parsed.serverTime - Date.now()
    tick()
    scheduleExpiry()
    return true
  }

  async function refreshActive() {
    const res = await performFetch<PublicOverride>(
      '/api/serendipity/overrides/active',
      {
        method: 'GET',
        headers: clientId ? { [OVERRIDE_CLIENT_HEADER]: clientId } : {},
        ...REQUEST,
      },
      1,
      10_000,
    )
    const ok = res.success && accept(res.data)
    if (ok) {
      lastSyncedAt.value = Date.now()
      if (error.value === 'Site override status unavailable.') error.value = ''
    } else error.value = 'Site override status unavailable.'
    return ok
  }

  async function acknowledge() {
    const current = snapshot.value
    if (!current || !clientId || acking) return
    if (acknowledgedRevision.value === current.revision) return
    acking = true
    try {
      const res = await performFetch<{ revision: number }>(
        '/api/serendipity/overrides/ack',
        {
          method: 'POST',
          body: JSON.stringify({
            clientId,
            revision: current.revision,
            affected: included.value && active.value !== null,
          }),
          ...REQUEST,
        },
        1,
        10_000,
      )
      if (res.success) acknowledgedRevision.value = current.revision
      else if (res.status === 409) void syncNow()
    } finally {
      acking = false
    }
  }

  function hidden() {
    return typeof document !== 'undefined' && document.hidden
  }

  function schedulePoll() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
    if (!syncing.value) return
    pollTimer = setTimeout(
      () => void syncNow(),
      nextPollDelay(failures, hidden()),
    )
  }

  let inFlight: Promise<boolean> | null = null
  async function syncNow() {
    if (!syncing.value) return false
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      schedulePoll()
      return false
    }
    if (!inFlight)
      inFlight = refreshActive().finally(() => {
        inFlight = null
      })
    const ok = await inFlight
    failures = ok ? 0 : failures + 1
    schedulePoll()
    return ok
  }

  let lastWake = 0
  function wake() {
    if (hidden()) return schedulePoll()
    const at = Date.now()
    if (at - lastWake < 5_000) return
    lastWake = at
    void syncNow()
  }

  function startSync() {
    if (syncing.value || typeof window === 'undefined') return
    syncing.value = true
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    window.addEventListener('focus', wake)
    void syncNow()
  }

  function stopSync() {
    syncing.value = false
    if (pollTimer) clearTimeout(pollTimer)
    if (expiryTimer) clearTimeout(expiryTimer)
    pollTimer = null
    expiryTimer = null
    if (typeof window === 'undefined') return
    document.removeEventListener('visibilitychange', wake)
    window.removeEventListener('online', wake)
    window.removeEventListener('focus', wake)
  }

  function dismissNotice() {
    const current = snapshot.value?.revision
    if (current === undefined) return
    dismissedRevision.value = current
    writeSession(SESSION_KEYS.dismissed, String(current))
  }

  function scope() {
    const owner = user.userId
    const revision = epoch
    return () =>
      user.isAdmin &&
      owner !== null &&
      user.userId === owner &&
      epoch === revision
  }

  function clearAdmin() {
    epoch++
    admin.value = null
    lastReceipt.value = null
    error.value = ''
    loading.value = false
    busy.value = false
  }

  async function refresh() {
    if (!user.isAdmin || loading.value) return
    const current = scope()
    loading.value = true
    try {
      const [res] = await Promise.all([
        performFetch<OverrideAdminView>(
          '/api/serendipity/overrides',
          { method: 'GET', ...REQUEST },
          1,
          15_000,
        ),
        refreshActive(),
      ])
      if (!current()) return
      if (!res.success || !res.data) throw Error('Unavailable')
      admin.value = res.data
      error.value = ''
    } catch {
      if (current()) error.value = 'God Button status unavailable.'
    } finally {
      if (current()) {
        loading.value = false
        tick()
      }
    }
  }

  async function mutate<T>(
    path: string,
    body: Record<string, unknown>,
  ): Promise<T | null> {
    if (!user.isAdmin || busy.value) return null
    const current = scope()
    busy.value = true
    try {
      const res = await performFetch<T>(
        path,
        { method: 'POST', body: JSON.stringify(body), ...REQUEST },
        1,
        15_000,
      )
      if (!current()) return null
      if (!res.success || !res.data) {
        error.value = res.message || 'Request not confirmed.'
        return null
      }
      error.value = ''
      return res.data
    } finally {
      if (current()) busy.value = false
    }
  }

  async function preview(target: OverrideTarget) {
    return mutate<OverridePreview>('/api/serendipity/overrides/preview', target)
  }

  async function settle(
    data: { receipt: OverrideReceipt; override: PublicOverride } | null,
  ) {
    if (!data) return null
    lastReceipt.value = data.receipt
    accept(data.override)
    await refresh()
    return data.receipt
  }

  async function apply(
    target: OverrideTarget,
    expectedRevision: number,
    confirmed: boolean,
  ) {
    return settle(
      await mutate('/api/serendipity/overrides/apply', {
        ...target,
        expectedRevision,
        confirmed,
      }),
    )
  }

  async function restore(expectedRevision: number, confirmed: boolean) {
    return settle(
      await mutate('/api/serendipity/overrides/restore', {
        expectedRevision,
        confirmed,
      }),
    )
  }

  async function savePreset(input: {
    id?: number
    expectedRevision?: number
    retire?: boolean
    preset?: OverridePreset
  }) {
    const data = await mutate<{
      retired: boolean
      preset: OverridePresetRow | null
    }>('/api/serendipity/overrides/presets', input)
    if (data) await refresh()
    return data
  }

  return {
    clientStartedAt,
    clientId,
    snapshot,
    revision,
    active,
    included,
    imposed,
    notice,
    syncing,
    lastSyncedAt,
    acknowledgedRevision,
    settingLabels,
    serverNow,
    clockOffset,
    admin,
    loading,
    busy,
    error,
    lastReceipt,
    health,
    tick,
    effective,
    accept,
    refreshActive,
    acknowledge,
    syncNow,
    startSync,
    stopSync,
    dismissNotice,
    refresh,
    clearAdmin,
    preview,
    apply,
    restore,
    savePreset,
  }
})
