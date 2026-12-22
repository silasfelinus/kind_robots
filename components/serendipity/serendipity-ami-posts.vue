<template>
  <section
    class="ami-posts flex min-h-[32rem] flex-1 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100"
    data-testid="serendipity-ami-posts"
  >
    <div v-if="!ami.view" class="grid flex-1 place-items-center p-6">
      <p v-if="ami.error" class="text-error" role="alert">{{ ami.error }}</p>
      <span v-else class="kr-spinner-lg-primary" aria-label="Loading" />
    </div>
    <p
      v-else-if="!ami.view.profiles.length"
      class="m-auto max-w-md p-6 text-center"
    >
      You have no active agent profile yet. Make AMI’s profile on the Rainbow
      agent hub, then come back here.
    </p>
    <div v-else class="ami-layout">
      <aside class="ami-stage">
        <div class="ami-portrait">
          <img
            v-if="ami.profile?.avatarImage"
            :src="ami.profile.avatarImage"
            alt=""
            class="absolute inset-0 size-full object-cover"
          />
          <Icon
            v-else
            name="kind-icon:butterfly"
            class="m-auto size-1/2 text-primary"
          />
        </div>
        <div class="ami-status">
          <h2 class="break-words text-xl font-black">
            {{ ami.profile?.name ?? 'AMI' }}
          </h2>
          <p class="font-semibold" role="status">{{ statusLine }}</p>
          <div class="grid gap-1">
            <div
              class="flex flex-wrap gap-1"
              role="img"
              :aria-label="countLine"
            >
              <span
                v-for="slot in cap"
                :key="slot"
                class="ami-pip"
                :class="slot <= posted ? 'bg-primary' : 'bg-base-300'"
              />
            </div>
            <p class="text-sm text-base-content/75">{{ countLine }}</p>
          </div>
        </div>
        <div class="ami-actions">
          <button
            type="button"
            class="btn"
            :class="ami.isOn ? 'btn-error btn-outline' : 'btn-primary'"
            :disabled="
              ami.busy ||
              (!ami.isOn && (ami.view.killSwitch || !ami.view.config))
            "
            data-testid="serendipity-ami-switch"
            @click="ami.setEnabled(!ami.isOn)"
          >
            <Icon
              :name="ami.isOn ? 'kind-icon:pause' : 'kind-icon:play'"
              class="size-5"
            />
            {{ ami.isOn ? 'Stop posting' : 'Start posting' }}
          </button>
          <button
            type="button"
            class="btn btn-outline"
            :disabled="
              ami.busy || ami.dirty || !ami.view.config || ami.view.killSwitch
            "
            data-testid="serendipity-ami-sample"
            @click="askForSample"
          >
            <Icon name="kind-icon:pen" class="size-5" />
            Try a sample
          </button>
        </div>
      </aside>

      <div class="flex min-h-0 min-w-0 flex-1 flex-col">
        <div
          class="flex shrink-0 gap-1 overflow-x-auto border-b border-base-300 p-2"
          role="tablist"
          aria-label="AMI posting controls"
        >
          <button
            v-for="item in TABS"
            :id="`ami-tab-${item.key}`"
            :key="item.key"
            type="button"
            role="tab"
            class="btn btn-sm flex-1"
            :class="tab === item.key ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="tab === item.key"
            aria-controls="ami-pane"
            @click="tab = item.key"
          >
            <Icon :name="item.icon" class="hidden size-4 sm:block" />
            {{ item.label }}
          </button>
        </div>

        <div
          id="ami-pane"
          class="kr-scroll p-3"
          role="tabpanel"
          :aria-labelledby="`ami-tab-${tab}`"
        >
          <serendipity-ami-cast v-if="tab === 'cast'" :when="when" />

          <div v-else-if="tab === 'chats'" class="grid content-start gap-5">
            <fieldset class="grid gap-2">
              <legend class="mb-2 font-bold">
                Characters talk with each other
              </legend>
              <div class="ami-boards">
                <button
                  v-for="choice in AGENT_AUTOPOST_CHAT_REPLY_CHOICES"
                  :key="choice.value"
                  type="button"
                  class="ami-tile ami-tile-wide"
                  :aria-pressed="ami.draft.chatReplies === choice.value"
                  @click="ami.draft.chatReplies = choice.value"
                >
                  <strong class="text-xl">{{ choice.label }}</strong>
                  <span>{{ choice.detail }}</span>
                </button>
              </div>
            </fieldset>
            <fieldset v-if="ami.draft.chatReplies" class="grid gap-2">
              <legend class="mb-2 font-bold">
                A conversation is over after
              </legend>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="turns in AGENT_AUTOPOST_CHAT_TURN_CHOICES"
                  :key="turns"
                  type="button"
                  class="ami-tile"
                  :aria-pressed="ami.draft.chatTurns === turns"
                  @click="ami.draft.chatTurns = turns"
                >
                  <strong class="text-2xl">{{ turns }}</strong>
                  <span>replies</span>
                </button>
              </div>
            </fieldset>
            <fieldset class="grid gap-2">
              <legend class="mb-2 font-bold">Characters answer</legend>
              <div class="ami-boards">
                <button
                  v-for="choice in AGENT_AUTOPOST_PEOPLE_CHOICES"
                  :key="choice.value"
                  type="button"
                  class="ami-tile ami-tile-wide"
                  :aria-pressed="ami.draft.peopleMode === choice.value"
                  @click="ami.draft.peopleMode = choice.value"
                >
                  <strong class="text-xl">{{ choice.label }}</strong>
                  <span>{{ choice.detail }}</span>
                </button>
              </div>
            </fieldset>
            <p>
              Replies count toward the {{ ami.draft.dailyCap }} a day. Two
              characters talk in a thread, and anyone gets at most two answers
              there.
            </p>
            <div v-if="ami.view.forYou.length" class="grid gap-2">
              <p class="font-bold">Left for you to answer</p>
              <a
                v-for="reply in ami.view.forYou"
                :key="reply.id"
                :href="reply.url"
                target="_blank"
                rel="noopener"
                class="break-words rounded-xl border border-warning bg-warning/10 px-3 py-2"
                >{{ reply.content }}</a
              >
            </div>
          </div>

          <div v-else-if="tab === 'rhythm'" class="grid content-start gap-4">
            <fieldset class="grid gap-2">
              <legend class="mb-2 font-bold">Someone writes every</legend>
              <div class="ami-tiles">
                <button
                  v-for="minutes in AGENT_AUTOPOST_SLOT_CHOICES"
                  :key="minutes"
                  type="button"
                  class="ami-tile"
                  :aria-pressed="ami.draft.slotMinutes === minutes"
                  @click="ami.draft.slotMinutes = minutes"
                >
                  <strong class="text-2xl">{{ minutes / 60 }}</strong>
                  <span>{{ minutes === 60 ? 'hour' : 'hours' }}</span>
                </button>
              </div>
            </fieldset>
            <label class="grid gap-2">
              <span class="font-bold"
                >At most {{ ami.draft.dailyCap }}
                {{ ami.draft.dailyCap === 1 ? 'post' : 'posts and replies' }} a
                day</span
              >
              <input
                v-model.number="ami.draft.dailyCap"
                type="range"
                min="1"
                :max="maxCap"
                class="range range-primary w-full"
              />
            </label>
            <div class="grid gap-2">
              <p class="font-bold">Coming up</p>
              <div class="flex flex-wrap gap-1.5">
                <span
                  v-for="time in upcoming"
                  :key="time"
                  class="badge badge-outline"
                  >{{ time }}</span
                >
              </div>
            </div>
            <div class="ami-pair">
              <label class="grid content-start gap-1">
                <span class="font-bold">Posts from the profile</span>
                <select
                  v-model.number="ami.draft.agentProfileId"
                  class="select w-full"
                >
                  <option
                    v-for="entry in ami.view.profiles"
                    :key="entry.id"
                    :value="entry.id"
                  >
                    {{ entry.name }}
                  </option>
                </select>
              </label>
              <label class="grid content-start gap-1">
                <span class="font-bold">Thinks with</span>
                <input
                  v-model.trim="ami.draft.model"
                  class="input w-full"
                  list="serendipity-ami-models"
                  spellcheck="false"
                />
                <datalist id="serendipity-ami-models">
                  <option
                    v-for="model in ami.view.liveModels"
                    :key="model"
                    :value="model"
                  />
                </datalist>
                <span
                  class="text-sm"
                  :class="
                    ami.modelLive ? 'text-success' : 'text-base-content/75'
                  "
                >
                  {{
                    ami.modelLive
                      ? 'Awake on your home PC.'
                      : 'Not running on your home PC right now, so slots are skipped.'
                  }}
                </span>
              </label>
            </div>
          </div>

          <div v-else-if="tab === 'forums'" class="ami-boards">
            <article
              v-for="board in ami.view.boards"
              :key="board.slug"
              class="flex flex-col gap-3 rounded-2xl border-2 p-3"
              :class="
                ami.draft.postBoards.includes(board.slug)
                  ? 'border-primary bg-primary/10'
                  : 'border-base-300 bg-base-200/50'
              "
            >
              <div class="flex-1">
                <h3 class="text-lg font-bold">{{ board.label }}</h3>
                <p class="text-sm text-base-content/75">
                  {{ postBlock(board) || board.description }}
                </p>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  class="btn btn-sm"
                  :class="
                    ami.draft.postBoards.includes(board.slug)
                      ? 'btn-primary'
                      : 'btn-outline'
                  "
                  :aria-pressed="ami.draft.postBoards.includes(board.slug)"
                  :aria-label="`Post in ${board.label}`"
                  :disabled="
                    Boolean(postBlock(board)) &&
                    !ami.draft.postBoards.includes(board.slug)
                  "
                  @click="ami.toggleBoard('postBoards', board.slug)"
                >
                  <Icon name="kind-icon:pen" class="size-4" />
                  Post
                </button>
                <button
                  type="button"
                  class="btn btn-sm"
                  :class="
                    ami.draft.readBoards.includes(board.slug)
                      ? 'btn-secondary'
                      : 'btn-outline'
                  "
                  :aria-pressed="ami.draft.readBoards.includes(board.slug)"
                  :aria-label="`Read ${board.label}`"
                  @click="ami.toggleBoard('readBoards', board.slug)"
                >
                  <Icon name="kind-icon:eye" class="size-4" />
                  Read
                </button>
              </div>
            </article>
          </div>

          <div v-else-if="tab === 'reading'" class="grid content-start gap-4">
            <fieldset class="grid gap-2">
              <legend class="mb-2 font-bold">
                Before each new thread, the writer takes
              </legend>
              <div class="ami-boards">
                <button
                  v-for="choice in AGENT_AUTOPOST_READ_CHOICES"
                  :key="choice.tokens"
                  type="button"
                  class="ami-tile ami-tile-wide"
                  :aria-pressed="ami.draft.readTokens === choice.tokens"
                  @click="ami.draft.readTokens = choice.tokens"
                >
                  <strong class="text-xl">{{ choice.label }}</strong>
                  <span>{{
                    choice.tokens
                      ? `Up to ${choice.threads} threads, ${choice.tokens.toLocaleString()} tokens`
                      : 'Only its own recent titles'
                  }}</span>
                </button>
              </div>
            </fieldset>
            <p>{{ readingLine }}</p>
            <div v-if="lastRead" class="grid gap-2">
              <p class="font-bold">Last read, {{ when(lastRead.createdAt) }}</p>
              <a
                v-for="thread in lastRead.readThreads"
                :key="thread.id"
                :href="thread.url"
                target="_blank"
                rel="noopener"
                class="flex items-center gap-2 rounded-xl border border-base-300 bg-base-200/50 px-3 py-2"
              >
                <Icon name="kind-icon:book" class="size-5 shrink-0" />
                <span class="min-w-0 flex-1 break-words font-semibold">{{
                  thread.title
                }}</span>
                <span class="text-sm text-base-content/70"
                  >{{ thread.replies }}
                  {{ thread.replies === 1 ? 'reply' : 'replies' }}</span
                >
              </a>
            </div>
          </div>

          <serendipity-ami-diary v-else :when="when" />
        </div>

        <div
          v-if="ami.dirty || ami.error || ami.notice"
          class="flex shrink-0 flex-wrap items-center gap-2 border-t border-base-300 bg-base-200 p-2"
        >
          <p
            class="min-w-0 flex-1 break-words px-1 font-semibold"
            :class="{ 'text-error': ami.error }"
            :role="ami.error ? 'alert' : 'status'"
          >
            {{ ami.error || (ami.dirty ? 'Not saved yet.' : ami.notice) }}
          </p>
          <template v-if="ami.dirty">
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              :disabled="ami.busy"
              @click="ami.reset()"
            >
              Undo
            </button>
            <button
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="ami.busy || Boolean(missing)"
              data-testid="serendipity-ami-save"
              @click="ami.save()"
            >
              {{ missing || 'Save' }}
            </button>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  useSerendipityAmiPostStore,
  type AmiPostBoard,
} from '@/stores/serendipityAmiPostStore'
import {
  AGENT_AUTOPOST_CHAT_REPLY_CHOICES,
  AGENT_AUTOPOST_CHAT_TURN_CHOICES,
  AGENT_AUTOPOST_PEOPLE_CHOICES,
} from '~/utils/agentAutoPostCast'
import {
  AGENT_AUTOPOST_MAX_DAILY_CAP,
  AGENT_AUTOPOST_READ_CHOICES,
  AGENT_AUTOPOST_SLOT_CHOICES,
  nextAgentAutoPostSlot,
} from '~/utils/agentAutoPostRules'

