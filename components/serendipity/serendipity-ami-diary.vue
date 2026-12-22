<template>
  <div class="grid content-start gap-2" data-testid="serendipity-ami-diary">
    <p
      v-if="!entries.length"
      class="rounded-2xl border border-dashed border-base-300 p-6 text-center text-base-content/70"
    >
      Nothing yet. The first slot shows up here, or ask for a sample now.
    </p>
    <article
      v-for="entry in entries"
      :key="entry.run.id"
      class="grid gap-2 rounded-2xl border border-base-300 bg-base-200/50 p-3"
      data-testid="serendipity-ami-run"
    >
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span class="badge" :class="tone(entry.run.outcome)">{{
          LABELS[entry.run.outcome] ?? entry.run.outcome
        }}</span>
        <span v-if="entry.count > 1" class="font-semibold">
          {{ entry.count }} times, {{ when(entry.oldest.createdAt) }} to
          {{ when(entry.run.createdAt) }}
        </span>
        <span v-else class="font-semibold">{{
          when(entry.run.createdAt)
        }}</span>
        <span v-if="spoke(entry.run)" class="font-bold">{{
          spoke(entry.run)
        }}</span>
        <span v-if="entry.run.channel" class="text-base-content/70">
          {{ boardLabel(entry.run.channel) }}
          <template v-if="entry.run.topic">
            · {{ topicLabel(entry.run.topic) }}
          </template>
        </span>
        <a
          v-if="entry.run.url"
          :href="entry.run.url"
          target="_blank"
          rel="noopener"
          class="link link-primary ml-auto font-semibold"
          >Open post</a
        >
      </div>
      <h3 v-if="entry.run.title" class="break-words font-bold">
        {{ entry.run.title }}
      </h3>
      <p v-if="entry.run.body" class="whitespace-pre-wrap break-words">
        {{ entry.run.body }}
      </p>
      <p v-if="entry.run.why" class="break-words italic">
        {{ entry.run.speaker ?? 'AMI' }}’s reason: {{ entry.run.why }}
      </p>
      <p
        v-if="entry.run.detail && entry.run.outcome !== 'POSTED'"
        class="break-words text-sm text-base-content/75"
      >
        {{ entry.run.detail }}
      </p>
      <div
        v-if="entry.run.readThreads.length"
        class="flex flex-wrap items-center gap-1.5 text-sm"
      >
        <span class="font-semibold">Read</span>
        <a
          v-for="thread in entry.run.readThreads"
          :key="thread.id"
          :href="thread.url"
          target="_blank"
          rel="noopener"
          class="badge h-auto max-w-full whitespace-normal break-words py-1"
          :class="
            thread.id === entry.run.sourceChatId
              ? 'badge-primary'
              : 'badge-outline'
          "
          :title="
            thread.id === entry.run.sourceChatId
              ? 'This thread shaped the post'
              : undefined
          "
          >{{ thread.title }}</a
        >
      </div>
      <p v-if="spend(entry.run)" class="text-sm text-base-content/70">
        {{ spend(entry.run) }}
      </p>
    </article>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  useSerendipityAmiPostStore,
  type AmiPostRun,
} from '@/stores/serendipityAmiPostStore'

const props = defineProps<{ when: (value: string) => string }>()
const ami = useSerendipityAmiPostStore()

const LABELS: Record<string, string> = {
  ENQUEUED: 'Writing',
  POSTING: 'Posting',
  POSTED: 'Posted',
  REJECTED: 'Held back',
  DUPLICATE: 'Too similar',
  FAILED: 'Failed',
  SKIPPED_OFFLINE: 'Model asleep',
  SKIPPED_CAP: 'Daily limit',
  SKIPPED_BACKLOG: 'Still writing',
  SKIPPED_MISSED: 'Missed',
  SKIPPED_DISABLED: 'Turned off',
  SKIPPED_MOVED: 'Moved on',
  SAMPLE_PENDING: 'Sample, writing',
  SAMPLE_READY: 'Sample',
  SAMPLE_REJECTED: 'Sample, held back',
}

const entries = computed(() => {
  const grouped: Array<{ run: AmiPostRun; oldest: AmiPostRun; count: number }> =
    []
  for (const run of ami.view?.runs ?? []) {
    const last = grouped.at(-1)
    if (
      last &&
      run.outcome.startsWith('SKIPPED') &&
      !run.title &&
      !last.run.title &&
      last.run.outcome === run.outcome
    ) {
      last.oldest = run
      last.count += 1
    } else grouped.push({ run, oldest: run, count: 1 })
  }
  return grouped
})

function tone(outcome: string) {
  if (outcome === 'POSTED' || outcome === 'SAMPLE_READY') return 'badge-success'
  if (outcome === 'FAILED') return 'badge-error'
  if (outcome.includes('REJECTED') || outcome === 'DUPLICATE')
    return 'badge-warning'
  if (outcome.endsWith('PENDING') || outcome === 'ENQUEUED') return 'badge-info'
  return 'badge-neutral'
}

function spoke(run: AmiPostRun) {
  if (!run.speaker) return ''
  if (run.replyKind === 'CHAT') {
    const partner = ami.cast.find((member) => member.id === run.withCharacterId)
    return `${run.speaker} to ${partner?.name ?? 'another character'}`
  }
  if (run.replyKind === 'ANSWER') return `${run.speaker} to someone who replied`
  if (run.replyKind === 'JOIN') return `${run.speaker}, joining a thread`
  return run.speaker
}

function boardLabel(slug: string) {
  return ami.view?.boards.find((board) => board.slug === slug)?.label ?? slug
}

function topicLabel(key: string) {
  return ami.view?.topics.find((topic) => topic.key === key)?.label ?? key
}

function spend(run: AmiPostRun) {
  const parts: string[] = []
  if (run.readTokens) {
    parts.push(`about ${run.readTokens.toLocaleString()} tokens of reading`)
  }
  if (run.promptTokens != null && run.completionTokens != null) {
    parts.push(
      `${(run.promptTokens + run.completionTokens).toLocaleString()} tokens in all`,
    )
  }
  if (run.durationMs != null) {
    parts.push(`${Math.max(1, Math.round(run.durationMs / 1000))} seconds`)
  }
  return parts.length ? `Used ${parts.join(', ')}` : ''
}

const when = (value: string) => props.when(value)
</script>
