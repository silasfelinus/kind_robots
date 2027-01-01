<template>
  <section
    v-if="detail"
    class="@container flex h-full min-h-0 flex-col gap-2 rounded-2xl border border-base-content/10 bg-base-200/40 p-2"
    aria-label="Conversation"
    data-testid="chat-friend-conversation"
  >
    <header
      data-chat-tools
      class="rounded-xl bg-base-300/60"
      :class="
        portalLayout
          ? 'relative z-10 grid shrink-0 gap-0.5 px-1'
          : 'flex flex-wrap items-center gap-1 px-2 py-1'
      "
    >
      <div
        v-if="portalLayout"
        class="relative z-20 flex min-w-0 items-center gap-1"
      >
        <slot name="thread-heading" />
      </div>
      <template v-else>
        <button
          type="button"
          class="btn btn-ghost btn-sm btn-square @3xl:hidden"
          aria-label="Back to chats"
          @click="chat.closeThread()"
        >
          <icon name="kind-icon:back" class="size-4" />
        </button>
        <div class="w-16 shrink-0 @lg:w-24">
          <chat-friend-avatar
            :src="chat.activeExpression"
            :name="detail.partner.name"
            :companion="detail.partner.companion"
            size="lg"
          />
        </div>
        <div class="min-w-0 flex-1 basis-48">
          <chat-friend-thread-title
            class="w-full text-lg font-black"
            :fallback="detail.partner.name"
          />
          <p class="truncate text-xs text-base-content/90">
            {{
              detail.thread.title
                ? detail.partner.name
                : detail.partner.label ||
                  (detail.partner.isPreset ? 'Preset' : 'Character')
            }}
            <template v-if="detail.thread.project">
              · {{ detail.thread.project.title }}</template
            >
          </p>
          <p
            class="mt-1 h-4 truncate text-xs"
            aria-live="polite"
            data-testid="chat-friend-activity"
          >
            {{ activityLine }}
          </p>
        </div>
      </template>
      <div
        :class="portalLayout ? 'flex min-w-0 items-center gap-2' : 'contents'"
      >
        <div v-if="portalLayout" ref="responderDock" class="min-w-0 flex-1" />
        <component
          :is="portalLayout ? 'details' : 'div'"
          :class="portalLayout ? 'relative shrink-0' : 'contents'"
        >
          <summary v-if="portalLayout" class="btn btn-ghost min-h-11 list-none">
            Options
          </summary>
          <div
            :class="
              portalLayout
                ? 'absolute end-0 z-20 flex min-w-40 flex-wrap gap-1 rounded-xl border border-base-300 bg-base-100 p-2 shadow-xl'
                : 'contents'
            "
          >
            <button
              v-if="!portalLayout"
              type="button"
              class="btn btn-primary btn-sm px-2"
              :title="'Start a new thread with ' + freshName"
              :disabled="startingFresh"
              data-testid="chat-friend-new-thread"
              @click="startFresh"
            >
              <icon name="kind-icon:add" class="size-4" />
              New thread
            </button>
            <button
              v-if="detail.calls?.available !== false"
              type="button"
              class="btn btn-ghost btn-sm btn-square"
              :aria-label="'Call ' + detail.partner.name"
              :title="callBlocked || 'Call ' + detail.partner.name"
              :disabled="
                !!callBlocked || call.live || call.phase === 'starting'
              "
              data-testid="chat-friend-call-button"
              @click="startCall"
            >
              <icon
                name="kind-icon:phone"
                class="size-5"
                :class="onCall ? 'text-success' : ''"
              />
            </button>
            <button
              v-if="voiceButton && detail.voiceSubject"
              type="button"
              class="btn btn-ghost btn-sm btn-square"
              :aria-label="'Voice settings for ' + detail.partner.name"
              title="Voice settings"
              aria-haspopup="dialog"
              data-testid="chat-friend-voice-button"
              @click="emit('voice')"
            >
              <icon name="kind-icon:volume-high" class="size-5" />
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm btn-square"
              :aria-label="
                detail.thread.isFavorite ? 'Unpin favorite' : 'Pin as favorite'
              "
              :title="
                detail.thread.isFavorite ? 'Unpin favorite' : 'Pin as favorite'
              "
              :aria-pressed="detail.thread.isFavorite"
              @click="chat.toggleFavorite(detail.thread.id)"
            >
              <icon
                name="kind-icon:star"
                class="size-5"
                :class="
                  detail.thread.isFavorite ? 'text-warning' : 'opacity-70'
                "
              />
            </button>
            <button
              v-if="!detail.guest"
              type="button"
              class="btn btn-ghost btn-sm btn-square"
              :class="{ 'btn-active': showCreative }"
              :aria-label="
                showCreative
                  ? 'Back to texts'
                  : 'Beliefs and work of ' + detail.partner.name
              "
              :title="showCreative ? 'Back to texts' : 'Beliefs and work'"
              :aria-pressed="showCreative"
              data-testid="chat-friend-creative-toggle"
              @click="toggleCreative"
            >
              <icon
                name="kind-icon:butterfly"
                class="size-5"
                :class="showCreative ? '' : 'opacity-70'"
              />
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm btn-square"
              :class="{ 'btn-active': showMemory }"
              :aria-label="
                showMemory
                  ? 'Back to texts'
                  : 'What ' + detail.partner.name + ' remembers'
              "
              :title="showMemory ? 'Back to texts' : 'Conversation memory'"
              :aria-pressed="showMemory"
              data-testid="chat-friend-memory-toggle"
              @click="toggleMemory"
            >
              <icon
                name="kind-icon:brain"
                class="size-5"
                :class="showMemory ? '' : 'opacity-70'"
              />
            </button>
          </div>
        </component>
        <button
          type="button"
          class="btn btn-ghost shrink-0"
          :class="portalLayout ? 'size-11' : 'btn-sm btn-square'"
          aria-label="Delete this chat"
          title="Delete this chat"
          :aria-expanded="deletingThread"
          data-testid="chat-friend-delete-thread-button"
          @click="deletingThread = !deletingThread"
        >
          <icon name="kind-icon:trash" class="size-5 text-base-content/90" />
        </button>
      </div>
    </header>

    <chat-friend-delete-thread
      v-if="deletingThread"
      class="shrink-0"
      :thread-id="detail.thread.id"
      :label="detail.thread.title || detail.partner.name"
      :partner-name="detail.partner.name"
      @close="deletingThread = false"
    />

    <div
      v-if="scene"
      class="flex items-start gap-2 rounded-2xl bg-base-300/40 px-3 py-2 text-xs"
      data-testid="chat-friend-scene"
    >
      <icon name="kind-icon:map-pin" class="mt-0.5 size-4 shrink-0" />
      <div class="min-w-0 flex-1">
        <p class="font-semibold">
          <span v-if="detail.thread.originLabel" class="font-black"
            >{{ detail.thread.originLabel }} ·
          </span>
          {{ scene.location.title }} · {{ scene.vibe.title }}
        </p>
        <p v-if="scene.hook" class="text-base-content/90 italic">
          {{ scene.hook }}
        </p>
        <p v-if="scene.handoff" class="text-base-content/90">
          Dropped by while you were chatting with
          <button
            v-if="hostThreadId"
            type="button"
            class="link"
            data-testid="chat-friend-visit-back"
            @click="chat.openThread(hostThreadId)"
          >
            {{ scene.handoff.fromName }}</button
          ><template v-else>{{ scene.handoff.fromName }}</template
          >, who is still there.
        </p>
      </div>
      <div v-if="dealt" class="flex shrink-0 gap-1">
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="!detail.enabled || !!chat.dealing"
          data-testid="chat-friend-encounter-next"
          @click="chat.nextEncounter(mode)"
        >
          <icon name="kind-icon:dice" class="size-3" />
          {{ chat.dealing ? 'Dealing…' : 'Next' }}
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="detail.thread.isFavorite"
          data-testid="chat-friend-encounter-keep"
          @click="chat.keepEncounter()"
        >
          <icon name="kind-icon:star" class="size-3" />
          {{ detail.thread.isFavorite ? 'Kept' : 'Keep' }}
        </button>
      </div>
    </div>

    <div
      v-if="isVoiceNote || (!portalLayout && user.isAdmin)"
      ref="responderRow"
      data-chat-tools
      class="flex flex-wrap items-center gap-2 rounded-2xl bg-base-300/40 px-3 py-1.5 text-xs"
    >
      <p
        v-if="isVoiceNote"
        class="flex min-w-0 flex-1 items-center gap-1"
        data-testid="chat-friend-voice-note"
      >
        <icon name="kind-icon:microphone" class="size-4 shrink-0" />
        Voice note from the Holodeck{{ spokenAt ? ' · ' + spokenAt : '' }}
      </p>
      <button
        v-if="isVoiceNote && user.isAdmin"
        type="button"
        class="btn btn-sm btn-outline min-h-9"
        :disabled="notebook.saving || voiceImportStatus === 'added'"
        @click="importVoiceTranscript"
      >
        {{
          voiceImportStatus === 'added'
            ? 'Added to notebook'
            : 'Add text to notebook'
        }}
      </button>
      <p
        v-if="isVoiceNote && voiceImportStatus === 'failed'"
        role="alert"
        class="kr-says-error"
      >
        Could not add this voice note. Try again.
      </p>
    </div>

    <Teleport v-if="responderTarget && user.isAdmin" :to="responderTarget">
      <div
        class="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_7.5rem] items-end gap-1.5 px-1 py-1"
        data-testid="chat-friend-reply-controls"
      >
        <label class="grid min-w-0 gap-0.5 text-xs font-semibold">
          <span>Reply model</span>
          <select
            class="select select-bordered select-sm min-h-9 w-full min-w-0"
            :value="detail.thread.responder ?? ''"
            :title="
              detail.thread.responder ||
              automaticResponder ||
              'No verified local model'
            "
            :disabled="replyControlsSaving"
            data-testid="chat-friend-responder"
            @change="pickResponder"
          >
            <option value="">
              {{
                automaticResponder ? 'Auto: ' + automaticResponder : 'Automatic'
              }}
            </option>
            <option
              v-if="missingSelectedResponder"
              :value="detail.thread.responder"
              disabled
            >
              {{ detail.thread.responder }} (unavailable)
            </option>
            <option
              v-for="choice in chat.responders"
              :key="choice.model"
              :value="choice.model"
              :disabled="!choice.ready"
            >
              {{ choice.model }}{{ choice.ready ? '' : ' (not running)' }}
            </option>
          </select>
        </label>
        <label class="grid min-w-0 gap-0.5 text-xs font-semibold">
          <span>Reply length</span>
          <select
            class="select select-bordered select-sm min-h-9 w-full min-w-0"
            :value="replyLengthValue"
            :disabled="replyControlsSaving"
            data-testid="chat-friend-reply-tokens"
            @change="pickReplyLength"
          >
            <option v-if="replyLengthValue === 'saved'" value="saved" disabled>
              Saved length
            </option>
            <option value="96">Quick</option>
            <option value="">Standard</option>
            <option :value="detailedReplyTokens">Detailed</option>
          </select>
        </label>
        <span
          v-if="replyControlsStatus"
          class="col-span-2 text-xs text-base-content/90"
          role="status"
          >{{ replyControlsStatus }}</span
        >
        <button
          v-if="
            !modelsLoading &&
            (modelListFailed ||
              (chat.automaticResponders &&
                !chat.responders.some((choice) => choice.ready)))
          "
          class="btn btn-ghost btn-xs col-span-2 w-fit px-0"
          type="button"
          @click="refreshResponders()"
        >
          Refresh local models
        </button>
      </div>
    </Teleport>

    <chat-friend-art-settings
      v-if="(user.isAdmin || user.isFamily) && detail.partner.companion"
      :key="user.user?.id"
    />

    <p
      v-if="callBlocked && !onCall && detail.enabled"
      class="px-2 text-xs text-base-content/90"
      data-testid="chat-friend-call-blocked"
    >
      {{ callBlocked }}
    </p>
    <chat-friend-call
      v-if="onCall"
      :partner-name="detail.partner.name"
      :companion="detail.partner.companion"
      :thread-id="detail.thread.id"
    />
    <chat-friend-memory-panel
      v-else-if="showMemory"
      class="flex-1"
      :partner-name="detail.partner.name"
    />
    <chat-friend-creative-panel
      v-else-if="showCreative"
      class="flex-1"
      :partner="detail.partner"
    />
    <div
      v-else
      ref="scroller"
      class="kr-scroll min-h-0 flex-1 px-1"
      data-chat-scroller
    >
      <p
        v-if="!chat.activeMessages.length && !detail.thread.opening"
        class="p-6 text-center text-sm text-base-content/90"
      >
        Send {{ detail.partner.name }} a text to start.
      </p>
      <ol class="flex flex-col gap-1.5 py-2">
        <li
          v-for="message in chat.activeMessages"
          :key="message.id"
          class="flex flex-col"
          :class="message.sender === 'USER' ? 'items-end' : 'items-start'"
        >
          <p
            v-if="isWalkIn(message)"
            class="self-center rounded-2xl bg-base-300/70 px-3 py-1.5 text-center text-xs text-base-content/90"
            data-testid="chat-friend-walk-in-note"
          >
            <button
              v-if="message.linkThreadId"
              type="button"
              class="link font-bold"
              data-testid="chat-friend-visitor-link"
              @click="chat.openThread(message.linkThreadId)"
            >
              {{ visitorName(message.content) }}
            </button>
            <b v-else>{{ visitorName(message.content) }}</b>
            dropped by and would like to chat too, if you feel like it.
            {{ detail.partner.name }} is still here with you.
          </p>
          <p
            v-else-if="message.kind === 'BRANCH'"
            class="self-center px-3 py-1 text-center text-xs text-base-content/90"
            data-testid="chat-friend-branch-note"
          >
            {{ message.content }}
            <button
              v-if="message.linkThreadId"
              type="button"
              class="link"
              @click="chat.openThread(message.linkThreadId)"
            >
              Go back to it
            </button>
          </p>
          <p
            v-else-if="message.kind === 'CALL_SUMMARY'"
            class="flex items-center gap-1 self-center rounded-full bg-base-300/70 px-3 py-1 text-xs text-base-content/90"
            data-testid="chat-friend-call-summary"
          >
            <icon name="kind-icon:phone" class="size-3" />
            {{ message.content }}
          </p>
          <span
            v-if="detail.guest && message.sender === 'PARTNER'"
            class="px-2 text-[11px] font-semibold text-base-content/90"
            >{{ speakerName(message) }}</span
          >
          <chat-friend-message
            v-if="!isNote(message)"
            :message="message"
            :thread-id="detail.thread.id"
            :partner-name="speakerName(message)"
            :open="openText === message.id"
            @toggle="openText = openText === message.id ? null : message.id"
          />
        </li>
        <li
          v-if="detail.previewText"
          class="flex items-start"
          data-testid="chat-friend-streaming-reply"
        >
          <p
            class="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-bl-md bg-base-300 px-3 py-2 text-sm"
          >
            {{ detail.previewText }}
          </p>
        </li>
        <li
          v-if="detail.activity === 'typing'"
          class="flex items-center gap-2 px-2 py-1 text-sm text-base-content/90"
          role="status"
          data-testid="chat-friend-typing"
        >
          {{ detail.partner.name }} is typing
          <span
            class="loading loading-dots loading-sm motion-reduce:animate-none"
            aria-hidden="true"
          />
        </li>
      </ol>
    </div>

    <p
      v-if="detail.problem && !onCall"
      class="kr-says-warning mx-2 text-xs"
      role="status"
      data-testid="chat-friend-problem"
    >
      {{ detail.problem }}
    </p>
    <p v-if="chat.notice && !onCall" class="kr-says-warning mx-2 text-xs">
      {{ chat.notice }}
    </p>
    <div v-if="chat.canRetry && !onCall" class="flex justify-end px-1">
      <button
        type="button"
        class="btn btn-outline btn-xs"
        @click="chat.retry()"
      >
        <icon name="kind-icon:refresh" class="size-3" />
        Ask again
      </button>
    </div>

    <p
      v-if="portalLayout && !onCall && (chat.error || !detail.enabled)"
      class="kr-says-error mx-2 text-sm"
      role="alert"
    >
      {{
        chat.error || 'Texting is paused. Turn it on in Workspace → Settings.'
      }}
    </p>
    <div v-if="workScope && !onCall" class="shrink-0 space-y-1 px-1">
      <chat-friend-work-steps v-if="workRun" :run="workRun" />
      <button
        type="button"
        class="btn btn-outline btn-sm"
        data-testid="chat-friend-work-through"
        :disabled="
          !detail.enabled ||
          !!pendingPicture ||
          !!pendingFile ||
          picturePreparing ||
          !draft.trim() ||
          chat.sending ||
          workSaving ||
          workWorking
        "
        @click="submitWork"
      >
        {{ workSaving ? 'Saving request…' : 'Work through it' }}
      </button>
      <p v-if="workError" role="alert" class="kr-says-error text-xs">
        {{ workError }}
      </p>
    </div>
    <slot v-if="!onCall" name="composer-status" />
    <div
      v-if="canAttachPicture && !onCall && (pendingPicture || pendingFile)"
      class="flex shrink-0 items-center gap-2 rounded-xl bg-base-300/50 p-2"
      data-testid="chat-friend-attachment-draft"
    >
      <icon
        v-if="pendingFile"
        name="kind-icon:document"
        class="size-8 shrink-0"
      />
      <img
        v-else-if="pendingPicture"
        :src="pendingPicture.preview"
        alt="Picture selected to attach"
        class="size-12 shrink-0 rounded-lg object-cover"
      />
      <span class="min-w-0 flex-1 truncate text-sm">{{
        pendingFile?.name ?? pendingPicture?.name
      }}</span>
      <span v-if="pendingFile" class="shrink-0 text-xs">{{
        chatFileSize(pendingFile.size)
      }}</span>
      <button
        type="button"
        class="btn btn-ghost min-h-11 min-w-11"
        :aria-label="
          pendingFile ? 'Remove attached file' : 'Remove attached picture'
        "
        :disabled="chat.sending"
        @click="clearPicture"
      >
        <icon name="kind-icon:close" class="size-4" />
      </button>
    </div>
    <p
      v-if="pictureError && !onCall"
      role="alert"
      class="kr-says-error px-2 text-sm"
    >
      {{ pictureError }}
    </p>
    <form
      v-if="!onCall"
      class="flex items-end gap-2"
      data-testid="chat-friend-composer"
      @submit.prevent="submit"
    >
      <slot name="composer-leading" />
      <textarea
        v-model="draft"
        class="textarea textarea-bordered textarea-sm min-h-10 min-w-0 flex-1 resize-none text-base"
        :class="{ 'min-h-11': portalLayout }"
        rows="1"
        :maxlength="CHAT_FRIEND_MAX_TEXT"
        :placeholder="
          detail.enabled ? 'Text ' + detail.partner.name : 'Chat is resting'
        "
        :disabled="!detail.enabled"
        aria-label="Message"
        @keydown.enter.exact.prevent="submit"
      />
      <template v-if="canAttachPicture">
        <input
          ref="pictureInput"
          type="file"
          class="hidden"
          :accept="CHAT_PICTURE_FILE_ACCEPT + ',' + CHAT_FILE_ACCEPT"
          aria-label="Choose a picture or file"
          @change="choosePicture"
        />
        <button
          type="button"
          class="btn btn-ghost min-h-11 min-w-11 shrink-0"
          aria-label="Attach a picture or file"
          title="Attach a picture, PDF or text file"
          :disabled="!detail.enabled || chat.sending || picturePreparing"
          @click="pictureInput?.click()"
        >
          <icon name="kind-icon:file-plus" class="size-6" />
          <span class="hidden @sm:inline">{{
            picturePreparing ? 'Preparing…' : 'Attach'
          }}</span>
        </button>
      </template>
      <button
        type="submit"
        class="btn btn-primary btn-sm btn-square shrink-0"
        :class="{ 'min-h-11 min-w-11': portalLayout }"
        aria-label="Send"
        :disabled="
          !detail.enabled ||
          (!draft.trim() && !pendingPicture && !pendingFile) ||
          chat.sending ||
          picturePreparing
        "
      >
        <icon name="kind-icon:send" class="size-4" />
      </button>
    </form>
  </section>
  <section
    v-else
    class="grid h-full min-h-0 place-items-center rounded-2xl border border-dashed border-base-content/20 p-6 text-center text-sm text-base-content/90"
  >
    Pick a chat or start a new one.
  </section>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityNotebookStore } from '@/stores/serendipityNotebookStore'
