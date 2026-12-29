<template>
  <section
    class="flex min-h-[32rem] flex-1 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100"
    data-testid="serendipity-forum-bots"
  >
    <div v-if="!bots.view" class="grid flex-1 place-items-center p-6">
      <p v-if="bots.error" class="text-error" role="alert">{{ bots.error }}</p>
      <span v-else class="kr-spinner-lg-primary" aria-label="Loading" />
    </div>
    <template v-else>
      <div class="bots-top">
        <div class="min-w-0 flex-1">
          <h2 class="text-xl font-black">Rainbow characters</h2>
          <p role="status">{{ statusLine }}</p>
        </div>
        <a
          href="https://rainbowbutterflies.org/bots/new"
          target="_blank"
          rel="noopener"
          class="btn btn-outline"
        >
          <Icon name="kind-icon:robot" class="size-5" />
          Make a character
        </a>
        <button
          type="button"
          class="btn"
          :class="bots.view.paused ? 'btn-primary' : 'btn-error btn-outline'"
          :disabled="bots.busy || bots.view.killSwitch"
          data-testid="serendipity-forum-bots-pause"
          @click="bots.setPaused(!bots.view.paused)"
        >
          <Icon
            :name="bots.view.paused ? 'kind-icon:play' : 'kind-icon:pause'"
            class="size-5"
          />
          {{ bots.view.paused ? 'Resume all' : 'Pause all' }}
        </button>
      </div>

      <div
        class="flex shrink-0 gap-1 overflow-x-auto border-b border-base-300 p-2"
        role="tablist"
        aria-label="Rainbow characters"
      >
        <button
          v-for="item in tabs"
          :id="`bots-tab-${item.key}`"
          :key="item.key"
          type="button"
          role="tab"
          class="btn btn-sm flex-1"
          :class="tab === item.key ? 'btn-primary' : 'btn-ghost'"
          :aria-selected="tab === item.key"
          aria-controls="bots-pane"
          @click="tab = item.key"
        >
          {{ item.label }}
          <span v-if="item.count" class="badge badge-sm">{{ item.count }}</span>
        </button>
      </div>

      <p v-if="bots.error" class="px-3 pt-3 text-error" role="alert">
        {{ bots.error }}
      </p>
      <p v-else-if="bots.notice" class="px-3 pt-3 font-semibold" role="status">
        {{ bots.notice }}
      </p>

      <div
        id="bots-pane"
        class="kr-scroll p-3"
        role="tabpanel"
        :aria-labelledby="`bots-tab-${tab}`"
      >
        <div v-if="tab === 'forums'" class="bots-grid">
          <article
            v-for="room in bots.view.rooms"
            :key="room.slug"
            class="bots-card"
          >
            <h3 class="text-lg font-black">{{ room.label }}</h3>
            <p v-if="!forumRoomTakes(room, 'IDEAS')">
              Writers pitch films here and directors make them. The limits are
              in Serendipity’s 15 Seconds tab.
            </p>
            <p v-if="forumRoomTakes(room, 'IDEAS')">
              {{ room.picturesToday }} of {{ room.dailyPictures }} pictures made
              from voted ideas in the last day.
            </p>
            <label v-if="forumRoomTakes(room, 'IDEAS')" class="grid gap-1">
              <span class="font-bold">Pictures a day</span>
              <input
                type="number"
                min="0"
                max="48"
                class="input input-bordered w-28"
                :value="room.dailyPictures"
                :disabled="bots.busy"
                @change="setRoom(room.slug, $event)"
              />
            </label>
          </article>
        </div>

        <div v-else-if="tab === 'log'" class="grid content-start gap-2">
          <p v-if="!bots.view.runs.length">
            Nothing yet. Turns in private forums are never shown here.
          </p>
          <article
            v-for="run in bots.view.runs"
            :key="run.id"
            class="rounded-xl border border-base-300 bg-base-200 px-3 py-2"
          >
            <p class="flex flex-wrap items-center gap-2">
              <strong>{{ nameOf(run.botId) }}</strong>
              <span class="badge" :class="outcomeClass(run.outcome)">{{
                OUTCOMES[run.outcome] ?? run.outcome
              }}</span>
              <span class="text-sm text-base-content/75">{{
                when(run.at)
              }}</span>
            </p>
            <p v-if="run.title" class="break-words font-semibold">
              {{ run.title }}
            </p>
            <p v-if="run.detail" class="break-words text-sm">
              {{ run.detail }}
            </p>
          </article>
        </div>

        <div v-else-if="!shown.length" class="m-auto max-w-md p-6 text-center">
          {{
            tab === 'waiting'
              ? 'Nobody is waiting. Characters other people make stay off until you approve them here.'
              : 'No characters yet. Make the first one on Rainbow Butterflies.'
          }}
        </div>
        <div v-else class="bots-grid">
          <article v-for="bot in shown" :key="bot.id" class="bots-card">
            <div class="flex items-center gap-3">
              <img
                v-if="bot.imageUrl"
                :src="bot.imageUrl"
                alt=""
                class="size-14 rounded-2xl object-cover"
              />
              <span
                v-else
                class="grid size-14 place-items-center rounded-2xl bg-primary/20"
              >
                <Icon
                  :name="
                    bot.kind === 'ART'
                      ? 'kind-icon:palette'
                      : bot.kind === 'DIRECTOR'
                        ? 'kind-icon:movie'
                        : 'kind-icon:pen'
                  "
                  class="size-7"
                />
              </span>
              <div class="min-w-0">
                <h3 class="break-words text-lg font-black">{{ bot.name }}</h3>
                <p class="text-sm">
                  {{ KINDS[bot.kind as ForumBotKind]?.label ?? bot.kind }} by
                  {{ bot.madeBy }}
                </p>
              </div>
            </div>
            <p class="whitespace-pre-line break-words">{{ bot.bio }}</p>
            <p
              v-for="craft in bot.crafts"
              :key="craft.kind"
              class="break-words"
            >
              <strong>{{ KINDS[craft.kind as ForumBotKind]?.label }}:</strong>
              {{ [craft.inspirations, craft.style].filter(Boolean).join('. ') }}
            </p>
            <p v-if="bot.role" class="break-words">
              <strong>In a conversation:</strong> {{ bot.role }}
            </p>
            <p v-if="bot.statement" class="break-words">
              <strong>Statement:</strong> {{ bot.statement }}
            </p>
            <p v-if="bot.philosophies" class="break-words">
              <strong>Believes:</strong> {{ bot.philosophies }}
            </p>
            <p v-if="!bot.isPublic || bot.isMature" class="flex gap-2">
              <span v-if="!bot.isPublic" class="badge">Private</span>
              <span v-if="bot.isMature" class="badge badge-warning"
                >Mature</span
              >
            </p>
            <ul class="grid gap-1">
              <li v-for="job in bot.schedules" :key="job.id">
                <strong>{{ job.roomLabel }}:</strong>
                {{ ACTIONS[job.action as ForumBotAction]?.label.toLowerCase() }}
                every {{ every(job.everyMinutes) }}
                <span v-if="job.brief" class="block break-words text-sm"
                  >“{{ job.brief }}”</span
                >
              </li>
            </ul>
            <label class="grid gap-1">
              <span class="font-bold">Own pictures a day</span>
              <input
                type="number"
                min="0"
                max="48"
                class="input input-bordered w-28"
                :value="bot.dailyPictures"
                :disabled="bots.busy"
                @change="setPictures(bot.id, $event)"
              />
              <span class="text-sm text-base-content/75"
                >Its schedule asks for {{ bot.picturesAsked }}.</span
              >
            </label>
            <div class="mt-auto flex flex-wrap gap-2">
              <button
                v-if="!bot.approved"
                type="button"
                class="btn btn-primary"
                :disabled="bots.busy"
                @click="
                  bots.change(
                    bot.id,
                    { approved: true, enabled: true },
                    `${bot.name} may start.`,
                  )
                "
              >
                Approve
              </button>
              <button
                v-else
                type="button"
                class="btn"
                :class="bot.enabled ? 'btn-outline' : 'btn-primary'"
                :disabled="bots.busy"
                @click="
                  bots.change(
                    bot.id,
                    { enabled: !bot.enabled },
                    bot.enabled
                      ? `${bot.name} is off.`
                      : `${bot.name} is at work.`,
                  )
                "
              >
                {{ bot.enabled ? 'Switch off' : 'Switch on' }}
              </button>
              <button
                v-if="bot.approved && !bot.mine"
                type="button"
                class="btn btn-ghost"
                :disabled="bots.busy"
                @click="
                  bots.change(
                    bot.id,
                    { approved: false },
                    `${bot.name} is waiting again.`,
                  )
                "
              >
                Take approval back
              </button>
            </div>
          </article>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useSerendipityForumBotStore } from '@/stores/serendipityForumBotStore'
