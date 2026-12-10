import { reactive, watch, onMounted } from 'vue'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import { useUserStore } from '~/stores/userStore'
import type { CHAOS_WORKSPACE_ART } from '~/utils/checkmateChaos/workspaceArt'
import { chaosWorkspaceSource } from '~/utils/checkmateChaos/workspaceArt'

export function useCheckmateChaosWorkspaceArt(enabled: () => boolean) {
  const user = useUserStore()
  const art = useCheckmateChaosArtStore()
  const failed = reactive(new Set<string>())

  function load() {
    if (user.isAdmin && enabled()) void art.load()
  }
  onMounted(load)
  watch([() => user.authenticatedUserId, () => user.isAdmin], () => {
    failed.clear()
    load()
  })
  watch(enabled, load)

  function source(route: string, variant: keyof typeof CHAOS_WORKSPACE_ART) {
    const url = chaosWorkspaceSource(user.isAdmin, route, variant, art.sources)
    return failed.has(url) ? '' : url
  }

  function fail(event: Event) {
    const url = (event.target as HTMLImageElement | null)?.getAttribute('src')
    if (url) failed.add(url)
  }

  return { source, fail }
}
