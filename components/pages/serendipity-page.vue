<template>
  <section
    v-if="allowed"
    class="sr-portal kr-surface relative flex h-full min-h-0 flex-col gap-2 overflow-hidden rounded-2xl bg-base-100"
    data-animation-surface
  >
    <h1 class="sr-only">{{ companionName }}</h1>
    <header-page-bar
      v-if="activePanel !== 'chat' && activePanel !== 'settings'"
      inline-landscape
    >
      <div ref="workspaceDock" class="ml-auto" />
    </header-page-bar>
    <Teleport v-if="workspaceDock" :to="workspaceDock">
      <details ref="moreTools" class="relative">
        <summary class="sr-workspace btn btn-ghost list-none">
          Workspace <span aria-hidden="true">▾</span>
        </summary>
        <div
          class="serendipity-tool-menu absolute z-50 grid gap-1 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-xl"
          aria-label="Workspace"
          role="group"
        >
          <button
            v-for="panel in visiblePanels"
            :key="panel.key"
            type="button"
            class="btn btn-ghost min-h-11 justify-start"
            :aria-current="activePanel === panel.key ? 'page' : undefined"
            :data-testid="
              linkedPanels.includes(panel.key)
                ? `serendipity-${panel.key}-tab`
                : undefined
            "
            @click="selectPanel(panel.key)"
          >
            {{ panel.label }}
          </button>
          <button
            class="btn btn-ghost min-h-11 justify-start"
            type="button"
            aria-haspopup="dialog"
            @click="openPopup('research')"
          >
            Search news sources
          </button>
          <button
            class="btn btn-ghost min-h-11 justify-start"
            type="button"
            aria-haspopup="dialog"
            @click="openPopup('effects')"
          >
            Effects
          </button>
        </div>
      </details>
    </Teleport>
    <div
      v-if="walkthrough.following"
      class="flex shrink-0 flex-wrap items-center gap-2 rounded-2xl border border-info/40 bg-info/10 px-3 py-2"
      role="status"
      data-testid="serendipity-holodeck-walkthrough"
    >
      <span class="kr-text-eyebrow-bold text-xs">Holodeck walkthrough</span>
      <span class="text-sm font-bold">{{ walkthrough.following.title }}</span>
      <span class="min-w-0 flex-1 text-sm">
        {{ walkthrough.following.instruction }}
      </span>
      <button
        class="btn btn-ghost btn-xs"
        type="button"
        @click="walkthrough.dismiss()"
      >
        Stop following
      </button>
    </div>

    <div class="flex min-h-0 flex-1 flex-col gap-2">
      <p v-if="voice.lastError" class="kr-text-error-xs" role="alert">
        {{ voice.lastError }}
      </p>
      <SerendipityMediaStage v-if="mediaPlayer.active" />
      <serendipity-command-center
        v-if="activePanel === 'front'"
        :key="user.user?.id"
        :threads="recentPartners"
        :thread-loading="friend.threadListLoading"
        :thread-opening="openingFromCenter || friend.loading"
        :thread-error="friend.threadListError || centerThreadError"
        :is-admin="user.isAdmin"
        :edit-thread-id="centerEditThreadId"
        @open-thread="openFromCenter"
        @new-chat="newFromCenter"
        @assign-agent="assignFromCenter"
        @plan-project="planFromCenter"
      />
      <div
        v-else-if="activePanel === 'chat' || activePanel === 'settings'"
        class="serendipity-stage-grid min-h-0 flex-1"
        :class="{ 'sr-settings-open': activePanel === 'settings' }"
        data-testid="serendipity-private-chat"
        :style="stageArtStyle"
      >
        <div ref="workspaceDock" class="sr-workspace-on-art" />
        <serendipity-art-button v-if="user.isAdmin" class="sr-art-on-art" />
        <section
          :key="(user.user?.id || 0) + ':' + companionName"
          class="serendipity-stage relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-primary/30"
          :class="{ 'serendipity-cabaret': isSabrina }"
          aria-label="Companion stage"
        >
          <div class="relative flex min-h-0 flex-1 items-center justify-center">
            <img
              v-if="sceneArt"
              :src="sceneArt"
              alt=""
              class="absolute inset-0 size-full rounded-xl object-cover opacity-40"
              data-testid="chat-friend-scene-art"
            />
            <Transition name="serendipity-expression">
              <img
                v-if="stagePortrait"
                :key="stagePortrait"
                :src="stagePortrait"
                :alt="stageName"
                :data-viseme="mouth.pose"
                :style="{ '--sr-mouth': mouthOpenness(mouth.pose) }"
                class="serendipity-portrait serendipity-speaking absolute inset-0 size-full object-cover object-[center_27%] shadow-2xl"
                data-testid="serendipity-stage-portrait"
              />
            </Transition>
            <img
              v-if="mouthFrame"
              :src="mouthFrame"
              alt=""
              aria-hidden="true"
              :data-viseme="mouth.pose"
              :style="{
                '--sr-mouth': mouthOpenness(mouth.pose),
                ...mouthMask,
              }"
              class="serendipity-portrait serendipity-speaking serendipity-mouth-frame pointer-events-none absolute inset-0 size-full object-cover object-[center_27%]"
              data-testid="serendipity-stage-mouth"
            />
            <div
              v-if="livingStage"
              class="serendipity-portrait absolute inset-0 isolate"
            >
              <living-portrait-player :key="living.who" />
            </div>
            <div
              v-if="!stagePortrait && !livingStage"
              class="grid max-w-48 place-items-center gap-2 rounded-xl bg-base-100/90 p-4 text-center text-xs"
            >
              <Icon name="kind-icon:butterfly" class="size-12 text-primary" />
              {{
                friend.active
                  ? 'No avatar yet'
                  : stageArt.loading
                    ? 'Loading portrait…'
                    : 'Portrait unavailable'
              }}
            </div>
          </div>
          <button
            ref="partnerPicker"
            type="button"
            class="sr-partner-picker"
            aria-haspopup="dialog"
            :aria-label="'Change chat partner: ' + stageName"
            data-testid="serendipity-partner-picker"
            @click="openPopup('partners')"
          >
            <span>{{ stageName }}</span
            ><span aria-hidden="true">▾</span>
          </button>
          <button
            v-if="livingNote"
            type="button"
            class="sr-up-next btn btn-sm"
            aria-haspopup="dialog"
            data-testid="serendipity-up-next"
            @click="openPopup('upnext')"
          >
            {{ livingNote }}
          </button>
        </section>
        <div
          v-if="friend.allowed && friend.active"
          class="serendipity-conversation flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-primary/30"
          data-testid="serendipity-chat-friend"
        >
          <div class="flex min-h-0 flex-1 flex-col bg-base-100/85 p-1">
            <chat-friend-conversation
              class="min-h-0 flex-1"
              :mode="friendMode"
              voice-button
              portal-layout
              :initial-draft="
                firstThreadDraft?.id === friend.active?.thread.id
                  ? firstThreadDraft?.text
                  : undefined
              "
              @voice="openVoiceSettings"
            >
              <template #thread-heading>
                <button
                  v-if="!editingTitle"
                  type="button"
                  data-testid="serendipity-open-threads"
                  class="btn btn-ghost min-h-11 shrink-0 px-2"
                  @click="showCurrentHistory"
                >
                  Threads
                </button>
                <chat-friend-thread-title
                  v-model:editing="editingTitle"
                  class="text-sm font-semibold"
                  :project-link="user.isAdmin"
                  @project="manageConversations(friend.active?.thread.id)"
                />
                <button
                  v-if="!editingTitle"
                  class="btn btn-ghost min-h-11 shrink-0 px-2"
                  type="button"
                  title="Start a fresh conversation with this partner"
                  :disabled="openingFromCenter"
                  @click="newSavedConversation"
                >
                  New thread
                </button>
              </template>
              <template #composer-status
                ><p
                  v-if="centerThreadError"
                  class="px-2 text-xs text-error"
                  role="alert"
                >
                  {{ centerThreadError }}
                </p>
                <p
                  v-if="voicePortalNote"
                  class="sr-voice-note px-2 text-xs"
                  role="status"
                >
                  {{ voicePortalNote }}
                </p></template
              >
              <template #composer-leading
                ><button
                  v-if="
                    micListening ||
                    (!microphoneBusy &&
                      (portableMode
                        ? !portable.busy && !chat.busy
                        : voice.connected &&
                          (listener.state === 'off' || voice.playbackBusy)))
                  "
                  class="sr-mic btn btn-ghost"
                  type="button"
                  :aria-pressed="micListening"
                  :aria-label="mainMicLabel"
                  :title="mainMicLabel"
                  data-testid="serendipity-portal-mic"
                  @click="portableMode ? togglePortable() : toggleMicrophone()"
                >
                  <Icon
                    :name="
                      micListening ? 'kind-icon:pause' : 'kind-icon:microphone'
                    "
                    class="size-5"
                    aria-hidden="true"
                  /></button
              ></template>
            </chat-friend-conversation>
          </div>
        </div>
        <section
          v-else
          class="serendipity-conversation flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-primary/30"
          aria-label="Private conversation"
        >
          <div class="relative z-10 flex min-w-0 shrink-0 items-center px-1">
            <button
              v-if="friend.allowed"
              type="button"
              class="btn btn-ghost min-h-11 px-2"
              data-testid="serendipity-open-threads"
              @click="showCurrentHistory"
            >
              Threads
            </button>
            <button
              v-if="friend.allowed"
              class="btn btn-ghost min-h-11 shrink-0 px-2"
              type="button"
              title="Start a new thread"
              @click="newSavedConversation"
            >
              New thread
            </button>
          </div>
          <div
            ref="textScroller"
            class="kr-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3"
          >
            <p
              v-if="!lastQuestion && !chat.reply"
              class="rounded-xl bg-base-100/90 p-3 text-sm"
            >
              {{
                friend.threadListLoading || friend.loading
                  ? 'Opening your conversations…'
                  : friend.allowed
                    ? 'Type a message to start a saved conversation, or choose New thread.'
                    : 'Type a quick message below.'
              }}
            </p>
            <div v-if="lastQuestion" class="flex flex-col items-end">
              <div
                class="max-w-[90%] rounded-xl bg-primary px-3 py-2 text-primary-content"
              >
                <p class="text-xs font-bold">You</p>
                <p class="text-lg whitespace-pre-wrap break-words">
                  {{ lastQuestion }}
                </p>
              </div>
              <span
                v-if="textReceipt"
                class="mt-1 rounded-full bg-base-100/90 px-2 py-0.5 text-xs"
                data-testid="serendipity-text-receipt"
                >{{ textReceipt }}</span
              >
            </div>
            <div
              v-if="textWriting && !chat.reply"
              class="mr-auto max-w-[95%] rounded-xl bg-base-100/95 px-3 py-2"
              data-testid="serendipity-streaming-reply"
            >
              <p class="text-xs font-bold text-primary">
                {{ companionName }} is typing…
              </p>
              <p
                v-if="chat.preview"
                class="text-lg whitespace-pre-wrap break-words"
              >
                {{ chat.preview }}
              </p>
              <span
                v-else
                class="loading loading-dots loading-sm motion-reduce:animate-none"
                aria-hidden="true"
              />
            </div>
            <div
              v-if="chat.reply"
              class="mr-auto max-w-[95%] rounded-xl bg-base-100/95 p-3"
            >
              <p class="text-xs font-bold text-primary">{{ companionName }}</p>
              <p class="text-lg whitespace-pre-wrap break-words">
                {{ chat.reply }}
              </p>
              <div class="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  class="serendipity-main-button btn btn-ghost"
                  :disabled="replySpeech.preparing || voice.playbackBusy"
                  @click="speakChatReply(false)"
                >
                  Speak reply
                </button>
                <button
                  v-if="
                    voice.playbackBusy ||
                    replySpeech.preparing ||
                    replySpeech.rearming
                  "
                  type="button"
                  class="serendipity-main-button btn btn-ghost"
                  @click="replySpeech.cancel()"
                >
                  {{
                    replySpeech.rearming
                      ? 'Cancel microphone resume'
                      : 'Stop reply'
                  }}
                </button>
                <span class="kr-text-dim-xs" role="status">
                  {{ replySpeech.status }}
                </span>
              </div>
            </div>
            <p class="sr-only" role="status">
              {{ textStatus }}
            </p>
            <p
              v-if="chat.busy && chatWaitText"
              class="mr-auto max-w-[95%] rounded-xl bg-base-100/95 px-3 py-2 text-base"
              role="status"
              data-testid="serendipity-chat-wait"
            >
              {{ chatWaitText }}
            </p>
            <p
              v-if="chat.status && !chat.busy && !chat.reply && !chat.error"
              class="rounded-lg bg-base-100/90 px-2 py-1 text-xs"
            >
              {{ chat.status }}
            </p>
            <div
              v-if="user.isAdmin && chat.timing"
              class="rounded-lg bg-base-100/90 px-2 py-1 text-xs"
              data-testid="serendipity-chat-timing"
            >
              <span class="font-semibold"
                >Turn timing (browser observations)</span
              >
              <span v-if="chat.timing.interrupted" class="text-warning"
                >Resumed turn · not an uninterrupted latency sample</span
              >
              <div class="flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
                <span>Receipt: {{ chat.timing.receipt ?? '—' }} ms</span>
                <span>Worker: {{ chat.timing.workerObserved ?? '—' }} ms</span>
                <span>Text: {{ chat.timing.text ?? '—' }} ms</span>
                <span
                  >Automatic speech event:
                  {{ chat.timing.speechStart ?? '—' }} ms</span
                >
              </div>
            </div>
            <p
              v-if="chat.error || quickSendError"
              class="rounded-lg bg-base-100/95 p-2 text-sm text-error"
              role="alert"
            >
              {{ quickSendError || chat.error }}
            </p>
          </div>
          <div class="serendipity-deck flex shrink-0 flex-col gap-2 p-3">
            <p
              v-if="voicePortalNote"
              class="sr-voice-note px-2 text-xs"
              role="status"
            >
              {{ voicePortalNote }}
            </p>
            <form class="flex shrink-0 gap-2" @submit.prevent="submitChat">
              <button
                v-if="
                  micListening ||
                  (!microphoneBusy &&
                    (portableMode
                      ? !portable.busy && !chat.busy
                      : voice.connected &&
                        (listener.state === 'off' || voice.playbackBusy)))
                "
                class="sr-mic btn btn-ghost"
                type="button"
                :aria-pressed="micListening"
                :aria-label="mainMicLabel"
                :title="mainMicLabel"
                data-testid="serendipity-portal-mic"
                @click="portableMode ? togglePortable() : toggleMicrophone()"
              >
                <Icon
                  :name="
                    micListening ? 'kind-icon:pause' : 'kind-icon:microphone'
                  "
                  class="size-5"
                  aria-hidden="true"
                />
              </button>
              <input
                v-model="chatQuestion"
                class="kr-input-sm serendipity-main-button min-w-0 flex-1"
                aria-label="Chat message"
                :placeholder="'Talk to ' + companionName + '…'"
                :maxlength="friend.allowed ? CHAT_FRIEND_MAX_TEXT : 2000"
                :disabled="chat.busy || !!chat.pending || !!chat.accepted"
              />
              <button
                class="serendipity-main-button serendipity-deck-button btn btn-primary"
                type="submit"
                :disabled="
                  chat.loading ||
                  chat.busy ||
                  startingFirstThread ||
                  (!chat.accepted && !chat.pending && !chatQuestion.trim())
                "
              >
                {{
                  chat.accepted
                    ? chat.busy
                      ? 'Waiting…'
                      : 'Resume reply'
                    : chat.pending
                      ? 'Retry same request'
                      : 'Send'
                }}
              </button>
            </form>
            <button
              v-if="chat.accepted"
              class="serendipity-main-button serendipity-deck-button btn self-center"
              type="button"
              @click="chat.cancelAccepted()"
            >
              Cancel message
            </button>
            <button
              v-else-if="chat.pending && !chat.busy"
              class="serendipity-main-button serendipity-deck-button btn self-center"
              type="button"
              @click="chat.discardPending()"
            >
              Discard unconfirmed request
            </button>
          </div>
        </section>
        <aside
          v-if="activePanel === 'settings'"
          class="sr-settings kr-scroll min-h-0 space-y-3 overflow-y-auto"
          aria-label="Settings"
          data-testid="serendipity-settings-rail"
        >
          <div
            class="sr-settings-title flex items-center justify-between gap-2"
          >
            <h2 class="font-bold">Settings</h2>
            <button
              ref="settingsClose"
              class="btn btn-ghost min-h-11"
              type="button"
              @click="closePortalSettings"
            >
              Close
            </button>
          </div>
          <p class="text-sm" role="status">{{ relayLabel }}</p>
          <button
            type="button"
            class="btn btn-outline min-h-11 w-full justify-between"
            data-testid="serendipity-open-connections"
            @click="selectPanel('connections')"
          >
            <span>Connections</span>
            <span class="text-xs font-normal"
              >What works and what’s missing</span
            >
          </button>
          <div
            class="flex shrink-0 flex-wrap items-center gap-2"
            data-testid="serendipity-chat-mode"
          >
            <span class="text-base font-semibold" role="status">
              Chat model:
              {{
                chat.loading ? 'Checking…' : chat.activeModel || 'Unavailable'
              }}
            </span>
            <button
              v-if="
                !chat.loading &&
                !chat.activeModel &&
                !chat.busy &&
                !chat.pending &&
                !chat.accepted
              "
              class="btn btn-ghost btn-xs"
              type="button"
              @click="chat.refresh()"
            >
              Refresh model
            </button>
            <template v-if="friend.allowed">
              <span
                class="badge badge-sm"
                :class="friend.enabled ? 'badge-success' : 'badge-ghost'"
                data-testid="chat-friend-switch-state"
              >
                {{ friend.enabled ? 'Texting on' : 'Texting resting' }}
              </span>
              <label
                v-if="friend.canSwitch"
                class="label cursor-pointer gap-2 py-0 text-xs"
              >
                <span>Texting</span>
                <input
                  type="checkbox"
                  class="toggle toggle-success toggle-xs"
                  :checked="friend.enabled"
                  aria-label="Texting on or off"
                  data-testid="chat-friend-switch"
                  @change="setTexting"
                />
              </label>
            </template>
          </div>
          <chat-friend-wake-status v-if="friend.allowed" class="shrink-0" />

          <section
            v-if="user.isAdmin && !!artStatus.status"
            class="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-base-300 bg-base-100 px-3 py-2"
            aria-label="Art Queue controls"
          >
            <div class="min-w-0" role="status" aria-atomic="true">
              <p
                class="text-lg font-extrabold"
                :class="{ 'text-success': artStatus.ready }"
              >
                {{ artQueueLabel }}
              </p>
              <p v-if="artStatus.status?.paused" class="text-sm">
                {{ artStatus.status.pending }} waiting. A paused queue also
                stops chat, so resume it to talk.
              </p>
              <p v-else-if="artStatus.status?.held" class="text-sm">
                {{ artStatus.status.pending }} waiting. Art goes on by itself
                after an hour, or when you resume it.
              </p>
              <p v-if="artStatus.ready" class="text-sm">
                No Art Queue jobs are running. Other GPU activity isn’t measured
                here.
              </p>
              <p
                v-if="artStatus.status?.chatProblem"
                class="text-base font-semibold text-error"
                data-testid="serendipity-chat-problem"
              >
                {{
                  chatProblemLine(artStatus.status.chatProblem, companionName)
                }}
              </p>
            </div>
            <button
              class="serendipity-main-button btn btn-outline"
              type="button"
              :disabled="artStatus.busy || !artStatus.status"
              @click="artStatus.toggle()"
            >
              {{
                artStatus.busy
                  ? 'Updating queue…'
                  : artStatus.status?.paused || artStatus.status?.held
                    ? 'Resume Art Queue'
                    : 'Pause Art Queue for chat'
              }}
            </button>
            <p
              v-if="artStatus.error"
              class="basis-full text-base text-error"
              role="alert"
            >
              {{ artStatus.error }}
            </p>
          </section>

          <p
            v-if="user.isAdmin && !artStatus.status && artStatus.unavailable"
            class="text-xs"
            role="status"
          >
            Art Queue status unavailable
          </p>
          <chat-friend-wake-status v-if="friend.allowed" />
          <button
            v-if="friend.active?.canDrawAvatar"
            class="btn btn-ghost btn-xs bg-base-100/90"
            type="button"
            :disabled="friend.avatarBusy"
            data-testid="chat-friend-redraw-avatar"
            @click="friend.redrawActiveAvatar()"
          >
            {{ friend.avatarBusy ? 'Sending art request…' : 'Draw new avatar' }}
          </button>
          <p
            v-if="
              !friend.active &&
              companionPortrait &&
              portraitPlayback.preference.mode !== 'static'
            "
            class="rounded-lg bg-base-100/90 px-2 py-1 text-xs"
            role="status"
          >
            {{
              portraitPlayback.loading
                ? 'Loading cached expressions…'
                : portraitPlayback.available.length
                  ? portraitPlayback.available.length + ' cached expressions'
                  : 'Original portrait · no reviewed expressions loaded'
            }}
          </p>
          <p
            v-if="friend.avatarNotice"
            class="max-w-[80%] rounded-lg bg-base-100/90 px-2 py-1 text-xs"
            role="status"
          >
            {{ friend.avatarNotice }}
          </p>

          <details
            v-if="voice.connected || voice.recentMessages.length"
            class="kr-panel-tint-compact"
          >
            <summary class="cursor-pointer px-3 py-2 font-semibold">
              Relay diagnostics
            </summary>
            <div class="space-y-2 px-3 pb-3 text-sm">
              <p v-if="!voice.recentMessages.length">
                No recent relay activity.
              </p>
              <p
                v-for="message in voice.recentMessages.slice(-20)"
                :key="message.id"
              >
                <strong>{{ message.role }}:</strong> {{ message.text }}
              </p>
            </div>
          </details>

          <details
            class="kr-panel-tint-compact shrink-0"
            :open="!voice.connected"
          >
            <summary class="cursor-pointer text-xs font-semibold">
              Connection settings
            </summary>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <button
                class="serendipity-main-button btn btn-outline"
                type="button"
                :disabled="voice.credentialVaultBusy && !voice.polling"
                @click="toggleConnection"
              >
                {{ voice.polling ? 'Disconnect relay' : 'Connect relay' }}
              </button>
              <button
                class="btn btn-xs"
                :class="
                  voice.conversationState === 'requested'
                    ? 'btn-primary'
                    : 'btn-outline'
                "
                type="button"
                :disabled="
                  !voice.connected ||
                  voice.conversationState === 'requesting' ||
                  voice.conversationState === 'releasing'
                "
                :aria-pressed="voice.conversationState === 'requested'"
                data-testid="serendipity-dedicated-conversation"
                @click="voice.toggleConversation()"
              >
                {{
                  voice.conversationState === 'requested'
                    ? 'Release dedicated GPU'
                    : voice.conversationState === 'requesting'
                      ? 'Requesting…'
                      : voice.conversationState === 'releasing'
                        ? 'Releasing…'
                        : 'Request dedicated GPU'
                }}
              </button>
              <span class="kr-text-dim-xs" role="status">
                {{
                  voice.conversationState === 'requested'
                    ? 'Requested · awaiting safe GPU handoff'
                    : voice.conversationState === 'unconfirmed'
                      ? 'Reservation unconfirmed · expires automatically'
                      : voice.conversationState === 'shared'
                        ? voice.conversationPreferred
                          ? 'Dedicated preferred · click to activate'
                          : 'Shared GPU'
                        : ''
                }}
              </span>
            </div>
            <div class="flex flex-wrap items-end gap-3 mt-2">
              <label class="flex-1">
                <span class="kr-text-eyebrow-bold kr-text-dim-xs-60 mb-1 block">
                  Local client credential
                </span>
                <input
                  v-model="credential"
                  class="kr-input-sm w-full"
                  type="password"
                  autocomplete="off"
                  :placeholder="
                    user.isAdmin
                      ? 'Optional: admins connect with their sign-in'
                      : 'Separate local credential'
                  "
                  :disabled="voice.polling"
                />
              </label>
              <button
                v-if="!voice.polling"
                class="btn btn-outline btn-xs"
                type="button"
                :disabled="voice.credentialVaultBusy"
                @click="connectSaved"
              >
                Connect with saved key
              </button>
              <p
                v-if="voice.accountSession"
                class="kr-text-dim-xs w-full"
                role="status"
              >
                {{
                  voice.connected
                    ? 'Connected with your Kind Robots admin sign-in. No local key needed on this device.'
                    : 'Connecting with your Kind Robots admin sign-in…'
                }}
              </p>
              <button
                v-if="voice.connected && !voice.accountSession"
                class="btn btn-outline btn-xs"
                type="button"
                :disabled="voice.credentialVaultBusy"
                @click="voice.saveRelayCredential()"
              >
                Save key in password manager
              </button>
              <label class="flex w-full items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  class="toggle toggle-sm"
                  :checked="voice.autoConnectEnabled"
                  :disabled="
                    voice.credentialVaultBusy && !voice.autoConnectEnabled
                  "
                  @change="
                    voice.setAutoConnect(
                      ($event.target as HTMLInputElement).checked,
                    )
                  "
                />
                Remember and auto-connect on this browser
              </label>
              <p class="kr-text-dim-xs w-full">
                Save the verified local key in your browser password manager on
                a trusted device. Automatic connection uses its silent sign-in
                setting. No key is stored in application preferences. Turning
                this off stops automatic sign-in; remove the saved key in your
                browser's password settings to forget it completely.
              </p>
              <p
                v-if="voice.credentialVaultMessage"
                class="kr-text-dim-xs"
                role="status"
              >
                {{ voice.credentialVaultMessage }}
              </p>
              <button
                v-if="user.isAdmin"
                class="btn btn-ghost btn-xs"
                type="button"
                :disabled="repairingPlacement"
                @click="repairPlacement"
              >
                {{ repairingPlacement ? 'Checking…' : 'Repair Project link' }}
              </button>
              <p v-if="placementMessage" class="kr-text-dim-xs" role="status">
                {{ placementMessage }}
              </p>
            </div>
          </details>

          <details
            class="kr-panel-tint-compact"
            data-testid="serendipity-reply-speech"
          >
            <summary class="cursor-pointer text-xs font-semibold">
              Spoken replies · {{ companionName }}
            </summary>
            <div class="mt-2 flex flex-wrap items-end gap-2">
              <label class="min-w-32 flex-1 text-xs">
                Voice for spoken replies
                <select
                  class="select select-sm mt-1 w-full"
                  :value="
                    replySpeech.preference.override
                      ? replySpeech.preference.voiceId
                      : ''
                  "
                  @change="
                    replySpeech.selectVoice(
                      ($event.target as HTMLSelectElement).value,
                    )
                  "
                >
                  <option value="">
                    {{ companionShortName }}'s saved voice
                  </option>
                  <option
                    v-if="
                      replySpeech.preference.override &&
                      !replySpeech.devices.some(
                        (entry) => entry.id === replySpeech.preference.voiceId,
                      )
                    "
                    :value="replySpeech.preference.voiceId"
                    disabled
                  >
                    Saved voice unavailable
                  </option>
                  <option
                    v-for="entry in replySpeech.devices"
                    :key="entry.id"
                    :value="entry.id"
                  >
                    {{ entry.name }}
                  </option>
                </select>
              </label>
              <button
                class="btn btn-ghost btn-xs"
                type="button"
                @click="replySpeech.scan()"
              >
                Refresh voices
              </button>
              <button
                type="button"
                class="btn btn-outline btn-xs"
                aria-haspopup="dialog"
                @click="openVoiceSettings"
              >
                Voice settings
              </button>
              <p v-if="replySpeech.voiceName" class="w-full text-xs">
                Speaks with {{ replySpeech.voiceName }}
              </p>
              <p v-if="replySpeech.status" class="w-full text-xs" role="status">
                {{ replySpeech.status }}
              </p>
              <label class="flex w-full items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  class="toggle toggle-sm"
                  :checked="replySpeech.preference.enabled"
                  @change="
                    replySpeech.setEnabled(
                      ($event.target as HTMLInputElement).checked,
                    )
                  "
                />
                Automatically speak completed replies
              </label>
              <label class="flex w-full items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  class="toggle toggle-sm"
                  :checked="replySpeech.rearmEnabled"
                  @change="
                    replySpeech.setRearmEnabled(
                      ($event.target as HTMLInputElement).checked,
                    )
                  "
                />
                Resume listening after a spoken reply
              </label>
              <p class="kr-text-dim-xs w-full">
                Speech is made on this device. Resume applies only if your
                microphone was already listening and playback finishes
                successfully.
              </p>
            </div>
          </details>
          <details
            class="kr-panel-tint-compact"
            data-testid="serendipity-portrait-playback"
          >
            <summary class="cursor-pointer text-xs font-semibold">
              Living portraits
            </summary>
            <div class="mt-2 flex flex-wrap items-end gap-2">
              <label class="min-w-32 flex-1 text-xs">
                Expression mode
                <select
                  class="select select-sm mt-1 w-full"
                  :value="portraitPlayback.preference.mode"
                  @change="
                    portraitPlayback.setMode(
                      ($event.target as HTMLSelectElement).value,
                    )
                  "
                >
                  <option value="static">Static</option>
                  <option value="timed">Timed cached expressions</option>
                  <option value="reactive">Change after a reply</option>
                </select>
              </label>
              <label
                v-if="portraitPlayback.preference.mode === 'timed'"
                class="text-xs"
              >
                Refresh interval
                <select
                  class="select select-sm mt-1 w-full"
                  :value="portraitPlayback.preference.seconds"
                  @change="
                    portraitPlayback.setSeconds(
                      Number(($event.target as HTMLSelectElement).value),
                    )
                  "
                >
                  <option
                    v-for="seconds in PORTRAIT_INTERVALS"
                    :key="seconds"
                    :value="seconds"
                  >
                    {{ seconds }} seconds
                  </option>
                </select>
              </label>
              <p class="kr-text-dim-xs w-full">
                Uses reviewed cached artwork only. No new GPU jobs are started
                by these controls.
              </p>
            </div>
          </details>
          <SerendipityMotionPreview v-if="user.isAdmin" />
          <SerendipityLipSyncTiming v-if="user.isAdmin" />
          <div class="kr-panel-tint-compact">
            <p class="kr-text-eyebrow-bold kr-text-dim-xs-60 mb-2">
              Type a command or use a microphone
            </p>
            <details class="mb-2">
              <summary class="cursor-pointer text-xs">
                Serendipity settings
              </summary>
              <label class="mt-2 flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  class="toggle toggle-xs"
                  :checked="listener.enabled"
                  @change="
                    listener.setEnabled(
                      ($event.target as HTMLInputElement).checked,
                    )
                  "
                />
                Enable on-device microphone for this browser
              </label>
              <label class="mt-2 flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  class="toggle toggle-xs"
                  :checked="listener.pauseWhenHidden"
                  @change="
                    listener.setPauseWhenHidden(
                      ($event.target as HTMLInputElement).checked,
                    )
                  "
                />
                Pause microphone when minimized or tab hidden
              </label>
              <template v-if="friend.allowed && friend.enabled">
                <label class="mt-2 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    class="toggle toggle-sm"
                    :checked="friendWake.wanted"
                    data-testid="chat-friend-wake-button"
                    @change="friendWake.toggle()"
                  />
                  Use the “hey Serendipity” wake phrase for texting
                </label>
                <label
                  v-if="friendWake.wanted"
                  class="mt-2 flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    class="toggle toggle-sm"
                    :checked="friendWake.conversationMode"
                    data-testid="chat-friend-conversation-mode"
                    @change="friendWake.toggleConversationMode()"
                  />
                  Keep texting after the wake phrase
                </label>
              </template>
              <p v-if="!listener.pauseWhenHidden" class="kr-text-dim-xs">
                Background listening requested. Browser suspension or lease
                expiry can still stop capture.
              </p>
              <p class="kr-text-dim-xs mt-1">
                Uses on-device browser speech only and the Windows relay's
                single microphone lease. Never cloud recognition; no audio is
                stored.
              </p>
            </details>
            <div
              v-if="listener.enabled"
              class="mb-2 flex flex-wrap items-center gap-2"
              data-testid="serendipity-browser-mic"
            >
              <div
                class="flex w-full flex-wrap items-end gap-2"
                data-testid="serendipity-microphone-select"
              >
                <label class="min-w-0 flex-1 text-xs font-semibold">
                  Microphone input
                  <select
                    class="select select-bordered select-sm mt-1 w-full"
                    :value="listener.selectedMicId"
                    :disabled="listener.state !== 'off'"
                    @change="
                      listener.selectMicDevice(
                        ($event.target as HTMLSelectElement).value,
                      )
                    "
                  >
                    <option value="">System default (Windows/browser)</option>
                    <option
                      v-if="
                        listener.selectedMicId &&
                        !listener.micDevices.some(
                          (device) => device.id === listener.selectedMicId,
                        )
                      "
                      :value="listener.selectedMicId"
                    >
                      Saved microphone (not listed)
                    </option>
                    <option
                      v-for="device in listener.micDevices"
                      :key="device.id"
                      :value="device.id"
                    >
                      {{ device.label }}
                    </option>
                  </select>
                </label>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  :disabled="listener.scanningMics"
                  @click="listener.refreshMicDevices()"
                >
                  {{ listener.scanningMics ? 'Scanning…' : 'Refresh inputs' }}
                </button>
                <p class="kr-text-dim-xs w-full">
                  Pause to change inputs. The default may be Stereo Mix; choose
                  your physical microphone to use that exact device.
                </p>
                <p
                  v-if="listener.micScanMessage"
                  class="kr-text-dim-xs w-full"
                  role="status"
                >
                  {{ listener.micScanMessage }}
                </p>
              </div>
              <button
                v-if="
                  listener.speech === 'downloadable' && listener.state === 'off'
                "
                class="btn btn-ghost btn-xs"
                type="button"
                :disabled="listener.installing"
                @click="listener.installSpeech()"
              >
                Install on-device speech
              </button>
              <div
                v-if="listener.state === 'listening'"
                class="min-w-40 flex-1 space-y-1"
                data-testid="serendipity-input-meter"
              >
                <div class="flex flex-wrap items-center gap-x-2 text-xs">
                  <span
                    class="inline-flex items-center gap-1 font-semibold"
                    :class="
                      listener.micLevel?.signal
                        ? 'text-success'
                        : 'text-base-content'
                    "
                  >
                    <span
                      class="h-2 w-2 rounded-full"
                      :class="
                        listener.micLevel?.signal ? 'bg-success' : 'bg-base-300'
                      "
                    />
                    {{
                      !listener.micLevel
                        ? 'Input meter unavailable'
                        : listener.micLevel.signal
                          ? 'Audio signal detected'
                          : 'Quiet / no clear signal'
                    }}
                  </span>
                  <span v-if="listener.micLevel" class="kr-text-dim-xs">
                    {{ listener.micLevel.db }} dBFS
                  </span>
                </div>
                <progress
                  class="progress progress-success h-2 w-full"
                  :value="listener.micLevel?.percent ?? 0"
                  max="100"
                  aria-label="Live microphone input level"
                />
                <p v-if="listener.micName" class="kr-text-dim-xs break-words">
                  Input: {{ listener.micName }}
                </p>
                <p class="kr-text-dim-xs">
                  Recognizer:
                  {{
                    listener.activity === 'speech'
                      ? 'speech detected'
                      : listener.activity === 'audio'
                        ? 'capture open'
                        : listener.activity === 'started'
                          ? 'started'
                          : 'starting'
                  }}
                  ·
                  {{
                    listener.recognitionResult === 'final'
                      ? 'words received'
                      : listener.recognitionResult === 'interim'
                        ? 'partial words received'
                        : listener.recognitionResult === 'no-match'
                          ? 'no matching words'
                          : listener.recognitionResult === 'no-speech'
                            ? 'no speech recognized'
                            : 'waiting for words'
                  }}
                </p>
              </div>
              <p
                v-if="listener.message"
                class="kr-text-dim-xs w-full"
                role="status"
                aria-live="polite"
              >
                {{ listener.message }}
              </p>
              <div
                v-if="listener.state === 'listening' || listener.lastHeard"
                class="w-full rounded-lg border border-base-300 bg-base-100 p-2 text-sm"
                data-testid="serendipity-live-transcript"
              >
                <span class="block text-xs font-bold"
                  >Live transcript · local only</span
                >
                <span v-if="listener.interimHeard">{{
                  listener.interimHeard
                }}</span>
                <span v-else-if="listener.lastHeard">{{
                  listener.lastHeard
                }}</span>
                <span v-else class="kr-text-dim-xs"
                  >Waiting for recognized speech. No wake word needed to see
                  text.</span
                >
              </div>
            </div>
            <details class="mb-2">
              <summary class="cursor-pointer text-xs">Example commands</summary>
              <div class="mt-2 flex max-h-24 flex-wrap gap-2 overflow-y-auto">
                <button
                  v-for="phrase in quickPhrases"
                  :key="phrase"
                  class="kr-btn-outline-xs"
                  type="button"
                  :disabled="!voice.connected || voice.sending"
                  @click="send(phrase)"
                >
                  {{ phrase }}
                </button>
              </div>
            </details>
            <form class="flex gap-2" @submit.prevent="send(utterance)">
              <input
                v-model="utterance"
                class="kr-input-sm min-w-0 flex-1"
                placeholder="Serendipity: delegate Fix the card layout"
              />
              <button
                class="kr-btn-primary-plain"
                type="submit"
                :disabled="voice.sending"
              >
                Send
              </button>
            </form>
          </div>
        </aside>
      </div>
      <serendipity-connections v-else-if="activePanel === 'connections'" />
      <div
        v-else-if="activePanel === 'queue'"
        class="kr-scroll kr-panel-tint-compact min-h-0 flex-1 overflow-y-auto"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="font-semibold">AI agent work orders</p>
          <button
            class="btn btn-xs"
            type="button"
            :disabled="agents.loading"
            @click="agents.refresh()"
          >
            Refresh
          </button>
        </div>
        <p v-if="agents.loading" class="kr-text-dim-xs">
          Loading agent work...
        </p>
        <p v-else-if="agents.error" class="kr-text-error-xs" role="alert">
          {{ agents.error }}
        </p>
        <template v-else-if="agents.queue">
          <p class="kr-text-dim-xs">
            {{ agents.queue.count }} open work orders. Conductor agents handle
            these, not you.
          </p>
          <ul class="space-y-2">
            <li
              v-for="todo in agents.queue.todos"
              :key="todo.id"
              class="rounded-xl border border-base-300 p-2"
            >
              <p class="font-semibold">{{ todo.title }}</p>
              <p class="kr-text-dim-xs">
                #{{ todo.id }} · {{ todo.priority
                }}<span v-if="todo.projectId">
                  · Project #{{ todo.projectId }}</span
                >
              </p>
            </li>
          </ul>
        </template>
        <p v-else class="kr-text-dim-xs">
          Refresh to load the queue for your signed-in account.
        </p>
        <serendipity-project-proposal />
        <div class="mt-3 border-t border-base-300 pt-3">
          <p class="font-semibold">Delegate to Conductor</p>
          <p class="kr-text-dim-xs">
            Prepare up to five work orders. Include the project name and
            expected result in each instruction.
          </p>
          <form
            ref="agentWorkForm"
            class="mt-2 flex flex-col gap-2"
            @submit.prevent="submitOrders"
          >
            <fieldset
              v-for="(draft, index) in displayedDrafts"
              :key="index"
              class="flex flex-col gap-2 rounded-xl border border-base-300 p-2"
              :disabled="
                agents.submitting || checkingWorkMemory || !!agents.pending
              "
            >
              <legend class="kr-text-dim-xs">Work order {{ index + 1 }}</legend>
              <label class="text-xs font-semibold">
                Title
                <input
                  v-model="draft.title"
                  class="kr-input-sm w-full"
                  maxlength="512"
                  required
                />
              </label>
              <label class="text-xs font-semibold">
                Instructions and expected result
                <textarea
                  v-model="draft.description"
                  class="textarea textarea-bordered w-full"
                  maxlength="4000"
                  required
                />
              </label>
              <serendipity-work-memory
                v-if="workMemorySource && !agents.pending"
                v-model="draft.memory"
                :source="workMemorySource"
                @manage="manageWorkMemory"
              />
              <div class="flex items-center justify-between gap-2">
                <label class="text-xs font-semibold">
                  Priority
                  <select
                    v-model="draft.priority"
                    class="select select-bordered select-sm"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High</option>
                    <option value="LOW">Low</option>
                  </select>
                </label>
                <button
                  v-if="workDrafts.length > 1 && !agents.pending"
                  class="btn btn-ghost btn-xs"
                  type="button"
                  @click="workDrafts.splice(index, 1)"
                >
                  Remove draft
                </button>
              </div>
            </fieldset>
            <div class="flex flex-wrap gap-2">
              <button
                v-if="!agents.pending && workDrafts.length < 5"
                :disabled="checkingWorkMemory"
                class="btn btn-outline btn-sm"
                type="button"
                @click="workDrafts.push(emptyDraft())"
              >
                Add work order
              </button>
              <button
                class="btn btn-primary btn-sm"
                type="submit"
                :disabled="
                  agents.submitting ||
                  checkingWorkMemory ||
                  (!agents.pending &&
                    (!validDrafts || agents.queue?.dispatchEnabled !== true))
                "
              >
                {{
                  checkingWorkMemory
                    ? 'Checking selected notes…'
                    : agents.submitting
                      ? 'Submitting…'
                      : agents.pending
                        ? 'Retry same submission'
                        : 'Confirm and queue work'
                }}
              </button>
            </div>
          </form>
          <p
            v-if="
              agents.queue &&
              agents.queue.dispatchEnabled !== true &&
              !agents.pending
            "
            class="kr-text-dim-xs"
          >
            Dispatch is unavailable on this server. Your instructions are drafts
            only.
          </p>
          <p v-if="workMemoryError" class="kr-text-error-xs mt-2" role="alert">
            {{ workMemoryError }}
          </p>
          <p
            v-if="agents.submissionError"
            class="kr-text-error-xs mt-2"
            role="alert"
          >
            {{ agents.submissionError }}
          </p>
          <div
            v-if="agents.receipt"
            class="mt-2 rounded-xl border border-success p-2"
            role="status"
          >
            <p class="font-semibold">
              {{
                agents.receipt.deduplicated
                  ? 'Existing submission recovered'
                  : 'Work order receipt confirmed'
              }}
            </p>
            <ul>
              <li
                v-for="todo in agents.receipt.todos"
                :key="todo.id"
                class="text-sm"
              >
                #{{ todo.id }} ·
                {{
                  todo.status === 'OPEN'
                    ? 'Queued for an AI agent'
                    : todo.status === 'DONE'
                      ? 'Marked done'
                      : 'Archived'
                }}
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div
        v-else-if="activePanel === 'commands'"
        class="kr-scroll kr-panel-tint-compact min-h-0 flex-1 overflow-y-auto"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="font-semibold">Your reusable commands</p>
          <button
            class="btn btn-xs"
            type="button"
            :disabled="registry.busy"
            @click="registry.refresh()"
          >
            Refresh
          </button>
        </div>
        <p class="kr-text-dim-xs">
          Say or type “Serendipity: run &lt;phrase&gt;”. Browser mappings use
          your signed-in account; delegation always prepares a draft for
          confirmation.
        </p>
        <p v-if="registry.error" class="kr-text-error-xs" role="alert">
          {{ registry.error }}
        </p>
        <ul class="mt-2 space-y-2">
          <li
            v-for="mapping in registry.commands"
            :key="mapping.phrase"
            class="rounded-xl border border-base-300 p-2"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-semibold">{{ mapping.phrase }}</span>
              <div class="flex gap-1">
                <button
                  class="btn btn-xs"
                  type="button"
                  @click="editMapping(mapping)"
                >
                  Edit
                </button>
                <button
                  class="btn btn-primary btn-xs"
                  type="button"
                  :disabled="registry.busy"
                  @click="send('Serendipity: run ' + mapping.phrase)"
                >
                  Run
                </button>
              </div>
            </div>
            <p class="kr-text-dim-xs">{{ actionLabels[mapping.action] }}</p>
            <p v-if="mapping.instruction" class="text-sm">
              {{ mapping.instruction }}
            </p>
          </li>
        </ul>
        <form
          class="mt-3 flex flex-col gap-2 border-t border-base-300 pt-3"
          @submit.prevent="saveMapping"
        >
          <p class="font-semibold">Connect a phrase to an action</p>
          <label class="text-xs font-semibold"
            >Phrase
            <input
              v-model="mappingDraft.phrase"
              class="kr-input-sm w-full"
              maxlength="100"
              required
              placeholder="check slime city"
            />
          </label>
          <label class="text-xs font-semibold"
            >Action
            <select
              v-model="mappingDraft.action"
              class="select select-bordered w-full"
            >
              <option
                v-for="action in commandActions"
                :key="action"
                :value="action"
              >
                {{ actionLabels[action] }}
              </option>
            </select>
          </label>
          <label
            v-if="mappingDraft.action === 'delegate'"
            class="text-xs font-semibold"
            >Agent instruction
            <textarea
              v-model="mappingDraft.instruction"
              class="textarea textarea-bordered w-full"
              maxlength="1986"
              required
            />
          </label>
          <button
            type="submit"
            class="btn btn-primary btn-sm self-start"
            :disabled="registry.busy"
          >
            Save mapping
          </button>
          <p v-if="mappingMessage" class="kr-text-dim-xs" role="status">
            {{ mappingMessage }}
          </p>
          <p class="kr-text-dim-xs">
            Saving an existing phrase replaces its mapping for your account
            only. Saving never runs the command.
          </p>
        </form>
      </div>
      <SerendipityMediaDiscovery
        v-else-if="activePanel === 'media'"
        :key="user.user?.id"
      />
      <SerendipityVideoWorkbench
        v-else-if="activePanel === 'video' && allowed"
        :key="user.user?.id"
        :initial-prompt="videoDraftPrompt"
      />
      <SerendipityCostumeCatalog
        v-else-if="activePanel === 'costumes' && user.isAdmin"
        :key="user.user?.id"
        class="min-h-0 flex-1"
      />
      <serendipity-ami-posts
        v-else-if="activePanel === 'ami' && user.isAdmin"
      />
      <serendipity-fifteen-seconds
        v-else-if="activePanel === 'films' && user.isAdmin"
      />
      <serendipity-forum-bots
        v-else-if="activePanel === 'bots' && user.isAdmin"
      />
      <living-portrait-studio
        v-else-if="activePanel === 'portraits' && user.isAdmin"
        :key="user.user?.id"
      />
      <command-center-habitats
        v-else-if="activePanel === 'operations' && user.isAdmin"
        class="min-h-0 flex-1"
        data-testid="serendipity-operations"
      />
      <div
        v-else-if="activePanel === 'feed'"
        class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-base-300 bg-base-100"
      >
        <div
          class="kr-text-eyebrow-bold kr-text-dim-xs-60 border-b border-base-300 px-3 py-2"
        >
          Message feed
        </div>
        <div
          class="kr-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3"
        >
          <p v-if="voice.recentMessages.length === 0" class="kr-text-dim-sm-50">
            Waiting for messages. Connect the relay, then say “Serendipity: turn
            butterflies on.”
          </p>
          <div
            v-for="message in voice.recentMessages"
            :key="message.id"
            class="flex items-start gap-2"
          >
            <span
              class="kr-text-eyebrow mt-0.5 rounded-full px-2 py-0.5 text-[0.65rem]"
              :class="roleClass(message.role)"
            >
              {{ message.role }}
            </span>
            <span class="text-sm text-base-content/90">{{ message.text }}</span>
          </div>
        </div>
      </div>

      <div
        v-else
        class="kr-scroll kr-panel-tint-compact min-h-0 flex-1 overflow-y-auto"
      >
        <p class="kr-text-eyebrow-bold kr-text-dim-xs-60 mb-2">
          Art drafts from voice ({{ voice.artRequests.length }})
        </p>
        <p v-if="!voice.artRequests.length" class="kr-text-dim-xs">
          No art drafts in this session.
        </p>
        <ul class="space-y-2">
          <li
            v-for="art in voice.artRequests"
            :key="art.id"
            class="rounded-lg border border-base-300 bg-base-100 p-2"
          >
            <p class="kr-text-semibold-sm">“{{ art.prompt }}”</p>
            <p class="kr-text-dim-xs-60 mt-0.5">
              style: {{ art.style || '—' }} · size: {{ art.size || '—' }} ·
              gallery: {{ art.gallery || '—' }}
            </p>
          </li>
        </ul>
        <p class="mt-2 text-[0.7rem] leading-snug text-base-content/50">
          Drafts only — review here, then generate through the normal Kind
          Robots art flow. Voice never generates or publishes images on its own.
        </p>
      </div>
    </div>
    <dialog
      ref="popupDialog"
      class="serendipity-popup rounded-2xl border border-base-300 bg-base-100 text-base-content shadow-2xl"
      :class="{ 'serendipity-popup-gallery': popup === 'gallery' }"
      aria-labelledby="serendipity-popup-title"
      @close="resetPopup"
    >
      <div v-if="popup" class="serendipity-popup-deck">
        <header
          class="flex shrink-0 items-center justify-between gap-2 border-b border-base-300 px-3 py-2"
        >
          <div class="flex min-w-0 items-center gap-2">
            <button
              v-if="
                (popup === 'gallery' && !namedConversation) ||
                popup === 'threads' ||
                popup === 'creative' ||
                (popup === 'voices' && voicesFromPartners)
              "
              type="button"
              class="serendipity-main-button btn btn-ghost"
              @click="openPopup(popup === 'creative' ? 'threads' : 'partners')"
            >
              Back
            </button>
            <h2 id="serendipity-popup-title" class="text-lg font-extrabold">
              {{
                popup === 'gallery' && namedConversation
                  ? 'New conversation'
                  : popup === 'threads' && history.partner
                    ? history.partner.name + ' · Threads'
                    : popup === 'creative' && history.partner
                      ? history.partner.name + ' · Beliefs and work'
                      : popupTitles[popup]
              }}
            </h2>
          </div>
          <button
            type="button"
            class="serendipity-main-button btn btn-ghost"
            data-popup-close
            @click="closePopup"
          >
            Close
          </button>
        </header>
        <div
          v-if="popup === 'partners'"
          class="kr-scroll min-h-0 flex-1 overflow-y-auto p-3"
        >
          <div class="serendipity-presets">
            <button
              v-for="choice in companions"
              :key="choice.mode"
              type="button"
              class="serendipity-preset"
              :aria-pressed="!friend.active && chat.mode === choice.mode"
              :disabled="choice.disabled"
              @click="pickCompanion(choice.mode)"
            >
              <chat-friend-avatar
                :src="choice.imagePath"
                :name="choice.name"
                size="lg"
              />
              <span>{{ choice.name }}</span>
            </button>
            <button
              v-for="row in recentConversationalists"
              :key="row.id"
              type="button"
              class="serendipity-preset"
              :aria-pressed="
                friend.active?.partner.kind === row.partner.kind &&
                friend.active?.partner.id === row.partner.id
              "
              :data-testid="'chat-friend-preset-' + row.id"
              @click="showPartnerHistory(row.partner)"
            >
              <chat-friend-avatar
                :src="row.partner.imagePath"
                :name="row.partner.name"
                :companion="row.partner.companion"
                size="lg"
              />
              <span>{{ row.partner.name }}</span>
            </button>
          </div>
          <div class="mt-3 flex flex-wrap gap-2">
            <button
              v-for="deal in partnerEncounters"
              v-show="friend.allowed"
              :key="deal.kind"
              type="button"
              class="serendipity-main-button btn btn-outline"
              :disabled="!friend.enabled || !!friend.dealing"
              @click="dealEncounter(deal.kind)"
            >
              {{ deal.label }}
            </button>
            <button
              type="button"
              class="serendipity-main-button btn btn-ghost"
              @click="openVoiceSettings"
            >
              Voice settings
            </button>
          </div>
          <p v-if="friend.error" role="alert" class="mt-2 text-sm text-error">
            {{ friend.error }}
          </p>
        </div>
        <chat-friend-add-partner
          v-else-if="popup === 'gallery' && friend.allowed"
          class="min-h-0 flex-1 rounded-none border-0"
          :mode="friendMode"
          :companion-name="companionName"
          :named-scope="namedConversation"
          :inspect-partner="!namedConversation"
          show-sisters
          embedded
          @companion="pickCompanion"
          @partner="showPartnerHistory"
          @close="closePopup"
          @opened="onGalleryThreadOpened"
        />
        <section
          v-else-if="popup === 'threads' && history.partner"
          class="kr-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3"
          data-testid="serendipity-partner-history"
        >
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="btn btn-primary min-h-11"
              :disabled="openingFromCenter"
              @click="startFreshWith(history.partner)"
            >
              New thread
            </button>
            <button
              type="button"
              class="btn btn-outline min-h-11"
              data-testid="serendipity-open-creative"
              @click="openPopup('creative')"
            >
              <Icon name="kind-icon:butterfly" class="size-5" />
              Beliefs and work
            </button>
            <button
              type="button"
              class="btn btn-ghost min-h-11"
              @click="openThreadManager"
            >
              All threads &amp; projects
            </button>
          </div>
          <p v-if="history.loading && !history.threads.length" role="status">
            Loading saved threads…
          </p>
          <p
            v-else-if="
              !history.loading && !history.error && !history.threads.length
            "
            role="status"
          >
            No saved threads with {{ history.partner.name }} yet.
          </p>
          <div
            v-if="history.error"
            role="alert"
            class="rounded-xl bg-base-200 p-3 text-error"
          >
            {{ history.error }}
            <button
              type="button"
              class="btn btn-ghost min-h-11"
              @click="history.retry()"
            >
              Try again
            </button>
          </div>
          <ul class="space-y-2">
            <li v-for="thread in history.threads" :key="thread.id">
              <button
                type="button"
                class="btn btn-ghost h-auto min-h-11 w-full justify-start gap-2 bg-base-200 text-left"
                :disabled="openingFromCenter"
                :aria-current="
                  friend.active?.thread.id === thread.id ? 'true' : undefined
                "
                :data-thread-id="thread.id"
                @click="openSavedConversation(thread.id)"
              >
                <span class="min-w-0 flex-1 break-words">{{
                  thread.title || defaultThreadTitle(thread.id)
                }}</span>
                <span v-if="thread.unreadCount" class="badge badge-secondary"
                  >{{ thread.unreadCount }} new</span
                >
                <small v-if="thread.lastMessageAt || thread.createdAt">{{
                  historyDate(thread.lastMessageAt || thread.createdAt)
                }}</small>
              </button>
            </li>
          </ul>
          <button
            v-if="history.nextBefore && !history.error"
            type="button"
            class="btn btn-ghost min-h-11"
            :disabled="history.loading"
            @click="history.load(true)"
          >
            {{ history.loading ? 'Loading…' : 'Older threads' }}
          </button>
          <p
            v-if="centerThreadError || friend.error"
            role="alert"
            class="text-error"
          >
            {{ centerThreadError || friend.error }}
          </p>
          <button
            type="button"
            class="btn btn-ghost min-h-11"
            @click="openEarlierQuickChats"
          >
            Earlier quick chats
          </button>
        </section>
        <chat-friend-creative-panel
          v-else-if="popup === 'creative' && history.partner"
          class="flex-1 overflow-y-auto p-3"
          :partner="history.partner"
        />
        <section
          v-else-if="popup === 'history'"
          class="kr-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3"
        >
          <p class="text-sm opacity-75">
            These saved quick messages predate threads. Opening them won’t
            resend anything.
          </p>
          <p v-if="chat.quickHistoryError" role="alert" class="text-error">
            {{ chat.quickHistoryError }}
          </p>
          <p
            v-else-if="!chat.quickHistoryLoading && !chat.quickHistory.length"
            role="status"
          >
            No earlier quick chats were saved.
          </p>
          <article
            v-for="turn in chat.quickHistory"
            :key="turn.id"
            class="space-y-1 rounded-xl border border-base-300 p-3"
          >
            <p class="text-xs font-semibold">
              {{ turn.mode === 'mature' ? 'Sabrina Casanova' : 'Serendipity' }}
              ·
              <time :datetime="turn.createdAt">{{
                new Date(turn.createdAt).toLocaleDateString()
              }}</time>
            </p>
            <p class="whitespace-pre-wrap break-words">
              <strong>You:</strong> {{ turn.message }}
            </p>
            <p v-if="turn.reply" class="whitespace-pre-wrap break-words">
              {{ turn.reply }}
            </p>
            <p v-else class="text-sm opacity-75">No reply was saved.</p>
          </article>
          <p v-if="chat.quickHistoryLoading" role="status">
            Loading earlier chats…
          </p>
          <button
            v-if="chat.quickHistoryBefore && !chat.quickHistoryLoading"
            class="btn btn-outline"
            type="button"
            @click="chat.loadQuickHistory(false)"
          >
            Load older
          </button>
          <button
            v-else-if="chat.quickHistoryError"
            class="btn btn-outline"
            type="button"
            @click="chat.loadQuickHistory()"
          >
            Try again
          </button>
        </section>
        <div
          v-else-if="popup === 'voices'"
          class="kr-scroll min-h-0 flex-1 overflow-y-auto p-3"
        >
          <SerendipityVoiceProfiles :key="user.user?.id" />
        </div>
        <living-portrait-next
          v-else-if="popup === 'upnext'"
          class="min-h-0 flex-1 p-3"
        />
        <SerendipityNewsResearch
          v-else-if="popup === 'research'"
          :key="user.user?.id"
          class="min-h-0 flex-1"
        />
        <div
          v-else-if="popup === 'effects'"
          class="kr-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3"
        >
          <div>
            <p class="kr-text-eyebrow-bold kr-text-dim-xs-60">
              Active animations
            </p>
            <p v-if="activeEffects.length === 0" class="kr-text-dim-sm-50 mt-1">
              None running.
            </p>
            <ul v-else class="mt-1 space-y-1">
              <li
                v-for="effect in activeEffects"
                :key="effect.id"
                class="flex items-center gap-2 text-sm font-semibold"
              >
                <Icon
                  :name="effect.icon"
                  class="kr-icon-4"
                  :style="{ color: effect.color }"
                />
                {{ effect.label }}
              </li>
            </ul>
          </div>

          <div class="border-t border-base-300 pt-2">
            <p class="kr-text-eyebrow-bold kr-text-dim-xs-60">Theme</p>
            <p class="mt-1 text-sm font-semibold">{{ currentTheme }}</p>
          </div>

          <div v-if="voice.lastAppliedText" class="text-xs text-success">
            Last applied: {{ voice.lastAppliedText }}
          </div>
        </div>
      </div>
    </dialog>
  </section>
  <section v-else class="kr-surface p-4">
    <p>Serendipity requires a signed-in Family or administrator account.</p>
  </section>
