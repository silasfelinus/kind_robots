<template>
  <div
    v-if="state.open"
    class="mt-1.5 flex w-full max-w-md flex-col gap-1.5"
    role="group"
    :aria-label="'Answers to: ' + choices.question"
    data-testid="chat-friend-choices"
  >
    <button
      v-for="(option, index) in choices.options"
      :key="index"
      type="button"
      class="flex min-h-11 w-full items-center gap-2.5 rounded-xl border border-base-content/30 bg-base-100 px-3 py-2 text-left text-sm text-base-content hover:border-base-content/70 hover:bg-base-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
      :disabled="blocked"
      data-testid="chat-friend-choice"
      @click="chat.send(choiceSays(option))"
    >
      <span
        class="size-5 shrink-0 rounded-full border-2 border-base-content/60"
        aria-hidden="true"
      />
      <span class="min-w-0 break-words">{{ option.label }}</span>
    </button>
    <form
      v-if="choices.from === 'model'"
      class="flex items-center gap-1.5"
      data-testid="chat-friend-own-answer"
      @submit.prevent="sendOwn"
    >
      <input
        v-model="own"
        type="text"
        class="input input-bordered min-h-11 w-full min-w-0 flex-1 rounded-xl text-base text-base-content placeholder:text-base-content/75"
        :maxlength="CHAT_FRIEND_MAX_TEXT"
        placeholder="Or write your own"
        aria-label="Write your own answer"
        :disabled="!chat.enabled"
      />
      <button
        type="submit"
        class="btn btn-primary size-11 min-h-11 shrink-0 p-0"
        aria-label="Send your own answer"
        :disabled="blocked || !own.trim()"
      >
        <icon name="kind-icon:send" class="size-4" />
      </button>
    </form>
  </div>
  <ul
    v-else
    class="mt-1 flex w-full max-w-md flex-col gap-0.5 px-2 text-sm text-base-content/90"
    :aria-label="'Answers to: ' + choices.question"
    data-testid="chat-friend-choices-closed"
  >
    <li
      v-for="(option, index) in choices.options"
      :key="index"
      class="flex items-start gap-2"
      :class="state.picked === index ? 'font-bold text-base-content' : ''"
    >
      <span
        class="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-base-content/60"
        aria-hidden="true"
      >
        <span
          v-if="state.picked === index"
          class="size-2 rounded-full bg-base-content"
        />
      </span>
      <span class="min-w-0 break-words"
        >{{ option.label
        }}<span v-if="state.picked === index" class="sr-only">
          (your answer)</span
        ></span
      >
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import { CHAT_FRIEND_MAX_TEXT } from '@/utils/chatFriend'
import {
  choiceSays,
  choicesState,
  type ChatChoices,
} from '@/utils/chatChoices'

const props = defineProps<{ messageId: number; choices: ChatChoices }>()

const chat = useChatFriendStore()
const own = ref('')
const state = computed(() =>
  choicesState(chat.activeMessages, props.messageId, props.choices),
)
const blocked = computed(() => !chat.enabled || chat.sending)

async function sendOwn() {
  const text = own.value
  if (blocked.value || !text.trim()) return
  if ((await chat.send(text)) && own.value === text) own.value = ''
}
</script>
