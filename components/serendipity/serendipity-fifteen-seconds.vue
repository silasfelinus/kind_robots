<template>
  <section
    class="film-desk flex min-h-[32rem] flex-1 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100"
    data-testid="serendipity-fifteen-seconds"
  >
    <div v-if="!films.desk" class="grid flex-1 place-items-center p-6">
      <p v-if="films.error" class="text-error" role="alert">
        {{ films.error }}
      </p>
      <span v-else class="kr-spinner-lg-primary" aria-label="Loading" />
    </div>
    <div v-else class="film-layout">
      <aside class="film-stage">
        <div class="film-screen">
          <video
            v-if="watching"
            :key="watching.videoPath"
            :src="watching.videoPath"
            :poster="watching.posterPath ?? undefined"
            controls
            playsinline
            preload="metadata"
            class="absolute inset-0 size-full object-contain"
          />
          <p v-else class="film-line">{{ FIFTEEN_SECONDS_LINE }}</p>
        </div>
        <div class="film-caption">
          <h2 class="break-words text-xl font-black">
            {{ watching?.title ?? 'No films yet' }}
          </h2>
          <p v-if="watching" class="text-sm text-base-content/75">
            {{ credit(watching) }}
          </p>
          <div v-if="watching" class="flex flex-wrap gap-2">
            <a
              class="btn btn-primary btn-sm"
              :href="`${watching.videoPath}?download=1`"
            >
              <Icon name="kind-icon:download" class="size-4" />
              For phones
            </a>
            <a
              v-if="watching.widePath"
              class="btn btn-outline btn-sm"
              :href="`${watching.widePath}&download=1`"
            >
              <Icon name="kind-icon:download" class="size-4" />
              Wide
            </a>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              :disabled="films.busy"
              @click="
                films.change(watching.id, watching.isPublic ? 'hide' : 'show')
              "
            >
              <Icon
                :name="
                  watching.isPublic ? 'kind-icon:eye-off' : 'kind-icon:eye'
                "
                class="size-4"
              />
              {{ watching.isPublic ? 'Hide' : 'Show' }}
            </button>
          </div>
        </div>
      </aside>

      <div class="flex min-h-0 min-w-0 flex-1 flex-col">
        <div
          class="flex shrink-0 gap-1 overflow-x-auto border-b border-base-300 p-2"
          role="tablist"
          aria-label="Film desk"
        >
          <button
            v-for="item in TABS"
            :id="`film-tab-${item.key}`"
            :key="item.key"
            type="button"
            role="tab"
            class="btn btn-sm flex-1"
            :class="tab === item.key ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="tab === item.key"
            aria-controls="film-pane"
            @click="tab = item.key"
          >
            {{ item.label }}
          </button>
        </div>

        <div
          id="film-pane"
          class="kr-scroll p-3"
          role="tabpanel"
          :aria-labelledby="`film-tab-${tab}`"
        >
          <div v-if="tab === 'make'" class="grid content-start gap-4">
            <article
              v-if="films.making"
              class="grid gap-3 rounded-2xl border-2 border-primary bg-primary/10 p-3"
            >
              <div class="flex items-start gap-2">
                <div class="min-w-0 flex-1">
                  <h3 class="break-words text-lg font-bold">
                    {{ films.making.title || 'A new film' }}
                  </h3>
                  <p role="status">
                    {{ films.making.progress.label }}
                    <template v-if="films.making.progress.total > 1">
                      ({{ films.making.progress.done }} of
                      {{ films.making.progress.total }})
                    </template>
                  </p>
                </div>
                <button
                  type="button"
                  class="btn btn-error btn-outline btn-sm"
                  :disabled="films.busy"
                  @click="films.change(films.making.id, 'stop')"
                >
                  Stop
                </button>
              </div>
              <div class="film-strip">
                <div
                  v-for="(still, index) in films.making.stillIds"
                  :key="index"
                  class="film-frame"
                >
                  <img
                    v-if="still"
                    :src="`/api/art/images/${still}/file`"
                    alt=""
                    class="size-full object-cover"
                  />
                  <span v-else>{{ index + 1 }}</span>
                </div>
              </div>
            </article>

            <fieldset v-if="films.desk.directors.length" class="grid gap-2">
              <legend class="mb-2 font-bold">Who directs it?</legend>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="bot in directors"
                  :key="bot.id ?? 0"
                  type="button"
                  class="btn"
                  :class="director === bot.id ? 'btn-primary' : 'btn-outline'"
                  :aria-pressed="director === bot.id"
                  @click="director = bot.id"
                >
                  {{ bot.name }}
                </button>
              </div>
            </fieldset>
            <p v-else>
              <a
                class="btn btn-outline"
                href="https://rainbowbutterflies.org/bots/new"
                target="_blank"
                rel="noopener"
              >
                <Icon name="kind-icon:robot" class="size-5" />
                Make a director bot
              </a>
            </p>

            <form class="grid gap-2" @submit.prevent="makeTyped">
              <label class="font-bold" for="film-idea">
                What should the film be about?
              </label>
              <textarea
                id="film-idea"
                v-model="idea"
                rows="3"
                maxlength="1500"
                class="textarea w-full"
                placeholder="A lonely lighthouse falls for a passing cloud"
              />
              <button
                type="submit"
                class="btn btn-primary"
                :disabled="blocked || idea.trim().length < 10"
              >
                <Icon name="kind-icon:movie" class="size-5" />
                Make this film
              </button>
              <p v-if="films.desk.room" class="text-sm text-base-content/75">
                {{ films.desk.room }}
              </p>
            </form>

            <div v-if="films.desk.ideas.length" class="grid gap-2">
              <h3 class="font-bold">Ideas from the forum</h3>
              <div class="film-ideas">
                <button
                  v-for="entry in films.desk.ideas"
                  :key="entry.chatId ?? 0"
                  type="button"
                  class="film-idea"
                  :disabled="blocked"
                  @click="films.make({ ideaChatId: entry.chatId }, director)"
                >
                  <strong class="break-words">{{
                    entry.text.split('\n')[0]
                  }}</strong>
                  <span class="line-clamp-3 text-sm">{{
                    entry.text.split('\n').slice(1).join(' ')
                  }}</span>
                  <span class="text-sm text-base-content/70">{{
                    entry.author
                  }}</span>
                </button>
              </div>
            </div>
          </div>

          <div v-else-if="tab === 'films'" class="film-shelf">
            <button
              v-for="film in films.finished"
              :key="film.id"
              type="button"
              class="film-card"
              :aria-pressed="watching?.id === film.id"
              @click="chosen = film.id"
            >
              <img
                v-if="film.posterPath"
                :src="film.posterPath"
                alt=""
                loading="lazy"
                class="absolute inset-0 size-full object-cover"
              />
              <span class="film-card-title">
                {{ film.title }}
                <em v-if="!film.isPublic">Hidden</em>
              </span>
            </button>
            <p v-if="!films.finished.length" class="col-span-full">
              Finished films land here.
            </p>
            <details v-if="films.stopped.length" class="col-span-full">
              <summary class="cursor-pointer font-bold">
                Films that stopped ({{ films.stopped.length }})
              </summary>
              <ul class="mt-2 grid gap-2">
                <li
                  v-for="film in films.stopped"
                  :key="film.id"
                  class="rounded-xl border border-base-300 px-3 py-2"
                >
                  <strong>{{ film.title || film.idea.slice(0, 80) }}</strong>
                  <span class="block text-sm text-base-content/75">{{
                    film.error || 'You stopped it.'
                  }}</span>
                </li>
              </ul>
            </details>
          </div>

          <div v-else class="grid content-start gap-5">
            <fieldset class="grid gap-2">
              <legend class="mb-2 font-bold">Films a day, at most</legend>
              <div class="film-choices">
                <button
                  v-for="limit in FILM_DAILY_LIMIT_CHOICES"
                  :key="limit"
                  type="button"
                  class="film-choice"
                  :aria-pressed="films.desk.settings.dailyLimit === limit"
                  :disabled="films.busy"
                  @click="films.saveSettings({ dailyLimit: limit })"
                >
                  {{ limit }}
                </button>
              </div>
            </fieldset>
            <label
              v-for="toggle in TOGGLES"
              :key="toggle.key"
              class="flex cursor-pointer items-center gap-3 rounded-2xl border border-base-300 p-3"
            >
              <span class="min-w-0 flex-1">
                <strong class="block">{{ toggle.label }}</strong>
                <span class="text-sm text-base-content/75">{{
                  toggle.detail
                }}</span>
              </span>
              <input
                type="checkbox"
                class="toggle toggle-primary"
                :checked="films.desk.settings[toggle.key]"
                :disabled="films.busy"
                @change="
                  films.saveSettings({
                    [toggle.key]: !films.desk.settings[toggle.key],
                  })
                "
              />
            </label>
          </div>
        </div>

        <p
          v-if="films.error || films.notice"
          class="shrink-0 border-t border-base-300 bg-base-200 px-3 py-2 font-semibold"
          :class="{ 'text-error': films.error }"
          :role="films.error ? 'alert' : 'status'"
        >
          {{ films.error || films.notice }}
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  useFifteenSecondsStore,
  type DeskFilm,
} from '@/stores/fifteenSecondsStore'
import {
  FIFTEEN_SECONDS_LINE,
  FILM_DAILY_LIMIT_CHOICES,
} from '~/utils/fifteenSeconds'

