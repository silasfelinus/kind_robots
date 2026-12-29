<template>
  <p v-if="!reports.signedIn">
    Sign in to tell us about it. We only keep your report with your account, so
    you can see what came of it.
  </p>
  <div v-else-if="sent" class="atlas-receipt" role="status">
    <h3>Thank you. We have it.</h3>
    <p>
      Your receipt is <strong>{{ sent.code }}</strong
      >. Someone reads every report before anything in the atlas changes.
    </p>
    <button type="button" class="atlas-send" @click="startOver">
      Report something else
    </button>
  </div>
  <form v-else class="atlas-report" @submit.prevent="send">
    <div v-if="target && !editing" class="atlas-kind">
      <button
        type="button"
        :aria-pressed="form.kind === 'event'"
        @click="form.kind = 'event'"
      >
        This event
      </button>
      <button
        type="button"
        :aria-pressed="form.kind === 'missing'"
        @click="form.kind = 'missing'"
      >
        A missing event
      </button>
    </div>

    <template v-if="form.kind === 'event'">
      <p class="atlas-about">{{ nameOf(form.eventId) }}</p>
      <label>
        What is wrong?
        <select v-model="form.reason" class="select select-bordered w-full">
          <option value="" disabled>Choose one</option>
          <option v-for="(words, id) in REPORT_REASONS" :key="id" :value="id">
            {{ words }}
          </option>
        </select>
      </label>
    </template>
    <template v-else>
      <label>
        What happened?
        <input
          v-model="form.title"
          :maxlength="REPORT_LIMITS.title"
          placeholder="The first public library opens"
        />
      </label>
      <label>
        When, if you know
        <input
          v-model="form.whenText"
          :maxlength="REPORT_LIMITS.whenText"
          placeholder="About 1850"
        />
      </label>
      <label>
        Where, if you know
        <input
          v-model="form.placeText"
          :maxlength="REPORT_LIMITS.placeText"
          placeholder="Manchester, England"
        />
      </label>
    </template>

    <label>
      Wikipedia article (optional)
      <input
        v-model="form.link"
        type="url"
        :maxlength="REPORT_LIMITS.link"
        placeholder="https://en.wikipedia.org/wiki/"
      />
    </label>
    <label>
      Anything to add (optional)
      <textarea
        v-model="form.comment"
        rows="3"
        :maxlength="REPORT_LIMITS.comment"
      />
    </label>
    <p v-if="problem" class="atlas-problem" role="alert">{{ problem }}</p>
    <button type="submit" class="atlas-send" :disabled="reports.busy">
      {{ editing ? 'Send it again' : 'Send' }}
    </button>
  </form>

  <template v-if="reports.signedIn && reports.mine.length">
    <h3>Your reports</h3>
    <ul class="atlas-mine">
      <li v-for="report in reports.mine" :key="report.code">
        <strong>{{ report.title || nameOf(report.eventId) }}</strong>
        <small
          >{{ report.code }} · {{ REPORT_STATUS_WORDS[report.status] }}</small
        >
        <p v-if="report.reviewNote">{{ report.reviewNote }}</p>
        <div>
          <button
            v-if="report.status === 'OPEN' || report.status === 'REVISE'"
            type="button"
            @click="edit(report)"
          >
            Change
          </button>
          <button
            type="button"
            :disabled="reports.busy"
            @click="reports.withdraw(report.code)"
          >
            Take back
          </button>
        </div>
      </li>
    </ul>
  </template>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useTimelineOfEverythingStore } from '~/stores/timelineOfEverythingStore'
import { useTimelineReportStore } from '~/stores/timelineReportStore'
import {
  readTimelineReport,
  REPORT_LIMITS,
  REPORT_REASONS,
  REPORT_STATUS_WORDS,
  type ReportFields,
  type TimelineReportView,
} from '~/utils/timelineOfEverything/reports'

const atlas = useTimelineOfEverythingStore()
const reports = useTimelineReportStore()
const target = computed(() => atlas.reportingId)
const sent = ref<TimelineReportView | null>(null)
const editing = ref('')
const warning = ref('')
const form = ref(blank())
const problem = computed(() => warning.value || reports.error)

function blank(): ReportFields {
  return {
    kind: atlas.reportingId ? 'event' : 'missing',
    eventId: atlas.reportingId,
    reason: '',
    title: '',
    whenText: '',
    placeText: '',
    link: '',
    comment: '',
  }
}

const nameOf = (id: string | null) =>
  atlas.catalog.find((event) => event.id === id)?.title ??
  'An event that has left the atlas'

function startOver() {
  sent.value = null
  editing.value = ''
  warning.value = ''
  atlas.reportingId = null
  form.value = blank()
}

function edit({ code, ...report }: TimelineReportView) {
  sent.value = null
  editing.value = code
  form.value = { ...report }
}

async function send() {
  const report = readTimelineReport(form.value)
  warning.value = typeof report === 'string' ? report : ''
  if (typeof report === 'string') return
  sent.value = await reports.send(report, editing.value || undefined)
  if (sent.value) editing.value = ''
}

onMounted(() => {
  reports.error = ''
  void reports.loadMine()
})
</script>

<style scoped>
p {
  font-size: 0.9375rem;
  line-height: 1.5;
}
h3 {
  margin: 0.9rem 0 0.45rem;
  font-size: 0.875rem;
  font-weight: 700;
}
.atlas-report,
.atlas-report label {
  display: grid;
  gap: 0.35rem;
}
.atlas-report {
  gap: 0.8rem;
}
.atlas-report label {
  font-size: 0.875rem;
  font-weight: 600;
}
.atlas-about {
  font-family: Besley, Georgia, serif;
  font-weight: 700;
}
.atlas-report input,
.atlas-report textarea {
  width: 100%;
  min-height: 2.75rem;
  padding: 0.55rem 0.8rem;
  border: 1px solid var(--color-base-300);
  border-radius: 0.7rem;
  background: var(--color-base-200);
  font-size: 1rem;
  font-weight: 400;
}
.atlas-kind {
  display: grid;
  gap: 0.4rem;
  grid-template-columns: 1fr 1fr;
}
.atlas-kind button,
.atlas-mine button {
  min-height: 2.75rem;
  padding: 0 0.8rem;
  border-radius: 0.7rem;
  background: var(--color-base-200);
  font-size: 0.875rem;
  font-weight: 600;
}
.atlas-kind button[aria-pressed='true'],
.atlas-send {
  background: var(--color-primary);
  color: var(--color-primary-content);
}
.atlas-send {
  min-height: 2.75rem;
  padding: 0 1rem;
  border-radius: 0.7rem;
  font-weight: 700;
}
.atlas-send:disabled {
  opacity: 0.6;
}
.atlas-problem {
  color: var(--color-warning);
  font-weight: 600;
}
.atlas-receipt {
  display: grid;
  gap: 0.6rem;
}
.atlas-mine {
  display: grid;
  gap: 0.6rem;
}
.atlas-mine li {
  display: grid;
  gap: 0.2rem;
  padding: 0.7rem 0.8rem;
  border-radius: 0.7rem;
  background: var(--color-base-200);
}
.atlas-mine button {
  background: var(--color-base-300);
}
.atlas-mine div {
  display: flex;
  gap: 0.4rem;
  margin-top: 0.3rem;
}
.atlas-mine small {
  font-size: 0.8125rem;
  opacity: 0.8;
}
</style>