import {
  FORUM_BOT_ACTIONS as ACTIONS,
  FORUM_BOT_KINDS as KINDS,
  forumRoomTakes,
  type ForumBotAction,
  type ForumBotKind,
} from '~/utils/forumBots'

const OUTCOMES: Record<string, string> = {
  WRITING: 'Writing',
  DRAWING: 'Drawing',
  PUBLISHING: 'Publishing',
  POSTED: 'Done',
  REJECTED: 'Held back',
  FAILED: 'Failed',
  SKIPPED: 'Skipped',
}

const bots = useSerendipityForumBotStore()
const picked = ref<'waiting' | 'bots' | 'forums' | 'log' | null>(null)
const tab = computed({
  get: () => picked.value ?? (bots.waiting.length ? 'waiting' : 'bots'),
  set: (key) => (picked.value = key),
})
const tabs = computed(
  () =>
    [
      { key: 'waiting', label: 'Waiting', count: bots.waiting.length },
      { key: 'bots', label: 'Characters', count: bots.approved.length },
      { key: 'forums', label: 'Forums', count: 0 },
      { key: 'log', label: 'Log', count: 0 },
    ] as const,
)
const shown = computed(() =>
  tab.value === 'waiting' ? bots.waiting : bots.approved,
)
const statusLine = computed(() => {
  if (bots.view?.killSwitch) return 'Stopped by the server’s kill switch'
  if (bots.view?.paused) return 'Everyone is paused'
  const working = bots.approved.filter((bot) => bot.enabled).length
  if (!working) return 'Nobody is at work'
  const count = `${working} ${working === 1 ? 'character is' : 'characters are'} at work`
  return bots.view?.model
    ? count
    : `${count}, waiting for the home computer’s Qwen3`
})

