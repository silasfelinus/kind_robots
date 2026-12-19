<template>
  <section
    class="kr-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto text-sm"
    data-testid="cc-github"
  >
    <div class="flex flex-wrap items-center gap-2">
      <select
        v-if="github.repositories.length > 1"
        class="select select-bordered select-xs max-w-full"
        aria-label="Repository"
        :value="github.repo"
        :disabled="github.loading || !!github.action"
        @change="github.selectRepo(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="name in github.repositories" :key="name" :value="name">
          {{ name }}
        </option>
      </select>
      <span v-else class="truncate font-bold">{{ github.repo || '—' }}</span>
      <span class="flex-1" />
      <button
        class="btn btn-ghost btn-xs"
        type="button"
        :disabled="github.loading || !!github.action"
        @click="github.refresh()"
      >
        Refresh
      </button>
    </div>
    <p v-if="github.error" class="text-error text-xs" role="alert">
      {{ github.error }}
    </p>
    <p v-if="github.state === 'unconfigured'" class="text-xs opacity-70">
      No repositories are connected on the server yet.
    </p>

    <template v-if="!detailed">
      <p class="text-xs opacity-80" role="status">
        {{ github.pulls.length }}{{ github.morePulls ? '+' : '' }} open pull
        request{{ github.pulls.length === 1 ? '' : 's' }}
      </p>
      <p v-if="github.listFetchedAt" class="text-xs opacity-60">
        Read {{ clock(github.listFetchedAt) }}
      </p>
      <p class="text-xs opacity-70">
        Enter to review checks, merge, delegate fixes and edit issues.
      </p>
    </template>

    <template v-else-if="github.state === 'configured'">
      <div role="tablist" class="tabs tabs-boxed tabs-xs self-start">
        <button
          role="tab"
          type="button"
          class="tab"
          :class="{ 'tab-active': github.view === 'pulls' }"
          :aria-selected="github.view === 'pulls'"
          @click="github.selectView('pulls')"
        >
          Pull requests
        </button>
        <button
          role="tab"
          type="button"
          class="tab"
          :class="{ 'tab-active': github.view === 'issues' }"
          :aria-selected="github.view === 'issues'"
          @click="github.selectView('issues')"
        >
          Issues
        </button>
      </div>

      <form
        v-if="github.view === 'issues' && !github.issue"
        class="flex flex-wrap items-end gap-2"
        data-testid="cc-github-issue-filters"
        @submit.prevent="applyFilters"
      >
        <label class="form-control">
          <span class="label-text text-xs">Label</span>
          <select
            v-model="filterLabel"
            class="select select-bordered select-xs"
          >
            <option value="">Any label</option>
            <option v-for="name in github.repoLabels" :key="name" :value="name">
              {{ name }}
            </option>
          </select>
        </label>
        <label class="form-control">
          <span class="label-text text-xs">Assigned to</span>
          <select
            v-model="filterAssignee"
            class="select select-bordered select-xs"
          >
            <option value="">Anyone</option>
            <option value="none">Nobody</option>
            <option value="*">Somebody</option>
            <option v-for="name in assigneeChoices" :key="name" :value="name">
              {{ name }}
            </option>
          </select>
        </label>
        <button
          class="btn btn-outline btn-xs"
          type="submit"
          :disabled="github.loading"
        >
          Filter
        </button>
      </form>

      <p v-if="github.actionError" class="text-error text-xs" role="alert">
        {{ github.actionError }}
      </p>

      <article
        v-if="github.pull"
        class="flex flex-col gap-2 rounded-xl bg-base-200 p-2"
        data-testid="cc-github-pull"
      >
        <div class="flex items-start gap-2">
          <button
            class="btn btn-ghost btn-xs"
            type="button"
            @click="closeDetail"
          >
            <icon name="kind-icon:chevron-left" class="size-4" />
            List
          </button>
          <h3 class="min-w-0 flex-1 font-bold break-words">
            #{{ github.pull.number }} {{ github.pull.title }}
          </h3>
          <span
            class="badge badge-sm"
            :class="readinessClass(github.pull.readiness)"
          >
            {{ readinessLabel(github.pull.readiness) }}
          </span>
        </div>
        <p class="text-xs opacity-80">
          {{ github.pull.author ?? 'unknown' }} · opened
          {{ age(github.pull.createdAt) }} · into {{ github.pull.baseRef }} ·
          head <code>{{ github.pull.headSha.slice(0, 7) }}</code>
        </p>
        <p class="text-xs">
          Review: {{ github.pull.review.state }} ·
          {{ github.pull.review.approvals }} approval{{
            github.pull.review.approvals === 1 ? '' : 's'
          }}<span v-if="github.pull.requiredApprovals !== null">
            of {{ github.pull.requiredApprovals }} required</span
          ><span v-if="github.pull.review.changesRequested">
            · {{ github.pull.review.changesRequested }} asked for changes</span
          >
        </p>
        <p class="text-xs">
          Merge state: {{ github.pull.mergeableState }}
          <span v-if="github.pull.autoMergeEnabled">· auto-merge on</span>
          <span v-if="github.pull.mergeQueueRequired"
            >· merge queue required</span
          >
          <span v-if="!github.pull.protectionVerified" class="text-warning">
            · branch protection not verified
          </span>
        </p>
        <ul
          class="flex flex-col gap-0.5 text-xs"
          aria-label="Checks on the head"
        >
          <li
            v-for="check in github.pull.checks"
            :key="check.name"
            class="flex items-center gap-1"
          >
            <span
              class="size-2 shrink-0 rounded-full"
              :class="checkDot(check)"
            />
            <span class="min-w-0 flex-1 truncate">{{ check.name }}</span>
            <span class="opacity-70">{{
              check.conclusion ?? check.status
            }}</span>
            <span
              v-if="isRequired(check.name)"
              class="badge badge-ghost badge-xs"
            >
              required
            </span>
          </li>
          <li v-if="!github.pull.checks.length" class="opacity-70">
            No checks reported on this head yet.
          </li>
        </ul>

        <div v-if="confirming" class="rounded-lg border border-warning/50 p-2">
          <p class="text-xs font-bold">{{ confirmText }}</p>
          <div class="mt-1 flex gap-2">
            <button
              class="btn btn-warning btn-xs"
              type="button"
              :disabled="!!github.action"
              @click="runConfirmed"
            >
              {{ github.action ? 'Sending…' : 'Confirm' }}
            </button>
            <button
              class="btn btn-ghost btn-xs"
              type="button"
              :disabled="!!github.action"
              @click="confirming = null"
            >
              Cancel
            </button>
          </div>
        </div>
        <div v-else class="flex flex-wrap gap-2">
          <button
            class="btn btn-primary btn-xs"
            type="button"
            :disabled="!canMerge || !!github.action || github.detailLoading"
            data-testid="cc-github-merge"
            @click="confirming = 'merge'"
          >
            Merge now
          </button>
          <button
            v-if="canAutoMerge"
            class="btn btn-outline btn-xs"
            type="button"
            :disabled="!!github.action || github.detailLoading"
            @click="confirming = 'auto'"
          >
            Turn on auto-merge
          </button>
          <button
            class="btn btn-ghost btn-xs"
            type="button"
            :disabled="github.detailLoading"
            @click="github.openPull(github.pull.number)"
          >
            Check again
          </button>
        </div>

        <div
          v-if="github.pull.readiness !== 'ready'"
          class="flex flex-col gap-1 border-t border-base-content/10 pt-2"
          data-testid="cc-github-delegate"
        >
          <p class="text-xs font-bold">Ask an agent to fix it</p>
          <p v-if="github.delegation" class="text-xs" role="status">
            Agent Todo #{{ github.delegation.id }} ·
            {{ delegationLabel(github.delegation.status) }} · queued
            {{ age(github.delegation.createdAt) }}
          </p>
          <template v-else>
            <p
              v-if="github.dispatchEnabled === false"
              class="text-xs opacity-70"
            >
              Agent dispatch is switched off on the server, so fixes can't be
              queued yet.
            </p>
            <template v-else>
              <textarea
                v-model="fixNotes"
                class="textarea textarea-bordered textarea-xs"
                rows="2"
                maxlength="1500"
                placeholder="Optional notes for the agent"
                aria-label="Notes for the agent"
              />
              <div class="flex items-center gap-2">
                <select
                  v-model="fixPriority"
                  class="select select-bordered select-xs"
                  aria-label="Priority"
                >
                  <option value="HIGH">High</option>
                  <option value="NORMAL">Normal</option>
                  <option value="LOW">Low</option>
                </select>
                <button
                  class="btn btn-outline btn-xs"
                  type="button"
                  :disabled="!!github.action || github.detailLoading"
                  @click="confirming = 'fix'"
                >
                  Queue fix
                </button>
              </div>
              <p class="text-xs opacity-60">
                The agent works on the existing branch. Nothing changes from
                this page.
              </p>
            </template>
          </template>
        </div>
        <p class="text-xs opacity-60">
          Read {{ clock(github.pull.fetchedAt) }}
        </p>
      </article>

      <article
        v-else-if="github.issue"
        class="flex flex-col gap-2 rounded-xl bg-base-200 p-2"
        data-testid="cc-github-issue"
      >
        <div class="flex items-start gap-2">
          <button
            class="btn btn-ghost btn-xs"
            type="button"
            @click="closeDetail"
          >
            <icon name="kind-icon:chevron-left" class="size-4" />
            List
          </button>
          <h3 class="min-w-0 flex-1 font-bold break-words">
            #{{ github.issue.number }} {{ github.issue.title }}
          </h3>
          <span
            class="badge badge-sm"
            :class="
              github.issue.state === 'open' ? 'badge-success' : 'badge-ghost'
            "
          >
            {{ github.issue.state }}
          </span>
        </div>
        <p v-if="github.issue.roadmap" class="kr-note p-2 text-xs">
          Master roadmap issue. Conductor owns it, so it stays read-only here.
        </p>
        <p
          v-else-if="github.issue.conductorTasks.length"
          class="text-xs text-warning"
        >
          Mentions Conductor task {{ github.issue.conductorTasks.join(', ') }}.
          Closing the issue does not complete the task; Conductor's roadmap
          stays the record.
        </p>
        <p class="text-xs opacity-80">
          {{ github.issue.author ?? 'unknown' }} · opened
          {{ age(github.issue.createdAt) }} ·
          {{ github.issue.comments }} comment{{
            github.issue.comments === 1 ? '' : 's'
          }}
          <span v-if="github.issue.assignees.length">
            · {{ github.issue.assignees.join(', ') }}
          </span>
        </p>

        <form
          v-if="editing"
          class="flex flex-col gap-2"
          @submit.prevent="saveEdit"
        >
          <input
            v-model="draftTitle"
            class="input input-bordered input-xs"
            maxlength="256"
            aria-label="Issue title"
          />
          <textarea
            v-model="draftBody"
            class="textarea textarea-bordered textarea-xs"
            rows="8"
            aria-label="Issue body"
          />
          <fieldset class="flex flex-wrap gap-1">
            <legend class="text-xs font-bold">Labels</legend>
            <label
              v-for="name in labelChoices"
              :key="name"
              class="flex items-center gap-1 rounded-full bg-base-100 px-2 py-0.5 text-xs"
            >
              <input
                v-model="draftLabels"
                type="checkbox"
                class="checkbox checkbox-xs"
                :value="name"
              />
              {{ name }}
            </label>
          </fieldset>
          <div class="flex gap-2">
            <button
              class="btn btn-primary btn-xs"
              type="submit"
              :disabled="!!github.action || !draftTitle.trim()"
            >
              {{ github.action === 'issue' ? 'Saving…' : 'Save' }}
            </button>
            <button
              class="btn btn-ghost btn-xs"
              type="button"
              :disabled="!!github.action"
              @click="editing = false"
            >
              Cancel
            </button>
          </div>
        </form>
        <template v-else>
          <div class="flex flex-wrap gap-1">
            <span
              v-for="name in github.issue.labels"
              :key="name"
              class="badge badge-outline badge-sm"
            >
              {{ name }}
            </span>
          </div>
          <p
            class="kr-scroll max-h-64 overflow-y-auto rounded-lg bg-base-100 p-2 text-xs break-words whitespace-pre-wrap"
          >
            {{ github.issue.body || 'No description.' }}
          </p>
          <div v-if="closing" class="rounded-lg border border-warning/50 p-2">
            <p class="text-xs font-bold">
              Close #{{ github.issue.number }}? Its comments stay as they are.
            </p>
            <div class="mt-1 flex flex-wrap gap-2">
              <button
                class="btn btn-warning btn-xs"
                type="button"
                :disabled="!!github.action"
                @click="closeIssue('completed')"
              >
                Close as completed
              </button>
              <button
                class="btn btn-outline btn-xs"
                type="button"
                :disabled="!!github.action"
                @click="closeIssue('not_planned')"
              >
                Close as not planned
              </button>
              <button
                class="btn btn-ghost btn-xs"
                type="button"
                :disabled="!!github.action"
                @click="closing = false"
              >
                Keep open
              </button>
            </div>
          </div>
          <div
            v-else-if="!github.issue.roadmap && !github.issue.locked"
            class="flex flex-wrap gap-2"
          >
            <button
              class="btn btn-outline btn-xs"
              type="button"
              :disabled="!!github.action"
              @click="startEdit"
            >
              Edit
            </button>
            <button
              v-if="github.issue.state === 'open'"
              class="btn btn-ghost btn-xs"
              type="button"
              :disabled="!!github.action"
              @click="closing = true"
            >
              Close…
            </button>
            <button
              v-else
              class="btn btn-ghost btn-xs"
              type="button"
              :disabled="!!github.action"
              @click="github.saveIssue({ state: 'open' })"
            >
              Reopen
            </button>
          </div>
          <p v-else-if="github.issue.locked" class="text-xs opacity-70">
            Locked on GitHub.
          </p>
        </template>
        <p class="text-xs opacity-60">
          Read {{ clock(github.issue.fetchedAt) }}
        </p>
      </article>

      <ul v-else class="flex flex-col gap-1" :aria-busy="github.loading">
        <li v-for="row in rows" :key="row.number">
          <button
            type="button"
            class="flex w-full items-start gap-2 rounded-lg bg-base-200 p-2 text-left hover:bg-base-300"
            :disabled="github.detailLoading"
            @click="open(row.number)"
          >
            <span class="font-mono text-xs opacity-60">#{{ row.number }}</span>
            <span class="min-w-0 flex-1">
              <span class="block font-bold break-words">{{ row.title }}</span>
              <span class="block text-xs opacity-70">
                {{ row.author ?? 'unknown' }} · updated {{ age(row.updatedAt) }}
                <template v-if="row.headSha">
                  · <code>{{ row.headSha.slice(0, 7) }}</code>
                </template>
                <template v-if="row.assignees.length">
                  · {{ row.assignees.join(', ') }}
                </template>
              </span>
              <span
                v-if="row.labels.length"
                class="mt-0.5 flex flex-wrap gap-1"
              >
                <span
                  v-for="name in row.labels.slice(0, 4)"
                  :key="name"
                  class="badge badge-outline badge-xs"
                >
                  {{ name }}
                </span>
              </span>
            </span>
            <span v-if="row.roadmap" class="badge badge-secondary badge-xs">
              roadmap
            </span>
            <span
              v-else-if="row.status === 'draft'"
              class="badge badge-ghost badge-xs"
            >
              draft
            </span>
          </button>
        </li>
        <li v-if="!rows.length && !github.loading" class="text-xs opacity-70">
          Nothing open here.
        </li>
        <li v-if="hasMore" class="text-xs opacity-60">
          Showing the 25 most recent. Narrow the filters to see others.
        </li>
      </ul>

      <section v-if="github.receipts.length" aria-label="Receipts">
        <h3 class="text-xs font-bold uppercase opacity-70">Receipts</h3>
        <p
          v-for="item in github.receipts"
          :key="item.id"
          class="text-xs"
          :class="item.ok ? 'opacity-80' : 'text-error'"
        >
          {{ clock(item.at) }} · {{ receiptKind(item.kind) }} #{{
            item.number
          }}
          · {{ item.message }}
          <span class="opacity-60">({{ item.detail }})</span>
        </p>
      </section>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  useSerendipityGithubStore,
  type GithubCheck,
  type GithubReadiness,
  type GithubReceipt,
} from '@/stores/serendipityGithubStore'

