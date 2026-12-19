import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityChatStore } from '@/stores/serendipityChatStore'
import { performFetch } from '@/stores/utils'
import {
  assistantVoiceSubject,
  parseCharacterVoiceProfile,
} from '@/utils/characterVoiceProfile'
import { useSerendipityVoiceStore } from '@/stores/serendipityVoiceStore'
import { useSerendipityListenerStore } from '@/stores/serendipityListenerStore'
import {
  replyVoiceKey,
  replyVoicePreference,
  savedAssistantDeviceVoice,
} from '@/utils/serendipityReplySpeech'
import type { SerendipityChatMode } from '@/utils/serendipityChatPreset'

export const useSerendipityReplySpeechStore = defineStore(
  'serendipityReplySpeech',
  () => {
    const user = useUserStore()
    const chat = useSerendipityChatStore()
    const voice = useSerendipityVoiceStore()
    const listener = useSerendipityListenerStore()
    const preference = ref(replyVoicePreference(null))
    const devices = ref<{ id: string; name: string }[]>([])
    const message = ref('')
    const preparing = ref(false)
    const loadingProfile = ref(false)
    const rearmEnabled = ref(false)
    const rearming = ref(false)
    let rearmTimer: ReturnType<typeof setTimeout> | null = null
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

    function clearRearm() {
      if (rearmTimer !== null) clearTimeout(rearmTimer)
      rearmTimer = null
      rearming.value = false
    }

    function cancel() {
      clearRearm()
      generation++
      preparing.value = false
      loadingProfile.value = false
      if (ownsPlayback) voice.stopPlayback()
      ownsPlayback = false
    }

    function clear() {
      cancel()
      scope = null
      preference.value = replyVoicePreference(null)
      rearmEnabled.value = false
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
        rearmEnabled.value =
          window.localStorage.getItem(
            replyVoiceKey(account, mode) + ':rearm',
          ) === 'on'
      } catch {
        preference.value = replyVoicePreference(null)
        rearmEnabled.value = false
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
        rate: 1,
        pitch: 1,
      })
      save()
    }

    async function applySavedAssistantVoice() {
      if (
        !scope ||
        !authorized(scope.mode) ||
        loadingProfile.value ||
        preparing.value ||
        voice.playbackBusy
      )
        return
      const expected = scope
      const assistant = assistantVoiceSubject(expected.mode).id
      const name = expected.mode === 'mature' ? 'Sabrina' : 'Serendipity'
      const turn = ++generation
      loadingProfile.value = true
      message.value = ''
      const current = () =>
        scope === expected &&
        generation === turn &&
        user.user?.id === expected.account &&
        authorized(expected.mode)
      try {
        const response = await performFetch<{
          userId: number
          profiles: unknown[]
        }>(
          '/api/serendipity/voice-profiles?q=' + assistant + '&page=0',
          { cache: 'no-store', redirect: 'error' },
          1,
        )
        if (!current()) return
        if (
          !response.success ||
          response.data?.userId !== expected.account ||
          !Array.isArray(response.data.profiles)
        )
          throw new Error('Profile unavailable')
        const profile = response.data.profiles
          .map(parseCharacterVoiceProfile)
          .find(
            (entry) =>
              entry.subject.kind === 'assistant' &&
              entry.subject.id === assistant,
          )
        const tuning = savedAssistantDeviceVoice(
          profile,
          devices.value,
          assistant,
        )
        if (!tuning) {
          message.value =
            'Save a local device voice for ' + name + ' in Voices first.'
          return
        }
        preference.value = replyVoicePreference({
          ...preference.value,
          ...tuning,
        })
        message.value = 'Saved voice and tuning applied to ' + name + '.'
        save()
      } catch {
        if (current())
          message.value = 'Could not load your saved voice profile.'
      } finally {
        if (current()) loadingProfile.value = false
      }
    }

    function setEnabled(enabled: boolean) {
      if (!scope || !authorized(scope.mode)) return
      if (!enabled) cancel()
      preference.value = replyVoicePreference({ ...preference.value, enabled })
      save()
      if (enabled && !preference.value.enabled)
        message.value = 'Select a local device voice first.'
    }

    function setRearmEnabled(enabled: boolean) {
      if (!scope || !authorized(scope.mode)) return
      rearmEnabled.value = enabled
      if (!enabled) clearRearm()
      try {
        const key = replyVoiceKey(scope.account, scope.mode) + ':rearm'
        if (enabled) window.localStorage.setItem(key, 'on')
        else window.localStorage.removeItem(key)
      } catch {
        message.value = 'Microphone resume preference could not be saved.'
      }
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
      if (loadingProfile.value || preparing.value || voice.playbackBusy) {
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
      clearRearm()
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
        const resume =
          automatic && rearmEnabled.value && listener.state === 'listening'
            ? await listener.pauseForReply()
            : null
        if (listener.state !== 'off') await listener.pause()
        if (!current() || listener.state !== 'off' || voice.playbackBusy) return
        ownsPlayback = true
        const completed = () => {
          if (!resume || !current() || !rearmEnabled.value) return
          rearming.value = true
          message.value = 'Reply finished; preparing microphone…'
          rearmTimer = setTimeout(() => {
            clearRearm()
            if (!current() || !rearmEnabled.value || voice.playbackBusy) return
            void resume()
          }, 500)
        }
        await voice.playLocalReply(
          selected,
          text,
          current,
          completed,
          () => {
            if (current()) chat.recordSpeechStart(jobId, automatic)
          },
          { rate: preference.value.rate, pitch: preference.value.pitch },
        )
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
      loadingProfile,
      applySavedAssistantVoice,
      rearmEnabled,
      rearming,
      setRearmEnabled,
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
