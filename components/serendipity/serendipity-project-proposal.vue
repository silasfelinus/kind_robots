<template>
  <section
    v-if="proposal.allowed"
    class="mt-3 space-y-3 border-t border-base-300 pt-3"
    aria-label="Project work"
  >
    <button
      v-if="!proposal.open"
      class="btn btn-outline btn-sm"
      type="button"
      @click="proposal.start()"
    >
      Plan a project or task
    </button>
    <template v-else>
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold">Plan a project or task</h3>
        <button
          class="btn btn-ghost btn-sm"
          type="button"
          :disabled="proposal.busy || !!proposal.pending"
          @click="proposal.close()"
        >
          Close
        </button>
      </div>
      <div
        v-if="proposal.receipt"
        role="status"
        class="rounded-xl border border-success p-3"
      >
        <p>
          Pitch recorded in Conductor. It has not created a project or assigned
          anyone.
        </p>
        <a
          class="link"
          :href="
            'https://github.com/silasfelinus/conductor/blob/main/' +
            proposal.receipt.path
          "
          >Open recorded pitch</a
        >
        <button type="button" class="btn btn-ghost btn-sm" @click="reset">
          Plan another
        </button>
      </div>
      <form
        v-else-if="proposal.preview"
        class="flex flex-col gap-3"
        @submit.prevent="proposal.submit(publicConfirmed)"
      >
        <dl
          class="space-y-2 break-words rounded-xl border border-base-300 p-3 text-sm"
        >
          <div>
            <dt class="font-semibold">Destination</dt>
            <dd>Public Conductor pitch repository</dd>
          </div>
          <div>
            <dt class="font-semibold">Project</dt>
            <dd>
              {{
                proposal.preview.target === 'new'
                  ? 'New project'
                  : proposal.preview.target
              }}
            </dd>
          </div>
          <div>
            <dt class="font-semibold">Title</dt>
            <dd>{{ proposal.preview.title }}</dd>
          </div>
          <div>
            <dt class="font-semibold">Goal</dt>
            <dd>{{ proposal.preview.summary }}</dd>
          </div>
          <div v-if="proposal.preview.firstTask">
            <dt class="font-semibold">Proposed task</dt>
            <dd>{{ proposal.preview.firstTask }}</dd>
          </div>
          <div v-if="proposal.preview.proposedOwner">
            <dt class="font-semibold">Suggested owner (not assigned)</dt>
            <dd>{{ proposal.preview.proposedOwner }}</dd>
          </div>
        </dl>
        <label v-if="!proposal.pending" class="flex items-start gap-2 text-sm">
          <input
            v-model="publicConfirmed"
            type="checkbox"
            class="checkbox checkbox-sm"
          />
          I reviewed this proposal for public visibility. It has no private or
          personal information.
        </label>
        <div class="flex flex-wrap gap-2">
          <button
            v-if="!proposal.pending"
            class="btn btn-ghost btn-sm"
            type="button"
            @click="proposal.edit()"
          >
            Edit
          </button>
          <button
            v-if="!proposal.pending"
            class="btn btn-outline btn-sm"
            type="button"
            @click="copy"
          >
            Copy private draft
          </button>
          <button
            class="btn btn-primary btn-sm"
            type="submit"
            :disabled="proposal.busy || (!proposal.pending && !publicConfirmed)"
          >
            {{
              proposal.busy
                ? 'Submitting…'
                : proposal.pending
                  ? 'Retry same proposal'
                  : 'Publish pitch for review'
            }}
          </button>
        </div>
      </form>
      <form
        v-else
        class="flex flex-col gap-2"
        @submit.prevent="proposal.review()"
      >
        <label class="text-sm font-semibold"
          >Project
          <input
            v-model.trim="proposal.draft.target"
            class="kr-input-sm w-full"
            required
            maxlength="60"
            aria-describedby="proposal-target-help"
          />
          <span id="proposal-target-help" class="block text-xs font-normal"
            >Use <code>new</code> or a project slug such as
            <code>kind-band</code>.</span
          >
        </label>
        <label class="text-sm font-semibold"
          >Title
          <input
            v-model.trim="proposal.draft.title"
            class="kr-input-sm w-full"
            required
            maxlength="120"
          />
        </label>
        <label class="text-sm font-semibold"
          >Goal and expected result
          <textarea
            v-model.trim="proposal.draft.summary"
            class="textarea textarea-bordered w-full"
            required
            maxlength="1200"
          />
        </label>
        <label class="text-sm font-semibold"
          >Suggested first task
          <textarea
            v-model.trim="proposal.draft.firstTask"
            class="textarea textarea-bordered w-full"
            :required="proposal.draft.target !== 'new'"
            maxlength="600"
          />
        </label>
        <label class="text-sm font-semibold"
          >Suggested public owner or role (optional)
          <input
            v-model.trim="proposal.draft.proposedOwner"
            class="kr-input-sm w-full"
            maxlength="80"
          />
        </label>
        <button class="btn btn-primary btn-sm self-start" type="submit">
          Review proposal
        </button>
      </form>
      <p v-if="copyStatus" role="status" class="text-sm">{{ copyStatus }}</p>
      <p v-if="proposal.error" class="kr-text-error-xs" role="alert">
        {{ proposal.error }}
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useSerendipityProjectProposalStore } from '@/stores/serendipityProjectProposalStore'

const proposal = useSerendipityProjectProposalStore()
const publicConfirmed = ref(false)
const copyStatus = ref('')

watch(
  () => proposal.preview,
  () => {
    publicConfirmed.value = false
    copyStatus.value = ''
  },
  { flush: 'sync' },
)

async function copy() {
  const reviewed = proposal.preview
  let message = 'Draft copied. Nothing was published.'
  try {
    await proposal.copyDraft()
  } catch {
    message =
      'Could not copy the draft. You can select the preview text instead.'
  }
  if (proposal.preview === reviewed) copyStatus.value = message
}

function reset() {
  proposal.close()
  proposal.start()
}
</script>