import { chatReplyTokens } from '@/utils/chatReplyControls'
import { useChatFriendMemoryStore } from '@/stores/chatFriendMemoryStore'
import { useCreativeProfileStore } from '@/stores/creativeProfileStore'
import { useChatFriendCallStore } from '@/stores/chatFriendCallStore'
import type { ChatFriendMessage } from '@/stores/chatFriendStore'
import { CHAT_FRIEND_MAX_TEXT } from '@/utils/chatFriend'
import type { ChatCompanionMode } from '@/utils/chatFriendPartners'
import { visitorName } from '@/utils/chatFriendEncounter'
import { VOICE_NOTE_ORIGIN } from '@/utils/voiceNote'
import { useCompanionWorkSteps } from '@/utils/useCompanionWorkSteps'
import { momentLabel } from '@/utils/momentLabel'
import {
  CHAT_PICTURE_FILE_ACCEPT,
  prepareChatPicture,
} from '@/utils/browserChatPicture'
import {
  CHAT_FILE_ACCEPT,
  chatFileKind,
  chatFileProblem,
  chatFileSize,
} from '@/utils/chatFile'

const props = withDefaults(
  defineProps<{
    mode?: ChatCompanionMode
    voiceButton?: boolean
    portalLayout?: boolean
    initialDraft?: string
  }>(),
  { mode: 'standard' },
)
const emit = defineEmits<{ voice: [] }>()
const mode = computed(() => props.mode)

