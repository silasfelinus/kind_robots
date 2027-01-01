<template>
  <div
    ref="root"
    class="flex w-full flex-col"
    :class="mine ? 'items-end' : 'items-start'"
  >
    <chat-friend-picture
      v-if="message.picture"
      :thread-id="threadId"
      :message-id="message.id"
      :drawn="message.picture.drawn"
    />
    <chat-friend-file
      v-if="message.file"
      :file="message.file"
      :thread-id="threadId"
      :message-id="message.id"
    />
    <div
      class="flex w-full items-center gap-0.5"
      :class="[mine ? 'flex-row-reverse' : '', badge ? 'mb-3' : '']"
    >
      <div class="relative max-w-[min(85%,calc(100%-4.75rem))]">
        <p
          class="cursor-pointer whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          :class="[
            mine
              ? 'rounded-br-md bg-primary text-primary-content'
              : 'rounded-bl-md bg-base-300',
            message.kind === 'CALL' ? 'italic opacity-80' : '',
          ]"
          :title="message.kind === 'CALL' ? 'Said on a call' : undefined"
          role="button"
          tabindex="0"
          :aria-expanded="open"
          data-testid="chat-friend-text"
          @click="toggle"
          @keydown.enter.prevent="emit('toggle')"
          @keydown.space.prevent="emit('toggle')"
        >
          {{ message.choices?.question ?? message.content }}
        </p>
        <span
          v-if="badge"
          class="absolute -bottom-3.5 rounded-full border border-base-content/15 bg-base-100 px-1.5 text-base leading-6 shadow"
          :class="mine ? 'left-1' : 'right-1'"
          role="img"
          :aria-label="badgeLabel"
          data-testid="chat-friend-reaction"
          >{{ badge }}</span
        >
      </div>
      <div v-if="!message.pending" class="flex shrink-0">
        <button
          v-if="!mine"
          type="button"
          class="grid size-9 place-items-center rounded-full text-base-content/90 hover:bg-base-content/10 hover:text-base-content"
          :class="reacting ? 'bg-base-content/10 text-base-content' : ''"
          aria-label="React"
          title="React"
          :aria-expanded="reacting"
          data-testid="chat-friend-react-button"
          @click="reacting = !reacting"
        >
          <icon name="kind-icon:emoji" class="size-5" />
        </button>
        <button
          type="button"
          class="grid size-9 place-items-center rounded-full text-lg leading-none font-black text-base-content/90 hover:bg-base-content/10 hover:text-base-content"
          aria-label="More about this text"
          title="More"
          :aria-expanded="open"
          data-testid="chat-friend-more-button"
          @click="emit('toggle')"
        >
          ⋯
        </button>
      </div>
    </div>
    <div
      v-if="!mine && (reacting || open)"
      class="mt-1 flex max-w-full flex-wrap rounded-3xl border border-base-content/15 bg-base-100 px-1 shadow"
      role="group"
      aria-label="React to this text"
      data-testid="chat-friend-react-row"
    >
      <button
        v-for="reaction in CHAT_REACTIONS"
        :key="reaction"
        type="button"
        class="grid size-11 place-items-center rounded-full text-xl hover:bg-base-content/10"
        :class="message.reaction === reaction ? 'bg-primary/30' : ''"
        :aria-label="'React with ' + reactionName(reaction)"
        :aria-pressed="message.reaction === reaction"
        @click="react(reaction)"
      >
        {{ reaction }}
      </button>
    </div>
    <chat-friend-choices
      v-if="message.choices"
      :message-id="message.id"
      :choices="message.choices"
    />
    <chat-friend-drawing
      v-if="message.drawing && message.drawing.state !== 'done'"
      :drawing="message.drawing"
    />
    <span
      v-if="receipt"
      class="px-2 pt-0.5 text-[11px]"
      :class="message.status === 'FAILED' ? 'kr-says-error' : ''"
      >{{ receipt }}</span
    >
    <div
      v-if="open"
      class="mt-1 flex max-w-full flex-col gap-1.5 rounded-xl bg-base-300/50 px-2 py-1.5 text-xs @lg:max-w-[85%]"
      data-testid="chat-friend-text-details"
    >
      <time class="px-1" :datetime="message.createdAt">{{ sentAt }}</time>
      <template v-if="!mine">
        <p v-if="loading" class="px-1 opacity-70" role="status">
          Loading details…
        </p>
        <p v-else-if="note" class="px-1 opacity-80">{{ note }}</p>
        <dl
          v-else
          class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 px-1"
          data-testid="chat-friend-reply-details"
        >
          <template v-for="row in rows" :key="row.label">
            <dt class="opacity-70">{{ row.label }}</dt>
            <dd class="break-words font-semibold tabular-nums">
              {{ row.value }}
            </dd>
          </template>
        </dl>
        <button
          type="button"
          class="btn btn-outline btn-sm min-h-11 self-start"
          :disabled="chat.branching"
          data-testid="chat-friend-branch"
          @click="chat.branchFrom(message.id)"
        >
          {{ chat.branching ? 'Starting…' : 'New thread from here' }}
        </button>
      </template>
      <button
        v-if="!removing"
        type="button"
        class="btn btn-ghost btn-sm min-h-11 self-start"
        data-testid="chat-friend-delete-text"
        @click="removing = true"
      >
        <icon name="kind-icon:trash" class="size-4" />
        Delete
      </button>
      <div
        v-else
        class="flex flex-wrap items-center gap-2 px-1"
        role="group"
        aria-label="Delete this text"
      >
        <span class="w-full">
          Delete this text{{ message.file ? ' and its file' : '' }} for good?
          What {{ partnerName }} already remembers stays under Conversation
          memory.
        </span>
        <button
          type="button"
          class="btn btn-error btn-sm min-h-11"
          :disabled="chat.deleting"
          data-testid="chat-friend-delete-text-confirm"
          @click="chat.deleteText(message.id)"
        >
          {{ chat.deleting ? 'Deleting…' : 'Delete text' }}
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm min-h-11"
          :disabled="chat.deleting"
          @click="removing = false"
        >
          Keep it
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  useChatFriendStore,
  type ChatFriendMessage,
} from '@/stores/chatFriendStore'
import {
  CHAT_REACTIONS,
  CHAT_SEEN_REACTION,
  reactionName,
  type ChatReaction,
} from '@/utils/chatReactions'
import {
  replyDetailRows,
  type ChatReplyDetails,
} from '@/utils/chatReplyDetails'