const TABS = [
  { key: 'make', label: 'Make' },
  { key: 'films', label: 'Films' },
  { key: 'limits', label: 'Limits' },
] as const
const TOGGLES = [
  {
    key: 'enabled',
    label: 'Make films',
    detail: 'Turn this off and no new film starts.',
  },
  {
    key: 'music',
    label: 'Music',
    detail: 'A new instrumental for every film.',
  },
  {
    key: 'wide',
    label: 'Wide version',
    detail: 'A second file for YouTube and big screens.',
  },
  {
    key: 'smooth',
    label: 'Smoother motion',
    detail: 'Each clip takes about half as long again on your graphics card.',
  },
] as const

const films = useFifteenSecondsStore()
const tab = ref<(typeof TABS)[number]['key']>('make')
const idea = ref('')
const director = ref<number | null>(null)
const directors = computed(() => [
  { id: null, name: 'House director' },
  ...(films.desk?.directors ?? []),
])
const chosen = ref<number | null>(null)

const watching = computed(
  () =>
    films.finished.find((film) => film.id === chosen.value) ??
    films.finished[0] ??
    null,
)
const blocked = computed(() => films.busy || Boolean(films.desk?.room))

function credit(film: DeskFilm) {
  const directed = `Directed by ${film.director}`
  return film.author
    ? `Idea by ${film.author}. ${directed}, an AI.`
    : `${directed}, an AI.`
}

