import { defineStore } from 'pinia'
import { ref, shallowRef, watch } from 'vue'
import { useChannelContentStore } from '@/stores/channelContentStore'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import { buildSpatialInventory } from '@/utils/holodeck/spatialInventory'
import type { SpatialProject } from '@/utils/holodeck/spatialInventory'
import {
  readProjectAuditPage,
  type ProjectAuditMeta,
} from '@/utils/holodeck/projectAudit'
import { FRONT_DOOR_ALIASES } from '@/utils/routing/frontDoorAliases'

export const useHolodeckInventoryStore = defineStore(
  'holodeckInventory',
  () => {
    const navigation = useChannelContentStore()
    const user = useUserStore()
    const router = useRouter()
    const snapshot = shallowRef<ReturnType<
      typeof buildSpatialInventory
    > | null>(null)
    const capturing = ref(false)
    const error = ref('')
    let generation = 0

    function clearAudit() {
      generation++
      snapshot.value = null
      capturing.value = false
      error.value = ''
    }

    watch(
      () => [user.user?.id, user.isAdmin, user.showMature, ...user.roles],
      clearAudit,
      { flush: 'sync' },
    )

    function identity() {
      if (!import.meta.client || !user.isAdmin || !user.user?.id) {
        throw new Error('Private administrator inventory only')
      }
      return JSON.stringify([
        user.user.id,
        [...user.roles].sort(),
        user.showMature,
      ])
    }

    async function buildCommit() {
      const version = await performFetch<{ commit: string | null }>(
        '/api/version',
        { cache: 'no-store' },
      )
      if (!version.success || !version.data?.commit) {
        throw new Error('Source build identity unavailable')
      }
      return version.data.commit
    }

    async function capture() {
      const viewer = identity()
      const actorId = user.user?.id
      const token = user.token || user.user?.token
      if (!actorId || !token)
        throw new Error('Signed-in administrator required')
      const showMature = user.showMature
      const sourceCommit = await buildCommit()
      await navigation.initialize(true)
      if (!navigation.initialized || navigation.lastError) {
        throw new Error('Navigation inventory unavailable')
      }
      const content = await queryCollection('content').select('path').all()
      const records: SpatialProject[] = []
      let lastId = 0
      for (let skip = 0; skip <= 100000; skip += 250) {
        if (identity() !== viewer)
          throw new Error('Viewer changed during audit')
        const response = await performFetch<SpatialProject[], ProjectAuditMeta>(
          `/api/projects?spatialAudit=true&take=250&skip=${skip}&includeInactive=false&includeMature=${showMature}`,
          {
            cache: 'no-store',
            headers: { Authorization: `Bearer ${token}` },
          },
        )
        if (identity() !== viewer)
          throw new Error('Viewer changed during audit')
        const page = readProjectAuditPage(response, {
          actorId,
          showMature,
          take: 250,
          skip,
          lastId,
        })
        for (const project of page) {
          lastId = project.id
          records.push(project)
        }
        if (page.length < 250) break
        if (skip === 100000) throw new Error('Project inventory limit reached')
      }
      const after = await buildCommit()
      if (after !== sourceCommit || identity() !== viewer) {
        throw new Error('Build or viewer changed during audit')
      }
      const routes = router.getRoutes().map((route) => route.path)
      return buildSpatialInventory({
        sourceCommit,
        origin: window.location.origin,
        channels: navigation.channels,
        visibleChannels: navigation.visibleChannels,
        projects: records,
        showMature,
        paths: [
          ...content.map((page) => page.path),
          ...routes.filter((path) => !path.includes(':')),
        ],
        patterns: routes.filter((path) => path.includes(':')),
        aliases: FRONT_DOOR_ALIASES,
      })
    }

    async function captureAudit() {
      clearAudit()
      const request = generation
      capturing.value = true
      try {
        const result = await capture()
        if (request === generation) snapshot.value = result
      } catch (cause) {
        if (request === generation) {
          error.value =
            cause instanceof Error ? cause.message : 'Inventory capture failed'
        }
      } finally {
        if (request === generation) capturing.value = false
      }
    }

    return { capture, captureAudit, clearAudit, snapshot, capturing, error }
  },
)