const chat = useChatFriendStore()
const user = useUserStore()
const notebook = useSerendipityNotebookStore()
const voiceImportStatus = ref<'idle' | 'added' | 'failed'>('idle')
const replyControlsSaving = ref(false)
const replyControlsError = ref('')
const modelListFailed = ref(false)
const modelsLoading = ref(false)
const draft = ref('')
watch(
  () => props.initialDraft,
  (text) => {
    if (text && !draft.value) draft.value = text
  },
  { immediate: true },
)
const scroller = ref<HTMLElement | null>(null)
const responderDock = ref<HTMLElement | null>(null)
const responderRow = ref<HTMLElement | null>(null)
const responderTarget = computed(() =>
  props.portalLayout ? responderDock.value : responderRow.value,
)
const detail = computed(() => chat.active)
const canAttachPicture = computed(
  () => user.isLoggedIn && user.isAdmin && !!detail.value?.partner.companion,
)
const pictureInput = ref<HTMLInputElement | null>(null)
const pendingPicture = ref<{
  preview: string
  jpeg: string
  name: string
} | null>(null)
const pendingFile = shallowRef<File | null>(null)
const pictureError = ref('')
const picturePreparing = ref(false)
let pictureVersion = 0
function clearPicture() {
  pictureVersion++
  pendingPicture.value = null
  pendingFile.value = null
  pictureError.value = ''
  picturePreparing.value = false
  if (pictureInput.value) pictureInput.value.value = ''
}
async function choosePicture(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !canAttachPicture.value || chat.sending) return
  const version = ++pictureVersion
  pictureError.value = ''
  if (chatFileKind(file.name)) {
    pictureError.value = chatFileProblem(file) ?? ''
    if (pictureError.value) return
    pendingPicture.value = null
    pendingFile.value = file
    return
  }
  picturePreparing.value = true
  try {
    const prepared = await prepareChatPicture(file)
    if (version === pictureVersion && canAttachPicture.value) {
      pendingFile.value = null
      pendingPicture.value = { ...prepared, name: file.name }
    }
  } catch (error) {
    if (version === pictureVersion)
      pictureError.value =
        error instanceof Error
          ? error.message
          : 'Could not attach that picture.'
  } finally {
    if (version === pictureVersion) picturePreparing.value = false
  }
}
let draftVisit = 0
watch(
  [() => user.user?.id, () => detail.value?.thread.id],
  ([account], [previousAccount, previousThread]) => {
    draftVisit++
    clearPicture()
    if (account !== previousAccount || previousThread !== undefined)
      draft.value = ''
  },
  { flush: 'sync' },
)
const workScope = computed(() => {
  const active = detail.value
  const userId = user.user?.id
  return props.portalLayout &&
    user.isLoggedIn &&
    user.isAdmin &&
    userId &&
    active?.partner.companion &&
    (!(active.partner.isMature || active.partner.companion === 'sabrina') ||
      user.showMature)
    ? { userId, threadId: active.thread.id }
    : null
})
const {
  run: workRun,
  saving: workSaving,
  working: workWorking,
  error: workError,
  start: startWork,
} = useCompanionWorkSteps(() => workScope.value)
async function submitWork() {
  const scope = workScope.value
  const visit = draftVisit
  const text = draft.value
  if (!scope || !text.trim()) return
  if (
    (await startWork(text)) &&
    visit === draftVisit &&
    workScope.value?.threadId === scope.threadId &&
    workScope.value?.userId === scope.userId &&
    text === draft.value
  )
    draft.value = ''
}
const automaticResponder = computed(() =>
  detail.value?.partner.isMature
    ? chat.automaticResponders?.mature || chat.automaticResponders?.standard
    : chat.automaticResponders?.standard,
)
const defaultReplyTokens = computed(
  () =>
    detail.value?.thread.replyTokensDefault ??
    chatReplyTokens(null, detail.value?.thread.origin),
)
const detailedReplyTokens = computed(() =>
  defaultReplyTokens.value >= 500 ? 900 : 512,
)
const replyLengthValue = computed(() => {
  const saved = detail.value?.thread.replyTokens
  if (saved == null || saved === defaultReplyTokens.value) return ''
  return saved === 96 || saved === detailedReplyTokens.value
    ? String(saved)
    : 'saved'
})
const missingSelectedResponder = computed(() => {
  const selected = detail.value?.thread.responder
  return (
    !!selected && !chat.responders.some((choice) => choice.model === selected)
  )
})
const replyControlsStatus = computed(() => {
  if (replyControlsError.value) return replyControlsError.value
  if (modelListFailed.value) return 'Could not load local models.'
  if (replyControlsSaving.value) return 'Saving…'
  if (!chat.automaticResponders) return ''
  const pick = detail.value?.thread.responder
  if (
    pick &&
    !chat.responders.some((choice) => choice.model === pick && choice.ready) &&
    automaticResponder.value
  )
    return 'Saved model unavailable. Using ' + automaticResponder.value + '.'
  if (
    !automaticResponder.value &&
    !chat.responders.some((choice) => choice.ready)
  )
    return 'No verified local model is ready.'
  if (
    !automaticResponder.value &&
    !chat.responders.some((choice) => choice.model === pick && choice.ready)
  )
    return 'Choose a local model; none is set for Automatic.'
  return ''
})
watch(
  () => detail.value?.thread.id,
  () => {
    replyControlsError.value = ''
  },
)
const scene = computed(() => detail.value?.thread.scene ?? null)
const hostThreadId = computed(() => {
  const id = scene.value?.handoff?.fromThreadId
  return chat.threads.some((row) => row.id === id) ? id : null
})
const dealt = computed(() => {
  const origin = detail.value?.thread.origin
  return origin === 'CHANCE_ENCOUNTER' || origin === 'CROSSOVER'
})

