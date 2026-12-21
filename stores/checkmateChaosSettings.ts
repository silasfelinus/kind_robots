import { defineStore } from 'pinia'
import { computed, ref, watch, type CSSProperties } from 'vue'
import {
  atlasPosition,
  paintedPieceOverride,
  paintedSkinArt,
  worldPieceArt,
  worldSurfaceArt,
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
    const readyPieces = ref('')
    const readySurface = ref('')
    watch(
      [() => preferences.value.board, () => preferences.value.pieces],
      ([skin, pieces], _, onCleanup) => {
        readyPieces.value = ''
        readySurface.value = ''
        if (!import.meta.client || pieces === 'painted') return
        const surface = worldSurfaceArt(skin)
        const sample = worldPieceArt(skin, 'K')
        if (!surface || !sample) return
        const controller = new AbortController()
        onCleanup(() => controller.abort())
        if (pieces === 'classic')
          void decodeChaosImage(sample, controller.signal, 64, 64).then(
            (ok) => {
              if (ok && !controller.signal.aborted) readyPieces.value = skin
            },
          )
        void Promise.all(
          [surface.light, surface.dark, surface.frame].map((path) =>
            decodeChaosImage(path, controller.signal, 64, 64),
          ),
        ).then((results) => {
          if (results.every(Boolean) && !controller.signal.aborted)
            readySurface.value = skin
        })
      },
      { immediate: true, flush: 'sync' },
    )
    const surfaceArt = computed(() =>
      readySurface.value === preferences.value.board
        ? worldSurfaceArt(preferences.value.board)
        : null,
    )
    const textured = computed(() => Boolean(surfaceArt.value))
    const style = computed(() => ({
      ...boardStyle(preferences.value),
      ...(surfaceArt.value
        ? {
            '--chaos-light-art': `url("${surfaceArt.value.light}")`,
            '--chaos-dark-art': `url("${surfaceArt.value.dark}")`,
            '--chaos-frame-art': `url("${surfaceArt.value.frame}")`,
          }
        : {}),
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
      if (readyPieces.value === preferences.value.board) {
        const sprite = worldPieceArt(preferences.value.board, value)
        if (!sprite) return undefined
        const size = preferences.value.largePieces ? '128%' : '114%'
        return {
          width: size,
          height: size,
          alignSelf: 'end',
          marginBottom: '4%',
          backgroundImage: `url("${sprite}")`,
          backgroundSize: 'contain',
          backgroundPosition: 'center bottom',
          backgroundRepeat: 'no-repeat',
          color: 'transparent',
          WebkitTextStroke: '0',
          textShadow: 'none',
        }
      }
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
    return {
      preferences,
      style,
      surface,
      textured,
      load,
      save,
      piece,
      pieceArt,
    }
  },
)