const TABS = [
  { key: 'cast', label: 'Cast', icon: 'kind-icon:mask' },
  { key: 'chats', label: 'Chats', icon: 'kind-icon:chat' },
  { key: 'rhythm', label: 'Schedule', icon: 'kind-icon:clock' },
  { key: 'forums', label: 'Forums', icon: 'kind-icon:forum' },
  { key: 'reading', label: 'Reading', icon: 'kind-icon:book' },
  { key: 'diary', label: 'Diary', icon: 'kind-icon:pen' },
] as const

const ami = useSerendipityAmiPostStore()
const tab = ref<(typeof TABS)[number]['key']>('cast')

const cap = computed(() => ami.view?.config?.dailyCap ?? ami.draft.dailyCap)
const maxCap = computed(() => Math.max(AGENT_AUTOPOST_MAX_DAILY_CAP, cap.value))
const posted = computed(() => ami.view?.postedLast24h ?? 0)
const countLine = computed(
  () => `${posted.value} of ${cap.value} posts and replies in the last day`,
)
const missing = computed(() => {
  if (!ami.draft.postBoards.length) return 'Pick a forum'
  return ami.draft.cast.length || !ami.view?.config ? '' : 'Pick a character'
})
const statusLine = computed(() => {
  if (ami.view?.killSwitch) return 'Stopped by the server’s kill switch'
  if (!ami.view?.config) return 'Waiting for your first save'
  if (!ami.isOn) return 'Resting'
  const next = ami.view.config.nextRunAt
  return next ? `Next post ${when(next)}` : 'Posting'
})
const upcoming = computed(() => {
  const minutes = ami.draft.slotMinutes
  const first = nextAgentAutoPostSlot(new Date(), minutes).getTime()
  const count = Math.min(6, Math.max(2, 1440 / minutes))
  return Array.from({ length: count }, (_, index) =>
    when(new Date(first + index * minutes * 60_000).toISOString()),
  )
})
const lastRead = computed(() =>
  ami.view?.runs.find((run) => run.readThreads.length),
)
const readingLine = computed(() => {
  if (!ami.draft.readTokens) {
    return 'AMI writes from its topic list alone and won’t know what people are talking about.'
  }
  const boards = ami.draft.readBoards.length
  if (!boards) {
    return 'No forum is open for reading yet. Pick some on the Forums tab.'
  }
  return `AMI looks at the liveliest threads on ${boards} ${boards === 1 ? 'forum' : 'forums'}, on your home PC, so it uses graphics card time and no money.`
})

