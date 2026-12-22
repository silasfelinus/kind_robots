import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityChatStore } from '@/stores/serendipityChatStore'
import { performFetch } from '@/stores/utils'
import {
  assistantVoiceSubject,
  characterVoiceKey,
  parseCharacterVoiceProfile,
  type CharacterVoiceProfile,
} from '@/utils/characterVoiceProfile'
import { CHAT_CALL_VOICES } from '@/utils/chatFriendCall'
import { useSerendipityVoiceProfileStore } from '@/stores/serendipityVoiceProfileStore'
import { useSerendipityPortableVoiceStore } from '@/stores/serendipityPortableVoiceStore'
import { useSerendipityVoiceStore } from '@/stores/serendipityVoiceStore'
import { useSerendipityListenerStore } from '@/stores/serendipityListenerStore'
import {
  replyVoiceFor,
  replyVoiceKey,
  replyVoicePreference,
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
    const profiles = useSerendipityVoiceProfileStore()
    const portable = useSerendipityPortableVoiceStore()
    const savedProfile = ref<CharacterVoiceProfile | null>(null)
    let savedLoad: Promise<boolean> | null = null
    const rearmEnabled = ref(false)
    const rearming = ref(false)
    let rearmTimer: ReturnType<typeof setTimeout> | null = null
    let scope: { account: number; mode: SerendipityChatMode } | null = null
    const scopedMode = ref<SerendipityChatMode>('standard')
    const replyVoice = computed(() =>
      replyVoiceFor(
        preference.value,
        savedProfile.value,
        voice.connected ? devices.value : [],
        assistantVoiceSubject(scopedMode.value).id,
      ),
    )
    const voiceName = computed(() => {
      const chosen = replyVoice.value
      return chosen.kind === 'kokoro'
        ? (CHAT_CALL_VOICES.find((entry) => entry.id === chosen.voiceId)
            ?.label ?? '')
        : (devices.value.find((entry) => entry.id === chosen.voiceId)?.name ??
            '')
    })
    const status = computed(() => {
      if (!preparing.value) return message.value
      if (
        replyVoice.value.kind === 'kokoro' &&
        portable.voiceState === 'loading'
      )
        return (
          'Loading the voice' +
          (portable.voiceProgress ? ' ' + portable.voiceProgress + '%' : '…')
        )
      return 'Preparing speech…'
    })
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
      if (ownsPlayback) voice.stopPlayback()
      ownsPlayback = false
    }

    function clear() {
      cancel()
      scope = null
      savedProfile.value = null
      savedLoad = null
      if (import.meta.client)
        window.speechSynthesis?.removeEventListener('voiceschanged', scan)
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
      scopedMode.value = mode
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
      window.speechSynthesis?.addEventListener('voiceschanged', scan)
      void loadSavedVoice()
    }

    function loadSavedVoice() {
      if (savedLoad) return savedLoad
      const loading = fetchSavedVoice().then((loaded) => {
        if (!loaded && savedLoad === loading) savedLoad = null
        return loaded
      })
      savedLoad = loading
      return loading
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
      if (!scope || (id && !devices.value.some((entry) => entry.id === id)))
        return
      cancel()
      preference.value = replyVoicePreference({
        ...preference.value,
        voiceId: id,
        rate: 1,
        pitch: 1,
        override: !!id,
      })
      save()
    }

    async function fetchSavedVoice() {
      const expected = scope
      if (!expected || !authorized(expected.mode)) return false
      const subject = assistantVoiceSubject(expected.mode)
      const response = await performFetch<{
        userId: number
        profiles: unknown[]
      }>(
        '/api/serendipity/voice-profiles?q=' + subject.id + '&page=0',
        { cache: 'no-store', redirect: 'error' },
        1,
      ).catch(() => null)
      if (scope !== expected || user.user?.id !== expected.account) return false
      if (
        !response?.success ||
        response.data?.userId !== expected.account ||
        !Array.isArray(response.data.profiles)
      )
        return false
      try {
        savedProfile.value =
          response.data.profiles
            .map(parseCharacterVoiceProfile)
            .find(
              (entry) =>
                characterVoiceKey(entry.subject) === characterVoiceKey(subject),
            ) ?? null
        return true
      } catch {
        return false
      }
    }

    function prepareVoice() {
      if (replyVoice.value.kind === 'kokoro') void portable.prepareVoice()
    }

    function setEnabled(enabled: boolean) {
      if (!scope || !authorized(scope.mode)) return
      if (!enabled) cancel()
      preference.value = replyVoicePreference({ ...preference.value, enabled })
      save()
      if (enabled) prepareVoice()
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
      asked = false,
    ) {
      if (!import.meta.client || !scope || scope.mode !== mode) return
      const wanted = () => !automatic || asked || preference.value.enabled
      if (!wanted() || (automatic && spoken.has(jobId))) return
      if (!isCurrent() || !authorized(mode) || document.hidden) return
      if (!Number.isSafeInteger(jobId) || jobId <= 0 || !text.trim()) return
      if (preparing.value || voice.playbackBusy) {
        message.value = 'Voice busy; reply retained as text.'
        return
      }
      portable.unlockVoice()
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
        wanted()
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
        await loadSavedVoice()
        if (!current()) return
        const selected = replyVoice.value
        if (selected.kind === 'device' && text.trim().length > 2000) {
          message.value = 'Long reply retained as text.'
          return
        }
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
        const started = () => {
          if (current()) chat.recordSpeechStart(jobId, automatic)
        }
        if (selected.kind === 'kokoro')
          await voice.playSpokenReply(
            {
              prepare: portable.prepareVoice,
              speak: (onStarted) =>
                portable.speak(
                  text,
                  selected.voiceId,
                  selected.rate,
                  onStarted,
                ),
              stop: portable.stopSpeaking,
            },
            current,
            completed,
            started,
          )
        else
          await voice.playLocalReply(
            selected.voiceId,
            text,
            current,
            completed,
            started,
            { rate: selected.rate, pitch: selected.pitch },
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
        if (busy) return
        if (ownsPlayback) message.value = voice.playbackMessage
        ownsPlayback = false
      },
      { flush: 'sync' },
    )

    watch(
      () => profiles.profiles,
      () => {
        if (!scope || !profiles.loaded) return
        savedProfile.value =
          profiles.profileFor(assistantVoiceSubject(scope.mode)) ?? null
        savedLoad = Promise.resolve(true)
      },
    )

    return {
      preference,
      devices,
      message,
      status,
      voiceName,
      preparing,
      prepareVoice,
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
