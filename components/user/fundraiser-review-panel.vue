<template>
  <section class="flex flex-col gap-4">
    <header class="flex flex-wrap items-center justify-between gap-3 px-1">
      <h2 class="kr-text-black-lg">Rainbow fundraiser review</h2>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="kr-btn-ghost"
          :class="{ 'btn-active': reviewStore.view === 'queue' }"
          @click="reviewStore.fetchQueue('queue')"
        >
          Waiting
        </button>
        <button
          type="button"
          class="kr-btn-ghost"
          :class="{ 'btn-active': reviewStore.view === 'live' }"
          @click="reviewStore.fetchQueue('live')"
        >
          Live
        </button>
        <button
          type="button"
          class="kr-btn-ghost"
          :disabled="loading"
          @click="reviewStore.fetchQueue()"
        >
          <span v-if="loading" class="kr-spinner-xs" />
          Refresh
        </button>
      </div>
    </header>

    <div v-if="!ready" class="grid min-h-52 place-items-center kr-panel">
      <span class="kr-spinner-lg-primary" />
    </div>

    <div
      v-else-if="!userStore.isAdmin"
      class="kr-note kr-note-error p-8 text-center font-normal"
    >
      <p class="kr-text-black-xl text-base-content">
        Administrator access required
      </p>
      <p class="kr-text-dim-sm mt-2">
        The fundraiser review queue is restricted to administrators.
      </p>
    </div>

    <template v-else>
      <p class="kr-text-dim-sm px-1">
        Check that the link opens a real fundraiser on the named platform, that
        the story matches it, and that the money goes to who the post says.
      </p>
      <p
        v-if="reviewStore.error"
        class="kr-note kr-note-error rounded-xl p-3 font-normal"
      >
        {{ reviewStore.error }}
      </p>

      <div class="fundraiser-review-grid grid gap-4">
        <article
          v-for="item in reviewStore.fundraisers"
          :key="item.id"
          class="kr-panel flex flex-col gap-3 p-4"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
              <span
                :class="
                  item.status === 'hidden'
                    ? 'kr-badge-error-xs'
                    : item.status === 'approved'
                      ? 'kr-badge-success-sm'
                      : 'kr-badge-warning-sm'
                "
              >
                {{ statusLabel(item.status) }}
              </span>
              <span class="kr-badge-outline">
                {{ item.causeEmoji }} {{ item.causeLabel }}
              </span>
              <span class="kr-badge-outline">{{ item.platformLabel }}</span>
            </div>
            <span class="kr-text-dim-xs-40">#{{ item.id }}</span>
          </div>

          <h3 class="kr-text-black-lg">{{ item.title }}</h3>
          <p class="text-sm font-semibold">{{ item.summary }}</p>
          <p class="whitespace-pre-line text-sm">{{ item.story }}</p>

          <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt class="kr-text-dim-sm">Money goes to</dt>
            <dd>{{ item.beneficiary }}</dd>
            <dt class="kr-text-dim-sm">Poster</dt>
            <dd>
              {{ item.organizer || `user #${item.userId}` }} ·
              {{ relationLabel(item.relation) }}
            </dd>
            <dt class="kr-text-dim-sm">History</dt>
            <dd>{{ historyText(item.ownerHistory) }}</dd>
            <dt class="kr-text-dim-sm">Link</dt>
            <dd class="break-all">
              <a
                :href="item.donationUrl"
                target="_blank"
                rel="noopener noreferrer nofollow"
                class="link"
              >
                {{ item.donationUrl }}
              </a>
            </dd>
          </dl>

          <div
            v-if="item.reports.length"
            class="kr-note kr-note-error rounded-xl p-3 text-sm font-normal"
          >
            <p class="font-semibold">
              {{ item.reports.length }} open report{{
                item.reports.length === 1 ? '' : 's'
              }}
            </p>
            <ul class="mt-1 list-disc pl-5">
              <li v-for="report in item.reports" :key="report.id">
                {{ reasonLabel(report.reason) }}
                <template v-if="report.details"
                  >: {{ report.details }}</template
                >
                <span class="kr-text-dim-xs">
                  ({{ report.reporter || 'someone' }})
                </span>
              </li>
            </ul>
          </div>

          <label class="flex flex-col gap-1 text-sm">
            <span class="kr-text-dim-sm">
              Note to the poster (needed for changes or reject)
            </span>
            <textarea
              v-model="notes[item.id]"
              class="textarea textarea-bordered rounded-xl"
              rows="2"
              maxlength="1000"
            />
          </label>

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="btn btn-success btn-sm flex-1 rounded-xl"
              @click="decide(item.id, 'approve')"
            >
              {{ item.status === 'approved' ? 'Keep live' : 'Approve' }}
            </button>
            <button
              type="button"
              class="btn btn-warning btn-outline btn-sm flex-1 rounded-xl"
              @click="decide(item.id, 'request_changes')"
            >
              Ask for changes
            </button>
            <button
              type="button"
              class="btn btn-error btn-outline btn-sm flex-1 rounded-xl"
              @click="decide(item.id, 'reject')"
            >
              Reject
            </button>
          </div>
        </article>

        <p
          v-if="!reviewStore.fundraisers.length"
          class="kr-text-dim-sm-50 col-span-full rounded-xl border border-dashed border-base-300 p-6 text-center"
        >
          {{
            reviewStore.view === 'live'
              ? 'No live fundraisers yet.'
              : 'No fundraisers waiting for review.'
          }}
        </p>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useFundraiserReviewStore } from '@/stores/fundraiserReviewStore'
import { useUserStore } from '@/stores/userStore'
import {
  FUNDRAISER_RELATIONS,
  FUNDRAISER_REPORT_REASONS,
  FUNDRAISER_STATUS_LABELS,
  type FundraiserReviewDecision,
  type FundraiserStatus,
} from '@/utils/fundraiserContract'

const userStore = useUserStore()
const reviewStore = useFundraiserReviewStore()
const ready = ref(false)
const loading = computed(() => reviewStore.loading)
const notes = reactive<Record<number, string>>({})

onMounted(async () => {
  await userStore.initialize()
  if (userStore.isAdmin) await reviewStore.fetchQueue('queue')
  ready.value = true
})

async function decide(id: number, decision: FundraiserReviewDecision) {
  const res = await reviewStore.review(id, decision, notes[id] ?? '')
  if (res?.success) delete notes[id]
}

function statusLabel(status: string) {
  return FUNDRAISER_STATUS_LABELS[status as FundraiserStatus] ?? status
}

function relationLabel(key: string) {
  return FUNDRAISER_RELATIONS.find((entry) => entry.key === key)?.label ?? key
}

function reasonLabel(key: string) {
  return (
    FUNDRAISER_REPORT_REASONS.find((entry) => entry.key === key)?.label ?? key
  )
}

function historyText(history: Record<string, number>) {
  const parts = Object.entries(history).map(
    ([status, count]) => `${count} ${statusLabel(status).toLowerCase()}`,
  )
  return parts.length ? parts.join(', ') : 'First fundraiser'
}
</script>

<style scoped>
.fundraiser-review-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
}
</style>