defineProps<{ detailed?: boolean }>()
const github = useSerendipityGithubStore()

const confirming = ref<'merge' | 'auto' | 'fix' | null>(null)
const fixNotes = ref('')
const fixPriority = ref<'HIGH' | 'NORMAL' | 'LOW'>('NORMAL')
const editing = ref(false)
const closing = ref(false)
const draftTitle = ref('')
const draftBody = ref('')
const draftLabels = ref<string[]>([])
const filterLabel = ref('')
const filterAssignee = ref('')

const rows = computed(() =>
  github.view === 'pulls' ? github.pulls : github.issues,
)
const hasMore = computed(() =>
  github.view === 'pulls' ? github.morePulls : github.moreIssues,
)
const assigneeChoices = computed(() => [
  ...new Set(github.issues.flatMap((row) => row.assignees)),
])
const labelChoices = computed(() =>
  [...new Set([...github.repoLabels, ...(github.issue?.labels ?? [])])].filter(
    (name) => !['roadmap', 'conductor:skip'].includes(name.toLowerCase()),
  ),
)

const canMerge = computed(
  () =>
    github.pull?.readiness === 'ready' &&
    github.pull.protectionVerified &&
    !github.pull.mergeQueueRequired,
)
const canAutoMerge = computed(
  () =>
    github.pull?.readiness === 'pending' &&
    github.pull.protectionVerified &&
    !!github.pull.requiredChecks?.length &&
    !github.pull.autoMergeEnabled &&
    !github.pull.mergeQueueRequired,
)
const confirmText = computed(() => {
  const target = github.pull
  if (!target) return ''
  const head = target.headSha.slice(0, 7)
  if (confirming.value === 'merge')
    return `Merge #${target.number} into ${target.baseRef} at head ${head}? GitHub checks it again and refuses if anything changed.`
  if (confirming.value === 'auto')
    return `Turn on auto-merge for #${target.number} at head ${head}? GitHub merges it only after every required check and review passes.`
  return `Queue an agent Todo to fix #${target.number} at head ${head}?`
})