const isVoiceNote = computed(
  () => detail.value?.thread.origin === VOICE_NOTE_ORIGIN,
)
const spokenAt = computed(() => momentLabel(detail.value?.thread.createdAt))
let voiceImportGeneration = 0
watch(
  () => [user.user?.id, user.isAdmin, detail.value?.thread.id],
  () => {
    voiceImportGeneration++
    voiceImportStatus.value = 'idle'
  },
  { flush: 'sync' },
)

async function importVoiceTranscript() {
  const threadId = detail.value?.thread.id
  if (!threadId || !isVoiceNote.value || !user.isAdmin) return
  const turn = ++voiceImportGeneration
  const saved = await notebook.importVoiceNote(threadId)
  if (turn === voiceImportGeneration)
    voiceImportStatus.value = saved ? 'added' : 'failed'
}

onMounted(() => {
  void refreshResponders()
})

async function refreshResponders() {
  if (!user.isAdmin || modelsLoading.value) return
  modelsLoading.value = true
  modelListFailed.value = false
  try {
    modelListFailed.value = !(await chat.fetchResponders())
  } finally {
    modelsLoading.value = false
  }
}

async function pickResponder(event: Event) {
  const input = event.target as HTMLSelectElement
  if (replyControlsSaving.value) return
  replyControlsSaving.value = true
  replyControlsError.value = ''
  const thread = detail.value?.thread.id
  try {
    const saved = await chat.setResponder(input.value || null)
    if (!saved && thread === detail.value?.thread.id) {
      input.value = detail.value?.thread.responder ?? ''
      replyControlsError.value = 'Could not save the local model.'
    }
  } finally {
    replyControlsSaving.value = false
  }
}

