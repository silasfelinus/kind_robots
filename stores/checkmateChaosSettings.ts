import { defineStore } from 'pinia'
import { computed, ref, watch, type CSSProperties } from 'vue'
import {
  atlasPosition,
  paintedPieceOverride,
  paintedSkinArt,
} from '~/utils/checkmateChaos/skinArt'
import { decodeChaosImage } from '~/utils/checkmateChaos/mediaAudit'
import { useUserStore } from '~/stores/userStore'
import {
  boardStyle,
  DEFAULT_CHAOS_SETTINGS,
  parseChaosSettings,
  pieceLabel,
  settingsDeviceKey,
} from '~/utils/checkmateChaos/settings'

export const useCheckmateChaosSettingsStore = defineStore(
  'checkmate-chaos-settings',
  () => {
    const user = useUserStore()
    const preferences = ref({ ...DEFAULT_CHAOS_SETTINGS })
    const readyBoard = ref('')
    const readyAtlas = ref('')
    watch(
      [() => preferences.value.board, () => preferences.value.pieces],
      ([skin, pieces], _, onCleanup) => {
        readyBoard.value = ''
        readyAtlas.value = ''
        if (!import.meta.client || pieces !== 'painted') return
        const art = paintedSkinArt(skin)
        if (!art) return
        const controller = new AbortController()
        onCleanup(() => controller.abort())
        void decodeChaosImage(art.board, controller.signal, 256, 256).then(
          (ok) => {
            if (ok && !controller.signal.aborted) readyBoard.value = art.board
          },
        )
        void decodeChaosImage(art.atlas, controller.signal, 600, 200).then(
          (ok) => {
            if (ok && !controller.signal.aborted) readyAtlas.value = art.atlas
          },
        )
      },
      { immediate: true, flush: 'sync' },
    )
    const style = computed(() => ({
      ...boardStyle(preferences.value),
      ...(readyBoard.value
        ? {
            '--chaos-tile-light':
              'color-mix(in srgb, var(--chaos-light) 58%, transparent)',
            '--chaos-tile-dark':
              'color-mix(in srgb, var(--chaos-dark) 58%, transparent)',
          }
        : {}),
    }))
    const surface = computed<CSSProperties | undefined>(() =>
      readyBoard.value
        ? {
            backgroundImage: `url("${readyBoard.value}")`,
            backgroundSize: '100% 100%',
          }
        : undefined,
    )
    function pieceArt(value: string): CSSProperties | undefined {
      const position = atlasPosition(value)
      if (!position || !readyAtlas.value) return undefined
      const override = paintedPieceOverride(preferences.value.board, value)
      const size = preferences.value.largePieces ? '100%' : '88%'
      return {
        display: 'block',
        width: size,
        height: size,
        backgroundImage: `url("${override ?? readyAtlas.value}")`,
        backgroundSize: override ? '100% 100%' : '600% 200%',
        backgroundPosition: override ? 'center' : position,
        backgroundRepeat: 'no-repeat',
        color: 'transparent',
        textShadow: 'none',
      }
    }
    function load() {
      preferences.value = { ...DEFAULT_CHAOS_SETTINGS }
      if (!import.meta.client) return
      try {
        const raw = localStorage.getItem(
          settingsDeviceKey(user.authenticatedUserId),
        )
        if (raw) preferences.value = parseChaosSettings(JSON.parse(raw))
      } catch {
        /* corrupt or unavailable device storage uses defaults */
      }
    }
    function save() {
      if (!import.meta.client) return
      try {
        localStorage.setItem(
          settingsDeviceKey(user.authenticatedUserId),
          JSON.stringify(preferences.value),
        )
      } catch {
        /* current settings still apply */
      }
    }
    function piece(value: string) {
      return pieceLabel(value, preferences.value)
    }
    watch(() => user.authenticatedUserId, load, { flush: 'sync' })
    load()
    return { preferences, style, surface, load, save, piece, pieceArt }
  },
)