</template>

<script setup lang="ts">
import type { ChatPartnerCard } from '@/utils/chatFriend'
import { defaultThreadTitle } from '@/utils/chatPartnerThreadHistory'
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import { CHAT_FRIEND_MAX_TEXT } from '@/utils/chatFriend'
import { CHAT_SEEN_REACTION } from '@/utils/chatReactions'
import { useConductorStore } from '@/stores/conductorStore'
import { useChatFriendDockStore } from '@/stores/chatFriendDockStore'
import { useChatFriendWakeStore } from '@/stores/chatFriendWakeStore'
import {
  companionCards,
  parseCompanionMode,
  partnerFitsMode,
  type ChatCompanionMode,
} from '@/utils/chatFriendPartners'
import type { EncounterKind } from '@/utils/chatFriendEncounter'
import {
  useSerendipityVoiceStore,
  type VoiceBusRole,
} from '@/stores/serendipityVoiceStore'
import { useAnimationStore } from '@/stores/animationStore'
import { useThemeStore } from '@/stores/themeStore'
import { useProjectStore } from '@/stores/projectStore'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityArtStatusStore } from '@/stores/serendipityArtStatusStore'
import { useSerendipityAgentStore } from '@/stores/serendipityAgentStore'
import { useChatFriendMemoryStore } from '@/stores/chatFriendMemoryStore'
import {
  materializeWorkMemory,
  workMemoryScope,
  type WorkMemoryDraft,
  type WorkMemorySource,
} from '@/utils/serendipityWorkMemory'
import { useSerendipityProjectProposalStore } from '@/stores/serendipityProjectProposalStore'
import { projectProposalIntent } from '@/utils/serendipityProjectProposal'
import { useSerendipityCommandStore } from '@/stores/serendipityCommandStore'
import { useSerendipityVoiceProfileStore } from '@/stores/serendipityVoiceProfileStore'
import { useSerendipityListenerStore } from '@/stores/serendipityListenerStore'
import { useSerendipityChatStore } from '@/stores/serendipityChatStore'
import { useSerendipityMediaStore } from '@/stores/serendipityMediaStore'
import { useSerendipityMediaPlayerStore } from '@/stores/serendipityMediaPlayerStore'
import { chatProblemLine, chatWaitLine } from '@/utils/serendipityChatReceipt'
import { mediaDiscovery } from '@/utils/serendipityMediaDiscovery'
import { mediaCommand } from '@/utils/serendipityMediaReader'
import { videoDraftIntent } from '@/utils/serendipityVideo'
import { useSerendipityReplySpeechStore } from '@/stores/serendipityReplySpeechStore'
import { useSerendipityStageArtStore } from '@/stores/serendipityStageArtStore'
import { useHolodeckWalkthroughStore } from '@/stores/holodeckWalkthroughStore'
import { useSerendipityMouthStore } from '@/stores/serendipityMouthStore'
import { mouthOpenness } from '@/utils/serendipityAudioVisemes'
import { useSerendipityMouthArtStore } from '@/stores/serendipityMouthArtStore'
import { mouthMaskStyle } from '@/utils/serendipityMouthArt'
import { useSerendipityPortraitPlaybackStore } from '@/stores/serendipityPortraitPlaybackStore'
import { PORTRAIT_INTERVALS } from '@/utils/serendipityPortraitPlayback'
import { useLivingPortraitStore } from '@/stores/livingPortraitStore'
import type { PortraitWho } from '@/utils/livingPortrait/cast'
import { SERENDIPITY_PORTRAIT } from '@/utils/serendipityPortrait'
import { newestSerendipityThread } from '@/utils/serendipityPortal'
import { assistantVoiceSubject } from '@/utils/characterVoiceProfile'
import { useSerendipityPortableVoiceStore } from '@/stores/serendipityPortableVoiceStore'
import type { SerendipityStageSlot } from '@/utils/serendipityStageArt'
import type { SerendipityChatMode } from '@/utils/serendipityChatPreset'
import {
  commandActions,
  localCommandText,
  mappedPhrase,
  type CommandMapping,
  type CommandAction,
} from '@/utils/serendipityCommands'