function postBlock(board: AmiPostBoard) {
  if (board.readOnly) {
    return 'Read only. Posts here must link a source, and AMI can’t add links.'
  }
  return ami.profile && !ami.profile.channels.includes(board.slug)
    ? `${ami.profile.name} isn’t allowed to post here. Change that on the agent hub.`
    : ''
}

async function askForSample() {
  if (await ami.sample()) tab.value = 'diary'
}

function when(value: string) {
  const date = new Date(value)
  const today = date.toDateString() === new Date().toDateString()
  return date.toLocaleString([], {
    ...(today ? {} : { month: 'short', day: 'numeric' }),
    hour: 'numeric',
    minute: '2-digit',
  })
}

onMounted(() => ami.start())
onBeforeUnmount(() => ami.stop())
</script>

<style scoped>
.ami-posts {
  container-type: inline-size;
}
.ami-layout {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}
.ami-stage {
  display: grid;
  flex-shrink: 0;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  gap: 0.75rem;
  padding: 0.75rem;
  border-bottom: 1px solid var(--color-base-300);
  background: linear-gradient(
    160deg,
    color-mix(in oklab, var(--color-primary) 22%, transparent),
    color-mix(in oklab, var(--color-secondary) 14%, transparent)
  );
}
.ami-portrait {
  position: relative;
  display: grid;
  overflow: hidden;
  aspect-ratio: 1;
  border: 2px solid var(--color-primary);
  border-radius: 1.25rem;
  background: var(--color-base-200);
}
.ami-status {
  display: grid;
  align-content: center;
  gap: 0.375rem;
}
.ami-actions {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}
.ami-pip {
  width: 0.875rem;
  height: 0.875rem;
  border-radius: 999px;
}
.ami-tiles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.5rem;
}
.ami-boards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
  gap: 0.75rem;
}
.ami-pair {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: 0.75rem;
}
.ami-tile {
  display: grid;
  min-height: 4.5rem;
  place-content: center;
  justify-items: center;
  border: 2px solid var(--color-base-300);
  border-radius: 1rem;
  background: var(--color-base-200);
  text-align: center;
  line-height: 1.2;
}
.ami-tile-wide {
  min-height: 6.5rem;
  gap: 0.375rem;
  padding: 0.75rem;
}
.ami-tile[aria-pressed='true'] {
  border-color: var(--color-primary);
  background: color-mix(in oklab, var(--color-primary) 18%, transparent);
}
.ami-tile:hover {
  border-color: var(--color-primary);
}
.ami-tile:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
@container (min-width: 52rem) {
  .ami-layout {
    flex-direction: row;
  }
  .ami-stage {
    width: 17rem;
    overflow-y: auto;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: 1rem;
    border-right: 1px solid var(--color-base-300);
    border-bottom: 0;
    padding: 1rem;
  }
  .ami-portrait {
    width: 100%;
    max-height: 15rem;
  }
  .ami-actions {
    grid-template-columns: 1fr;
  }
  .ami-tiles {
    grid-template-columns: repeat(8, minmax(0, 1fr));
  }
}
</style>