watch(
  () => [github.pull?.number, github.pull?.headSha, github.issue?.number],
  () => {
    confirming.value = null
    closing.value = false
    editing.value = false
  },
)

async function runConfirmed() {
  const step = confirming.value
  if (!step) return
  if (step === 'fix') {
    if (await github.delegate(fixNotes.value, fixPriority.value))
      fixNotes.value = ''
  } else await github.merge(step)
  confirming.value = null
}

function open(number: number) {
  if (github.view === 'pulls') void github.openPull(number)
  else void github.openIssue(number)
}

function closeDetail() {
  confirming.value = null
  editing.value = false
  closing.value = false
  github.closeDetail()
}

function applyFilters() {
  github.setIssueFilters(
    filterLabel.value ? [filterLabel.value] : [],
    filterAssignee.value,
  )
}

function startEdit() {
  if (!github.issue) return
  draftTitle.value = github.issue.title
  draftBody.value = github.issue.body
  draftLabels.value = [...github.issue.labels]
  editing.value = true
}

async function saveEdit() {
  const current = github.issue
  if (!current) return
  const edit: { title?: string; body?: string; labels?: string[] } = {}
  if (draftTitle.value.trim() !== current.title)
    edit.title = draftTitle.value.trim()
  if (draftBody.value !== current.body) edit.body = draftBody.value
  const labels = [...new Set(draftLabels.value)].sort()
  if (labels.join('\n') !== [...current.labels].sort().join('\n'))
    edit.labels = labels
  if (!Object.keys(edit).length) {
    editing.value = false
    return
  }
  if (await github.saveIssue(edit)) editing.value = false
}