const voice = useSerendipityVoiceStore()
const animationStore = useAnimationStore()
const themeStore = useThemeStore()
const user = useUserStore()
const projects = useProjectStore()
const agents = useSerendipityAgentStore()
const conductor = useConductorStore()
const agentWorkForm = ref<HTMLFormElement | null>(null)
const centerThreadError = ref('')
const centerEditThreadId = ref<number | null>(null)
const quickSendError = ref('')
const startingFirstThread = ref(false)
const currentPortalThread = () => friend.active
const firstThreadDraft = ref<{ id: number; text: string } | null>(null)
const openingFromCenter = ref(false)
const editingTitle = ref(false)
const partnerMemory = useChatFriendMemoryStore()
const projectProposal = useSerendipityProjectProposalStore()
const artStatus = useSerendipityArtStatusStore()
const registry = useSerendipityCommandStore()
const listener = useSerendipityListenerStore()
const voiceProfiles = useSerendipityVoiceProfileStore()
const chat = useSerendipityChatStore()
const media = useSerendipityMediaStore()
const mediaPlayer = useSerendipityMediaPlayerStore()
const replySpeech = useSerendipityReplySpeechStore()
const stageArt = useSerendipityStageArtStore()
const walkthrough = useHolodeckWalkthroughStore()
const portraitPlayback = useSerendipityPortraitPlaybackStore()
const chatQuestion = ref('')
watch(
  () => user.user?.id,
  () => {
    chatQuestion.value = ''
    firstThreadDraft.value = null
    quickSendError.value = ''
  },
)
const videoDraftPrompt = ref('')
const lastQuestion = ref('')
const textScroller = ref<HTMLElement | null>(null)
const isSabrina = computed(() => chat.canUseMature && chat.mode === 'mature')
const companionName = computed(() =>
  isSabrina.value ? 'Sabrina Casanova' : 'Serendipity',
)
const companionPortrait = computed(() => {
  const subject = isSabrina.value ? 'sabrina' : 'serendipity'
  if (portraitPlayback.narrator === subject && portraitPlayback.portrait)
    return portraitPlayback.portrait
  return isSabrina.value
    ? stageArt.images.sabrina || ''
    : stageArt.images.serendipity || SERENDIPITY_PORTRAIT
})
const companionShortName = computed(() =>
  isSabrina.value ? 'Sabrina' : 'Serendipity',
)
function openVoiceSettings() {
  const partner = friend.active
  if (partner?.voiceSubject)
    voiceProfiles.focusSubject(partner.voiceSubject, {
      name: partner.partner.name,
      portrait: partner.partner.imagePath ?? '',
    })
  else
    voiceProfiles.focusSubject(
      assistantVoiceSubject(isSabrina.value ? 'mature' : 'standard'),
    )
  void openPopup('voices')
}
const portable = useSerendipityPortableVoiceStore()
const portableMode = computed(
  () =>
    !voice.connected &&
    portable.supported &&
    listener.state === 'off' &&
    !voice.playbackBusy,
)
const relayLabel = computed(() => {
  if (voice.connected) return 'Voice relay online'
  return portable.supported ? 'Voice on this device' : 'Voice relay offline'
})
const micListening = computed(() =>
  portableMode.value
    ? portable.state === 'listening' || portable.state === 'hearing'
    : listener.state === 'listening',
)
const portableLabel = computed(() => {
  if (portable.state === 'loading')
    return portable.progress > 0 && portable.progress < 100
      ? 'Loading speech ' + portable.progress + '%'
      : 'Getting ready…'
  if (portable.state === 'listening') return 'Listening · tap to send'
  if (portable.state === 'hearing') return 'Tap when you’re done'
  if (portable.state === 'transcribing') return 'Writing it down…'
  if (chat.busy) return companionShortName.value + ' is thinking…'
  return 'Talk to ' + companionShortName.value
})
const mainMicLabel = computed(() => {
  if (portableMode.value) return portableLabel.value
  return !voice.connected && listener.state === 'off' && !voice.playbackBusy
    ? 'Connect microphone'
    : microphoneLabel.value
})
let spokenTurn = false
function togglePortable() {
  if (allowed.value) void portable.toggle()
}
async function talkFromDevice(text: string) {
  if (!allowed.value || chat.busy || chat.pending || chat.accepted) return
  selectPanel('chat')
  chatQuestion.value = text
  spokenTurn = true
  try {
    await submitChat()
  } finally {
    spokenTurn = false
  }
}
portable.onHeard((text) => {
  void talkFromDevice(text)
})
const friend = useChatFriendStore()
const history = useChatPartnerHistoryStore()
const historyDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
const friendDock = useChatFriendDockStore()
const friendWake = useChatFriendWakeStore()
const route = useRoute()
const popupTitles = {
  partners: 'Chat partners',
  gallery: 'Partner gallery',
  history: 'Earlier quick chats',
  threads: 'Saved threads',
  creative: 'Beliefs and work',
  voices: 'Voice settings',
  effects: 'Effects',
  upnext: 'What she does next',
  research: 'Search news sources',
} as const
type Popup = keyof typeof popupTitles
const popup = ref<Popup | null>(null)
const voicesFromPartners = ref(false)
const namedConversation = ref<{
  projectSlug: string | null
  projectName: string | null
} | null>(null)
const popupDialog = ref<HTMLDialogElement | null>(null)
const partnerPicker = ref<HTMLButtonElement | null>(null)
let returnToPartnerPicker = false
const partnerEncounters = [
  { kind: 'chance', label: 'Chance encounter' },
  { kind: 'crossover', label: 'Crossover' },
] as const
const recentPartners = computed(() =>
  friend.allowed
    ? friend.sortedThreads.filter((row) =>
        partnerFitsMode(row.partner, friendMode.value),
      )
    : [],
)