async function pickReplyLength(event: Event) {
  const input = event.target as HTMLSelectElement
  if (replyControlsSaving.value) return
  const restore = () => {
    input.value = replyLengthValue.value
  }
  const choice = input.value
  if (
    choice !== '' &&
    choice !== '96' &&
    choice !== String(detailedReplyTokens.value)
  ) {
    restore()
    return
  }
  const tokens = choice === '' ? null : Number(choice)
  if (tokens === (detail.value?.thread.replyTokens ?? null)) return
  const thread = detail.value?.thread.id
  replyControlsSaving.value = true
  replyControlsError.value = ''
  try {
    const saved = await chat.setReplyTokens(tokens)
    if (!saved && thread === detail.value?.thread.id) {
      restore()
      replyControlsError.value = 'Could not save the reply limit.'
    }
  } finally {
    replyControlsSaving.value = false
  }
}

function isWalkIn(message: ChatFriendMessage) {
  return message.sender === 'SYSTEM' && message.kind === 'DRIFT'
}

function isNote(message: ChatFriendMessage) {
  return message.sender === 'SYSTEM' || message.kind === 'CALL_SUMMARY'
}

function speakerName(message: ChatFriendMessage) {
  const guest = detail.value?.guest
  if (guest && message.speaker === guest.key) return guest.name
  return detail.value?.host?.name ?? detail.value?.partner.name ?? ''
}

