<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="nam-edition-admin"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm">
        <strong class="truncate">NAM EDITION VOICES</strong>
        <span v-if="voices.loaded" class="badge badge-outline">
          {{ voices.recorded }}/{{ voices.total }} recorded
        </span>
      </div>
    </header-page-bar>

    <p
      v-if="!userStore.initialized"
      class="grid flex-1 place-items-center text-sm"
      role="status"
    >
      Checking access…
    </p>
    <p
      v-else-if="!userStore.isAdmin"
      class="grid flex-1 place-items-center p-5 text-center text-sm"
      role="status"
    >
      Administrator access is required to record the voices.
    </p>

    <template v-else>
      <div
        class="flex shrink-0 flex-wrap items-center gap-2 border-b border-base-300 p-3"
      >
        <div role="tablist" class="join" aria-label="Character">
          <button
            v-for="cast in CAST_SHEETS"
            :key="cast.who"
            type="button"
            role="tab"
            class="btn join-item btn-sm gap-2"
            :class="voices.who === cast.who ? 'btn-primary' : ''"
            :aria-selected="voices.who === cast.who"
            @click="choose(cast.who)"
          >
            <img
              v-if="voices.portraitOf(cast.who)"
              :src="voices.portraitOf(cast.who)!.src"
              alt=""
              class="size-6 rounded-full object-cover"
            />
            {{ cast.name }}
            <span class="text-xs opacity-75">
              {{ voices.progress[cast.who].done }}/{{
                voices.progress[cast.who].of
              }}
            </span>
          </button>
        </div>
        <select
          v-model="voices.filter"
          class="select select-sm w-auto"
          aria-label="Which lines to show"
        >
          <option value="all">Every line</option>
          <option value="missing">Not recorded</option>
          <option value="recorded">Recorded</option>
        </select>
        <button
          type="button"
          class="btn btn-outline btn-sm ml-auto"
          :disabled="!voices.recorded"
          @click="voices.makeHandover()"
        >
          Send to Claude
        </button>
      </div>

      <div
        v-if="voices.handover"
        class="flex shrink-0 flex-wrap items-center gap-2 border-b border-base-300 bg-base-200 p-3 text-sm"
        role="status"
        data-testid="nam-handover"
      >
        <p class="w-full">
          Paste this link to Claude in the voices task. Whoever has it can hear
          your recordings for three days, so share it with nobody else.
        </p>
        <input
          :value="voices.handover"
          readonly
          class="input input-sm min-w-0 flex-1"
          aria-label="Link to your recordings"
          @focus="($event.target as HTMLInputElement).select()"
        />
        <button type="button" class="btn btn-primary btn-sm" @click="copy()">
          {{ copied ? 'Copied' : 'Copy' }}
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          @click="voices.handover = ''"
        >
          Close
        </button>
      </div>

      <div
        v-if="voices.error"
        class="alert alert-error shrink-0 rounded-none py-2 text-sm"
        role="alert"
      >
        <span class="flex-1">{{ voices.error }}</span>
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          @click="voices.error = ''"
        >
          Close
        </button>
      </div>

      <section
        class="kr-panes gap-3 p-3 md:grid-cols-[minmax(14rem,20rem)_1fr]"
      >
        <aside class="kr-pane-scroll hidden pr-1 md:block">
          <nam-voice-sheet open />
        </aside>
        <div ref="list" class="kr-pane-scroll pr-1" data-testid="nam-lines">
          <nam-voice-sheet class="mb-4 md:hidden" />
          <p v-if="voices.loading" class="text-sm" role="status">
            Loading your recordings…
          </p>
          <p v-else-if="!voices.scenes.length" class="text-sm">
            {{
              voices.filter === 'missing'
                ? 'Every line of his is recorded.'
                : 'Nothing recorded for him yet.'
            }}
          </p>
          <section
            v-for="part in voices.scenes"
            :key="part.scene"
            class="mb-5"
            :aria-label="part.scene"
          >
            <h2 class="mb-2 font-bold">{{ part.scene }}</h2>
            <ul class="flex flex-col gap-2">
              <nam-voice-line
                v-for="line in part.lines"
                :key="line.id"
                :line="line"
              />
            </ul>
          </section>
        </div>
      </section>
    </template>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useNamVoiceStore } from '~/stores/namVoiceStore'
import { useUserStore } from '~/stores/userStore'
import type { Speaker } from '~/utils/kindBand/hero/nam/line'
import { CAST_SHEETS } from '~/utils/kindBand/nam/cast'

const voices = useNamVoiceStore()
definePageMeta({ middleware: 'nam-voices-admin' })

const userStore = useUserStore()
const list = ref<HTMLElement | null>(null)
const copied = ref(false)

function choose(who: Speaker) {
  voices.who = who
  list.value?.scrollTo({ top: 0 })
}

async function copy() {
  try {
    await navigator.clipboard.writeText(voices.handover)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {
    voices.error = 'Copying was blocked. Select the link and copy it by hand.'
  }
}

onMounted(async () => {
  await userStore.initialize()
  if (userStore.isAdmin) await voices.load()
})
onBeforeUnmount(() => void voices.leave())
</script>