const recentConversationalists = computed(() => {
  const seen = new Set<string>()
  return recentPartners.value.filter(({ partner }) => {
    const key = partner.kind + ':' + partner.id
    if (partner.companion || seen.has(key)) return false
    seen.add(key)
    return true
  })
})

watch(
  () => friendDock.pageListRequests,
  () => void openPopup('partners'),
)

async function openPopup(next: Popup) {
  if (!allowed.value || (next === 'gallery' && !friend.allowed)) return
  if (moreTools.value?.open) {
    moreTools.value.querySelector('summary')?.focus()
    moreTools.value.open = false
  }
  if (!popupDialog.value?.open) returnToPartnerPicker = next === 'partners'
  if (next === 'voices') voicesFromPartners.value = popup.value === 'partners'
  popup.value = next
  await nextTick()
  const dialog = popupDialog.value
  if (!dialog || popup.value !== next || !allowed.value) return
  if (!dialog.open) dialog.showModal()
  dialog.querySelector<HTMLButtonElement>('[data-popup-close]')?.focus()
}

function resetPopup() {
  if (popupDialog.value?.open) return
  popup.value = null
  namedConversation.value = null
  history.clear()
  if (!returnToPartnerPicker) return
  returnToPartnerPicker = false
  void nextTick(() => {
    if (!popup.value) partnerPicker.value?.focus()
  })
}