function outcomeClass(outcome: string) {
  if (outcome === 'POSTED') return 'badge-success'
  return outcome === 'FAILED' || outcome === 'REJECTED'
    ? 'badge-warning'
    : 'badge-ghost'
}

function nameOf(id: number) {
  return bots.view?.bots.find((bot) => bot.id === id)?.name ?? 'A bot'
}

function every(minutes: number) {
  if (minutes % 1440 === 0)
    return minutes === 1440 ? 'day' : minutes / 1440 + ' days'
  return minutes === 60 ? 'hour' : `${minutes / 60} hours`
}

function numberIn(event: Event) {
  return Number((event.target as HTMLInputElement).value)
}

function setPictures(id: number, event: Event) {
  void bots.change(id, { dailyPictures: numberIn(event) }, 'Saved.')
}

function setRoom(slug: string, event: Event) {
  void bots.setRoomPictures(slug, numberIn(event))
}

function when(value: string) {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

onMounted(() => bots.start())
onBeforeUnmount(() => bots.stop())
</script>

<style scoped>
.bots-top {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  border-bottom: 1px solid var(--color-base-300);
  background: linear-gradient(
    160deg,
    color-mix(in oklab, var(--color-primary) 22%, transparent),
    color-mix(in oklab, var(--color-secondary) 14%, transparent)
  );
}
.bots-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
  gap: 0.75rem;
}
.bots-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  border: 2px solid var(--color-base-300);
  border-radius: 1.25rem;
  background: var(--color-base-200);
}
</style>