async function closeIssue(reason: 'completed' | 'not_planned') {
  if (await github.saveIssue({ state: 'closed', stateReason: reason }))
    closing.value = false
}

function isRequired(name: string) {
  return !!github.pull?.requiredChecks?.some((check) => check.name === name)
}

function checkDot(check: GithubCheck) {
  if (check.status !== 'completed') return 'bg-warning'
  return ['success', 'neutral', 'skipped'].includes(check.conclusion ?? '')
    ? 'bg-success'
    : 'bg-error'
}

const READINESS: Record<GithubReadiness, [string, string]> = {
  ready: ['Ready', 'badge-success'],
  pending: ['Waiting', 'badge-warning'],
  failed: ['Failing', 'badge-error'],
  conflict: ['Conflict', 'badge-error'],
  draft: ['Draft', 'badge-ghost'],
  unknown: ['Unknown', 'badge-ghost'],
}

function readinessLabel(value: GithubReadiness) {
  return READINESS[value]?.[0] ?? value
}

function readinessClass(value: GithubReadiness) {
  return READINESS[value]?.[1] ?? 'badge-ghost'
}

function delegationLabel(status: string) {
  return status === 'OPEN'
    ? 'waiting for an agent'
    : status === 'DONE'
      ? 'done by an agent'
      : 'archived'
}

function receiptKind(kind: GithubReceipt['kind']) {
  return kind === 'merge'
    ? 'Merge'
    : kind === 'auto-merge'
      ? 'Auto-merge'
      : kind === 'fix'
        ? 'Fix request'
        : 'Issue'
}

function clock(at: string) {
  return new Date(at).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function age(at: string | null) {
  if (!at) return 'at an unknown time'
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(at)) / 60000))
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}
</script>
