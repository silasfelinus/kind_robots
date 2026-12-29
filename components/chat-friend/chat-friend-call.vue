<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2 rounded-2xl bg-base-300/50 p-3"
    aria-label="Voice call"
    data-testid="chat-friend-call"
  >
    <div class="flex items-center gap-3">
      <div class="w-20 shrink-0 @lg:w-28">
        <chat-friend-avatar
          :src="call.partnerExpression"
          :name="partnerName"
          :companion="companion"
          size="lg"
        />
      </div>
      <div class="min-w-0 flex-1">
        <p class="truncate text-lg font-black">{{ partnerName }}</p>
        <p
          class="text-sm"
          :class="call.phase === 'ended' ? 'text-base-content/70' : ''"
          aria-live="polite"
          data-testid="chat-friend-call-status"
        >
          {{ statusLine }}
        </p>
        <p
          v-if="call.live"
          class="badge badge-warning badge-sm mt-1 gap-1"
          data-testid="chat-friend-call-art-chip"
        >
          <icon name="kind-icon:pause" class="size-3" />
          Art paused for this call
        </p>
      </div>
    </div>

    <p v-if="voiceLine" class="text-xs text-base-content/70">
      {{ voiceLine }}
    </p>

    <ol
      ref="scroller"
      class="kr-scroll flex min-h-0 flex-1 flex-col gap-1.5 rounded-xl bg-base-200/60 p-2"
      aria-label="Call transcript"
    >
      <li
        v-for="turn in call.turns"
        :key="turn.id"
        class="flex"
        :class="turn.sender === 'USER' ? 'justify-end' : 'justify-start'"
      >
        <p
          class="max-w-[85%] rounded-2xl px-3 py-1.5 text-sm"
          :class="
            turn.sender === 'USER'
              ? 'rounded-br-md bg-primary/80 text-primary-content'
              : 'rounded-bl-md bg-base-300'
          "
        >
          {{ turn.content }}
        </p>
      </li>
      <li v-if="call.thinking" class="flex justify-start">
        <span class="rounded-2xl rounded-bl-md bg-base-300 px-3 py-1.5 text-xs">
          {{ partnerName }} is thinking…
        </span>
      </li>
      <li v-if="call.opening" class="flex justify-end">
        <p
          class="max-w-[85%] rounded-2xl rounded-br-md bg-primary/50 px-3 py-1.5 text-sm text-primary-content"
          data-testid="chat-friend-call-opening"
        >
          {{ call.opening }}
        </p>
      </li>
      <li v-if="call.heard" class="flex justify-end">
        <p
          class="max-w-[85%] rounded-2xl border border-dashed border-primary px-3 py-1.5 text-sm italic"
          data-testid="chat-friend-call-heard"
        >
          {{ call.heard }}
        </p>
      </li>
    </ol>

    <p v-if="call.problem" class="text-xs text-warning" role="status">
      {{ call.problem }}
    </p>

    <template v-if="call.phase === 'connected'">
      <div class="flex flex-wrap items-center justify-center gap-2">
        <template v-if="call.canListen">
          <button
            v-if="!call.listening && !call.heard"
            type="button"
            class="btn btn-primary btn-lg gap-2 rounded-full"
            :disabled="call.sendingTurn"
            data-testid="chat-friend-call-talk"
            @click="call.listen()"
          >
            <icon name="kind-icon:microphone" class="size-5" />
            {{ call.speaking ? 'Talk over' : 'Talk' }}
          </button>
          <button
            v-else-if="call.talkMode === 'push'"
            type="button"
            class="btn btn-success btn-lg gap-2 rounded-full"
            data-testid="chat-friend-call-send"
            @click="call.sendHeard()"
          >
            <icon name="kind-icon:send" class="size-5" />
            Done talking
          </button>
          <p v-else class="text-sm font-semibold text-success">
            Listening… pause when you are done
          </p>
        </template>
        <button
          v-if="call.speechStatus === 'downloadable'"
          type="button"
          class="btn btn-outline btn-sm"
          @click="call.installSpeech()"
        >
          Set up speech on this device
        </button>
      </div>
      <p
        v-if="call.conversation"
        class="text-center text-xs text-base-content/70"
        data-testid="chat-friend-call-conversation"
      >
        Keep talking, no wake word needed. Say goodbye to finish.
      </p>
      <p
        v-if="!call.canListen && call.speechStatus !== 'checking'"
        class="text-center text-xs text-base-content/70"
      >
        This browser cannot hear you on the device, so type your side and
        {{ partnerName }} still talks back.
      </p>
      <form class="flex items-center gap-2" @submit.prevent="sendTyped">
        <input
          v-model="typed"
          type="text"
          class="input input-bordered input-sm flex-1"
          :maxlength="CHAT_CALL_MAX_TURN"
          :placeholder="'Type to ' + partnerName"
          aria-label="Type a turn"
        />
        <button
          type="submit"
          class="btn btn-ghost btn-sm btn-square"
          aria-label="Say it"
          :disabled="!typed.trim() || call.sendingTurn"
        >
          <icon name="kind-icon:send" class="size-4" />
        </button>
      </form>
      <div
        class="flex flex-wrap items-center justify-center gap-3 text-xs"
        role="radiogroup"
        aria-label="How to talk"
      >
        <label class="flex items-center gap-1">
          <input
            type="radio"
            class="radio radio-xs"
            name="chat-call-mode"
            :checked="call.talkMode === 'push'"
            @change="call.setMode('push')"
          />
          Tap to talk
        </label>
        <label class="flex items-center gap-1">
          <input
            type="radio"
            class="radio radio-xs"
            name="chat-call-mode"
            :checked="call.talkMode === 'hands-free'"
            @change="call.setMode('hands-free')"
          />
          Hands-free
        </label>
      </div>
    </template>

    <details v-if="call.phase !== 'ended'" class="text-xs">
      <summary class="cursor-pointer select-none">
        {{ partnerName }}'s voice
      </summary>
      <div class="mt-2 flex flex-wrap items-center gap-2">
        <select
          class="select select-bordered select-xs"
          :value="call.voice"
          aria-label="Call voice"
          @change="pickVoice"
        >
          <option v-for="item in call.voices" :key="item.id" :value="item.id">
            {{ item.label }}
          </option>
        </select>
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          @click="call.previewVoice()"
        >
          <icon name="kind-icon:volume" class="size-3" />
          Hear it
        </button>
        <button
          v-if="call.voiceEngine === 'kokoro'"
          type="button"
          class="btn btn-ghost btn-xs"
          @click="call.useDeviceVoice()"
        >
          Use this device's voice
        </button>
      </div>
    </details>

    <div class="flex justify-center gap-2">
      <button
        v-if="call.live || call.phase === 'starting'"
        type="button"
        class="btn btn-error gap-2 rounded-full"
        data-testid="chat-friend-call-hang-up"
        :disabled="call.phase === 'starting'"
        @click="call.hangUp()"
      >
        <icon name="kind-icon:phone" class="size-4 rotate-[135deg]" />
        Hang up
      </button>
      <template v-else>
        <button type="button" class="btn btn-ghost" @click="call.dismiss()">
          Back to texts
        </button>
        <button
          type="button"
          class="btn btn-primary gap-2"
          @click="call.startCall(threadId)"
        >
          <icon name="kind-icon:phone" class="size-4" />
          Call again
        </button>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useChatFriendCallStore } from '@/stores/chatFriendCallStore'
