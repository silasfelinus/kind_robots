// stores/serendipityPortableVoiceStore.ts
//
// Talking with Serendipity on a device that has no Windows relay: a tablet,
// a phone, or the Quest browser. Tap Talk, speak, and the words are found by
// Whisper inside the page (nothing but the words leaves the device), sent as
// a chat message, and the reply is read aloud with Kokoro on this device,
// in the companion's saved voice. The Windows relay path is unchanged.
import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useSerendipityMouthStore } from '@/stores/serendipityMouthStore'
import {
  createCallSpeaker,
  type CallSpeaker,
  type CallSpeakerState,
} from '@/stores/helpers/chatCallSpeaker'
import {
  createPortableRecognizer,
  onPortableProgress,
  portableSpeechSupported,
  preparePortableSpeech,
  type PortableRecognizer,
} from '@/stores/helpers/portableRecognizer'

export type PortableVoiceState =
  'idle' | 'loading' | 'listening' | 'hearing' | 'transcribing'

export const useSerendipityPortableVoiceStore = defineStore(
  'serendipityPortableVoice',
  () => {
    const supported = ref(false)
    const state = ref<PortableVoiceState>('idle')
    const progress = ref(0)
    const message = ref('')
    const speaking = ref(false)
    const voiceState = ref<CallSpeakerState>('idle')
    const voiceProgress = ref(0)
    const speaker = shallowRef<CallSpeaker | null>(null)
    let recognizer: PortableRecognizer | null = null
    let stream: MediaStream | null = null
    let session = 0
    let heardHandler: ((text: string) => void) | null = null

    const busy = computed(
      () => state.value === 'loading' || state.value === 'transcribing',
    )

    function init() {
      supported.value = import.meta.client && portableSpeechSupported()
    }

    function onHeard(handler: (text: string) => void) {
      heardHandler = handler
    }

    function releaseMicrophone() {
      for (const track of stream?.getTracks() ?? []) track.stop()
      stream = null
    }

    function ensureSpeaker() {
      if (speaker.value) return speaker.value
      speaker.value = createCallSpeaker({
        onState: (next) => {
          voiceState.value = next
        },
        onProgress: (percent) => {
          voiceProgress.value = percent
        },
        onSpeaking: (next) => {
          speaking.value = next
        },
        mouth: useSerendipityMouthStore(),
      })
      return speaker.value
    }

    async function prepare() {
      if (!supported.value) return false
      const stop = onPortableProgress((percent) => {
        progress.value = percent
      })
      try {
        return await preparePortableSpeech()
      } finally {
        stop()
      }
    }

    async function start() {
      if (!supported.value || state.value !== 'idle') return
      const current = ++session
      message.value = ''
      stopSpeaking()
      ensureSpeaker().unlock()
      void ensureSpeaker().prepare()
      state.value = 'loading'
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
      } catch {
        if (current !== session) return
        state.value = 'idle'
        message.value = 'The microphone is blocked. Typing works too.'
        return
      }
      if (!(await prepare())) {
        if (current !== session) return
        releaseMicrophone()
        state.value = 'idle'
        message.value =
          'Speech recognition could not load here. Typing works too.'
        return
      }
      const track = stream?.getAudioTracks()[0]
      if (current !== session || !track) {
        releaseMicrophone()
        if (current === session) state.value = 'idle'
        return
      }
      let words = ''
      const next = createPortableRecognizer(
        {
          onFinal: (text) => {
            if (current !== session) return
            words = text
            recognizer?.finish()
          },
          onActivity: (activity) => {
            if (current !== session) return
            if (activity === 'speech') state.value = 'hearing'
            else if (activity === 'audio' && state.value === 'hearing')
              state.value = 'transcribing'
          },
          onError: (error) => {
            if (current !== session) return
            if (state.value === 'transcribing' && recognizer)
              state.value = 'listening'
            if (error !== 'no-match')
              message.value = 'That did not come through. Try again.'
          },
          onEnd: () => {
            if (current !== session) return
            recognizer = null
            releaseMicrophone()
            state.value = 'idle'
            if (words) heardHandler?.(words)
            else if (!message.value)
              message.value = 'I did not catch that. Tap Talk and try again.'
          },
        },
        { silenceMs: 1100, maxMs: 30_000 },
      )
      if (!next) {
        releaseMicrophone()
        state.value = 'idle'
        message.value = 'Speech recognition is not available here.'
        return
      }
      recognizer = next
      state.value = 'listening'
      next.start(track)
    }

    function finish() {
      if (!recognizer) return
      state.value = 'transcribing'
      recognizer.finish()
    }

    function cancel() {
      session++
      recognizer?.abort()
      recognizer = null
      releaseMicrophone()
      state.value = 'idle'
    }

    async function toggle() {
      if (state.value === 'listening' || state.value === 'hearing') finish()
      else if (state.value === 'idle') await start()
    }

    function unlockVoice() {
      ensureSpeaker().unlock()
    }

    function prepareVoice() {
      return ensureSpeaker().prepare()
    }

    async function speak(
      text: string,
      voiceId: string,
      rate = 1,
      onStarted?: () => void,
    ) {
      const line = text.trim()
      if (!line) return
      await ensureSpeaker().speak(line, voiceId, rate, onStarted)
    }

    function stopSpeaking() {
      speaker.value?.stop()
    }

    function dispose() {
      cancel()
      speaker.value?.dispose()
      speaker.value = null
    }

    return {
      supported,
      state,
      progress,
      message,
      speaking,
      voiceState,
      voiceProgress,
      busy,
      init,
      onHeard,
      toggle,
      cancel,
      unlockVoice,
      prepareVoice,
      speak,
      stopSpeaking,
      dispose,
    }
  },
)
