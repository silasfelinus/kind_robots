// stores/chatFriendCallStore.ts
//
// Chat Friend voice calls (chat-friend phase 4). Placing a call asks the home
// GPU to set art aside: the call rings while the running picture finishes,
// then connects. The caller's words are recognized on their own device, sent
// as text turns, and the partner's replies are spoken on the device with
// Kokoro. startCall(threadId) is also the wake word's entry point, and saying
// "hang up" as a whole turn ends the call.
import { computed, ref, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import { useSerendipityMouthStore } from '@/stores/serendipityMouthStore'
import type { ChatFriendMessage } from '@/stores/chatFriendStore'
import { performFetch } from '@/stores/utils'
import {
  createCallSpeaker,
  type CallSpeaker,
  type CallSpeakerEngine,
  type CallSpeakerState,
} from '@/stores/helpers/chatCallSpeaker'
import {
  createCallListener,
  type CallListener,
} from '@/stores/helpers/chatCallListener'
import {
  CHAT_CALL_MAX_TURN,
  CHAT_CALL_POLL_MS,
  CHAT_CALL_VOICES,
  callEndLine,
  isCallVoice,
  parseEndReason,
  type ChatCallVoice,
} from '@/utils/chatFriendCall'
import type { LocalSpeechStatus } from '@/utils/serendipityLocalSpeech'
import { isHangUpPhrase } from '@/utils/chatFriendWake'

export type ChatCallState = {
  id: number
  threadId: number
  status: 'RINGING' | 'CONNECTED' | 'ENDED'
  artWasBusy: boolean
  createdAt: string
  connectedAt: string | null
  endedAt: string | null
  endReason: string | null
  turnCount: number
  voice: string
  protectArt: boolean
}

export type CallTalkMode = 'push' | 'hands-free'

type CallPoll = {
  call: ChatCallState
  messages: ChatFriendMessage[]
  thinking: boolean
}

function modeKey(userId: number) {
  return 'chat-friend:call-mode:' + userId
}

export const useChatFriendCallStore = defineStore('chatFriendCall', () => {
  const user = useUserStore()
  const chat = useChatFriendStore()
  const call = ref<ChatCallState | null>(null)
  const turns = ref<ChatFriendMessage[]>([])
  const starting = ref(false)
  const thinking = ref(false)
  const speaking = ref(false)
  const listening = ref(false)
  const heard = ref('')
  const problem = ref('')
  const endedLine = ref('')
  const voice = ref<ChatCallVoice>('af_heart')
  const voiceState = ref<CallSpeakerState>('idle')
  const voiceEngine = ref<CallSpeakerEngine>('kokoro')
  const voiceProgress = ref(0)
  const speechStatus = ref<LocalSpeechStatus | 'checking'>('checking')
  const mode = ref<CallTalkMode>('push')
  const sendingTurn = ref(false)
  const speaker = shallowRef<CallSpeaker | null>(null)
  const listener = shallowRef<CallListener | null>(null)
  const spoken = new Set<number>()
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let lastSeen = 0
  let generation = 0

  const phase = computed(() => {
    if (starting.value) return 'starting'
    if (!call.value) return 'idle'
    if (call.value.status === 'RINGING') return 'ringing'
    if (call.value.status === 'CONNECTED') return 'connected'
    return 'ended'
  })
  const live = computed(
    () => phase.value === 'ringing' || phase.value === 'connected',
  )
  const canListen = computed(
    () =>
      speechStatus.value === 'available' ||
      speechStatus.value === 'downloadable' ||
      speechStatus.value === 'downloading',
  )
  const partnerExpression = computed(() => {
    const art = chat.active?.expressionArt ?? {}
    const last = [...turns.value]
      .reverse()
      .find((row) => row.sender === 'PARTNER' && row.expression)
    const wanted = thinking.value ? 'THINKING' : last?.expression
    return (
      (wanted && art[wanted]) ||
      art.NEUTRAL ||
      chat.active?.partner.imagePath ||
      null
    )
  })
  const voices = CHAT_CALL_VOICES

  function ensureSpeaker() {
    if (speaker.value) return speaker.value
    speaker.value = createCallSpeaker({
      onState: (state, engine) => {
        voiceState.value = state
        voiceEngine.value = engine
      },
      onProgress: (percent) => {
        voiceProgress.value = percent
      },
      mouth: useSerendipityMouthStore(),
      onSpeaking: (next) => {
        const was = speaking.value
        speaking.value = next
        if (
          was &&
          !next &&
          mode.value === 'hands-free' &&
          phase.value === 'connected'
        )
          void listen()
      },
    })
    return speaker.value
  }

  function ensureListener() {
    if (listener.value) return listener.value
    listener.value = createCallListener({
      onHeard: (text) => {
        heard.value = text
      },
      onTurn: (text) => {
        void sendTurn(text)
      },
      onListening: (next) => {
        listening.value = next
      },
      onSpeech: () => {
        if (speaking.value) speaker.value?.stop()
      },
      onProblem: (message) => {
        problem.value = message
      },
    })
    return listener.value
  }

  function loadMode() {
    const id = user.user?.id
    if (!import.meta.client || !id) return
    try {
      const saved = window.localStorage.getItem(modeKey(id))
      mode.value = saved === 'hands-free' ? 'hands-free' : 'push'
    } catch {
      mode.value = 'push'
    }
  }

  function setMode(next: CallTalkMode) {
    mode.value = next
    const id = user.user?.id
    if (import.meta.client && id)
      try {
        window.localStorage.setItem(modeKey(id), next)
      } catch {
        problem.value = 'This browser could not remember the talk mode.'
      }
    if (next === 'hands-free' && phase.value === 'connected' && !speaking.value)
      void listen()
    if (next === 'push') listener.value?.cancel()
  }

  function stopPolling() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
  }

  function schedulePoll() {
    stopPolling()
    if (!import.meta.client || !live.value) return
    pollTimer = setTimeout(() => void poll(), CHAT_CALL_POLL_MS)
  }

  async function checkSpeech() {
    speechStatus.value = 'checking'
    speechStatus.value = await ensureListener().status()
  }

  async function installSpeech() {
    speechStatus.value = 'downloading'
    const ok = await ensureListener().install()
    speechStatus.value = ok ? 'available' : await ensureListener().status()
  }

  function adopt(next: ChatCallState) {
    call.value = next
    if (isCallVoice(next.voice)) voice.value = next.voice
  }

  function speakNew(rows: ChatFriendMessage[], join: boolean) {
    for (const row of rows) {
      if (row.sender !== 'PARTNER' || spoken.has(row.id)) continue
      spoken.add(row.id)
      if (!join) void ensureSpeaker().speak(row.content, voice.value)
    }
  }

  function mergeTurns(rows: ChatFriendMessage[]) {
    if (!rows.length) return
    const known = new Set(turns.value.map((row) => row.id))
    const fresh = rows.filter((row) => !known.has(row.id))
    const updated = turns.value.map(
      (row) => rows.find((item) => item.id === row.id) ?? row,
    )
    turns.value = [...updated, ...fresh].sort((a, b) => a.id - b.id)
    lastSeen = Math.max(lastSeen, ...rows.map((row) => row.id))
  }

  async function poll(join = false) {
    const current = call.value
    if (!current) return
    const turn = generation
    const response = await performFetch<CallPoll>(
      `/api/chat-calls/${current.id}?after=${join ? 0 : lastSeen}`,
      { cache: 'no-store' },
    )
    if (turn !== generation) return
    if (!response.success || !response.data) {
      problem.value = response.message || 'The call line is crackly.'
      schedulePoll()
      return
    }
    const wasRinging = call.value?.status === 'RINGING'
    adopt(response.data.call)
    thinking.value = response.data.thinking
    mergeTurns(response.data.messages)
    speakNew(response.data.messages, join)
    if (response.data.call.status === 'ENDED') {
      finish(response.data.call.endReason)
      return
    }
    if (
      wasRinging &&
      response.data.call.status === 'CONNECTED' &&
      mode.value === 'hands-free' &&
      !speaking.value
    )
      void listen()
    schedulePoll()
  }

  function resetCall() {
    generation++
    stopPolling()
    turns.value = []
    spoken.clear()
    lastSeen = 0
    thinking.value = false
    heard.value = ''
    problem.value = ''
    endedLine.value = ''
  }

  function finish(reason: string | null) {
    stopPolling()
    listener.value?.dispose()
    listener.value = null
    listening.value = false
    heard.value = ''
    thinking.value = false
    const line = callEndLine(parseEndReason(reason))
    endedLine.value = line || 'Call ended.'
    void chat.refreshActive()
  }

  async function startCall(threadId?: number) {
    const id = threadId ?? chat.active?.thread.id
    if (!id || starting.value || live.value) return false
    if (chat.active?.thread.id !== id) await chat.openThread(id)
    resetCall()
    loadMode()
    starting.value = true
    try {
      const speakerReady = ensureSpeaker()
      speakerReady.unlock()
      void speakerReady.prepare()
      void checkSpeech()
      const response = await performFetch<{ call: ChatCallState }>(
        '/api/chat-calls',
        { method: 'POST', body: JSON.stringify({ threadId: id }) },
      )
      if (!response.success || !response.data) {
        problem.value = response.message || 'The call did not go through.'
        call.value = null
        return false
      }
      adopt(response.data.call)
    } finally {
      starting.value = false
    }
    await poll()
    return true
  }

  async function resume(callId: number) {
    if (call.value?.id === callId && live.value) return
    resetCall()
    loadMode()
    call.value = {
      id: callId,
      threadId: chat.active?.thread.id ?? 0,
      status: 'RINGING',
      artWasBusy: false,
      createdAt: new Date().toISOString(),
      connectedAt: null,
      endedAt: null,
      endReason: null,
      turnCount: 0,
      voice: voice.value,
      protectArt: false,
    }
    ensureSpeaker().unlock()
    void ensureSpeaker().prepare()
    void checkSpeech()
    await poll(true)
  }

  async function listen() {
    if (phase.value !== 'connected' || sendingTurn.value) return false
    if (speaking.value) speaker.value?.stop()
    problem.value = ''
    return ensureListener().start(mode.value)
  }

  function sendHeard() {
    listener.value?.send()
  }

  async function sendTurn(text: string) {
    const current = call.value
    const content = text.replace(/\s+/g, ' ').trim()
    if (!current || phase.value !== 'connected' || !content) return false
    if (isHangUpPhrase(content)) {
      await hangUp()
      return true
    }
    if (content.length > CHAT_CALL_MAX_TURN) {
      problem.value = 'That was a long one. Try saying it in shorter parts.'
      return false
    }
    const placeholder: ChatFriendMessage = {
      id: -Date.now(),
      createdAt: new Date().toISOString(),
      sender: 'USER',
      kind: 'CALL',
      content,
      expression: null,
      status: 'SENDING',
      error: null,
      pending: true,
    }
    turns.value = [...turns.value, placeholder]
    sendingTurn.value = true
    thinking.value = true
    try {
      const response = await performFetch<{ saved: boolean; queued: boolean }>(
        `/api/chat-calls/${current.id}/turn`,
        {
          method: 'POST',
          body: JSON.stringify({ content, requestId: crypto.randomUUID() }),
        },
        2,
      )
      if (!response.success) {
        turns.value = turns.value.filter((row) => row !== placeholder)
        problem.value = response.message || 'That did not reach them.'
        thinking.value = false
        return false
      }
      return true
    } finally {
      sendingTurn.value = false
      stopPolling()
      await poll()
      turns.value = turns.value.filter((row) => row !== placeholder)
    }
  }

  async function hangUp() {
    const current = call.value
    if (!current) return
    speaker.value?.stop()
    if (live.value) {
      const response = await performFetch<{ call: ChatCallState }>(
        `/api/chat-calls/${current.id}/end`,
        { method: 'POST', body: JSON.stringify({ reason: 'HUNG_UP' }) },
      )
      if (response.success && response.data) adopt(response.data.call)
      else if (call.value) call.value = { ...call.value, status: 'ENDED' }
    }
    finish(call.value?.endReason ?? 'HUNG_UP')
  }

  function dismiss() {
    if (live.value) return
    resetCall()
    call.value = null
  }

  async function setVoice(next: ChatCallVoice) {
    const threadId = call.value?.threadId || chat.active?.thread.id
    voice.value = next
    if (!threadId) return
    const response = await performFetch<{ voice: ChatCallVoice }>(
      `/api/chat-threads/${threadId}/call-voice`,
      { method: 'PATCH', body: JSON.stringify({ voice: next }) },
    )
    if (!response.success) problem.value = response.message || ''
  }

  function useDeviceVoice() {
    speaker.value?.dispose()
    speaker.value = null
    void ensureSpeaker().prepare(true)
  }

  function previewVoice() {
    const name = chat.active?.partner.name || 'your friend'
    void ensureSpeaker().speak('Hi, this is ' + name + '.', voice.value)
  }

  return {
    call,
    turns,
    phase,
    live,
    starting,
    thinking,
    speaking,
    listening,
    heard,
    problem,
    endedLine,
    voice,
    voices,
    voiceState,
    voiceEngine,
    voiceProgress,
    speechStatus,
    canListen,
    mode,
    sendingTurn,
    partnerExpression,
    startCall,
    resume,
    listen,
    sendHeard,
    sendTurn,
    hangUp,
    dismiss,
    setMode,
    setVoice,
    useDeviceVoice,
    previewVoice,
    installSpeech,
  }
})
