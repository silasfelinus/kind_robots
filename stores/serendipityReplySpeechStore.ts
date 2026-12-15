import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityVoiceStore } from '@/stores/serendipityVoiceStore'
import { useSerendipityListenerStore } from '@/stores/serendipityListenerStore'
import {
  replyVoiceKey,
  replyVoicePreference,
} from '@/utils/serendipityReplySpeech'
import type { SerendipityChatMode } from '@/utils/serendipityChatPreset'

export const useSerendipityReplySpeechStore = defineStore(
  'serendipityReplySpeech',
  () => {
    const user = useUserStore()
    const voice = useSerendipityVoiceStore()
    const listener = useSerendipityListenerStore()
    const preference = ref(replyVoicePreference(null))
    const devices = ref<{ id: string; name: string }[]>([])
    const message = ref('')
    const preparing = ref(false)
    let scope: { account: number; mode: SerendipityChatMode } | null = null
    let generation = 0
    let ownsPlayback = false
    const spoken = new Set<number>()

    function authorized(mode: SerendipityChatMode) {
      return (
        user.isLoggedIn &&
        (user.isAdmin || user.isFamily) &&
        (mode !== 'mature' || (user.showMature && !user.isMaturityRestricted))
      )
    }

    function cancel() {
      generation++
      preparing.value = false
      if (ownsPlayback) voice.stopPlayback()
      ownsPlayback = false
    }

    function clear() {
      cancel()
      scope = null
      preference.value = replyVoicePreference(null)
      devices.value = []
      message.value = ''
      spoken.clear()
    }

    function scan() {
      if (!import.meta.client || !scope || !authorized(scope.mode)) return
      devices.value = (window.speechSynthesis?.getVoices() ?? [])
        .filter((entry) => entry.localService === true && entry.voiceURI)
        .map((entry) => ({
          id: entry.voiceURI,
          name: entry.name + ' (' + entry.lang + ')',
        }))
    }

    function load(mode: SerendipityChatMode) {
      if (!import.meta.client) return
      const account = user.user?.id
      if (!account || !authorized(mode)) {
        clear()
        return
      }
      if (scope?.account === account && scope.mode === mode) return
      clear()
      scope = { account, mode }
      try {
        preference.value = replyVoicePreference(
          JSON.parse(
            window.localStorage.getItem(replyVoiceKey(account, mode)) || 'null',
          ),
        )
      } catch {
        preference.value = replyVoicePreference(null)
      }
      scan()
    }

    function save() {
      if (!scope || !authorized(scope.mode)) return
      try {
        window.localStorage.setItem(
          replyVoiceKey(scope.account, scope.mode),
          JSON.stringify(preference.value),
        )
      } catch {
        message.value = 'Voice preference could not be saved on this browser.'
      }
    }

    function selectVoice(id: string) {
      if (!scope || !devices.value.some((entry) => entry.id === id)) return
      cancel()
      preference.value = replyVoicePreference({
        ...preference.value,
        voiceId: id,
      })
      save()
    }

    function setEnabled(enabled: boolean) {
      if (!scope || !authorized(scope.mode)) return
      if (!enabled) cancel()
      preference.value = replyVoicePreference({ ...preference.value, enabled })
      save()
      if (enabled && !preference.value.enabled)
        message.value = 'Select a local device voice first.'
    }

    async function deliver(
      jobId: number,
      text: string,
      mode: SerendipityChatMode,
      isCurrent: () => boolean,
      automatic = true,
    ) {
      if (!import.meta.client || !scope || scope.mode !== mode) return
      if (automatic && (!preference.value.enabled || spoken.has(jobId))) return
      if (!isCurrent() || !authorized(mode) || document.hidden) return
      if (!Number.isSafeInteger(jobId) || jobId <= 0 || !text.trim()) return
      if (preparing.value || voice.playbackBusy) {
        message.value = 'Voice busy; reply retained as text.'
        return
      }
      const selected = preference.value.voiceId
      if (!selected || !devices.value.some((entry) => entry.id === selected)) {
        message.value = 'Select an available local device voice.'
        return
      }
      if (!voice.connected) {
        message.value = 'Local relay not connected; reply retained as text.'
        return
      }
      if (text.trim().length > 2000) {
        message.value = 'Long reply retained as text.'
        return
      }
      const expected = scope
      const turn = ++generation
      const current = () =>
        scope === expected &&
        turn === generation &&
        user.user?.id === expected.account &&
        authorized(mode) &&
        !document.hidden &&
        isCurrent() &&
        (!automatic || preference.value.enabled)
      if (automatic) {
        spoken.add(jobId)
        if (spoken.size > 128) {
          const oldest = spoken.values().next().value
          if (oldest !== undefined) spoken.delete(oldest)
        }
      }
      preparing.value = true
      message.value = ''
      try {
        if (listener.state !== 'off') await listener.pause()
        if (!current() || listener.state !== 'off' || voice.playbackBusy) return
        ownsPlayback = true
        await voice.playLocalReply(selected, text, current)
        if (current()) message.value = voice.playbackMessage
      } finally {
        if (turn === generation) preparing.value = false
        if (!voice.playbackBusy) ownsPlayback = false
      }
    }

    watch(
      () => voice.playbackBusy,
      (busy) => {
        if (!busy) ownsPlayback = false
      },
      { flush: 'sync' },
    )

    return {
      preference,
      devices,
      message,
      preparing,
      scan,
      load,
      selectVoice,
      setEnabled,
      deliver,
      cancel,
      clear,
    }
  },
)