function closePopup() {
  popupDialog.value?.close()
  resetPopup()
}
const friendMode = computed<ChatCompanionMode>(() =>
  isSabrina.value ? 'mature' : 'standard',
)
const stageName = computed(
  () =>
    friend.activeSpeaker?.name ??
    friend.active?.partner.name ??
    companionName.value,
)
const sceneArt = computed(
  () => friend.active?.thread.scene?.location.imagePath || '',
)
const mouth = useSerendipityMouthStore()
const partnerPortrait = computed(() => {
  const sister = friend.active?.partner.companion
  if (sister === 'sabrina') return stageArt.images.sabrina || ''
  if (sister === 'serendipity')
    return stageArt.images.serendipity || SERENDIPITY_PORTRAIT
  return friend.activeExpression || ''
})
const stagePortrait = computed(() =>
  friend.active ? partnerPortrait.value : companionPortrait.value,
)
const mouthArt = useSerendipityMouthArtStore()
const mouthMask = computed(() =>
  mouthMaskStyle(isSabrina.value ? 'sabrina' : 'serendipity'),
)
// Mouth shapes are edits of the original narrator portrait, so they only line
// up over that exact image, not a cached expression or a chat partner.
const mouthFrame = computed(() => {
  if (friend.active || !mouth.speaking) return ''
  const original = isSabrina.value
    ? stageArt.images.sabrina
    : stageArt.images.serendipity
  if (!original || stagePortrait.value !== original) return ''
  return mouthArt.frame(mouth.pose)
})