import { CHAT_CALL_MAX_TURN, isCallVoice } from '@/utils/chatFriendCall'
import type { Companion } from '@/utils/voiceNote'

const props = defineProps<{
  partnerName: string
  threadId: number
  companion?: Companion
}>()
const call = useChatFriendCallStore()
const typed = ref('')
const scroller = ref<HTMLElement | null>(null)
const now = ref(Date.now())
let clock: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  clock = setInterval(() => {
    now.value = Date.now()
  }, 1000)
})
onBeforeUnmount(() => {
  if (clock) clearInterval(clock)
})

const elapsed = computed(() => {
  const start = call.call?.connectedAt
  if (!start) return ''
  const seconds = Math.max(
    0,
    Math.floor((now.value - new Date(start).getTime()) / 1000),
  )
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
})

const statusLine = computed(() => {
  const name = props.partnerName
  if (call.phase === 'starting') return 'Calling ' + name + '…'
  if (call.phase === 'ringing')
    return 'Ringing… art is finishing its current picture first.'
  if (call.phase === 'connected') {
    if (call.speaking) return name + ' is talking · ' + elapsed.value
    if (call.listening) return 'Listening · ' + elapsed.value
    return 'On the call · ' + elapsed.value
  }
  return call.endedLine || 'Call ended.'
})

const voiceLine = computed(() => {
  if (call.phase === 'ended') return ''
  if (call.voiceState === 'loading')
    return (
      'Getting ' +
      props.partnerName +
      "'s voice ready on this device" +
      (call.voiceProgress ? ' · ' + call.voiceProgress + '%' : '…') +
      ' The first call downloads it once.'
    )
  if (call.voiceState === 'failed')
    return 'No voice could play here, so replies show as words only.'
  if (call.voiceEngine === 'device')
    return "Using this device's built-in voice."
  return ''
})

function pickVoice(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  if (isCallVoice(value)) void call.setVoice(value)
}

async function sendTyped() {
  const text = typed.value
  if (!text.trim()) return
  typed.value = ''
  const ok = await call.sendTurn(text)
  if (!ok && !typed.value) typed.value = text
}

watch(
  () => call.turns.length + call.heard.length + (call.thinking ? 1 : 0),
  async () => {
    await nextTick()
    const el = scroller.value
    if (el) el.scrollTop = el.scrollHeight
  },
)
</script>