async function makeTyped() {
  if (await films.make({ idea: idea.value }, director.value)) idea.value = ''
}

onMounted(() => films.start())
onBeforeUnmount(() => films.stop())
</script>

<style scoped>
.film-desk {
  container-type: inline-size;
}
.film-layout {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}
.film-stage {
  display: grid;
  flex-shrink: 0;
  grid-template-columns: 7.5rem minmax(0, 1fr);
  gap: 0.75rem;
  padding: 0.75rem;
  border-bottom: 1px solid var(--color-base-300);
  background: linear-gradient(
    160deg,
    color-mix(in oklab, var(--color-primary) 22%, transparent),
    color-mix(in oklab, var(--color-secondary) 14%, transparent)
  );
}
.film-screen {
  position: relative;
  display: grid;
  overflow: hidden;
  aspect-ratio: 9 / 16;
  place-items: center;
  border-radius: 1rem;
  background: var(--color-neutral);
  color: var(--color-neutral-content);
}
.film-line {
  padding: 0.75rem;
  font-size: 0.8rem;
  font-weight: 800;
  text-align: center;
}
.film-caption {
  display: grid;
  align-content: center;
  gap: 0.5rem;
}
.film-strip {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 6rem));
  gap: 0.5rem;
}
.film-frame {
  display: grid;
  overflow: hidden;
  aspect-ratio: 9 / 16;
  place-items: center;
  border-radius: 0.75rem;
  background: var(--color-base-300);
  font-weight: 800;
}
.film-ideas {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr));
  gap: 0.75rem;
}
.film-idea {
  display: grid;
  align-content: start;
  gap: 0.375rem;
  padding: 0.75rem;
  border: 2px solid var(--color-base-300);
  border-radius: 1rem;
  background: var(--color-base-200);
  text-align: left;
}
.film-idea:hover:not(:disabled) {
  border-color: var(--color-primary);
}
.film-shelf {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
  align-content: start;
  gap: 0.75rem;
}
.film-card {
  position: relative;
  overflow: hidden;
  aspect-ratio: 9 / 16;
  border: 3px solid transparent;
  border-radius: 1rem;
  background: var(--color-neutral);
}
.film-card[aria-pressed='true'] {
  border-color: var(--color-primary);
}
.film-card-title {
  position: absolute;
  inset: auto 0 0;
  padding: 1.5rem 0.5rem 0.5rem;
  background: linear-gradient(transparent, rgb(0 0 0 / 0.8));
  color: white;
  font-size: 0.875rem;
  font-weight: 800;
  text-align: left;
}
.film-choices {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.5rem;
}
.film-choice {
  min-height: 4rem;
  border: 2px solid var(--color-base-300);
  border-radius: 1rem;
  background: var(--color-base-200);
  font-size: 1.5rem;
  font-weight: 800;
}
.film-choice[aria-pressed='true'] {
  border-color: var(--color-primary);
  background: color-mix(in oklab, var(--color-primary) 18%, transparent);
}
.film-idea:focus-visible,
.film-card:focus-visible,
.film-choice:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
@container (min-width: 52rem) {
  .film-layout {
    flex-direction: row;
  }
  .film-stage {
    width: 18rem;
    overflow-y: auto;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    border-right: 1px solid var(--color-base-300);
    border-bottom: 0;
    padding: 1rem;
  }
  .film-screen {
    max-height: 26rem;
    width: 100%;
    justify-self: center;
  }
}
</style>