const openText = ref<number | null>(null)
const deletingThread = ref(false)
const startingFresh = ref(false)
const freshName = computed(
  () => detail.value?.host?.name ?? detail.value?.partner.name ?? '',
)

/** Another conversation with the same partner; this one stays in the list. */
async function startFresh() {
  if (!detail.value || startingFresh.value) return
  startingFresh.value = true
  try {
    await chat.openFreshThread(detail.value.partner)
  } finally {
    startingFresh.value = false
  }
}

const call = useChatFriendCallStore()
const onCall = computed(
  () =>
    !!detail.value &&
    (call.phase === 'starting' ||
      call.call?.threadId === detail.value.thread.id),
)
const callBlocked = computed(() => {
  const calls = detail.value?.calls
  if (!detail.value?.enabled) return 'Chat is resting, so calls are off.'
  if (calls?.protectArt)
    return 'Art is protected right now, so calls are off. Texting works.'
  if (calls?.lineBusy)
    return 'Someone else is on a call right now. Texting works.'
  return ''
})

function startCall() {
  if (!detail.value || callBlocked.value) return
  void call.startCall(detail.value.thread.id)
}

watch(
  () => detail.value?.calls?.liveCallId ?? null,
  (id) => {
    if (id) void call.resume(id)
  },
  { immediate: true },
)