const living = useLivingPortraitStore()
const livingWho = computed<PortraitWho | null>(() => {
  const partner = friend.active?.partner
  if (!partner) return isSabrina.value ? 'sabrina' : 'serendipity'
  if (partner.companion) return partner.companion
  const name = partner.name.trim().toLowerCase()
  return name === 'vivienne' || name === 'ruby' ? name : null
})
// Until she has a talking clip, the drawn portrait and its mouth shapes speak.
const livingStage = computed(
  () =>
    living.alive &&
    living.who === livingWho.value &&
    (!mouth.speaking || living.canTalk),
)
const livingNote = computed(() => {
  if (living.who !== livingWho.value || !living.report) return ''
  if (living.alive)
    return living.next ? 'Next: ' + living.next.label : 'Now: ' + living.now
  if (!user.isAdmin) return ''
  return living.waitingFirst
    ? 'Next: ' + living.waitingFirst.label + ' (not made yet)'
    : 'Choose what she does'
})

async function pickCompanion(mode: SerendipityChatMode) {
  if (startingFirstThread.value || openingFromCenter.value) return
  if (chat.mode !== mode) {
    if (chat.busy || chat.loading || chat.pending || chat.accepted) return
    chooseChatMode(mode)
    if (chat.mode !== mode) return
    if (friend.active && !partnerFitsMode(friend.active.partner, mode))
      friend.closeThread()
  }
  if (!friend.allowed) {
    friend.closeThread()
    selectPanel('chat')
    closePopup()
    return
  }
  const account = user.user?.id
  const intent = popup.value
  openingFromCenter.value = true
  try {
    const card = await friend.resolveCompanionCard(mode)
    if (
      card &&
      account === user.user?.id &&
      popup.value === intent &&
      allowed.value
    )
      showPartnerHistory(card)
  } finally {
    openingFromCenter.value = false
  }
}

function showPartnerHistory(card: ChatPartnerCard) {
  if (!friend.allowed || !partnerFitsMode(card, friendMode.value)) return
  centerThreadError.value = ''
  history.browse(card)
  void openPopup('threads')
}

function showCurrentHistory() {
  const card = friend.active?.partner
  if (card) showPartnerHistory(card)
  else void pickCompanion(chat.mode)
}

async function pickRecent(id: number) {
  const account = user.user?.id
  if (!account || !recentPartners.value.some((row) => row.id === id))
    return false
  await friend.openThread(id)
  if (
    !allowed.value ||
    account !== user.user?.id ||
    friend.active?.thread.id !== id ||
    friend.error
  )
    return false
  selectPanel('chat')
  if (popup.value === 'partners') closePopup()
  return true
}

function newFromCenter(project: { slug: string; name: string } | null) {
  if (!allowed.value || !friend.allowed || (project && !user.isAdmin)) return
  namedConversation.value = {
    projectSlug: project?.slug ?? null,
    projectName: project?.name ?? null,
  }
  void openPopup('gallery')
}

async function openFromCenter(id: number) {
  if (openingFromCenter.value || !allowed.value) return
  const account = user.user?.id
  openingFromCenter.value = true
  centerThreadError.value = ''
  try {
    if (!(await pickRecent(id)) && account === user.user?.id && allowed.value)
      centerThreadError.value = 'Could not open that conversation.'
  } finally {
    openingFromCenter.value = false
  }
}

function onGalleryThreadOpened() {
  if (friend.active) selectPanel('chat')
  closePopup()
}

async function assignFromCenter() {
  selectPanel('queue')
  await nextTick()
  agentWorkForm.value?.querySelector<HTMLInputElement>('input')?.focus()
}

function planFromCenter() {
  if (projectProposal.start()) selectPanel('queue')
}

async function dealEncounter(kind: EncounterKind) {
  const id = await friend.startEncounter(kind, friendMode.value)
  if (id && friend.active?.thread.id === id) {
    selectPanel('chat')
    if (popup.value === 'partners') closePopup()
  }
}

async function setTexting(event: Event) {
  await friend.setEnabled((event.target as HTMLInputElement).checked)
}

/** ?partner=forum:12 opens a chat with a bot from Rainbow Butterflies. */
async function openLinkedPartner() {
  const id = Number(
    /^forum:([1-9]\d{0,9})$/.exec(String(route.query.partner))?.[1],
  )
  if (!id) return false
  const account = user.user?.id
  await friend.openPartner({ kind: 'FORUM_BOT', id })
  if (account !== user.user?.id || !allowed.value) return true
  const opened = friend.active?.partner
  if (opened && !partnerFitsMode(opened, friendMode.value))
    chooseChatMode('mature')
  else selectPanel('chat')
  void navigateTo({ query: {} }, { replace: true })
  return true
}

let portalVisit = 0
async function startFriend() {
  const visit = ++portalVisit
  const account = user.user?.id
  await friend.initialize()
  if (
    visit !== portalVisit ||
    !account ||
    account !== user.user?.id ||
    !allowed.value
  )
    return
  void friendDock.start()
  void friendWake.init()
  if (await openLinkedPartner()) return
  const wanted = Number(route.query.chat)
  if (route.query.chat != null) {
    if (Number.isSafeInteger(wanted) && wanted > 0) await pickRecent(wanted)
    return
  }
  if (
    route.query.companion ||
    activePanel.value !== 'chat' ||
    friend.active ||
    friend.loading ||
    friend.threadListError
  )
    return
  const latest = newestSerendipityThread(recentPartners.value)
  if (latest) await pickRecent(latest.id)
}

const artBackground = (slot: SerendipityStageSlot) => {
  const src = stageArt.images[slot]
  return src ? 'url("' + src + '")' : 'none'
}
const stageArtStyle = computed(() => ({
  '--sr-wide': artBackground('observatoryWide'),
  '--sr-portrait': artBackground('observatoryPortrait'),
  '--sr-cabaret': artBackground('cabaretWide'),
  '--sr-corner': artBackground('cornerOrnament'),
  '--sr-rail': artBackground('edgingRail'),
  '--sr-inlay': artBackground('conversationInlay'),
  '--sr-deck': artBackground('controlDeck'),
}))
const companions = computed(() =>
  companionCards(stageArt.images, chat.canUseMature).map((companion) => ({
    ...companion,
    disabled:
      chat.mode !== companion.mode &&
      (chat.busy || !!chat.pending || !!chat.accepted || chat.loading),
  })),
)

function chooseChatMode(mode: SerendipityChatMode) {
  chat.selectMode(mode)
  chatQuestion.value = ''
  lastQuestion.value = ''
  selectPanel('chat')
}

function speakChatReply(automatic = true) {
  const id = chat.replyId
  const account = user.user?.id
  const mode = chat.mode
  if (!id || !account || !chat.reply || activePanel.value !== 'chat') return
  void replySpeech.deliver(
    id,
    chat.reply,
    mode,
    () =>
      allowed.value &&
      user.user?.id === account &&
      chat.mode === mode &&
      chat.replyId === id &&
      activePanel.value === 'chat',
    automatic,
    spokenTurn,
  )
}

function discoverMedia(text: string) {
  const intent = mediaDiscovery(text)
  if (!intent || !allowed.value) return false
  selectPanel('media')
  void media.loadLibraries(intent)
  return true
}

function controlMedia(text: string) {
  const command = mediaCommand(text)
  if (!command || !allowed.value) return false
  if (command.action !== 'play') return mediaPlayer.command(command.action)
  selectPanel('media')
  void media.findAndPlay({ query: command.query, kind: command.kind })
  return true
}

function openVideoDraft(text: string) {
  const prompt = videoDraftIntent(text)
  if (!prompt || !allowed.value) return false
  videoDraftPrompt.value = prompt
  selectPanel('video')
  return true
}

const textReceipt = computed(() => {
  if (chat.phase === 'sending') return 'Sending…'
  if (chat.phase === 'delivered') return 'Delivered'
  return textSeen.value ? CHAT_SEEN_REACTION : ''
})
const textWriting = computed(
  () => chat.phase === 'seen' || chat.phase === 'typing',
)
const textSeen = computed(() => textWriting.value || chat.phase === 'replied')
const chatWaitText = computed(() =>
  chat.phase === 'delivered'
    ? chatWaitLine(chat.waitingOn, companionName.value, chat.waitedMs)
    : '',
)
const textStatus = computed(() => {
  if (textWriting.value) return companionName.value + ' is typing.'
  if (chat.phase === 'replied')
    return 'Reply from ' + companionName.value + ' received.'
  return textReceipt.value
})
watch(
  () => [lastQuestion.value, chat.phase, chat.preview, chat.reply],
  async ([question], previous) => {
    const scroller = textScroller.value
    const follow =
      question !== previous?.[0] ||
      !scroller ||
      scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 64
    if (!follow) return
    await nextTick()
    if (textScroller.value)
      textScroller.value.scrollTop = textScroller.value.scrollHeight
  },
)

// A turn still waiting from before a reload is followed again. Its reply is
// shown, not read aloud, because nobody just asked for it here.
async function restoreChat() {
  await chat.refresh()
  if (!chat.accepted || chat.busy) return
  lastQuestion.value = chat.accepted.message
  await chat.submit()
}

async function submitChat() {
  quickSendError.value = ''
  if (!chat.accepted && !chat.pending && openVideoDraft(chatQuestion.value)) {
    chatQuestion.value = ''
    return
  }
  if (!chat.accepted && !chat.pending && discoverMedia(chatQuestion.value)) {
    chatQuestion.value = ''
    return
  }
  if (!chat.accepted && !chat.pending && controlMedia(chatQuestion.value)) {
    chatQuestion.value = ''
    return
  }
  if (!chat.accepted && !chat.pending && !chatQuestion.value.trim()) return
  if (
    friend.allowed &&
    !spokenTurn &&
    !chat.accepted &&
    !chat.pending &&
    !friend.active
  ) {
    if (startingFirstThread.value) return
    const account = user.user?.id
    const text = chatQuestion.value.trim()
    if (!friend.enabled && !friend.threadListLoading) {
      quickSendError.value =
        'Texting is paused. Turn it on in Workspace → Settings. Your draft is still here.'
      return
    }
    startingFirstThread.value = true
    firstThreadDraft.value = null
    try {
      if (!(await friend.openCompanionThread(friendMode.value))) {
        if (account === user.user?.id)
          quickSendError.value =
            friend.error ||
            'Could not open a saved conversation. Your draft is still here.'
        return
      }
      const thread = currentPortalThread()
      if (account !== user.user?.id || !thread) return
      const id = thread.thread.id
      if (await friend.send(text)) {
        if (account === user.user?.id && chatQuestion.value.trim() === text)
          chatQuestion.value = ''
      } else if (
        account === user.user?.id &&
        currentPortalThread()?.thread.id === id
      ) {
        firstThreadDraft.value = { id, text }
      }
      return
    } finally {
      startingFirstThread.value = false
    }
  }
  if (!chat.accepted && !chat.pending && !chat.activeModel) {
    const account = user.user?.id
    await chat.refresh()
    if (!allowed.value || user.user?.id !== account) return
    if (!chat.activeModel && !chat.accepted) {
      quickSendError.value =
        'The text model is unavailable. Your message was not sent. Check Workspace → Settings, then try again.'
      return
    }
  }
  const message =
    chat.accepted?.message || chat.pending?.message || chatQuestion.value.trim()
  if (message) lastQuestion.value = message
  if (spokenTurn || replySpeech.preference.enabled) replySpeech.prepareVoice()
  if (await chat.submit(chatQuestion.value)) {
    chatQuestion.value = ''
    speakChatReply()
  }
}
const microphoneLabel = computed(() => {
  if (replySpeech.rearming) return 'Cancel microphone resume'
  if (replySpeech.preparing || voice.playbackBusy) return 'Stop reply'
  if (listener.wakeArmed) return 'Pause microphone'
  if (listener.state === 'listening') return 'Pause microphone'
  if (listener.state === 'checking') return 'Checking speech…'
  if (listener.state === 'acquiring') return 'Requesting microphone…'
  if (listener.state === 'stopping') return 'Releasing…'
  return 'Start microphone'
})
const microphoneBusy = computed(
  () =>
    listener.state === 'checking' ||
    listener.state === 'acquiring' ||
    listener.state === 'stopping',
)
function toggleMicrophone() {
  if (!allowed.value) return
  if (replySpeech.rearming || replySpeech.preparing || voice.playbackBusy) {
    replySpeech.cancel()
    return
  }
  if (listener.state === 'listening') void listener.pause()
  else if (listener.state === 'off') {
    if (!voice.connected) {
      selectPanel('settings')
      return
    }
    if (!listener.enabled) listener.setEnabled(true)
    void listener.start()
  }
}
// Relay-bound local commands. Recognized speech goes only through the leased
// speech route; typed input keeps the existing typed route.
function dispatchRelay(text: string, viaSpeech: boolean) {
  const task = text.trim().replace(/^serendipity\s*[:,]?\s*/i, '')
  if (viaSpeech) {
    voice.cancelCharacterReply()
    void listener.sendLeased(task)
  } else void voice.sendVoiceText(text)
}
listener.onRecognized((task) => {
  if (allowed.value) return send('Serendipity: ' + task, true)
})
const actionLabels: Record<CommandAction, string> = {
  'agent-queue': 'Show agent queue',
  delegate: 'Prepare agent work order',
  'butterflies-on': 'Turn butterflies on',
  'butterflies-off': 'Turn butterflies off',
  'animations-off': 'Turn animations off',
}
const mappingDraft = ref<CommandMapping>({
  phrase: '',
  action: 'agent-queue',
  instruction: null,
})
const mappingMessage = ref('')
function editMapping(mapping: CommandMapping) {
  mappingDraft.value = { ...mapping }
  mappingMessage.value = ''
}
async function saveMapping() {
  mappingMessage.value = ''
  const draft = {
    ...mappingDraft.value,
    instruction:
      mappingDraft.value.action === 'delegate'
        ? mappingDraft.value.instruction
        : null,
  }
  if (await registry.save(draft)) {
    mappingMessage.value = 'Mapping saved.'
    mappingDraft.value = {
      phrase: '',
      action: 'agent-queue',
      instruction: null,
    }
  }
}
const allowed = computed(
  () => user.isLoggedIn && (user.isAdmin || user.isFamily),
)

watch(
  () => [user.user?.id, allowed.value, user.isAdmin],
  () => {
    portalVisit++
    closePopup()
    friend.closeThread()
    portable.cancel()
    if (import.meta.client) portable.init()
    if (import.meta.client && allowed.value) void startFriend()
  },
  { immediate: true },
)

