<template>
  <section v-if="user.isAdmin" class="flex flex-col gap-4">
    <header class="flex flex-wrap items-center justify-between gap-3 px-1">
      <h2 class="kr-text-black-lg">Timeline of Everything reports</h2>
      <div class="flex flex-wrap gap-1">
        <button
          v-for="status in REPORT_DECISIONS"
          :key="status"
          type="button"
          class="btn btn-sm rounded-xl"
          :class="{ 'btn-primary': reports.queueStatus === status }"
          :aria-pressed="reports.queueStatus === status"
          @click="reports.loadQueue(status)"
        >
          {{ TABS[status] }}
        </button>
      </div>
    </header>

    <p
      v-if="reports.error"
      class="kr-note kr-note-error rounded-xl p-3 font-normal"
      role="alert"
    >
      {{ reports.error }}
    </p>

    <div class="report-grid grid gap-4">
      <article
        v-for="report in reports.queue"
        :key="report.code"
        class="kr-panel flex flex-col gap-3 p-4"
      >
        <div class="flex items-start justify-between gap-2">
          <span class="kr-badge-warning-sm">{{ reasonOf(report) }}</span>
          <span class="kr-text-dim-xs-40">{{ report.code }}</span>
        </div>
        <p class="font-bold">
          <NuxtLink
            v-if="report.eventId"
            class="link"
            :to="{
              path: '/admin/timeline-of-everything',
              query: { event: report.eventId },
            }"
            >{{ report.eventId }}</NuxtLink
          >
          <template v-else>{{ report.title }}</template>
        </p>
        <p v-if="report.whenText || report.placeText" class="text-sm">
          {{ [report.whenText, report.placeText].filter(Boolean).join(' · ') }}
        </p>
        <p v-if="report.comment" class="whitespace-pre-line text-sm">
          {{ report.comment }}
        </p>
        <p v-if="report.link" class="break-all text-xs opacity-80">
          Article given: {{ report.link }}
        </p>
        <ol class="kr-text-dim-xs">
          <li v-for="(entry, index) in report.history" :key="index">
            {{ new Date(entry.createdAt).toLocaleString() }} ·
            {{ entry.action.toLowerCase() }}
            <template v-if="entry.actor">by {{ entry.actor }}</template>
            <template v-if="entry.note">: {{ entry.note }}</template>
          </li>
        </ol>
        <textarea
          v-model="notes[report.code]"
          rows="2"
          class="textarea textarea-bordered w-full"
          :maxlength="REPORT_LIMITS.note"
          aria-label="Note to the reporter"
          placeholder="Note to the reporter"
        />
        <div class="flex flex-wrap gap-2">
          <button
            v-for="choice in choicesFor(report.status)"
            :key="choice"
            type="button"
            class="btn btn-sm flex-1 rounded-xl"
            :class="{ 'btn-success': choice === 'ACCEPTED' }"
            :disabled="reports.busy"
            @click="
              reports.review(report.code, choice, notes[report.code] ?? '')
            "
          >
            {{ ACTS[choice] }}
          </button>
        </div>
      </article>
      <p
        v-if="!reports.queue.length && !reports.busy"
        class="kr-text-dim-sm-50 col-span-full rounded-xl border border-dashed border-base-300 p-6 text-center"
      >
        Nothing here right now.
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useTimelineReportStore } from '@/stores/timelineReportStore'
import { useUserStore } from '@/stores/userStore'
import {
  REPORT_DECISIONS,
  REPORT_LIMITS,
  REPORT_REASONS,
  type ReportDecision,
  type ReportReason,
  type TimelineReportForReview,
} from '~/utils/timelineOfEverything/reports'

const TABS: Record<ReportDecision, string> = {
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  REVISE: 'Asked for more',
  OPEN: 'Waiting',
}
const ACTS: Record<ReportDecision, string> = {
  ACCEPTED: 'Accept',
  REJECTED: 'Reject',
  REVISE: 'Ask for more',
  OPEN: 'Reopen',
}
const user = useUserStore()
const reports = useTimelineReportStore()
const notes = ref<Record<string, string>>({})

const reasonOf = (report: TimelineReportForReview) =>
  REPORT_REASONS[report.reason as ReportReason] ?? 'Missing event'

const choicesFor = (status: string): ReportDecision[] =>
  status === 'ACCEPTED' || status === 'REJECTED'
    ? ['OPEN']
    : REPORT_DECISIONS.filter((next) => next !== status && next !== 'OPEN')

onMounted(async () => {
  await user.initialize()
  if (user.isAdmin) await reports.loadQueue()
})
</script>

<style scoped>
.report-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
}
</style>