const memory = useChatFriendMemoryStore()
const showMemory = computed(
  () => memory.open && memory.threadId === detail.value?.thread.id,
)

const creative = useCreativeProfileStore()
const showCreative = computed(
  () => !!detail.value && creative.threadId === detail.value.thread.id,
)

function toggleCreative() {
  if (!detail.value) return
  if (showMemory.value) memory.toggle(detail.value.thread.id)
  creative.toggle(detail.value.thread.id, detail.value.partner)
}

function toggleMemory() {
  if (!detail.value) return
  creative.threadId = null
  memory.toggle(detail.value.thread.id)
}

const activityLine = computed(() => {
  const name = detail.value?.partner.name ?? ''
  if (!detail.value?.enabled) return 'Chat is resting'
  if (detail.value.activity === 'typing') return name + ' is typing…'
  if (detail.value.thread.opening) return name + ' is about to say something…'
  if (detail.value.activity === 'busy')
    return detail.value.awayLine || name + ' is busy, will text back soon'
  return ''
})

async function submit() {
  const text = draft.value
  const picture = canAttachPicture.value ? pendingPicture.value : null
  const file = canAttachPicture.value ? pendingFile.value : null
  if (
    (!text.trim() && !picture && !file) ||
    picturePreparing.value ||
    chat.sending
  )
    return
  const visit = draftVisit
  draft.value = ''
  const ok = await chat.send(
    text,
    picture ? { jpeg: picture.jpeg, isMature: user.showMature } : undefined,
    file ? { file, isMature: user.showMature } : undefined,
  )
  if (visit !== draftVisit) return
  if (ok && pendingPicture.value === picture && pendingFile.value === file)
    clearPicture()
  if (!ok && !draft.value) draft.value = text
}

