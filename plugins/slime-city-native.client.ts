import { watch } from 'vue'
import { useSlimeCityInstallStore } from '@/stores/slimeCityInstall'
import { useSlimeCityPvpStore } from '@/stores/slimeCityPvp'
import { useSlimeCitySoundStore } from '@/stores/slimeCitySound'
import { slimeCityDeepLinkRoute } from '@/utils/slimeCity/appShell'

interface ListenerHandle {
  remove: () => Promise<void>
}

interface CapacitorAppPlugin {
  addListener(
    event: 'backButton',
    listener: (state: { canGoBack: boolean }) => void,
  ): Promise<ListenerHandle>
  addListener(
    event: 'appStateChange',
    listener: (state: { isActive: boolean }) => void,
  ): Promise<ListenerHandle>
  addListener(
    event: 'appUrlOpen',
    listener: (event: { url: string }) => void,
  ): Promise<ListenerHandle>
  minimizeApp(): Promise<void>
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean
  Plugins?: { App?: CapacitorAppPlugin }
}

export default defineNuxtPlugin(() => {
  if (!useRuntimeConfig().public.slimeCityApp) return

  const install = useSlimeCityInstallStore()
  const router = useRouter()
  install.activate()
  install.setOnline(navigator.onLine)
  window.addEventListener('online', () => install.setOnline(true))
  window.addEventListener('offline', () => install.setOnline(false))
  document.addEventListener('visibilitychange', () =>
    install.setForeground(document.visibilityState === 'visible'),
  )
  watch(
    () => install.foreground,
    (foreground) => {
      useSlimeCitySoundStore().setBackgrounded(!foreground)
      const pvp = useSlimeCityPvpStore()
      if (foreground && pvp.duel) void pvp.load(pvp.duel.id, true)
    },
  )
  watch(
    () => install.online,
    (online) => {
      const pvp = useSlimeCityPvpStore()
      if (online && pvp.duel) void pvp.load(pvp.duel.id, true)
    },
  )

  const capacitor = (window as unknown as { Capacitor?: CapacitorGlobal })
    .Capacitor
  if (!capacitor?.isNativePlatform?.()) return
  install.enterNativeApp()
  document.documentElement.classList.add('slime-city-native')

  const app = capacitor.Plugins?.App
  if (!app) return
  void app.addListener('backButton', ({ canGoBack }) => {
    if (canGoBack && window.history.length > 1) router.back()
    else void app.minimizeApp()
  })
  void app.addListener('appStateChange', ({ isActive }) =>
    install.setForeground(isActive),
  )
  void app.addListener('appUrlOpen', ({ url }) => {
    const route = slimeCityDeepLinkRoute(url)
    if (route) void router.push(route)
  })
})