watch(friendMode, (mode) => {
  if (friend.active && !partnerFitsMode(friend.active.partner, mode))
    friend.closeThread()
})
const emptyDraft = (): WorkMemoryDraft => ({
  title: '',
  description: '',
  priority: 'NORMAL',
})
const credential = ref('')
const utterance = ref('')
const workDrafts = ref<WorkMemoryDraft[]>([emptyDraft()])
const displayedDrafts = computed<WorkMemoryDraft[]>(
  () => agents.pending?.orders ?? workDrafts.value,
)
const validDrafts = computed(() =>
  workDrafts.value.every(
    (draft) => draft.title.trim() && draft.description.trim(),
  ),
)

const checkingWorkMemory = ref(false)
const workMemoryError = ref('')
const workMemorySource = computed<WorkMemorySource | null>(() => {
  const accountId = user.user?.id
  const thread = friend.active
  if (!allowed.value || !accountId || !friend.allowed || !thread) return null
  return {
    accountId,
    threadId: thread.thread.id,
    partnerKey: thread.partner.key,
    partnerName: thread.partner.name,
  }
})
const workMemoryScopeKey = computed(() =>
  workMemorySource.value ? workMemoryScope(workMemorySource.value) : '',
)
watch(
  workMemoryScopeKey,
  () => {
    if (workDrafts.value.some((draft) => draft.memory)) {
      for (const draft of workDrafts.value) delete draft.memory
      workMemoryError.value =
        'The chat partner changed. Unsaved work notes were detached.'
    }
  },
  { flush: 'sync' },
)

async function manageWorkMemory() {
  const source = workMemorySource.value
  if (!source) return
  selectPanel('chat')
  await partnerMemory.show(source.threadId)
}

async function submitOrders() {
  if (!allowed.value || checkingWorkMemory.value) return
  const account = user.user?.id
  workMemoryError.value = ''
  if (agents.pending || !workDrafts.value.some((draft) => draft.memory)) {
    if (await agents.submit(workDrafts.value)) workDrafts.value = [emptyDraft()]
    return
  }

  const source = workMemorySource.value
  if (!source) return
  const scope = workMemoryScope(source)
  const reviewed = workDrafts.value.map((draft) => ({ ...draft }))
  checkingWorkMemory.value = true
  try {
    const current = await partnerMemory.readWorkMemories(
      source.threadId,
      source.accountId,
    )
    if (
      !allowed.value ||
      user.user?.id !== account ||
      workMemoryScopeKey.value !== scope
    )
      return
    if (!current)
      throw new Error(
        'The selected memories could not be checked. Nothing was queued.',
      )
    if (JSON.stringify(reviewed) !== JSON.stringify(workDrafts.value))
      throw new Error(
        'The work draft changed during review. Confirm the updated draft again.',
      )
    const send = reviewed.map((draft) =>
      materializeWorkMemory(draft, source, current),
    )
    if (await agents.submit(send)) workDrafts.value = [emptyDraft()]
  } catch (failure) {
    if (allowed.value && user.user?.id === account)
      workMemoryError.value =
        failure instanceof Error
          ? failure.message
          : 'The work notes could not be checked.'
  } finally {
    checkingWorkMemory.value = false
  }
}
const repairingPlacement = ref(false)
const placementMessage = ref('')
const panels = [
  { key: 'front', label: 'Command center' },
  { key: 'chat', label: 'Chat' },
  { key: 'media', label: 'Media' },
  { key: 'video', label: 'Create video' },
  { key: 'settings', label: 'Settings' },
  { key: 'connections', label: 'Connections' },
  { key: 'queue', label: 'Agent queue' },
  { key: 'commands', label: 'Commands' },
  { key: 'feed', label: 'Relay diagnostics' },
  { key: 'art', label: 'Art drafts' },
  { key: 'operations', label: 'Operations' },
  { key: 'costumes', label: 'Costume catalogue' },
  { key: 'portraits', label: 'Living portraits' },
  { key: 'ami', label: 'AMI posts' },
  { key: 'films', label: '5 Seconds' },
  { key: 'bots', label: 'Rainbow characters' },
] as const
const adminPanels: readonly string[] = [
  'operations',
  'costumes',
  'portraits',
  'ami',
  'films',
  'bots',
]
/** Panels a link can open with ?panel=. */
const linkedPanels: readonly string[] = [
  'ami',
  'films',
  'bots',
  'connections',
  'portraits',
]
function linkedPanel() {
  const panel = panels.find((entry) => entry.key === route.query.panel)?.key
  return user.isAdmin && panel && linkedPanels.includes(panel) ? panel : null
}
const activePanel = ref<(typeof panels)[number]['key']>(linkedPanel() ?? 'chat')
const workspaceDock = ref<HTMLElement | null>(null)
const moreTools = ref<HTMLDetailsElement | null>(null)
const visiblePanels = computed(() =>
  panels.filter(
    (panel) =>
      panel.key !== 'feed' &&
      (!adminPanels.includes(panel.key) || user.isAdmin) &&
      (panel.key !== 'art' || voice.artRequests.length > 0),
  ),
)
const settingsClose = ref<HTMLButtonElement | null>(null)
function closePortalSettings() {
  selectPanel('chat')
  void nextTick(() => moreTools.value?.querySelector('summary')?.focus())
}
async function openSavedConversation(id: number) {
  const account = user.user?.id,
    card = history.partner
  if (
    !account ||
    !card ||
    !history.threads.some((row) => row.id === id) ||
    openingFromCenter.value
  )
    return
  openingFromCenter.value = true
  centerThreadError.value = ''
  try {
    await friend.openThread(id)
    if (account !== user.user?.id || history.partner !== card || !allowed.value)
      return
    if (friend.active?.thread.id !== id || friend.error) {
      centerThreadError.value = 'Could not open that conversation.'
      return
    }
    selectPanel('chat')
    closePopup()
  } finally {
    openingFromCenter.value = false
  }
}
function openEarlierQuickChats() {
  void openPopup('history')
  void chat.loadQuickHistory()
}
function openThreadManager() {
  closePopup()
  manageConversations()
}
function manageConversations(id?: number) {
  centerEditThreadId.value = id ?? null
  selectPanel('front')
}
async function startFreshWith(card: ChatPartnerCard | null | undefined) {
  if (
    !card ||
    startingFirstThread.value ||
    openingFromCenter.value ||
    !friend.allowed
  )
    return
  const prior = popup.value,
    current = friend.active?.thread.id
  const account = user.user?.id
  const wanted = () =>
    allowed.value &&
    account === user.user?.id &&
    prior === popup.value &&
    current === friend.active?.thread.id
  openingFromCenter.value = true
  centerThreadError.value = ''
  try {
    if (await friend.openFreshThread(card, wanted)) {
      if (allowed.value && account === user.user?.id && prior === popup.value) {
        selectPanel('chat')
        closePopup()
      }
      return
    }
    if (account === user.user?.id && allowed.value)
      centerThreadError.value = friend.error || 'Could not start a new thread.'
  } finally {
    openingFromCenter.value = false
  }
}
function newSavedConversation() {
  if (startingFirstThread.value || openingFromCenter.value) return
  if (friend.active?.partner) void startFreshWith(friend.active.partner)
  else newFromCenter(null)
}
const voicePortalNote = computed(() => {
  const message = portableMode.value
    ? portable.message
    : listener.interimHeard || listener.message
  if (message && (micListening.value || portableMode.value || listener.enabled))
    return message
  if (!voice.connected && !portableMode.value)
    return 'Voice offline. You can still type.'
  return ''
})
const artQueueLabel = computed(() => {
  const queue = artStatus.status
  if (!queue)
    return artStatus.unavailable
      ? 'Art Queue status unavailable'
      : 'Checking Art Queue…'
  if (artStatus.ready) return 'Ready to chat · art is held'
  if (queue.paused) return 'Art Queue paused · chat is stopped too'
  if (queue.held && queue.running)
    return `Art held for chat · finishing ${queue.running}`
  if (queue.held) return 'Art held for chat'
  if (queue.running) return `Art Queue processing · ${queue.running} running`
  if (queue.delayUntil)
    return `Art waits for chat until ${new Date(queue.delayUntil).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`
  return queue.pending
    ? `Art Queue idle · ${queue.pending} waiting`
    : 'Art Queue idle'
})

watch(
  () => [user.user?.id, user.isAdmin, user.isLoggedIn],
  () => {
    if (import.meta.client) artStatus.start()
  },
  { immediate: true, flush: 'sync' },
)

watch(
  () => [user.user?.id, user.isAdmin],
  () => {
    if (adminPanels.includes(activePanel.value)) activePanel.value = 'chat'
    activePanel.value = linkedPanel() ?? activePanel.value
  },
  { flush: 'sync' },
)

function selectPanel(key: (typeof panels)[number]['key']) {
  if (adminPanels.includes(key) && !user.isAdmin) return
  activePanel.value = key
  if (moreTools.value?.open) {
    if (moreTools.value.contains(document.activeElement))
      moreTools.value.querySelector('summary')?.focus()
    moreTools.value.open = false
  }
  if (key === 'settings') void nextTick(() => settingsClose.value?.focus())
  if (key !== 'video') videoDraftPrompt.value = ''
  if (key === 'queue') void agents.refresh()
  if (key === 'commands') void registry.refresh()
}

watch(
  () => [activePanel.value, user.user?.id, allowed.value, user.isAdmin],
  async () => {
    if (!import.meta.client || !allowed.value || activePanel.value !== 'front')
      return
    const account = user.user?.id
    await nextTick()
    if (
      !allowed.value ||
      account !== user.user?.id ||
      activePanel.value !== 'front'
    )
      return
    centerThreadError.value = ''
    void agents.refresh()
    void agents.refreshHuman()
    if (user.isAdmin) void conductor.fetchProjects(true)
  },
  { immediate: true },
)

const followedWalkthrough = ref('')

function followWalkthrough() {
  const stage = walkthrough.following
  if (!stage || !user.isAdmin || followedWalkthrough.value === walkthrough.key)
    return
  if (chat.loading) return
  if (
    stage.mode &&
    stage.mode !== chat.mode &&
    (stage.mode === 'standard' || chat.canUseMature)
  ) {
    if (chat.busy || chat.pending || chat.accepted) return
    chooseChatMode(stage.mode)
    if (chat.mode !== stage.mode) return
  }
  if (stage.voice || stage.panel === 'voices') openVoiceSettings()
  else if (stage.panel === 'effects') void openPopup('effects')
  else if (stage.panel) selectPanel(stage.panel)
  followedWalkthrough.value = walkthrough.key
}

watch(
  () => [user.user?.id, user.isAdmin, allowed.value],
  () => {
    followedWalkthrough.value = ''
    if (import.meta.client && allowed.value && user.isAdmin) walkthrough.start()
    else walkthrough.stop()
  },
  { immediate: true },
)

watch(() => [walkthrough.key, walkthrough.polls], followWalkthrough)

watch(
  () => [user.user?.id, allowed.value],
  () => {
    agents.clear()
    registry.clear()
    voiceProfiles.clear()
    mappingDraft.value = {
      phrase: '',
      action: 'agent-queue',
      instruction: null,
    }
    mappingMessage.value = ''
    voice.stop()
    listener.loadSetting(allowed.value ? user.user?.id : null)
    credential.value = ''
    utterance.value = ''
    workDrafts.value = [emptyDraft()]
    if (allowed.value) {
      void agents.refresh()
      voice.restoreRelayConnection()
    } else voice.restoreRelayConnection()
  },
  { flush: 'sync' },
)

async function repairPlacement() {
  if (!user.isAdmin || repairingPlacement.value) return
  repairingPlacement.value = true
  placementMessage.value = ''
  try {
    const result = await projects.restoreSerendipityPlacement()
    placementMessage.value =
      result === 'updated'
        ? 'Project link restored.'
        : 'Project link already correct.'
  } catch {
    placementMessage.value = 'Could not restore the Project link.'
  } finally {
    repairingPlacement.value = false
  }
}

if (import.meta.client && allowed.value) {
  void agents.refresh()
  listener.loadSetting(user.user?.id)
  voice.restoreRelayConnection()
}

watch(
  () => [
    user.user?.id,
    allowed.value,
    user.showMature,
    user.isMaturityRestricted,
  ],
  () => {
    chatQuestion.value = ''
    videoDraftPrompt.value = ''
    lastQuestion.value = ''
    if (activePanel.value === 'video') activePanel.value = 'chat'
    if (import.meta.client && allowed.value) void restoreChat()
    else chat.clear()
  },
  { immediate: true, flush: 'sync' },
)

watch(
  () => [
    user.user?.id,
    allowed.value,
    user.showMature,
    user.isMaturityRestricted,
    user.token || user.user?.token,
  ],
  () => {
    if (import.meta.client && allowed.value) void stageArt.load()
    else stageArt.clear()
  },
  { immediate: true, flush: 'sync' },
)

watch(
  () => [
    user.user?.id,
    allowed.value,
    user.showMature,
    user.isMaturityRestricted,
    livingWho.value,
    activePanel.value,
  ],
  () => {
    if (!import.meta.client || activePanel.value === 'portraits') return
    if (
      allowed.value &&
      livingWho.value &&
      (activePanel.value === 'chat' || activePanel.value === 'settings')
    )
      void living.choose(livingWho.value)
    else living.clear()
  },
  { immediate: true, flush: 'post' },
)
watch(
  () => mouth.speaking,
  (speaking) => living.setSpeaking(speaking),
)

function syncPortraitPlayback() {
  // Not tied to the chat panel: the admin review grid lives in Settings.
  mouthArt.syncContext(
    isSabrina.value ? 'sabrina' : 'serendipity',
    allowed.value,
  )
  portraitPlayback.syncContext(
    isSabrina.value ? 'sabrina' : 'serendipity',
    allowed.value &&
      (activePanel.value === 'chat' || activePanel.value === 'settings'),
    chat.busy || voice.playbackBusy || listener.state !== 'off',
  )
}

watch(
  () => [
    user.user?.id,
    allowed.value,
    user.showMature,
    user.isMaturityRestricted,
    user.token || user.user?.token,
    isSabrina.value,
    activePanel.value,
    chat.busy,
    voice.playbackBusy,
    listener.state,
  ],
  syncPortraitPlayback,
  { immediate: true, flush: 'sync' },
)

watch(
  () => [chat.busy, chat.reply] as const,
  ([busy, reply], [wasBusy, previous]) => {
    if (!busy && reply && (wasBusy || reply !== previous))
      portraitPlayback.react()
  },
  { flush: 'post' },
)

function cancelHiddenReply() {
  if (document.hidden) replySpeech.cancel()
}