watch(
  () => detail.value?.thread.id ?? null,
  (id) => {
    openText.value = null
    deletingThread.value = false
    memory.forThread(id)
    creative.threadId = null
    if (!call.live && call.call?.threadId !== id) call.dismiss()
  },
)

watch(
  () => [
    detail.value?.thread.id,
    chat.activeMessages.length,
    detail.value?.activity,
    detail.value?.previewText,
  ],
  async ([threadId, count], previous) => {
    const el = scroller.value
    const follow =
      !el ||
      threadId !== previous?.[0] ||
      count !== previous?.[1] ||
      el.scrollHeight - el.scrollTop - el.clientHeight < 64
    if (!follow) return
    await nextTick()
    if (scroller.value) scroller.value.scrollTop = scroller.value.scrollHeight
  },
)

let scrollerHeight = 0
let scrollerSize: ResizeObserver | undefined

function keepNewestInView() {
  const el = scroller.value
  if (!el) return
  const lost = scrollerHeight - el.clientHeight
  const below = el.scrollHeight - el.scrollTop - el.clientHeight
  if (lost > 0 && below - lost < 64) el.scrollTop = el.scrollHeight
  scrollerHeight = el.clientHeight
}

watch(
  scroller,
  (el) => {
    scrollerSize?.disconnect()
    scrollerHeight = el?.clientHeight ?? 0
    if (!el) return
    el.scrollTop = el.scrollHeight
    scrollerSize ??= new ResizeObserver(keepNewestInView)
    scrollerSize.observe(el)
  },
  { flush: 'post' },
)

onBeforeUnmount(() => {
  clearPicture()
  scrollerSize?.disconnect()
})
</script>
