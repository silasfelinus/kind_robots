<template>
  <section class="mt-3 space-y-2 border-t border-base-300 pt-2">
    <button
      type="button"
      class="btn btn-sm btn-outline w-full"
      :disabled="busy"
      :aria-expanded="open"
      @click="toggle"
    >
      {{ open ? 'Hide feedback' : 'Votes, reactions & comments' }}
    </button>
    <template v-if="open">
      <p v-if="error" role="alert" class="text-xs text-error">{{ error }}</p>
      <p v-if="busy" role="status" class="text-xs opacity-70">
        Updating feedback…
      </p>
      <template v-if="feedback">
        <div class="flex flex-wrap gap-1">
          <button
            type="button"
            class="btn btn-sm"
            :class="feedback.mine.vote === 1 ? 'btn-primary' : 'btn-outline'"
            :aria-pressed="feedback.mine.vote === 1"
            :disabled="busy"
            @click="vote(1)"
          >
            ▲ {{ feedback.up }}
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :class="feedback.mine.vote === -1 ? 'btn-primary' : 'btn-outline'"
            :aria-pressed="feedback.mine.vote === -1"
            :disabled="busy"
            @click="vote(-1)"
          >
            ▼ {{ feedback.down }}
          </button>
          <button
            type="button"
            class="btn btn-sm btn-ghost"
            :disabled="busy"
            @click="load()"
          >
            Refresh
          </button>
        </div>
        <div class="flex flex-wrap gap-1">
          <button
            v-for="reaction in DREAM_WORKSHOP_REACTIONS"
            :key="reaction"
            type="button"
            class="btn btn-xs"
            :class="
              feedback.mine.reaction === reaction
                ? 'btn-primary'
                : 'btn-outline'
            "
            :aria-pressed="feedback.mine.reaction === reaction"
            :disabled="busy"
            @click="react(reaction)"
          >
            {{ labels[reaction] }} {{ feedback.reactions[reaction] }}
          </button>
        </div>
        <div class="space-y-2">
          <article
            v-for="entry in feedback.comments"
            :key="entry.id"
            class="rounded-md bg-base-100 p-2"
          >
            <p class="text-xs font-semibold">
              {{ entry.author }}<span v-if="entry.mine"> (you)</span>
            </p>
            <p class="whitespace-pre-wrap break-words text-sm">
              {{ entry.body }}
            </p>
          </article>
          <p v-if="!feedback.comments.length" class="text-xs opacity-70">
            No comments yet.
          </p>
          <button
            v-if="feedback.nextBefore !== null"
            type="button"
            class="btn btn-xs btn-ghost"
            :disabled="busy"
            @click="load(feedback.nextBefore)"
          >
            Older comments
          </button>
        </div>
        <label class="block text-xs font-semibold"
          >Shared comment
          <textarea
            v-model="body"
            rows="2"
            maxlength="1000"
            class="textarea textarea-bordered w-full"
            :disabled="busy"
            placeholder="A thought for the workshop…"
          />
        </label>
        <p class="text-xs opacity-70">
          Visible to eligible workshop members. Feedback does not change the
          owner's pitches or queue.
        </p>
        <button
          type="button"
          class="btn btn-sm btn-primary"
          :disabled="busy || !body.trim()"
          @click="comment"
        >
          Post comment
        </button>
      </template>
      <button
        v-else-if="!busy"
        type="button"
        class="btn btn-xs btn-outline"
        @click="load()"
      >
        Try again
      </button>
    </template>
  </section>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  DREAM_WORKSHOP_REACTIONS,
  type DreamWorkshopFeedback,
  type DreamWorkshopAction,
  type DreamWorkshopReaction,
} from '@/utils/dailyDreamWorkshopFeedback'

const props = defineProps<{ requestId: number; isMature: boolean }>()
const user = useUserStore()
const open = ref(false)
const busy = ref(false)
const error = ref('')
const feedback = ref<DreamWorkshopFeedback | null>(null)
const body = ref('')
const labels: Record<DreamWorkshopReaction, string> = {
  LOVED: 'Love',
  CLAPPED: 'Applaud',
  BOOED: 'Boo',
  HATED: 'Dislike',
  NEUTRAL: 'Neutral',
  FLAGGED: 'Flag',
}
let epoch = 0
let commentKey = ''
let lastBody = ''
function eligible() {
  return (
    user.isLoggedIn &&
    (user.isFamily || user.isAdmin) &&
    (!props.isMature || user.showMature)
  )
}
function reset() {
  epoch++
  open.value = false
  busy.value = false
  error.value = ''
  feedback.value = null
  body.value = ''
  commentKey = ''
  lastBody = ''
}
watch(
  () =>
    [
      props.requestId,
      props.isMature,
      user.userId,
      user.isLoggedIn,
      user.isFamily,
      user.isAdmin,
      user.showMature,
    ].join(':'),
  reset,
  { flush: 'sync' },
)
onBeforeUnmount(reset)
async function run(action?: DreamWorkshopAction, before = 0) {
  if (busy.value || !open.value || !eligible()) return
  const current = epoch
  busy.value = true
  error.value = ''
  if (!action && !before) feedback.value = null
  try {
    const result = await performFetch<DreamWorkshopFeedback>(
      '/api/daily-dream-studio/requests/' +
        props.requestId +
        '/feedback?before=' +
        before,
      action
        ? { method: 'POST', body: JSON.stringify(action), cache: 'no-store' }
        : { cache: 'no-store' },
    )
    if (current !== epoch || !eligible() || !open.value) return
    if (!result.success || !result.data) {
      feedback.value = null
      throw new Error(result.message || 'Feedback unavailable.')
    }
    const next = result.data
    if (before && feedback.value) {
      const merged = new Map(
        feedback.value.comments.map((row) => [row.id, row]),
      )
      for (const row of next.comments) merged.set(row.id, row)
      next.comments = [...merged.values()]
    }
    feedback.value = next
    if (action?.action === 'comment') {
      body.value = ''
      commentKey = ''
      lastBody = ''
    }
  } catch (reason) {
    if (current === epoch) {
      feedback.value = null
      error.value =
        reason instanceof Error ? reason.message : 'Feedback unavailable.'
    }
  } finally {
    if (current === epoch) busy.value = false
  }
}
function toggle() {
  if (open.value) reset()
  else {
    open.value = true
    void run()
  }
}
function load(before = 0) {
  void run(undefined, before)
}
function vote(value: -1 | 1) {
  void run({
    action: 'vote',
    vote: feedback.value?.mine.vote === value ? 0 : value,
  })
}
function react(value: DreamWorkshopReaction) {
  void run({
    action: 'reaction',
    reaction: feedback.value?.mine.reaction === value ? null : value,
  })
}
function comment() {
  const text = body.value.trim()
  if (!text) return
  if (!commentKey || text !== lastBody) {
    commentKey = crypto.randomUUID()
    lastBody = text
  }
  void run({ action: 'comment', commentKey, body: text })
}
</script>
