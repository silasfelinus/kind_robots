<template>
  <section
    class="flex min-h-0 min-w-0 flex-col gap-3 p-3"
    aria-label="Search news sources"
  >
    <p class="shrink-0 text-sm text-base-content/75">
      Searches only news sources Kind Robots already loaded. Not a full web
      search.
    </p>
    <form
      class="flex shrink-0 flex-wrap items-end gap-2"
      @submit.prevent="research.search(query)"
    >
      <label class="flex min-w-40 flex-1 flex-col gap-1 text-sm">
        Search phrase
        <input
          v-model="query"
          type="search"
          class="input input-bordered min-h-11 w-full"
          :maxlength="NEWS_RESEARCH_QUERY_LIMIT"
          :disabled="research.pending"
          placeholder="e.g. indie rhythm games"
        />
      </label>
      <button
        type="submit"
        class="btn btn-primary min-h-11"
        :disabled="research.pending || !query.trim()"
      >
        {{ research.pending ? 'Searching…' : 'Search news' }}
      </button>
    </form>
    <p v-if="research.error" role="alert" class="shrink-0 text-sm text-error">
      {{ research.error }}
    </p>
    <p v-else class="shrink-0 text-sm" role="status">{{ status }}</p>
    <ul
      v-if="research.result?.items.length"
      class="kr-scroll min-h-0 flex-1 space-y-2 overflow-y-auto pr-1"
    >
      <li
        v-for="item in research.result.items"
        :key="item.url"
        class="min-w-0 rounded-xl border border-base-300 bg-base-200 px-3 py-2"
      >
        <a
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer nofollow"
          class="link link-primary inline-block min-h-11 content-center font-semibold break-words"
        >
          {{ item.title }}
        </a>
        <p class="text-xs text-base-content/70">
          {{ item.source }} ·
          <time v-if="item.publishedAt" :datetime="item.publishedAt">{{
            stamp(item.publishedAt)
          }}</time>
          <span v-else>Publication date not reported</span>
        </p>
        <p v-if="item.snippet" class="mt-1 text-sm break-words">
          {{ item.snippet }}
        </p>
        <p class="mt-1 text-xs text-base-content/60">
          Feed cached
          <time :datetime="item.cachedAt">{{ stamp(item.cachedAt) }}</time>
        </p>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityNewsResearchStore } from '@/stores/serendipityNewsResearchStore'
import { NEWS_RESEARCH_QUERY_LIMIT } from '@/utils/serendipityNewsResearch'

const user = useUserStore()
const research = useSerendipityNewsResearchStore()
const query = ref('')
const date = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})
const stamp = (value: string) => date.format(new Date(value))

const status = computed(() => {
  if (research.pending) return 'Searching cached news.'
  const found = research.result
  if (!found) return ''
  if (found.status === 'empty-cache')
    return 'No news is cached on this server yet. This search does not fetch new articles.'
  if (found.status === 'no-match')
    return 'No matches in the cached news sources.'
  return (
    found.items.length +
    (found.items.length === 1 ? ' match' : ' matches') +
    ' in the cached news.'
  )
})

watch(
  () => user.user?.id,
  () => {
    query.value = ''
  },
  { flush: 'sync' },
)
onBeforeUnmount(research.reset)
</script>
