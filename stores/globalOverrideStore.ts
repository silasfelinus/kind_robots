import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import type { HabitatHealth } from '@/utils/commandCenterHabitats'
import {
  OVERRIDE_SETTINGS,
  effectiveSettings,
  overrideIncludesClient,
  parsePublicOverride,
  type ActiveOverride,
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

export const useGlobalOverrideStore = defineStore('globalOverride', () => {
  const user = useUserStore()
  const clientStartedAt = Date.now()
  const snapshot = ref<PublicOverride | null>(null)
  const clockOffset = ref(0)
  const now = ref(Date.now())
  const admin = ref<OverrideAdminView | null>(null)
  const loading = ref(false)
  const busy = ref(false)
  const error = ref('')
  const lastReceipt = ref<OverrideReceipt | null>(null)
  let epoch = 0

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

  function accept(value: unknown) {
    const parsed = parsePublicOverride(value)
    if (!parsed) return false
    if (snapshot.value && parsed.revision < snapshot.value.revision) return true
    snapshot.value = parsed
    clockOffset.value = parsed.serverTime - Date.now()
    tick()
    return true
  }

  async function refreshActive() {
    const res = await performFetch<PublicOverride>(
      '/api/serendipity/overrides/active',
      { method: 'GET', ...REQUEST },
      1,
      10_000,
    )
    if (!res.success || !accept(res.data))
      error.value = 'Site override status unavailable.'
    return res.success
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
    snapshot,
    active,
    included,
    settingLabels,
    serverNow,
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
    refresh,
    clearAdmin,
    preview,
    apply,
    restore,
    savePreset,
  }
})
