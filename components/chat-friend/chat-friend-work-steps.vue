<template>
  <div class="space-y-2">
    <section
      v-if="run.answer"
      aria-label="Work answer"
      role="status"
      data-testid="chat-friend-work-answer"
      class="max-h-48 overflow-y-auto rounded-xl border border-base-content/20 bg-base-200 px-3 py-2 text-sm"
    >
      <p class="font-semibold">{{ run.answer.lead }}</p>
      <ul
        v-if="run.answer.findings.length"
        aria-label="Verified findings"
        class="mt-1 list-disc space-y-1 pl-5"
      >
        <li
          v-for="(finding, index) in run.answer.findings"
          :key="index"
          class="break-words"
        >
          <span class="sr-only">{{ finding.source }}: </span>{{ finding.text }}
        </li>
      </ul>
      <div
        v-if="run.answer.limitations.length"
        class="mt-2 border-t border-base-content/15 pt-2"
      >
        <p class="font-semibold">What I could not verify or do</p>
        <ul class="mt-1 list-disc space-y-1 pl-5">
          <li
            v-for="(limit, index) in run.answer.limitations"
            :key="index"
            class="break-words"
          >
            <span class="font-medium">{{ limit.check }}:</span> {{ limit.text }}
          </li>
        </ul>
      </div>
    </section>
    <details
      class="rounded-xl border border-base-content/20 bg-base-200 px-3 py-2 text-sm"
      data-testid="chat-friend-work-steps"
    >
      <summary class="cursor-pointer font-semibold">
        Work steps
        <span class="ml-1 font-normal opacity-70">{{ headline }}</span>
      </summary>
      <div class="mt-2 space-y-2">
        <p class="whitespace-pre-wrap break-words text-xs opacity-70">
          {{ run.content }}
        </p>
        <p v-if="run.detail" class="break-words">{{ run.detail }}</p>
        <ol
          v-if="run.steps.length"
          class="max-h-48 space-y-2 overflow-y-auto"
          aria-label="Read-only checks"
        >
          <li v-for="step in run.steps" :key="step.id">
            <p>
              <span class="font-semibold">{{ step.label }}</span>
              <span class="ml-1 opacity-75">· {{ labels[step.state] }}</span>
            </p>
            <p v-if="step.summary" class="break-words">{{ step.summary }}</p>
            <p v-if="step.detail" class="break-words">{{ step.detail }}</p>
            <p v-if="step.source && step.checkedAt" class="text-xs opacity-70">
              {{ step.source }} ·
              <time :datetime="step.checkedAt">{{
                localTime(step.checkedAt)
              }}</time>
            </p>
          </li>
        </ol>
        <p
          v-if="
            run.state === 'finished' &&
            run.steps.some(
              (step) => step.state === 'blocked' || step.state === 'failed',
            )
          "
          class="text-xs opacity-75"
        >
          No changes were made.
        </p>
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { WorkRunView, WorkStepView } from '@/utils/serendipityWorkSteps'

const props = defineProps<{ run: WorkRunView }>()
const labels: Record<WorkStepView['state'], string> = {
  planned: 'Planned',
  running: 'Running',
  done: 'Done',
  blocked: 'Blocked',
  failed: 'Failed',
}
const headline = computed(() => {
  if (props.run.state === 'planning') return '· Planning'
  if (props.run.state === 'failed') return '· Could not plan'
  const done = props.run.steps.filter((step) => step.state === 'done').length
  return '· ' + done + ' of ' + props.run.steps.length + ' checks done'
})
const localTime = (value: string) =>
  new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
</script>