if (import.meta.client) {
  document.addEventListener('visibilitychange', syncPortraitPlayback)
  document.addEventListener('visibilitychange', cancelHiddenReply)
}

watch(
  () => [
    user.user?.id,
    allowed.value,
    user.showMature,
    user.isMaturityRestricted,
    chat.mode,
  ],
  () => replySpeech.load(chat.mode),
  { immediate: true, flush: 'sync' },
)
watch(
  () => [activePanel.value, chat.replyId],
  () => {
    if (
      (activePanel.value !== 'chat' && activePanel.value !== 'settings') ||
      !chat.replyId
    )
      replySpeech.cancel()
  },
  { flush: 'sync' },
)

watch(
  () => [route.query.companion, chat.loading, allowed.value],
  () => {
    const wanted = route.query.companion
    if (!import.meta.client || !wanted || !allowed.value || chat.loading) return
    pickCompanion(parseCompanionMode(wanted))
    void navigateTo({ query: {} }, { replace: true })
  },
  { immediate: true },
)

const quickPhrases = [
  'Serendipity: turn butterflies on',
  'Serendipity: turn butterflies off',
  'Serendipity: surprise me',
  'Serendipity: set theme to synthwave',
  'Serendipity: use the retro theme',
  'Serendipity: generate art of a robot fox painting a portal',
  'Serendipity: turn off all animations',
]

const activeEffects = computed(() => animationStore.screenEffects)
const currentTheme = computed(() => themeStore.currentTheme)

function roleClass(role: VoiceBusRole): string {
  if (role === 'voice') return 'bg-primary/20 text-primary'
  if (role === 'view') return 'bg-info/20 text-info'
  return 'bg-base-300 text-base-content/70'
}

function connectSaved(): void {
  if (!allowed.value) return
  credential.value = ''
  void voice.connectSavedCredential()
}

function toggleConnection(): void {
  if (!allowed.value) return
  if (voice.polling) voice.stop()
  else if (!credential.value && voice.startWithAccount()) return
  else {
    voice.start(credential.value)
    credential.value = ''
  }
}

async function send(text: string, viaSpeech = false): Promise<void> {
  if (!allowed.value) return
  if (!viaSpeech && openVideoDraft(text)) return
  if (!viaSpeech && discoverMedia(text)) return
  if (controlMedia(text)) return
  const chatIntent = text
    .trim()
    .match(/^(?:serendipity\s*[:,]?\s*)?chat\s+(.+)$/is)
  if (chatIntent?.[1]) {
    selectPanel('chat')
    if (chat.busy || chat.pending || chat.accepted) return
    chatQuestion.value = chatIntent[1]
    await submitChat()
    return
  }
  if (/^(?:serendipity\s*[:,]?\s*)?run(?:\s|$)/i.test(text.trim())) {
    const accountId = user.user?.id
    let phrase: string | null = null
    try {
      phrase = mappedPhrase(text)
    } catch {
      /* invalid alias */
    }
    if (
      !phrase ||
      !(await registry.refresh()) ||
      !allowed.value ||
      user.user?.id !== accountId
    ) {
      activePanel.value = 'commands'
      mappingMessage.value =
        'Command unavailable. Check the phrase or refresh your registry.'
      return
    }
    const mapping = registry.commands.find((item) => item.phrase === phrase)
    if (!mapping) {
      activePanel.value = 'commands'
      mappingMessage.value = 'No mapping for this phrase in your account.'
      return
    }
    if (mapping.action === 'agent-queue') {
      selectPanel('queue')
      return
    }
    if (mapping.action === 'delegate' && mapping.instruction) {
      if (!agents.pending && !agents.submitting)
        workDrafts.value = [
          {
            title: mapping.instruction.slice(0, 512),
            description: mapping.instruction,
            priority: 'NORMAL',
          },
        ]
      selectPanel('queue')
      return
    }
    const local = localCommandText[mapping.action]
    if (local && voice.connected) dispatchRelay(local, viaSpeech)
    else
      voice.lastError = 'Connect the local Windows runtime to run this action.'
    return
  }
  const intent = text
    .trim()
    .replace(/^serendipity\s*[:,]?\s*/i, '')
    .toLowerCase()
  if (
    [
      'show agent queue',
      'agent queue',
      'what work is queued',
      'what are my open tasks',
    ].includes(intent.replace(/[?.!]$/, ''))
  ) {
    selectPanel('queue')
    return
  }
  const instruction = text.trim().replace(/^serendipity\s*[:,]?\s*/i, '')
  const proposal = projectProposalIntent(instruction)
  if (proposal) {
    if (projectProposal.start(proposal)) {
      utterance.value = ''
      selectPanel('queue')
    } else
      voice.lastError = 'Project proposals require an administrator session.'
    return
  }
  const delegated = instruction.match(
    /^delegate(?: to conductor)?\s*[:,]?\s+(.+)$/i,
  )
  if (delegated?.[1]) {
    if (agents.pending || agents.submitting) {
      selectPanel('queue')
      return
    }
    workDrafts.value = [
      {
        title: delegated[1].slice(0, 512),
        description: delegated[1],
        priority: 'NORMAL',
      },
    ]
    utterance.value = ''
    selectPanel('queue')
    return
  }
  if (!voice.connected) {
    voice.lastError =
      'Connect the Windows runtime for local commands, or use Delegate to Conductor for agent work.'
    return
  }
  dispatchRelay(text, viaSpeech)
}

onBeforeUnmount(() => {
  artStatus.stop()
  closePopup()
  walkthrough.stop()
  friend.closeThread()
  media.clear()
  mediaPlayer.close()
  replySpeech.clear()
  document.removeEventListener('visibilitychange', syncPortraitPlayback)
  document.removeEventListener('visibilitychange', cancelHiddenReply)
  portable.dispose()
  portraitPlayback.clear()
  living.clear()
  mouthArt.clear()
  stageArt.clear()
  lastQuestion.value = ''
  chat.clear()
  chatQuestion.value = ''
  listener.onRecognized(null)
  void listener.pause()
  credential.value = ''
  agents.clear()
  registry.clear()
  voiceProfiles.clear()
  workDrafts.value = [emptyDraft()]
  voice.stop()
})
</script>

<style scoped>
.serendipity-main-button {
  min-height: 3.25rem;
  font-size: clamp(1rem, 2.5vw, 1.25rem);
}
.serendipity-quick > button {
  flex: 0 1 auto;
}
.serendipity-tool-menu {
  inset-inline-start: 0;
  top: calc(100% + 0.5rem);
  width: min(18rem, 78vw);
  max-height: min(55dvh, 28rem);
  overflow-y: auto;
}
@media (max-width: 600px) {
  .serendipity-tool-menu {
    position: fixed;
    inset: auto 1rem 1rem;
    width: auto;
  }
}

.serendipity-stage-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(5rem, 2fr) minmax(0, 3fr);
  gap: 0.5rem;
}
.serendipity-stage,
.serendipity-conversation {
  background-color: var(--color-base-200);
  background-position: center;
  background-size: cover;
}
.serendipity-stage {
  background-image: var(--sr-portrait), var(--sr-wide);
}
.serendipity-stage.serendipity-cabaret {
  background-image: var(--sr-cabaret), var(--sr-portrait);
}
.serendipity-portrait {
  border: 2px solid color-mix(in oklab, var(--color-primary) 55%, transparent);
}
.serendipity-mouth-frame {
  border-color: transparent;
}
.serendipity-speaking {
  transform-origin: 50% 100%;
  transform: translateY(calc(var(--sr-mouth, 0) * 0.35%))
    scale(1, calc(1 + var(--sr-mouth, 0) * 0.012));
  transition: transform 60ms linear;
}
.serendipity-expression-enter-active,
.serendipity-expression-leave-active {
  transition: opacity 240ms ease;
}
.serendipity-expression-enter-from,
.serendipity-expression-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .serendipity-expression-enter-active,
  .serendipity-expression-leave-active {
    transition: none;
  }
  .serendipity-speaking {
    transform: none;
    transition: none;
  }
}
.serendipity-rail {
  background-image: var(--sr-rail);
  background-size: auto 100%;
  background-repeat: repeat-x;
}
.serendipity-corner {
  background-image: var(--sr-corner);
  background-size: contain;
  background-repeat: no-repeat;
  mix-blend-mode: screen;
}
.serendipity-corner-right {
  transform: scaleX(-1);
}
.serendipity-conversation {
  background-image: var(--sr-inlay);
}
.serendipity-deck {
  background-color: var(--color-base-200);
  background-image: var(--sr-deck);
  background-size: cover;
  background-position: center;
}
/* The deck is dark art, so its buttons keep a solid face even when disabled. */
.serendipity-deck-button {
  border-color: var(--color-base-content);
}
.serendipity-deck-button:not(.btn-primary),
.serendipity-deck-button:disabled {
  background-color: var(--color-base-100);
  color: var(--color-base-content);
  opacity: 1;
}
.serendipity-partner-button {
  display: grid;
  width: 4.5rem;
  height: 4.5rem;
  place-items: center;
  border-radius: 1rem;
  border: 2px solid var(--color-primary);
  background: var(--color-base-100);
}
.serendipity-partner-button :deep(img) {
  width: 4rem;
  height: 4rem;
}
.serendipity-popup {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(45rem, calc(100% - 1rem));
  max-height: min(82dvh, 46rem);
  overflow: hidden;
  padding: 0;
}
.serendipity-popup::backdrop {
  background: rgb(0 0 0 / 65%);
}
.serendipity-popup-deck {
  display: flex;
  flex-direction: column;
  max-height: inherit;
}
.serendipity-popup-gallery .serendipity-popup-deck {
  height: min(82dvh, 46rem);
}
.serendipity-presets {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 7rem), 1fr));
  gap: 0.5rem;
}
.serendipity-preset {
  display: flex;
  min-height: 6.5rem;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  padding: 0.5rem;
  border: 1px solid var(--color-base-300);
  border-radius: 1rem;
  background: var(--color-base-200);
  text-align: center;
  font-weight: 700;
  overflow-wrap: anywhere;
}
.serendipity-preset[aria-pressed='true'],
.serendipity-preset:hover {
  border-color: var(--color-primary);
}
.serendipity-preset:disabled {
  opacity: 0.5;
}
.serendipity-preset-add {
  border-style: dashed;
}
.serendipity-partner-button:focus-visible,
.serendipity-preset:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: -2px;
}
@media (min-width: 768px) {
  .serendipity-stage-grid {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    gap: 0.75rem;
  }
  .serendipity-stage {
    background-image: var(--sr-wide), var(--sr-portrait);
  }
}

.sr-portal {
  --color-base-100: oklch(22% 0.033 342);
  --color-base-200: oklch(18% 0.025 342);
  --color-base-300: oklch(32% 0.05 346);
  --color-base-content: oklch(94% 0.028 75);
  --color-primary: oklch(80% 0.132 66);
  --color-primary-content: oklch(18% 0.03 40);
  --color-error: oklch(78% 0.135 22);
  --color-warning: oklch(82% 0.13 75);
  --color-success: oklch(81% 0.12 151);
  color: var(--color-base-content);
  color-scheme: dark;
}
.sr-workspace,
.sr-mic {
  min-height: 44px;
}
.sr-mic {
  min-width: 44px;
}
.sr-workspace {
  list-style: none;
}
.sr-workspace::-webkit-details-marker {
  display: none;
}
.serendipity-tool-menu {
  inset-inline-end: 0;
  inset-inline-start: auto;
}
.serendipity-stage-grid {
  position: relative;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: clamp(5.75rem, 20vh, 9rem) minmax(0, 1fr);
  gap: 0.35rem;
}
.serendipity-stage,
.serendipity-conversation {
  border-radius: 0;
}
.serendipity-stage .serendipity-portrait {
  border: 0;
  border-radius: 0;
}
.sr-partner-picker {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.85rem;
  text-align: left;
  font-weight: 800;
  background: linear-gradient(
    0deg,
    color-mix(in oklch, var(--color-base-200), transparent 12%),
    transparent 68%
  );
  color: var(--color-base-content);
}
.sr-partner-picker:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: -4px;
}
.sr-up-next {
  position: absolute;
  z-index: 3;
  inset-block-end: 2.9rem;
  inset-inline-start: 0.7rem;
  max-width: calc(100% - 1.4rem);
  min-height: 2.75rem;
  justify-content: flex-start;
  text-align: start;
  border-color: var(--color-base-300);
  background: color-mix(in oklch, var(--color-base-100), transparent 8%);
  color: var(--color-base-content);
}
@media (max-height: 500px) and (orientation: portrait) {
  .sr-up-next {
    display: none;
  }
}
.sr-workspace-on-art {
  position: absolute;
  grid-area: 1 / 1 / 2 / 2;
  inset-block-start: 0.35rem;
  inset-inline-end: 0.35rem;
  z-index: 30;
}
.sr-art-on-art {
  position: absolute;
  grid-area: 1 / 1 / 2 / 2;
  inset-block-start: 0.35rem;
  inset-inline-start: 0.35rem;
  z-index: 20;
}
.sr-workspace-on-art .sr-workspace {
  border-color: var(--color-base-300);
  background: var(--color-base-100);
  color: var(--color-base-content);
}
.sr-workspace-on-art .serendipity-tool-menu {
  position: absolute;
  inset: calc(100% + 0.25rem) 0 auto auto;
  width: min(18rem, calc(100vw - 3rem));
}
.sr-settings {
  position: absolute;
  z-index: 25;
  inset: clamp(5.75rem, 20vh, 9rem) 0 0;
  padding: 0 0.7rem 0.8rem;
  border: 1px solid var(--color-base-300);
  background: var(--color-base-100);
}
.sr-settings-open .serendipity-conversation {
  visibility: hidden;
}
.sr-settings-title {
  position: sticky;
  top: 0;
  z-index: 1;
  background: var(--color-base-100);
}
.sr-voice-note {
  color: color-mix(in oklch, var(--color-base-content), transparent 23%);
}
@media (min-width: 768px) and (orientation: landscape), (min-width: 1050px) {
  .sr-portal .serendipity-stage-grid {
    grid-template-columns: minmax(0, 38fr) minmax(0, 62fr);
    grid-template-rows: minmax(0, 1fr);
    gap: 0;
  }
  .sr-portal .sr-settings-open {
    grid-template-columns: minmax(0, 32fr) minmax(0, 43fr) minmax(14rem, 25fr);
  }
  .sr-settings-open .serendipity-conversation {
    visibility: visible;
  }
  .sr-settings {
    position: relative;
    z-index: auto;
    inset: auto;
  }
}
</style>