const props = defineProps<{
  message: ChatFriendMessage
  threadId: number
  partnerName: string
  open: boolean
}>()
const emit = defineEmits<{ toggle: [] }>()

const chat = useChatFriendStore()
const root = ref<HTMLElement | null>(null)
const details = ref<ChatReplyDetails | null>(null)
const loading = ref(false)
const reacting = ref(false)
const removing = ref(false)

const mine = computed(() => props.message.sender === 'USER')
const latest = computed(() => props.message.id === chat.lastUserTextId)
const badge = computed(() => {
  const { message } = props
  if (message.reaction) return message.reaction
  const seen =
    message.status === 'READ' || (message.status === 'DONE' && latest.value)
  return mine.value && seen && message.kind !== 'CALL' ? CHAT_SEEN_REACTION : ''
})
const badgeLabel = computed(
  () =>
    (mine.value ? props.partnerName : 'You') +
    ' reacted: ' +
    reactionName(badge.value),
)
const receipt = computed(() => {
  const { message } = props
  if (!mine.value || message.kind === 'CALL') return ''
  if (message.pending) return 'Sending…'
  if (message.status === 'FAILED') return message.error || 'Not delivered'
  return latest.value && message.status === 'DELIVERED' ? 'Delivered' : ''
})
const sentAt = computed(() =>
  new Date(props.message.createdAt).toLocaleString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }),
)
const rows = computed(() =>
  details.value ? replyDetailRows(details.value) : [],
)
const note = computed(() => {
  if (!details.value) return 'Could not load how this was written.'
  if (details.value.source === 'service')
    return 'Answered by a live service check, not a text model.'
  return details.value.source === 'unknown'
    ? 'How this was written was not recorded.'
    : ''
})

function toggle() {
  if (!window.getSelection()?.toString()) emit('toggle')
}

function react(reaction: ChatReaction) {
  reacting.value = false
  void chat.react(
    props.message.id,
    props.message.reaction === reaction ? null : reaction,
  )
}

async function reveal() {
  await nextTick()
  root.value?.scrollIntoView({ block: 'nearest' })
}

watch(reacting, (shown) => {
  if (shown) void reveal()
})

watch(
  () => props.open,
  async (open) => {
    removing.value = false
    if (!open) return
    void reveal()
    if (mine.value || details.value) return
    loading.value = true
    details.value = await chat.loadReplyDetails(props.message.id)
    loading.value = false
    void reveal()
  },
)
</script>
