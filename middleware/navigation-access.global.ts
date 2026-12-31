// /middleware/navigation-access.global.ts
import { evaluateNavigationRouteAccess } from '@/stores/helpers/navigationRouteAccess'
import { isSuperkateServicesViewer } from '@/stores/helpers/superkateNavigation'
import { useChannelContentStore } from '@/stores/channelContentStore'
import { useUserStore } from '@/stores/userStore'
import { studioUnrealSource } from '@/utils/studioUnrealHandoff'

const INITIALIZE_TIMEOUT_MS = 4000

const adminRouteMoves = new Map([
  ['/serendipity', '/admin/serendipity'],
  ['/admin/chat-friend', '/admin/serendipity'],
  ['/daily-dream-studio', '/admin/daily-dream-studio'],
  ['/button', '/admin/rebel-button'],
])

const navigationReturnStorageKey = 'kindrobots:navigation-return-to'
const accountPermissions = new Set([
  'authenticated',
  'member',
  'family',
  'mature',
  'adult',
  'admin',
])

function safeReturnPath(value: unknown): string {
  if (typeof value !== 'string') return ''

  const path = value.trim()
  return path.startsWith('/') && !path.startsWith('//') ? path : ''
}

function storedReturnPath(): string {
  try {
    return safeReturnPath(sessionStorage.getItem(navigationReturnStorageKey))
  } catch {
    return ''
  }
}

function rememberReturnPath(path: string): void {
  try {
    sessionStorage.setItem(navigationReturnStorageKey, path)
  } catch {}
}

function consumeReturnPath(): string {
  const path = storedReturnPath()

  try {
    sessionStorage.removeItem(navigationReturnStorageKey)
  } catch {}

  return path
}

export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/k8-wildlife') return navigateTo('/', { replace: true })
  const adminDestination = adminRouteMoves.get(to.path.replace(/\/+$/, ''))
  if (adminDestination) {
    return navigateTo(
      { path: adminDestination, query: to.query, hash: to.hash },
      { replace: true, redirectCode: 302 },
    )
  }
  if (import.meta.server) return

  const nuxtApp = useNuxtApp()

  const enforceNavigationAccess = async () => {
    const userStore = useUserStore()
    const channelContentStore = useChannelContentStore()

    await Promise.race([
      Promise.all([userStore.initialize(), channelContentStore.initialize()]),
      new Promise((resolve) => setTimeout(resolve, INITIALIZE_TIMEOUT_MS)),
    ])

    const requestedLoginReturn = safeReturnPath(to.query.redirect)

    if (userStore.isLoggedIn && to.path === '/login' && requestedLoginReturn) {
      return navigateTo(requestedLoginReturn, { replace: true })
    }

    // The existing login page sends successful sessions to /dashboard. Resume a
    // previously denied channel destination from there without coupling the login
    // component to the navigation system.
    if (userStore.isLoggedIn && to.path === '/dashboard') {
      const returnPath = consumeReturnPath()

      if (returnPath && returnPath !== to.fullPath) {
        return navigateTo(returnPath, { replace: true })
      }
    }

    const requestedTab =
      typeof to.query.tab === 'string' ? to.query.tab.trim() : ''
    const access = evaluateNavigationRouteAccess(
      channelContentStore.channels,
      channelContentStore.visibleChannels,
      {
        path: to.path,
        tabKey: requestedTab,
      },
    )

    // Routes outside the content navigation graph are not this middleware's job.
    if (!access.matched || access.allowed) return

    if (
      to.path === '/abode-desk' &&
      isSuperkateServicesViewer(userStore.user, userStore.isAdmin)
    ) {
      return
    }

    const requiresAccount =
      Boolean(access.requiredRole && access.requiredRole !== 'GUEST') ||
      accountPermissions.has(access.requiredPermission.toLowerCase())

    if (!userStore.isLoggedIn && requiresAccount && to.path !== '/login') {
      rememberReturnPath(to.fullPath)
      if (to.path === '/admin/animator-studio' && studioUnrealSource(to.hash))
        return navigateTo('/login', { replace: true })

      return navigateTo({
        path: '/login',
        query: {
          redirect: to.fullPath,
        },
        replace: true,
      })
    }

    // Avoid an impossible redirect loop if Home is ever accidentally gated.
    if (to.path === '/') return

    return navigateTo({
      path: '/',
      query: {
        access: 'denied',
      },
      replace: true,
    })
  }

  if (nuxtApp.isHydrating && nuxtApp.payload.serverRendered) {
    nuxtApp.hook('app:mounted', () => {
      void nuxtApp.runWithContext(enforceNavigationAccess)
    })
    return
  }

  return enforceNavigationAccess()
})
