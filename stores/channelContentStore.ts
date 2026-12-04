// /stores/channelContentStore.ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  filterChannelsByRole,
  resolveChannelLocation,
  resolveChannels,
  type ChannelContentItem,
  type ChannelLocationInput,
  type ResolvedChannelLocation,
} from '@/stores/helpers/channelContent'
import {
  filterChannelsByPermission,
  navigationPermissions,
  accessContextRoles,
  type NavigationAccessContext,
} from '@/stores/helpers/navigationAccess'
import { useUserStore } from '@/stores/userStore'
import { isSuperkateServicesViewer } from '@/stores/helpers/superkateNavigation'
import { handleError, performFetch } from '@/stores/utils'
import { curatedNavigationImage } from '@/utils/adverts/navigationHero'

const channelTabsStorageKey = 'channelTabs'
const isClient = typeof window !== 'undefined'

function readStoredTabs(): Record<string, string> {
  if (!isClient) return {}

  try {
    const raw = localStorage.getItem(channelTabsStorageKey)
    if (!raw) return {}

    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
      return {}

    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([key, value]) => key.trim() && typeof value === 'string',
      ),
    ) as Record<string, string>
  } catch {
    return {}
  }
}

function routePath(value?: string | null): string {
  const raw = String(value ?? '')
    .split(/[?#]/)[0]
    ?.trim()

  if (!raw) return '/'
  if (raw === '/') return raw

  const prefixed = raw.startsWith('/') ? raw : `/${raw}`
  return prefixed.replace(/\/+$/, '')
}

export const useChannelContentStore = defineStore('channelContentStore', () => {
  const items = ref<ChannelContentItem[]>([])
  const activeTabs = ref<Record<string, string>>({})
  const activeTabsHydrated = ref(false)
  const initialized = ref(false)
  const loading = ref(false)
  const lastError = ref<string | null>(null)
  const initializePromise = ref<Promise<void> | null>(null)
  const publicHeroSelections = ref<Record<string, number>>({})
  let publicHeroesLoaded = false
  let publicHeroesPromise: Promise<void> | null = null

  const userStore = useUserStore()

  // Navigation uses the PUBLIC endpoint, not Advert Studio's admin selections.
  // Newly rendered/private art is never exposed just because its job is DONE.
  async function loadPublicNavigationArt(force = false): Promise<void> {
    if (publicHeroesPromise) return publicHeroesPromise
    if (publicHeroesLoaded && !force) return

    publicHeroesPromise = (async () => {
      try {
        const response = await performFetch<{
          slots: Array<{ slotKey: string; artImageId: number }>
        }>('/api/adverts/public-art')
        if (!response.success || !response.data) return

        publicHeroSelections.value = Object.fromEntries(
          response.data.slots
            .filter(
              (slot) =>
                slot.slotKey.startsWith('adverts/') &&
                Number.isSafeInteger(slot.artImageId) &&
                slot.artImageId > 0,
            )
            .map((slot) => [slot.slotKey, slot.artImageId]),
        )
        publicHeroesLoaded = true
      } catch (error) {
        handleError(error, 'loading public navigation artwork')
      } finally {
        publicHeroesPromise = null
      }
    })()
    return publicHeroesPromise
  }

  const channels = computed(() => resolveChannels(items.value))
  const accessContext = computed<NavigationAccessContext>(() => {
    const isAdmin = userStore.isAdmin

    return {
      // `role` stays scalar for display and for permissionAllows, which has its
      // own isAdmin escape hatch. The ADMIN coercion is kept so an admin whose
      // PRIMARY role is CHILD or FAMILY still labels as ADMIN here; `roles`
      // below is what actually drives channel visibility.
      role: isAdmin ? 'ADMIN' : userStore.role,
      roles: userStore.roles,
      permissions: navigationPermissions({
        isLoggedIn: userStore.isLoggedIn,
        isMember: userStore.isMember,
        isFamily: userStore.isFamily,
        showMature: userStore.showMature,
        isAdmin,
        isAdult: !userStore.isMaturityRestricted,
      }),
      isAdmin,
    }
  })
  const visibleChannels = computed(() => {
    const roleFiltered = filterChannelsByRole(
      channels.value,
      accessContextRoles(accessContext.value),
    )
    const permissionFiltered = filterChannelsByPermission(
      roleFiltered,
      accessContext.value,
    )
    const isSuperkate = isSuperkateServicesViewer(
      userStore.user,
      userStore.isAdmin,
    )

    return permissionFiltered
      .map((channel) => ({
        ...channel,
        tabs: channel.tabs
          .filter((tab) => {
            if (
              channel.channelKey === 'home' &&
              tab.tabKey === 'registration'
            ) {
              return !userStore.isLoggedIn
            }

            if (
              channel.channelKey === 'projects' &&
              (tab.tabKey === 'stylist' || tab.tabKey === 'k8-wildlife')
            ) {
              return isSuperkate
            }

            if (tab.tabKey === 'abode-desk') return isSuperkate

            return true
          })
          .map((tab) => ({
            ...tab,
            image: curatedNavigationImage(tab, publicHeroSelections.value),
          })),
      }))
      .filter((channel) => channel.tabs.length > 0)
  })

  // Home remains in the route, tutorial and permissions graph, but it is no
  // longer a selectable workspace channel. Personal destinations live in the
  // account hub; '/' is the site's public directory / admin dashboard.
  const navigationChannels = computed(() =>
    visibleChannels.value.filter((channel) => channel.channelKey !== 'home'),
  )

  function syncActiveTabs(): void {
    if (!isClient) return

    try {
      localStorage.setItem(
        channelTabsStorageKey,
        JSON.stringify(activeTabs.value),
      )
    } catch {}
  }

  function hydrateActiveTabs(force = false): void {
    if (activeTabsHydrated.value && !force) return

    activeTabs.value = readStoredTabs()
    activeTabsHydrated.value = true
  }

  function normalizeActiveTabs(): void {
    const normalized: Record<string, string> = {}

    for (const channel of channels.value) {
      const stored = activeTabs.value[channel.channelKey]
      const active = channel.tabs.some((tab) => tab.tabKey === stored)
        ? stored
        : channel.defaultTab

      if (active) normalized[channel.channelKey] = active
    }

    activeTabs.value = normalized
    syncActiveTabs()
  }

  async function initialize(force = false): Promise<void> {
    hydrateActiveTabs(force)
    if (import.meta.client) void loadPublicNavigationArt()

    if (initializePromise.value && !force) return initializePromise.value
    if (initialized.value && !force) {
      normalizeActiveTabs()
      return
    }

    initializePromise.value = (async () => {
      loading.value = true
      lastError.value = null

      try {
        const content = await queryCollection('channels').all()

        items.value = [
          ...(content as unknown as ChannelContentItem[]).filter(
            (item) =>
              item.contentType === 'channel' || item.contentType === 'tab',
          ),
        ]
        normalizeActiveTabs()
        initialized.value = true
      } catch (error) {
        handleError(error, 'loading channel content')
        lastError.value =
          error instanceof Error
            ? error.message
            : 'Failed to load channel content'
        initialized.value = false
      } finally {
        loading.value = false
        initializePromise.value = null
      }
    })()

    return initializePromise.value
  }

  function getChannel(channelKey: string) {
    const normalized = channelKey.trim()
    if (!normalized) return null

    const direct = visibleChannels.value.find(
      (channel) =>
        channel.channelKey === normalized ||
        channel.dashboardKey === normalized,
    )
    if (direct) return direct

    const tabMatches = visibleChannels.value.filter((channel) =>
      channel.tabs.some((tab) => tab.dashboardKey === normalized),
    )

    if (tabMatches.length <= 1) return tabMatches[0] ?? null

    return (
      tabMatches.find((channel) =>
        channel.tabs.some(
          (tab) =>
            tab.dashboardKey === normalized && tab.route === `/${normalized}`,
        ),
      ) ??
      tabMatches[0] ??
      null
    )
  }

  function getTab(channelKey: string, tabKey: string) {
    const channel = getChannel(channelKey)
    if (!channel) return null

    const normalized = tabKey.trim()

    return (
      channel.tabs.find(
        (tab) => tab.tabKey === normalized || tab.dashboardTab === normalized,
      ) ?? null
    )
  }

  function getActiveTab(channelKey: string): string {
    const channel = getChannel(channelKey)
    if (!channel) return ''

    const stored = activeTabs.value[channel.channelKey]

    return channel.tabs.some((tab) => tab.tabKey === stored)
      ? (stored ?? channel.defaultTab)
      : channel.defaultTab
  }

  function setActiveTab(channelKey: string, tabKey: string): string {
    const channel = getChannel(channelKey)
    if (!channel) return ''

    const tab = getTab(channel.channelKey, tabKey)
    const resolved = tab?.tabKey || channel.defaultTab

    if (!resolved) return ''
    if (activeTabs.value[channel.channelKey] === resolved) return resolved

    activeTabs.value = {
      ...activeTabs.value,
      [channel.channelKey]: resolved,
    }
    syncActiveTabs()

    return resolved
  }

  function resolveLocation(
    input: ChannelLocationInput,
  ): ResolvedChannelLocation | null {
    return resolveChannelLocation(visibleChannels.value, input)
  }

  function resolveActiveLocation(
    input: ChannelLocationInput,
  ): ResolvedChannelLocation | null {
    const location = resolveLocation(input)
    if (!location) return null

    const path = routePath(input.path)
    const routeTabs = location.channel.tabs.filter((tab) => tab.route === path)

    if (routeTabs.length <= 1) return location

    const activeTabKey = getActiveTab(location.channel.channelKey)
    const activeTab = routeTabs.find((tab) => tab.tabKey === activeTabKey)

    return activeTab
      ? {
          channel: location.channel,
          tab: activeTab,
        }
      : location
  }

  function activateLocation(
    input: ChannelLocationInput,
  ): ResolvedChannelLocation | null {
    const location = resolveActiveLocation(input)

    if (location?.tab) {
      setActiveTab(location.channel.channelKey, location.tab.tabKey)
    }

    return location
  }

  function reset(): void {
    items.value = []
    activeTabs.value = {}
    activeTabsHydrated.value = false
    initialized.value = false
    loading.value = false
    lastError.value = null
    initializePromise.value = null
    publicHeroSelections.value = {}
    publicHeroesLoaded = false
    publicHeroesPromise = null
  }

  return {
    items,
    channels,
    visibleChannels,
    navigationChannels,
    accessContext,
    activeTabs,
    activeTabsHydrated,
    initialized,
    loading,
    lastError,
    /*
     * Promise refs are deliberately NOT returned. In a Pinia setup store a
     * returned ref becomes state, Nuxt serializes state into the SSR payload
     * with devalue, and devalue cannot stringify a Promise -- which returned
     * 500 on every page of the site. They stay private; re-entrancy is
     * unaffected because the functions return the promise VALUE to callers.
     * Guarded by utils/scripts/verifyNoPromiseInStoreState.ts.
     */
    initialize,
    loadPublicNavigationArt,
    hydrateActiveTabs,
    getChannel,
    getTab,
    getActiveTab,
    setActiveTab,
    resolveLocation,
    resolveActiveLocation,
    activateLocation,
    reset,
  }
})
